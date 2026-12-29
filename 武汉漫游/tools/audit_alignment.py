"""Compare the in-game route against the source ways BEFORE simplification.

Run after node qa/accuracy.mjs <trace.json>. This is a processing check,
not a measure of ground truth error. No map matching service is contacted.
"""
import json
import math
import sys
import pathlib
import numpy as np
import osmium
import shapely as sh

trace=json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'))
ids={int(r[0]) for r in trace['centres'] if r[0]}
lon,lat,mx,mz=trace['projection']
class Source(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.sources={}
    def way(self, w):
        if w.id in ids:
            pts=[((v.lon-lon)*mx, (lat-v.lat)*mz) for v in w.nodes if v.location.valid()]
            if len(pts)>1:
                self.sources[w.id]=sh.LineString(pts)
reader=Source()
reader.apply_file(sys.argv[2],locations=True,idx='flex_mem')
assert ids==set(reader.sources),ids-set(reader.sources)
print('Way IDs read from the source extract',len(ids))
# Include a point every five metres, as well as the ends of the short
# junction links. Compare each mapped edge only to its own original way.
delays=[]
for sid,x,z,X,Z in trace['centres']:
    if sid==0:continue
    n=max(1,math.ceil(math.hypot(X-x,Z-z)/5))
    positions=sh.points(np.linspace(x,X,n+1),np.linspace(z,Z,n+1))
    delays.extend(sh.distance(positions,reader.sources[sid]))
# The lane offset and corner smoothing are deliberate, so the driving
# curve will deviate further than the centreline does.
curve=sh.distance(sh.points(trace['points']),sh.MultiLineString(list(reader.sources.values())))
for title,errors in [('Mapped centreline to original source way',delays),('Vehicle centre to original route',curve)]:
    print(title,'n',len(errors),'p50, p95, max in metres',np.round(np.quantile(errors,[.5,.95,1]),3),
          'within 5 m',round(100*np.mean(np.array(errors)<=5),2),'%')
