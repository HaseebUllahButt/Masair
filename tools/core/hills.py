# The real Margalla and Murree hills as seen from Murree Road, from open height tiles (AWS Terrain Tiles, zoom 11).
# Usage: python3 tools/core/hills.py <folder with x_y.png tiles> <out file>.  Heights are drawn 1.9 times taller.
import sys, math, numpy as np
from PIL import Image
src, out = sys.argv[1:3]; X0, X1, Y0, Y1 = 1438, 1441, 816, 820
H = np.zeros(((Y1-Y0+1)*256, (X1-X0+1)*256), np.float32)
for x in range(X0, X1+1):
    for y in range(Y0, Y1+1):
        a = np.asarray(Image.open(f'{src}/{x}_{y}.png').convert('RGB')).astype(np.float32); H[(y-Y0)*256:(y-Y0+1)*256, (x-X0)*256:(x-X0+1)*256] = a[..., 0]*256 + a[..., 1] + a[..., 2]/256 - 32768
def height(x, z):
    lon = 73.0650 + x / (math.cos(math.radians(33.6)) * 111320); lat = 33.6 - z / 110574; n = 2048
    u = ((lon + 180) / 360 * n - X0) * 256; v = ((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n - Y0) * 256
    if not (1 < u < H.shape[1]-2 and 1 < v < H.shape[0]-2): return None
    return float(H[int(v), int(u)])
CX, CZ = 900, -4200; az = np.radians(np.arange(-84, 104.1, 0.75)); R = [10500 * (56000/10500) ** (i/46) for i in range(47)]
rng = np.random.default_rng(3); V = np.zeros((len(R), len(az), 3), np.float32)
for j, r in enumerate(R):
    for i, a in enumerate(az):
        aa = a + math.radians(0.75) * rng.uniform(-.32, .32); rr = r * (1 + rng.uniform(-.011, .011)); x, z = CX + math.sin(aa)*rr, CZ - math.cos(aa)*rr
        # keep the crests: take the high point near the sample
        hs = [height(x + dx*rr*.004, z + dz*rr*.004) for dx in (-1, 0, 1) for dz in (-1, 0, 1)]; hs = [h for h in hs if h is not None]
        h = (max(hs)*.65 + sum(hs)/len(hs)*.35) if hs else 540
        e = min(1, (az[-1]-a)/.35, (a-az[0])/.35); V[j, i] = (x, 25 + max(0, h - 585) * 1.9 * max(0, e), z)
idx = []
n = len(az)
for j in range(len(R)-2, -1, -1):          # far rows first, so near hills are painted over them
    for i in range(n-1):
        a, b, c, d = j*n+i, j*n+i+1, (j+1)*n+i, (j+1)*n+i+1
        for t in ((a, b, c), (b, d, c)) if (i+j) % 2 else ((a, d, c), (a, b, d)):
            if max(V.reshape(-1, 3)[k][1] for k in t) > 45: idx.append(t)
idx = np.array(idx, np.uint32); used, inv = np.unique(idx, return_inverse=True); P = V.reshape(-1, 3)[used]; I = inv.reshape(-1).astype(np.uint16)
q = np.round(P / 2).astype(np.int16)   # 2 m steps
open(out, 'wb').write(np.array([len(q), len(I)], np.uint32).tobytes() + q.tobytes() + (b'\0\0' if len(q) % 2 else b'') + I.tobytes())
print('points', len(q), 'triangles', len(I)//3, 'top', P[:, 1].max())
