"""Preserve the relative heights of mapped building:part volumes.
The parent outline remains the collision footprint at street level. Upper
volumes have their own polygons for flight clearance and shadow rendering.
"""
import math,re
from collections import defaultdict
import shapely as g

def number(s):
    m=re.match(r'\s*([\d.]+)',str(s))
    if not m:return 0.
    try:return float(m[1])
    except ValueError:return 0.

def color(s):
    if re.fullmatch(r'#[a-fA-F0-9]{6}',s or ''):return int(s[1:],16)
    return {'orange':0xce743b,'blue':0x3974a1,'黑':0x3e4448}.get(s,0)

def build(city,raw):
    polygons={i:(t,p)for i,t,p in raw['areas']}
    parent=city['blockids']
    P=[polygons[i][1] for i in parent]
    tree=g.STRtree(P)
    all_parts=defaultdict(list)
    for i,t,p in raw['areas']:
        if not t.get('building:part') or p.area<15:continue
        floor=number(t.get('building:levels'))
        top=number(t.get('height'))
        bottom=number(t.get('min_height')) or number(t.get('building:min_level'))*3.25
        if bottom>350:continue
        source=32
        if not top or floor>0 and top<floor*2.05:
            top=floor*3.25+1.5
            source=64
        # A few connected step-backs have a storey thickness in the height
        # field and an absolute offset in min_height.
        if 3<=top<=bottom and 0<top<=30 and source==32:
            top+=bottom
            source=0
        if not 3.75<top<415 or top<=bottom+.5:continue
        cand=[k for k in tree.query(p.representative_point(),predicate='within') if parent[k]!=i]
        if not cand:continue
        k=min(cand,key=lambda k:P[k].area)
        a=P[k]
        # Parts extending far outside their footprint are unreliable. Clip
        # small overhangs to keep the way below them visible and walkable.
        n=p.intersection(a)
        if n.area<p.area*.79:continue
        for v in g.get_parts(n):
            if v.geom_type!='Polygon' or v.area<14:continue
            all_parts[k].append((i,t,v,bottom,top,source))
    groups={}
    for k,items in all_parts.items():
        area=P[k].area
        t=polygons[parent[k]][0]
        h0,style=city['blocks'][k][:2]
        # Use the height of the largest low part or the mapped podium.
        hi=max(r[4] for r in items)
        big=[v for v in items if v[2].area>.096*area and v[3]<2]
        low=[v for v in big if 4<=v[4]<hi-1.2]
        options=[v[3] for v in items if v[3]>2.7 and v[3]<hi-1.5]
        code=style&96
        mapped=number(t.get('height'))
        if 2.9<=mapped<hi-1 and (any(abs(v-mapped)<2 for v in options) or code==64):
            base=mapped;code=32
        elif code and 3.5<h0/10<hi-1:base=h0/10
        elif low:
            chosen=min(low,key=lambda v:v[4])
            base=chosen[4]
            code=chosen[5]
        elif options:base=min(options);code=0
        elif hi>=18 and not code:
            # No mapped edge height. Show a shallow connecting podium and
            # leave the unqualified part explicitly labelled as estimated.
            base=min(10.8,hi*.46);code=0
        else:continue
        out=[]
        for pid,u,p,bottom,top,source in items:
            start=max(bottom,base)
            if top<=start+.9:continue
            if p.area<area*.011 and top<9:continue
            part=g.set_precision(p.simplify(.31),.25)
            if part.is_empty or part.geom_type!='Polygon':continue
            points=[round(s*4)for x in list(part.exterior.coords)[:-1]for s in x]
            if len(points)<6:continue
            office=t.get('building') in ('commercial','office','bank','hotel','retail') or re.search('大厦|商务|中心|广场|酒店|银行|商会|国际|饭店',t.get('name',''))
            if (u.get('building:part') or t.get('building'))=='apartments' or t.get('building') in ('dormitory','apartments','residential'):kind=1 if top>=25 else 0
            elif office or top>115:kind=8 if top>=68 else 3
            elif style&15 in (2,7,4):kind=style&15
            else:kind=1 if top>=26 else 0
            out.append([pid,round(start*10),round(top*10),kind|source,*points])
        if out:groups[str(parent[k])]=[round(base*10),code,out]
    city['blocks3d']=groups
    materials={}
    for i in parent:
        t=polygons[i][0]
        facade=color(t.get('building:colour'))
        roof=color(t.get('roof:colour'))
        shape={'gabled':1,'hipped':2,'flat':3,'dome':4}.get(t.get('roof:shape'),0)
        if facade or roof or shape:materials[str(i)]=[facade,roof,shape]
    city['envelope']=materials
    print('Stepped buildings',len(groups),'volumes',sum(len(r[2])for r in groups.values()),'mapped finishes',len(materials))
