"""Prepare a small extract for the Islamabad streets, from OpenStreetMap map API tiles."""
import json
import loop
from pathlib import Path

ROOT = Path('../.pindi-data')
tiles = [
    '73.045,33.665,73.075,33.691',
    '73.045,33.691,73.075,33.717',
    '73.045,33.717,73.075,33.743',
    '73.075,33.665,73.085,33.717',
    '73.075,33.717,73.085,33.743',
    '73.025,33.665,73.045,33.691',
    '73.025,33.691,73.045,33.717',
    '73.025,33.717,73.045,33.743',
    '73.045,33.650,73.095,33.665',
]


def data():
    """Merge tiles by ID. Prefer full way geometry from the map API at tile edges."""
    nodes, ways, pois = {}, {}, {}
    # The eastern end of Jinnah Avenue is in the lake extract.
    east = ROOT/'lake/map-73.085,33.717,73.115,33.743.json'
    junction = ROOT/'lake/map-73.085,33.691,73.115,33.717.json'
    elements = json.loads(junction.read_bytes())['elements'] + json.loads(east.read_bytes())['elements']
    for chunk in [elements, *(json.loads((ROOT/'isb'/('map-'+b+'.json')).read_bytes()) for b in tiles)]:
        for item in chunk:
            if item['type']=='relation':
                continue
            item.setdefault('tags',{})
            i = item['id']
            if item['type']=='node':
                nodes[i] = dict(lat=item['lat'],lon=item['lon'])
                if item['tags']:
                    pois[i] = item
            else:
                ways[i] = item
    # Fill the Faizabad connection from the local Murree Road source.
    source = json.loads((ROOT/'osm/roads.json').read_bytes())
    roads = {w['id']:w for w in source['elements'] if w['bounds']['maxlat']>33.66}
    buildings = []
    for key,way in ways.items():
        tags = way['tags']
        way['geometry'] = [nodes[n] for n in way.pop('nodes')]
        if 'highway' in tags:
            roads[key] = way
        if tags.get('building') and len(way['geometry'])>3:
            buildings.append(way)
        if 'landuse' in tags or 'leisure' in tags or 'amenity' in tags:
            pois['w'+str(key)] = way
    return {'roads':list(roads.values()),'poi':list(pois.values()),'bld':buildings}



BASE = [
    5191348, 23012258, 19910433, 8891351, 1164110036,  # Faizabad to Zero Point
    709496387,709496386,809715981,1164110044,809715979,279034762,
    158328960,279034761,809715978,730464143,730464142, # Faisal Avenue south of Jinnah
    158494587,158494590,279034763,158494586,279034764,22811965,288860216,
    158494909,158494589,158493317,477974096,477974095,12528359,406821099,406821097,
    406821098,477974098,477974097,13787347, # Blue Area
    534752599,534752605,534717749,534752600,432454517,534752610,534717754, # I-8 ramps
    534752601,534752602,534752603,350542250,23602162,558462765,558462771,23006103,
    558462768,558462766,23006194,558462763,548198677,548198680,8745165,14021773,
]
MOUTHS = {5191348:('north',0),23012258:('north',-1)}


def west():
    # The city terrain ends west of Blue Area. Extend it toward the mosque
    # with the cached Mapzen Terrarium tiles at zoom 11, about 64 m per pixel.
    import numpy as np
    from PIL import Image
    import math
    a = np.empty((3*256,2*256))
    for i in range(2):
        for j in range(3):
            path = ROOT/'dem-far'/f'{1438+i}_{818+j}.png'
            a[256*j:256*(j+1),256*i:256*(i+1)] = np.asarray(Image.open(path))[:,:,:3] @ [256.,1.,1/256]-33268
    k = np.exp(-.5*(np.arange(-8,9)/2)**2)
    for axis in (0,1):
        a = np.apply_along_axis(lambda row:np.convolve(np.pad(row,8,mode='edge'),k/k.sum(),'valid'),axis,a)
    def sample(x,z):
        u = (((73.065+x/(111320*math.cos(math.radians(33.6))))/360+.5)*2048-1438)*256-.5
        v = ((1-math.asinh(math.tan(math.radians(33.6-z/110574)))/math.pi)*1024-818)*256-.5
        i,j = int(u),int(v)
        assert 0<=i<a.shape[1]-1 and 0<=j<a.shape[0]-1
        return (1-v+j)*((1-u+i)*a[j,i]+(u-i)*a[j,i+1])+(v-j)*((1-u+i)*a[j+1,i]+(u-i)*a[j+1,i+1])
    return sample


def wider(ground):
    # The game terrain, continued to the mosque. land.py uses the same heights.
    westward = west()
    def terrain(p):
        x,z = p
        if x>=-1792:
            return ground(p)
        # Fade out the difference between local and regional terrain over 450 m.
        weight = max(0,1-(-1792-x)/450)
        return westward(x,z) + weight*(ground((-1792,z))-westward(-1792,z))
    return terrain

I8 = [
    432454513,432454522,432454530,432454541,744546550, # Garden Avenue and roundabout
    534717753,534752597,534717752,534722424,534722425,534752595,
    18356880,432456498,432460147,534752606,534752607,534752608,534752609,900823807,
    744252115,1158514707,1158514708,
]
ZERO = [
    23014000,1164110046,25497696,386637895,25497694,25497666,9894449,1164110045, # eastbound
    723381366,129195493,129195488,1164110035,386637893,23046822, # westbound
    7973914,386637908,709496384,709496385,878726642,878726643,129195834,
    386637913,129197828,386637905,23523322,386637898,386637903,386637901,386637911,
    574613226,386637925,129195492,129195495,129195489,386637924,386637928,709496383,
    129195494,203474499,240370356,
    709496389,709496388,1232725834,1534670218,1535957739,1535957738,307541278,
    804299934,1339392498,1116345966,
]
BLUE = [
    23657587,386695991,386695988,279034765,386695984,386695980, # Faisal below
    993894335,158493318,1008712783,158328965,1008712784,993894336, # Jinnah above
    158494583,158494903,158497017,158497018,158497019,158497020,534757463,534757464,
    442021458,326060895,1393065321,1393065322,93774524,450280041,993254952,442021538,
]
MOSQUE = [
    159719010,159722092,754150824,804303657,804303658,804303659,804303660,
    23657578,23657583,270122789,288860217,859086411,270122790,
]
I8.extend([
    7973915,986058409,709348358,597886458,534752604, # I-8 centre and U-turns
    548198494,548198495,23673983,350542249,350542247,23040144,1158514706,
    23006443,23029005,23040053,23006212,556437810,556437811,23006208,23006233,
])
ZERO.extend([129197829,1116345967])
BLUE.extend([
    804323418,804323414,804323413,804323419,804323415,804323416,804323422, # 7th Avenue
    21055710,730464134,730464133,730464135,730464132,564700121,21059195,
    477974100,477974101,477974099,477974103,159728119,1161842405,708187008,
    23865945,23865952,993894342,1042734114,21058958,398069948,709363741,93773101,
])
MOSQUE.extend([847726687,847726688,22337327,22335867])
I8.extend([8103768,23006178,23006120,8103777,848198663,848198664,23028519,22703607,23020512])
ZERO.extend([23491733,12877794,159215901,159215907,159215895])
BLUE.extend([697522959,6356255,8678797,159723563,
             1536189513,1536189514,1536189510,1536189516,159355760,159344340,1536189511,
             1536189512,19887259,1536189515,1536189509,22662028,847712315,1391914739,1391914740,
             159355778,159355771,159355767,693578257,693578258,159355773,159355781,697522945,697522946])
MOSQUE.extend([158502051,51724300,19885534,158507048,158507050,158507051,158507053])
WAYS = BASE+I8+ZERO+BLUE+MOSQUE+loop.WAYS
# Stop on surveyed vertices on the far side of the last connection.
LIMITS = {
    23014000: (9,None), 23046822: (0,4), 723381366: (38,None), 1164110045: (0,4),
    51724300: (18,25), 19885534: (13,20), 697522959: (0,8), 6356255: (10,None),
    8103768: (0,14), 23006178: (13,None),
}


def select(ways):
    loop.select(ways)
    for key, span in LIMITS.items():
        ways[key]['geometry'] = ways[key]['geometry'][slice(*span)]
    for key, cross, end in [(19910433,5191348,0),(8891351,23012258,-1)]:
        g = ways[key]['geometry']
        i = next(i for i,p in enumerate(g) if p in ways[cross]['geometry'])
        ways[key]['geometry'] = g[i:] if end==0 else g[:i+1]
    for key in (22811965,288860216,270122789,288860217,859086411):
        ways[key]['tags']['name:en'] = 'Faisal Mosque Road'
    ways[158494586]['tags']['name:en'] = 'Faisal Avenue'
