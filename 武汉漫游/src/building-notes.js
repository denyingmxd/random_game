// Keys are osmium area IDs. Rectangular wings, detailing and setbacks are
// interpretations inside those outlines. Only "reference" uses published heights.
const landmarks = new Map([
  [208901628, ['kaiwu', '中科开物大厦', 93.95, 'reference']],
  [42005011, ['readingTowers', '中南民族大学图书馆', 85, 'reference']],
  [41927975, ['wutLibrary', '武汉理工大学南湖校区图书馆', 33.2]],
  [2448030646, ['flyingClub', '南湖机场指挥中心旧址', 20.5]],
  [197685484, ['campusLibrary', '华中农业大学博物馆', 16.7]],
  [197685492, ['campusLibrary', '华中农业大学图书馆', 20.6]],
  [492299882, ['campusLibrary', '中南财经政法大学图书馆', 0, 'floors']],
  [2190167728, ['dream', '武商梦时代', 85.4, 'reference']],
  [2061711654, ['pagoda', '洪山宝塔', 44.1, 'height']],
  [2627584534, ['playhouse', '湖北剧院', 25]],
  [682720230, ['library', '湖北省图书馆', 35.7, 'floors']],
  [2436876284, ['ark', '张之洞与武汉博物馆', 31]],
  [977172410, ['expo', '武汉国际会展中心', 32]],
  [738890684, ['museum', '武汉博物馆', 16.7, 'floors']],
  [197930872, ['plaza', '武商亚贸广场', 0, 'floors']],
  [227639340, ['plaza', '群光广场', 41]],
  [612815066, ['plaza', '银泰创意城', 0, 'floors']],
  [1906851038, ['plaza', '武商 MALL', 54]],
  [2085212942, ['plaza', '武商世贸', 42]],
  [3154477188, ['plaza', '汉商银座', 34]],
])
const cloister = new Set([
  2990748766, 2990748792, 2990748794, 2990748796, 2990748802, 2990748822, 2990748832, 2990748834,
  2990748844, 2990748852, 2990748854, 2990748856, 2990748858, 2990748860,
])
const halls = new Map([
  [2990748766, ['地藏殿', 12.6]],
  [2990748832, ['纪念堂', 9.8]],
  [2990748834, ['八角石亭', 5.95]],
  [2061711658, ['万佛殿', 32]],
  [2061711660, ['玉佛殿', 15]],
  [2061711662, ['大雄宝殿', 22.6]],
  [2061711668, ['弥勒殿', 13.5]],
  [2061711674, ['宝通禅寺', 11.5]],
  [2061711670, ['钟楼', 12]],
  [2061711672, ['鼓楼', 12]],
  [2061664634, ['长春观', 10.6]],
  [2061664632, ['太清殿', 12.6]],
  [2061664608, ['王母殿', 11.4]],
  [2061664610, ['道藏阁', 15.4]],
  [2061664600, ['元辰殿', 9.3]],
  [2061664618, ['财神殿', 9.7]],
  [2061664630, ['七真殿', 9.2]],
])
export function fitLandmark(b) {
  const id = b.osm
  if (!id) return
  if(id===208899036){b.site='teaLane';b.label='珞珈山路沿街商铺';return}
  const info = landmarks.get(id)
  if (info) {
    b.site = info[0]
    b.label = info[1]
    b.h = info[2] || b.h
    b.heightType = info[3] || 'default'
    return
  }
  if (
    cloister.has(id) ||
    (id >= 2061711638 && id <= 2061711674) ||
    (id >= 2061664574 && id <= 2061664634)
  ) {
    b.site = id >= 2061711638 ? 'baotong' : 'changchun'
    const v = halls.get(id)
    b.label = v?.[0] || ''
    b.h =
      v?.[1] ||
      (b.heightType === 'model'
        ? Math.min(15, b.h)
        : Math.max(4.65, Math.min(9.2, (b.X - b.x + b.Z - b.z) * 0.28)))
    if ([2990748802, 2990748822, 2990748844, 2990748792, 2990748794].includes(id)) b.h = 4.82
    if (v || b.heightType !== 'model') b.heightType = 'default'
  }
}
export function underArk(b, x, z, r, y) {
  if (y > b.base + 6.2) return false
  const u = (x + 5033) * 0.813878456 + (z + 1320) * 0.5810351615
  const v = (z + 1320) * 0.813878456 - (x + 5033) * 0.5810351615
  return !(
    (Math.abs(u + 21) < 8 + r && Math.abs(v - 1) < 12 + r) ||
    (Math.abs(u - 17) < 7 + r && Math.abs(v + 2) < 10 + r)
  )
}
