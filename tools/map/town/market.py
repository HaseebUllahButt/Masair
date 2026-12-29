"""Commercial Market Road. All lengths below use the town file unit, cm."""
import json
from pathlib import Path

import shapely as sh

WAYS = {229815097, 233822661}


def polygon(row):
    return sh.Polygon(row[0], row[1:])


def rings(p):
    return [[[round(x), round(z)] for x,z in ring.coords[:-1]]
            for ring in [p.exterior, *p.interiors]]


def pieces(p):
    return [s for s in sh.get_parts(p) if s.geom_type == 'Polygon' and s.area]


def divide(cells, index):
    # The ring, both carriageways and the far cross street enclose the
    # exact space available. Never project a guessed width across a bend.
    keys = sorted({c for e in index['edges'] if e[15] in WAYS for c in e[13]})
    roads = [polygon(p) for k in keys for p in cells[k]['asphalt']+[r for _,r in cells[k]['junctions']]]
    gap, = [sh.Polygon(r) for road in pieces(sh.union_all(roads)) for r in road.interiors
            if sh.Polygon(r).contains(sh.Point(51500,-389000))]
    # OSM 304777481 and 23985575 (Road 4) meet both halves. Extend the
    # line through the median and leave 10 m clear, including for U-turns.
    def opening(a,b):
        x,z = a
        dx,dz = b[0]-x,b[1]-z
        return sh.LineString([(x-dx,z-dz),(x+2*dx,z+2*dz)]).buffer(500)
    cuts = sh.union_all([opening((50902,-387484),(52128,-387371)),
                         opening((50124,-405723),(51139,-406116))])
    # Leave the end turns open. Round off the six noses. The kerb
    # starts beyond the 6.5 m carriageway, with a narrow asphalt margin.
    field = gap.buffer(-33).intersection(sh.box(40000,-417000,60000,-357900)).difference(cuts)
    strip = sh.set_precision(field.buffer(-85,quad_segs=3).buffer(85,quad_segs=3),1)
    assert len(pieces(strip)) == 3
    soil = sh.set_precision(strip.buffer(-88,quad_segs=3),1)
    for k in keys:
        c = cells[k]
        assert 'divider' not in c
        c['walks'] = [p for p in c['walks'] if not gap.covers(polygon(p))]
        i,j = map(int,k.split('_'))
        box = sh.box(i*20000,j*20000,(i+1)*20000,(j+1)*20000)
        section = sh.set_precision(gap.intersection(box),1)
        top = sh.intersection(strip,box,grid_size=1)
        bed = sh.intersection(soil,box,grid_size=1)
        c['divider'] = []
        for layer, shape in [('edge',top.difference(bed)),('soil',bed)]:
            for p in pieces(shape):
                c['divider'].append([len(c['walks']),layer])
                c['walks'].append(rings(p))
        c['asphalt'].extend(rings(p) for p in pieces(section.difference(top)))
        shapes = [polygon(p) for p in c['walks']+c['asphalt']+[r for _,r in c['junctions']]]
        assert all(sh.is_valid(shapes))
        area = sh.union_all(shapes)
        assert sum(p.area for p in shapes)-area.area < .01
        assert section.difference(area).area < .01
        assert not any(sh.Polygon(p[0]).intersects(section) for p in c['plots'])
    return keys


if __name__ == '__main__':
    # Apply to the saved map alone. Leave other builders' cells intact.
    for root in ['town','expansion/raja']:
        folder = Path('public/map') / root
        index = json.loads((folder/'index.json').read_bytes())
        cells = {n:json.loads((folder/(n+'.json')).read_bytes()) for n in index['cells']}
        for k in divide(cells,index):
            print(root,k,cells[k]['divider'])
            (folder/(k+'.json')).write_text(json.dumps(cells[k],ensure_ascii=False,separators=(',',':'))+'\n')
