"""Widen narrow medians on the sampled road. Keep the outer kerbs in place."""
import json
from pathlib import Path
import numpy as np
import shapely as sh

root=Path('public/map')
route=json.loads((root/'route.json').read_text())
axes=[sh.LineString([(p[0],p[2]) for p in l['pts']]) for l in route['lines']]
for line,other in zip(route['lines'],axes[::-1]):
    pts=line['pts']
    a=np.array([p[:4] for p in pts])
    xy=a[:,::2]
    loc=sh.points(xy)
    across=sh.get_coordinates(sh.line_interpolate_point(other,sh.line_locate_point(other,loc)))
    gap=np.linalg.norm(across-xy,axis=1)-a[:,3]
    ds=np.r_[0,np.cumsum(np.linalg.norm(np.diff(xy,axis=0),axis=1))]
    # Track at north 900 and the approaches to Committee Chowk. Do not
    # change the U-turns or roads away from the elevated Metro.
    need=(gap<3.25)&(xy[:,1]<830)&(xy[:,1]>-7700)
    def taper(need):
        away=np.full(len(ds),1e6)
        for i in np.where(need)[0]:away=np.minimum(away,np.abs(ds-ds[i]))
        return (1+np.cos(np.pi*np.minimum(away/72,1)))/2
    cut=.7*taper(need)
    # Blend back to zero before any road already at the minimum width.
    for i in np.where(a[:,3]<7.7)[0]:
        cut=np.minimum(cut,a[i,3]-7+.7*(1-taper(np.arange(len(ds))==i)))
    tangent=np.gradient(xy,axis=0)
    normal=tangent[:,[1,0]]*[1,-1]
    normal/=np.linalg.norm(normal,axis=1)[:,None]
    # Both ways run on the left. Shift out by half the change in width.
    for p,w,centre in zip(pts,np.round(a[:,3]-cut,2),np.round(xy+normal*cut[:,None]/2,2)):
        p[0],p[2]=centre.tolist()
        p[3]=float(w)
        p[4]=3 if w>=9.3 else 2
(root/'route.json').write_text(json.dumps(route,separators=(',',':')))
