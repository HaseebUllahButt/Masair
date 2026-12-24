"""Cache the map window from the compressed global building tile."""
import gzip,json,sys
from pathlib import Path
folder=Path('../.pindi-data/bldgs')
with gzip.open(folder/sys.argv[1]) as stream,gzip.open(folder/'window.gz','wt') as out:
    for line in stream:
        points=json.loads(line)['geometry']['coordinates'][0]
        lon,lat=points[0]
        if 73.045<lon<73.105 and 33.584<lat<33.682:
            print(json.dumps(points,separators=(',',':')),file=out)
