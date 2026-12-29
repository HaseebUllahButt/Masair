#!/usr/bin/env python3
"""Draws the leaf sheet of all trees, bushes and grass: python3 tools/city/leaves.py [preview.png]
Writes public/tex/city/leaves.webp, 1024 x 1024: three columns of four pictures, each one cluster of leaves whose twig
starts at the middle of its upper edge, and two strips of bark on the right that repeat downwards.
The colours are pale: the shape gives the green (src/city/tree-shapes.js). All of it is drawn here, no photos."""
import hashlib, json, math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S, N = 4, 256                      # drawn four times larger; points of one picture
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/tex/city/leaves.webp')

class Tile:
    def __init__(self, seed):
        self.im = Image.new('RGBA', (N * S, N * S), (0, 0, 0, 0)); self.d = ImageDraw.Draw(self.im); self.R = random.Random(seed)
    def poly(self, pts, c): self.d.polygon([(x * N * S, y * N * S) for x, y in pts], fill=(*[max(0, min(255, int(v * 255))) for v in c], 255))
    def line(self, pts, w, c):
        for a, b in zip(pts, pts[1:]):
            l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1; nx, ny = -(b[1] - a[1]) / l * w / 2, (b[0] - a[0]) / l * w / 2
            self.poly([(a[0] + nx, a[1] + ny), (b[0] + nx, b[1] + ny), (b[0] - nx, b[1] - ny), (a[0] - nx, a[1] - ny)], c)
    def leaf(self, x, y, a, l, w, tone, shape='oval', bend=0.0, warm=0.0):
        """a leaf from its stalk: place, way, length, width, how light. Two halves of different light and a pale vein"""
        prof = {'oval': lambda t: math.sin(math.pi * t ** .8), 'lance': lambda t: math.sin(math.pi * t ** .62) ** 1.15, 'heart': lambda t: min(1, 3.6 * t) ** .6 * (1 - t) ** .62 * 1.25,
                'drop': lambda t: math.sin(math.pi * t ** 1.25) ** .8, 'needle': lambda t: 1 - t * .8}[shape]
        n, mid, L, Rr = 9, [], [], []; px, py, aa = x, y, a
        for i in range(n + 1):
            t = i / n; q = prof(t) * w / 2; nx, ny = -math.sin(aa), math.cos(aa); mid.append((px, py)); L.append((px + nx * q, py + ny * q)); Rr.append((px - nx * q, py - ny * q)); aa += bend / n; px += math.cos(aa) * l / n; py += math.sin(aa) * l / n
        c = lambda k: (k * (1 + warm * .16), k, k * (1 - .10 - warm * .3)); up = 1 if math.cos(a) > 0 else -1
        self.poly(L + mid[::-1], c(tone * (1 - .10 * up))); self.poly(Rr + mid[::-1], c(tone * (1 + .10 * up)))
        if l > .06 and shape != 'needle': self.line(mid[:-1], max(.0022, w * .06), c(min(1, tone * 1.22)))
    def twig(self, a, b, w, sag=0.0, tone=.42):
        pts = []
        for i in range(9): t = i / 8; pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * math.sin(math.pi * t)))
        self.line(pts, w, (tone * 1.05, tone * .85, tone * .62)); return pts
    def done(self):
        a = self.im.resize((N, N), Image.BOX); p = np.asarray(self.im).astype(float); al = p[..., 3:] / 255
        def down(q): return q.reshape(N, S, N, S, -1).mean((1, 3))
        w = down(al); rgb = down(p[..., :3] * al) / np.maximum(w, 1e-4); al = w[..., 0]
        al[:2] = al[-2:] = 0; al[:, :2] = al[:, -2:] = 0
        # the colour of the leaves goes on beyond their edge: no dark rim in the small copies
        k = (al > .5).astype(float); fill, mass = rgb * k[..., None], k.copy(); out = rgb.copy(); have = k > 0
        for r in (1, 2, 4, 8, 16, 32, 64):
            f = lambda q: np.asarray(Image.fromarray(q.astype(np.float32)).filter(ImageFilter.BoxBlur(r))) if False else blur(q, r)
            m = f(mass); c = np.stack([f(fill[..., i]) for i in range(3)], -1) / np.maximum(m, 1e-6)[..., None]; new = ~have & (m > 1e-3); out[new] = c[new]; have |= new
        out[~have] = out[have].mean(0) if have.any() else 160
        return np.concatenate([out, al[..., None] * 255], -1)

def blur(q, r):
    for ax in (0, 1):
        c = np.cumsum(np.pad(q, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode='constant'), axis=ax); n = q.shape[ax]
        q = (np.take(c, np.arange(2 * r + 1, n + 2 * r + 1), ax) - np.take(c, np.arange(0, n), ax)) / (2 * r + 1)
    return q

def sprays(t, branches, step, put, twig=.006, back=.55):
    """twigs with leaves, the ones behind first and darker"""
    R = t.R; k = 0
    for i, (a, b, sag) in enumerate(branches):
        far = i / max(1, len(branches) - 1); pts = t.twig(a, b, twig * (1.2 - .5 * far), sag, .34 + .12 * far); l = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(2, int(l / step))
        for j in range(n + 1):
            q = (j + .4) / (n + .4); f = min(7.999, q * 8); u = int(f); p, r = pts[u], pts[u + 1]; f -= u; x, y = p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f; way = math.atan2(r[1] - p[1], r[0] - p[0]); k += 1
            put(t, x, y, way, k, back + (1 - back) * far * R.uniform(.82, 1.0) + R.uniform(-.09, .09), q)

def inside(x, y, m=.03): return m < x < 1 - m and m < y < 1 - m
def eucalyptus(seed):
    """thin twigs that hang down, with long narrow leaves that hang too, each its own way"""
    t = Tile(seed); R = t.R; B = []
    for i in range(24): u = (i * .618) % 1; x = .5 + (u - .5) * .22; e = .5 + (u - .5) * .88 + R.uniform(-.05, .05); B.append(((x, .015 + .05 * R.random()), (e, R.uniform(.42, .86) * (1 - .35 * abs(u - .5) * 2)), -R.uniform(.02, .12)))
    R.shuffle(B)
    def put(t, x, y, way, k, tone, q):
        for _ in range(R.choice((1, 2, 2, 3))):
            a = math.pi / 2 + R.gauss(0, .42) + (way - math.pi / 2) * .3; l = R.uniform(.085, .165); x1, y1 = x + R.uniform(-.02, .02), y + R.uniform(-.02, .02)
            if inside(x1 + math.cos(a) * l, y1 + math.sin(a) * l) and inside(x1, y1, .012): t.leaf(x1, y1, a, l, R.uniform(.017, .026), tone * R.uniform(.86, 1.1), 'lance', R.uniform(-.5, .5), R.uniform(.2, .9) if R.random() < .16 else 0)
    sprays(t, B, .058, put, .0045, .42); return t.done()
def bough(seed, n, leaf, wide, shape, warm=.14, back=.40, blobs=7, size=.24, hang=.5, twigs=9):
    """a bough seen from its side: tufts of leaves on short twigs, with small holes and a ragged rim. Deep leaves are dark"""
    t = Tile(seed); R = t.R; C = [(.5, .25, size * .9)]
    for i in range(blobs - 1): a = i * 2.4 + R.uniform(-.3, .3); r = R.uniform(.16, .27); C.append((.5 + math.cos(a) * r * 1.12, .47 + math.sin(a) * r * 1.12, size * R.uniform(.62, .95)))
    for x, y, r in C[:twigs]: t.twig((.5 + R.uniform(-.05, .05), .13), (x + R.uniform(-.05, .05), y + r * .5), .007, -.03, .36)
    L = []
    for i in range(n):
        x, y, r = C[i % len(C)] if i % 3 else R.choice(C); a = R.uniform(0, 6.283); q = R.random() ** .5; L.append((R.random(), x + math.cos(a) * r * q, y + math.sin(a) * r * q * .92, a, q, y, r))
    L.sort()
    for z, x, y, a, q, cy, r in L: # a leaf points away from the middle of its tuft and hangs a little; the upper side of each tuft is lighter
        dx, dy = math.cos(a) * (.35 + q) + R.gauss(0, .45), math.sin(a) * (.35 + q) + hang + R.gauss(0, .4); w = math.atan2(dy, dx); l = leaf * R.uniform(.72, 1.18); tone = back + (.86 - back) * z ** .8 + .13 * (cy - y) / r + R.uniform(-.06, .06)
        if inside(x + math.cos(w) * l, y + math.sin(w) * l) and inside(x, y): t.leaf(x, y, w, l, l * wide * R.uniform(.72, 1.1), tone, shape, R.uniform(-.4, .4), R.uniform(.2, 1) if R.random() < warm else 0)
    return t.done()

def pine(seed):
    """one tuft at the end of a twig: very long needles that spread from it, the outer ones bend down"""
    t = Tile(seed); R = t.R; t.twig((.5, .02), (.5, .40), .020, 0, .40); N = []
    for i in range(125): N.append((R.random(), .5 + R.uniform(-.018, .018), .14 + .22 * R.random() ** .6, math.pi / 2 + R.gauss(0, .72)))
    N.sort()
    for z, x, y, a in N:
        a = max(-.35, min(math.pi + .35, a)); l = R.uniform(.50, .74) * (1 - .30 * abs(math.cos(a))); b = -.55 * math.cos(a) * R.uniform(.4, 1.2) * -1
        while l > .1 and not inside(x + math.cos(a - b * .5) * l, y + math.sin(a - b * .5) * l): l *= .94
        t.leaf(x, y, a, l, .0095, .40 + .50 * z + R.uniform(-.06, .06), 'needle', -b, R.uniform(.3, 1) if R.random() < .10 else 0)
    return t.done()
def feathers(seed, n=46, small=.040):
    """neem: long leaves that each carry two rows of small pointed ones, in loose sprays that arch over"""
    t = Tile(seed); R = t.R; L = []
    for i in range(n): a = i * 2.39996; r = .30 * ((i + .5) / n) ** .5; L.append((R.random(), .5 + math.cos(a) * r, .40 + math.sin(a) * r * .95, a))
    t.twig((.5, .05), (.5, .45), .008, 0, .36); L.sort()
    for z, x, y, a in L:
        w = math.atan2(math.sin(a) * .8 + .75, math.cos(a) + R.gauss(0, .25)); l = R.uniform(.17, .25); b = (math.pi / 2 - w) * .5; k = .38 + .46 * z; m = 7
        for j in range(m + 1):
            q = (j + .6) / (m + .6); c = w + b * q; px, py = x + math.cos(w + b * q * .5) * l * q, y + math.sin(w + b * q * .5) * l * q
            for s in (-1, 1) if j < m else (0,):
                u = c + s * R.uniform(.75, 1.0); d = small * (1.15 - .4 * abs(q - .45)) * R.uniform(.9, 1.15)
                if inside(px + math.cos(u) * d, py + math.sin(u) * d, .015): t.leaf(px, py, u, d, d * .40, k + R.uniform(-.06, .08), 'lance', R.uniform(-.2, .2) + s * -.3, R.uniform(.2, .8) if R.random() < .08 else 0)
    return t.done()
def ribbons(seed):
    """mast ashoka: long wavy leaves that hang close together"""
    t = Tile(seed); R = t.R; L = sorted((R.random(), .5 + (i * .618 % 1 - .5) * .80, R.uniform(.02, .62)) for i in range(120))
    for z, x, y in L:
        l = R.uniform(.24, .34)
        if y + l < .97 and abs(x - .5) < .46 - .12 * abs(y - .4): t.leaf(x, y, math.pi / 2 + (x - .5) * .5 + R.gauss(0, .16), l, R.uniform(.034, .046), .34 + .50 * z, 'lance', R.uniform(-.5, .5), 0 if R.random() > .06 else .6)
    return t.done()
def grass(seed):
    """a tuft that stands on the upper edge of its picture: thin blades that part and bend over, some dry, some with seeds"""
    t = Tile(seed); R = t.R; B = sorted((R.random(), R.uniform(-1, 1)) for _ in range(120))
    for z, u in B:
        l = R.uniform(.45, .90) * (1 - .30 * abs(u)); a = math.pi / 2 - u * R.uniform(.25, .75); b = -u * R.uniform(.2, 1.1); dry = R.random() < .28; x = .5 + u * .11 + R.uniform(-.03, .03)
        ex, ey = x + math.cos(a + b * .5) * l, .012 + math.sin(a + b * .5) * l
        if not inside(ex, ey): continue
        t.leaf(x, .006, a, l, R.uniform(.010, .017), .34 + .50 * z, 'needle', b, R.uniform(.6, 1.2) if dry else 0)
        if dry and R.random() < .4: t.leaf(ex - math.cos(a + b) * .05, ey - math.sin(a + b) * .05, a + b, .085, .017, .82, 'lance', 0, .8)
    return t.done()

def blossom(seed, n=95):
    """a bough full of small pale flowers, with a few leaves between them"""
    t = Tile(seed); R = t.R; C = [(.5 + math.cos(i * 2.4) * .24 * (i / 7) ** .5, .48 + math.sin(i * 2.4) * .24 * (i / 7) ** .5) for i in range(8)]; L = sorted((R.random(), *R.choice(C), R.uniform(0, 6.283), R.random() ** .5 * .17) for _ in range(n + 50))
    for i, (z, cx, cy, a, q) in enumerate(L):
        x, y = cx + math.cos(a) * q, cy + math.sin(a) * q
        if i % 3 == 0: t.leaf(x, y, a, .07, .04, .24 + .2 * z, 'oval'); continue
        r = R.uniform(.026, .038); k = .55 + .42 * z
        if not inside(x, y, .05): continue
        for j in range(5): w = a + j * 1.2566; t.leaf(x, y, w, r, r * .85, k * (1 + .08 * math.cos(w)), 'drop')
        t.leaf(x - .004, y, 0, .009, .009, .95, 'oval', 0, 2)
    return t.done()
def bark(seed, pale):
    """noise drawn out along the trunk. It repeats downwards"""
    R = np.random.default_rng(seed); h, w = 1024, 128
    def noise(tall, wide): # soft spots of this size in points, from -1 to 1
        fy, fx = np.fft.fftfreq(h)[:, None], np.fft.fftfreq(w)[None]; q = np.fft.ifft2(np.fft.fft2(R.normal(size=(h, w))) * np.exp(-2 * ((fy * tall) ** 2 + (fx * wide) ** 2) * 2.5)).real; return np.clip(q / q.std() / 2, -1, 1)[..., None]
    step = lambda q, at, soft: 1 / (1 + np.exp(-(q - at) / soft))
    if pale: # smooth and cream, with grey and tan patches where the skin peels
        c = np.array([.80, .77, .70]) + .05 * noise(50, 14); k = step(noise(90, 22), .22, .05); c = c * (1 - k) + np.array([.60, .58, .53]) * k; k = step(noise(60, 16), .5, .05) * .8; c = c * (1 - k) + np.array([.62, .50, .39]) * k; c = c + .03 * noise(6, 2)
    else: # fine shallow furrows that part and meet again
        q = np.abs(noise(30, 3)); c = np.array([.76, .71, .65]) * (.70 + .30 * np.clip(q * 2.2, 0, 1) ** .7) * (1 + .07 * noise(70, 20)) * (1 + .06 * noise(4, 2))
    return np.concatenate([np.clip(c, 0, 1) * 255, np.full((h, w, 1), 255.)], -1)

def frond(seed):
    """one long leaf of a palm: a rib with two rows of narrow leaflets that bend to the tip"""
    t = Tile(seed); R = t.R; n = 46
    for i in range(n):
        k = i / (n - 1); y = .10 + k * .74; l = .36 * math.sin(math.pi * (.12 + .80 * k)) ** .7
        for e in (-1, 1): a = math.pi / 2 - e * (1.12 - .72 * k + R.uniform(-.09, .09)); t.leaf(.5, y, a, l * R.uniform(.88, 1.04), .026, .48 + .36 * R.random(), 'lance', e * -.22, R.uniform(.3, .9) if R.random() < .06 else 0)
    t.twig((.5, .02), (.5, .92), .014, 0, .62); return t.done()
def fan(seed):
    """one leaf of a fan palm: a stalk and a half round of pointed blades"""
    t = Tile(seed); R = t.R; t.twig((.5, .02), (.5, .36), .018, 0, .55)
    for i in range(31): a = math.pi / 2 + (i / 30 - .5) * 3.7; t.leaf(.5, .40, a, (.52 - .10 * abs(i / 15 - 1)) * R.uniform(.92, 1), .040, .50 + .34 * R.random(), 'lance', R.uniform(-.1, .1), R.uniform(.3, .9) if R.random() < .08 else 0)
    return t.done()

TILES = [lambda: eucalyptus(3), lambda: eucalyptus(11), lambda: bough(5, 430, .066, .66, 'oval'),
         lambda: bough(8, 360, .080, .74, 'heart', size=.25), lambda: pine(4), lambda: grass(6), lambda: blossom(9), lambda: feathers(12), lambda: bough(14, 210, .105, .60, 'heart', warm=.05, back=.34, size=.26), lambda: ribbons(16), lambda: frond(21), lambda: fan(22)]
def pack(im, folder, quality): # AVIF beside the WebP, and its number in the list that vite.config.js reads
    at = ROOT.replace('/tex/city/', f'/tex/{folder}/'); im.save(at[:-5] + '.avif', quality=quality, subsampling='4:2:0', speed=2); LIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../core/avif.json')
    known = json.load(open(LIST)); known[folder + '/leaves'] = hashlib.sha256(open(at, 'rb').read()).hexdigest()[:12]; json.dump(dict(sorted(known.items())), open(LIST, 'w'), indent=1); open(LIST, 'a').write('\n'); print(at[:-5], os.path.getsize(at[:-5] + '.avif'))
if __name__ == '__main__':
    A = np.zeros((1024, 1024, 4))
    for i, f in enumerate(TILES):
        if f: x, y = i % 3 * N, i // 3 * N; A[y:y + N, x:x + N] = f()
    A[:, 768:896] = bark(1, False); A[:, 896:] = bark(2, True)
    im = Image.fromarray(np.clip(A + .5, 0, 255).astype(np.uint8), 'RGBA'); im.save(ROOT, quality=62, alpha_quality=70, method=6, exact=True); pack(im, 'city', 33); small = im.resize((512, 512), Image.LANCZOS); small.save(ROOT.replace('/tex/city/', '/tex/low/'), quality=55, alpha_quality=60, method=6, exact=True); pack(small, 'low', 36); print(os.path.getsize(ROOT), 'bytes')
    if len(sys.argv) > 1: bg = Image.new('RGBA', im.size, (150, 170, 190, 255)); T = Image.composite(im, bg, im.getchannel('A')); T.convert('RGB').save(sys.argv[1])
