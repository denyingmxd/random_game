import {opticLoop,optic} from './optics.js'
import {meiPlace}from './meiyuan.js'
import {greenways,rideAlong}from './cycling.js'
import {trackPoint}from './field.js'
import {axes,schoolXY,rotation}from './college.js'
import {aerostat}from './island.js'
import { redView, top as redLevel } from './redwall.js'
import {
  Path,
  BASE,
  angle,
  delta,
  mix,
  clamp,
  cos,
  sin,
  PI,
  TAU,
  level,
  min,
  max,
  abs,
  distance,
  hypot,
  round,
} from './geo.js'
import { landing, safeWater } from './pilot.js'
const spots = [
  [
    '武昌',
    [
      ['黄鹤楼', 676, 324, 606, 299, '登楼远眺龟蛇两山和长江大桥', '楼阁'],
      ['户部巷', 254, 25, 230, 81, '走进武昌老街，看看早点铺和街巷', '老街', '户部巷'],
      ['中华路1号码头', -65, -444, 14, -381, '按 E 乘武中线去武汉关，沿江向南还有 2 号和 3 号码头。', '码头'],
      ['昙华林', 1110, -573, 980, -618, '顺着山坡走一段老街', '老街', '昙华林'],
      ['红楼', 1044, 585, 1038, 659, '走过阅马场边的红砖楼', '建筑'],
      ['起义门', 1146, 2430, 1142.388, 2462.8, '从城楼下的拱门穿进老城', '楼阁'],
      ['楚河汉街', 4018, -1202, 4184, -1125, '沿楚河步行，向东去汉秀剧场', '老街', '汉街'],
      ['汉秀剧场', 5039, -462, 4947, -438, '看东湖边的红灯笼外墙', '建筑'],
      ['武汉绿地中心', 2629, -3969, 2578, -3903, '在武昌滨江俯看两江灯火', '高楼'],
      ['湖北省博物馆', 6711, -1541, 6696, -1377, '看东湖边的楚式屋顶', '建筑'],
      ['武大樱花大道', 6562, 888, 6770, 895, '漫步樱花大道，往西看老斋舍', '校园', '樱花大道'],
      ['武汉大学牌坊', 6016, 1586, 6005, 1595, '汉林广场上的新牌坊，开车从珞珈门外出发', '校园'],
      ['东湖听涛', 7456, -2418, 7474, -2411, '岸边的行吟阁和柳树', '东湖'],
      ['磨山楚天台', 11580, -386, 11577, -351, '从磨山上俯瞰东湖', '东湖'],
      ['东湖绿道', 10380, -4765, 9964, -4885, '走在湖心的树荫下', '东湖', '东湖绿道'],
      ['光谷广场', optic.x, optic.z, 9851.4, 4673, '在西南人行道看星河雕塑。夜间开车绕一圈，留意钢架上流动的光带。', '建筑'],
      ['武汉站', 12367, -6610, 12146, -6545, '东湖以北的白色屋盖', '车站'],
      ['武昌站', 2138, 2106, 1988, 2006, '从站前广场出发', '车站'],
    ],
  ],
  [
    '汉口',
    [
      ['江汉关', 194, -3170, 251, -3154, '沿江大道边的钟楼和石柱', '建筑'],
      ['江汉路步行街', -79, -3413, -251, -3576, '沿百年商街走向江汉关', '老街', '江汉路'],
      ['武汉关码头', 296, -3010, 261, -3033, '眺望武昌天际线和往来轮渡', '码头'],
      ['汉口江滩', 978, -4278, 947, -4302, '绿道、林荫和江上往来的船', '江滩'],
      ['黎黄陂路', 499, -4358, 645, -4304, '沿街看老洋房和咖啡店', '老街', '黎黄陂路'],
      ['汇丰银行旧址', 395, -3725, 440, -3686, '沿江大道的古典石柱', '建筑'],
      ['汉口水塔', -507, -3497, -531, -3455, '老汉口的红砖八角塔', '高楼'],
      ['龙王阁', -406, -2198, -415, -2175, '走到两江交汇处看船', '楼阁'],
      ['知音号码头', 1608, -5377, 1570, -5395, '沿江滩散步，远眺二桥', '码头'],
      ['武汉天地', 1299, -6737, 1355, -6688, '看二桥北岸的商务区', '街区'],
      ['古德寺', 1146, -7890, 1132, -7823, '看看独特的尖塔群', '建筑'],
      ['武汉中心', -4829, -5171, -4892, -5118, '俯瞰王家墩和西北湖', '高楼'],
      ['汉口站', -3919, -7926, -3835, -7682, '钟塔、拱窗与站前广场', '车站'],
    ],
  ],
  [
    '汉阳',
    [
      ['晴川阁', -970.29,-959.85,-950.5,-957.22, '沿石阶走近主楼，按 E 登阁与黄鹤楼隔江相望', '楼阁'],
      ['龟山电视塔', -1431, -889, -1448, -835, '登上观景层看长江大桥', '高楼'],
      ['南岸嘴', -452, -1750, -499, -1734, '汉江注入长江的地方', '江滩'],
      ['古琴台', -3024, -828, -3022, -796, '月湖南岸的古建小院', '楼阁'],
      ['琴台大剧院', -3462, -1486, -3488, -1370, '看月湖边起伏的剧院屋面', '建筑'],
      ['琴台音乐厅', -3179, -1439, -3192, -1362, '沿月湖岸线走向剧院', '建筑'],
      ['琴台美术馆', -3980, -1537, -3993, -1444, '湖边的层叠白色屋面', '建筑'],
      ['归元禅寺', -3482, 248, -3398, 275, '沿中轴看山门与大殿', '楼阁'],
      ['晴川码头', -910, -839, -972, -868, '按 E 乘江汉揽胜专线到武昌中华路 2 号码头。向北可步行到晴川阁。', '码头'],
    ],
  ],
]
export function destinations(g) {
  const out = []
  for (const [area, arr] of spots)
    for (const [name, x, z, a, b, desc, kind, way] of arr) {
      let p = { x: a, z: b, yaw: angle(x - a, z - b) }
      if (way) {
        const n = g.nearest(a, b, {
          maxKind: 7,
          radius: 600,
          valid: (r) => r.name === way || r.name.endsWith(way),
        })
        if (n) p = { x: n.x, z: n.z, yaw: n.yaw + (cos(p.yaw - n.yaw) < 0 ? PI : 0) }
      }
      const port = g.ports.find((port) => port.name === name)
      if (port) p = port.dest
      const dest = landing(g, p.x, p.z, p.yaw)
      if (!way) dest.yaw = port ? port.yaw : angle(x - dest.x, z - dest.z)
      const tower = (g.lookouts || []).find((q) => hypot(q.x - x, q.z - z) < 25)
      const aim =
        {
          南岸嘴: 0.062,
          汉口江滩: 0.045,
          黄鹤楼: -0.18,
          晴川阁: -.343,
          江汉关: -0.278,
          汉口水塔: -0.303,
          汉秀剧场: -0.28,
          红楼: -0.095,
          武汉大学牌坊: -0.036,
          东湖听涛: -0.244,
          古德寺: -0.278,
          磨山楚天台: -0.316,
          龙王阁: -0.327,
          汇丰银行旧址: -0.088,
          起义门: -0.062,
          琴台大剧院: -0.113,
          琴台音乐厅: -0.124,
          汉口站: -0.225,
          武汉站: -0.12,
          武昌站: -0.133,
          古琴台: -0.18,
          归元禅寺: -0.104,
          光谷广场: -0.086,
          武汉天地: -0.334,
          武汉中心: -0.311,
          龟山电视塔: -0.308,
          武汉绿地中心: -0.343,
        }[name] ?? (kind === '老街' ? 0.107 : 0.043)
      const access =
        name === '武汉大学牌坊'
          ? { x: 5926, z: 1654, name: '珞珈门外' }
          : name === '黄鹤楼'
            ? { x: 1219, z: 579, name: '黄鹤楼停车场附近' }
            : null
      out.push({ name, x, z, dest, area, desc, kind, tower, mode: 0, aim, access })
    }
  const farBridges = []
  for (let b of g.bridges) {
    let q = b.at(b.focus)
    const a = g.region(b.ends[0].x, b.ends[0].z),
      c = g.region(b.ends[1].x, b.ends[1].z)
    const rows = b.i < 12 ? out : farBridges
    rows.push({
      name: b.name,
      x: q.x,
      z: q.z,
      dest: b.place(21, (b.w - 5.3) * 0.25),
      area: '桥梁',
      desc: a + '出发，驶向' + c,
      kind: '桥梁',
      mode: 1,
      bridge: b,
    })
  }
  const berth=v=>{
    const p=v.dest,dest=landing(g,p.x,p.z,v.yaw)
    return {
      name: v.name,
      x: v.x,
      z: v.z,
      dest,
      area: g.region(p.x, p.z),
      desc:v.partner!=null?'按 E 乘'+(v.type===0?'游船':'轮渡')+'去'+g.ports[v.partner].name+'。按 3 可以自己开船。':v.i===9?'旧称汉阳门码头，北边是中华路 2 号。按 3 在桥头开船。':'沿栈桥走到水边，切换游船出发',
      kind: '码头',
      mode: 0,
      aim: 0.062,
    }
  }
  for(let p of g.ports.slice(0,8))if(!out.some(q=>q.name===p.name))out.push(berth(p))
  for (let [name, x, z, a, b, desc, kind, aim] of [
    ['武大老斋舍', 6558.4, 908, 6563.5, 930.4, '走过三座券拱门中的一座，沿斋舍之间的台阶上到樱顶。', '校园', -.165],
    ['武汉大学图书馆', 6473, 1372, 6488, 1454, '从珞珈山脚走到图书馆前', '校园', -0.244],
    ['辛亥革命博物院', 980, 1153, 971, 1259, '首义广场南面的红色折面', '建筑', -0.175],
    ['洪山体育馆', 3731, 174, 3726, 257, '洪山广场边的体育馆', '建筑', -0.137],
  ]) {
    let dest = landing(g, a, b, angle(x - a, z - b))
    out.push({ name, x, z, dest, area: '武昌', desc, kind, mode: 0, aim })
  }
  for (let access of g.bridges[0].lifts || []) {
    if (access.side !== -1) continue
    const { bottom: q, town, outward: t } = access
    const dest = landing(g, q.x + sin(t) * 5.77, q.z - cos(t) * 5.77, q.yaw)
    out.push({
      name: town + '桥头',
      x: q.x,
      z: q.z,
      dest,
      area: town,
      desc: '沿江走到登桥口，按 E 走上长江大桥',
      kind: '登桥口',
      mode: 0,
      aim: -0.071,
    })
  }
  // These pins sit on mapped public paths, independent of the lake centroid.
  for (const [name, x, z, tx, tz, desc, kind] of [
    [
      '南湖湖畔',
      6093,
      7488,
      6096,
      7050,
      '华农狮子山北麓，沿南湖大道看湖。按 3 换游船，或在观光路线选「南湖泛舟」。',
      '南湖',
    ],
    ['南湖北岸绿道', 6927, 5903, 7008, 6400, '从南湖北路旁的步道向南看，水对面是狮子山。', '南湖'],
    [
      '南湖幸福湾水上公园',
      4239,
      5408,
      4150,
      5603,
      '南湖片区西边的独立湖湾，环岸有步道，和主湖面隔路相望。',
      '公园',
    ],
    [
      '南湖绿道·东岸',
      7880,
      8147,
      7400,
      8130,
      '南湖东南侧的临水步道，旁边是中南财经政法大学南湖校区。',
      '南湖',
    ],
  ]) {
    const d = landing(g, x, z, angle(tx - x, tz - z))
    out.push({ name, x, z, dest: d, area: '武昌', desc, kind, mode: 0, aim: 0.063 })
  }
  return out.concat(farBridges,[
    {name:'胭脂浮岛',area:'武昌',kind:'观景台',mode:0,x:668,z:63,
     dest:landing(g,668.8,9.3,PI),aim:-.178,desc:'司门口黄鹤楼站 B 口附近。走青石阶、扶梯或旋梯，到二层看红墙。'},
    {name:'黄鹤楼红墙',area:'武昌',kind:'观景台',mode:0,x:675.8,z:94.3,
     dest:landing(g,675.8,84.2,PI),aim:-.127,tower:redView,desc:'向前走近圆窗，按 E 对准蛇山上的黄鹤楼。可切换到夜晚再拍一张。'},
    {name:'M红墙巷',area:'武昌',kind:'老街',mode:0,x:667,z:47,
     dest:landing(g,676,25.3,PI),aim:-.14,desc:'红墙下的两层街市，朝北走可到青龙巷。'},
    {name:'铁门关',area:'汉阳',kind:'楼阁',mode:0,x:-1052.7,z:-966,
      tower:g.lookouts?.find(v=>v.name==='铁门关'),dest:landing(g,-1044.2,-919.2,-.182),aim:-.24,desc:'晴川阁旁的红砂石城门，登上城楼远眺长江，或顺着晴川大道穿过主拱。'},
    {name:'凌波门栈桥',area:'武昌',kind:'亲水平台',mode:0,x:7285.5,z:453.5,
      dest:landing(g,7285.5,453.5,.31),aim:.146,desc:'从武汉大学凌波门走向东湖。切换清晨，沿正前方走至观景平台，右转看日出。'},
    {name:'东湖彩旦',area:'武昌',kind:'观光氦气球',mode:0,x:aerostat.x,z:aerostat.z,tower:aerostat,
      dest:landing(g,9295,-2419,-.632),aim:-.27,desc:'在湖心岛搭乘观光氦气球。按 E 升至 150 米，转身看沙滩、帆船基地和远处的磨山。'},
    {name:'东湖沙滩',area:'武昌',kind:'湖心岛',mode:0,x:9415,z:-2189,dest:landing(g,9443,-2184,-1.487),aim:.12,desc:'从白帐篷和遮阳伞之间望向武大。沿湖中道向北走到氦气球，向东南是帆船基地。'},
    {name:'东湖帆船基地',area:'武昌',kind:'码头',mode:0,x:9758,z:-2014,dest:landing(g,9756.73,-2039.55,-2.64),aim:.118,desc:'沿红色浮桥穿过泊位，或切换到游船看湖心岛。'},
    {name:'武大老图书馆',area:'武昌',kind:'校史馆',mode:0,x:6540.6,z:828.3,
     dest:landing(g,...schoolXY(.01,-36.9),rotation),aim:-.32,desc:'站在樱顶向北看八角重檐塔楼，身后是樱园老斋舍。'},
    {name:'樱顶',area:'武昌',kind:'校园',mode:0,x:6549,z:873,
     dest:landing(g,...schoolXY(-22.2,-35.35),rotation+2.82),aim:.146,desc:'沿狮子山顶的露台走一圈，在樱花大道上方俯瞰操场。'},
    {name:'九一二操场',area:'武昌',kind:'运动场',mode:0,x:6788.53,z:996.34,dest:landing(g,6828.43,991.38,2.861),aim:-.068,desc:'在东边直道上向南看老工学院。打开路线，选“九一二操场慢跑”可自动绕一圈。'},
    {name:'武大行政楼',area:'武昌',kind:'近代建筑',mode:0,x:6804.19,z:1133.1,dest:landing(g,6798.5,1085,3.024),aim:-.318,desc:'在九一二操场的南弯道看老工学院。下檐为孔雀蓝色，向上是玻璃攒尖顶。'},
    {name:'万林艺术博物馆',area:'武昌',kind:'博物馆',mode:0,x:6486.25,z:1227.25,dest:landing(g,6475,1151,2.982),aim:-.302,desc:'从北侧望向银灰色悬挑立面，沿宽台阶走到挑檐下。'},
    {name:'宋卿体育馆',area:'武昌',kind:'近代建筑',mode:0,x:6351.75,z:1044.5,dest:landing(g,6358,1096,-.119),aim:-.155,desc:'看三段拱形曲面和四座角亭。沿湖边走，附近还有万林艺术博物馆。'},
    ...g.ports.slice(8).map(berth),
    {name:'禹稷行宫',area:'汉阳',kind:'古建',mode:0,x:-988.64,z:-961.49,dest:landing(g,-994.3,-936,.22),aim:-.236,desc:'看两侧厢房围成的庭院。向东走是晴川阁，往西可到禹碑亭与铁门关。'},
    {name:'朝宗亭',area:'汉阳',kind:'观江亭',mode:0,x:-945.61,z:-968.8,dest:landing(g,-945.61,-968.8,2.239),aim:.032,desc:'在六角亭里隔江看向武昌，沿碑廊可到楚波亭。'},
    {name:'招月洞',area:'汉阳',kind:'园林',mode:0,x:-958.92,z:-978.85,dest:landing(g,-956.67,-987.8,3.381),aim:.028,desc:'向南穿过圆形洞门，转身是北园，临江是朝宗亭。'},
    {name:'巴公房子',area:'汉口',kind:'历史建筑',mode:0,x:458.94,z:-4323.41,dest:landing(g,478.2,-4345.65,-2.421),aim:-.217,desc:'从洞庭街和鄱阳街之间望向红砖转角。沿西侧走可到八七会议会址，绕到兰陵路可进大巴公内院。'},
    {name:'大巴公内院',area:'汉口',kind:'里分',mode:0,x:405,z:-4257,dest:landing(g,389.75,-4239.83,.73),aim:-.101,desc:'沿兰陵路走进券门，过门廊就是模型中的内院。'},
    {name:'八七会议会址',area:'汉口',kind:'纪念馆',mode:0,x:429,z:-4327.25,dest:landing(g,436.39,-4317.43,-.65),aim:-.38,desc:'鄱阳街 139 号，三层西式楼房。回头可见巴公房子的红砖外墙。'},
    meiPlace(landing,g),
  ])
}
// Water routes are sampled against the same shore mask as the boat. These
// leisure paths are not ferry schedules or instructions for real navigation.
export const river = [
  -6130, 8570, -5325, 7100, -4690, 6080, -3550, 4930, -2700, 3760, -2110, 2860, -1450, 2040, -1240, 1310,
  -1046, 631, -734, -120, -454, -596, -198, -1080, 144, -1567, 505, -2110, 843, -2710, 1163, -3360, 1650,
  -4150, 2210, -5240, 2740, -6160, 3520, -7300, 4510, -8580, 5940, -10550,
]
export const han = [
  -11205, -4275, -10990, -4270, -10650, -4062, -10170, -3666, -9810, -3567, -9280, -3660, -8570, -3955,
  -8221, -3955, -7849, -3560, -7425, -3200, -6870, -2810, -6480, -2662, -5905, -2652, -5365, -2619, -4960,
  -2493, -4586, -2121, -4211, -1888, -3670, -1812, -3210, -1748, -2744, -1638, -2106, -1519, -1556, -1459,
  -1300, -1528, -1096, -1715, -788, -1897, -545, -1914, -182, -1850, 158, -1920, 490, -2100,
]
export const lake = [
  7901, -1757, 8070, -1711, 8340, -1240, 8340, -265, 9070, 267, 9570, 273, 10040, -245, 10110, -896, 9630,
  -1560, 9080, -1890, 8960, -2260, 8550, -2450, 8240, -2210, 8010, -1947, 7901, -1757,
]
export const ferry = [
  // OSM w369319908. Subdivide the long mid-channel tangent to avoid
  // overshooting its ends when also sampling the wake and traffic lanes.
  363,-2957,390,-2943,428,-2906,458,-2862,470,-2827,479,-2779,480,-2732,
  472,-2671,461,-2621,428,-2530,345,-2303,84,-1587,-117,-1035,-185,-849,
  -218,-758,-231,-714,-235,-678,-233,-625,-222,-576,-197,-534,-172,-509,-136,-488,-86,-457,
]
export function smoothPath(arr, res = 14) {
  const points = []
  for (let i = 0; i < arr.length - 2; i += 2) {
    const a = max(0, i - 2),
      b = i,
      c = i + 2,
      d = min(arr.length - 2, i + 4)
    for (let j = 0; j < res; j++) {
      const t = j / res
      for (let k = 0; k < 2; k++) {
        let p = arr[a + k],
          q = arr[b + k],
          v = arr[c + k],
          w = arr[d + k]
        points.push(q + 0.5 * t * (v - p + t * (2 * p - 5 * q + 4 * v - w + t * (3 * (q - v) + w - p))))
      }
    }
  }
  return new Path([...points, ...arr.slice(-2)])
}
export function smoothHeading(path, s, span = 22) {
  const a = path.at(s - span),
    b = path.at(s + span)
  return angle(b.x - a.x, b.z - a.z)
}
export function driveBridge(g, id, dir = 1) {
  const b = g.bridges[id],
    start = dir < 0 ? b.len - 16 : 16,
    end = b.ends[dir < 0 ? 0 : 1]
  const label = g.region(end.x, end.z)
  let path = new Path(
    dir === 1
      ? b.p
      : Array.from({ length: b.ds.length }, (_, i) =>
          b.p.slice(-2 * (i + 1), i ? -2 * i : undefined),
        ).flat(),
  )
  return {
    mode: 1,
    id,
    dir,
    name: b.name,
    end: label + ' · ' + b.name,
    desc: (dir > 0 ? '正向' : '反向') + '驶向' + label,
    speed: id === 3 ? 14 : 24,
    aim: 0.19,
    path,
    len: b.len - 32,
    at(s) {
      let t = start + dir * s,
        p = b.place(t, (b.w / 2 - 2.65) * 0.49 * dir)
      p.y += 0.036
      p.yaw = smoothHeading(b, t, 13) + (dir === 1 ? 0 : PI)
      return p
    },
  }
}
function jog(g,id){
  const oval=g.trackById.get(id),lane=1,lap=2*oval.straight+TAU*(oval.round+(lane+.5)*oval.width)
  const path=new Path(Array.from({length:241},(_,i)=>{
    const a=trackPoint(oval,lap*i/240,lane)
    return [a.x,a.z]
  }).flat())
  return {...stroll(g,path,'九一二操场慢跑','在武汉大学的红色跑道上慢跑一圈，直道尽头是老工学院。'),speed:4.41,aim:.004}
}
function gateStroll(g){
  const steps=[],a=[]
  for(let id of [675321072,675321070,675321068,1055705213,1055705214,675321061]){
    const r=g.routes.find(v=>v.sid===id)
    const p=r.path.p
    for(let i=0;i<p.length;i+=2){
      let j=id===675321061?i:p.length-2-i
      if(a.length&&p[j]===a.at(-2)&&p[j+1]===a.at(-1))continue
      const n={x:p[j],z:p[j+1]}
      steps.push({n,r})
      a.push(n.x,n.z)
    }
  }
  const path=new Path(a)
  const t=rideAlong(g,{path,steps,walk:true,len:path.len},'从龟山过铁门关','从龟山东麓爬上折返梯，从楼内穿过晴川大道，再到禹碑亭。',true)
  return t?[t]:[]
}
export function stroll(g, path, name, desc = '沿街步行') {
  return {
    name,
    desc,
    path,
    mode: 0,
    speed: 3.45,
    aim: 0.103,
    len: path.len,
    at(s) {
      const q = path.at(s)
      q.yaw = smoothHeading(path, s, 4.5)
      const f = g.surface(q.x, q.z, -1, level(q.x, q.z) + 0.16)
      q.y = f.y
      q.bridge = f.bridge
      return q
    },
  }
}
export function nearbyWalk(g, u, v) {
  const a = v.dest || v,
    l = distance(u, a)
  if (l < 2 || l > 146 || u.mode !== 0 || u.lookout || u.bridge >= 0) return
  const path = new Path([u.x, u.z, a.x, a.z])
  let trip = stroll(g, path, v.name)
  let last = u.y
  for (let s = 0; s < l + 0.51; s += 0.51) {
    const p = trip.at(s),
      q = g.surface(p.x, p.z, p.bridge, p.y)
    if (q.wet || abs(p.y - last) > 0.85 || g.collision(p.x, p.z, 0.42, p.y)) return
    last = p.y
  }
  return trip
}
// Keep the exact open-cut/covered seam of each OSM way. Progress along a
// scenic drive uses the same metric path as the lane-assist and the map.
function tubeTrip(g, name, desc, before, ids, after, speed) {
  const ways = [g.routes.find(r=>r.sid===before && !r.tube),
    ...ids.map(id=>g.routes.find(r=>r.sid===id && r.tube)),
    g.routes.find(r=>r.sid===after && !r.tube)]
  const chain=[], poly=[]
  let len=0
  for (let i=0;i<ways.length;i++) {
    const road=ways[i], line=road.path
    const a=i===0?max(2,line.len-165):0
    const b=i===ways.length-1?min(line.len-3,196):line.len
    const add=s=>{const p=line.at(s);poly.push(p.x,p.z)}
    if(!i) add(a)
    for(const s of line.ds) if(s>a && s<b) add(s)
    add(b)
    chain.push({a,start:len,end:len+b-a,road})
    len+=b-a
  }
  const path=new Path(poly), end=ways.at(-1)
  const offsets=chain.map(v=>v.road.w>=7 && v.road.w<9 ? -1.72 : 0)
  return { name, desc, path, len, mode:1, speed, aim:.17, tubeTrip:true,
    end:end.name && !/隧道/.test(end.name) ? end.name : name+'出口',
    speedAt(s) {return min(speed,7+Math.sqrt(max(0,len-s)*4.8))},
    at(s){
      s=clamp(s,0,len)
      const seg=chain.find(q=>q.end>=s)||chain.at(-1)
      const r=seg.road, t=s-seg.start+seg.a
      // Two-lane one-way tubes use the left through lane, clear of slip roads.
      const n=chain.indexOf(seg)
      let off=offsets[n]
      for (let i=1;i<chain.length;i++){
        const d=s-chain[i].start
        if(abs(d)>=28)continue
        const f=(d+28)/56
        off=mix(offsets[i-1],offsets[i],f*f*(3-2*f))
        break
      }
      const q=r.path.at(t)
      q.yaw=smoothHeading(path,s,13)
      q.x+=cos(q.yaw)*off
      q.z+=sin(q.yaw)*off
      q.y=(r.profile?r.roadY(t,q.x,q.z):level(q.x,q.z)+.2)+.011
      return q
    },
  }
}
function longDrives(g) {
  return [
    { ...driveBridge(g,12),desc:'从北岸跨过天兴洲，穿过双塔开往青山' },
    tubeTrip(g,'穿越东湖','沿湖底隧道一路向南，从团山路驶出',388433255,[388433255,388433250],388433257,21.5),
    tubeTrip(g,'长江隧道','大智路出发，从江底驶往武昌楚汉路',424860486,[264411350,104683962],131402807,16.6),
    tubeTrip(g,'公铁隧道','沿三阳路下潜，从 7 号线列车上方过江',629352646,[629739861,629739868,629352659],613410835,19.4),
    tubeTrip(g,'穿山过城','从复兴路出发，经黄鹤楼隧道穿过蛇山',1573725902,[978034078],1219110289,16.6)
  ]
}
export function journeys(g, buses = []) {
  const route = (name, desc, mode, pts, speed = 24, aim = 0.18, alt = 0) => {
    let path = smoothPath(pts)
    return {
      name,
      desc,
      mode,
      path,
      len: path.len,
      speed,
      aim,
      at(s) {
        let p = path.at(s)
        p.yaw = smoothHeading(path, s, mode >= 3 ? 132 : 27)
        p.y = mode === 2 ? 0.045 : alt + sin(s * 0.00087) * 25
        return p
      },
    }
  }
  const link=(name,from,to,course,back=false)=>{
    const a=g.ports[from], b=g.ports[to]
    const pts=back?Array.from({length:course.length/2},(_,i)=>course.slice(-2*(i+1),i?-2*i:undefined)).flat():course.slice()
    const lake=!a.type,speed=lake?6.84:8.17
    const p=a.point(0,a.L+28),q=b.point(0,b.L+28)
    const arr=[p.x,p.z,...pts,q.x,q.z]
    const t=route(name,'从'+a.name+'驶往'+b.name+' · V 切换甲板视角',2,arr,speed,.146)
    t.liner={from,to,lake,name}
    t.end=b.name
    t.speedAt=s=>min(speed,3+Math.sqrt(max(0,min(t.len-s,s))*1.253))
    return t
  }
  const cross=from=>link(from?'武中线返航':'武中线过江',from,1-from,ferry.slice(2,-2),!!from)
  const pair=(a,b,pts,name,rev)=>[link(name,a,b,pts),link(rev,b,a,pts,true)]
  // OSM ferry ways 625257445, 1217463214, 1289085560 and 1289085554.
  // Tie both ends to the outside of the pontoons. These are leisure rides.
  const yun=[-210,-345,-306,-409,-488,-538,-688,-681,-808,-765]
  const mei=[7878,-1844,7894,-1837,7912,-1824,7932,-1808,7955,-1780,7996,-1723,8033,-1666,
    8075,-1618,8120,-1577,8165,-1533,8195,-1491,8229,-1435,8276,-1362,8337,-1291,8409,-1221,
    8476,-1167,8542,-1100,8618,-1017,8674,-971,8744,-920,8810,-871,8882,-825,8957,-772,
    9017,-730,9072,-690,9125,-646,9188,-586,9246,-530,9316,-458,9395,-381,9465,-318,
    9546,-256,9619,-200,9681,-158,9753,-116,9831,-73,9919,-22,10015,41,10078,87,10156,149,
    10229,201,10281,229]
  const mo=[9598,-1911,9610,-1622,9735,-1158,10009,-959,10229,-856,10525,-717]
  const li=[8091,-3259,8329,-3140,8618,-2853,8969,-2286,9216,-1946,9423,-1924,9527,-1991]
  const walks = [
    ['户部巷', '户部巷过早', '从南往北，沿着早点铺散步'],
    ['樱花大道', '珞珈春色', '穿过花树，从樱花大道往老斋舍走'],
    ['江汉路', '江汉路逛街', '沿步行街一路走向江汉关'],
    ['黎黄陂路', '黎黄陂路散步', '从江边走进汉口里分'],
    ['昙华林', '昙华林慢行', '在武昌老城的坡道散步'],
    ['汉街', '楚河看街', '沿水边的步行街往西走'],
  ].flatMap(([way, name, desc]) => {
    const r = g.routes.filter((r) => r.k === 6 && r.name === way).sort((a, b) => b.path.len - a.path.len)[0]
    return r ? [stroll(g, r.path, name, desc)] : []
  })
  return [
    route('两江看桥', '从鹦鹉洲穿过长江大桥，驶向二桥', 2, river.slice(10, 36), 27, 0.17),
    cross(0),
    route('汉江入长江', '月湖桥、江汉桥、晴川桥和南岸嘴', 2, han.slice(24), 19, 0.21),
    route('东湖泛舟', '从听涛出发，环游郭郑湖', 2, lake, 23, 0.16),
    { ...driveBridge(g, 0), desc: '沿上层公路从汉阳开到武昌' },
    { ...driveBridge(g, 1, -1), desc: '从武昌开往汉阳，看橘红色悬索' },
    { ...driveBridge(g, 3), desc: '穿过红色拱门，从汉口驶入汉阳' },
    route(
      '龟蛇两山',
      '乘直升机环绕蛇山、龟山与两江交汇口',
      3,
      [
        -1448, 830, -889, 432, -191, 361, 359, 571, 1043, 754, 1442, 372, 1160, -150, 495, -278, -331, -701,
        -865, -1469, -1460, -1608, -2081, -1250, -2031, -636, -1378, -119, -834, -425, -227, -1434, 299,
        -2374,
      ],
      47,
      0.366,
      198,
    ),
    route(
      '飞越三镇',
      '从滨江天际线飞越汉口、汉阳、武昌到东湖',
      4,
      [
        4445, -8060, 2810, -6380, 1670, -4400, 305, -3286, -2313, -3368, -4080, -3936, -5374, -4749, -5640,
        -3179, -4303, -1550, -2667, -583, -1747, 968, -480, 1246, 1281, 595, 3410, -463, 5310, -1597, 7221,
        -1821, 9208, -1198, 11319, -480,
      ],
      96,
      0.43,
      519,
    ),
    ...walks,
    {
      ...route(
        '两江灯影',
        '从二桥驶过长江大桥，夜看鹦鹉洲',
        2,
        Array.from({ length: 13 }, (_, i) => river.slice(36 - i * 2, 38 - i * 2)).flat(),
        21,
        0.13,
      ),
      time: 2,
    },
    cross(1),
    ...buses,
    route(
      '南湖泛舟',
      '从狮子山下出发，看南湖半岛和北岸绿道，向西绕回南岸',
      2,
      [
        6085, 7372, 6152, 7155, 6490, 6825, 6951, 6653, 7178, 6413, 7004, 6170, 6637, 6070, 6330, 5941,
        5794, 5532, 5616, 5255, 5458, 5404, 5323, 5792, 5396, 6209, 5357, 6590, 5361, 6976, 5688, 7172,
        6078, 7351,
      ],
      16,
      0.145,
    ),
    stroll(
      g,
      g.routes.find((v) => v.sid === 98845192).path,
      '狮子山下散步',
      '沿华农北侧的南湖大道步道向西，经过临湖平台和柳林',
    ),
    stroll(
      g,
      g.routes.find((v) => v.sid === 1497401687).path,
      '南湖北岸散步',
      '沿南湖北路与湖水之间的红色步道往东看湖',
    ),
    ...longDrives(g),
    {...stroll(g,new Path([7206.5,466,7207,463,7208,459,7196.5,455.5,7197.5,452,
      7206,428,7236,437.5,7244.6,412.3,7293.5,428.5,7296.1,420.4,7298.9,419.6]),
      '凌波门看日出','从书香道下台阶，走过西侧栈桥到东湖水上的观景台。清晨最佳。'),speed:2.64,aim:.135},
    {...stroll(g,new Path([24,16,5.6,-4.57,-15.82,-22,-31.32,-39.58,-48.4,-52.34].flatMap(v=>schoolXY(axes[1],v))),
      '穿过樱园拱门','从樱花大道拾级而上，经过老斋舍的券拱和天井，走上樱顶看校史馆。'),speed:2.36,aim:-.113},
    jog(g,16252941),
    ...pair(8,2,yun,'江汉揽胜 · 去晴川','江汉揽胜 · 回武昌'),
    ...pair(5,11,mei,'听涛到梅园','梅园到行吟阁'),
    ...pair(12,6,mo,'湖光阁到磨山','磨山到湖光阁'),
    ...pair(13,12,li,'楚风园到湖心岛','湖光阁到楚风园'),
    {...stroll(g,new Path([-1036.5,-891.5,-1030,-901.5,-1025.5,-909.5,-1022,-915,-1012.5,-925,
      -1004,-938,-1001.5,-943,-994,-943.2,-985,-943.5,-974,-942.6,-966,-941.8,-961.21,-942.7,-957,-944.8,
      -953.674,-949.56,-952.644,-952.6,-952.796,-954.19,-954.071,-955.564,-955.86,-956.32,-957.25,-956.79,-959.54,-957.317]),
      '晴川园中行','穿过三楚胜境，从禹稷行宫前走到晴川阁石阶。'),speed:2.084,aim:-.103},
    {...stroll(g,new Path([386.55,-4236.26,390.915,-4241.126,393.25,-4243.75,396.61,-4247.51,
       400.616,-4251.983,404.1,-4255.79,406.7,-4258.592,410.115,-4262.34]),
      '走进大巴公','从兰陵路经过灯下拱廊，进入巴公房子的内院。'),speed:1.717,aim:-.075},
    ...greenways(g),
    ...gateStroll(g),
    opticLoop(Path,BASE),
    {...stroll(g,new Path([5951,1647,5946,1641,5968.5,1623,5984,1611.5,6005,1595,6016,1586,6034.5,1571]),
      '从汉林广场入校','沿着铺石中轴，从两列石灯间穿过武大牌坊。'),aim:-.119,speed:2.36},
  ]
}
