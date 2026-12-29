// Locations are game-space metres, not survey coordinates. The simulation,
// minimap, wayfinding, car nav and camera all read the same description.
const district = ([x, z, name, road = name]) => ({ x, z, name, road })
const stop = ([x, z, name, yaw, face]) => ({ x, z, name, yaw, face })
const road = ([x1, z1, x2, z2, w, name]) => ({ x1, z1, x2, z2, w, name })
const tag = ([x, z, name]) => ({ x, z, name })
const art = ([x, z, name, dx, dz]) => ({ x, z, name, dx, dz })
const bay = {
  id: 'baoan',
  short: '宝安中心',
  name: '壹方城 · 欢乐港湾',
  english: "BAO'AN / WATERFRONT",
  code: '01',
  activity: {
    x: 73.29,
    z: 212.99,
    y: 0,
    kind: 'wheel',
    radius: 3.9,
    name: '乘坐摩天轮',
    area: '欢乐港湾',
    tip: '到摩天轮正面售票口，按 E 登上观景舱。',
  },
  job: {
    id: 'flight',
    kind: 'job',
    x: 128,
    y: 0,
    z: 20.55,
    radius: 4,
    aisle: 2.01,
    depth: 9.05,
    yaw: 0,
    pitch: 0.143,
    name: '影石体验店',
    area: '新湖路东段',
    title: '影石 · 失控试飞',
    action: '摧毁故障无人机',
    tip: '前往新湖路的影石体验店，在门前按 E 处置故障无人机。',
    arena: { x: 128, z: 29, name: '影石试飞区' },
  },
  title: '滨海封锁',
  time: '20:47',
  station: '壹方城广场',
  bounds: { minX: -157, maxX: 157, minZ: -142, maxZ: 270 },
  home: { x: -3.3, z: 34.5, y: 0, yaw: 0, pitch: 0.055 },
  cars: [
    { x: 3.6, z: 31.6, a: Math.PI / 2 },
    { x: -85.3, z: 8, a: Math.PI },
    { x: 60, z: 178, a: -Math.PI / 2 },
  ],
  targets: [
    [0, 0, '壹方城广场'],
    [-74, 18, '宝安中心站'],
    [-38, 194, '港湾美食街'],
    [13, 216, '欢乐港湾'],
  ].map(district),
  stops: [
    [-62, 10, '宝安中心站', 1.82, 1],
    [-9, 176, '欢乐港湾站', -2.19, -1],
  ].map(stop),
  roads: [
    [-78, -141, -78, 171, 20.6, '创业一路'],
    [82, -141, 82, 171, 20.6, '兴华一路'],
    [-156, -108, 156, -108, 18.2, '海秀路'],
    [-156, 26, 156, 26, 22.4, '新湖路'],
    [-156, 110, 156, 110, 18.2, '中心路'],
    [-156, 162, 156, 162, 16, '滨海大道'],
  ].map(road),
  districts: [
    [0, 0, '壹方城广场', '新湖路'],
    [-77, 22, '宝安中心站', '创业一路'],
    [89, -32, '东侧商业街', '兴华一路'],
    [128, 18, '影石体验店', '新湖路东段'],
    [4, -108, '海秀路街口', '海秀路'],
    [-18, 82, '滨海绿廊', '中心路'],
    [0, 142, '滨海廊桥', '滨海大道'],
    [-40, 192, '港湾美食街', '港湾食集'],
    [68, 188, '东岸商街', '东岸步道'],
    [13, 218, '欢乐港湾', '水秀广场'],
    [76, 233, '湾区之光', '摩天轮广场'],
    [-106, 221, '滨海演艺中心', '西岸步道'],
    [2, 263, '海风栈道', '亲海步道'],
  ].map(district),
  labels: [
    [-6, -58, '壹方城'],
    [-108, 4, '宝安中心站'],
    [103, -55, '商业街'],
    [0, 67, '滨海绿廊'],
    [18, 137, '滨海廊桥'],
    [-62, 187, '美食街'],
    [87, 188, '东岸商街'],
    [-111, 221, '演艺中心'],
    [10, 232, '欢乐港湾'],
    [86, 242, '湾区之光'],
  ].map(tag),
  sights: [
    [-8, 10, '壹方城灯幕', 0, -39],
    [0, -51, '流光中庭', 2, -77],
    [-12, 94, '滨海拱廊', 0, 137],
    [-35, 183, '港湾食集', -47, 194],
    [-6, 210, '湾区之光', 73, 229],
    [4, 254, '海风栈道', -82, 265],
  ].map(art),
}
const campus = {
  id: 'campus',
  short: '港中深',
  name: '香港中文大学（深圳）',
  english: 'CUHK-SHENZHEN',
  code: '02',
  activity: {
    x: 81.31,
    z: -132,
    y: 0,
    kind: 'hoops',
    radius: 5.35,
    name: '十球挑战',
    area: '上园球场',
    tip: '从球场南侧进场，在西南角篮架附近按 E 投篮。',
  },
  job: {
    id: 'exam',
    kind: 'job',
    x: -65,
    y: 0,
    z: 130.55,
    radius: 3.5,
    aisle: 1.19,
    depth: 6.45,
    yaw: Math.PI,
    pitch: 0.075,
    name: '教学楼 B · 101',
    area: '下园 · 教学楼 B',
    title: '计算机视觉小考',
    action: '参加小考',
    tip: '前往下园教学楼 B，在 101 考场前按 E 答题。',
  },
  title: '山林回声',
  time: '18:36',
  station: '下园 · 图书馆',
  bounds: { minX: -190, maxX: 190, minZ: -245, maxZ: 215 },
  home: { x: -3.3, z: 115.5, y: 0, yaw: 0, pitch: 0.055 },
  cars: [
    { x: 3.6, z: 117.6, a: Math.PI / 2 },
    { x: -57.6, z: 24, a: 0 },
    { x: 56.45, z: -121, a: Math.PI },
  ],
  targets: [
    [0, 88, '下园中轴草坪'],
    [-109, 55, '下园田径场'],
    [-3, -125, '上园书院广场'],
    [105, -152, '上园球场'],
  ].map(district),
  stops: [
    [-78, 99, '下园站', -0.55, -1],
    [-38, -106, '上园站', 1.05, -1],
  ].map(stop),
  roads: [
    [-151, 112, 151, 112, 15, '林荫大道'],
    [-151, 179, 151, 179, 14, '大学道'],
    [-151, 3, -151, 179, 13, '田径场西路'],
    [151, 3, 151, 179, 13, '行政楼东路'],
    [-151, 3, 151, 3, 13, '下园北路'],
    [-63, -93, -63, 112, 14, '环湖西路'],
    [63, -93, 63, 112, 14, '中园东路'],
    [-151, -93, 151, -93, 14, '书院大道'],
    [-151, -205, 151, -205, 14, '上园北路'],
    [-151, -205, -151, -93, 13, '上园西路'],
    [151, -205, 151, -93, 13, '上园东路'],
    [63, -205, 63, -93, 14, '上园体育路'],
    [-63, -205, -63, -93, 14, '学勤路'],
  ].map(road),
  districts: [
    [0, 49, '大学图书馆', '下园 · 图书馆'],
    [-109, 55, '大学田径场', '下园 · 运动区'],
    [0, 98, '中轴草坪', '下园 · 林荫大道'],
    [101, 62, '行政楼', '下园 · 行政楼'],
    [-86, 148, '教学楼', '下园 · 教学区'],
    [-65, 132, '教学楼 B', '下园 · 教学区'],
    [74, 153, '学生中心', '下园 · 学生中心'],
    [0, 190, '南门', '下园 · 大学道'],
    [-116, -42, '湖畔步道', '中园 · 环湖西路'],
    [0, -35, '山林长廊', '中园 · 林间道'],
    [108, -48, '大学体育馆', '中园 · 体育路'],
    [-99, -138, '思廷书院', '上园 · 书院大道'],
    [0, -119, '书院广场', '上园 · 书院大道'],
    [0, -170, '学勤书院', '上园 · 学勤路'],
    [-105, -191, '祥波书院', '上园 · 祥波书院'],
    [106, -149, '上园球场', '上园 · 体育路'],
    [86, -223, '厚含书院', '上园 · 上园北路'],
  ].map(district),
  labels: [
    [0, 40, '大学图书馆'],
    [97, 57, '行政楼'],
    [-107, 55, '田径场'],
    [0, 101, '中轴草坪'],
    [-105, 147, '教学区'],
    [96, 145, '学生中心'],
    [0, 182, '下园 · 南门'],
    [-122, -44, '湖畔步道'],
    [0, -41, '中园'],
    [113, -47, '体育馆'],
    [-108, -170, '祥波书院'],
    [-110, -125, '思廷书院'],
    [3, -169, '学勤书院'],
    [0, -124, '书院广场'],
    [109, -145, '球场'],
    [0, -222, '上园'],
  ].map(tag),
  sights: [
    [-14, 83, '图书馆倒影', 0, 44],
    [72, 96, '行政楼双幅', 100, 57],
    [-102, 93, '环形跑道', -143, 54],
    [-76, -31, '山湖落日', -148, -55],
    [0, -117, '学勤书院', 0, -142],
    [91, -113, '上园球场', 118, -168],
  ].map(art),
  race: [
    [24, 112, '林荫大道 · 起点', 'start'],
    [63, 112, '左转 · 中园东路', 'left'],
    [63, 5, '中园东路 · 直行', 'straight'],
    [63, -93, '右转 · 书院大道', 'right'],
    [151, -93, '左转 · 上园东路', 'left'],
    [151, -205, '左转 · 上园北路', 'left'],
    [1, -205, '上园北路 · 直行', 'straight'],
    [-151, -205, '左转 · 上园西路', 'left'],
    [-151, -93, '左转 · 书院大道', 'left'],
    [-63, -93, '右转 · 环湖西路', 'right'],
    [-63, 3, '环湖西路 · 直行', 'straight'],
    [-63, 112, '左转 · 林荫大道', 'left'],
    [24, 112, '林荫大道 · 终点', 'finish'],
  ],
}
export const maps = { baoan: bay, campus }
export const mapFor = (id) => (id === 'campus' ? campus : bay)
export const roadContains = (r, x, z, pad = 0) =>
  x >= Math.min(r.x1, r.x2) - r.w * 0.5 - pad &&
  x <= Math.max(r.x1, r.x2) + r.w * 0.5 + pad &&
  z >= Math.min(r.z1, r.z2) - r.w * 0.5 - pad &&
  z <= Math.max(r.z1, r.z2) + r.w * 0.5 + pad
// Match the street marker as well as the walkable aisle behind it.
export function inJobArea(job, p) {
  if (!job || p.y > 1.25) return false
  const x = p.x - job.x,
    z = p.z - job.z
  const depth = -z * Math.cos(job.yaw)
  return (
    x * x + z * z <= job.radius * job.radius || (depth >= 0 && depth <= job.depth && Math.abs(x) <= job.aisle)
  )
}
export function districtFor(map, p) {
  if (map.id === 'baoan' && p.z < -23.8 && p.z > -89.1 && Math.abs(p.x) < 20.7)
    return { name: '壹方城中庭', road: '壹方城 · 1F' }
  let nearest = map.districts[0],
    dist = Infinity
  for (const item of map.districts) {
    const d = (item.x - p.x) ** 2 + (item.z - p.z) ** 2
    if (d < dist) {
      nearest = item
      dist = d
    }
  }
  const road = map.roads.find((r) => roadContains(r, p.x, p.z))
  return road ? { ...nearest, road: road.name } : nearest
}
