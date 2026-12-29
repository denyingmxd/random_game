import { Grid, distance, meters, level, angle, hypot, min, max, clamp } from './geo.js'
import { landing, onRoad } from './pilot.js'
import { collectGrounds, outside, coordinate } from './grounds.js'
import { reachable } from './navigation.js'

export const categoryColor = {
  地铁: '#214d98',
  公交: '#546577',
  教育: '#70549c',
  医疗: '#bb4242',
  商业: '#ad572a',
  餐饮: '#b76418',
  公园: '#2c774b',
  人文: '#923e5d',
  社区: '#685e51',
  出行: '#38638e',
  住宿: '#76518c',
  建筑: '#426371',
  服务: '#387575',
}
export const categoryIcon = {
  地铁: 'bus',
  公交: 'bus',
  教育: 'house',
  医疗: 'heart',
  商业: 'house',
  餐饮: 'sun',
  公园: 'hill',
  人文: 'hill',
  社区: 'house',
  出行: 'car',
  住宿: 'house',
  建筑: 'house',
  服务: 'pin',
  道路: 'car',
}
export const normalize = (s) =>
  String(s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·'’()、._\-/]+/g, '')
const names = {
  南湖湖畔: [
    '南湖',
    '武昌南湖',
    '武汉南湖',
    '南湖边',
    '南湖湖边',
    '南湖南岸',
    'nh',
    'nanhu',
    'nan lake',
    '南湖风景区',
  ],
  南湖北岸绿道: ['南湖北岸', '湖滨公园南湖', '南湖公园', '南湖步道'],
  南湖幸福湾水上公园: ['幸福湾', '南湖幸福湾', '南湖水上公园'],
  '南湖街道(南湖花园片区)': [
    '南湖花园',
    '南湖花园城',
    '南湖居住区',
    '南湖街道',
    '武昌南湖花园',
    '南湖片区',
  ],
  '南湖绿道·东岸': ['南湖东岸', '财大绿道'],
  南湖机场指挥中心旧址: ['南湖飞机场', '南湖机场旧址', '南湖老机场'],
  武汉理工大学南湖校区: ['武汉理工南湖', '武理南湖', '武理工南湖', '理工南湖', '武汉理工大学南湖'],
  华中师范大学南湖校区: ['华师南湖', '华中师大南湖'],
  '中南财经政法大学(南湖校区)': [
    '财大南湖',
    '中南财大南湖校区',
    '中南财大',
    '中南财经政法大学南湖校区',
    '中南财',
  ],
  武汉理工大学南湖校区图书馆: [
    '南湖图书馆',
    '武汉理工大学南湖图书馆',
    '武理图书馆',
    '武理南湖图书馆',
    '武理工图书馆',
    '武汉理工图书馆',
  ],
  华中农业大学图书馆: ['华农图书馆', '华中农大图书馆'],
  华中农业大学博物馆: ['华农博物馆', '华中农大博物馆'],
  中南财经政法大学图书馆: ['财大图书馆', '中南财大图书馆', '中南财经政法大学南湖图书馆'],
  中南民族大学图书馆: [
    '双子塔',
    '民大双子塔',
    '民大图书馆',
    '中南民大双子塔',
    '民大双塔',
    '中南民族大学双子塔',
  ],
  华中农业大学: ['华农', '华中农大', 'hzau', '华农狮子山'],
  中南民族大学: ['中南民大', '民大', 'scuec'],
  武商亚贸广场: ['亚贸', '亚贸广场', '武商亚贸'],
  湖北剧院: ['湖北省剧院'],
  湖北省图书馆: ['省图', '湖北省图', '省图书馆'],
  '武商mall·武广': ['武广', '武商广场', '武汉广场'],
  武汉国际会展中心: ['武展', '国际会展中心'],
  武汉大学人民医院: ['省人民医院', '湖北省人民医院'],
  张之洞与武汉博物馆: ['张之洞博物馆', '张之洞'],
  黄鹤楼停车场: ['黄鹤楼东门停车场'],
  中国地质大学: ['地大', '中国地大', '武汉地大', 'cug'],
  华中科技大学: ['华科', '华中大', 'hust', '华科大'],
  华中师范大学: ['华师', '华中师大', 'ccnu'],
  武汉大学牌坊: [
    '武大',
    '武汉大学',
    '武大正门',
    '武大牌坊',
    '武汉大学正门',
    '武汉大学新牌坊',
    '武汉大学牌楼',
    '国立武汉大学',
    'whu',
    'whdx',
    'wuda',
    'wuhandaxue',
    'wd',
  ],
  黄鹤楼: ['黄鹤楼', '黄鹤楼景区', '黄鹤楼公园', 'hhl', 'yellowcranetower'],
  武昌站: ['武昌火车站'],
  汉口站: ['汉口火车站'],
  武汉站: ['武汉火车站'],
  湖北省博物馆: ['省博', '湖北省博', '湖北博物馆'],
  武汉长江大桥: ['一桥', '长江大桥'],
  江汉路步行街: ['江汉路'],
  巴公房子:['巴公邸','巴公邸酒店','小巴公','大巴公','巴诺夫公馆','八公房子','bagong','巴公公寓'],
  大巴公内院:['巴公邸内院','巴公内院','大巴公'],
  八七会议会址:['八七会议会址纪念馆','87会议会址','鄱阳街139号'],
  武汉协和医院: ['协和医院', '武汉协和'],
  武商梦时代: ['梦时代', 'ws梦时代', '梦时代广场', 'wsdreamplaza'],
  宝通禅寺: ['宝通寺'],
  武汉大学老牌坊: ['老牌坊', '武大老牌坊'],
  东湖彩旦:['东湖观光氦气球','东湖热气球','观光氦气球','东湖气球','东湖彩蛋','航空岛'],
  东湖沙滩:['湖心岛','东湖沙滩浴场','东湖沙滩营地'],
  东湖帆船基地:['东湖帆船','大海阳光帆船基地'],
  梅园小操场:['梅操','武大梅操','武大梅园小操场','梅园操场','武大露天电影院','露天剧场','梅操电影'],
  武大老图书馆:['武汉大学老图书馆','武大校史馆','武汉大学校史馆','武大老图','老图书馆'],
  武大老斋舍:['武汉大学老斋舍','樱园老斋舍','樱花城堡','樱园宿舍','樱园拱门'],
  九一二操场:['武汉大学九一二操场','武大操场','912操场','武大912','九一二体育场'],
  武大行政楼:['行政楼','武汉大学行政楼','老工学院','武汉大学老工学院'],
  宋卿体育馆:['武大宋卿体育馆','武汉大学宋卿体育馆','宋卿'],
  万林艺术博物馆:['武大万林艺术博物馆','武汉大学万林艺术博物馆','万林博物馆','万林美术馆'],
  樱顶:['武大樱顶','武汉大学樱顶','樱园平台'],
  武大樱花大道: ['武大樱花', '樱花大道'],
  红楼: ['武昌起义纪念馆', '辛亥革命博物院北区'],
  光谷广场: ['光谷', '鲁巷'],
  武汉大学图书馆: ['武大图书馆'],
  武汉关码头:['武汉关1号码头','江汉关码头','武中线'],
  中华路1号码头:['中华路码头','中华路一号码头','武中线'],
  中华路2号码头:['中华路二号码头','黄鹤楼码头','江汉揽胜专线'],
  中华路3号码头:['中华路三号码头','汉阳门码头'],
  禹稷行宫:['禹王庙','晴川阁禹稷行宫'],
  晴川阁:['晴川楼','武汉大禹文化博物馆','晴川阁景区'],
  招月洞:['招月亭','晴川阁月洞门'],
  晴川码头:['汉阳晴川码头','江汉揽胜'],
  行吟阁码头:['东湖游船','东湖听涛景区行吟阁码头'],
  磨山码头:['磨山北码头'],
  梅园码头:['磨山梅园码头','东湖梅园码头'],
}
// Marker positions remain source centroids. The selected viewing points below
// are on a path or forecourt and face the landmark, not the nearest rooftop.
const approaches = {
  w1333690979:[9295,-2419,'湖心岛升降平台，走近后按 E 搭乘观光氦气球。'],
  w1462095263:[9756.7,-2039.6,'东湖绿道 · 帆船浮桥'],
  w103753737:[6550.2,872.05,'从樱顶往北，校史馆正门。'],
  n13246670885:[6550.2,872.05,'从老斋舍东、中、西三座券拱门都可以到达。'],
  n1199819110:[7210.1,491.2,'向北过东湖南路，沿湖边石阶走下去就是栈桥。'],
  r20291363:[7285.5,453.55,'亲水栈桥 · 中间的纵桥向北通向观景平台。'],
  w1289033500:[7277.7,478.1,'凌波门东湖岸边 · 亲水台阶。'],
  w1095083864: [4335, 1973, '武珞路南侧 · 金色 8 字屋面'],
  w1030855838: [4352, 1876, '武珞路北侧 · 山门外'],
  w1030832318: [2400, 874, '武珞路长春观入口附近'],
  w1030855827: [4446, 1571, '宝通寺后山 · 七层八角'],
  w1313792267: [909, 750, '阅马场 · 湖北剧院东侧'],
  w341360115: [3280, -899, '公正路 · 临街广场'],
  w1218438142: [-5072, -1374, '琴台大道 · 旧钢厂片区'],
  w488586205: [-2072, -3635, '解放大道 · 会展中心广场'],
  w113819670: [5709, 2422, '珞喻路 · 街道口'],
  w306407533: [5852, 2395, '珞喻路 · 街道口'],
  w98965436: [4541, 1990, '宝通寺商圈'],
  r10811688: [6093, 7488, '南湖南岸 · 华中农业大学一侧'],
  w98965693: [4239, 5408, '幸福湾水上公园 · 北岸'],
  w1224015323: [1554, 4497, '恒安路 77 号 · 宝安花园内'],
  w98842742: [5911, 8041, '狮子山南侧 · 华中农业大学校内'],
  w98842746: [5870, 8386, '华农校园 · 图书馆北侧'],
  w246149941: [8591, 8249, '南湖校区 · 图书馆'],
  r21002505: [9189, 6704, '南湖东侧 · 双子塔'],
  r20963987: [3621, 4300, '南湖校区图书馆'],
}
const signature = (v) => v.name + '@' + Math.round(v.x) + ',' + Math.round(v.z)
const remove = (s) => s.replace(/地铁站$/, '')
export class Directory {
  constructor(g, sites, alias = {}) {
    this.g = g
    this.grid = new Grid(364)
    this.all = []
    this.local = []
    this.byId = new Map()
    let py = g.data.py
    const set = (p, extras = '') => {
      const name = normalize(p.name),
        syl = Array.from(name, (c) => py[c] || c)
      const syn = [...(alias[p.name] || []), ...(names[p.name] || [])].map(normalize)
      p.uid = this.all.length
      this.all.push(p)
      this.byId.set(signature(p), p)
      p.index = {
        name,
        py: syl.join(''),
        ini: syl.map((x) => x[0]).join(''),
        exact: (names[p.name] || []).map(normalize),
        terms: [
          name,
          normalize(extras),
          ...syn,
          normalize(p.note),
          normalize(p.address),
          p.area,
          p.cat,
          p.kind,
        ].join(' '),
      }
    }
    const primary = new Map()
    for (const s of sites) {
      s.cat = '地标'
      s.rank = 110
      set(s)
      primary.set(s.name, s)
    }
    for (const [name, x, z, cat, kind, rank, osm, aka, note, address] of g.data.poi) {
      // A second, conflicting ferry-terminal label represents the shore
      // building. Direct numbered searches to the actual boarding points.
      if(osm==='w733293309'){
        const v={name:'中华路候船厅',osm,x:-51.5,z:-340,cat,kind:'候船厅',rank,note:'临江大道旁的连廊。乘船请前往对应号码的码头。',area:'武昌',mode:0}
        set(v,'武昌轮渡 候船室')
        this.grid.put(v.x,v.z,v.x,v.z,v)
        this.local.push(v)
        continue
      }
      const other = primary.get(name)
      if (other && distance(other, { x, z }) < 120 && cat !== '公交' && cat !== '道路') {
        other.osm = other.osm || osm
        other.address = other.address || address
        continue
      }
      const v = { name, x, z, cat, kind, rank, osm, note, address, area: g.region(x, z), mode: 0 }
      set(v, aka)
      if (cat !== '道路') {
        this.grid.put(x, z, x, z, v)
        this.local.push(v)
      }
    }
    this.primary = sites
    this.zones=collectGrounds(this)
    this.metro = this.local.filter((v) => v.kind === '地铁站')
  }
  grounds(v){return v?.estate||v?.group}
  search(raw = '', area = '全部', cat = '全部', pos = null, near = false, scope=null) {
    if(/\d/.test(raw)){
      const point=coordinate(this.g,raw)
      if(point!==undefined)return point?[point]:[]
    }
    raw=raw.replace(/^\s*(武汉市|湖北省武汉市)\s*(?=.{2,})/,'').replaceAll('珞瑜路','珞喻路')
    const q = normalize(raw),
      terms = raw.toLowerCase().trim().split(/\s+/).map(normalize).filter(Boolean)
    if(terms.length===1){
      const fragments=/^(武大|武理|华科|华农|华师|省博|地大|民大|财大|湖大|武汉大学|华中科技大学|华中农业大学|武汉理工大学|华中师范大学)(.{2,})$/.exec(q)
      if(fragments){terms.splice(0,1,fragments[1],fragments[2])}
    }
    const pool=scope||this.all
    if (!q && !near && cat === '全部') return pool.filter((v) => area === '全部' || v.area === area)
    const dest = []
    const latin = /^[a-z0-9]+$/.test(q)
    for (const v of pool) {
      if ((area !== '全部' && v.area !== area) || (cat !== '全部' && v.cat !== cat)) continue
      let value = 0
      if (q) {
        const k = v.index
        if (k.exact.includes(q)) value = 0
        else if (k.name === q) value = 1
        else if (latin && (k.py === q || k.ini === q)) value = 1.3
        else if (v.kind === '地铁站' && remove(k.name) === q) value = 1.5
        else if (k.name.startsWith(q)) value = 2
        else if (k.name.includes(q)) value = 3
        else if (k.terms.includes(q)) value = 4
        else if (latin && q.length > 1 && (k.py.startsWith(q) || k.ini.startsWith(q))) value = 4.2
        else if (terms.length > 1 && terms.every((t) => k.terms.includes(t)||k.py.includes(t)||k.ini.includes(t))) value = 4.3
        else if (/路口$|交叉口$/.test(q)&&v.kind==='路口'&&k.terms.includes(q.replace(/路口$|交叉口$/,''))) value=4.4
        else if (latin && q.length > 2 && (k.py.includes(q) || k.ini.includes(q))) value = 5
        else continue
      }
      const d = pos ? distance(v, pos) : 0
      const base = near
        ? d
        : value * 10000 - (v.rank || 0) * 5 + (q ? v.name.length * 1.6 : 0) + min(150, d * 0.017)
      dest.push({ v, base })
    }
    dest.sort((a, b) => a.base - b.base)
    return dest.map((r) => r.v)
  }
  around(x, z, r) {
    return this.grid.query(x, z, r).filter((v) => hypot(v.x - x, v.z - z) <= r)
  }
  restore(p) {
    return this.byId.get(signature(p)) || p
  }
  // A map marker denotes the actual feature. A separate playable destination
  // prevents stops inside malls, in rivers, and on the roofs of metro stations.
  resolve(p) {
    if (!p || p.dest || p.path) return p
    const g = this.g,
      x = p.x,
      z = p.z
    const street = g.nearest(x, z, {
      maxKind: 7,
      named: true,
      radius: 430,
      valid: (r) => !(r.rule & 12) && r.k !== 8,
    })
    const entry = approaches[p.osm]
    if (entry) {
      const [a, b, hint] = entry
      p.dest = landing(g, a, b, angle(x - a, z - b))
      p.note = hint
      if (p.name === '南湖') p.desc = hint
    } else if (p.cat === '道路') {
      let n = g.nearest(x, z, { maxKind: 7, radius: 80, valid: (r) => r.name === p.name })
      if (n && n.r.k < 6 && reachable(n.r, false)) {
        p.mode = 1
        p.dest = onRoad(g, x, z, n.yaw)
      } else p.dest = landing(g, x, z, n?.yaw || 0)
    } else {
      const busy =
        p.cat === '地铁' ||
        p.cat === '教育' ||
        p.cat === '社区' ||
        p.cat === '商业' ||
        p.cat === '医疗' ||
        p.cat === '出行' ||
        p.cat === '建筑' ||
        p.cat === '住宿'
      let walk = busy
        ? g.nearest(x, z, {
            radius: 185,
            maxKind: 7,
            valid: (r) => r.k > 1 && reachable(r, true) && !(r.rule & 12),
          })
        : null
      let target =
        walk && (g.collision(x, z, 1) || p.kind === '地铁站' || p.cat === '社区' || p.cat === '教育')
          ? walk
          : p
      if (g.wet(target.x, target.z) && !g.wet(x, z)) target = p
      p.dest = landing(g, target.x, target.z, walk?.yaw || 0)
      if (distance(p.dest, p) > 2) p.dest.yaw = angle(x - p.dest.x, z - p.dest.z)
    }
    const prop=g.transitProps?.get(p.osm)
    if(prop?.outside){
      const v=prop.outside
      p.dest=landing(g,v.x,v.z,v.yaw)
      p.aim=-.098
      if(p.kind==='地铁站')p.genericGate=true
    }else if(prop){
      const dx=Math.sin(prop.t),dz=Math.cos(prop.t)
      let ready=false
      for (const front of prop.metro?[5.6,4.4,3.2,2.4,1.3]:[3.8,2.3,1.4]){
        for(const side of [0,3.5,-3.5]){
          const x=prop.x-dx*front+dz*side,z=prop.z+dz*front+dx*side
          if(g.collision(x,z,.65)||g.wet(x,z))continue
          const street=g.nearest(x,z,{radius:24,maxKind:5})
          if(street && street.d<street.r.w/2+.26)continue
          const dest=landing(g,x,z,angle(prop.x-x,prop.z-z))
          if(Math.hypot(dest.x-x,dest.z-z)>.36)continue
          p.dest=dest
          p.aim=-.085
          ready=true;break
        }
        if(ready)break
      }
    }
    if(p.estate&&p.estate.gates.length&&!p.access&&p.mode===0){
      const gate=outside(g,p,p.estate)
      if(gate)p.access=gate
    }
    if(p.kind==='出入口'&&p.group){
      const b=p.group.area
      p.dest.yaw=angle(b.cx-p.dest.x,b.cz-p.dest.z)
    }
    if (p.name === '珞珈门' && x > 5900 && x < 6010) p.access = { x: 5926, z: 1654, name: '珞珈门外' }
    if (p.name === '武汉大学' && p.cat === '教育')
      p.access = this.primary.find((q) => q.name === '武汉大学牌坊')?.access
    const details = []
    if(p.group&&!p.name.includes(p.group.parent.name))details.push(p.group.parent.name)
    if(p.estate?.gates.length)details.push(p.estate.gates.length+' 处入口')
    if (p.note) details.push(p.note)
    if (p.address) details.push(p.address)
    else if (street && street.r.name !== p.name) details.push(street.r.name + '附近')
    if (p.kind === '地铁站') {
      const exits = this.around(x, z, 530).filter(
        (q) => q.kind === '地铁口' && q.name.startsWith(remove(p.name) + '站'),
      )
      if (exits.length) details.push('已收录 ' + exits.length + ' 个出入口')
      else details.push('站外乘车点为近似位置')
    }
    if (distance(p, p.dest) > 28)
      details.push(
        (p.kind === '湖泊' ? '湖岸距水面标记约 ' : '落脚点距标记约 ') + meters(distance(p, p.dest)),
      )
    p.desc = details.join(' · ') || '可在街区附近步行查看'
    return p
  }
  // Convert from the same local metre grid used by the compiler. No external
  // geocoder, location permission or third-party map service is involved.
  coord(v) {
    const [lon, lat, sx, sz] = this.g.data.projection
    return (lat - v.z / sz).toFixed(5) + '° N　' + (lon + v.x / sx).toFixed(5) + '° E'
  }
  nearestBuilding(p) {
    let b = this.g.collision(p.x, p.z, 0.08)
    if (!b) return ''
    if(b.crown){
      const h=(b.crown.top-b.base).toFixed(1)
      return 'OSM 分体轮廓 · 裙楼约 '+Math.round(b.h)+' m · 最高处约 '+h+' m'
    }
    if (b.id < 0) return '单独建模'
    return (
      (b.sourceType === 'osm' ? 'OSM' : 'CBMF') +
      ' 轮廓 · ' +
      ({
        reference: '公开总高',
        height: '标注高度',
        floors: '楼层推算',
        model: ['估算高度','邻近轮廓估高','遥感栅格估高','综合估高','相似楼体估高','层数存疑，估高'][b.estimator||0],
        default: '示意高度',
      }[b.heightType] || '约') +
      ' ' +
      Math.round(b.h) +
      ' m'
    )
  }
}
