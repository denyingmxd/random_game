"""Shore details in WGS84 local metres. Keep the full pier contours in
the source extract and avoid inferring pier decks from all boat terminals.
"""
def build(city,raw):
    def pack(r):
        return [round(y,1) for p in r for y in p]
    area={}
    for i,t,p in raw['areas']:
        if i in (2061726244,2667381958,2578180506,2555504306,2924190526,207505464,207507474,207507480,207507468,2779072056,2779072058,2779072060,2779072062):
            area[i]=[pack(list(r.coords)[:-1])for r in [p.exterior,*p.interiors]]
    city['sightRings']=area
    marina={}
    for i,t,l in raw['ways']:
        if t.get('man_made')=='pier' and 9420<l[0][0]<10050 and -2330<l[0][1]<-1750:
            marina[i]=pack(l)
    print('East Lake marina',len(marina),'traces',len(area),'polygons')
    city['marina']=marina
