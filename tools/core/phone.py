"""python3 -I tools/core/phone.py. Small first copies for the phone, before the full detail arrives."""
from pathlib import Path
from hashlib import sha256
import json
from PIL import Image

root = Path(__file__).resolve().parents[2] / 'public/tex'
folder = root / 'first'
folder.mkdir(exist_ok=True)
sources = {}
for name in ('diff', 'nor_gl', 'asphalt', 'asphalt_nr', 'boards', 'wear', 'lay1', 'lay2', 'lay3', 'lay0_nr', 'lay1_nr', 'lay2_nr', 'lay3_nr', 'walls_c', 'walls_n'):
    src = root / ('models' if name in ('diff','nor_gl') else 'low') / (name + '.webp')
    sources[name] = sha256(src.read_bytes()).hexdigest()[:12]
    grid = 6 if name.startswith('walls') else 1
    size = 80 if grid == 6 else 256 if name in ('asphalt','asphalt_nr','boards') else 192
    im = Image.open(src).convert('RGB')
    if name == 'boards':
        im.thumbnail((size, size), Image.Resampling.LANCZOS)
        im.save(folder / src.name, quality=62, method=6)
        continue
    tile = im.width // grid
    out = Image.new('RGB', (size * grid, size * grid))
    for i in range(grid):
        for j in range(grid):
            part = im.crop((i*tile, j*tile, (i+1)*tile, (j+1)*tile))
            out.paste(part.resize((size, size), Image.Resampling.LANCZOS), (i*size, j*size))
    dst = folder / src.name
    out.save(dst, quality=59 if grid == 6 else 60 if name in ('diff','nor_gl','asphalt','asphalt_nr') else 76, method=6)
    print(name, dst.stat().st_size)
Path(__file__).with_suffix('.json').write_text(json.dumps(sources, indent=2)+'\n')
