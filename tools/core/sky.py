# the second half of sky.mjs: numbers of the painted skies -> pictures. sky.py <numbers> <public/tex/> <avif.json>
import hashlib, io, json, os, sys
import numpy as np
from PIL import Image
SRC, TEX, LIST = sys.argv[1:]; W, H, N, STEPS = 4096, 1024, 256, 6; known = json.load(open(LIST))
def code(a, k): a = np.maximum(a, 0) * k; return Image.fromarray(np.round(np.sqrt(a / (a + 1)) * 255).astype(np.uint8))
def save(name, im, avif, webp):
    im.save(f'{TEX}{name}.webp', quality=webp, method=6); im.save(f'{TEX}{name}.avif', quality=avif, speed=2, max_threads=2, subsampling='4:4:4'); a = np.asarray(im, np.float32); off = np.abs(a - np.asarray(Image.open(f'{TEX}{name}.avif').convert('RGB'), np.float32))
    known[name] = hashlib.sha256(open(f'{TEX}{name}.webp', 'rb').read()).hexdigest()[:12]; print(f'{name} {im.size[0]} x {im.size[1]}: avif {os.path.getsize(f"{TEX}{name}.avif") / 1000:.1f} kB, webp {os.path.getsize(f"{TEX}{name}.webp") / 1000:.1f} kB, off by {off.mean():.2f} of 255, one point in 100 by {np.percentile(off, 99):.0f}')
for time, k in (('golden', 1), ('night', 4)):
    sky = code(np.fromfile(f'{SRC}/{time}sky', '<f4').reshape(H, W, 4)[..., :3], k) # the first row is the horizon
    save(f'core/sky_{time}', sky, 78, 82); save(f'low/sky_{time}', sky.resize((W // 2, H // 2), Image.LANCZOS), 66, 80)
    # the light: six sides of 256 in a row, below them the softer steps of 128, 64 .. 8 one after the other
    raw, sheet, at, x = np.fromfile(f'{SRC}/{time}light', '<f4').reshape(-1, 4)[:, :3], np.zeros((N + N // 2, N * 6, 3), np.float32), 0, 0
    for s in range(STEPS):
        n = N >> s
        for f in range(6): sheet[(N if s else 0):(N if s else 0) + n, x + f * n:x + f * n + n] = raw[at:at + n * n].reshape(n, n, 3); at += n * n
        if s: x += 6 * n
    save(f'core/light_{time}', code(sheet, k), 84, 88)
json.dump(dict(sorted(known.items())), open(LIST, 'w'), indent=1)
