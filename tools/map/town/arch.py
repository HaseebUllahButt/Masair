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


# Straight axis from the veranda to T2 Plaza. Use the same line in both cells.
DX, DZ = 8600, -9100
L = hypot(DX, DZ)
RIM = 500 + 320  # half the lane plus the walk under the arches


def point(u, side):
    return [round(52800+u), round(-406250+(DZ*u+side*RIM*L)/DX)]


def cross(a, b, side, offset=0):
    # Intersection of the paving edge with the existing road or shop apron.
    slope = (b[0]-a[0])/(b[1]-a[1])
    x = a[0]-52800 + offset + slope*(-406250-a[1]+side*RIM*L/DX)
    return point(x/(1-slope*DZ/DX), side)


def paving(road):
    # The apron bends between its two intersections with the lane.
    assert road[1:5] == [[51967,-402354],[51461,-406159],[51446,-406223],[47348,-417915]]
    sides = []
    for side in (-1, 1):
        j = 3 if side < 0 else 1
        sides.append([cross(road[1],road[2],side), cross(road[j],road[j+1],side,1300),
                      point(7200,side), point(DX-side*RIM*DZ/L,side)])
    north, south = sides
    road[2:2] = [south[0],north[0]]
    # The first and last pairs give both cuts across the shop apron.
    return north[:3]+south[2::-1], north[2:]+south[:1:-1]


def add():
    index = read('index')
    old = index['edges'][66]
    assert old[15] == 233822661 and len(index['edges']) == 469 and len(index['nodes']) == 387
    cells = {key: read(key) for key in old[13]+['3_-21']}
    west, east = cells['2_-21'], cells['3_-21']
    line = next(row for e, _, row in west['edges'] if e == 66)
    start = [*cross(line[36],line[37],0),835]
    line.insert(37,start)
    mid, end = [52800,-406250,835], [61400,-415350,835]
    index['nodes'].extend([[387, *start, 'plain', None], [388, *end, 'end', None]])
    # Split the main road on its existing line, retaining its way, direction and path.
    tail = old.copy()
    tail[:2] = [469, 387]
    old[2], old[13] = 387, ['2_-21']
    index['edges'].extend([tail, [470, 387, 388, 'Commercial Market lane', '', 'walk', 10, 0,
                                 False, 10, 'paving_stones', 0, 0, ['2_-21','3_-21'], 'arcade', -125848951]])
    index['cuts'].append(470)
    cut = round(sum(dist(a[:2], b[:2]) for a,b in zip(line[:37],line[1:])))
    for cell in cells.values():
        for row in cell['edges']:
            if row[0] == 66:
                row[:2] = [469, max(0,row[1]-36)]
        for p in cell['plots']:
            if p[1] == 66 and p[3] >= cut:
                p[1], p[3], p[4] = 469, p[3]-cut, p[4]-cut
    # The lane replaces the two estimated stalls beside the veranda.
    west['plots'] = [p for i,p in enumerate(west['plots']) if i not in (44,45)]
    west['edges'].append([66, 0, line[:38]])
    del line[:37]
    border = [*point(7200,0),835]
    path = [start]+samples(start,mid)+samples(mid,border)
    west['edges'].append([470,0,path])
    east['edges'].append([470,len(path)-1,[border]+samples(border,end)])
    for cell, ring in zip((west,east), paving(west['asphalt'][0][0])):
        cell['arcade'] = len(cell['asphalt'])
        cell['asphalt'].append([ring])
    for name, cell in cells.items():
        write(name,cell)
    write('index',index)


if __name__ == '__main__':
    add()
