"""Apply the loop to the surveyed map without moving earlier roads or changing cell numbers."""
import json
from pathlib import Path
import sys

import shapely as sh
from shapely import LineString, Polygon, STRtree

from fill import OUT, read, town


def save(name, item):
    path = OUT/(name+'.json')
    path.write_text(json.dumps(item,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n')


def rings(p):
    return [town.ring(p.exterior),*[town.ring(r) for r in p.interiors]]


def trim_walks(cell):
    # At the east end of the Jinnah bridge the old kerb cut rounded
    # independently of the deck. Trim only the rounding errors (<100 cm²).
    assert all(kind!='walks' for kind,*_ in cell['levels'])
    roads = [Polygon(r[0],r[1:]) for r in cell['asphalt']+[r for _,r in cell['junctions']]]
    walks = []
    for r in cell['walks']:
        p = Polygon(r[0],r[1:])
        cuts = [road for road in roads if p.distance(road)<1 and p.intersection(road).area<100]
        if not any(p.intersection(road).area for road in cuts):
            walks.append(r)
            continue
        p = p.difference(sh.union_all(cuts).buffer(2,quad_segs=2))
        for part in town.parts(sh.set_precision(p,1)):
            if part.area>1:
                walks.append([[[round(x),round(z)] for x,z in ring.coords[:-1]]
                              for ring in [part.exterior,*part.interiors]])
    cell['walks'] = walks


def clear_roofs(cells):
    # A house can straddle the edge of the woodland in a neighbouring tile.
    # Test the final centimetre outlines, including holes in green areas.
    houses = STRtree([Polygon(p[0]) for c in cells.values() for p in c['plots']])
    for c in cells.values():
        areas = []
        for row in c['areas']:
            shape = row[1]
            p = Polygon(shape[0],shape[1:])
            hits = houses.query(p,predicate='intersects')
            if not len(hits):
                areas.append(row)
                continue
            room = sh.union_all(houses.geometries[hits]).buffer(30,quad_segs=2)
            for part in town.parts(sh.set_precision(p.difference(room),1)):
                if part.area>=100000:
                    areas.append([row[0],rings(sh.affinity.scale(part,.01,.01,origin=(0,0))),*row[2:]])
        c['areas'] = areas


def paving_cells(index,cells,first):
    # The centre line can miss a tile that contains part of the kerb or road.
    # Use the full width on both sides of each new run, including the walks.
    names = set()
    for c in cells.values():
        for i,_,run in c['edges']:
            if i<first:
                continue
            edge = index['edges'][i]
            half = edge[6]/2 + max(edge[11:13])
            strip = LineString([(x/100,z/100) for x,z,_ in run]).buffer(half)
            names.update(name for name,_ in town.tiles(strip))
    return names


def finish(folder):
    def prior(name):
        return json.loads((folder/(name+'.json')).read_bytes())

    old,index = prior('index'),read('index')
    first = len(old['edges'])
    assert first==521 and index['edges'][:first]==old['edges']
    assert set(old['cells'])<=set(index['cells'])
    index['cells'] = old['cells'] + sorted(set(index['cells'])-set(old['cells']))
    cells = {n:read(n) for n in index['cells']}
    heights = {}
    for node,now in zip(old['nodes'],index['nodes']):
        assert node[:3]==now[:3]
        now[3] = node[3]
        heights[tuple(node[1:3])] = node[3]

    paving = paving_cells(index,cells,first)
    for n in old['cells']:
        saved = prior(n)
        c = cells[n]
        x,z = map(int,n.split('_'))
        # The loop and its 150 m view are east of Zero Point and south of Jinnah.
        # Keep the hand cuts, plot order and paving of all other neighbourhoods.
        if x<2 or z < -65 or z > -52:
            assert n not in paving
            cells[n] = saved
        elif n not in paving:
            for k in ('edges','asphalt','walks','junctions','levels'):
                if k in saved:
                    c[k] = saved[k]
                else:
                    c.pop(k,None)
        else:
            c['edges'] = saved['edges'] + [r for r in c['edges'] if r[0]>=first]
    for c in cells.values():
        for i,_,run in c['edges']:
            if i>=first:
                for p in run:
                    if tuple(p[:2]) in heights:
                        p[2] = heights[tuple(p[:2])]
    trim_walks(cells['3_-66'])
    clear_roofs(cells)
    for n,c in cells.items():
        save(n,c)
    save('index',index)


if __name__=='__main__':
    finish(Path(sys.argv[1]))
