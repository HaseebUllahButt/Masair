#!/usr/bin/env python3
"""Packs the AVIF pictures again, slowly: python3 -I tools/core/avif_again.py [name ...]     (pq cpu, some minutes)
avif.py works fast. A slow packing keeps more of a picture in the same bytes. For each picture this looks for the smallest file
that is as close to the source as the file that is there now, and that keeps as much of the fine grain. A file that would not
get smaller stays. Run it after avif.py; the look does not change."""
import io, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/tex'); BIG = {'low': ('core', 'city')}
def source(name, now):
    d, n = name.split('/'); size = now.size; from_ = [f'{TEX}/{b}/{n}.webp' for b in BIG.get(d, (d,))]; im = Image.open(next(f for f in from_ if os.path.exists(f))).convert('RGB') # small pictures: from the large one
    if im.size == size: return im
    if 'walls' not in n: return im.resize(size, Image.LANCZOS)
    s, t, out = im.size[0] // 6, size[0] // 6, Image.new('RGB', size) # each of the 36 alone, so that neighbours do not mix
    for i in range(36): x, y = i % 6 * s, i // 6 * s; out.paste(im.crop((x, y, x + s, y + s)).resize((t, t), Image.LANCZOS), (i % 6 * t, i // 6 * t))
    return out
def grain(a): b = a.astype(np.float32); return float((b[1:-1, 1:-1] - (b[:-2, 1:-1] + b[2:, 1:-1] + b[1:-1, :-2] + b[1:-1, 2:]) / 4).std())
def one(name):
    at = f'{TEX}/{name}.avif'; now = Image.open(at); bytes_ = os.path.getsize(at); ref = source(name, now); grey, normal = 'letters' in name or 'marks' in name, name.endswith(('_n', '_nr', '_gl', 'wear'))
    if grey: ref = ref.getchannel(0)
    a = np.asarray(ref, np.float32); see = lambda im: np.asarray(im.convert(ref.mode)); db = lambda x: 10 * np.log10(65025 / max(1e-3, ((a - x.astype(np.float32)) ** 2).mean())); x = see(now); goal, grains = db(x), grain(x); best = None
    def pack(q, speed):
        b = io.BytesIO(); ref.save(b, 'AVIF', quality=q, speed=speed, max_threads=2, subsampling='4:0:0' if grey else '4:4:4' if normal else '4:2:0'); x = see(Image.open(b)); return b.getvalue(), db(x) >= goal - .005 and grain(x) >= grains * .985, db(x), grain(x)
    lo, hi, slow = 20, 90, 2
    while lo < hi:
        q = (lo + hi) // 2; b, ok, *_ = pack(q, 4)
        if ok: hi = q
        else: lo = q + 1
    for q in range(max(20, lo - 2), lo + 4):
        b, ok, d, g = pack(q, slow)
        if ok: best = b; break
    if best and len(best) < bytes_ * .985: open(at, 'wb').write(best); return f'{name} {now.size[0]}: {bytes_ / 1000:.1f} -> {len(best) / 1000:.1f} kB, q{q}, {goal:.2f} -> {d:.2f} dB, grain {grains:.2f} -> {g:.2f}'
    return f'{name} stays {bytes_ / 1000:.1f} kB' + (f' (would be {len(best) / 1000:.1f})' if best else ' (none is as close)')
if __name__ == '__main__':
    with Pool(2) as p:
        for line in p.imap_unordered(one, sys.argv[1:]): print(line, flush=True)
