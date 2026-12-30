"""Apply the surveyed Banni Chowk shop line after building the town streets."""
import shapely as sh

from arch import read, write
from market import polygon
from old_city import surface

# Metres east and south of the tower. The August 2026 view shows asphalt
# up to the steps. The central circle keeps its existing junction and kerb.
OUTLINE = [
    (2.6, -9.5), (11.6, -11.3), (38.8, -16.5), (40, -8), (27, 3.8),
    (20, 11.4), (27, 15.5), (17, 29), (2.7, 20), (-14, 14), (-20.5, 10.7),
    (-31, 12.7), (-35, .7), (-6.8, -3.4),
]


def pave():
    square = sh.Polygon([(-27520 + round(e*100), -239278 + round(s*100)) for e,s in OUTLINE])
    area = 0
    for j in (-13, -12):
        key = f'-2_{j}'
        tile = read(key)
        box = sh.box(-40000, j*20000, -20000, (j+1)*20000)
        surface(tile, box, square, square, [])
        tile['plots'] = [p for p in tile['plots'] if not square.intersects(sh.Polygon(p[0]))]
        ground = sh.union_all([polygon(r) for r in tile['asphalt']] +
                              [polygon(r) for _,r in tile['junctions']])
        area += ground.intersection(square).area
        write(key, tile)
    # The seams use the nearest centimetre.
    assert square.area - area < 2000


if __name__ == '__main__':
    pave()
