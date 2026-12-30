"""Cuts phone numbers from the names of the open map. The game shows no phone numbers.
python3 tools/map/phones.py checks the rule and all names in public/map."""
import json
import re
import sys
from pathlib import Path

# seven digits or more, with single spaces, dots, strokes or brackets between them: 051 5773509, 0300-1234567, +92 (51) 577 35 09
NUMBER = re.compile(r'(?:\b(?:ph(?:one)?|tel|cell|mob(?:ile)?|call|contact|whatsapp)\b[\s.:#]*(?:no\b)?[\s.:#]*)?[+(]*\d(?:[\s()./\-–]{0,3}\d){6,}\)?', re.I)
YEARS = re.compile(r'(?:1[89]|20)\d\d[\s\-–/]+(?:1[89]|20)\d\d')  # 1947-2010


def without_phone(name):
    cut = NUMBER.sub(lambda m: m[0] if YEARS.fullmatch(m[0]) else ' ', name)
    return name if cut == name else re.sub(r'\s+', ' ', cut).strip(' ,;:/|-–(&')


def texts(o):
    if isinstance(o, str):
        yield o
    elif isinstance(o, dict):
        for v in o.values():
            yield from texts(v)
    elif isinstance(o, list):
        for v in o:
            yield from texts(v)


if __name__ == '__main__':
    for a, b in {
        'New Hamza Jewellers 051 5773509': 'New Hamza Jewellers',
        'Ali Autos, Ph: 0300-1234567': 'Ali Autos',
        'Ali Autos (0300 1234567) Saddar': 'Ali Autos Saddar',
        '+92 51 577 35 09 / 5773510 Ali Autos': 'Ali Autos',
        'علی آٹوز ۰۵۱۵۷۷۳۵۰۹': 'علی آٹوز',
        'Rescue 1122': 'Rescue 1122', 'Street 16': 'Street 16', 'Since 1947-2010': 'Since 1947-2010', 'Block 6': 'Block 6',
    }.items():
        assert without_phone(a) == b, (a, without_phone(a))
    bad = 0
    letters = re.compile(r'[A-Za-z\u0600-\u06ff]{3}')
    for f in sorted(Path('public/map').rglob('*.json')):
        if f.name == 'sees.json' or f.parent.name == 'life':
            continue  # packed lists of blocks, no names
        for t in texts(json.loads(f.read_text())):
            if len(t) < 120 and letters.search(t) and not re.fullmatch(r'\d+-\S*end\S*|[a-z]+-\d+-\d+', t) and without_phone(t) != t:
                bad += 1
                print(f, '|', t)
    print('PHONE NUMBERS IN NAMES' if bad else 'NO PHONE NUMBER IN ANY NAME')
    sys.exit(bad > 0)
