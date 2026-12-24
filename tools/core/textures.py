# Makes the ground textures in public/tex/core from CC0 sources (see CREDITS.md).
# Usage: python3 -I tools/core/textures.py <folder with the unpacked downloads> <out folder>
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
src, out = sys.argv[1], sys.argv[2]
N = 1024
def img(p, n=N, m='RGB'): return np.asarray(Image.open(f'{src}/{p}').convert(m).resize((n, n), Image.LANCZOS)).astype(np.float32) / 255
def save(a, name, q=88): Image.fromarray(np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)).save(f'{out}/{name}.webp', quality=q, method=6)
def lum(a): return a @ np.array([.2126, .7152, .0722], np.float32)
def even(a, mean, flat=0.75):
    """evens out big light and dark areas (so tiling does not show) and sets the average brightness"""
    k = np.asarray(Image.fromarray((np.tile(lum(a), (3, 3)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(90))).astype(np.float32)[N:2*N, N:2*N] / 255
    g = (k.mean() / np.maximum(k, .02)) ** flat
    a = a * g[..., None]; return np.clip(a * (mean / lum(a).mean()), 0, 1)
def nr(nor, rough): return np.dstack([nor[..., 0], nor[..., 1], rough])
def from_height(h, k):
    dx = (np.roll(h, 1, 1) - np.roll(h, -1, 1)) * k; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k; l = np.sqrt(dx*dx + dy*dy + 1)
    return np.dstack([dx / l * .5 + .5, -dy / l * .5 + .5])   # OpenGL style: +y up in the picture
def noise(n, cells, seed, octs=4):
    r = np.random.default_rng(seed); o = np.zeros((n, n), np.float32); amp = 1; tot = 0
    for _ in range(octs):
        g = r.random((cells, cells)).astype(np.float32); x = np.arange(n) * cells / n; i = np.floor(x).astype(int); f = x - i; f = f*f*(3-2*f); j = (i + 1) % cells
        a = g[i][:, i] * (1-f)[None] + g[i][:, j] * f[None]; b = g[j][:, i] * (1-f)[None] + g[j][:, j] * f[None]
        o += amp * (a * (1-f)[:, None] + b * f[:, None]); tot += amp; amp *= .5; cells *= 2
    return o / tot
def acg(n): return f'{n}/{n}_1K-JPG_'
# --- layers ---
def pavers():
    # herringbone tuff tiles, 10 x 20 cm, grey with some brick red ones; 1.6 m per tile of texture
    n = 1024; U = 16; c = n // U; h = np.zeros((n, n), np.float32); col = np.zeros((n, n, 3), np.float32); r = random.Random(4)
    mask = Image.new('L', (c * 2, c), 0); ImageDraw.Draw(mask).rounded_rectangle((3, 3, c*2-4, c-4), 7, fill=255); bev = np.asarray(mask.filter(ImageFilter.GaussianBlur(2.2))).astype(np.float32) / 255
    used = np.zeros((U, U), bool)
    for y in range(U):
        for x in range(U):
            if used[y, x]: continue
            k = (x - y) % 4   # classic 2x1 herringbone on a grid
            if k == 0: cells = [(y, x), (y, (x+1) % U)]; b = bev
            elif k == 3: cells = [(y, x), ((y+1) % U, x)]; b = bev.T
            else: continue
            red = r.random() < .16; v = .80 + r.random() * .34; base = np.array([.52, .30, .235] if red else [.47, .455, .43]) * v; lift = r.random() * .22
            yy, xx = np.meshgrid(np.arange(y*c, y*c + b.shape[0]) % n, np.arange(x*c, x*c + b.shape[1]) % n, indexing='ij')
            h[yy, xx] = b * (.85 + lift); col[yy, xx] = np.array([.17, .145, .12]) + (base - np.array([.17, .145, .12])) * np.clip(b * 1.5 - .3, 0, 1)[..., None]
            for q in cells: used[q] = True
    g = noise(n, 128, 5, 2); d = noise(n, 5, 6, 4); col *= (.86 + .28 * g)[..., None]; dust = np.clip((d - .45) * 2.2, 0, .55)[..., None]; col = col * (1 - dust) + np.array([.50, .42, .335]) * dust
    return col, np.dstack([from_height(h + g * .06, 3.2), np.full((n, n), .86) - h * .08])
P, PN = pavers()
C, CN = img(acg('Concrete034') + 'Color.jpg'), nr(img(acg('Concrete034') + 'NormalGL.jpg'), img(acg('Concrete034') + 'Roughness.jpg', m='L'))
D, DN = img('dry_ground_01_diff.jpg'), nr(img('dry_ground_01_nor_gl.jpg'), img('dry_ground_01_rough.jpg', m='L'))
S, SN = img('sandy_gravel_02_diff.jpg'), nr(img('sandy_gravel_02_nor_gl.jpg'), img('sandy_gravel_02_rough.jpg', m='L'))
G, GN = img(acg('Ground037') + 'Color.jpg'), nr(img(acg('Ground037') + 'NormalGL.jpg'), img(acg('Ground037') + 'Roughness.jpg', m='L'))
for i, (a, n, m) in enumerate([(C, CN, .60), (P, PN, .42), (S, SN, .45), (G, GN, .30)]):
    save(even(a, m, .55), f'lay{i}'); save(n, f'lay{i}_nr', 90)
# --- asphalt: a dark smooth one, a cracked older one ---
A, AN = img(acg('Asphalt025C') + 'Color.jpg'), nr(img(acg('Asphalt025C') + 'NormalGL.jpg'), img(acg('Asphalt025C') + 'Roughness.jpg', m='L'))
save(even(A, .22, .8), 'asphalt'); save(AN, 'asphalt_nr', 90)
# --- wear over 32 x 32 m of road: R patches, G cracks, B broad stains, all repeat ---
W = 2048; r = random.Random(11); px = W / 32
def draw(fn, blur=0):
    im = Image.new('L', (W * 3, W * 3), 0); fn(ImageDraw.Draw(im)); a = np.asarray(im).reshape(3, W, 3, W).max((0, 2)); im = Image.fromarray(a)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(blur)) if blur else im).astype(np.float32) / 255
def patch(d):
    for _ in range(9):
        w, l = r.uniform(.6, 2.6) * px, r.uniform(1.4, 7) * px; x, y = W + r.random() * W, W + r.random() * W; j = lambda: r.uniform(-.06, .06) * px
        d.polygon([(x+j(), y+j()), (x+w+j(), y+j()), (x+w+j(), y+l+j()), (x+j(), y+l+j())], fill=r.randint(110, 255))
    for x0 in (.31, .72):   # a long pipe trench, filled again
        d.rectangle((W + x0*W, 0, W + x0*W + .75*px, W*3), fill=120)
def cracks(d):
    for _ in range(46):
        x, y = W + r.random() * W, W + r.random() * W; a = r.choice([0, math.pi/2, math.pi/2]) + r.uniform(-.5, .5); w = r.choice([1, 1, 2, 3])
        for _ in range(r.randint(20, 90)):
            a += r.uniform(-.5, .5); n = (x + math.cos(a) * 9, y + math.sin(a) * 9); d.line((x, y, *n), fill=r.randint(120, 255), width=w); x, y = n
            if r.random() < .03: a += r.choice([-1, 1]) * 1.1
def tar(d):
    for _ in range(7):
        x, y = W + r.random() * W, W + r.random() * W; a = r.choice([0, math.pi/2]) + r.uniform(-.2, .2)
        for _ in range(r.randint(30, 110)):
            a += r.uniform(-.22, .22); n = (x + math.cos(a) * 10, y + math.sin(a) * 10); d.line((x, y, *n), fill=150, width=6); x, y = n
edge = draw(patch, 1.2); cr = np.maximum(draw(cracks, .8) * 1.4, draw(tar, 1.5) * .8); st = noise(W, 6, 9, 5); st = np.clip((st - .5) * 2.4 + .5, 0, 1)
save(np.dstack([edge, np.clip(cr, 0, 1), st]), 'wear', 86)
# leather grain for the gloves and jacket
L = img(acg('Leather026') + 'NormalGL.jpg', 512); LR = img(acg('Leather026') + 'Roughness.jpg', 512, 'L'); save(nr(L, LR), 'leather_nr', 90)
