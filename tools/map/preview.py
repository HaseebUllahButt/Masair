"""Draw a private plan for checking geometry."""
import json
from pathlib import Path
from PIL import Image,ImageDraw
root=Path('public/map')
def load(path):
    return json.loads((root/(path+'.json')).read_text())
chunks=[load('chunks/'+k) for k in load('index')['chunks']]
def draw(path,x0,z0,w,h,scale):
    im=Image.new('RGB',(w,h),'#fff7e6')
    pen=ImageDraw.Draw(im)
    def pt(x,z):return ((x-x0)*scale,(z-z0)*scale)
    def line(pts,width,color):
        pen.line([pt(x,z) for x,y,z,*_ in pts],color,width=max(1,round(width*scale)))
    for chunk in chunks:
        for a in chunk['areas']:
            pen.polygon([pt(*p) for p in a['poly']],'#a4c19b')
    for chunk in chunks:
        for b in chunk['buildings']:
            pen.polygon([pt(*p) for p in b['poly']],'#bd3e20' if b['shops'] else {'ml':'#60676c','infill':'#d59c4c','osm':'#38749c'}[b['source']])
        for r in chunk['roads']:line(r['pts'],r['width'],'#bcae98')
    for r in load('route')['lines']:line(r['pts'],10,'#1c355c')
    line(load('metro')['track'],4,'#d03c74')
    im.save(path)
draw('/tmp/pindi-plan.png',-1750,-9100,575,1150,.105)
draw('/tmp/pindi-sixth.png',725,-5100,760,960,1)
