"""Match labels to actual water polygons. Select pedestrian shore access on
the same side as the map marker, rather than placing a walker in a lake."""
import numpy as np
import shapely as g

def shores(db,src,name,arena):
    water=[g.Polygon(np.reshape(p[0],(-1,2))*.5,[np.reshape(h,(-1,2))*.5 for h in p[1:]]) for p in db['water']]
    data=[]
    for uid,t,p in src['areas']:
        if t.get('natural')!='water' or not name(t) or p.area<2000:continue
        n=name(t)
        if uid==197931386:n='南湖幸福湾'
        if n in ('长江','汉江','武汉长江','汉水') or p.intersection(arena).area<1800:continue
        data.append((uid,n,p))
    shapes=[v[2]for v in data]
    tree=g.STRtree(shapes)
    pubs=[]
    for i,p in enumerate(water):
        if p.area<2200:continue
        best=.48;winner=None
        for j in tree.query(p,predicate='intersects'):
            uid,n,s=data[j]
            rate=s.intersection(p).area/p.area
            if rate>best:best,winner=rate,(n,uid)
        if not winner:continue
        xy=g.maximum_inscribed_circle(p,tolerance=10).coords[0]
        if winner[1]==21623377:xy=(6266,6375)
        pubs.append([i,winner[0],*map(round,xy),round(p.area),winner[1]])
    db['lakes']=pubs
    print('Named water polygons',len(pubs),'largest',sorted(pubs,key=lambda v:-v[4])[:7])
