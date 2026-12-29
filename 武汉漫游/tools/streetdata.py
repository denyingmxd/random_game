"""Roadside observations in the same local projection as the street graph.
Keep exact OSM node IDs and sole-road membership. Positioning the stop line,
signal head, poles, and phase duration is a separate job for the game.
"""
import re
from collections import Counter, defaultdict

def build(city,raw):
    x0,y0,x1,y1=city['bounds']
    marks={}
    for i,t,(x,z) in raw['points']:
        if not x0+20<x<x1-20 or not y0+20<z<y1-20:continue
        hw=(t.get('highway') or '').split(';')
        crossing='crossing' in hw
        signal='traffic_signals' in hw or t.get('crossing')=='traffic_signals' or crossing and t.get('crossing:signals')=='yes'
        if not (signal or crossing):continue
        if t.get('crossing') in ('unmarked','no') or t.get('crossing:markings')=='no':
            stripe=False
        else:stripe=crossing or signal
        code=signal+2*crossing+4*stripe
        if code & 5==0:continue
        d={'forward':1,'backward':-1}.get(t.get('traffic_signals:direction'),0)
        marks[i]=(i,round(x*10),round(z*10),code,d,[])
    limits={}
    index=defaultdict(list)
    for j,i in enumerate(city['wayids']):
        if not i:continue
        k,_,_,f=city['roads'][j][:4]
        if k>=6 or f&8 or city['rules'][j]&1:continue
        index[i].append(j)
    for i,t,line in raw['ways']:
        if i not in index:continue
        for j in index[i]:
            match=re.fullmatch(r'(\d+)(?:\s*km/h)?',t.get('maxspeed',''))
            if match and 5<=int(match[1])<=120:
                limits[j]=int(match[1])
            if city['roads'][j][3]&16 or city['rules'][j]&4:continue
            for node in raw['waynodes'].get(i,[]):
                if node in marks:marks[node][-1].append(j)
    city['streetMarkers']=sorted(v for v in marks.values() if v[-1])
    city['limits']=limits
    # OSM polygons at three transport interchanges include a covered
    # carriageway under part of the structure. Keep the actual upper outline
    # but open the lower floor, matching the same roads as the collision mesh.
    import shapely as sh
    voids={}
    for uid,span in {
        211138044: (118334681,1580178331,1591300240),
        2992605934: (231785989,231786004,1496302969),
        2992605936: (231785988,231785989,231786004),
        2630505302: (1315252652,1583991145)
    }.items():
        a=city['blocks'][city['blockids'].index(uid)]
        outline=sh.Polygon([(x/2,z/2) for x,z in zip(a[2::2],a[3::2])])
        cut=[]
        for k,i in enumerate(city['wayids']):
            if i in span:
                r=city['roads'][k]
                cut.append(sh.LineString([(x/2,z/2) for x,z in zip(r[4::2],r[5::2])]).buffer(r[2]/20+1.3,quad_segs=3))
        part=outline.difference(sh.union_all(cut)).simplify(.28)
        voids[uid]=[[round(u*10) for xy in list(p.exterior.coords)[:-1] for u in xy] for p in sh.get_parts(part) if p.geom_type=='Polygon' and p.area>4]
    city['arcades']=voids
    # Preserve the upper floor instead of tearing down an entire building
    # where a mapped passage cuts through it. Include entrances beyond the
    # wall to keep the path open after decimetre/half-metre quantisation.
    passages=[];headroom=[]
    for j,rule in enumerate(city['rules']):
        if not rule&16384:continue
        a=city['roads'][j]
        line=sh.LineString([(x*.5,z*.5)for x,z in zip(a[4::2],a[5::2])])
        w=a[2]*.05+(.53 if a[0]>=6 else .92)
        passages.append(line.buffer(w,quad_segs=3))
        headroom.append(3.96 if a[0]>=6 else 5.79)
    tree=sh.STRtree(passages)
    through={}
    for i,a in enumerate(city['blocks']):
        uid=city['blockids'][i]
        if uid in voids:continue
        shape=sh.Polygon([(x*.5,z*.5)for x,z in zip(a[2::2],a[3::2])])
        indices=tree.query(shape,predicate='intersects')
        if not len(indices):continue
        clear=sh.union_all([passages[k]for k in indices])
        room=round(10*max(headroom[k]for k in indices))
        clean=sh.make_valid(shape)
        if clear.intersection(clean).area<.19:continue
        feet=clean.difference(clear).simplify(.09)
        through[uid]=[room,[[round(x*10)for pt in list(p.exterior.coords)[:-1]for x in pt] for p in sh.get_parts(feet) if p.geom_type=='Polygon' and p.area>1.4 and not len(p.interiors)]]
    city['through']=through
    print('Building passages',len(passages),'under',len(through),'buildings')
    print('OSM in-bounds marked nodes',len(city['streetMarkers']),'signal',sum(1 for m in city['streetMarkers'] if m[3]&1),'posted speed',len(limits),Counter(limits.values()))
