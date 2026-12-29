"""Preserve court orientation and size from the source polygons.
Track lane counts, when present, take precedence over estimates. Stand
geometry is stepped from the field backwards, within its mapped footprint.
"""
import math
import shapely as g
from shapely.ops import nearest_points
from collections import Counter
def build(city,raw):
    x,z,X,Z=city['bounds']
    arena=g.box(x,z,X,Z)
    fields=[];stadiums=[];stands={}
    for i,t,p in raw['areas']:
        if not arena.contains(p):continue
        if t.get('building')=='grandstand':stands[i]=(t,p)
        if t.get('building') or t.get('indoor')=='yes' or t.get('location') in ('roof','rooftop','underground') or t.get('leisure') not in ('pitch','track'):continue
        sport=t.get('sport','').split(';')[0]
        if t.get('leisure')=='track' and sport in ('running','athletics',''):sport='running'
        if sport not in ('running','soccer','tennis','badminton','volleyball','basketball','pickleball'):continue
        box=p.minimum_rotated_rectangle
        if box.area<29 or box.area>37000:continue
        a,b,c=list(box.exterior.coords)[:3]
        L,w=math.dist(a,b),math.dist(b,c)
        if L<w:a,b,L,w=b,c,w,L
        if sport=='running' and (w<18 or L<36 or L/w<1.18 or L/w>3.5):continue
        if sport!='running' and (w<3.6 or L<6 or p.area<box.area*.72):continue
        h=math.atan2(a[0]-b[0],b[1]-a[1])
        h=(h+math.pi*.5)%math.pi-math.pi*.5
        lanes=int(t.get('lanes')) if t.get('lanes','').isdigit() else 0
        if sport=='running':lanes=min(10,max(2,lanes or round(w*.082)))
        cx,cz=box.centroid.x,box.centroid.y
        fields.append([i,sport,round(cx,2),round(cz,2),round(w,2),round(L,2),round(h,5),lanes])
        if sport=='running':
            u,v=-math.sin(h)*(L-w)*.5,math.cos(h)*(L-w)*.5
            axis=g.LineString([(cx+u,cz+v),(cx-u,cz-v)])
            stadiums.append((i,axis,w))
    # Draw seating in mapped grandstands adjoining running tracks. Split
    # the lower and upper rows along the bend at each end of the oval.
    seats={}
    for i,(t,p) in stands.items():
        if i not in city['blockids'] or not stadiums or p.area<29:continue
        track,axis,w=min(stadiums,key=lambda a:abs(a[1].distance(p.centroid)-a[2]/2))
        lo=p.distance(axis)
        hi=max(axis.distance(g.Point(x,z))for x,z in p.exterior.coords)
        if lo>w/2+24 or hi-lo<1.17 or lo<w/2-6:continue
        count=max(3,min(18,round((hi-lo)/.884)))
        rows=[]
        poly=g.make_valid(p)
        for j in range(count):
            bottom=lo+(hi-lo)*j/count
            top=lo+(hi-lo)*(j+1)/count
            band=poly.intersection(axis.buffer(top+.015,quad_segs=35))
            if j>0:band=band.difference(axis.buffer(bottom-.015,quad_segs=35))
            for shape in g.get_parts(band.simplify(.156)):
                if shape.geom_type!='Polygon' or shape.area<.385:continue
                rows.append([j+1]+[round(v*10)for pt in list(shape.exterior.coords)[:-1]for v in pt])
        if rows:seats[i]=[track,count,rows]
    city['courts']=fields
    city['stands']=seats
    print('Pitches and tracks',len(fields),Counter(a[1]for a in fields),'stepped stands',len(seats))
