"""Cache small adjacent OSM map extracts for the lake ride."""
from pathlib import Path
import requests, time, json
root = Path('../.pindi-data/lake')
root.mkdir(exist_ok=True, parents=True)
client = requests.Session()
client.headers['User-Agent'] = 'CartographyClient/1.0'

def fetch(w,s,e,n):
    key = f'{w},{s},{e},{n}'
    path = root / f'map-{key}.json'
    if path.exists(): return
    for attempt in range(3):
        r = client.get('https://api.openstreetmap.org/api/0.6/map.json', params={'bbox':key}, timeout=45)
        if r.ok:
            assert r.json()['elements']
            path.write_bytes(r.content)
            print(key, len(r.content), flush=True)
            return
        if r.status_code==400 and e-w>.005:
            m = round((w+e)/2,6)
            fetch(w,s,m,n)
            fetch(m,s,e,n)
            return
        time.sleep(3)
    r.raise_for_status()

for x in [73.085,73.115,73.145]:
    for z in [33.691,33.717,33.665]:
        if x==73.145 and z==33.665: continue
        fetch(x,z,round(x+.03,3),round(z+.026,3))

(root/'dem').mkdir(exist_ok=True)
for x in range(11516,11526):
    for y in range(6557,6568):
        path = root/'dem'/f'{x}_{y}.png'
        if path.exists() or (root.parent/"dem"/f"14_{x}_{y}.png").exists() and (x<11517 or y>6563): continue
        r = client.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/{x}/{y}.png',timeout=30)
        r.raise_for_status()
        path.write_bytes(r.content)
