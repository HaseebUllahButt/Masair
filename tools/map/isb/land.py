"""The land under the Islamabad streets: public/map/isb/land.json and land.bin, the form of height.bin (docs/ISB.md).

height.bin has real heights only near Murree Road and the lake. This file has them for every 256 m piece that a cell of the map touches.
Places that no piece needs repeat the last height of their row, which packs to nothing.
    python3 -B tools/map/isb/land.py
"""
import json, struct, sys
from pathlib import Path

import numpy as np

sys.path[:0] = [str(Path(__file__).parent), str(Path(__file__).parent.parent/'town')]
import build as town
from source import wider

MAP = Path('public/map')
STEP, S, ROOM = 16, 256, 64


def main():
    index = json.loads((MAP/'isb/index.json').read_text())
    wide = json.loads((MAP/'terrain.json').read_text())
    pieces = {((i*200+a)//S, (j*200+b)//S) for i,j in (map(int,c.split('_')) for c in index['cells']) for a in (0,199) for b in (0,199)}
    # The points of both grids lie on the same places.
    snap = lambda v,o: o+(v-o)//STEP*STEP
    x0 = snap(min(i for i,_ in pieces)*S-ROOM,wide['x0'])
    z0 = snap(min(j for _,j in pieces)*S-ROOM,wide['z0'])
    nx = ((max(i for i,_ in pieces)+1)*S+ROOM-x0)//STEP+2
    nz = ((max(j for _,j in pieces)+1)*S+ROOM-z0)//STEP+2
    need = np.zeros((nz,nx),bool)
    for i,j in pieces:
        need[(j*S-ROOM-z0)//STEP:((j+1)*S+ROOM-z0)//STEP+2,(i*S-ROOM-x0)//STEP:((i+1)*S+ROOM-x0)//STEP+2] = True
    ground = town.terrain()
    height = wider(lambda p: ground((p[0],p[1])))
    H = np.zeros((nz,nx),np.int64)
    for j in range(nz):
        row = np.flatnonzero(need[j])
        if not len(row):
            H[j] = H[j-1] if j else 0
            continue
        last = None
        for i in range(row[0],nx):
            if need[j,i]:
                last = round(height((x0+i*STEP,z0+j*STEP))*200)
            H[j,i] = last
        H[j,:row[0]] = H[j,row[0]]
    # each height as the step away from the slope of its three neighbours (tools/map/steps.mjs)
    base = int(H[0,0])
    e = np.zeros_like(H)
    e[0,0] = 0
    e[0,1:] = H[0,1:]-H[0,:-1]
    e[1:,0] = H[1:,0]-H[:-1,0]
    e[1:,1:] = H[1:,1:]-H[1:,:-1]-H[:-1,1:]+H[:-1,:-1]
    v = np.where(e<0,-2*e-1,2*e).ravel()
    assert v.max() < 65536
    (MAP/'isb/land.bin').write_bytes(struct.pack('<i',base)+(v&255).astype('u1').tobytes()+(v>>8).astype('u1').tobytes())
    meta = {'x0':int(x0),'z0':int(z0),'step':STEP,'nx':int(nx),'nz':int(nz)}
    (MAP/'isb/land.json').write_text(json.dumps(meta))
    print(meta,len(pieces),'pieces, heights',H[need].min()/200,'to',H[need].max()/200)


main()
