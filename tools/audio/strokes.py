"""Cuts single engine strokes from two free (CC0) recordings into public/audio/strokes.bin.
The game plays one real stroke for each two turns of the engine (src/audio/strokes.js).
  python3 -I tools/audio/strokes.py <folder with jerry125.wav and honda715247.wav> public/audio/strokes.bin
The wav files are the Freesound files in CREDITS.md, mono, 44100 Hz, 16 bit."""
import json, sys, wave
import numpy as np

OUT = 22050
# name, file, from s, to s, strokes a second at the start, strokes to keep, lift at 1.6 kHz in dB, bass cut in Hz
PIECES = [
    ('idle', 'honda715247', 3.0, 14.0, 11.3, 44, -4.0, 75),
    ('slow', 'jerry125', 6.1, 8.0, 13.0, 26, 7.0, 55),
    ('light', 'jerry125', 8.2, 11.2, 19.3, 54, 7.0, 55),
    ('pull', 'jerry125', 2.7, 4.6, 34.0, 58, 5.0, 60),
    ('high', 'jerry125', 15.0, 16.3, 32.0, 30, 6.0, 60),
]

def read(path):
    w = wave.open(path); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
    return x, w.getframerate()

def shape(x, sr, curve):
    n = len(x); X = np.fft.rfft(x, n * 2); f = np.fft.rfftfreq(n * 2, 1 / sr); return np.fft.irfft(X * curve(f), n * 2)[:n]

def low(f, hz, k=8): return 1 / np.sqrt(1 + (f / hz) ** k)
def high(f, hz, k=6): return np.sqrt(1 - 1 / (1 + (f / hz) ** k))

def find(x, sr, rate, tol=0.12):
    """one mark for each stroke: each next one is where the sound looks most like the last one"""
    y = shape(x, sr, lambda f: low(f, 900) * high(f, 40)); T = sr / rate; n = int(T)
    e = np.convolve(y * y, np.ones(int(sr * .004)), 'same'); m = [int(np.argmax(e[n // 2:n // 2 + n]) + n // 2)]
    while m[-1] + int(T * (1 + tol)) + int(T * .5) < len(y):
        a, w = m[-1], int(T * .5); s = max(0, a - w); r = y[s:a + w]; best = -9
        for L in range(int(T * (1 - tol)), int(T * (1 + tol)), 2):
            c = y[s + L:a + w + L]; v = (c * r).sum() / np.sqrt((c * c).sum() * (r * r).sum() + 1e-12) - 0.4 * abs(L / T - 1)
            if v > best: best, step = v, L
        m.append(a + step); T = 0.8 * T + 0.2 * step
    return np.array(m)

def mean_stroke(x, m, n):
    return np.mean([x[a - n // 4:a - n // 4 + n] for a in m if a >= n // 4 and a - n // 4 + n < len(x)], 0)

def settle(x, sr, m):
    """put every mark on the same point of its stroke"""
    y = shape(x, sr, lambda f: low(f, 700) * high(f, 60)); n = int(np.median(np.diff(m)))
    for reach in (0.08, 0.04):
        t = mean_stroke(y, m, n); k = int(n * reach); out = []
        for a in m:
            c = [(y[a + d - n // 4:a + d - n // 4 + n] * t).sum() if a + d >= n // 4 and a + d - n // 4 + n < len(y) else -9e9 for d in range(-k, k + 1)]
            out.append(a + int(np.argmax(c)) - k)
        m = np.array(out)
    return m

def main(folder, target):
    body, banks, at = [], [], 0; key = None
    for name, file, a, b, rate, keep, lift, bass in PIECES:
        x, sr = read(f'{folder}/{file}.wav'); x = x[int(a * sr) - int(.2 * sr):int(b * sr) + int(.2 * sr)]
        m = settle(x, sr, find(x, sr, rate)); m = m[(m > .15 * sr) & (m < len(x) - .15 * sr)]
        # the bike comes closer and goes away in the recording: take that slow change out, keep the change from stroke to stroke
        e = np.array([np.sqrt((x[p:q] ** 2).mean()) for p, q in zip(m, m[1:])]); s = np.array([np.median(e[max(0, i - 4):i + 5]) for i in range(len(e))])
        x = x / np.interp(np.arange(len(x)), m[:-1], s)
        x = shape(x, sr, lambda f: low(f, 9500, 16) * high(f, bass) * 10 ** (lift / 20 * np.exp(-.5 * (np.log2(np.maximum(f, 1) / 1600) / .75) ** 2)))
        # all pieces start their stroke at the same point: match the mean stroke with the first piece
        n = int(.05 * sr); y = shape(x, sr, lambda f: low(f, 400) * high(f, 60)); t = np.mean([y[p - n // 4:p + n] for p in m if p + n < len(y)], 0)
        if key is None:
            r = np.convolve(t * t, np.ones(int(.004 * sr)), 'same'); k = int(np.argmax(r > .3 * r.max())) - n // 4; m = m + k; key = np.mean([y[p - n // 4:p + n // 2] for p in m if p + n < len(y)], 0)
        else:
            T = int(np.median(np.diff(m))); c = [(np.mean([y[p + d - n // 4:p + d + n // 2] for p in m[2:-3]], 0) * key).sum() for d in range(-T // 2, T // 2, 2)]; m = m + 2 * int(np.argmax(c)) - T // 2
        m = m[(m > n // 2)][:keep + 1]; lo, hi = m[0] - int(.012 * sr), min(len(x), m[-1] + int(.012 * sr))
        z = np.interp(np.arange(lo, hi, sr / OUT), np.arange(len(x)), x); marks = [round((p - lo) * OUT / sr) for p in m]
        z /= np.sqrt((z ** 2).mean()); peak = np.abs(z).max(); u = np.clip(z / peak, -1, 1)
        law = np.sign(u) * np.log1p(255 * np.abs(u)) / np.log(256); body.append(np.round(law * 127 + 128).astype(np.uint8).tobytes())
        banks.append(dict(name=name, at=at, size=len(z), peak=round(float(peak), 4), marks=marks)); at += len(z)
        d = np.diff(m) / sr; print(f'{name:6} {len(m) - 1} strokes, {1 / d.max():.1f} to {1 / d.min():.1f} a second, {len(z) / OUT:.2f} s, peak {peak:.1f}')
    head = json.dumps(dict(rate=OUT, banks=banks), separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    with open(target, 'wb') as f: f.write(len(head).to_bytes(4, 'little') + head + b''.join(body))
    print(target, 4 + len(head) + at, 'bytes')

main(*sys.argv[1:3])
