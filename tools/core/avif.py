#!/usr/bin/env python3
"""Packs the game's pictures as AVIF: python3 -I tools/core/avif.py <folder with lossless PNG, or -> <public/tex> <report.txt> [name ...]
With - the WebP files of the game are the source. That does for the signs: make_signs.mjs calls it by itself.
The PNGs come from tools/core/textures.py and src/city/dev/make_textures.py with .png in place of .webp.
WebP halves the colour detail, which hurts normal maps most. AVIF can keep it all. For each picture this takes the
smallest file that is closer to the source, at the size the game shows, than the WebP file is. Where that saves nothing
there is no AVIF file. avif.json remembers which WebP file each one belongs to: vite.config.js leaves out an old one."""
import hashlib, io, json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
SRC, TEX, REPORT, ONLY = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
def tiles(im, size): # a sheet of 6 x 6 pictures of 512: each one alone, so that neighbours do not mix
    out = Image.new('RGB', (size * 6, size * 6))
    for i in range(36): x, y = i % 6 * 512, i // 6 * 512; out.paste(im.crop((x, y, x + 512, y + 512)).resize((size, size), Image.LANCZOS), (i % 6 * size, i // 6 * size))
    return out
def whole(im, size): return im if im.size[0] == size else im.resize((size, size), Image.LANCZOS)
def keep(im, size): return im
def half(im, size): return im.resize((im.size[0] // 2, im.size[1] // 2), Image.LANCZOS)
JOBS = []
# the big ground pictures, which every PC waits for: the smallest that still keeps 80% and more of the grain (bumps 65% and more)
GROUND = {'asphalt': 58, 'lay2': 58, 'lay3': 54, 'asphalt_nr': 54, 'lay2_nr': 54, 'lay3_nr': 46, 'lay0_nr': 54}
PHONE = {'asphalt': 58, 'lay2': 58, 'lay3': 58, 'lay0_nr': 50, 'lay2_nr': 54, 'lay3_nr': 54} # for phones: nine tenths of the grain that the closest file keeps. Not the bumps of the asphalt: below 11 kB nothing is left of them
for n in ['lay0', 'lay1', 'lay2', 'lay3', 'asphalt']:
    for k in ['', '_nr']: JOBS += [(n + k, f'core/{n}{k}', f'core/{n}{k}', whole, 1024, GROUND.get(n + k, 0)), (n + k, f'low/{n}{k}', f'low/{n}{k}', whole, 512, PHONE.get(n + k, 0))]
JOBS += [('models_nor_gl', 'models/nor_gl', 'models/nor_gl', keep, 0, 54), ('models_diff', 'models/diff', 'models/diff', keep, 0, 58)] # the concrete of the Metro, for all: use - as the source
JOBS += [('wear', 'core/wear', 'core/wear', whole, 2048, 50), ('wear', 'low/wear', 'low/wear', whole, 512, 52)]
JOBS += [('walls_c', 'city/walls_c', 'city/walls_c', tiles, 512, 54), ('walls_n', 'city/walls_n', 'city/walls_n', tiles, 256), ('walls_c', 'low/walls_c', 'low/walls_c', tiles, 256), ('walls_n', 'low/walls_n', 'low/walls_n', tiles, 256)] # the game shows the bumps at 256 on every computer
# letters and marks hold a distance to the edge of the letter in 8 texels: a step of 10 moves an edge by a third of a texel, which nobody can see
JOBS += [(f'letters{a}', f'{d}/letters', f'{d}/letters', whole, n, 52) for a, d, n in (('', 'city', 4096), ('_low', 'low', 2048))] + [(f'marks{a}', f'{d}/marks', f'{d}/marks', whole, n, 70) for a, d, n in (('', 'city', 2048), ('_low', 'low', 1024))]
JOBS += [(f'boards{a}', f'{d}/boards', f'{d}/boards', keep, 0, 56) for a, d in (('', 'city'), ('_low', 'low'))]
JOBS += [(k[0], f'{d}/first_{k[0]}', f'{d}/first_{k[0]}', keep, 0, k[1]) for d in ('city', 'low') for k in (('letters', 52), ('marks', 70))] # the signs near the first start
def one(job):
    png, old, new, fit, size, fixed = (*job, 0)[:6]; src = f'{SRC}/{png}.png'
    if SRC == '-' and fixed: src = f'{TEX}/{old}.webp'
    if not os.path.exists(src): return new, None, f'{new}: no source'
    ref, was, normal = fit(Image.open(src).convert('RGB'), size), Image.open(f'{TEX}/{old}.webp').convert('RGB'), '_n' in png or png == 'wear'
    was = was if was.size == ref.size else fit(was, size) if was.size[0] == 3072 or fit in (whole, keep, half) else was.resize(ref.size, Image.LANCZOS)
    grey = 'letters' in png or 'marks' in png
    if grey: ref, was = ref.getchannel(0), was.getchannel(0)
    a = np.asarray(ref, np.float32); db = lambda im: 10 * np.log10(65025 / max(1e-3, ((a - np.asarray(im.convert(ref.mode), np.float32)) ** 2).mean())); goal = db(was)
    for q in (fixed,) if fixed else (40, 47, 55, 63, 70, 77, 84, 90) if normal else (50, 56, 62, 70, 77, 84, 90):
        b = io.BytesIO(); ref.save(b, 'AVIF', quality=q, speed=5, max_threads=1, subsampling='4:0:0' if grey else '4:4:4' if normal else '4:2:0'); got = db(Image.open(b))
        if got >= goal + 0.5: break
    web = open(f'{TEX}/{old}.webp', 'rb').read(); use = b.tell() < len(web) * .95
    if use: open(f'{TEX}/{new}.avif', 'wb').write(b.getvalue())
    elif os.path.exists(f'{TEX}/{new}.avif'): os.remove(f'{TEX}/{new}.avif')
    return new, hashlib.sha256(web).hexdigest()[:12] if use else None, f'{new} {size}{"" if use else " NOT USED"}: webp {os.path.getsize(f"{TEX}/{old}.webp") / 1000:.0f} kB {goal:.1f} dB -> avif q{q} {b.tell() / 1000:.0f} kB {got:.1f} dB'
if __name__ == '__main__':
    LIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'avif.json'); known = json.load(open(LIST)) if os.path.exists(LIST) else {}
    with Pool(2) as p, open(REPORT, 'w') as f:
        for name, number, line in p.imap_unordered(one, [j for j in JOBS if not ONLY or j[2] in ONLY]):
            f.write(line + '\n'); f.flush(); known.pop(name, None)
            if number: known[name] = number
        f.write('DONE\n')
    json.dump(dict(sorted(known.items())), open(LIST, 'w'), indent=1)
