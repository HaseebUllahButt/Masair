#!/usr/bin/env python3
"""Cuts the signs near the first start out of the whole sheets: called by first_signs.mjs, which sends the places on stdin."""
import json, sys
from PIL import Image
TEX, plan = sys.argv[1], json.load(sys.stdin)
for folder in ('city', 'low'):
    for name in ('letters', 'marks'):
        whole = Image.open(f'{TEX}/{folder}/{name}.webp').convert('RGB'); k = 4096 // whole.size[0]
        small = Image.new('RGB', (plan['w'] // k, plan['h'] // k))
        for x, y, w, h, u, v in plan['list']: small.paste(whole.crop((x // k, y // k, (x + w) // k, (y + h) // k)), (u // k, v // k))
        small.save(f'{TEX}/{folder}/first_{name}.webp', quality=90, method=6)
