"""Order in-bounds tracks by *platform* stops, retaining gaps at map edges.

The compiled metre grid carries a single directional member set per service.
The other direction in the game reuses the alignment, with a lateral offset.
"""
import math,re,collections
import numpy as np
import shapely as g
from shapely.ops import substring

def title(t):
    v=t.get('name:zh-Hans') or t.get('name:zh') or t.get('name') or ''
    return v.split(';')[0].strip().rstrip('站').removesuffix('地铁').translate(str.maketrans('鋪濟臺灣龍陽廟橋','铺济台湾龙阳庙桥'))

def components(p):
    if p.geom_type=='LineString' and not p.is_empty:
        yield p
    elif hasattr(p,'geoms'):
        for q in p.geoms:yield from components(q)

def build(city,src):
    info={}
    x,z,X,Z=city['bounds'];box=g.box(x,z,X,Z)
    stations={v[0][:-3]:v[1:3] for v in city['poi'] if v[4]=='地铁站'}
    nodes={i:(t,p) for i,t,p in src['points']}
    ways={i:(t,q) for i,t,q in src['ways']}
    # Public stop_position nodes correspond to the platforms, which may have
    # several hundred metres of separation at interchange stations.
    options=collections.defaultdict(list)
    for rel,t,members in src['relations']:
        ref=t.get('ref','')
        if t.get('route')!='subway' or not ref.isdigit(): continue
        line=int(ref)
        stops={}; spans=[]; ids=[]
        for k,i,role in members:
            if k=='n' and i in nodes:
                t0,pt=nodes[i]
                if not title(t0): continue
                stops[title(t0)]=(i,pt,t0.get('name:en',''))
            if k=='w' and i in ways:
                tags,q=ways[i]; p=g.LineString(q)
                for part in components(p.intersection(box)):
                    if part.length<1:continue
                    spans.append((part,tags.get('bridge') not in ('no',None)))
                    ids.append(i)
        if not spans:continue
        raw=g.line_merge(g.MultiLineString([v for v,e in spans]))
        if raw.geom_type!='LineString': continue
        options[line].append((rel,raw,stops,spans,ids))
    total=0;errors=[]
    for row in city['subway']:
        ref,col,names,parts=row
        seed=g.line_merge(g.MultiLineString([np.array(a).reshape(-1,2) for a in parts]))
        assert seed.geom_type=='LineString' and seed.is_ring==(ref==12)
        best=None
        for rel,raw,stops,spans,ids in options[ref]:
            stops=stops.copy()
            for name in names:
                key=name.rstrip('站')
                if key in stops:continue
                # Names sometimes use Traditional characters or a variant spelling.
                foot=min(stops.values(),key=lambda v:math.dist(v[1],stations[name]))
                if math.dist(foot[1],stations[name])<365:stops[key]=foot
            if not all(n.rstrip('站') in stops for n in names): continue
            gap=g.hausdorff_distance(seed,raw)
            if best is None or best[0]>gap:best=(gap,rel,raw,stops,spans,ids)
        assert best is not None,(ref,[set(n.rstrip('站') for n in names)-v.keys() for _,_,v,_,_ in options[ref]])
        gap,rel,raw,stops,spans,ids=best
        use=[stops[n.rstrip('站')] for n in names]
        pts=g.points([v[1] for v in use])
        # The line-merge origin is arbitrary, especially for the circle line.
        s=g.line_locate_point(raw,pts)
        if np.median(np.diff(s))<0:raw=raw.reverse()
        if raw.is_ring:
            zero=raw.project(pts[0])
            if .01<zero<raw.length-.01:
                a=substring(raw,zero,raw.length);b=substring(raw,0,zero)
                raw=g.LineString([*a.coords,*list(b.coords)[1:]])
        coords=[]
        for a,b in raw.simplify(.42).coords:
            q=(round(a,1),round(b,1))
            if not coords or coords[-1]!=q:coords.append(q)
        l=g.LineString(coords)
        s=g.line_locate_point(l,pts)
        if ref==12:s[0]=0
        assert np.min(np.diff(s))>300,(ref,s)
        sep=g.distance(pts,l)
        assert np.max(sep)<8,(ref,np.max(sep))
        errors.extend(sep.tolist())
        for a,n in zip(pts,names):
            assert a.distance(g.Point(stations[n]))<600,(ref,n)
        raised=[]
        for curve,elevated in spans:
            if not elevated: continue
            ends=sorted([l.project(g.Point(curve.coords[j])) for j in (0,-1)])
            raised.append(ends)
        pieces=[]
        for a,b in sorted(raised):
            if pieces and a<pieces[-1][1]+.5:pieces[-1][1]=max(pieces[-1][1],b)
            else:pieces.append([a,b])
        row[3]=[[d for pair in coords for d in pair]]
        info[ref]={'s':[round(d,1) for d in s],'hi':[[round(d,1) for d in p] for p in pieces],
                   'platforms':[v[0] for v in use],'en':[v[2] for v in use],'relation':rel,'ways':ids}
        across=l.length if ref==12 else s[-1]-s[0]
        total+=across
        print(ref,rel,len(s),'stops',round(across),'m, largest side error',round(max(sep),2),'elevated',info[ref]['hi'])
    city['rail']=info
    print('Rail inside stations',round(total),'m, platform alignments',len(errors),'max error',round(max(errors),3))
