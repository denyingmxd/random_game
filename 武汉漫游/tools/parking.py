"""Open-air lots only. Preserve OSM outlines, courtyards and attribution.
The markings and simulated traffic are independent of this data layer.
"""
from extract import g
def build(city,raw):
    def ring(r):
        return [round(v*10) for x,z in list(r.coords)[:-1] for v in (x,z)]
    lots=[]
    extent=g.box(*city['bounds']).buffer(-32)
    for i,t,p in raw['areas']:
        if t.get('amenity')!='parking' or t.get('parking','surface') not in ('surface','street_side'):continue
        if t.get('location','surface') not in ('surface','outdoor','open_air'):continue
        if t.get('layer','0')!='0' or t.get('building','no')!='no' or t.get('level','0')!='0':continue
        if p.area<82 or p.area>92000 or not extent.intersects(p):continue
        for a in g.get_parts(p.intersection(extent).simplify(.24)):
            if a.geom_type!='Polygon' or a.area<82:continue
            rings=[ring(a.exterior)]+[ring(h) for h in a.interiors if g.Polygon(h).area>=1.2]
            if any(len(r)<6 for r in rings):continue
            lots.append([i,rings])
    assert len(lots)>100 and any(n==2557348906 for n,r in lots)
    city['lots']=lots
    print('Open-air parking polygons',len(lots))
