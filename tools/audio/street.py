"""Makes the street loop public/audio/street.mp3 from one free (CC0) recording of a street in Islamabad (CREDITS.md).
  python3 -I tools/audio/street.py <folder with 786369.wav> public/audio/street.mp3     (needs ffmpeg)
Loud moments are held down, the end runs into the start, and 0.25 s is added at both ends for the loop points in ambience.js."""
import subprocess, sys, wave
import numpy as np
w = wave.open(sys.argv[1] + '/786369.wav'); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
x = x[int(1.0 * sr):int(44.0 * sr)]; n = len(x); f = np.fft.rfftfreq(n, 1 / sr); x = np.fft.irfft(np.fft.rfft(x) * np.sqrt(1 - 1 / (1 + (f / 90) ** 6)), n)
k = int(.03 * sr); e = np.sqrt(np.convolve(x * x, np.ones(k) / k, 'same')); usual = np.median(e); g = np.minimum(1, (1.7 * usual / np.maximum(e, 1e-6)) ** .8); s = int(.06 * sr); g = np.convolve(g, np.ones(s) / s, 'same'); x *= g
fade = int(2.0 * sr); a = np.linspace(0, np.pi / 2, fade); body = x[:-fade].copy(); body[:fade] = body[:fade] * np.sin(a) + x[-fade:] * np.cos(a)
q = int(.25 * sr); y = np.concatenate([body[-q:], body, body[:q]]); y *= .07 / np.sqrt((y * y).mean()); y = np.where(np.abs(y) > .6, np.sign(y) * (.6 + .35 * np.tanh((np.abs(y) - .6) / .35)), y); print('loop', len(body) / sr, 's, peak', np.abs(y).max().round(2))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', '-ar', '32000', sys.argv[2]], input=(np.clip(y, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
