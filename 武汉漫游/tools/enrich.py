"""Complete the game layers using the same regional OSM snapshot as directory.py.
Everything is packed locally. A distribution never needs a map service.
"""
from pathlib import Path
import json,gzip,os
from extract import load,folder
from railway import build as trains
from streetdata import build as markings
from busways import build as buses
from articulation import build as details

city=json.loads(gzip.decompress((folder/'city-v3.json.gz').read_bytes()))
raw=load()
trains(city,raw)
markings(city,raw)
buses(city,raw)
details(city,raw)
from lakeshore import build as lakeshore
lakeshore(city,raw)
from stadia import build as courts
courts(city,raw)
from cyclepaths import build as cycling
cycling(city,raw)
from parking import build as parking
parking(city,raw)
platform=next((p for i,t,p in raw['areas'] if i==40582727),None)
if platform is not None:
    city['lingPier']=[[round(d,2) for point in list(a.coords)[:-1] for d in point] for a in [platform.exterior,*platform.interiors]]
out=Path(__file__).resolve().parents[1] / 'assets' / 'wuhan.json.gz'
payload=json.dumps(city,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
content=gzip.compress(payload,compresslevel=9,mtime=0)
# The application can continue to serve the previous complete version until
# the replacement has been assembled and decoded successfully.
assert gzip.decompress(content)==payload
out.write_bytes(content)
print('Enriched OSM database',out.stat().st_size)
