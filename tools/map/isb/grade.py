"""Vertical profiles are estimates. All distances in metres until the final graph solve."""
from collections import defaultdict
import heapq
import math

from shapely import LineString, Point, STRtree
from source import west

# Equal-height carriageways. Keep the through road below each deck.
# At Jinnah the north-south bore passes below the surface roundabout.
BRIDGES = {
    432454513:30.5, 432454541:30.5,           # Garden Avenue
    25497666:46.5, 129195493:46.5,          # Srinagar
    129197828:47, 386637898:51, 386637901:51,
    158493318:64, 1008712784:64,            # Jinnah over Faisal
    477974095:73, 477974097:73, 804323413:73, 804323416:73,
    477974100:66, 477974101:66,
}
BORES = {386695991:50, 386695984:50, 1536189513:59, 1536189514:59}
SEVENTH = {1536189511,1536189512,1536189513,1536189514,159344340,19887259}


def layer(k,t):
    if k in BORES:
        return -1
    return int(t.get('layer','1')) if 'bridge' in t else 0


def heights(edges,joins,ground):
    westward = west()
    def terrain(p):
        x,z = p
        if x>=-1792:
            return ground(p)
        # Fade out the difference between local and regional terrain over 450 m.
        weight = max(0,1-(-1792-x)/450)
        return westward(x,z) + weight*(ground((-1792,z))-westward(-1792,z))

    # Height constraints at actual crossings. Keep a margin beyond both kerbs.
    fixed = {p:round(h*100) for p,(_,h) in joins.items()}
    lines = [LineString(pts) for k,t,pts in edges]
    tree = STRtree(lines)
    levels = [layer(k,t) for k,t,_ in edges]
    for i,(k,t,pts) in enumerate(edges):
        if k in BRIDGES or k in BORES:
            for p in pts:
                fixed[p] = round(100*(BRIDGES.get(k) or BORES[k]))
        if levels[i]:
            continue
        for j in tree.query(lines[i],predicate='crosses'):
            upper = edges[j][0]
            if not levels[j]:
                raise ValueError(('missing level',k,upper))
            h = {432454513:23.5,432454541:23.5,25497666:39.5,129195493:39.5,
                 129197828:40,386637898:44,386637901:44,386695991:57,386695984:57,
                 158493318:57,1008712784:57,477974100:59,477974101:59}.get(upper,66)
            for p in pts:
                if lines[j].distance(Point(p))<16:
                    fixed[p] = 100*h
        if k in SEVENTH:
            for p in pts:
                if math.dist(p,(600,-13050))<155:
                    fixed[p] = 5900
    # Propagate the highest lower bound and lowest upper bound along every arm.
    # Sample lengths and heights are rounded before checking the grade.
    graph = defaultdict(list)
    for _,_,pts in edges:
        for p,q in zip(pts,pts[1:]):
            step = math.floor(6.6*math.dist(p,q))
            graph[p].append((q,step))
            graph[q].append((p,step))

    def envelope(start):
        dist = dict(start)
        queue = [(h,p) for p,h in start.items()]
        heapq.heapify(queue)
        while queue:
            h,p = heapq.heappop(queue)
            if dist[p]!=h:
                continue
            for q,step in graph[p]:
                if h+step<dist.get(q,math.inf):
                    dist[q] = h+step
                    heapq.heappush(queue,(h+step,q))
        return dist
    high = envelope(fixed)
    low = envelope({p:-v for p,v in fixed.items()})
    for p,v in fixed.items():
        if high[p]!=v:
            raise ValueError(('impossible ramp',p,v,high[p]))
    y = envelope({p:max(-low[p],min(high[p],round(100*terrain(p)))) for p in graph})
    # Round the grade changes without moving a join or changing the slope limit.
    for _ in range(10):
        previous = y.copy()
        for p,neighbours in graph.items():
            if p in fixed:
                continue
            h = round((previous[p]+sum(previous[q] for q,_ in neighbours)/len(neighbours))/2)
            y[p] = max(max(y[q]-step for q,step in neighbours),
                       min(h,min(y[q]+step for q,step in neighbours)))
    return y
