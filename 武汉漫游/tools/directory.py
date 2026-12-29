"""Named public destinations, rail geometry and an offline search dictionary.
Run after compile.py and before enrich.py to assemble the OSM search index.
"""
import re,math,pathlib,json,gzip,collections
from extract import load,folder,g
from pypinyin import lazy_pinyin
import numpy as np
src=load()
city=json.loads(gzip.decompress((folder/'osm-core.json.gz').read_bytes()))
x0,z0,x1,z1=city['bounds']
arena=g.box(x0,z0,x1,z1)
def inside(x,z):return x0+23<x<x1-23 and z0+23<z<z1-23
def norm(s):return ' '.join(s.split()).replace('鋪','铺').replace('濟','济').replace('臺','台').replace('灣','湾').replace('龍','龙').replace('陽','阳').replace('雲','云').replace('飛','飞').replace('羅','罗').replace('莊','庄').replace('廟','庙').replace('橋','桥')[:60]
def name(t):return norm((t.get('name:zh-Hans') or t.get('name:zh') or t.get('name') or '').split(';')[0])
def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
points={i:(t,x,z) for i,t,(x,z) in src['points'] if inside(x,z)}
ways={i:(t,l) for i,t,l in src['ways']}
from profiles import make_profiles
make_profiles(city,ways)
from topography import relief
from lakes import shores
relief(city,folder)
shores(city,src,name,arena)
city['canopies']=[i for i,t,p in src['areas'] if t.get('building') in ('roof','canopy') and i in city['blockids']]
city['canopies']=sorted(set(city['canopies']))
def nodeid(i):return 'n'+str(i)
def areaid(i):return ('r' if i%2 else 'w')+str(i//2)
def shape(s):
    if s.is_empty:return []
    if s.geom_type=='LineString':
        xy=[[round(x),round(z)] for x,z in s.simplify(1.5).coords]
        return [[v for p in xy for v in p]] if len(xy)>1 else []
    if hasattr(s,'geoms'):return [part for c in s.geoms for part in shape(c)]
    return []
def station(n):return n if n.endswith(('火车站','东站','西站','北站','南站','客运站')) and n not in ['王家墩东站'] else re.sub('(?:地铁)?站$','',n)
# Match station nodes to directional stops and physical entrances through
# public_transport relations. Keep only one of the two track directions.
line_names={};metro=collections.defaultdict(list);encoded={}
stopinfo=collections.defaultdict(dict)
entrances={}
for ri,t,m in src['relations']:
    base=station(name(t))
    if t.get('public_transport')=='stop_area':
        for kind,i,role in m:
            if kind=='n' and i in points and points[i][0].get('railway')=='subway_entrance':entrances[i]=base
    ref=t.get('ref','')
    if t.get('route')!='subway' or not ref.isdigit():continue
    num=int(ref)
    line_names[num]='阳逻线' if num==21 else ref+'号线'
    seg=[];ns=[]
    for kind,i,role in m:
        if kind=='n' and i in points:
            a,x,z=points[i]
            n=station(name(a))
            if not n:continue
            ns.append(n)
            stopinfo[n][num]=(x,z,nodeid(i))
        if kind=='w' and i in ways:
            path=g.LineString(ways[i][1])
            if g.intersects(arena,path):seg+=shape(path.intersection(arena))
    if sum(map(len,seg))>sum(map(len,encoded.get(num,[0,0,0,[]])[3])):
        encoded[num]=[num,t.get('colour','#478ea4'),ns,seg]
city['subway']=[encoded[j] for j in sorted(encoded)]
# Retain the original graph of the sidewalks on custom-built bridges.
# Do not render a second deck or a road on the water.
city['walkways']=[]
for deck,ids in [(0,[1568044478,1568044479]),(1,[1568044494,1568044495]),(2,[1568044508,1568044510]),(4,[455183571,614163234]),(5,[1014173154,1014173157]),(6,[1060275320,1060275321]),(9,[1060283348,1060283350]),(10,[1009866681,1009866682])]:
    for i in ids:
        if i not in ways or i in city['wayids']:continue
        city['walkways'].append([deck,i,[round(u*2) for pair in ways[i][1] for u in pair]])
stations={}
for i,(t,x,z) in points.items():
    if t.get('railway')!='station' or not (t.get('station')=='subway' or t.get('subway')=='yes'):continue
    n=station(name(t))
    if not n:continue
    d0=min((dist([x,z],p) for p in stopinfo[n].values()),default=0)
    if n not in stations or d0<stations[n][-1]:stations[n]=(round(x),round(z),nodeid(i),d0)
for nm,refs in list(stopinfo.items()):
    # An OSM station sometimes lacks a terminal 站 where its directional
    # platform name includes it.
    if nm not in stations and refs:
        same=next((n for n,(x,z,*_) in stations.items() if n.rstrip('站')==nm.rstrip('站') and min(dist([x,z],p) for p in refs.values())<300),None)
        if same:stopinfo[same].update(refs);continue
        x,z,uid=next(iter(refs.values()))
        stations[nm]=(round(x),round(z),uid,0)
def lineinfo(n):return ' / '.join(line_names[r] for r in sorted(stopinfo[n]))
rows=[];near=collections.defaultdict(list)
def add(n,x,z,cat,kind,rank,uid='',aka='',note='',address=''):
    n=norm(n)
    if not n or not inside(x,z):return
    n=n.replace('（','(').replace('）',')')
    if len(n)>44 or not re.search(r'[a-zA-Z\u4e00-\u9fff]',n):return
    if n.startswith('武汉大学') and '牌楼' in n:aka+=' 武大牌坊 武大新牌坊 珞珈门'
    if n=='武汉大学老牌坊':aka+=' 武大老牌坊 街道口牌坊'
    if n in ('珞珈门','珞南门','文理学部南门','珞瑜门','珞珈山门'):aka+=' 武大'+n+' 武汉大学'+n
    if n=='宝通禅寺':aka+=' 宝通寺'
    if n=='武商梦时代':aka+=' 梦时代广场 武商梦时代广场 Wushang Dream Plaza'
    if cat not in ['地铁','道路'] and (len(n)<2 or re.fullmatch(r'[A-Za-z]?\d+[A-Za-z]?号?(楼|栋|门|幢|单元|館|馆|舍|层|楼座|站台|楼栋)?',n)):return
    key=(cat,n)
    if any(dist(p,[x,z])<(13 if cat=='公交' else 7 if kind=='地铁口' else 19 if kind=='出入口' else 65) for p in near[key]):return
    near[key].append((x,z))
    rows.append([n,round(x),round(z),cat,kind,rank,uid,aka,note,address])
for nm,(x,z,uid,_) in stations.items():
    add(nm+'地铁站',x,z,'地铁','地铁站',87 if len(stopinfo[nm])>1 else 78,uid,nm+'站',lineinfo(nm))
for i,(t,x,z) in points.items():
    if t.get('railway')!='subway_entrance':continue
    raw=name(t)
    match=re.search(r'[A-Z]\d?(?:[a-z])?',raw)
    code=t.get('ref') or t.get('local_ref') or (match.group() if match else '')
    nearby=min(stations,key=lambda k:dist([x,z],stations[k]))
    nm=entrances.get(i) or next((a for a in sorted(stations,key=len,reverse=True) if raw.startswith(a)),None)
    guess=not nm
    if nm not in stations:nm=nearby
    if dist([x,z],stations[nm])>530:continue
    add(nm+'站'+(code+'口' if code else '出入口'),x,z,'地铁','地铁口',48,nodeid(i),raw,' · '.join(s for s in [lineinfo(nm),'邻近站点推定' if guess else ''] if s))
# Tags are primary. Name rules are only fallbacks for unnamed classifications.
def group(t,n,area):
    a=t.get('amenity','');l=t.get('leisure','');b=t.get('building','')
    u=t.get('landuse','');h=t.get('highway','');s=t.get('shop','');w=t.get('railway','')
    if w in ('subway_entrance','stop','station') and (w!='station' or t.get('station')=='subway' or t.get('subway')=='yes'):return
    if t.get('man_made')=='bridge':return '出行','桥梁',69
    if t.get('natural')=='peak':return '公园','山峰',63
    if h=='bus_stop' or t.get('public_transport') in ('platform','stop_position') and not w:return '公交','公交站',36
    if w=='tram_stop':return '公交','有轨电车站',45
    if a=='bus_station':return '公交','公交场站',63
    if n.endswith('地铁站') or (w=='station' or b=='train_station') and station(n) in stations and n not in ('汉口火车站','武汉火车站','武昌站','汉口站','武汉站'):return
    if b=='train_station' or w=='station':return '出行','火车站',82
    if a=='ferry_terminal' or '码头' in n:return '出行','码头',71
    if a in ('parking','parking_entrance','charging_station','taxi','fuel','bicycle_rental','car_rental'):return '出行',{'fuel':'加油站','taxi':'出租车点','bicycle_rental':'单车点','charging_station':'充电站','car_rental':'租车点'}.get(a,'停车场'),33
    if t.get('barrier') in ('gate','lift_gate') or t.get('entrance') or n.endswith(('校门','东门','南门','西门','北门','入口','出口','珞珈门','珞南门')):return '出行','出入口',59
    if a in ('school','college','university','kindergarten','music_school','language_school') or b in ('university','school','college') or re.search('大学$|小学$|初中$|中学$|高中$|学院$|幼儿园$|实验学校$',n):
        k={'university':'大学','college':'院校','kindergarten':'幼儿园'}.get(a,'学校')
        return '教育',k,86 if k=='大学' or area>150000 else 61 if k!='幼儿园' else 40
    if a in ('hospital','pharmacy','doctors','dentist','clinic','veterinary') or b=='hospital' or t.get('healthcare') or n.endswith(('医院','卫生服务中心','门诊部')):
        return '医疗','医院' if a=='hospital' or n.endswith('医院') else '药房' if a=='pharmacy' else '诊所',77 if a=='hospital' or n.endswith('医院') else 34
    if a in ('cafe','restaurant','fast_food','food_court','bar','tea_house','ice_cream','pub','biergarten') or s in ('bakery','pastry','coffee','tea','beverages','confectionery'):
        return '餐饮',{'cafe':'咖啡馆','bar':'酒吧','fast_food':'快餐','pub':'酒馆','food_court':'美食广场','ice_cream':'冰淇淋'}.get(a,'餐饮'),38
    if t.get('tourism') in ('hotel','hostel','apartment','motel','guest_house') or b=='hotel' or n.endswith(('酒店','宾馆','青旅','旅馆')):return '住宿','酒店',49
    if s in ('mall','department_store') or re.search('购物中心|商业广场|商城$|商场$|群光广场|银泰创意城|武商亚贸|万达广场|商业街|百货$',n):return '商业','商场',81
    if a=='marketplace' or s:return '商业',{'supermarket':'超市','convenience':'便利店','marketplace':'市场'}.get(s or a,'商店'),48 if s=='supermarket' else 32
    if a in ('cinema','library','theatre','arts_centre','place_of_worship','community_centre') or t.get('tourism') in ('museum','gallery','attraction','viewpoint','artwork','zoo','theme_park','aquarium') or t.get('historic') or b in ('temple','pagoda','church') or re.search('牌[楼坊]$|纪念馆$|美术馆$|博物馆$|图书馆$|剧场$|禅寺$|宝塔$|剧院$',n):
        return '人文',{'library':'图书馆','theatre':'剧院','cinema':'影院','place_of_worship':'宗教建筑'}.get(a,'文博景点'),82 if area>3000 or a=='theatre' or t.get('tourism') in ('museum','attraction') else 55
    if l in ('park','garden','nature_reserve','playground','water_park','stadium','sports_centre','pitch','swimming_pool','track') or t.get('natural') in ('peak','water','wood','beach') or t.get('place')=='square' or n.endswith(('公园','江滩','体育馆')):
        return '公园','运动场馆' if l in ('stadium','pitch','track','sports_centre','swimming_pool') else '湖泊' if t.get('natural')=='water' else '公园绿地',75 if area>20000 or l=='stadium' else 50
    if u=='residential' or t.get('place') in ('neighbourhood','suburb','quarter','village','hamlet','locality') or b in ('apartments','residential','dormitory') or re.search('小区$|社区$|花园$|宿舍$|公寓$|家园$|新村$|村$|里$|住宅区$|居民区$',n):return '社区','住宅区' if area else '街区',53 if area>15000 else 39
    if a or t.get('office') or s:return '服务',{'bank':'银行','post_office':'邮局','police':'公安','fire_station':'消防','toilets':'公共卫生间','townhall':'政务服务'}.get(a,'公共服务' if a else '办公'),41
    if t.get('natural') or t.get('place') in ('city','county','district','state') or t.get('barrier'):return
    if b or u or t.get('man_made') or len(n)>3 and not w and not h:return '建筑','建筑' if b else '地点',61 if area>3000 or '大厦' in n else 34
skip={'综合楼','办公楼','篮球场','游泳馆','运动场','教学楼','综合教学楼','公共厕所','公共卫生间','厕所','充电站','地下停车场','停车场','停车位','停车场入口','入口','出口','正门','东门','西门','南门','北门','大门','校门','地铁站','公交站','加油站','食堂','操场','体育馆','网球场','门诊楼','图书馆','实验楼','宿舍楼','酒店','住宅楼','入口处','停车楼','门卫室','宿舍','居民楼','小区','住宅','配电房','自行车停车场','餐厅','快递柜','教学区','服务中心','菜市场'}
def candidate(uid,t,x,z,area=0):
    nm=name(t)
    if uid=='w98965693': nm='南湖幸福湾'
    if uid=='n1214506605':nm='南湖街道（南湖花园片区）'
    if uid=='w98842742':nm='华中农业大学博物馆'
    if uid=='w98842746':nm='华中农业大学图书馆'
    if nm=='南湖' and t.get('railway')=='station':nm='南湖站'
    if nm=='南湖东' and t.get('railway')=='station':nm='南湖东站'
    if not nm or nm in skip or re.match(r'^(第?[一二三四五六七八九十\d]+[号栋幢座层]|[A-Z]\d+)[栋楼座幢单元]*$',nm):return
    if t.get('access')=='private' and (t.get('building') in ('detached','house','residential') or t.get('office')):return
    data=group(t,nm,area)
    if not data:return
    cat,kind,rank=data
    aliases=[]
    for tag in ('short_name:zh','short_name','alt_name:zh','alt_name','old_name','brand','name:en'):
        for a in t.get(tag,'').split(';'):
            if a and a!=nm and len(a)<56 and a not in aliases:aliases.append(norm(a))
    addr=norm(t.get('addr:full') or (t.get('addr:street','')+t.get('addr:housenumber','') if t.get('addr:street') else ''))
    note=''
    if kind=='出入口' and set(t.get(k) for k in ('motor_vehicle','access','vehicle'))&{'private','permit','no'}:note='通行受限'
    add(nm,x,z,cat,kind,rank,uid,' '.join(aliases)[:140],note,addr)
for i,t,p in sorted(src['areas'],key=lambda a:-a[2].area):
    if not name(t):continue
    x,z=p.centroid.coords[0]
    if inside(x,z):candidate(areaid(i),t,x,z,p.area)
for i,(t,x,z) in points.items():candidate(nodeid(i),t,x,z)
from grounds import build as join_grounds
join_grounds(city,src,points,rows,add,inside,name,areaid)
# Real name of each street, plus one representative public point on it.
street=collections.defaultdict(list)
for a,uid,rule in zip(city['roads'],city['wayids'],city['rules']):
    typ,ni,w,flags=a[:4]
    if typ>7 or not ni or flags&24 or rule&128 or rule&3==3:continue
    line=g.LineString(np.array(a[4:]).reshape(-1,2)*.5)
    street[ni].append((line.length,uid,line,typ,rule))
for ni,parts in street.items():
    nm=city['names'][ni]
    parts.sort(key=lambda a:(not a[4]&5,a[0]),reverse=True)
    length,uid,line,k,rule=parts[0]
    if length<5:continue
    x,z=line.interpolate(.5,normalized=True).coords[0]
    add(nm,x,z,'道路','道路' if k<=5 else '步道',40 if k<4 else 29,'w'+str(uid),'','路段中点')
# Street intersections share a real node. Avoid grade-separated overlaps.
junction=collections.defaultdict(dict)
for a,way,rule in zip(city['roads'],city['wayids'],city['rules']):
    kind,idx,_,flags=a[:4]
    if kind not in (0,1,2,3,4,6) or not idx or flags&24 or rule&13:continue
    road=city['names'][idx]
    if kind==6:
        road=re.sub('(?<=[路街道])步行街$','',road)
    if not re.search(r'街|路|大道|巷|道$',road) or len(road)>13 or re.search(r'立交|高架|匝道|隧道|大桥|过街',road):continue
    for x,z in zip(a[4::2],a[5::2]):junction[x,z][road]=kind
doubles=collections.defaultdict(list)
for (x,z),names in junction.items():
    if len(names)<2:continue
    x*=.5;z*=.5
    ordered=sorted(names,key=lambda k:(names[k],k))
    for i,l in enumerate(ordered[:-1]):
        for r in ordered[i+1:]:
            if l in r or r in l or names[l]>3:continue
            key=tuple(sorted([l,r]))
            if any(dist(p,[x,z])<92 for p in doubles[key]):continue
            doubles[key].append((x,z))
            add(l+' × '+r,x,z,'道路','路口',28,'x'+str(int(x*2))+':'+str(int(z*2))+':'+str(i),l+r+'口 '+r+l+'口 '+l+'与'+r+'交叉口 '+r+'与'+l+'交叉口','道路交会处')
rows.sort(key=lambda r:-r[5])
city['poi']=rows
chars=set(''.join(row[0]+row[7] for row in rows)+''.join(city['names']))
city['py']={c:lazy_pinyin(c)[0] for c in sorted(chars) if '\u4e00'<=c<='\u9fff'}
city['py'].update({'长':'chang','重':'chong','行':'hang','乐':'le','珞':'luo','硚':'qiao','堤':'di'})
print('destinations',len(rows),collections.Counter(p[3] for p in rows))
print('stations without line',[(n,x,z)for n,(x,z,uid,_) in stations.items() if not stopinfo[n]])
print('subways',[(ref,len(ns),len(segs)) for ref,col,ns,segs in city['subway']])
print('sample',[q[:7]+q[8:] for q in rows if q[0] in ('街道口地铁站','宝通寺地铁站','汉口火车站地铁站','长春观','珞珈门','武汉大学老牌坊','黄鹤楼停车场','王家湾地铁站')])
target=folder/'city-v3.json.gz'
target.write_bytes(gzip.compress(json.dumps(city,separators=(',',':'),ensure_ascii=False).encode(),compresslevel=9,mtime=0))
print('OSM data',target.stat().st_size)
