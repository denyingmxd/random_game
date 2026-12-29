"""Associate public walk-up points with their mapped campus, park or mall.
OSM entrances keep their ID and location. Generic labels describe the feature
in the simulation and are not presented as the official names of those gates.
"""
import collections,math,re
import numpy as np
import shapely as g

def hosts(t):
    if t.get('access') in ('no','private') or t.get('military'):return False
    if t.get('landuse') in ('commercial','retail','residential'):return True
    if t.get('amenity') in ('college','university','hospital','library','arts_centre','exhibition_centre'):return True
    if t.get('tourism') in ('museum','gallery','theme_park','attraction','zoo','aquarium'):return True
    if t.get('leisure') in ('park','garden','stadium','sports_centre','water_park'):return True
    return t.get('building') in ('train_station','mall','retail') or t.get('shop')=='mall'

def alias(n):
    for full,short in [
        ('武汉大学','武大'),('华中科技大学','华科'),('华中师范大学','华师'),
        ('华中农业大学','华农'),('中南民族大学','民大'),('中南财经政法大学','财大'),
        ('武汉理工大学','武理'),('武汉科技大学','武科大'),('湖北大学','湖大'),
        ('中国地质大学','地大'),('湖北省博物馆','省博'),('武汉工程大学','武工大')]:
        if n.startswith(full):return short
    return ''

def build(city,source,points,rows,add,inside,name,areaid):
    known={r[6]:r for r in rows}
    groups={}
    for i,t,p in source['areas']:
        uid=areaid(i)
        if uid not in known or not hosts(t) or p.area<1100 or p.area>6500000:continue
        if re.search('军队|军区|军事|部队|海军|军械|军校|军工程|军营|解放军|军官|国防|空军',name(t)):continue
        if uid not in groups or p.area>groups[uid][1].area:groups[uid]=(t,p)
    keys=list(groups)
    poly=[groups[u][1] for u in keys]
    if not keys:return
    lookup=g.STRtree(poly)
    boundaries=g.STRtree(g.boundary(poly))
    def closest(obj,gate=False):
        if gate:
            ix=boundaries.query(obj,predicate='dwithin',distance=8)
            if not len(ix):return
            def score(k):
                tags=groups[keys[k]][0]
                civic=tags.get('amenity')in ('university','hospital','college')or tags.get('tourism')in ('museum','attraction') or tags.get('leisure')in ('park','garden')
                return poly[k].boundary.distance(obj)*.43-(6 if civic else 0)
            return keys[min(ix,key=score)]
        ix=lookup.query(obj,predicate='within')
        if len(ix):return keys[min(ix,key=lambda k:poly[k].area)]
    def prefix(host):
        return known[host][0]
    def title(host,n):
        u=prefix(host)
        if not n or n.startswith(u)or n.startswith(u.split('(')[0]):return n or u
        return u+'·'+n
    def restricted(t):
        return set(t.get(k,'') for k in ['motor_vehicle','vehicle','foot','access'])&{'private','no','permit','customers'}
    def restricted_door(t):
        return t.get('access') in ('no','private') or t.get('foot') in ('no','private')
    count=len(rows)
    owners={}
    doors=collections.defaultdict(list)
    for i,(t,x,z) in points.items():
        if not (t.get('entrance') in ('yes','gate','main','entrance','exit','secondary','shop') or
            t.get('barrier')in ('gate','lift_gate','entrance','wicket_gate')):continue
        if t.get('railway')or restricted_door(t):continue
        pt=g.Point(x,z)
        k=closest(pt,True)
        if not k:continue
        tags,p=groups[k]
        gate=name(t)
        explicit=bool(gate)
        site=prefix(k)
        a=math.atan2(z-p.centroid.y,x-p.centroid.x)
        sector=['东','东南','南','西南','西','西北','北','东北'][round(4*a/math.pi)%8]
        if not gate:
            gate=sector+'侧'+('出口' if t.get('entrance')=='exit'else '主入口' if t.get('entrance')=='main' else '出入口')
        short=alias(site)
        desc='通行受限' if restricted(t) else ''
        if not explicit:desc=('方位为游戏标注 · '+desc).strip(' ·')
        uid='n'+str(i)
        if uid in known:
            v=known[uid]
            if v[3]!='出行':continue
            if gate in ('南大门','东大门','北大门','西大门','南门','正门','西北门','东北门','东南门','西南门','大门','西门') or re.match(r'^[东南西北中正一二三四五六七八九十0-9]+[大小侧号]?[门口]$',gate):
                v[0]=title(k,gate)
            v[7]+=' '+gate+' '+site+gate+' '+short+gate
        else:
            label=title(k,gate)
            if explicit and any(math.hypot(x-row[1],z-row[2])<28 for row in rows if row[4]=='出入口' and row[0].endswith(gate)):
                # A lift gate and a turnstile often have separate nodes.
                # Associate the named gate with the site even when only the
                # road barrier had a label in the first pass.
                link=min((r for r in rows if r[4]=='出入口' and r[0].endswith(gate)),key=lambda r:math.hypot(x-r[1],z-r[2]))
                pos=link[6]
                if pos not in owners:
                    link[7]+=' '+site+gate+' '+short+gate
                    owners[pos]=k
                    doors[k].append((pos,1 if '珞珈门'in gate else 0))
                continue
            if len(label)>40:continue
            add(label,x,z,'出行','出入口',52 if explicit else 25,uid,site+gate+' '+short+gate+' '+gate,desc,'')
            if rows[-1][6]!=uid:continue
            known[uid]=rows[-1]
        owners[uid]=k
        if t.get('entrance')!='exit':
            pr=2 if t.get('entrance')=='main' else 1 if re.search('正门|大门|珞珈门',gate) else 0
            doors[k].append((uid,pr))
    # Generic sports/visitor facilities become searchable only within the
    # named public venue. Keep an OSM name or an explicit type description.
    sports={'tennis':'网球场','table_tennis':'乒乓球场','basketball':'篮球场','soccer':'足球场','volleyball':'排球场','badminton':'羽毛球场','running':'田径场','athletics':'田径场','swimming':'游泳池','skating':'滑冰场','baseball':'棒球场'}
    service={'toilets':('公共卫生间','服务'),'parking':('停车场','出行'),'parking_entrance':('停车场入口','出行'),
      'drinking_water':('饮水点','服务'),'library':('图书馆','人文'),'bicycle_parking':('自行车停放处','出行'),
      'charging_station':('充电站','出行'),'fountain':('喷泉','公园'),'cafe':('咖啡馆','餐饮'),'restaurant':('餐厅','餐饮')}
    def enrich(uid,t,x,z,area=0):
        if uid in known or not inside(x,z) or t.get('access')in ('no','private','delivery'):return
        n=name(t)
        kind,cat=service.get(t.get('amenity'),('',''))
        if not kind:
            if t.get('leisure')in('pitch','sports_centre','track','swimming_pool','playground','stadium','sports_hall'):
                kind=sports.get(t.get('sport')) or {'swimming_pool':'游泳池','track':'跑道','sports_hall':'体育馆','stadium':'体育场','playground':'游乐场'}.get(t['leisure'])
                cat='公园'
            elif n in {'综合楼','实验楼','体育馆','操场','教学楼','食堂','综合教学楼','图书馆','游泳馆','网球场','运动场','餐厅','门诊楼','篮球场'}:
                kind=n;cat='建筑'
        if not kind:return
        k=closest(g.Point(x,z))
        if not k:return
        a,p=groups[k]
        if a.get('landuse')=='residential' or p.area<5100:return
        if len(n)>15 or kind in ('停车场','自行车停放处') and area<92:return
        if kind in ('篮球场','羽毛球场','网球场')and area<72:return
        label=title(k,n or kind)
        prev=len(rows)
        add(label,x,z,cat,kind,29,uid,alias(prefix(k))+kind+' '+kind,'场地位置 · 按用途标注'if not n else '','')
        if len(rows)>prev:
            owners[uid]=k
            known[uid]=rows[-1]
    for i,t,s in sorted(source['areas'],key=lambda r:-r[2].area):
        pt=s.centroid
        enrich(areaid(i),t,pt.x,pt.y,s.area)
    for i,(t,x,z)in points.items():
        enrich('n'+str(i),t,x,z)
    members=collections.defaultdict(list)
    for row in rows:
        title0,x,z,cat,kind,rank,uid=row[:7]
        if uid in groups or cat in ('公交','地铁','道路') or (kind=='出入口' and uid not in owners):continue
        k=owners.get(uid)or closest(g.Point(x,z))
        if not k:continue
        members[k].append(uid)
        row[7]+=' '+prefix(k)+' '+alias(prefix(k))+' '+alias(prefix(k))+title0
        u=lookup.query(g.Point(x,z),predicate='within')
        for ix in u:
            campus=keys[ix]
            if campus==k or groups[campus][0].get('amenity')!='university':continue
            members[campus].append(uid)
            row[7]+=' '+prefix(campus)+' '+alias(prefix(campus))+' '+alias(prefix(campus))+title0
    catalog={}
    for k,(t,p)in groups.items():
        m=list(dict.fromkeys(members[k]))
        if not doors[k] and (len(m)<2 or p.area<4500):continue
        if not doors[k] and t.get('landuse')=='residential' and len(m)<5:continue
        poly=p.simplify(1.45 if p.area<18000 else 3.6)
        if poly.geom_type!='Polygon':continue
        border=[round(v) for pos in list(poly.exterior.coords)[:-1]for v in pos]
        if len(border)<6:continue
        catalog[k]=[border,doors[k],m]
    city['grounds']=catalog
    print('Named grounds',len(catalog),'gates',sum(map(len,doors.values())),'extra visits',len(rows)-count,'members',sum(len(r[2])for r in catalog.values()))
