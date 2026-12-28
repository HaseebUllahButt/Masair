"""Vertical profiles are estimates. All distances in metres until the final graph solve."""
from collections import defaultdict
import heapq
from itertools import combinations, accumulate, pairwise
from bisect import bisect_left
import math

from shapely import LineString, Point, STRtree
from source import wider
import loop

# Equal-height carriageways. Keep the through road below each deck.
# At Jinnah the north-south bore passes below the surface roundabout.
BRIDGES = {
    1116368167:49.5,1116368168:49.5,         # 7th over Srinagar
    25421113:62,315298601:62,               # Khushal Khan Khattak over 7th
    432454513:30.5, 432454541:30.5,           # Garden Avenue
    25497666:46.5, 129195493:46.5,          # Srinagar
    129197828:47, 386637898:51, 386637901:51,
    158493318:64, 1008712784:64,            # Jinnah over Faisal
    477974095:73, 477974097:73, 804323413:73, 804323416:73,
    477974100:66, 477974101:66,
}
BORES = {**dict.fromkeys(loop.BORES,42.5),386695991:50, 386695984:50, 1536189513:59, 1536189514:59}
SEVENTH = {1536189511,1536189512,1536189513,1536189514,159344340,19887259}


# Carry the level past the rounded end of the approach where another
# surface comes within a road width. Keep the source track and its samples.
EXTENSIONS = {
    534717749:432454541, 432454517:432454513,     # Garden
    23657587:386695991, 386695988:386695991,      # Faisal, both ends
    386695980:386695984, 279034765:386695984,
    477974096:477974095, 13787347:477974097, 804323414:804323413, # 7th
    804323422:804323416, 697522945:804323416,
}


def extend(edges,profiles):
    ends = {(k,p) for k,_,pts in edges for p in (pts[0],pts[-1])}
    # The first 3.5 m after the 7th Avenue deck lead to a fork.
    # Carry both ramps and the whole junction on the deck level.
    for i,(k,t,pts) in enumerate(edges):
        if k==804323422 and (804323416,pts[0]) in ends:
            edges[i] = (k,dict(t,extension=1),pts)
            ends.add((804323416,pts[-1]))
            break
    added = []
    for i,(k,t,pts) in enumerate(edges):
        if k not in EXTENSIONS or 'extension' in t:
            continue
        deck = EXTENSIONS[k]
        reverse = (deck,pts[-1]) in ends
        start = pts[::-1] if reverse else pts
        if (deck,start[0]) not in ends:
            continue
        # At Faisal keep the south portals below the entire return curve.
        # At 7th the outer ramp follows the lower slip round a long bend.
        length = {23657587:70,386695980:70,697522945:84}.get(k,18)
        dist = 0
        for j,(p,q) in enumerate(pairwise(start),1):
            dist += math.dist(p,q)
            if dist>=length:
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
    # The four short bridge approaches stop before the service roads.
    if k in (94123829,25421112,16787419,16787533):
        return 1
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
            # On the Zero Point slips keep the profiles together through
            # the verge where the two carriageway surfaces blend.
            if edges[i][0] in (129195494,203474499) or edges[j][0] in (129195494,203474499):
                width += 3
            # At Jinnah the bridge starts before the two pavement edges
            # are visibly separate. Hold the slip level past the deck cap.
            approach = next((r for k,r in ((i,a),(j,b))
                             if edges[k][0] in (158328965,1008712783,993894335,993894336)),None)
            if approach:
                hold = LineString(approach).length+24
                for arm in (a,b):
                    s = 0
                    for n,p in enumerate(arm):
                        if n:
                            s += math.dist(p,arm[n-1])
                        fixed[p] = round(BRIDGES[158493318]*100)
                        if s>=hold:
                            break
                continue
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
                    if gap>width:
                        break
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
    terrain = wider(ground)

    # Height constraints at actual crossings. Keep a margin beyond both kerbs.
    fixed = {p:round(h*100) for p,(_,h) in joins.items()}
    lines = [LineString(pts) for k,t,pts in edges]
    tree = STRtree(lines)
    levels = [layer(k,t) for k,t,_ in edges]
    for i,(k,t,pts) in enumerate(edges):
        if k in BRIDGES or k in BORES:
            for p in pts:
                fixed[p] = round(100*(BRIDGES.get(k) or BORES[k]))
        # Both west ramps at 7th follow the same plane along Jinnah Avenue.
        # Project onto the avenue axis because their end points are staggered.
        if k in (477974096,804323414) and math.dist(pts[-1],(557.31,-13040.42))<10:
            for x,z in pts:
                along = ((x-557.31)*8-(z+13040.42)*5)/math.sqrt(89)
                fixed[x,z] = round(7300+min(0,along+31)*5.8)
        # Keep both arms flat until they have cleared the two rounded caps.
        if k in (12528359,804323419) and math.dist(pts[0],(633.89,-13088.08))<10:
            for p in pts:
                if math.dist(p,pts[0])<15:
                    fixed[p] = 7300
        if k in (804323422,697522945):
            for p in pts:
                if math.dist(p,(578.90,-13007.23))<4:
                    fixed[p] = 7300
        if k in (23657587,386695980):
            mouth = pts[-1] if k==23657587 else pts[0]
            for p in pts:
                if math.dist(p,mouth)<22:
                    fixed[p] = 5000
        if levels[i]:
            continue
        for j in tree.query(lines[i],predicate='crosses'):
            upper = edges[j][0]
            if not levels[j]:
                raise ValueError(('missing level',k,upper))
            h = {1116368167:42.5,1116368168:42.5,25421113:55,315298601:55,
                 **dict.fromkeys(loop.BORES,49.5),432454513:23.5,432454541:23.5,25497666:39.5,129195493:39.5,
                 129197828:40,386637898:44,386637901:44,386695991:57,386695984:57,
                 158493318:57,1008712784:57,477974100:59,477974101:59}.get(upper,66)
            for p in pts:
                if lines[j].distance(Point(p))<16:
                    fixed[p] = 100*h
        if k in (1232725834,307541278):
            # Both sides of Khayaban-e-Suhrwardy share the low surface
            # below the curved Zero Point ramp, through the narrow median.
            # Project both bends along their common direction of travel
            # so the rises start across the road, not at the same easting.
            for x,z in pts:
                if 54<=x<=200:
                    west_run = (x-54.2)*.88-(z+10649.15)*.475
                    east_run = (x-168.21)*.95+(z+10632.34)*.31
                    fixed[x,z] = round(4000+min(west_run,0)*5.3+max(east_run,0)*5.8)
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
