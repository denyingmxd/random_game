"""Resolve metre-scale overlaps between road tubes in the game model.

OSM centre lines are cartographic lines, often much closer than the width
assigned to two rectangular tubes. Keep the surveyed street end nodes and
all branch topology. Offset *only* conflicting underground spans, symmetrically
to the right of travel. The stacked Yellow Crane Tunnel is handled vertically.
"""
import numpy as np
import math, collections
import shapely as sh

def clearance(db,bores):
    groups=collections.defaultdict(list)
    for i,uid in enumerate(db['wayids']):
        if uid in bores and db['rules'][i]&4:groups[bores[uid][3]].append(i)
    offsets=[]

    for fam,idx in groups.items():
        if fam==3:continue
        source={i:np.array(db['roads'][i][4:],float).reshape(-1,2)*.5 for i in idx}
        used=collections.Counter(tuple(p) for a in source.values() for p in a)
        affected={}
        for i in idx:
            points=source[i]
            a=sh.LineString(points)
            for j in idx:
                if i>=j: continue
                b=sh.LineString(source[j])
                w=(db['roads'][i][2]+db['roads'][j][2])*.05
                if a.distance(b)>w+.43:continue
                p=sh.line_interpolate_point(a,np.arange(0,a.length,3.5))
                s=sh.line_locate_point(b,p)
                q=sh.line_interpolate_point(b,s)
                near=sh.distance(p,q)<w+.23
                if not near.any():continue
                def unit(l,d):
                    ab=sh.get_coordinates(sh.line_interpolate_point(l,d+2))-sh.get_coordinates(sh.line_interpolate_point(l,np.maximum(0,d-2)))
                    return ab/np.maximum(.01,np.linalg.norm(ab,axis=1))[:,None]
                if ((np.sum(unit(a,np.arange(0,a.length,3.5))*unit(b,s),axis=1)<-.54)&near).any():
                    affected.setdefault(i,[]).append(j)
                    affected.setdefault(j,[]).append(i)
        if not affected:continue
        ids={}; links=[];seq={}
        for i,p in source.items():
            ids_i=[]
            for u,v in zip(p,p[1:]):
                n=max(1,math.ceil(math.dist(u,v)/9))
                for k in range(n):
                    point=tuple(u+(v-u)*(k/n))
                    ids_i.append(ids.setdefault(point,len(ids)))
            ids_i.append(ids.setdefault(tuple(p[-1]),len(ids)))
            seq[i]=np.array(ids_i,int)
            links.extend(zip(ids_i,ids_i[1:]))
        p0=np.array(list(ids))
        # Street joins stay at their original locations, including other mapped
        # ways meeting at an entry. Shared underground joints move as one node.
        fixed=set(ids[tuple(p[k])] for p in source.values() for k in (0,-1) if used[tuple(p[k])]==1)
        units={}
        for i,v in seq.items():
            t=np.gradient(p0[v],axis=0)
            units[i]=np.column_stack((-t[:,1],t[:,0]))/np.maximum(.05,np.linalg.norm(t,axis=1))[:,None]
        pairs=np.array(links+[(v,u) for u,v in links],int)
        ds=np.linalg.norm(p0[pairs[:,0]]-p0[pairs[:,1]],axis=1)
        weight=1/np.maximum(2,ds)
        sums=np.bincount(pairs[:,0],weights=weight)
        delta=np.zeros_like(p0)
        def smooth(d,scale):
            c=np.stack([np.bincount(pairs[:,0],weights=d[pairs[:,1],k]*weight) for k in range(2)],axis=1)
            mix=c/sums[:,None]
            d+=(mix-d)*scale
            d[list(fixed)]=0
        for step in range(9):
            p=p0+delta
            curves={j:sh.LineString(p[v]) for j,v in seq.items()}
            move=np.zeros_like(delta)
            for i,others in affected.items():
                u=seq[i];side=units[i]; at=sh.points(p[u])
                far=np.zeros(len(u))
                for j in others:
                    b=curves[j]; s=sh.line_locate_point(b,at)
                    foot=sh.get_coordinates(sh.line_interpolate_point(b,s))
                    t=sh.get_coordinates(sh.line_interpolate_point(b,s+2))-sh.get_coordinates(sh.line_interpolate_point(b,np.maximum(0,s-2)))
                    w=(db['roads'][i][2]+db['roads'][j][2])*.05
                    mask=np.sum(t[:,0:1]*side[:,1:2]-t[:,1:2]*side[:,0:1],axis=1)<-.8
                    depth=w+.65-np.linalg.norm(p[u]-foot,axis=1)
                    far=np.maximum(far,np.where(mask,depth,0))
                m=side*far[:,None]*.55
                sel=np.linalg.norm(move[u],axis=1)<np.linalg.norm(m,axis=1)
                move[u[sel]]=m[sel]
            delta+=move
            for k in range(4 if step<6 else 1):smooth(delta,.5 if step<6 else .23)
            delta*=np.minimum(1,4.6/(np.linalg.norm(delta,axis=1)+1e-6))[:,None]
        for i,u in seq.items():
            if np.max(np.linalg.norm(delta[u],axis=1))<.04:continue
            ll=p0[u]+delta[u]
            # Simplify separately between joints so routing keys match exactly.
            stops=[k for k,v in enumerate(u) if k==0 or k==len(u)-1 or used[tuple(p0[v])]>1]
            out=[ll[0]]
            for a,b in zip(stops,stops[1:]):
                out.extend(list(sh.LineString(ll[a:b+1]).simplify(.075).coords)[1:])
            db['roads'][i][4:]=[float(round(d*2,2)) for pt in out for d in pt]
            offsets.append(float(np.max(np.linalg.norm(delta[u],axis=1))))
    print('Tube clearances',len(offsets),'roads, max local adjustment',round(max(offsets),2),'m')

def blend_forks(db,pieces,graph,line,bores):
    # Couple elevations where a slip road and the through lanes still share a
    # pavement. Only use parallel, same-direction links at true branch nodes.
    groups=collections.defaultdict(list)
    for i,part in pieces.items():
        f=bores[db['wayids'][i]][3]
        if f in (0,1,2):groups[f].append(i)
    for idx in groups.values():
        for i in idx:
            a=line(i); dp=np.array([s for s,k in pieces[i]])
            pts=sh.line_interpolate_point(a,dp)
            ab=sh.get_coordinates(sh.line_interpolate_point(a,dp+1))-sh.get_coordinates(sh.line_interpolate_point(a,np.maximum(0,dp-1)))
            for j in idx:
                if i==j:continue
                b=line(j)
                w=(db['roads'][i][2]+db['roads'][j][2])*.05
                if a.distance(b)>w+.18:continue
                positions=sh.line_locate_point(b,pts)
                q=sh.line_interpolate_point(b,positions)
                distances=sh.distance(q,pts)
                ba=sh.get_coordinates(sh.line_interpolate_point(b,positions+1))-sh.get_coordinates(sh.line_interpolate_point(b,np.maximum(0,positions-1)))
                matches=(distances<w+.18) & (np.sum(ab*ba,axis=1)>.6) & (positions>.5) & (positions<b.length-.5)
                for n in np.where(matches)[0]:
                    s,k=pieces[i][n]
                    r,v=min(pieces[j],key=lambda item:abs(item[0]-positions[n]))
                    if k==v or len(graph[k])==1 or len(graph[v])==1: continue
                    cost=max(.18,abs(r-positions[n])*.85)
                    graph[k].append((v,cost));graph[v].append((k,cost))

def lining(db,line,profiles):
    """Only the boundary of the connected paved area gets tiled walls.
    Cutting each bore separately would expose lake water through the seams.
    Keep the exact cross-section at the 81 m portal from the runtime.
    """
    from shapely.ops import substring
    by_family=collections.defaultdict(list)
    for i,(enter,leave,f,*joints) in db['bores'].items():
        if f in (0,1,2):by_family[f].append(i)
    walls=collections.defaultdict(list)
    for family,indices in by_family.items():
        shells=[];caps=[]
        for i in indices:
            w=db['roads'][i][2]*.05
            p=line(i)
            enter,leave,*_=db['bores'][i]
            a=81. if enter else 0.; b=p.length-81 if leave else p.length
            curve=substring(p,a,b)
            shells.append(curve.buffer(w,cap_style='flat',join_style='mitre',mitre_limit=1.2))
            if enter:caps.append(sh.Point(curve.coords[0]).buffer(w+.15))
            if leave:caps.append(sh.Point(curve.coords[-1]).buffer(w+.15))
        hull=sh.union_all(shells)
        widths=np.array([db['roads'][i][2]*.05 for i in indices])
        outlines=sh.union_all(caps)
        sh.prepare(outlines)
        edges=[]
        for part in sh.get_parts(hull):
            if part.geom_type!='Polygon':continue
            for ring in [part.exterior,*part.interiors]:
                for a,b in zip(ring.coords,list(ring.coords)[1:]):
                    mid=sh.Point((a[0]+b[0])/2,(a[1]+b[1])/2)
                    if outlines.contains(mid):continue
                    edges.append((a,b))
        mids=sh.points(np.mean(edges,axis=1))
        curves=np.array([line(i) for i in indices])
        dist=sh.distance(mids[:,None],curves[None,:])-widths[None,:]
        owner=np.argmin(abs(dist),axis=1)
        for j,i in enumerate(indices):
            p=line(i); h=profiles[i]
            out=walls[i]
            def one(u):
                s=p.project(sh.Point(u))
                return [round(u[0]*100),round(u[1]*100),round(s*10)]
            for a,b in np.array(edges)[owner==j]:
                path=sh.LineString([a,b])
                if path.length<.006:continue
                side=sh.Point(path.interpolate(.5,normalized=True))
                s=p.project(side)
                tangent=np.subtract(p.interpolate(min(p.length,s+.25)).coords[0],
                                    p.interpolate(max(0,s-.25)).coords[0])
                # An edge bending toward the road has the same interior side
                # as the rest of the ring, even at the nose of the splitter.
                to_side=np.subtract(side.coords[0],p.interpolate(s).coords[0])
                sign=1 if np.cross(np.r_[b-a,0.],np.r_[to_side,0.])[2]>0 else -1
                if np.dot(b-a,tangent)<0:
                    a,b=b,a;sign=-sign
                n=max(1,math.ceil(path.length/6))
                prev=one(a)
                for k in range(1,n+1):
                    nxt=one(a+(b-a)*(k/n))
                    out.extend([*prev,*nxt,sign]);prev=nxt
    db['tubeWalls']=walls
    print('Sealed wall panels',sum(len(v)//7 for v in walls.values()))
