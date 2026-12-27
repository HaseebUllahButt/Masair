"""North-up plans from the actual exported cells. No web map or browser."""
import argparse
import json
from collections import defaultdict
from pathlib import Path
from math import hypot

from PIL import Image, ImageDraw, ImageFont

parser = argparse.ArgumentParser()
parser.add_argument('--city', type=Path, required=True)
parser.add_argument('--out', type=Path, default=Path('shots/lead/r10/town'))
parser.add_argument('--raja',action='store_true')
args = parser.parse_args()
root = Path('public/map/expansion/raja' if args.raja else 'public/map/town')
index = json.loads((root/'index.json').read_text())
cells = [json.loads((root/(name+'.json')).read_text()) for name in index['cells']]
points = defaultdict(dict)
for c in cells:
    for i,k,run in c['edges']:
        points[i].update({k+j:p for j,p in enumerate(run)})

args.out.mkdir(exist_ok=True,parents=True)
city = json.loads(args.city.read_text())
paper,ink,water,ochre = '#fcfaf3','#1a3442','#1b6870','#d27034'


def face(size,bold=False):
    family = 'LiberationSans-Bold.ttf' if bold else 'LiberationSans-Regular.ttf'
    return ImageFont.truetype(family,size)


def draw(name,title,cx,cz,scale,width,height):
    im = Image.new('RGB',(width,height),paper)
    d = ImageDraw.Draw(im)
    close = scale>1

    def xy(x,z):
        return round(width/2+(x-cx)*scale),round(height/2+(z-cz)*scale)

    def project(r):
        return [xy(x/100,z/100) for x,z,*_ in r]

    def inside(p,margin=0):
        return margin<=p[0]<=width-margin and margin<=p[1]<=height-margin

    def poly(r,fill,stroke):
        if any(inside(p,-90) for p in r):
            d.polygon(r,fill,stroke,width=2 if close else 1)

    for c in cells:
        for kind,rings,_ in c['areas']:
            poly(project(rings[0]),'#dfecd6','#b7caaa')
    for r,(tag,owner) in zip(city['spaces'],city['owners']):
        if tag in ('back','plot','landmark') and owner not in index['replaceBacks']:
            poly([xy(*p) for p in r],'#e1dfd8','#c5c2ba')
    for c in cells:
        for ring,_,_,_,_,_,_,src,_ in c['plots']:
            poly(project(ring),'#f4d2a2' if src=='estimate' else '#cddde1',
                 ochre if src=='estimate' else '#718c9b')
    for key,rows in city['routes'].items():
        pts = [xy((x+u)/2,(z+v)/2) for _,x,z,_,u,v in rows]
        if pts:
            d.line(pts,'#b9b7ad',max(2,round(scale*9)))
    for tag in ['walks','asphalt','junctions']:
        # A mask per surface preserves islands inside roads.
        layer = Image.new('1',im.size)
        mask = ImageDraw.Draw(layer)
        shapes = []
        for c in cells:
            for row in c[tag]:
                rings = row[1] if tag=='junctions' else row
                if any(inside(q,-200) for q in project(rings[0])):
                    shapes.append(rings)
        for rings in sorted(shapes,key=len,reverse=True):
            for j,r in enumerate(rings):
                mask.polygon(project(r),fill=int(j==0))
        im.paste({'walks':'#dac69c','asphalt':water,'junctions':'#164951'}[tag],mask=layer)

    if args.raja:
        poly(project(index['walkZone']['outline']),'#a63e39','#a63e39')
        for item in json.loads(Path(__file__).with_name('reserves.json').read_text()):
            if item.get('kind')=='solid' and item['y0']<2:
                poly([xy(*p) for p in item['poly']],'#e1dfd8','#786e62')
    # Keep names horizontal. A thin leader points to the exact street sample
    # whose width is printed. Give named streets priority over lane widths.
    taken = []
    def label(p,text,big=False):
        if not inside(p,24) or p[1]<158 or p[1]>height-125:
            return False
        f = face(27 if big else 20 if close else 22,True)
        w,h = round(f.getlength(text))+20, 44 if big else 34
        for a,b in [(12,-h-12),(-w-12,-h-12),(12,12),(-w-12,12),
                    (-w//2,-h-54),(-w//2,54),(46,-h//2),(-w-46,-h//2)]:
            x,z = p[0]+a,p[1]+b
            if x<18 or z<136 or x+w>width-18 or z+h>height-95:
                continue
            if any(x<r+8 and x+w>l-8 and z<v+8 and z+h>u-8 for l,u,r,v in taken):
                continue
            taken.append((x,z,x+w,z+h))
            fill = ink if big else paper
            d.line([p,(x+w//2,z+h//2)],ink,2)
            d.ellipse((p[0]-5,p[1]-5,p[0]+5,p[1]+5),ink,paper)
            d.rounded_rectangle((x,z,x+w,z+h),6,fill,ink)
            d.text((x+w/2,z+h/2),text,paper if big else ink,font=f,anchor='mm')
            return True
        return False

    if not close:
        main = city['routes']['north']
        for s,x,z,_,u,v in main:
            if s in (3150, 5680):
                label(xy(x,z),'Murree Road', True)
    for c in cells:
        for x,z,en,_,kind,_ in c['places']:
            if (en,kind) in [('Banni Chowk','traffic_signals'),('Commercial Market','marketplace')]:
                label(xy(x/100,z/100),en,True)
    if args.raja:
        label(xy(-895,-1430),'Fowara Chowk',True)
    used = defaultdict(list)
    for i,a,b,en,_,cls,w,*_ in sorted(index['edges'],key=lambda e:(bool(e[3]),len(points[e[0]])),reverse=True):
        if not en and not close:
            continue
        line = project([v for j,v in sorted(points[i].items())])
        shown = [p for p in line if inside(p,40) and 155<p[1]<height-125]
        if not shown:
            continue
        p = shown[len(shown)//2]
        if any(hypot(p[0]-x,p[1]-z)<(440 if en else 135) for x,z in used[en]):
            continue
        width_label = f'{w:g} m path' if cls=='walk' else f'{w:g} m'
        if label(p,(en+'   ' if en else '')+width_label):
            used[en].append(p)
    for _,x,z,_,kind,join in index['nodes']:
        if not join:
            continue
        u,v = xy(x/100,z/100)
        d.ellipse((u-9,v-9,u+9,v+9),ochre,paper,width=2)

    d.rectangle((0,0,width,126),paper)
    d.text((36,18),title,ink,font=face(46,True))
    keys = [(water,'Street'),('#718c9b','Mapped roof'),(ochre,'Estimated shop'),('#bcb9ae','Existing city'),('#92b583','Grounds')]
    if args.raja:
        keys.append(('#a63e39','Walk'))
    x = 38
    for color,word in keys:
        d.rectangle((x,88,x+23,105),color)
        d.text((x+33,96),word,ink,font=face(21),anchor='lm')
        x += 70+round(face(21).getlength(word))
    d.text((width-38,42),'North up',ink,font=face(25,True),anchor='rm')
    step = 50 if close else 250
    x = width-37
    d.line([(x-step*scale,100),(x,100)],ink,6)
    d.text((x-step*scale-18,98),f'{step} m',ink,font=face(22),anchor='rm')
    d.rectangle((0,height-82,width,height),paper)
    d.text((38,height-69),'Labels show local street widths. Orange circles mark joins to Murree Road.',ink,font=face(22))
    d.text((38,height-38),'© OpenStreetMap contributors  /  Microsoft Global ML Building Footprints  /  Pindi Ride',ink,font=face(19))
    im.save(args.out/(name+'.png'))


if args.raja:
    draw('area','Saddar and the old city',-845,-560,.66,1500,2400)
    draw('raja','Raja Bazaar and Ganj Mandi',-1000,-1605,1.75,1620,1200)
    draw('saddar','Saddar',-1070,410,1.22,1620,1200)
    sheet = Image.new('RGB',(3120,2400),paper)
    for name,at in [('area',(0,0)),('raja',(1500,0)),('saddar',(1500,1200))]:
        with Image.open(args.out/(name+'.png')) as tile:
            sheet.paste(tile,at)
    sheet.save(args.out/'sheet.png')
    raise SystemExit

draw('town','Rawalpindi streets',-100,-3110,.74,2050,2840)
draw('banni','Banni Chowk',-275,-2393,3.5,1780,1600)
draw('commercial','Commercial Market',457,-4150,3.5,1780,1600)


# Helm embeds the three local pictures in the offline viewer.
names = [('town','All streets'), ('banni','Banni Chowk'), ('commercial','Commercial Market')]
html = """<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{margin:0}
nav{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
button{padding:8px 10px;background:var(--card);color:inherit;font:inherit;border:1px solid var(--line);border-radius:var(--radius);cursor:pointer}
button[aria-pressed=true]{background:var(--text);color:var(--bg)}
main{overflow:auto;max-height:780px}
img{width:100%;height:auto;display:block;cursor:zoom-in}
.zoom img{width:auto;cursor:zoom-out}
[hidden]{display:none}
</style><nav>"""
for name,title in names:
    html += f'<button>{title}</button>'
html += '</nav><p>Tap a map for full size. Tap again to fit.</p><main>'
for name,title in names:
    html += f'<img src="{name}.png" alt="{title}" hidden>'
html += """</main><script>
const btn=[...document.querySelectorAll('button')],pics=[...document.images], frame=document.querySelector('main');
function show(n){
  frame.classList.remove('zoom');
  frame.scrollTo(0,0);
  btn.forEach((b,i)=>{b.setAttribute('aria-pressed',i===n);pics[i].hidden=i!==n})
}
btn.forEach((b,i)=>b.onclick=()=>show(i));
frame.onclick=e=>{
  if(e.target.tagName!=='IMG') return;
  const x=e.offsetX/e.target.width, y=e.offsetY/e.target.height;
  frame.classList.toggle('zoom');
  frame.scrollTo(x*e.target.width-frame.clientWidth/2,y*e.target.height-frame.clientHeight/2)
}
show(0);
</script>"""
(args.out/'maps.html').write_text(html)
