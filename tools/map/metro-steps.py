"""Restore surveyed station entrances after the base Metro passes."""
import json
from math import cos, sin, pi, hypot, atan2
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


def faizabad():
    # The station stands south of BOTH bridge ends. The upper branch of
    # 1232510678 leads to the hall. The shorter branch descends to the road.
    i = next(i for i, st in enumerate(m['stations']) if 'Faizabad' in st['name'])
    st = m['stations'][i]
    c, s = cos(pi-st['heading']), sin(pi-st['heading'])

    def local(x, z):
        x, z = x-st['x'], z-st['z']
        return [round(c*x-s*z, 2), round(s*x+c*z, 2)]

    def box(p, q, width, start, end):
        x, z = p
        d = hypot(q[0]-x, q[1]-z)
        u, v = (q[0]-x)/d, (q[1]-z)/d
        return [[round(x+a*u-b*v, 2), round(z+a*v+b*u, 2)]
                for a, b in [(-start,width), (-start,-width), (d+end,-width), (d+end,width)]]

    def zone(kind, poly):
        m['zones'].append(dict(kind=kind, station=i, poly=poly,
                               y0=st['y']-(.1 if kind == 'landing' else 16), y1=st['y']+1.7))

    stairs('Faizabad', [])
    near, far = (1656.5, -6848.6), (1632.5, -6880)
    for head, foot in [(near, (1674.7, -6861.1)), (far, (1610.8, -6864.1))]:
        u,v = local(*head)
        x,z = local(*foot)
        m['access'][i].append([u,v,1.86,round(hypot(x-u,z-v),3),round(atan2(x-u,z-v),6)])
        zone('stairs', box(head, foot, 2, .35, .62))

    bend = (1610, -6814)
    start = (st['x']-9.32*c+30.45*s, st['z']+9.32*s+30.45*c)
    path = [start, bend, near, far]
    st['walk'] = [local(*p) for p in path]
    for a,b in zip(path,path[1:]):
        zone('landing', box(a,b,1.56,0,0))
    st['walkPosts'] = []
    for x,z in [bend, ((bend[0]+near[0])/2, (bend[1]+near[1])/2)]:
        st['walkPosts'].append(local(x,z))
        zone('pier', box((x-.5,z),(x+.5,z),.5,0,0))


faizabad()
path.write_text(json.dumps(m, separators=(',', ':'), ensure_ascii=False))
