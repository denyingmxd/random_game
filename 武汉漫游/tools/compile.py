"""Build the offline city from the clipped OpenStreetMap data.
Run extract.py first. No network is needed here. Coordinates use a local east/south
metre grid. The two geodata sources are kept in separate layers.
"""
from extract import g,load,folder,math,x0,y0,scaleX,scaleZ
from boreways import bores,aprons
from shapely.geometry import Point,LineString,Polygon,MultiPolygon,box
from shapely.ops import substring
import numpy as np
from math import cos,sin,pi,sqrt,atan2,floor,ceil,hypot
import time, random, sys, zlib, gzip, json, re, collections, pathlib
R=random.Random(5602)
rnd=R.random
pick=R.choice
root=pathlib.Path(__file__).resolve().parents[1]
tic=time.time()
def log(*args):print(round(time.time()-tic,1),*args,flush=True)
def n(t):return (t.get('name:zh-Hans') or t.get('name:zh') or t.get('name') or '').split(';')[0][:28]
def lines(geo):
    if geo.is_empty:return
    if geo.geom_type=='LineString':
        if geo.length>1:yield geo
    elif hasattr(geo,'geoms'):
        for sub in geo.geoms:yield from lines(sub)
def poly(geo):
    if geo.is_empty:return
    if geo.geom_type=='Polygon':
        if geo.area>1:yield geo
    elif hasattr(geo,'geoms'):
        for sub in geo.geoms:yield from poly(sub)
def point(p):return (round(2*p[0]),round(2*p[1]))
def pack(coords,close=False):
    pts=[]
    for c in coords:
        q=point(c)
        if not pts or pts[-1]!=q:pts.append(q)
    if close and len(pts)>1 and pts[0]==pts[-1]:pts.pop()
    return [e for p in pts for e in p]
def loops(p):
    return [a for r in [p.exterior,*p.interiors] if len(a:=pack(r.coords,True))>=6]
def value(t,k,default=0):
    m=re.search(r'\d+(?:\.\d+)?',t.get(k,''))
    return float(m.group()) if m else default
def num(v,a,b):return min(b,max(v,a))
def dist(a,b):return hypot(a[0]-b[0],a[1]-b[1])
bounds=[-11800,-16200,17100,10900]
arena=box(*bounds)
g.prepare(arena)
d=load()
ways={i:(t,LineString(co)) for i,t,co in d['ways'] if len(co)>1}
features=[(i,t,p) for i,t,p in d['areas'] if arena.intersects(p)]
log('Input',len(ways),len(features))
water=[]
for i,t,p in features:
    # The surveyed swimming area is more detailed than the simplified lake.
    if i==2578067000:water.append(p)
    if (t.get('natural')=='water' or t.get('water') in ('river','lake','canal','reservoir','pond') or t.get('waterway')=='riverbank') and p.area>750 and not t.get('tunnel'):
        water.append(p.intersection(arena))
lake=g.set_precision(g.union_all(water),.5).simplify(1.4)
lake=g.union_all([p for p in poly(lake) if p.area>740])
g.prepare(lake)
land=arena.difference(lake)
wat=[loops(a) for a in poly(lake)]
landcut=[]
for x in range(bounds[0],bounds[2],1600):
    for z in range(bounds[1],bounds[3],1600):
        for p in poly(land.intersection(box(x,z,x+1600,z+1600))):
            if p.area>4 and (l:=loops(p)):landcut.append(l)
log("Wet footprint km2",round(lake.area/1e6,2),"rings",len(wat),"land tiles",len(landcut))

# Adjacent one-way carriageways become a single two-way deck. Connect it at
# both ends to all the original approaches. Type, width, deck height, ramp length.
from spans import pairs
roads=[];names=[''];nameids={'':0};wayids=[];rules=[]
def nameid(s):
    if s not in nameids:
        nameids[s]=len(names);names.append(s)
    return nameids[s]
def road(kind,label,width,flags,co,sid=0,rule=0):
    a=pack(co)
    if len(a)>=4:
        roads.append([kind,nameid(label),round(width*10),flags,*a])
        wayids.append(sid)
        rules.append(rule)
lower={795469586,795469587}
ignored=set()
br=[]
strips=[]
for j,(label,i1,i2,typ,width,height,ramp) in enumerate(pairs):
    ignored.update((i1,i2))
    a=ways[i1][1]; b=ways[i2][1]
    if typ=='tianxing':
        a=LineString([*list(ways[1573845462][1].coords)[:-1],*a.coords])
        b=LineString([*b.coords,*list(ways[1573845446][1].coords)[1:]])
        ignored.update((1573845462,1573845446,942963535,942963536))
    if dist(a.coords[0],b.coords[0])>dist(a.coords[0],b.coords[-1]):b=g.reverse(b)
    if a.coords[0][0]>a.coords[-1][0]:a=g.reverse(a);b=g.reverse(b)
    co=[]
    for q in np.linspace(0,1,max(4,round(a.length/11))):
        pa,pb=a.interpolate(q,normalized=True),b.interpolate(q,normalized=True)
        co.append(((pa.x+pb.x)/2,(pa.y+pb.y)/2))
    line=LineString(co).simplify(1.15)
    # Provide space for gradual approach grades when mapped abutments start at water level.
    early,late={1:(209,208),2:(17,17),5:(30,32),6:(254,286),7:(80,110),10:(112,65)}.get(j,(0,0))
    co=list(line.coords)
    def grow(p,q,l):
        v=dist(p,q)
        return (p[0]+(p[0]-q[0])*l/v,p[1]+(p[1]-q[1])*l/v)
    if early:co.insert(0,grow(co[0],co[1],early))
    if late:co.append(grow(co[-1],co[-2],late))
    line=LineString(co)
    sect=line.intersection(lake)
    s=[line.project(Point(q)) for ii in lines(sect)for q in [ii.coords[0],ii.coords[-1]]]
    low=min(s);high=max(s)
    # One profile for traffic, walking, the models and the flight clearance.
    br.append(dict(name=label,type=typ,w=width,h=height,r=ramp,path=pack(co),a=round(low),b=round(high)))
    log(j,label,round(line.length),round(low),round(high),[round(v) for v in line.interpolate((low+high)/2).coords[0]])
    for k in [0,-1]:
        for src in [a,b]:
            # Connect to the original node, even for an extended ramp.
            road(1,label,10,8,[co[k],src.coords[k]])
    road(0,label,width-5,16+(j<<6),co,0,2 if typ=='tianxing' else 0)
    if typ=='tianxing':
        # A loop reaches the original northbound abutment, not our new ramp tip.
        road(1,label,10,8,[co[0],ways[i1][1].coords[0]],0,2)
    strips.append(line.buffer(width/2+6))
major=g.union_all(strips)
g.prepare(major)

kinds={key:i for i,row in enumerate([
 'trunk motorway','primary','secondary','tertiary primary_link trunk_link motorway_link secondary_link',
 'residential unclassified living_street tertiary_link busway','service track','pedestrian','footway path steps cycleway bridleway']) for key in row.split()}
tubes=set(bores)
viaducts={188662010,455183539}
# Street references for otherwise unnamed connectors, flagged as inferred.
links={41383345:'武珞路辅路',231810577:'武珞路辅路',231810576:'武珞路辅路',455186835:'武珞路辅路',
       410106214:'大东门立交匝道',231521443:'大东门立交匝道'}
restricted={'private','no','permit','customers','agricultural','forestry','delivery','emergency'}
def access(t):
    common=t.get('access')
    motor=t.get('motorcar',t.get('motor_vehicle',t.get('vehicle',common)))
    foot=t.get('foot',common)
    barrier=t.get('barrier')
    carstop=(motor in restricted or t.get('highway')=='busway'
       or barrier in ('bollard','block','cycle_barrier','bus_trap','jersey_barrier','stile','fence','wall')
       or barrier in ('gate','lift_gate','swing_gate') and motor not in ('yes','permissive','public'))
    footstop=(foot in restricted or t.get('highway') in ('motorway','motorway_link')
              or barrier in ('fence','wall') and foot!='yes')
    return int(carstop)+2*int(footstop)
stops=[[ *point(co),access(t)] for i,t,co in d['points'] if t.get('barrier') and access(t) and arena.contains(Point(co))]
routed_bus={v for rel,t,m in d['relations'] if t.get('route')=='bus' for k,v,role in m if k=='w'}
def bus_only(t):
    return t.get('highway')=='busway' or t.get('bus') in ('designated','yes') and access(t)&1
def highway(i,t):
    h=t.get('highway')
    k=kinds.get(h,-1)
    if k==-1 and not h and t.get('railway') in ('rail','light_rail','tram') and t.get('service') not in ('yard','siding'):return 8
    if k==-1 or i in ignored or t.get('area')=='yes':return -1
    if bus_only(t) and k<6:return 4
    if t.get('access') in ('private','no') and k>=5:return -1
    if t.get('tunnel') not in (None,'no') and i not in tubes and t.get('tunnel')!='building_passage':
        # Short urban underpasses often span only the footprint of a
        # railway or building. Preserve their graph, using the street datum.
        l=ways[i][1]
        if k>4 or t.get('tunnel') not in ('yes','building_passage') or l.length>180 or lake.intersects(l):return -1
    if i not in routed_bus and t.get('service') in ('parking_aisle','drive-through') and not n(t):return -1
    if t.get('motor_vehicle')=='no' and k<6 and i not in routed_bus:return 6
    return k
def size(k,t):
    divided=t.get('oneway') in ('yes','1','-1','true')
    w=[20,17,13,10,7,5,8,3,3.6][k]
    if divided and k<=4:w=[10.8,10.5,8.5,6.7,5.2][k]
    if 'lanes' in t and k<6:
        ln=num(value(t,'lanes'),1,6)
        w=num(ln*3.26+1,5.2 if divided else 7,24)
    if k==3 and t.get('highway','').endswith('_link'):w=6.1
    if k==6 and '江汉路' in n(t):w=14
    if k==7 and t.get('highway')=='cycleway':w=3.7
    return w
allpaths=[];counts=collections.Counter()
for i,(t,l) in ways.items():
    k=highway(i,t)
    if k<0 or not arena.intersects(l) or l.length<1:continue
    w=size(k,t)
    if t.get('tunnel')=='building_passage' and k>=6:w=round(num(value(t,'width',2.65),1.2,5),1)
    if i in tubes:
        w=round(1.0+3.23*num(value(t,'lanes'),1,4),1) if t.get('lanes') else bores[i][2]
        if i in (105570461,105570466,243164211,243164213):w=10.7
        if i in (104683955,104683970,172889387,172889405):w=5.8
    flags=int(t.get('oneway') in ('yes','1','-1','true') and k<6)
    if t.get('bridge') not in (None,'no') and lake.intersects(l):flags|=2
    if t.get('highway','').endswith('_link'):flags|=4
    if i in lower:w=10.4;flags|=3
    if i in (458113392,458113409):flags|=2
    if k>=6 and major.intersects(l):
        # Omit duplicate footways or rail tracks following our custom decks.
        if l.intersection(major).length>max(60,l.length*.46) and lake.intersects(l):continue
    if t.get('oneway')=='-1':l=g.reverse(l)
    if not arena.contains(l):l=l.intersection(arena)
    for g0 in lines(l):
        if k==7 and g0.length<1.2:continue
        if k==8 and t.get('tunnel'):continue
        if k>=6 and g0.length>40 and g0.intersection(lake).length>40:flags|=2
        rule=access(t)
        if i in tubes:rule|=6
        elif t.get('tunnel') in ('yes','building_passage'):rule|=4096
        if t.get('tunnel')=='building_passage':rule|=16384
        if bus_only(t) or i in routed_bus and t.get('motor_vehicle')=='no':rule|=2049
        if i in lower:rule|=8194
        if i in routed_bus and t.get('service') in ('parking_aisle','drive-through'):rule|=257
        if i in viaducts:rule|=10
        if k in (6,7) and t.get('bridge') not in (None,'no') and not flags&2:rule|=16
        if t.get('highway')=='steps':rule|=32
        if t.get('highway') in ('motorway','motorway_link'):rule|=64
        if i in links and not n(t):rule|=128
        if t.get('access')=='destination' or t.get('service')=='driveway':rule|=256
        if t.get('bridge') not in (None,'no') and k<6:rule|=512
        label=(n(t) or links.get(i,'')) if k!=8 else ''
        if i in bores:label=bores[i][0]+('匝道' if flags&4 else '')
        label=label.translate(str.maketrans('漢鐵團橋龍陽','汉铁团桥龙阳'))
        if i in aprons:
            f=aprons[i]
            d0,d1=(0,f) if f>0 else (g0.length+f,g0.length)
            outer=substring(g0,d1,g0.length) if f>0 else substring(g0,0,d0)
            g0=substring(g0,d0,d1)
            allpaths.append((k,n(t) or label,w,flags,outer,i,rule&~4))
            for q in outer.coords:counts[point(q)]+=1
        allpaths.append((k,label,w,flags,g0,i,rule))
        if k<8:
            for q in g0.coords:counts[point(q)]+=1
keep={q for q,v in counts.items() if v>=2}|{(x,z) for x,z,mask in stops}
turns=[]
for ri,t,members in d['relations']:
    if t.get('type')!='restriction' or 'motorcar' in t.get('except',''):continue
    srcs=[i for k,i,role in members if k=='w' and role=='from' and i in ways]
    dsts=[i for k,i,role in members if k=='w' and role=='to' and i in ways]
    for k,via,role in members:
        if k!='n' or role!='via':continue
        for src in srcs:
            ids=d['waynodes'].get(src,[])
            if via not in ids:continue
            q=point(ways[src][1].coords[ids.index(via)])
            if q not in keep:continue
            for dst in dsts:turns.append([*q,src,dst,t.get('restriction')])
log('restrictions',len(turns),'gates',len(stops))
paths=[];widths=[];lanegraph=[]
for k,label,width,flags,l,sid,rule in allpaths:
    coords=list(l.coords)
    joints=([0]+[i for i,q in enumerate(coords) if 0<i<len(coords)-1 and point(q) in keep]+[len(coords)-1]) if k<8 else [0,len(coords)-1]
    co=coords[:1]
    for i,j in zip(joints,joints[1:]):
        if j==i+1:co.append(coords[j])
        else:co.extend(list(LineString(coords[i:j+1]).simplify(.33 if k<5 else .54).coords)[1:])
    if len(co)<2:continue
    road(k,label,width,flags,co,sid,rule)
    p=LineString(co);paths.append(p);widths.append(width*.5+(2.1 if k<5 else 1))
    if 1<=k<=6 and not flags&6 and p.length>30:lanegraph.append((k,label,width,co))
log('roads',len(roads),'vertices',sum(len(r)//2-2 for r in roads),'names',len(names))

# Paved areas, park vegetation, recreation grounds and urban blocks.
green=[];fields=[];lawns=[];hard=[];zone=[]
for i,t,p in features:
    if p.area<120 or t.get('building') or t.get('building:part'):continue
    l=t.get('leisure');u=t.get('landuse');a=t.get('natural')
    kind=0
    if l in ('park','garden','nature_reserve','dog_park','golf_course') or u in ('recreation_ground','village_green','cemetery'):kind=1
    elif u in ('grass','meadow','orchard','allotments','flowerbed','farmland') or a in ('grassland','scrub','heath','wetland','beach','sand'):kind=2
    elif u=='forest' or a=='wood':kind=3
    elif l in ('pitch','stadium','track','sports_centre','playground'):kind=4
    elif u in ('railway','industrial','construction','quarry','depot','landfill') or t.get('amenity')=='parking':kind=5
    elif t.get('highway') in ('pedestrian','living_street','footway') or t.get('place')=='square':kind=6
    elif u in ('residential','commercial','retail') or t.get('amenity') in ('university','school','college','hospital'):kind=7
    if not kind:continue
    if kind in [1,2,3,4] and p.area>400:green.append(p)
    if kind in [4,5,6]:hard.append(p)
    if kind==7:zone.append(p)
    if kind<=4 or kind==6:
        pp=p.intersection(arena).simplify(1.6)
        if lake.intersects(pp):pp=pp.difference(lake)
        for shape in poly(pp):
            if shape.area>200 and (ll:=loops(shape)):lawns.append([kind,ll])
            if kind==4 and t.get('sport') in ('soccer','football','basketball','tennis','running') and 200<shape.area<27500:
                fields.append([t['sport'],pack(shape.minimum_rotated_rectangle.exterior.coords,True)])
log('places',len(lawns),len(fields))

# Preserve corridors around the sites rebuilt from individual meshes.
# A label, centre, half-width, half-depth, angle in the ground plane.
sites=[
 ('黄鹤楼',657,316,81,49,.35),('白云阁',943,360,30,30,.23),('龟山电视塔',-1431,-889,65,60,0),
 ('江汉关',194,-3170,23.3,20,.425),('汉口水塔',-507,-3497,13,13,.63),
 ('晴川阁',-970,-960,39,41,.22),('禹稷行宫',-981,-1038,32,37,.18),
 ('鹦鹉洲',-2020,1430,40,40,0),('汉秀剧场',5039,-462,61,63,0),
 ('武汉绿地中心',2629,-3969,65,61,0),('武汉长江中心',2769,-4186,53,53,0),
 ('武汉中心',-4829,-5171,50,48,-.37),('民生银行大厦',-2133,-5183,52,29,1.22),
 ('琴台大剧院',-3462,-1486,117,72,.17),('琴台音乐厅',-3179,-1439,69,59,.13),
 ('琴台美术馆',-3980,-1537,116,57,.12),('黄鹤楼广场',568,286,59,28,.35),
 ('归元禅寺',-3482,248,83,83,.23),('古德寺',1146,-7890,48,48,.27),
 ('汉口火车站',-3919,-7926,275,172,-.32),('武昌火车站',2138,2106,105,167,-.14),
 ('武汉火车站',12367,-6610,188,305,.22),('湖北省博物馆',6711,-1541,120,117,.08),
 ('老图书馆',6540,828,58,40,-.19),('樱园宿舍',6557,894,122,23,-.21),
 ('武汉大学图书馆',6473,1372,71,64,-.19),('武大新牌坊',6016,1586,17,19,.88),('武大老牌坊',5223,2133,8,5,.91),
 ('首义广场',956,1153,60,125,.06),('洪山体育馆',3731,174,66,56,0),
 ('航运中心',-33,-2744,58,52,.44),('武汉天地',1299,-6737,47,46,.37),
 ('红楼',1044,585,47,25,.081),('龙王阁',-406,-2198,19,19,.41),('汇丰银行',395,-3725,31,32,.51),
 ('楚天台',11580,-386,34,34,0),('光谷广场',9893,4624,38,38,0),('琴台',-3024,-828,48,45,-.1),
 ('屈原纪念馆',7456,-2418,25,30,.25),('晴川假日酒店',-952,-1087,35,61,.15),('武汉关近岸',271,-3133,35,52,.44),
 ('胜像宝塔',602,291,9,9,0),('起义门',1146,2430,32,17,.11)
]
def rect(x,z,ux,uz,a,b):
    u,v=ux*a,uz*a; p,q=-uz*b,ux*b
    return Polygon([(x-u-p,z-v-q),(x+u-p,z+v-q),(x+u+p,z+v+q),(x-u+p,z-v+q)])
siteshapes=[rect(x,z,cos(theta),sin(theta),a,b) for _,x,z,a,b,theta in sites]
site=g.union_all(siteshapes)
g.prepare(site)
def historic(x,z):
    # Along the trading port the blocks are aligned with Yanjiang Avenue.
    dx=x-180; dz=z+3190
    d=dx*.87+dz*.49
    return (-1450<d<170 and -2540<dx*-.49+dz*.87<1010) or (-110<x<1400 and -1420<z<125) or (-3070<x<-1460 and -550<z<560)
def inCampus(x,z):return 5680<x<7410 and 200<z<2140
def cluster(x,z):
    return max((1-((x-u)**2+(z-v)**2)/r**2 for u,v,r in [(2850,-4050,1160),(-4890,-5150,1190),(4730,-230,945),(-2200,-4970,1580),(1460,-6790,760),(1030,-4630,720),(3820,1830,880),(7220,3760,1030),(2260,1920,630)]),default=0)
def sizeType(t,p,x,z,added=False,block=0):
    area=p.area
    kind=t.get('building','')
    levels=value(t,'building:levels')
    ht=value(t,'height')
    # Some records give a podium height next to the storey count of an
    # entire mixed-use development. Do not use that height for the whole tower.
    if (ht<=0 or ht<levels*2.05) and 0<levels<120:ht=levels*3.35+1.5
    old=historic(x,z)
    cnt=cluster(x,z)
    office=kind in ('commercial','office','retail','hotel','bank','department_store') or t.get('shop') or t.get('amenity')=='bank' or re.search('中心|大厦|银行|酒店|写字楼|广场|大楼|商场|公馆',n(t))
    typ=0
    if kind in ('roof','shed','canopy','garage','garages','greenhouse','hut','carport','kiosk','farm_auxiliary'):
        ht=num(ht or 4.1,2,7);typ=6
    elif t.get('amenity') in ('place_of_worship',) or kind in ('temple','shrine','pagoda','church') or re.search('禅寺|大雄宝殿|鼓楼|堂$|楼阁|宫殿|庙$',n(t)):
        ht=ht or pick([7.5,10,12,15]);typ=7
    elif kind in ('factory','industrial','warehouse','hangar','depot','train_station') or area>8400:
        ht=ht or pick([10,13,16,18]);typ=5 if not office else 3
    elif area<100:
        ht=ht or (4+3*rnd());typ=4 if old else 6
    elif inCampus(x,z) or t.get('amenity') in ('university','school','hospital') or kind in ('university','school','hospital'):
        ht=ht or pick([11,14,18,22,25]);typ=2 if inCampus(x,z) else 0
    elif old and not (office or ht>38 or area>1900):
        typ=pick([4,4,4,2,2,0])
        ht=ht or pick([7.4,10.8,13,14.5,17.8,21.1])
    elif office or cnt>0 and area>400 and rnd()<.38+cnt*.28:
        typ=pick([3,3,3,8,8,1])
        ht=ht or (pick([18,29,55,78,90,119])+max(0,cnt)*pick([30,45,105]) if area>420 else pick([12,18,35,44]))
    elif area>600 and (ht>=39 or added and block>30 or rnd()<.39):
        typ=pick([1,1,1,0,8])
        ht=ht or block or pick([44,58,65,75,93,97,101])
    else:
        ht=ht or block or pick([8,12,15,18,21,21,25,32,38,50])
        typ=pick([0,0,0,2,1]) if ht<35 else pick([0,1,1,1,3])
    if ht>110 and typ in (0,2,4,6):typ=1
    if p.area>22400 and not levels and not t.get('height'):ht=min(ht,26)
    if n(t)=='武汉天地壹方购物中心':ht=41
    return round(num(ht,2.8,340)*10),typ
buildings=[];houses=[];metadata=[];blockids=[]
def put(p,ht,typ,art):
    co=pack(p.exterior.coords,True)
    if len(co)<6:return False
    buildings.append([ht,typ+(16 if art else 0),*co])
    houses.append(p)
    return True
for i,t,p in features:
    k=t.get('building')
    if not k or k in ('no','construction','ruins','bridge','underground','bunker') or p.area<24:continue
    if p.area>81000 or t.get('layer','').startswith('-'):continue
    x,z=p.centroid.x,p.centroid.y
    if not (bounds[0]<x<bounds[2] and bounds[1]<z<bounds[3]):continue
    if site.intersects(p) and (site.contains(p.centroid) or site.intersection(p).area>.14*p.area):continue
    if major.intersects(p) and p.distance(major)<.01 and major.intersection(p).area>p.area*.25:continue
    if lake.contains(p.centroid):continue
    footprint=p.simplify(.83)
    if not footprint.is_valid or footprint.geom_type!='Polygon': continue
    ht,typ=sizeType(t,footprint,x,z)
    height,lv=value(t,'height'),value(t,'building:levels')
    orig=32 if height and height>=2.05*lv else 64 if lv else 0
    if not orig:
        # Deterministic fallback only for footprints without either a mapped
        # height, usable floor count, or (applied later) matched CBMF height.
        ht=[178,312,142,253,112,125,47,96,281][typ]
        if p.area<100:ht=min(ht,62)
        elif p.area<200:ht=min(ht,115)
        elif p.area<320 and k not in ('apartments','residential','commercial','office'):ht=min(ht,155)
        if t.get('amenity') in ('shelter','toilets','public_bookcase','recycling','bicycle_parking') or k in ('toilets','service','kiosk','gatehouse','guardhouse','pavilion','garages','greenhouse','carport','hut','cabin'):
            ht=min(ht,50)
            typ=6
        if k in ('church','temple','monastery','mosque','shrine') or n(t).endswith(('殿','道观','禅寺','庵','庙','山门','亭','阁','祠')):
            ht=min(ht,115)
            typ=7
    if put(footprint,ht,typ|orig,False):blockids.append(i)
    if n(t) and ht>=1500 and n(t) not in ['住宅楼','公寓','宿舍']:metadata.append((n(t),round(x),round(z),ht))
native=len(buildings)
log('real footprints',native)


# Mapped buildings, road graph and place catalogue can be exported separately.
city=dict(schema=3,credit="© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright",stamp=d['stamp'],
 bounds=bounds,projection=[x0,y0,scaleX,scaleZ],land=landcut,water=wat,green=lawns,sports=fields,roads=roads,names=names,
 bridges=br,blocks=buildings,blockids=blockids,native=native,wayids=wayids,rules=rules,turns=turns,gates=stops)
raw=json.dumps(city,ensure_ascii=False,separators=(',',':')).encode()
(folder/'osm-core.json.gz').write_bytes(gzip.compress(raw,compresslevel=3,mtime=0))
import pickle
with open(folder/'exclusion.dat','wb') as f:pickle.dump((lake,site,major),f,protocol=5)
log('OSM bytes',len(raw),'polyverts',sum(len(p)//2-1 for p in buildings))

