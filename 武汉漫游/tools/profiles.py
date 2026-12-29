"""Construct continuous deck profiles from the road graph.
Elevations are estimates for game clearance, not surveyed heights. For the
mapped tunnels the ground texture is split around the open approach ramps.
"""
import collections,heapq,math,re
import numpy as np
import shapely as g
from shapely.ops import substring
from boreways import solve,bores
from tubejoints import clearance,lining
def make_profiles(db,ways):
    roads,rules,sid=db['roads'],db['rules'],db['wayids']
    clearance(db,bores)
    geom={}
    tracks={};ramps=[]
    def line(i):
        if i not in geom:geom[i]=g.LineString(np.reshape(roads[i][4:],(-1,2))*.5)
        return geom[i]
    stairways={
        # Heights at each mapped end, with fractional breakpoints on intermediate landings.
        103754207:[6.3,6.3],103754208:[0,6.3,0],103754215:[6.3,0],1493681535:[0,6.3],
        612506844:[6.45,6.45],612506845:[6.45,6.45],612506846:[0,6.45,0],
        612506847:[0,6.45],612506848:[0,6.45,0],
        703324088:[0,6,0],703324089:[6,0],703324090:[6,6],
        455186806:[0,6.2],1578736907:[6.2,0],1578736908:[6.2,6.2],
        1578736909:[6.2,0],1578736910:[6.2,0],1578736911:[6.2,0],1578736912:[6.2,0]
    }
    t_landing={103754208:103754207,612506846:612506844,612506848:612506844,703324088:703324090}
    def put(i,p):
        # A flat pair array of distance/rise in decimetres.
        tracks[i]=[round(v*10) for q in p for v in q]
    for i,(way,rule)in enumerate(zip(sid,rules)):
        if rule&4:continue
        if way in stairways:
            L=line(i).length
            pr=stairways[way]
            if way in t_landing:
                other=line(sid.index(t_landing[way]))
                u=line(i).intersection(other)
                if u.geom_type=='MultiPoint':u=u.geoms[0]
                m=line(i).project(u)
                put(i,[(0,0),(max(m-1.45,1),pr[1]),(min(m+1.45,L-1),pr[1]),(L,0)])
            else:put(i,[(0,pr[0]),(L,pr[-1])])
    solve(db,line,put,ramps)
    lining(db,line,tracks)
    graph=collections.defaultdict(list)
    lows=set()
    upper={}
    store={}
    for i,road in enumerate(roads):
        k,_,dm,flag=road[:4]
        if k>5 or rules[i]&8192:continue
        coords=list(zip(road[4::2],road[5::2]))
        if not rules[i]&512 or flag&26:
            lows.update(coords)
            continue
        info=ways.get(sid[i],({},))[0]
        try:layer=int(info.get('layer',1))
        except:layer=1
        if layer<0 or info.get('bridge') in ('movable','boardwalk'):
            lows.update(coords)
            continue
        ht=7.25+min(2,max(0,layer-1))*5.3
        if rules[i]&8:ht=8.55
        # Interpolate every 12m or less. Shared OSM nodes are common keys.
        length=0.;hold=[(0,coords[0])]
        for start,end in zip(coords,coords[1:]):
            L=math.dist(start,end)*.5
            parts=max(1,math.ceil(L/12))
            last=start
            for n in range(1,parts+1):
                u=end if n==parts else (i,len(hold),0)
                d=L/parts
                length+=d
                hold.append((length,u))
                graph[last].append((u,d));graph[u].append((last,d))
                upper[last]=max(ht,upper.get(last,0));upper[u]=max(ht,upper.get(u,0))
                last=u
        store[i]=hold
    # A multi-source shortest path with a rise cost per metre makes on-ramps
    # meet the deck at the same height, even when a viaduct spans many ways.
    # Approaches were extended in the renderer to span the full water edge.
    # Feather viaducts back to the same datum at those join locations.
    ends=[(a*.5,b*.5)for bridge in db['bridges'] for a,b in [bridge['path'][:2],bridge['path'][-2:]]]
    for i,nodes in store.items():
        l=line(i)
        x,z,X,Z=l.bounds
        close=[pt for pt in ends if x-235<pt[0]<X+235 and z-235<pt[1]<Z+235]
        if not close:continue
        for d,u in nodes:
            pos=l.interpolate(d).coords[0]
            bound=min(math.dist(c,pos) for c in close)
            upper[u]=min(upper[u],max(0,bound-24)*.072)
    heap=[]
    for q in graph:
        if q in lows or len(graph[q])==1:upper[q]=0.
        heap.append((upper[q],q))
    heapq.heapify(heap)
    while heap:
        h,u=heapq.heappop(heap)
        if h>upper[u]:continue
        for v,d in graph[u]:
            alt=h+d*.079
            if alt<upper[v]:
                upper[v]=alt
                heapq.heappush(heap,(alt,v))
    for i,nodes in store.items():
        if max(upper[q] for d,q in nodes)<.43:continue
        pts=g.LineString([(d,upper[q]) for d,q in nodes]).simplify(.09).coords
        put(i,pts)
    # Two carriageways of Chuping Rd on the same lake crossing. The map
    # gives centre lines and bridge endpoints. Clearance is for the simulation.
    for i,u in enumerate(sid):
        if u in (664563038,1479297392,98582989,236666710):
            l=line(i).length
            put(i,[(0,0),(24,.4),(111,5.6),(l/2,6.1),(l-111,5.6),(l-24,.4),(l,0)])
    # Lower carriageways of Yangsigang connect to the four lower ramps.
    # The main deck is a separate centreline and does not share graph nodes.
    for i,rule in enumerate(rules):
        if not rule&8192:continue
        l=line(i).length
        start,end=tuple(roads[i][4:6]),tuple(roads[i][-2:])
        a,b=upper[start],upper[end]
        assert min(a,b)>5
        put(i,[(0,a),(36,a+1.4),(204,27.1),(242,28.5),(l-242,28.5),(l-204,27.1),(l-36,b+1.4),(l,b)])
    db['profiles']=tracks
    print('profiled',len(tracks),'road and walkway sections')
    # Recent terraced waterfront in front of Wuhan University. The polygon
    # reuses the south side of the mapped swimming enclosure.
    south=[(7182.4,446.6),(7198.4,452.2),(7239.9,463.5),(7279.5,476.5),(7300.6,484.7),(7321.,494.8),(7369.,523.2)]
    db['lingbo']=south
    ramps.append(g.Polygon([(x,z-16)for x,z in south]+[(x,z+7.85)for x,z in reversed(south)]))
    portals=g.union_all(ramps)
    # Use separate render cutouts, so the top-down map retains a complete
    # ground footprint. Keep all lakes, coastlines and original terrain holes.
    def rings(geom):
        return [[round(d*10) for p in list(ring.coords)[:-1] for d in p]for ring in [geom.exterior,*geom.interiors]]
    g.prepare(portals)
    def prepare(polys):
        ops={}
        for i,p in enumerate(polys):
            outer=np.reshape(p[0],(-1,2))*.5
            a,z=outer.min(axis=0);b,Z=outer.max(axis=0)
            if not portals.intersects(g.box(a,z,b,Z)):continue
            shp=g.make_valid(g.Polygon(outer,[np.reshape(r,(-1,2))*.5 for r in p[1:]]))
            if not portals.intersects(shp):continue
            ops[i]=[rings(s) for s in g.get_parts(shp.difference(portals)) if s.geom_type=='Polygon' and s.area>2]
        return ops
    # The independent eight-metre relief mesh used to cover ramps under
    # hills even where the flat mesh had been cut. Split cells once here.
    cells={}
    for p in g.get_parts(portals):
        x,z,X,Z=p.bounds
        for a in range(8*math.floor(x/8),math.ceil(X),8):
            for b in range(8*math.floor(z/8),math.ceil(Z),8):
                key=a*30000+b
                if key in cells:continue
                box=g.box(a,b,a+8,b+8)
                if not portals.intersects(box):continue
                cells[key]=[rings(s)for s in g.get_parts(box.difference(portals)) if s.geom_type=='Polygon' and s.area>.005]
    db['cuts']=[prepare(db['land']),prepare([p for k,p in db['green']]),cells]
    print('ground cut-outs',list(map(len,db['cuts'])))
