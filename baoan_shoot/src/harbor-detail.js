import { T, canvas, canvasTexture, makeMaterial, V } from './kit.js'

export const sides = [-1, 1],
  warm = 0xffe4b6,
  pearl = 0xebe4da,
  white = 0xffffff,
  dark = 0x192331
const signs = {
  bay: ['欢 乐 港 湾', 'O H   B A Y', null, '#fff3d0'],
  bayGate: ['欢乐港湾', 'O H   B A Y', '#182535', '#ffdf95'],
  enter: ['↑   欢乐港湾', 'O H   B A Y   /   W A T E R F R O N T', '#14384a', '#ffedca'],
  return: ['↑   壹方城', 'U N I   W A L K   /   C I T Y', '#233146', '#d8faff'],
  eye: ['湾 区 之 光', 'B A Y   G L O R Y', null, '#fff0cb'],
  tickets: ['摩天轮  ·  售票处', 'TICKETS   /   BAY GLORY', '#243248', '#ffe0a1'],
  booking: ['现场购票', 'B O X   O F F I C E', '#133548', '#a6eafa'],
  pickup: ['自助取票', 'P I C K U P', '#133548', '#a6eafa'],
  info: ['游客须知', 'G U E S T   I N F O', '#21384a', '#ffdda2'],
  boarding: ['登舱口    ↑', 'BOARDING   /   01 – 28', '#da9b65', '#191e2a'],
  exit: ['出口   →', 'EXIT   /   PROMENADE', '#274144', '#b9f8e1'],
  show: ['光 影 水 秀', 'F O U N T A I N    S H O W', '#14384a', '#b3edff'],
  venue: ['滨海演艺中心', 'P E R F O R M I N G   A R T S', null, '#fff0bd'],
  theatre: ['湾区艺廊', 'B A Y    A R T S   /   G A L L E R Y', '#182333', '#ffe8c7'],
  stage: ['潮 汐 之 夜', 'T I D E S   ·   L I V E', '#272b47', '#f9d99c'],
  prom: ['海滨步道', 'B A Y   W A L K', '#1b3843', '#cbf9ef'],
  west: ['演艺中心    →', 'PERFORMING ARTS', '#183f47', '#ddf2ec'],
  east: ['←    湾区之光', 'BAY GLORY', '#183f47', '#ddf2ec'],
  westReverse: ['←    演艺中心', 'PERFORMING ARTS', '#183f47', '#ddf2ec'],
  eastReverse: ['湾区之光    →', 'BAY GLORY', '#183f47', '#ddf2ec'],
  market: ['港湾美食街', 'H A R B O U R    M A R K E T', '#4a2820', '#ffd39b'],
  food0: ['沙井鲜蚝', 'O Y S T E R   B A R', '#752c27', '#ffdf9c'],
  food1: ['海盐茶铺', 'S E A   S A L T   T E A', '#254539', '#ffd89b'],
  food2: ['潮汐冰室', 'T I D A L    C A F É', '#173b50', '#adefff'],
  food3: ['深夜烧物', 'S U M I   /   G R I L L', '#541f22', '#ffb373'],
  food4: ['艇仔粥', 'P O R R I D G E', '#812e22', '#ffe5b8'],
  food5: ['榕树下', 'B A N Y A N   ·   C O F F E E', '#1b302d', '#f1d9ac'],
  food6: ['岭南糖水', 'S W E E T   S O U P', '#6a363c', '#ffe4aa'],
  food7: ['南头渔港', 'S E A F O O D   K I T C H E N', '#143448', '#80e8ff'],
  open: ['营业中', 'O P E N', '#152825', '#87ffcf'],
  menu0: ['生蚝  18     炭烤虾  28', '烤鱿鱼   16      鲜贝   25', '#3b2623', '#ffdcaf'],
  menu1: ['柠檬茶  12     拿铁  19', '椰青   18      奶茶   15', '#1b302d', '#d5f7dd'],
  menu2: ['杨枝甘露  20     双皮奶  16', '姜撞奶   13      芒果冰   19', '#492e32', '#ffe4c3'],
  menu3: ['鸡肉串  12     牛舌  25', '炙烤秋刀鱼   28      玉米笋   9', '#4a201b', '#ffcb99'],
  menu4: ['艇仔粥  16     海鲜粥  23', '牛肉肠粉   14      油条   6', '#482522', '#ffd69f'],
  menu5: ['冰美式  15     生椰拿铁  21', '手冲   29      燕麦拿铁   23', '#1d3733', '#deffdc'],
  menu6: ['柠蜜苏打  16     咖椰多士  19', '港式奶茶   14      红豆冰   17', '#173b50', '#adefff'],
  menu7: ['白灼虾  38     渔港炒粉  21', '椒盐鱿鱼   36      什锦海鲜   49', '#183a43', '#ebe6cb'],
  cafe: ['潮 沫', 'F O A M   C O F F E E', '#233236', '#fce9c7'],
  tide: ['风 与 浪', 'W A V E   S T U D I O', '#171f35', '#c1f2ff'],
  deck: ['海边小站', 'S E A S I D E   /   P I E R', '#312522', '#ffe5b3'],
  music: ['沿 岸 声 场', 'S O U N D   P I E R', '#2b1c33', '#ffacdd'],
  parking: ['P   临时停车', 'DROP-OFF   /   15 MIN', '#1d4793', '#e0f6ff'],
  help: ['游客服务中心', 'I N F O R M A T I O N', '#20333d', '#f4f0df'],
}
let atlas
const tiles = new Map()
function makeSigns() {
  const cols = 4,
    rows = Math.ceil(Object.keys(signs).length / cols),
    w = 512,
    h = 128
  const c = canvas(cols * w, rows * h)
  for (const [i, [name, [main, sub, bg, fg]]] of Object.entries(signs).entries()) {
    const x = (i % cols) * w,
      y = Math.floor(i / cols) * h
    c.save()
    c.translate(x, y)
    if (bg) {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      c.strokeStyle = fg
      c.globalAlpha = 0.54
      c.lineWidth = 1.7
      c.strokeRect(7, 6, w - 14, h - 12)
      c.globalAlpha = 1
    }
    c.shadowColor = fg
    c.shadowBlur = bg ? 5 : 0
    c.fillStyle = fg
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '800 ' + (bg ? 61 : 75) + 'px "Microsoft YaHei",sans-serif'
    c.fillText(main, w / 2, 48, w - 33)
    c.shadowBlur = 0
    c.font = '600 22px Arial,"Microsoft YaHei",sans-serif'
    c.fillText(sub, w / 2, 99, w - 38)
    c.restore()
    tiles.set(name, [
      (x + 2) / (w * cols),
      1 - (y + h - 2) / (h * rows),
      (w - 4) / (w * cols),
      (h - 4) / (h * rows),
    ])
  }
  return makeMaterial({ map: canvasTexture(c), vertexColors: true, alphaTest: 0.18 })
}
export function label(k, id, x, y, z, w, h, angle = 0, col = white) {
  if (!atlas) atlas = makeSigns()
  const rect = tiles.get(id)
  if (!rect) throw Error('Unknown waterfront sign ' + id)
  k.plane(x, y, z, w, h, col, atlas, angle, 0, rect)
}
export function tube(k, points, radius, color, material = 'solid', steps = 16, segments = 5, closed = false) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => V(...p)),
    closed
  )
  k.mesh(new T.TubeGeometry(curve, steps, radius, segments, closed), 0, 0, 0, color, material)
}
export function surface(k, rows, col, mat = 'solid', reverse = false) {
  const pos = [],
    uv = [],
    idx = []
  const cols = rows[0].length
  for (let y = 0; y < rows.length; y++)
    for (let x = 0; x < cols; x++) {
      pos.push(...rows[y][x])
      uv.push(x / (cols - 1), y / (rows.length - 1))
      if (!x || !y) continue
      const i = y * cols + x,
        a = i - cols - 1,
        b = i - cols,
        c = i - 1
      if (reverse) idx.push(a, c, b, b, c, i)
      else idx.push(a, b, c, b, i, c)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  k.mesh(g, 0, 0, 0, col, mat)
}
export function localPoint(x, z, angle, u, v) {
  return [x + u * Math.cos(angle) + v * Math.sin(angle), z - u * Math.sin(angle) + v * Math.cos(angle)]
}
export function fineDetails(k, parent, street, name) {
  const batch = k.build(parent)
  batch.name = name
  batch.userData.noProbe = true
  street.reflectionOmissions.push(batch)
  return batch
}
