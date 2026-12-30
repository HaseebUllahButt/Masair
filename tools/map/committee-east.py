"""Add the diagonal steps of OSM 1302809167 after ways.mjs."""
import json
from math import cos, sin, pi, atan2, hypot
from pathlib import Path

path = Path('public/map/metro.json')
metro = json.loads(path.read_text())
i = next(i for i, st in enumerate(metro['stations']) if 'Committee' in st['name'])
st = metro['stations'][i]
a = pi - st['heading']
c, s = cos(a), sin(a)


def at(u, v):
    return [round(st['x']+u*c+v*s, 2), round(st['z']-u*s+v*c, 2)]


def zone(kind, poly):
    zones.append(dict(kind=kind, station=i, poly=poly,
                      y0=st['y']-(16 if kind == 'stairs' else .1), y1=st['y']+1.7))


# Keep the gateway at the south end of the hall. Follow the turn to the pavement.
x, z = -31.6, -55.4
dx, dz = -9.8, -12.75
run, angle = hypot(dx, dz), atan2(dx, dz)
metro['access'][i] = [row for row in metro['access'][i] if row[0] > 0]
metro['access'][i].append([x, z, 1.58, run, angle])
zones = metro['zones'] = [q for q in metro['zones'] if q.get('station') != i]
zone('stairs', [at(x+u*cos(angle)+d*sin(angle), z-u*sin(angle)+d*cos(angle))
                for u,d in [(-1.72,-.28),(1.72,-.28),(1.72,run+.58),(-1.72,run+.58)]])
zone('landing', [at(x,z-1.56), at(-7.7,z-1.56), at(-7.7,z+1.56), at(x,z+1.56)])
zone('landing', [at(-10.7,z+1.56), at(-7.7,z+1.56), at(-7.7,-38.5), at(-10.7,-38.5)])
path.write_text(json.dumps(metro, separators=(',', ':'), ensure_ascii=False))
