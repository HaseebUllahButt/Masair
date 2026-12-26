"""Vertical profiles are estimates. All distances in metres until the final graph solve."""
from collections import defaultdict
import heapq
from itertools import combinations, accumulate, pairwise
from bisect import bisect_left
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


# Carry the level past the rounded end of the approach where another
# surface comes within a road width. Keep the source track and its samples.
EXTENSIONS = {
    534717749:432454541, 432454517:432454513,     # Garden
    23657587:386695991, 386695988:386695991,      # Faisal, both ends
    386695980:386695984, 279034765:386695984,
    477974096:477974095, 13787347:477974097, 804323414:804323413, # 7th
}


def extend(edges,profiles):
    ends = {(k,p) for k,_,pts in edges for p in (pts[0],pts[-1])}
    added = []
    for i,(k,t,pts) in enumerate(edges):
        if k not in EXTENSIONS:
            continue
        deck = EXTENSIONS[k]
        reverse = (deck,pts[-1]) in ends
        start = pts[::-1] if reverse else pts
        if (deck,start[0]) not in ends:
            continue
        dist = 0
        for j,(p,q) in enumerate(pairwise(start),1):
            dist += math.dist(p,q)
            if dist>=18:
                break
        assert j<len(pts)-1
        first,rest = start[:j+1],start[j:]
        if reverse:
            first,rest = first[::-1],rest[::-1]
        edges[i] = (k,t,rest)
        added.append((k,dict(t,extension=-1 if deck in BORES else 1),first))
        profiles.append(profiles[i])
    assert len(added)==len(EXTENSIONS)
    edges.extend(added)


def layer(k,t):
    if 'extension' in t:
        return t['extension']
    if k in BORES:
        return -1
    return int(t.get('layer','1')) if 'bridge' in t else 0


def forks(edges,widths,levels,fixed,graph):
    # A fork starts at one node, but its two arms share asphalt beyond it.
    # Compare distances along the arms, never through a crossing underneath.
    ends = defaultdict(list)
    for i,(_,_,pts) in enumerate(edges):
        ends[pts[0]].append((i,pts))
        ends[pts[-1]].append((i,pts[::-1]))
    def trace(i,arm):
        # A short link may end before its fork separates.
        for j,tail in ends[arm[-1]]:
            if i!=j and levels[i]==levels[j] and edges[i][0]==edges[j][0]:
                return [*arm,*tail[1:]]
        return arm

    for arms in ends.values():
        for (i,a),(j,b) in combinations(arms,2):
            if i==j or levels[i]!=levels[j]:
                continue
            if sum((u-v)*(w-v) for u,v,w in zip(a[1],a[0],b[1]))<=0:
                continue
            width = (widths[i]+widths[j])/2
            # The four ends of the Jinnah flyover flare into three-lane slips.
            # Keep the deck height across the full mouth including the last sample.
            deck = any(edges[k][0] in (158328965,1008712783,993894335,993894336) for k in (i,j))
            a,b = trace(i,a),trace(j,b)
            for left,right in [(a,b),(b,a)]:
                distances = list(accumulate((math.dist(p,q) for p,q in pairwise(right)),initial=0))
                other = LineString(right)
                s = 0
                for n,p in enumerate(left):
                    if n:
                        s += math.dist(p,left[n-1])
                    q = Point(p)
                    gap = other.distance(q)
                    if deck:
                        fixed[p] = round(BRIDGES[158493318]*100)
                    if gap>width:
                        break
                    if deck:
                        continue
                    # Bound the difference at the two samples around the
                    # matching distance. These links do not create turns.
                    end = bisect_left(distances,s)
                    for m in (end-1,end):
                        if 0<=m<len(right) and p!=right[m]:
                            v = right[m]
                            step = math.ceil(6.6*abs(s-distances[m]))
                            graph[p].append((v,step))
                            graph[v].append((p,step))


def heights(edges,joins,ground,widths):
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

    forks(edges,widths,levels,fixed,graph)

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
