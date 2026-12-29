"""Plant the back of the Islamabad verges. All plan distances are in cm."""
import math
from random import Random

from shapely import Point, STRtree

from avenues import SPACE


def plant_belts(edges, roads, shut, put, sample):
    # Use the actual road edges even at the ends of slip roads. Keep all
    # rows back from the other arm of a bend and from adjacent merges.
    traffic = STRtree([roads[e[0]].buffer(e[6]*50) for e in edges])
    rng = Random('Islamabad green belts')

    def tree(x,z,front=False):
        x,z = round(x),round(z)
        r = rng.randint(310,429) if front else rng.randint(372,495)
        if not (-1078000 < z < -750000 and x < 178000):
            return
        if traffic.query(Point(x,z),predicate='dwithin',distance=r+650).size:
            return
        put('tree' if front else 'belt',x,z,0,r,r,street='woods')

    def grove(x,z,heading,length,rows):
        # Overlap the gaps between successive rows, not the crowns.
        for i in range(rows):
            u = -length//2 + rng.randrange(950)
            while u<length//2:
                d = (i-(rows-1)/2)*1120+rng.randint(-370,370)
                p = complex(x,z)+complex(u,d)*heading
                tree(p.real,p.imag,i==0)
                u += rng.randint(935,1560)

    for e in edges:
        if abs(e[15]) in shut:
            continue
        line = roads[e[0]]
        x,z = line.interpolate(.5,normalized=True).coords[0]
        express = e[3]=='Islamabad Expressway'
        mir = e[3]=='Mir Chakar Khan Road' and x>76000
        junction = (76000<x<140000 and -900000<z<-835000 or
                    -40000<x<35000 and -1070000<z<-995000)
        if not (express or mir or junction and e[5] in ('trunk_link','secondary','secondary_link')):
            continue
        # The opposite carriageway has its own outside verge. A ramp
        # needs both sides. Start well behind the lamps and pavement.
        for side in ([-1] if express or mir else [-1,1]):
            for row,d in enumerate((1520,2860,4340)):
                s = rng.randint(320,1160)
                while s<line.length-280:
                    offset = side*(e[6]*50+d+rng.randint(-365,365))
                    tree(*sample(line,s,offset)[:2],row==0)
                    s += rng.randint(915,1450) if row<2 else rng.randint(1250,1980)

    # The far sides of the cloverleaf lawns, the open side of H-8 and
    # the gap across Mir Chakar Khan Road lead into wooded ground.
    for x,z,angle,length in [
            (1340,-8600,1.03,360), (1138,-8420,-.55,304),
            (884,-8472,.67,224), (996,-8790,-.62,260),
            (1595,-7730,-.56,305), (1570,-8095,.98,380),
            (-350,-10420,1.18,335), (-172,-10585,-.43,276),
            (232,-10248,1.1,260)]:
        grove(x*100,z*100,complex(math.cos(angle),math.sin(angle)),length*100,3)

    # Behind the slips, use the wide scrub bank to screen the exposed
    # horizon. Leave the central triangle of each fork open.
    for x,z,angle,length in [
            (-442,-10415,1.42,390), (-288,-10460,1.78,260),
            (618,-8520,-.58,228), (702,-8750,1.03,155),
            (1420,-8505,.98,225), (1700,-7680,1.1,192)]:
        grove(x*100,z*100,complex(math.cos(angle),math.sin(angle)),length*100,3)

    # Small public gardens between mapped house and shop plots. Try a
    # short paved walk and seat first, then fill the free strips around it.
    rng = Random('I-8 gardens')
    for x,z,angle in [(332,-7585,-.56),(912,-7467,.23)]:
        centre = complex(x*100,z*100)
        axis = complex(math.cos(angle),math.sin(angle))
        seats = []
        for radius in range(1860,7350,475):
            for j in range(24):
                a = j*math.pi/12
                p = centre+radius*complex(math.cos(a),math.sin(a))
                if len(seats)>=3 or any(abs(p-q)<2300 for q in seats):
                    continue
                if put('seat',round(p.real),round(p.imag),angle,*SPACE['seat'],street='garden'):
                    seats.append(p)
        for u in range(-9700,10300,915):
            for d in range(-6800,7200,863):
                p = centre+axis*complex(u+rng.randint(-270,270),d+rng.randint(-280,280))
                for r in (rng.randint(340,435),238):
                    if put('tree',round(p.real),round(p.imag),angle,r,r,street='garden'):
                        break
                else:
                    put('hedge',round(p.real),round(p.imag),angle,*SPACE['hedge'],street='garden')

    # Local strips in front of the woods. The centre triangle of each
    # fork stays clear. The paths narrow to a point before the pavement.
    for name,x,z,angle in [
            ('Mir',1593,-7621,1.02), ('H8',884,-8577,-.57),
            ('South',821,-8649,-.57), ('Zero',-270,-10423,1.67)]:
        rng = Random('edge/'+name)
        axis = complex(math.cos(angle),math.sin(angle))
        centre = complex(x,z)*100

        def at(u,d):
            q = centre+axis*complex(u,d)
            return round(q.real),round(q.imag)

        # A crown needs the full 11 m junction clearance. Keep smaller
        # trees in separate groups well back from each fork.
        placed = []
        for u,d in [(-2300,-1500),(1800,1170),(2600,-1900),(-600,2050)]:
            for _ in range(12):
                a,b = at(u+rng.randint(-960,960),d+rng.randint(-750,750))
                if len(placed)>=9 or sum(abs(complex(a,b)-p)<1200 for p in placed)>=3:
                    continue
                r = rng.randint(215,345)
                if traffic.query(Point(a,b),predicate='dwithin',distance=r+360).size:
                    continue
                if put('tree',a,b,0,r,r,street=name):
                    placed.append(complex(a,b))

        # Look along the grass next to the kerbs first. Only low tufts
        # can stand near the crossings, never woody growth.
        tracks = []
        for u in (0,-1200,1200,-2350,2350,3600,-3600):
            for d in (0,610,-610,1340,-1340,2220,-2220):
                a,b = at(u,d)
                if len(tracks)>=5 or any(abs(complex(a,b)-p)<1160 for p in tracks):
                    continue
                if put('trail',a,b,angle+rng.uniform(-.16,.16),*SPACE['trail'],street=name):
                    tracks.append(complex(a,b))
        for u in range(-4200,4200,440):
            for d in range(-3200,3200,350):
                a,b = at(u+rng.randint(-95,95),d+rng.randint(-130,130))
                tag = 'reed' if rng.random()<.48 else 'brush'
                if not put(tag,a,b,angle+rng.uniform(-.37,.37),*SPACE[tag],street=name) and tag=='brush':
                    put('reed',a,b,angle,*SPACE['reed'],street=name)
