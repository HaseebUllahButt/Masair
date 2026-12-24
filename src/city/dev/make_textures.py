#!/usr/bin/env python3
"""Builds the shared wall material sheets: public/tex/city/walls_c.webp (colour, roughness in walls_r)
and walls_n.webp (normals). Run: python3 -I src/city/dev/make_textures.py <folder with CC0 sources> <out folder>
Each sheet is a grid of 512 px layers, 6 across. Layer order is LAYERS in ../kit.js."""
import sys, os, glob, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]
S = 512
rng = np.random.default_rng(7); random.seed(7)

def load(d, kind, size=S):
    f = glob.glob(f'{SRC}/{d}/*{kind}.jpg')[0]
    return np.asarray(Image.open(f).convert('RGB').resize((size, size), Image.LANCZOS), np.float32) / 255

def photo(d, keep=.4, sat=.35, mean=.80, rmul=1.0, nmul=.8):
    """Photo material turned into a calm detail sheet that a wall colour multiplies."""
    c = load(d, 'Color'); g = c.mean(2, keepdims=True); c = g + (c - g) * sat
    c = mean + (c - c.mean((0, 1))) * keep / max(.12, c.std() * 4)
    n = load(d, 'NormalGL') * 2 - 1; n[..., :2] *= nmul
    r = load(d, 'Roughness')[..., 0] * rmul
    return np.clip(c, 0, 1), n, np.clip(r, .05, 1)

def h2n(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    return np.dstack([-dx, dy, np.ones_like(h)])
flatn = lambda: np.dstack([np.zeros((S, S)), np.zeros((S, S)), np.ones((S, S))])
full = lambda v: np.full((S, S), v, np.float32)
yy, xx = np.mgrid[0:S, 0:S].astype(np.float32) / S

def noise(cells, amp=1):
    a = rng.random((cells, cells)).astype(np.float32)
    im = Image.fromarray((np.pad(a, 2, mode='wrap') * 255).astype(np.uint8)).resize(((cells + 4) * S // cells,) * 2, Image.BICUBIC)
    o = 2 * S // cells
    return (np.asarray(im, np.float32)[o:o + S, o:o + S] / 255 - .5) * amp

def grid(nx, ny, gap, var, offset=0, bevel=1.5):
    v = yy * ny; row = np.floor(v); u = xx * nx + (row % 2) * offset; col = np.floor(u) % nx
    fu = np.minimum(u % 1, 1 - u % 1) / nx; fv = np.minimum(v % 1, 1 - v % 1) / ny
    d = np.minimum(fu, fv); h = np.clip((d - gap) / (gap * bevel), 0, 1)
    tone = rng.random((ny, nx + 1))[row.astype(int), col.astype(int)]
    c = .84 + (tone - .5) * var; c = c * (.55 + .45 * h)
    return np.dstack([c] * 3), h2n(h, 1.6), h

def canvas(bg): im = Image.new('RGB', (S * 2, S * 2), bg); return im, ImageDraw.Draw(im)
def done(im): return np.asarray(im.resize((S, S), Image.LANCZOS), np.float32) / 255
PAL = ['#d8352b', '#f0b429', '#1f8a4c', '#2166b0', '#f4ead2', '#e8742a', '#7c2d86', '#18a0a8', '#f7f7f0', '#8c1c22', '#f2d349']
P = lambda: random.choice(PAL)

def shelves(rows, wmin, wmax, bg='#3a2a1e', shelf='#8a6a45', fill=.96, pal=PAL):
    im, d = canvas(bg); H = S * 2 // rows
    for r in range(rows):
        y1 = (r + 1) * H - 14; x = 6
        while x < S * 2 - 20:
            w = random.randint(wmin, wmax); n = random.randint(2, 6); c = random.choice(pal); hh = random.uniform(.55, .88) * (H - 14)
            for _ in range(n):
                if x + w > S * 2 - 6: break
                if random.random() < fill:
                    d.rectangle([x, y1 - hh, x + w - 4, y1], fill=c)
                    d.rectangle([x + w * .15, y1 - hh * .72, x + w * .75, y1 - hh * .36], fill=random.choice(['#fff6dc', '#ffe27a', '#ffffff']))
                    d.rectangle([x, y1 - hh, x + w - 4, y1 - hh + 5], fill='#fff2cf')
                x += w
            x += 6
        d.rectangle([0, y1, S * 2, y1 + 14], fill=shelf); d.rectangle([0, y1 + 11, S * 2, y1 + 14], fill='#241a12')
    return done(im)

L = []
def add(c, n=None, r=.8): L.append((c, flatn() if n is None else n, full(r) if np.isscalar(r) else r))
g3 = lambda a: np.dstack([a] * 3)

# 0 plaster, 1 concrete, 2 brick
add(*photo('PaintedPlaster017', .22, .25, .86, 1, .6))
add(*photo('Concrete034', .38, .2, .80, 1, .9))
c, n, h = grid(6, 18, .0035, .34, .5); c = c * (1 + noise(64, .10)[..., None] + noise(9, .12)[..., None]); c = np.where(h[..., None] < .5, [.86, .84, .80], c); add(c, n, .9)
# 3 small wall tiles
c, n, h = grid(8, 16, .004, .16, .5); add(c, n, .28 + .5 * (1 - h))
# 4 rolling shutter, 12 slats per unit
p = (yy * 12) % 1; h = np.sqrt(np.clip(1 - ((p - .45) / .55) ** 2, 0, 1)); c = .5 + .38 * np.clip(h, 0, 1) + noise(4, .06)
add(g3(c), h2n(h, 2.2), .42)
# 5 window glass: curtain edges and a soft room behind
im, d = canvas('#26343c')
for i in range(S * 2): d.line([0, i, S * 2, i], fill=(int(62 - i * .032), int(84 - i * .040), int(96 - i * .044)))
for x in list(range(0, 190, 26)) + list(range(S * 2 - 190, S * 2, 26)):
    d.rectangle([x, 0, x + 13, S * 2], fill='#8f8674'); d.rectangle([x + 13, 0, x + 26, S * 2], fill='#746b5b')
d.rectangle([0, 0, S * 2, 60], fill='#5d5547')
add(done(im), None, .09)
# 6 corrugated sheet
h = .5 + .5 * np.sin(xx * np.pi * 2 * 14); add(g3(.66 + .16 * h + noise(6, .12)), h2n(h, 2.0), .5)
# 7 polished stone slabs
c, n, h = grid(2, 2, .0025, .08); add(np.clip(c + g3(noise(32, .10) + noise(90, .10)), 0, 1), n * [.5, .5, 1], .16 + .5 * (1 - h))
# 8 wood boards
c, n, h = grid(1, 6, .003, .2); add(np.clip(c + g3(noise(5, .1) + np.sin((yy * 40 + noise(6, 3)) * 6) * .03), 0, 1), n, .66)
# 9 striped cloth
s = ((xx * 6) % 1 < .5); add(g3(np.where(s, .92, 1.0)) * np.where(s[..., None], [1, 1, 1], [.98, .95, .88]) * np.where(s[..., None], 1.0, 1.0), h2n(np.sin(xx * 25) * .3, .6), .92)
# 10 paving
c, n, h = grid(4, 4, .004, .12, .5); add(np.clip(c + noise(48, .10)[..., None], 0, 1), n, .82)
# 11 grocery shelves, 12 cloth shop, 13 pharmacy, 14 kitchen
add(shelves(6, 24, 62), None, .6)
im, d = canvas('#4a3524')
for r in range(2):
    y = r * S; d.rectangle([0, y + 26, S * 2, y + 38], fill='#c8b89a')
    x = 4
    while x < S * 2:
        w = random.randint(34, 70); c = P(); hh = random.randint(300, 440)
        d.polygon([(x, y + 60), (x + w * .5, y + 38), (x + w, y + 60), (x + w - 3, y + hh), (x + 3, y + hh)], fill=c)
        d.rectangle([x + w * .42, y + 58, x + w * .58, y + hh], fill=random.choice(['#fff0cc', c, '#2a1c18'])); x += w + 3
add(done(im), None, .9)
add(shelves(8, 18, 40, '#dfe9e6', '#ffffff', .98, ['#ffffff', '#e9f3f2', '#3d9e8f', '#d6473d', '#3577b8', '#f3cf5d', '#ffffff']), None, .4)
im, d = canvas('#5b4334')
for i in range(0, S * 2, 64):
    for j in range(0, 620, 64): d.rectangle([i + 2, j + 2, i + 62, j + 62], fill=random.choice(['#e4d9c2', '#dccfb4', '#e9dfca']))
d.rectangle([0, 620, S * 2, 660], fill='#c9ccce'); d.rectangle([0, 660, S * 2, S * 2], fill='#8d9194')
for x in range(40, S * 2 - 150, 200):
    d.pieslice([x, 470, x + 150, 740], 180, 360, fill='#3b3a3a'); d.rectangle([x, 604, x + 150, 620], fill='#a9adb0'); d.polygon([(x + 30, 700), (x + 75, 640), (x + 120, 700)], fill='#ff9a2e')
d.rectangle([80, 90, 460, 330], fill='#a3231f'); d.rectangle([110, 120, 430, 150], fill='#fff2cf'); d.rectangle([110, 180, 380, 200], fill='#ffd257'); d.rectangle([110, 230, 400, 250], fill='#ffd257')
add(done(im), None, .5)
# 15 plain painted metal
add(np.clip(g3(.88 + noise(8, .05)), 0, 1), None, .38)
# 16 phones and electronics
im, d = canvas('#1d2b45')
for r in range(4):
    y = r * 256; d.rectangle([0, y + 226, S * 2, y + 246], fill='#dfe8f2')
    for x in range(14, S * 2 - 50, 74):
        d.rounded_rectangle([x, y + 60, x + 58, y + 220], 8, fill='#0c0e14'); d.rectangle([x + 5, y + 70, x + 53, y + 208], fill=random.choice(['#49b3f0', '#f06aa1', '#ffc04a', '#62d39a', '#9a7df0', '#f4f7fb']))
add(done(im), None, .2)
# 17 jewellery
im, d = canvas('#5a0f1d')
for r in range(5):
    y = r * 205; d.rectangle([0, y + 180, S * 2, y + 200], fill='#e8cf94')
    for x in range(30, S * 2 - 80, 118):
        d.rounded_rectangle([x, y + 16, x + 92, y + 172], 14, fill='#7d1a2b'); d.arc([x + 14, y + 10, x + 78, y + 120], 10, 170, fill='#ffd66b', width=9); d.ellipse([x + 38, y + 112, x + 54, y + 138], fill='#ffe9a8')
add(done(im), None, .25)
# 18 wall posters
im, d = canvas('#c9bfa9')
for _ in range(70):
    x, y = random.randint(-40, S * 2), random.randint(-40, S * 2); w = random.choice([120, 150, 190]); hh = int(w * 1.4); c = P()
    d.rectangle([x, y, x + w, y + hh], fill=c); d.rectangle([x + 10, y + 10, x + w - 10, y + hh * .3], fill='#fff4d6'); d.ellipse([x + w * .25, y + hh * .36, x + w * .75, y + hh * .72], fill=P()); d.rectangle([x + 14, y + hh * .8, x + w - 14, y + hh * .9], fill='#ffffff')
add(done(im), None, .9)
# 19 metal cladding panels
c, n, h = grid(2, 2, .004, .05); add(c, n, .3 + .3 * (1 - h))
# 20 bark
c, n, r = photo('Bark014', .5, .1, .74, 1, 1); add(c, n, r)
# 21 leaf mottling: overlapping flat leaves
im, d = canvas('#8f9a86')
for i in range(2600):
    x, y, a, l = random.random() * S * 2, random.random() * S * 2, random.random() * 6.28, random.uniform(26, 44)
    t = int(np.clip(132 + i / 2600 * 78 + random.uniform(-22, 22), 0, 255)); ca, sa = np.cos(a), np.sin(a)
    for ox in (-S * 2, 0, S * 2):
        for oy in (-S * 2, 0, S * 2):
            X, Y = x + ox, y + oy
            if -60 < X < S * 2 + 60 and -60 < Y < S * 2 + 60:
                d.polygon([(X - ca * l, Y - sa * l), (X - sa * l * .42, Y + ca * l * .42), (X + ca * l, Y + sa * l), (X + sa * l * .42, Y - ca * l * .42)], fill=(t, t, int(t * .9)))
a = done(im); add(a, h2n(a[..., 0], 1.2), .72)
# 22 office glass with blinds, 23 stained plaster (stain runs down from the top edge)
c = np.where((yy * 26) % 1 < .72, .46, .3); add(np.dstack([c * .80, c * .95, c]), None, .1)
c, n, r = photo('PaintedPlaster017', .22, .25, .86, 1, .6)
st = np.zeros((S, S), np.float32)
for _ in range(46):
    x0, w, ln, a = rng.random() * S, rng.uniform(4, 22), rng.uniform(.15, .8), rng.uniform(.1, .34)
    dx = np.abs(xx * S - x0); dx = np.minimum(dx, S - dx); st = np.maximum(st, a * np.exp(-(dx / w) ** 2) * np.clip(1 - yy / ln, 0, 1))
st += .16 * np.clip(1 - yy / .10, 0, 1); add(c * (1 - st[..., None] * [.9, 1.0, 1.08]), n, r)

# 24 one bay of a far wall: window, frame and ledge on a white wall that the building colour tints
im, d = canvas('#dcdcdc'); D = S * 2
d.rectangle([250, 300, 774, 760], fill='#f4f1ea'); d.rectangle([276, 326, 748, 734], fill='#34444c'); d.rectangle([276, 326, 748, 420], fill='#22303a'); d.rectangle([500, 326, 524, 734], fill='#d9d5cb')
d.rectangle([210, 262, 814, 300], fill='#ffffff'); d.rectangle([250, 300, 774, 340], fill='#4a4a4c'); d.rectangle([230, 760, 794, 790], fill='#f2f2f2'); d.rectangle([250, 790, 774, 812], fill='#a9a9a9'); d.rectangle([0, 0, D, 40], fill='#bdbdbd'); d.rectangle([0, 40, D, 62], fill='#8f8f8f')
add(done(im), None, .7)
# 25 one far shop: sign band, shutter, dark gap
im, d = canvas('#d0ccc4'); d.rectangle([20, 60, D - 20, 330], fill='#e9e4d8'); d.rectangle([70, 130, 560, 250], fill='#b9553f'); d.rectangle([620, 150, 940, 230], fill='#4f7a72'); d.rectangle([0, 330, D, 400], fill='#5a5754')
d.rectangle([60, 400, D - 60, D - 30], fill='#9aa0a0')
for y in range(420, D - 40, 44): d.rectangle([60, y, D - 60, y + 12], fill='#757c7d')
d.rectangle([0, D - 30, D, D], fill='#7a7670'); add(done(im), None, .6)
# 26 window with steel bars and a curtain
im, d = canvas('#2b373c'); d.rectangle([0, 0, D, D], fill='#3c4a4e'); d.rectangle([60, 0, 460, D], fill='#a89a80'); d.rectangle([120, 0, 180, D], fill='#94866d'); d.rectangle([260, 0, 330, D], fill='#94866d'); d.rectangle([0, 0, D, 110], fill='#232c31')
bar = np.zeros((D, D), np.float32)
b = Image.new('L', (D, D), 0); bd = ImageDraw.Draw(b)
for x in range(64, D, 128): bd.rectangle([x - 9, 0, x + 9, D], fill=255)
for y in (256, 512, 768): bd.rectangle([0, y - 9, D, y + 9], fill=255)
for x in range(128, D, 256): bd.ellipse([x - 62, 450, x + 62, 574], outline=255, width=16)
for x in (0, D - 40): bd.rectangle([x, 0, x + 40, D], fill=255)
bd.rectangle([0, 0, D, 36], fill=255); bd.rectangle([0, D - 40, D, D], fill=255); bd.rectangle([D // 2 - 20, 0, D // 2 + 20, D], fill=255)
sh = b.transform(b.size, Image.AFFINE, (1, 0, -14, 0, 1, -22)); im.paste('#1e272b', (0, 0), sh.point(lambda v: v // 2)); im.paste('#e7e2d6', (0, 0), b); h = done(b.convert('RGB'))[..., 0]
add(done(im), h2n(h, 1.0), .35)
# 27 arched window with wooden leaves, on a white wall
im, d = canvas('#dedede'); d.pieslice([170, 60, 854, 744], 180, 360, fill='#ffffff'); d.rectangle([170, 400, 854, D], fill='#ffffff'); d.pieslice([232, 122, 792, 682], 180, 360, fill='#5b4a3a'); d.rectangle([232, 402, 792, D - 40], fill='#6f5238')
for a in range(198, 360, 36): d.line([512, 402, 512 + 270 * np.cos(np.radians(a)), 402 + 270 * np.sin(np.radians(a))], fill='#e8dcc4', width=12)
d.rectangle([232, 392, 792, 420], fill='#e8dcc4')
for x0 in (246, 520):
    d.rectangle([x0, 430, x0 + 258, D - 50], fill='#7d5d3f')
    for y in range(450, D - 70, 30): d.rectangle([x0 + 26, y, x0 + 232, y + 14], fill='#4c3726')
d.rectangle([505, 420, 519, D - 40], fill='#33251a'); d.rectangle([130, D - 40, D - 130, D], fill='#ffffff')
add(done(im), None, .7)

N = len(L); W = 6; HH = (N + W - 1) // W
C = Image.new('RGB', (W * S, HH * S)); NN = Image.new('RGB', (W * S, HH * S))
for i, (c, n, r) in enumerate(L):
    n = np.asarray(n, np.float32); n = n / np.linalg.norm(n, axis=2, keepdims=True)
    at = ((i % W) * S, (i // W) * S)
    C.paste(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)), at)
    q = np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, r]); NN.paste(Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8)), at)
C.save(f'{OUT}/walls_c.webp', quality=86, method=6); NN.save(f'{OUT}/walls_n.webp', quality=90, method=6)
print(N, 'layers', os.path.getsize(f'{OUT}/walls_c.webp') // 1024, os.path.getsize(f'{OUT}/walls_n.webp') // 1024, 'KB')
