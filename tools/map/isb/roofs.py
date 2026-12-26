"""Stream only the Islamabad window into the local cache. Leave Pindi's window alone."""
import csv
import gzip
import json
import re
import urllib.request
from source import ROOT


def cache(keys):
    with (ROOT/'bldgs/links.csv').open() as f:
        links = {e['QuadKey']:e['Url'] for e in csv.DictReader(f) if e['Location']=='Pakistan'}
    for key in keys:
        out = ROOT/'isb'/f'{key}.gz'
        if out.exists():
            continue
        req = urllib.request.Request(links[key], headers={'User-Agent':'StreetMapPreview/1.0'})
        temp = out.with_suffix('.part')
        raw = ROOT/'isb'/f'{key}.source.gz'
        with (raw.open('rb') if raw.is_file() else urllib.request.urlopen(req,timeout=90)) as r, \
             gzip.GzipFile(fileobj=r) as stream, gzip.open(temp,'wt',compresslevel=2) as clipped:
            for row in stream:
                m = re.search(rb'\[\[\[([0-9.]+),\s*([0-9.]+)',row)
                if not m or not (73.031<float(m[1])<73.096 and 33.659<float(m[2])<33.739):
                    continue
                item = json.loads(row)
                points = item['geometry']['coordinates'][0]
                print(json.dumps(points,separators=(',',':')),file=clipped)
        assert temp.stat().st_size>5000, key
        temp.replace(out)


if __name__=='__main__':
    import sys
    cache(sys.argv[1:] or ["123102313","123102311"])
