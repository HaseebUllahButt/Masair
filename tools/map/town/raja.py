"""Dormant extension. The live map and the pedestrian gate at Bank Road stay untouched."""
# OSM keeps both directions of the former Raja Bazaar carriageway.
WALK = {236165574,318321582}
TYRE = 23526315
WAYS = [
    236165574,318321582,23130966,1020614430,23013731, # Raja to Hamilton
    14181413,318321583,236165577,236165578,236165580,14184756, # Ganj Mandi
    23013695,TYRE,23013722,23493944,23615369, # Tyre, Bohar, Kashmiri
    236165575,263937064,625708805,625708806,833369430,833429412,833429402,833369431,833369433,
    230824100,230824103,230824098,230824101,1385915866,230824102,318321577,22703444,22703664,22733364,836294937, # Liaqat and Gawalmandi
    23013702,23013697,23013698,230805725,1119690772,230805723,773659568,264416235,
    23013694,23526688,23628119,23628133,23628137,10316403,
    203048384,203058397,203048381,230805727,203058395,203058393,688983175,
    10316238,230172022,230172024,230172025,23526839,11019979,10316231,1445828280,
    23013611,836294936,836294935,10316241,264416970,23130990,
]
MARKETS = WALK | {23013731,236165577,236165578,23013722,23493944,263937064,625708805,625708806,
                  10316238,230172022,230172024,230172025,1445828280}
MOUTHS = {1385915866:0,203048384:0,230805727:-1,10316238:-1,
          230172022:0,11019979:-1,1445828280:0}
NAMES = {236165574:'Raja Bazar',230172022:'Haider Road',230172024:'Haider Road',
         318321583:'Ganj Mandi Road',14184756:'Ganj Mandi Road'}


# Width review in docs/EXPANSION.md. Key by OSM way and the start node
# in centimetres so new sections elsewhere cannot move an estimate.
HOLY = 23872300
WIDTHS = {
    (HOLY,-51378,-303988): (6.0,'photo'),  # College frontage, satellite estimate
    (318321580,-39379,-150303): (6.0,'photo'),     # Iqbal, College Road approach
    (236165577,-104945,-157234): (6.0,'spacing'),  # Ganj Mandi, northbound
    (236165578,-119632,-168653): (6.0,'spacing'),  # Ganj Mandi, southbound
    (230824100,-88024,-142301): (7.0,'photo'),     # Liaquat, toward Murree
    (230824103,-1202,-74895): (7.0,'photo'),       # toward Fowara
    (230824103,-49441,-102549): (7.0,'photo'),
    (230824102,-457,-76226): (5.0,'spacing'),      # Gordon College
    (318321577,-27819,-126559): (5.0,'spacing'),
}


def road_geometry(way):
    """Keep the original shared alley entrance on Bazar Talwaran. See docs/EXPANSION.md."""
    pts = way['geometry']
    if way['id'] not in (23493944, 837509361):
        return pts
    # OSM node 7816647471 v2 moved 33 m back along the road and into a roof.
    # Match the local geometry so a newer survey cannot move a different point.
    old = dict(lat=33.6150755, lon=73.0574696)
    moved = dict(lat=33.6147821, lon=73.0573949)
    if way['id'] == 23493944:
        if pts[9:12] == [dict(lat=33.6148873, lon=73.0574827), moved, dict(lat=33.6153861, lon=73.0574479)]:
            return [*pts[:10], old, *pts[11:]]
    elif pts[-2:] == [dict(lat=33.6151044, lon=73.0572306), moved]:
        return [*pts[:-1], old]
    return pts


def tags(key,t):
    t = t.copy()
    if key in NAMES:
        t['name:en'] = NAMES[key]
    if key in WALK:
        t.update(oneway='no',surface='paving_stones')
    return t


def gate(p):
    """Ease both former carriageways inside the open gate leaves."""
    x,z = p[0]+892.2,p[1]+1445
    along = x*.0685-z*.99765
    across = x*.99765+z*.0685
    distance = min(abs(along-12),abs(along-357))
    amount = min(.97,max(0,abs(across)-3.58))*min(1,max(0,(16-distance)/10))
    shift = -amount if across>0 else amount
    return p[0]+.99765*shift,p[1]+.0685*shift
