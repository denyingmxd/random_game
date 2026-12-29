import { Batch, M, tint } from './mesh.js'
import {
  PI,
  TAU,
  cos,
  sin,
  abs,
  min,
  max,
  angle,
  delta,
  level,
  noise,
  rnd,
  hypot,
  clamp,
  round,
  floor,
  project,
  mix,
} from './geo.js'
import { tileWork } from './urban.js'
const brick = 0xeddbca,
  stone = 0xddccb1,
  wheat = 0xf5dab0,
  wood = 0x59342b,
  red = 0xa63621,
  gold = 0xfbbb51,
  dark = 0x283f42
const menus = [
  [
    '热 干 面',
    '老 通 城 豆 皮',
    '糊 汤 粉',
    '四 季 汤 包',
    '面 窝',
    '鲜 鱼 糊 汤',
    '三 鲜 烧 麦',
    '米 酒 糊',
    '武 昌 鱼',
    '藕 汤 馆',
    '豆 丝',
    '鸭 脖',
    '糯 米 鸡',
    '汽 水 包',
    '炸 藕 夹',
    '油 饼 包 烧 麦',
    '牛 肉 粉',
    '桂 花 米 酒',
    '三 鲜 豆 皮',
    '糯 米 包 油 条',
  ],
  [
    '江城书局',
    '旧时光照相馆',
    '云里茶室',
    '知音小馆',
    '远行箱包',
    '江汉钟表',
    '山河药房',
    '邮局',
    '长江电影院',
    '里分衣铺',
    '武汉礼物',
    '江汉百货',
    '巷里面包房',
    '武汉美术',
    '桥边咖啡',
    '胶片相馆',
    '钢笔与纸',
    '中山眼镜',
    '珞珈百货',
    '汉口裁缝',
  ],
  [
    '森林咖啡',
    '时光书店',
    '陶艺手作',
    '油画工作室',
    '花与叶',
    '山里茶馆',
    '楚天书画',
    '山坡面包店',
    '向阳花店',
    '小院民宿',
    '老物件',
    '江城邮局',
    '三镇明信片',
    '昙华书社',
    '巷口小馆',
    '唱片屋',
    '春日咖啡',
    '江城文创',
    '听风茶馆',
    '梧桐旅舍',
  ],
  [
    '汉街茶室',
    '湖畔书屋',
    '楚风礼物',
    '雪松咖啡',
    '小满花店',
    '楚河小馆',
    '湖北美术',
    '湖光饭店',
    '楚天香',
    '山与水',
    '长江手作',
    '鲜果铺',
    '影像空间',
    '行旅',
    '食在江城',
    '汉绣',
    '光影书局',
    '滑板公园',
    '湖边猫舍',
    '青年旅社',
  ],
]
const colors = [
  ['#8d2213', '#ffe4a3'],
  ['#212e2b', '#f4e4ab'],
  ['#194347', '#f6dfb2'],
  ['#ecdfc2', '#443223'],
  ['#4c3529', '#ffe7a4'],
]
export function storeSigns(r) {
  if (r.storeSigns) return r.storeSigns
  r.storeSigns = menus.map((group, j) =>
    group.map((label, i) => {
      const [bg, fg] = colors[(i * 17 + j * 2) % 5]
      return r.signs.get(label, bg, fg, j === 0 ? 'old' : j === 2 ? 'serif' : 'board')
    }),
  )
  return r.storeSigns
}
export function lantern(b, x, y, z, scale = 1) {
  b.cyl(x, y + 0.37 * scale, z, 0.018, 0.44 * scale, 0x41271a, 5)
  b.cyl(x, y, z, 0.266 * scale, 0.547 * scale, 0xd02615, 9, 20, 0.265 * scale)
  b.cyl(x, y - 0.267 * scale, z, 0.162 * scale, 0.104 * scale, gold, 9, 20)
  b.cyl(x, y + 0.267 * scale, z, 0.172 * scale, 0.087 * scale, gold, 9, 20)
  b.cyl(x, y - 0.486 * scale, z, 0.035 * scale, 0.342 * scale, 0xf18d16, 6, 20, 0.081 * scale)
}
export function lightPole(b, x, y, z, height = 6.25, classic = false, side = 1) {
  const color = classic ? 0x273c3d : 0x6a7d80
  b.cyl(x, y + 0.38, z, 0.16, 0.761, color, 7, 21, 0.135)
  b.cyl(x, y + height * 0.5, z, 0.099, height, color, 6, 21, 0.059)
  if (classic) {
    b.cyl(x, y + height - 0.32, z, 0.149, 0.4, color, 6, 21, 0.237)
    b.cyl(x, y + height + 0.149, z, 0.21, 0.54, 0xffe6a8, 6, 25, 0.319)
    b.cyl(x, y + height + 0.515, z, 0.406, 0.267, color, 6, 0, 0.081)
    b.cyl(x, y + height + 0.721, z, 0.05, 0.204, color, 6, 21, 0.029)
  } else {
    b.beam([x, y + height * 0.88, z], [x + side * 1.86, y + height, z], 0.065, color)
    b.box(x + side * 2.24, y + height, z, 1.222, 0.147, 0.416, 0x75888e)
    b.box(x + side * 2.24, y + height - 0.087, z, 1.096, 0.081, 0.377, 0xffdf99, 25)
  }
}
export function bench(b, x, y, z, t = 0) {
  const c = cos(t),
    s = sin(t)
  for (let u of [-1, 1]) {
    b.box(x + c * u * 0.784, y + 0.26, z + s * u * 0.784, 0.1, 0.52, 0.513, dark, 0, t)
    b.box(
      x + c * u * 0.784 + s * 0.218,
      y + 0.621,
      z + s * u * 0.784 - c * 0.218,
      0.091,
      0.73,
      0.069,
      dark,
      0,
      t,
    )
  }
  for (let j = -2; j <= 2; j++)
    b.box(x - s * j * 0.102, y + 0.493, z + c * j * 0.102, 2.04, 0.051, 0.087, 0xad6e3b, 0, t)
  for (let k = 0; k < 3; k++)
    b.box(x + s * 0.221, y + 0.67 + k * 0.118, z - c * 0.221, 2.04, 0.1, 0.061, 0xa96735, 0, t)
}
export function pot(b, x, y, z, l = 1.43) {
  b.box(x, y + 0.237, z, l, 0.446, 0.876, 0x997861, 23)
  b.box(x, y + 0.462, z, l + 0.075, 0.074, 0.927, 0xd1c3a3)
  b.box(x, y + 0.55, z, l - 0.098, 0.218, 0.79, 0x407732)
  for (let i = 0; i < 4; i++)
    b.ball(x + (i - 1.5) * l * 0.206, y + 0.667, z, 0.31, 0.173, 0.351, i === 1 ? 0xbd5365 : 0x438337, 5, 3)
}
function kiosk(b, x, y, z, u, c) {
  b.box(x, y + 0.535, z, 1.713, 1.012, 0.948, wood)
  b.wall(x, y + 0.555, z + 0.482, 1.588, 0.723, 0xffffff, 13, 0, u)
  b.box(x, y + 1.122, z, 1.782, 0.108, 1.034, stone)
  for (let i of [-1, 1]) b.cyl(x + i * 0.774, y + 1.756, z - 0.22, 0.029, 1.372, dark, 6)
  for (let i = -4; i <= 4; i++) b.box(x + i * 0.225, y + 2.42, z, 0.222, 0.135, 1.366, i % 2 ? c : 0xf4c88c)
  b.cyl(x - 0.433, y + 1.374, z, 0.273, 0.397, 0xcdbe98, 9)
  b.cyl(x - 0.433, y + 1.58, z, 0.292, 0.07, 0xd7a954, 9)
  for (let i = 0; i < 3; i++) b.cyl(x + i * 0.221, y + 1.301, z, 0.106, 0.269, 0xe2dfc9, 6)
}
function awning(b, w, col, l, h = 3.448) {
  for (let j = 0; j < 12; j++) {
    let a = (j * w) / 12 - w * 0.5,
      v = a + w / 12,
      c = j % 2 ? col : tint(col, 0.76)
    b.face([a, h - 0.434, l], [v, h - 0.434, l], [v, h, 0], [a, h, 0], c)
    b.face([a, h - 0.618, l], [v, h - 0.618, l], [v, h - 0.434, l], [a, h - 0.434, l], c)
  }
}
function shop(b, v) {
  const { u, x, z, w, rot, depth: d, kind: k, j, sg, random, top, style, sign } = v
  const y = level(x, z)
  b.origin(x, y, z, rot)
  let w2 = w / 2,
    front = k === 0 ? 0.214 : 1.084
  let wall = style % 3 === 0 ? 0xf2dcc2 : style % 3 === 1 ? 0xfff7ec : 0xe4dcd0
  if (v.fill) {
    b.box(0, 1.452, -d * 0.5, w, 5.97, d, 0x614539, 23)
    if (k === 0) {
      b.box(0, 6.481, -d * 0.496, w, 4.16, d, 0xf1e5cb, 23)
      b.box(0, 6.579, 0.035, w * 0.916, 2.366, 0.082, 0x382721, 19)
      for (let i = -6; i <= 6; i++) b.box(i * w * 0.0713, 6.621, 0.13, 0.118, 2.77, 0.213, wood)
      for (let h of [5.153, 6.032, 7.659, 8.144]) b.box(0, h, 0.131, w, 0.157, 0.228, wood)
      const peak = 9.142 + d * 0.221
      b.face(
        [-w2, 8.39, 0.635],
        [w2, 8.39, 0.635],
        [w2, peak, -d / 2],
        [-w2, peak, -d / 2],
        0x33393f,
        17,
        w,
        d * 0.612,
      )
      b.face(
        [w2, 8.39, -d - 0.327],
        [-w2, 8.39, -d - 0.327],
        [-w2, peak, -d / 2],
        [w2, peak, -d / 2],
        0x384146,
        17,
        w,
        d * 0.614,
      )
      b.box(0, peak, -d / 2, w + 0.247, 0.277, 0.326, 0x30404a)
      for (let l of [-1, 1]) {
        b.tri([l * w2, 8.382, 0], [l * w2, 8.382, -d], [l * w2, peak, -d * 0.5], stone)
        b.box(w2 * l, 4, 0.061, 0.269, 8.34, 0.313, wood)
      }
    } else {
      const body = style % 7 === 2 ? 0xdeb9aa : wall
      b.box(0, top * 0.5 + 2.362, -d / 2, w, top - 4.528, d, body, k === 3 && style % 4 === 0 ? 10 : 7)
      for (let h of [4.511, top, top + 0.538]) b.box(0, h, -d / 2, w + 0.32, 0.367, d + 0.51, stone)
      for (let l of [-1, 1]) b.box((w2 - 0.211) * l, top * 0.5, 0.068, 0.426, top + 0.734, 0.34, 0xe8d5b6)
      b.box(0, top + 0.826, -d / 2, w, 0.29, d, 0x817364)
      if (style % 2 === 0 && d > 4) {
        b.box(0, top + 1.563, -d * 0.455, w * 0.46, 1.953, d * 0.44, 0x82766c, 23)
        b.box(0, top + 2.561, -d * 0.455, w * 0.53, 0.166, d * 0.509, 0x425055)
      }
    }
  }
  const columns = w < 6.8 ? 2 : 3,
    uv = [0.002, 0.002, columns / 3 - 0.003, 0.996]
  b.wall(0, 1.804, 0.126, w - 0.21, 3.564, 0xffffff, k === 0 || style % 4 === 0 ? 11 : 12, 0, uv)
  b.box(0, 4.021, 0.151, w, 1.092, 0.388, k === 0 ? wood : stone)
  b.wall(0, 4.035, 0.364, min(w * 0.87, 6.33), 0.912, 0xffffff, 13, 0, sign)
  for (let l of [-1, 1]) b.box(l * (w2 - 0.15), 1.871, 0.154, 0.26, 3.884, 0.376, k === 0 ? wood : stone)
  b.box(0, 0.14, 0.377, w, 0.21, 0.894, 0xb9ad99)
  if (k === 0) {
    b.face(
      [-w2, 4.516, 0.959],
      [w2, 4.516, 0.959],
      [w2, 4.964, 0.042],
      [-w2, 4.964, 0.042],
      0x353c45,
      17,
      w,
      1.03,
    )
    b.box(0, 4.413, 0.938, w, 0.144, 0.176, wood)
    for (let l of [-1, 1]) {
      lantern(b, (w2 - 0.664) * l, 3.727, 0.896, 1.171)
      b.box((w2 - 0.179) * l, 1.821, 0.371, 0.178, 2.598, 0.033, 0xa62114)
    }
    if (style % 3 === 0) kiosk(b, -w * 0.214, 0.23, 1.054, sign, 0xab3e21)
  } else {
    if (style % 3 !== 1) awning(b, w - 0.335, [0x1d5e59, 0x982f20, 0xbb874d, 0x25384a][style % 4], 1.42)
    if (style % 5 === 0) pot(b, w * 0.229, 0.25, 0.917)
    if (style % 6 === 1) bench(b, -w * 0.151, 0.17, 1.09)
    if (k === 2 || style % 4 === 0) {
      b.box(w2 - 0.53, 3.685, 1.103, 0.077, 0.079, 1.83, dark)
      for (let s of [-1, 1])
        b.wall(w2 - 0.53 + s * 0.037, 3.16, 1.355, 1.374, 0.83, 0xffffff, 13, (-s * PI) / 2, sign)
    }
  }
  if (k === 2 && style % 2 === 1) {
    const H = 5.632
    b.box(0, H, 0.723, 3.344, 0.203, 1.373, stone)
    b.box(0, H + 1.071, 1.351, 3.389, 0.06, 0.081, dark)
    for (let i = -7; i <= 7; i++) b.box(i * 0.226, H + 0.54, 1.346, 0.033, 1.065, 0.033, dark)
    pot(b, 0.674, H + 0.156, 0.77, 0.882)
  }
  b.origin()
}
function shopLane(r, g, route, kind, out, trim) {
  let random = rnd(route.idx + 621338),
    path = route.path,
    sg = storeSigns(r),
    k = kind
  let station = k === 0 ? 6.428 : k === 2 ? 9.833 : 11.251,
    walk = route.w * 0.5
  const sideDist = walk + [0.51, 1.213, 1.613, 1.618][k]
  for (let d of [-1, 1]) {
    for (let j = 0, s = 2.5; s < path.len - 5.5; j++) {
      let w = min(path.len - 1.743 - s, station * (0.843 + random() * 0.376))
      let mid = s + w * 0.5
      s += w + 0.126
      let q = path.at(mid, d * sideDist),
        a = path.at(mid - w * 0.448, d * sideDist),
        b = path.at(mid + w * 0.448, d * sideDist)
      if (abs(delta(a.yaw, b.yaw)) > 0.61) continue
      const t = angle(b.x - a.x, b.z - a.z) - PI / 2 + (d > 0 ? PI : 0)
      let away = 0,
        maxDepth = k === 0 ? 8.564 : 10.737
      let block = false
      for (let at of [q, a, b]) {
        if (g.wet(at.x, at.z)) {
          block = true
          break
        }
        for (let h of g.rg.point(at.x, at.z)) {
          if (h.r.idx === route.idx || h.r.k > 6 || h.r.f & 8 || h.r.name === route.name) continue
          let v = project(at.x, at.z, h.x, h.z, h.X, h.Z)
          if (v.d < h.r.w * 0.5 + 1.2) {
            block = true
            break
          }
        }
      }
      // Keep the mapped brick mansions and their setback visible.
      if(route.name==='黎黄陂路'&&q.x>402&&q.x<541)continue
      if (block) continue
      while (away < maxDepth) {
        const V = path.at(mid, d * (sideDist + away))
        if (g.collision(V.x, V.z, 0.748) || g.wet(V.x, V.z)) break
        away += 1.6
      }
      let fill = away > 2.9
      if (!fill) {
        let p = path.at(mid, d * (sideDist - 1))
        if (g.collision(p.x, p.z, 0.24)) continue
        q = p
        away = 0.54
      }
      const depth = clamp(away, 1.24, maxDepth),
        h = k === 0 ? 9.36 : (k === 2 ? 2 : k === 1 ? 3 : 2) * 3.9 + 4.51 + floor(random() * 2.493) * 3.9
      const x = q.x,
        z = q.z,
        style = floor(random() * 148)
      const sign = sg[k][(j * 7 + route.idx + (d === 1 ? 4 : 10)) % sg[k].length]
      if (fill) {
        const X = x + (sin(t) * depth) / 2,
          Z = z - (cos(t) * depth) / 2
        g.solidRect(X, Z, w - 0.08, depth, h + level(x, z), t)
      }
      out.push({ x, z, w, rot: t, depth, top: h, kind: k, style, sign, fill })
    }
  }
  // Street lights, pennants and seating. Keep a continuous clear strip along the route centre.
  for (let j = 0, s = 11; s < path.len - 4; s += k === 0 ? 15 : 23, j++) {
    let q = path.at(s, (j % 2 ? 1 : -1) * (walk - 1.012))
    let z = level(q.x, q.z)
    if (g.collision(q.x, q.z, 0.42)) continue
    trim.origin(q.x, z, q.z, q.yaw)
    lightPole(trim, 0, 0.095, 0, k === 0 ? 5.62 : 5.16, true)
    if (k === 0) {
      lantern(trim, 0, 4.03, 0, 1.36)
    }
    if (k === 1 || k === 3) {
      trim.box(0, 4.574, 0.646, 0.068, 0.069, 1.36, dark)
      trim.box(0, 3.637, 0.691, 0.052, 1.845, 0.905, j % 2 ? 0x904732 : 0x225356)
      for (let d of [-1, 1])
        trim.wall(
          d * 0.03,
          3.811,
          0.684,
          0.686,
          0.336,
          0xffffff,
          13,
          (-d * PI) / 2,
          r.signs.get(k === 1 ? '江汉路' : '楚河汉街', '#cc7f42', '#fff4cd', 'old'),
        )
      if (j % 3 === 2) bench(trim, 0, 0.181, 4.46, PI * 0.5)
      if (j % 3 === 0) pot(trim, 0, 0.161, -3.242, 1.23)
    }
    if (k === 0 || k === 2) {
      let c = path.at(s)
      trim.origin(c.x, level(c.x, c.z), c.z, q.yaw)
      let last = [-sideDist, 5.864, 0]
      for (let j = -4; j <= 4; j++) {
        const here = [((j + 1) * sideDist) / 5, 4.785 + ((j + 1) / 5) ** 2, 0]
        trim.beam(last, here, 0.023, 0x362b23)
        if (abs(j) < 4) {
          if (k === 0 && j % 2 === 0) lantern(trim, here[0], here[1] - 0.385, 0, 0.935)
          else trim.ball(here[0], here[1] - 0.118, 0, 0.092, 0.131, 0.093, lightColor(j), 6, 4, 25)
        }
        last = here
      }
    }
  }
  if (k === 0 || (k === 1 && route.idx === 1974)) {
    for (let s of k === 0 ? [6, path.len - 9] : [path.len - 17]) {
      const q = path.at(s)
      trim.origin(q.x, level(q.x, q.z), q.z, q.yaw)
      const w = walk - 0.324
      for (let d of [-1, 1]) {
        trim.box(d * w, 3.144, 0, 0.431, 6.258, 0.541, k === 0 ? red : dark)
        trim.box(d * w, 0.61, 0, 0.705, 1.12, 0.775, stone)
        trim.box(0, 5.53, d * 0.162, w * 2.293, 0.31, 0.44, k === 0 ? wood : dark)
        trim.wall(
          0,
          6.04,
          d * 0.429,
          k === 0 ? 4.745 : 8.986,
          1.172,
          0xffffff,
          13,
          d > 0 ? 0 : PI,
          r.signs.get(k === 0 ? '户 部 巷' : '江 汉 路 步 行 街', '#46291c', '#ffdb80', 'old'),
        )
      }
      trim.box(0, 6.781, 0, w * 2.457, 0.366, 1.226, k === 0 ? 0x485453 : dark)
    }
  }
  trim.origin()
}
const lightColor = (i) => [0xffe595, 0xff7547, 0xffbd65][Math.abs(i) % 3]
export function quarters(r, g) {
  const pieces = [],
    deco = new Map()
  const matches = { 户部巷: 0, 江汉路: 1, 江汉路步行街: 1, 汉正街: 1, 黎黄陂路: 2, 昙华林: 2, 汉街: 3 }
  g.styledRoutes = new Set()
  for (let v of g.routes)
    if (v.k === 6 && v.name in matches) {
      const m = new Batch()
      shopLane(r, g, v, matches[v.name], pieces, m)
      const mesh = m.mesh(r.mat, r.scene, v.name + ' · 街灯与招牌')
      if (mesh) r.limit(mesh, 625)
      g.styledRoutes.add(v.idx)
    }
  tileWork(r, pieces, 180, (v) => [v.x, v.z], shop, 970, '里分 · 商街')
  g.shops = pieces.length
}
