"""Apply after ways.mjs and station-piers.mjs. Local +v points to Faizabad."""
from math import cos, sin, pi
import json
from pathlib import Path

path = Path('public/map/metro.json')
metro = json.loads(path.read_text())
i = next(i for i, st in enumerate(metro['stations']) if 'Waris' in st['name'])
st = metro['stations'][i]
a = pi - st['heading']
c, s = cos(a), sin(a)


def rectangle(u, v, w, d):
    return [[round(st['x'] + x*c + z*s, 2), round(st['z'] - x*s + z*c, 2)]
            for x, z in [(u+w, v-d), (u-w, v-d), (u-w, v+d), (u+w, v+d)]]


def replace(zone):
    if zone.get('platform') == i or zone.get('station') == i:
        return True
    x, z = zone['poly'][0]
    return zone['kind'] in ('landing', 'stairs') and 109 < x < 114 and -2261 < z < -2257


zones = metro['zones'] = [zone for zone in metro['zones'] if not replace(zone)]
# OSM 1302809170 and 1302809171 descend north from bridge 1302809172.
metro['access'][i] = [[-11.25, 36.5, 2, 21.2], [26, 37.2, 2, 20.1]]
for u, v, half, run in metro['access'][i]:
    zones.append(dict(kind='stairs', station=i, poly=rectangle(u, v+run/2-.4, half, run/2+1.4),
                      y0=st['y']-16, y1=st['y']+1))
    edge = 7.7 if u > 0 else -7.7
    zones.append(dict(kind='landing', station=i, poly=rectangle((u+edge)/2, v, abs(u-edge)/2, 1.5),
                      y0=st['y']-.1, y1=st['y']+1.7))
zones.append(dict(kind='stairs', station=i, poly=rectangle(6.35, -37.1, .87, 8.2),
                  y0=st['y']-16, y1=st['y']-.5))
st['columns'] = [[8.75, v] for v in (-14, 1, 19)]
for u, v in st['columns']:
    zones.append(dict(kind='pier', platform=i, poly=rectangle(u, v, .74, .74),
                      y0=st['y']-18, y1=st['y']-1))
path.write_text(json.dumps(metro, separators=(',', ':'), ensure_ascii=False))
