"""Restore surveyed station entrances after the base Metro passes."""
import json
from math import cos, sin, pi
from pathlib import Path

path = Path('public/map/metro.json')
m = json.loads(path.read_text())


def stairs(name, flights):
    i = next(i for i, st in enumerate(m['stations']) if name in st['name'])
    st = m['stations'][i]
    a = pi - st['heading']
    c, s = cos(a), sin(a)

    def at(u, v):
        return [round(st['x'] + c*u + s*v, 2), round(st['z'] - s*u + c*v, 2)]

    def keep(z):
        if z.get('station') is not None:
            return z['station'] != i
        if z['kind'] not in ('landing', 'stairs'):
            return True
        x, y = z['poly'][0]
        return (x-st['x'])**2 + (y-st['z'])**2 > 90**2

    m['zones'] = [z for z in m['zones'] if keep(z)]
    m['access'][i] = []
    for u, v, foot, end in flights:
        # Signed run and sideways shift from the landing to the last tread.
        m['access'][i].append([u, v, 2, round(end-v, 2), round(foot-u, 2)])
        edge = 7.7 if u > 0 else -7.7
        stair = [at(u-2, v+1.8), at(u+2, v+1.8), at(foot+2, end-1), at(foot-2, end-1)]
        link = [at(edge, v-1.6), at(u, v-1.6), at(u, v+1.6), at(edge, v+1.6)]
        for kind, poly, base in [('stairs', stair, -16), ('landing', link, -.1)]:
            m['zones'].append(dict(kind=kind, station=i, poly=poly, y0=st['y']+base, y1=st['y']+1.7))


# OSM 1302809159 and 1302809160, joined by 1302809161.
stairs('Liaquat', [(-18.6, 16.7, -15.1, -6.2), (37, 18.6, 39.4, -5)])
# 1220364381. The last bends in 1220364380/2 are ground paths.
# Keep the east handrail back from the corner of the adjacent house.
stairs('Shamsabad', [(-27.1, -18.1, -26.5, -45.7), (36.8, -16.6, 37.8, -46.5)])
path.write_text(json.dumps(m, separators=(',', ':'), ensure_ascii=False))
