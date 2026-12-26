"""OpenStreetMap ways selected for the first ride. Keep directions as mapped."""
import math
import re

import numpy as np
import shapely as sh
from shapely import LineString, Point

CIRCULAR = 23013908
WAY_IDS = [
    CIRCULAR, 23013762, 233822657, 233822658,  # Saidpur
    217317592, 233822656, 376412150, 318323095, 318323098,  # Sixth
    22752409, 230847141, 229815098,  # 4B and the roundabout
    229815097, 233822661, 230847140, 230847142, 22574937,  # Commercial Market
    125707404, 192889598, 125707394,  # Fifth
    23013759, 233822659, 1596164925, 1596164926, 386960847,  # Asghar Mall
    26269196, 125956281, 23871411, 833791777,  # Kartarpura
    22703379, 318321579, 318321580, 318321576,  # Iqbal to Fowara Chowk
    23494137, 625705901, 625705929, 625705888, 23494051, 23494088, 23493966,
    836341712, 26269186, 263939308, 377881437, 263939460, 26269176,
]
# (path to meet, end of the OSM way to cut)
MOUTHS = {
    263939460: ('north', 0), CIRCULAR: ('north', 0), 23494137: ('north', -1), 263939308: ('north', -1),
    1596164925: ('north', 0), 1596164926: ('north', -1),
    192889598: ('north', 0), 125707394: ('north', -1),
    22703379: ('committee-n', 0), 318321579: ('committee-n', -1),
    230847140: ('chandni-n', -1), 230847142: ('chandni-n', 0),
    318323095: ('sixth-n', -1), 318323098: ('sixth-n', 0)
}
MARKETS = {CIRCULAR, 23494137, 625705901, 625705929, 625705888, 23494051, 23493966,
           836341712, 263939308, 229815097, 233822661, 230847140, 230847142, 22574937,
           22703379, 318321579, 318321580}


def lanes(ways, geom, city):
    # Include whole connecting alleys. Do not cross Murree Road or add private drives.
    seeds = [CIRCULAR, 23494137, 836341712, 26269186, 263939308, 23013762, 625705888]
    nodes = {p for i in seeds for p in geom(ways[i])}
    route = LineString([r[1:3] for r in city['routes']['north']])
    for key, way in ways.items():
        t = way['tags']
        if key in WAY_IDS or t['highway'] not in ('service','living_street','residential'):
            continue
        if t.get('access') in ('private','no') or t.get('motor_vehicle') == 'no' or t.get('service') in ('driveway','parking_aisle'):
            continue
        pts = geom(way)
        if nodes.isdisjoint(pts):
            continue
        line = LineString(pts)
        if line.length <= 300 and route.distance(line) > 6:
            yield key


def direction(t):
    return t.get('oneway') in ('yes','1','-1') or t.get('junction') == 'roundabout'


def gap_width(line, buildings, radius, walk):
    # A pair of facades limits the centred carriageway. Ignore roof detections
    # on the centre line and long rays across squares and empty plots.
    lengths = np.linspace(.1,.9,max(3, math.ceil(line.length/6))) * line.length
    origin = sh.get_coordinates(line.interpolate(lengths))
    tangent = sh.get_coordinates(line.interpolate(np.minimum(line.length,lengths+1)))
    tangent -= sh.get_coordinates(line.interpolate(np.maximum(0,lengths-1)))
    normal = tangent[:,::-1]*[-1,1] / np.maximum(.001,np.linalg.norm(tangent,axis=1))[:,None]
    sides = []
    for sign in (-1,1):
        rays = sh.linestrings(np.stack([origin,origin+sign*radius*normal],axis=1))
        i,j = buildings.query(rays,predicate='intersects')
        if not len(i):
            return None
        gaps = sh.distance(sh.points(origin[i]),sh.intersection(rays[i],buildings.geometries[j]))
        side = np.full(len(origin),np.inf)
        valid = gaps>.85
        np.minimum.at(side,i[valid],gaps[valid])
        sides.append(side)
    room = 2*np.minimum(*sides) - 2*walk - .24
    pairs = np.isfinite(sides).all(axis=0)
    if pairs.sum() >= max(2,len(origin)*.15):
        return float(np.percentile(room[pairs],35))


def dimensions(line, t, join, buildings):
    cls, one = t['highway'], direction(t)
    wide = cls in ('secondary','tertiary')
    walk = .9 if wide else .35 if cls=='residential' else 0
    n = int(t.get('lanes','0').split(';')[0])
    tag = re.fullmatch(r'([0-9.]+) *(m|ft|\x27)?',t.get('width',''))
    if join:
        w, source = join[3], 'mouth'
    elif tag:
        w, source = float(tag[1])*(.3048 if tag[2] in ("'",'ft') else 1), 'tag'
    else:
        if cls in ('trunk','primary','primary_link','trunk_link'):
            walk = 0 if cls.startswith('trunk') else .9
            n = n or (1 if cls.endswith('_link') else 3)
            w = 4 if n==1 else 3.25*n
            speed = int(t.get('maxspeed','0')) if t.get('maxspeed','').isdigit() else 0
            return [w,n,one,speed or (60 if cls=='primary' else 40),
                    t.get('surface','asphalt'),walk,walk], 'lanes' if 'lanes' in t else 'class'
        width = gap_width(line, buildings, 15 if wide else 7, walk)
        if width is not None:
            # Keep a class limit where the gap includes a median or yards.
            lo, hi = ((5.6 if n>=2 else 3.2),7.5 if one else 9) if wide else (1.8,5 if cls=='residential' else 3.6)
            w, source = max(lo,min(hi,width)), 'gap'
        elif n:
            w, source = 3.25*n, 'lanes'
        else:
            w = dict(secondary=6.5 if one else 7, tertiary=4 if one else 6.5,
                     secondary_link=4, unclassified=4.5, residential=3.6, service=2.3, living_street=2.6)[cls]
            source = 'class'
    w = round(w,1)
    if w<3.5:
        walk = 0
    speed = t.get('maxspeed','')
    speed = int(speed) if speed.isdigit() and 5<=int(speed)<=80 else 30 if wide else 15
    return [w,n or (2 if w>=5.2 else 1),one,speed,t.get('surface','asphalt'),walk,walk], source
