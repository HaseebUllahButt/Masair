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
# the wall's own colour is laid over this picture, so the mortar must be much lighter than the bricks or no brick shows
c, n, h = grid(6, 18, .0030, .24, .5); c = c * (1 + noise(64, .10)[..., None] + noise(9, .08)[..., None]) * [.90, .74, .70]; c = np.where(h[..., None] < .5, [.95, 1, 1], c); add(c, n, .9)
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
# 16 phones: a pale slatted wall with boxed phones, covers on hooks and two posters
for _ in range(56): random.choice('123456')  # keeps the later pictures as they were
r6 = random.Random(16); im, d = canvas('#d9dcdc')
for y in range(0, S * 2, 48): d.rectangle([0, y, S * 2, y + 5], fill='#b4b9ba')
for x, c in ((30, '#2f6f9a'), (770, '#b0503c')):
    d.rectangle([x, 24, x + 224, 330], fill=c); d.rounded_rectangle([x + 62, 60, x + 162, 250], 14, fill='#16181c'); d.rectangle([x + 70, 74, x + 154, 236], fill='#a9cfe0'); d.rectangle([x + 30, 272, x + 194, 288], fill='#f1ece0'); d.rectangle([x + 56, 300, x + 168, 312], fill='#f1ece0')
for r in range(2):  # covers on hooks
    for i in range(6):
        x, y = 290 + i * 78, 40 + r * 150; c = r6.choice(['#2c2e33', '#7a4a4c', '#50687c', '#b9b2a4', '#6d7f6c', '#8a6f86']); d.rectangle([x + 22, y - 12, x + 28, y + 8], fill='#777d7f'); d.rounded_rectangle([x, y, x + 50, y + 108], 10, fill=c); d.ellipse([x + 7, y + 8, x + 19, y + 20], fill='#15171a')
for r in range(3):  # shelves with boxes, wide apart
    y = 372 + r * 218; d.rectangle([0, y + 172, S * 2, y + 188], fill='#8f979a')
    for i in range(6):
        x = 34 + i * 168 + r6.randint(-14, 14)
        if r6.random() < .14: continue
        c = r6.choice(['#f3f1ea', '#e8e4da', '#3b4046', '#c8d2d6']); d.rectangle([x, y + 34, x + 104, y + 172], fill=c); d.rectangle([x + 96, y + 34, x + 104, y + 172], fill='#9aa0a0'); d.rounded_rectangle([x + 28, y + 52, x + 66, y + 128], 6, fill='#1b1e24'); d.rectangle([x + 32, y + 59, x + 62, y + 121], fill=r6.choice(['#6fa3bd', '#b9808c', '#c9ad76', '#8fb09c'])); d.rectangle([x + 14, y + 142, x + 80, y + 150], fill='#8a8f92')
add(done(im), None, .45)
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

rng2 = random.Random(21); PA = ['#c8342c', '#e8a92c', '#1f7a6a', '#2a5f96', '#f0e6d0', '#7d2a4a', '#d9702c', '#4f8a4a', '#e6c9a0', '#3a3f52']
def tray(d, x0, y0, x1, y1, cols, r=17):
    for j, y in enumerate(range(int(y0) + r, int(y1), r * 2 - 4)):
        for i, x in enumerate(range(int(x0) + r + (j % 2) * r, int(x1) - r // 2, r * 2)): c = cols[(i // 3 + j) % len(cols)]; d.ellipse([x - r, y - r, x + r, y + r], fill=c); d.ellipse([x - r + 5, y - r + 4, x - 1, y - 2], fill='#ffffff55' if False else '#f7ead0')
# 28 sweets and bakery: glass trays with rows of mithai, jars above
im, d = canvas('#5a2f22'); d.rectangle([0, 0, D, 120], fill='#f2e2c0')
for i in range(9): x = 30 + i * 112; d.rounded_rectangle([x, 20, x + 84, 112], 14, fill=PA[i % 9]); d.rectangle([x + 12, 6, x + 72, 24], fill='#b98a3a')
for r in range(4): y = 150 + r * 220; d.rectangle([16, y, D - 16, y + 176], fill='#fbf3e2'); tray(d, 30, y + 34, 330, y + 170, ['#f0b03a', '#e88a2a']); tray(d, 360, y + 34, 660, y + 170, ['#f6efe0', '#d9e0b0']); tray(d, 690, y + 34, 990, y + 170, [['#a8482a', '#c86a34'], ['#e06a8a', '#f2b0b8']][r % 2]); d.rectangle([0, y + 176, D, y + 198], fill='#c9a24a')
add(done(im), None, .4)
# 29 rolls of cloth standing in rows
im, d = canvas('#3a2a22')
for r in range(3):
    y = 20 + r * 336; x = 6
    while x < D - 20:
        w = rng2.randint(34, 62); c = PA[rng2.randrange(10)]; h = rng2.randint(0, 46); d.rounded_rectangle([x, y + h, x + w, y + 292], 12, fill=c); d.rectangle([x + w * .62, y + h + 14, x + w * .74, y + 292], fill='#00000000' if False else '#2a1f1a'); d.ellipse([x + 5, y + h - 9, x + w - 5, y + h + 15], fill='#efe3cc')
        if rng2.random() < .45:
            for k in range(5): d.rectangle([x + 3, y + h + 50 + k * 46, x + w * .58, y + h + 62 + k * 46], fill=PA[rng2.randrange(10)])
        x += w + 5
    d.rectangle([0, y + 292, D, y + 318], fill='#8a6a45')
add(done(im), None, .8)
# 30 shoes on slanted shelves
im, d = canvas('#e9dfcc')
for r in range(6):
    y = 40 + r * 166; d.rectangle([0, y + 104, D, y + 122], fill='#a8885e'); d.rectangle([0, y + 122, D, y + 150], fill='#cbbd9f')
    for i in range(7):
        c = ['#2a2226', '#6a3a22', '#b3402f', '#e8e2d6', '#2f4a72', '#8a5a34'][rng2.randrange(6)]; x = 22 + i * 143
        for q in (0, 56): d.pieslice([x + q, y + 40, x + q + 62, y + 130], 180, 360, fill=c); d.rectangle([x + q + 2, y + 84, x + q + 60, y + 104], fill=c); d.rectangle([x + q, y + 98, x + q + 62, y + 106], fill='#1c1a1c'); d.ellipse([x + q + 18, y + 48, x + q + 44, y + 72], fill='#d8cbb0')
add(done(im), None, .7)
# 31 spare parts: a dark wall full of hanging packs, belts and lamps over shelves of worn boxes
for _ in range(24): rng2.randrange(5)  # keeps the later pictures as they were
r3 = random.Random(31); im, d = canvas('#34363a'); DULL = ['#8f4a40', '#a8894e', '#5a6f82', '#55705f', '#a9a59a', '#6e6a66', '#c4bda8']
for y in (26, 236, 440): d.rectangle([0, y, S * 2, y + 6], fill='#6d7274')
for r in range(3):
    x = 6
    while x < S * 2 - 40:
        y, k, w = 32 + r * 207 + r3.randint(0, 8), r3.random(), r3.randint(40, 74); c = r3.choice(DULL); hh = r3.randint(110, 178)
        d.line([(x + w / 2, y - 8), (x + w / 2, y + 10)], fill='#8c9092', width=4)
        if k < .56: d.rectangle([x, y + 8, x + w, y + hh], fill='#cfcabb' if k < .3 else c); d.rectangle([x, y + 8, x + w, y + 34], fill=c if k < .3 else '#d8d2c0'); d.rounded_rectangle([x + 8, y + 48, x + w - 8, y + hh - 14], 8, fill=r3.choice(['#25272a', '#7d8386', '#3b3d42', '#b9babb']))
        elif k < .74: d.ellipse([x, y + 10, x + w, y + 30 + w], outline='#1c1d20', width=11)
        elif k < .88: w += 24; d.ellipse([x, y + 10, x + w, y + 10 + w], fill='#9da3a5'); d.ellipse([x + 14, y + 24, x + w - 14, y + w - 4], fill=r3.choice(['#d9d4bf', '#a85a3c', '#dfe4e4']))
        else: d.rounded_rectangle([x, y + 6, x + w * .6, y + 176], 10, fill=r3.choice(['#1d1e21', '#54423a', '#8f4a40']))
        x += w + r3.randint(5, 16)
for r in range(3):
    y = 652 + r * 124; x = 4; d.rectangle([0, y + 112, S * 2, y + 122], fill='#7a5f44')
    while x < S * 2 - 50:
        w = r3.randint(56, 118); h = r3.randint(58, 100)
        if r3.random() < .1: x += w; continue
        c = r3.choice(DULL + ['#a5835c', '#a5835c', '#94754f']); d.rectangle([x, y + 112 - h, x + w, y + 112], fill=c); d.rectangle([x + 8, y + 122 - h, x + w * .6, y + 134 - h], fill='#ddd6c4'); d.rectangle([x + w - 4, y + 112 - h, x + w, y + 112], fill='#2a2826'); x += w + r3.randint(2, 7)
add(done(im), None, .7)
# 32 books and stationery
im, d = canvas('#6a4a34')
for r in range(6):
    y = 14 + r * 168; x = 10
    while x < D - 16:
        w = rng2.randint(16, 40); h = rng2.randint(96, 138); c = PA[rng2.randrange(10)]; d.rectangle([x, y + 142 - h, x + w, y + 142], fill=c); d.rectangle([x + 3, y + 142 - h * .75, x + w - 3, y + 142 - h * .62], fill='#f0e4c4'); x += w + 3 + (46 if rng2.random() < .06 else 0)
    d.rectangle([0, y + 142, D, y + 166], fill='#9a7450')
add(done(im), None, .8)
# 33 barber: tiled wall, mirrors, bottles, a poster of hair styles
im, d = canvas('#cfe0dc')
for x in range(0, D, 64): d.line([x, 0, x, D], fill='#a9c0bc', width=4)
for y in range(0, D, 64): d.line([0, y, D, y], fill='#a9c0bc', width=4)
for x in (70, 560): d.rectangle([x, 150, x + 390, 610], fill='#7a4a30'); d.rectangle([x + 20, 170, x + 370, 590], fill='#8fb0b8'); d.polygon([(x + 60, 590), (x + 210, 170), (x + 290, 170), (x + 140, 590)], fill='#b4ccd0')
d.rectangle([0, 660, D, 700], fill='#8a5a38')
for i in range(17): x = 40 + i * 58; h = rng2.randint(44, 84); d.rectangle([x, 660 - h, x + 28, 660], fill=PA[rng2.randrange(10)]); d.rectangle([x + 8, 646 - h, x + 20, 660 - h], fill='#2a2a2e')
d.rectangle([0, 700, D, D], fill='#5f7f82')
for x in (150, 640): d.rounded_rectangle([x, 760, x + 230, D], 30, fill='#8a2a2a')
d.rectangle([330, 20, 700, 120], fill='#c8342c'); d.rectangle([350, 44, 680, 96], fill='#f7ead0'); add(done(im), None, .3)
# 34 cement lattice (jali): two leaves and a ring in each square
im, d = canvas('#e6ddca'); dk = '#4a443e'
for (x, y) in [(0, 0), (512, 0), (0, 512), (512, 512)]:
    for (a, b, c1, d1) in [(80, 80, 236, 236), (276, 80, 432, 236), (80, 276, 236, 432), (276, 276, 432, 432)]: d.ellipse([x + a, y + b, x + c1, y + d1], fill=dk)
    d.rectangle([x + 236, y + 36, x + 276, y + 476], fill='#e6ddca'); d.rectangle([x + 36, y + 236, x + 476, y + 276], fill='#e6ddca'); d.ellipse([x + 186, y + 186, x + 326, y + 326], fill='#e6ddca'); d.ellipse([x + 220, y + 220, x + 292, y + 292], fill=dk); d.rectangle([x, y, x + 512, y + 30], fill='#d6ccb6'); d.rectangle([x, y, x + 30, y + 512], fill='#d6ccb6')
j = done(im); add(j, h2n(j.mean(2), 2.0), .85)
# 35 old asphalt of a service lane: patched, dusty, with fine stones
g = .80 + noise(6, .22) + noise(24, .12) + rng.random((S, S)).astype(np.float32) * .13; g = np.clip(g, .3, 1); add(np.dstack([g, g * .985, g * .96]), h2n(noise(64, .5) + noise(128, .3), 1.2), .9)

N = len(L); W = 6; HH = (N + W - 1) // W
C = Image.new('RGB', (W * S, HH * S)); NN = Image.new('RGB', (W * S, HH * S))
for i, (c, n, r) in enumerate(L):
    n = np.asarray(n, np.float32); n = n / np.linalg.norm(n, axis=2, keepdims=True)
    at = ((i % W) * S, (i // W) * S)
    C.paste(Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)), at)
    q = np.dstack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, r]); NN.paste(Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8)), at)
C.save(f'{OUT}/walls_c.webp', quality=86, method=6); NN.save(f'{OUT}/walls_n.webp', quality=90, method=6)
print(N, 'layers', os.path.getsize(f'{OUT}/walls_c.webp') // 1024, os.path.getsize(f'{OUT}/walls_n.webp') // 1024, 'KB')
