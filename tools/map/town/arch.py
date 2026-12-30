"""Add the estimated Commercial Market lane to the saved Pindi map. Units are cm."""
import json
from math import ceil, dist, hypot
from pathlib import Path

ROOT = Path('public/map/town')


def read(key):
    return json.loads((ROOT / (key + '.json')).read_bytes())


def write(key, data):
    (ROOT / (key + '.json')).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '\n')


def samples(a, b):
    n = ceil(dist(a, b) / 399)
    return [[round(u + (v-u)*i/n) for u, v in zip(a, b)] for i in range(1, n+1)]


def xy(p):
    return [round(p[0]),round(p[1])]


def direction(a, b):
    dx, dz = b[0]-a[0], b[1]-a[1]
    return dx/hypot(dx,dz), dz/hypot(dx,dz)


def move(p, axis, u, v):
    x, z = axis
    return p[0]+x*u-z*v, p[1]+z*u+x*v


def miter(p, a, b, v):
    k = v/(1+a[0]*b[0]+a[1]*b[1])
    return xy((p[0]-(a[1]+b[1])*k, p[1]+(a[0]+b[0])*k))


def cross(road, p, axis, apron=0):
    # Intersect the extended lane edge with the road or the outer apron.
    for a,b in zip(road,road[1:]):
        dx,dz = b[0]-a[0], b[1]-a[1]
        t = ((p[0]-a[0]-apron)*axis[1]-(p[1]-a[1])*axis[0])/(dx*axis[1]-dz*axis[0])
        if 0 <= t <= 1:
            return xy((a[0]+dx*t+apron, a[1]+dz*t))
    raise ValueError('Lane misses the road')


def paving(road, start, a, b, end):
    # Fit the walking space between the shops. Beyond their corners the
    # two 3.2 m walks under the arches run right to the walls.
    assert road[1:5] == [[51967,-402354],[51461,-406159],[51446,-406223],[47348,-417915]]
    first, middle, last = direction(start,a), direction(a,b), direction(b,end)
    sides, tips = [], []
    for sign, clear in [(-1,2500),(1,2000)]:
        narrow, wide = sign*570, sign*820
        at = clear-dist(start[:2],a[:2])
        corner = miter(a,first,middle,narrow)
        bend = miter(b,middle,last,wide)
        border = xy(move(bend,last,(60000-bend[0])/last[0],0))
        sides.append([cross(road[1:5],corner,first),corner,cross(road[1:5],corner,middle,1300),
                      xy(move(a,middle,at,narrow)), xy(move(a,middle,at+300,wide)),bend,border])
        tips.append(xy(move(end,last,0,wide)))
    north,south = sides
    # Keep the two vertices where the old road bends across the mouth.
    turn = road[2:4]
    road[2:4] = [south[0],*turn,north[0]]
    return north+south[::-1]+turn, [north[-1],*tips,south[-1]]


def add():
    index = read('index')
    old = index['edges'][66]
    assert old[15] == 233822661 and len(index['edges']) == 469 and len(index['nodes']) == 387
    cells = {key: read(key) for key in old[13]+['3_-21']}
    west, east = cells['2_-21'], cells['3_-21']
    line = next(row for e, _, row in west['edges'] if e == 66)
    a,b,end = [52300,-406560,841], [54600,-407980,841], [61400,-415350,841]
    start = [*cross(line[32:34],a,direction([51060,-406330],a)),841]
    line.insert(33,start)
    index['nodes'].extend([[387, *start, 'plain', None], [388, *end, 'end', None]])
    # Split the main road on its existing line, retaining its way, direction and path.
    tail = old.copy()
    tail[:2] = [469, 387]
    old[2], old[13] = 387, ['2_-21']
    index['edges'].extend([tail, [470, 387, 388, 'Commercial Market lane', '', 'walk', 10, 0,
                                 False, 10, 'paving_stones', 0, 0, ['2_-21','3_-21'], 'arcade', -125848951]])
    index['cuts'].append(470)
    cut = round(sum(dist(a[:2], b[:2]) for a,b in zip(line[:33],line[1:])))
    for cell in cells.values():
        for row in cell['edges']:
            if row[0] == 66:
                row[:2] = [469, max(0,row[1]-32)]
        for p in cell['plots']:
            if p[1] == 66 and p[3] >= cut:
                p[1], p[3], p[4] = 469, p[3]-cut, p[4]-cut
    # The lane replaces the two estimated stalls at Rasheed Sweets.
    west['plots'] = [p for i,p in enumerate(west['plots']) if i not in (44,45)]
    west['edges'].append([66, 0, line[:34]])
    del line[:33]
    border = [60000,round(b[1]+5400*(end[1]-b[1])/6800),841]
    path = [start]+samples(start,a)+samples(a,b)+samples(b,border)
    west['edges'].append([470,0,path])
    east['edges'].append([470,len(path)-1,[border]+samples(border,end)])
    for cell, ring in zip((west,east), paving(west['asphalt'][0][0],start,a,b,end)):
        cell['arcade'] = len(cell['asphalt'])
        cell['asphalt'].append([ring])
    for name, cell in cells.items():
        write(name,cell)
    write('index',index)


if __name__ == '__main__':
    add()
