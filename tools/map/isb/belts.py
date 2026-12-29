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
