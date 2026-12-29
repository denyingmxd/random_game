import {kaiwu,teaLane}from './luojia.js'
import {meiStage,meiSeats,projectionRoom}from './openair.js'
import {bundHouse}from './bund.js'
import {gardenHall}from './qingchuan.js'
import {campusHall}from './halls.js'
import {seating}from './stadia.js'
import {huxin}from './island-scene.js'
// Light-weight architectural studies. Keep the imported outline, use local
// coordinates for eaves, mullions and the few purpose-built exterior volumes.
import { Batch, M, tint, world, Tiles } from './mesh.js'
import { tieMen, arcade, terminal } from './gates.js'
import { eaves } from './temples.js'
import { PI, TAU, sin, cos, hypot, abs, min, max, clamp, mix, round, noise, level } from './geo.js'
const ivory = 0xf1ebdc,
  stone = 0xc8bcac,
  trim = 0xf7f1e6,
  copper = 0xe5ac58,
  gold = 0xffcf70,
  ruby = 0xa63328,
  teak = 0x692f24,
  dark = 0x253742,
  slate = 0x404f55,
  glass = 0x548097
const pair = [-1, 1]
const hues = [0x5d8da1, 0x689ba7, 0x547384, 0x678295]
function plaque(b, sg, name, x, h, z, w, l, bg = '#233445', color = '#fff4cb', style = '') {
  b.box(x, h, z, w + 0.21, l + 0.19, 0.19, dark)
  b.wall(x, h, z + max(0.19, w * 0.0087), w, l, 0xffffff, M.SIGN, 0, sg.get(name, bg, color, style))
}
// In this east/south grid the outward normal of the face is local +Z.
function edges(q) {
  const p = q.p,
    res = []
  for (let i = 2, j = p.length - 2; i < p.length; j = i, i += 2) {
    const x = (p[i] + p[j]) / 2,
      z = (p[i + 1] + p[j + 1]) / 2,
      dx = p[i] - p[j],
      dz = p[i + 1] - p[j + 1],
      len = hypot(dx, dz)
    if (len < 0.02) continue
    let a = Math.atan2(dz, dx)
    if (dx * (z - q.cz) - dz * (x - q.cx) < 0) a += PI
    res.push({ x, z, a, len })
  }
  return res
}
function mass(b, q, h, wall, facade, cap = 0xbdb7a9) {
  b.origin()
  b.polygon([q.p.slice(2)], q.base + h, cap, M.ROOF)
  const list = edges(q)
  for (const edge of list) {
    const { x, z, a, len } = edge
    b.origin(x, q.base, z, a)
    b.wall(0, (h - 1) / 2, 0, len, h + 1, wall, M.WALL, 0, [0, 0, len, h + 1])
    facade(edge, list)
  }
  b.origin()
}
function fenestrate(b, w, y, h, z = 0.1, color = glass, spacing = 3.4) {
  b.wall(0, y + h / 2, z, w, h, color, M.GLASS, 0, [0, 0, w, h])
  const n = Math.ceil(w / spacing)
  for (let i = 0; i <= n; i++) b.box(w * (i / n - 0.5), y + h / 2, z + 0.14, 0.16, h, 0.32, trim, 21)
  for (let j = 1; j < h / 4; j++) b.box(0, y + 4 * j, z + 0.11, w, 0.14, 0.33, slate)
}
function entrance(b, w, h = 5.6) {
  b.box(0, h, 0.95, w + 3, 0.52, 3.4, ivory, 21)
  b.box(0, h - 0.31, 2.3, w + 2.8, 0.09, 0.17, 0xffdda1, M.LIGHT)
  for (let s of pair) b.cyl(s * (w / 2 + 0.7), h / 2, 1.59, 0.27, h, trim, 8, M.METAL)
  let parts = max(1, round(w / 3.75))
  for (let i = 0; i < parts; i++) {
    let x = w * ((i + 0.5) / parts - 0.5)
    b.box(x, 2.12, 0.38, w / parts - 0.09, 4.21, 0.49, slate, 21)
    for (let d of pair) {
      b.box(x + (d * w) / parts / 4, 1.99, 0.67, w / parts / 2 - 0.21, 3.79, 0.12, 0x264453, M.PANE)
      b.box(x + d * 0.16, 1.47, 0.84, 0.047, 1.15, 0.04, ivory, 21)
    }
  }
}
function dream(b, q, sg) {
  const H = 49.6
  mass(
    b,
    q,
    H,
    0xdccfc2,
    ({ x, a, z, len: w }) => {
      fenestrate(b, w, 0.1, 9.8, 0.18, 0x38586a, 3.19)
      for (let y of [10, 15.7, 21.4, 27.1, 32.8, 38.5, 44.2, 49.4]) {
        b.box(0, y, 0.13, w, 0.16, 0.61, y === 49.4 ? gold : 0xb7a895, y === 49.4 ? M.NEON : 21)
        if (y !== 49.4) b.box(0, y + 0.41, 0.12, w, 0.24, 0.16, trim)
      }
      if (w < 30) return
      const front = w > 250 && z < 2050
      const n = Math.ceil(w / 2.5)
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) - 0.5,
          dx = u * (w - 0.97),
          amp = cos(5 * PI * u + 0.3)
        let h = front ? 15 + 22 * Math.exp(-u * u * 52) : 7 + 6 * (amp + 1)
        b.box(dx, 10.4 + h / 2, 0.31, w / n + 0.05, h, 0.33, 0x47697b, M.GLASS)
        b.box(dx, 10.1 + h / 2, 0.94, 0.52, h + 1.57, 1.43, copper, M.METAL, 0.17)
        if (i % 4 === 0) b.box(dx, 10.71 + h / 2, 1.65, 0.102, h, 0.125, gold, M.NEON)
        b.box(dx, 10.6 + h + 0.36, 0.65, 2.51, 0.29, 1.65, trim, 21)
        if (w > 100 && abs(dx) > 0.28 * w && abs(dx) < 0.42 * w)
          b.box(dx, 39.3, 0.54, 1.6, 9, 0.93, 0xece7da, 21, -0.21)
      }
      if (front || w > 300) {
        plaque(b, sg, q.label, 0, 34, 2.26, 41, 7.2, '#352c2a', '#ffebbc')
        plaque(b, sg, 'DREAM PLAZA', 0, 23.94, 2.36, 31.6, 4.78, '#54413a', '#ffdc87', 'serif')
        for (const d of pair) {
          const k = d * w * 0.255
          b.box(k, 21, 2.04, 24.8, 21, 0.49, 0x423633)
          b.wall(k, 21, 2.51, 23.8, 20, 0xffffff, M.SCREEN, 0, sg.poster(d > 0 ? 0 : 1))
          for (let i = 0; i < 6; i++) b.box(k + (i - 2.5) * 3.4, 9.65, 1.91, 0.39, 19.3, 0.54, ivory, 21)
        }
        entrance(b, 32, 7.15)
      } else if (w > 65) {
        entrance(b, 15)
        plaque(b, sg, q.label, 0, 18, 2.03, 23, 4.84, '#4a3124', '#ffdfa1')
      }
    },
    0xc6b398,
  )
  b.origin(4338, q.base, 2090, 0.335)
  // The two roof loops cross at different levels. The top copper sheet
  // arches over a continuous dark glazing band. Total apex height 85.4 m.
  for (let d of pair) {
    b.box(d * 73, 50.12, 0, 86, 1.02, 43, 0x567254)
    b.ball(d * 76, 49.7, 0, 33, 8, 19, 0x618896, 28, 7, M.PANE)
    for (let j = -5; j <= 5; j++) {
      const u = j / 6,
        z = 19 * Math.sqrt(1 - u * u),
        a = 8 * Math.sqrt(1 - u * u)
      let last
      for (let n = 0; n <= 15; n++) {
        const pt = [d * 76 + 33 * u, 49.82 + a * sin((PI * n) / 15), z * cos((PI * n) / 15)]
        if (last) b.beam(last, pt, 0.16, ivory, 4, 21)
        last = pt
      }
    }
  }
  const strips = [-1, -0.92, -0.62, -0.3, 0, 0.29, 0.63, 0.92, 1]
  let old
  for (let i = 0; i <= 196; i++) {
    const t = (TAU * i) / 196,
      dx = 157 * cos(t),
      dz = 97 * cos(2 * t),
      s = hypot(dx, dz)
    const x = 157 * sin(t),
      z = 2 + 48.5 * sin(2 * t),
      h = 68.8 + 14.1 * cos(t),
      w = 17.2 + 1.9 * cos(3 * t)
    const rr = strips.map((f) => [x - (f * w * dz) / s, h + 2.5 * (1 - f * f), z + (f * w * dx) / s])
    if (old) {
      for (let k = 0; k < rr.length - 1; k++) {
        b.face(
          old[k],
          rr[k],
          rr[k + 1],
          old[k + 1],
          tint(0xdfaa55, [0.8, 1.01, 0.97, 1.04][k % 4]),
          M.METAL,
        )
        b.beam(
          old[k],
          rr[k],
          k % 4 === 0 ? 0.19 : 0.076,
          k % 4 === 0 ? 0xffd591 : 0xb28c53,
          4,
          k % 4 === 0 ? M.NEON : M.METAL,
        )
      }
      for (let j of [0, rr.length - 1]) {
        const A = old[j],
          B = rr[j],
          drop = (v) => [v[0], v[1] - 3.8, v[2]],
          lo = (v) => [v[0], H - 0.6, v[2]]
        b.face(drop(A), drop(B), B, A, copper, 21)
        b.face(
          lo(A),
          lo(B),
          drop(B),
          drop(A),
          0x4d6972,
          8,
          hypot(B[0] - A[0], B[2] - A[2]),
          max(0.1, B[1] - H - 3.8),
        )
        b.beam(drop(A), drop(B), 0.18, trim, 5, 20)
        b.beam(lo(B), drop(B), 0.136, 0xe6d6aa, 4, 21)
      }
    }
    old = rr
  }
}
function temple(b, q, sg) {
  const buddhist = q.site === 'baotong',
    major = !!q.label,
    wall = buddhist ? 0xedb449 : 0xe2ad57,
    roof = buddhist && major ? 0xe79a26 : buddhist ? 0x536260 : slate
  const sides = edges(q)
  let a = sides.sort((u, v) => v.len - u.len)[0].a
  // Align each hall with its own measured main axis. Keep the audience
  // facing the forecourt, even when a footprint begins on a short side.
  if (major || buddhist) while (a > (buddhist ? 0.7 : 1.17)) a -= PI / 2
  if (major || buddhist) while (a < (buddhist ? -0.77 : -0.15)) a += PI / 2
  if (cos(a) < 0) a += PI
  const dims = (i) => {
    let lo = Infinity,
      hi = -Infinity
    for (let k = 2; k < q.p.length; k += 2) {
      const v = (q.p[k] - q.cx) * cos(a + i) + (q.p[k + 1] - q.cz) * sin(a + i)
      lo = min(lo, v)
      hi = max(hi, v)
    }
    return [hi - lo, (hi + lo) / 2]
  }
  let [w, du] = dims(0),
    [l, dv] = dims(PI / 2)
  w = max(3.4, w - 0.58)
  l = max(2.9, l - 0.56)
  if (q.p.length > 12) {
    w *= 0.89
    l *= 0.87
  }
  const x = q.cx + du * cos(a) - dv * sin(a),
    z = q.cz + du * sin(a) + dv * cos(a)
  b.origin(x, q.base, z, a)
  const layers = q.label === '万佛殿' ? 3 : major && q.h >= 11.4 ? 2 : 1
  const foot = min(1.44, q.h * 0.09),
    height = (q.h - foot) / layers
  b.box(0, foot / 2 - 2.45, 0, w + 0.22, foot + 4.9, l + 0.22, 0xb5a58f, M.STONE)
  b.box(0, foot - 0.13, 0, w + 0.5, 0.27, l + 0.46, 0xe1dac7)
  for (let j = 0; j < layers; j++) {
    const h = foot + j * height,
      s = min(1, 1 - 0.14 * j),
      W = w * s,
      L = l * s
    const lift = height * (j === layers - 1 ? 0.374 : 0.237),
      H = height - lift,
      depth = L / 2
    b.box(0, h + H * 0.5 - 0.14, 0, W * 0.956, H + 0.29, L * 0.92, wall)
    b.box(0, h + 0.42, 0, W, 0.84, L * 0.95, teak)
    const doors = clamp(round(W / 4), 1, 7)
    for (let k = 0; k < doors; k++) {
      let xx = W * 0.82 * ((k + 0.5) / doors - 0.5),
        span = (W * 0.82) / doors
      b.box(xx, h + H * 0.41, depth * 0.934, span - 0.23, H * 0.81, 0.17, teak)
      b.box(xx, h + H * 0.52, depth * 0.957, span * 0.78, H * 0.48, 0.17, 0x302927, M.PANE)
      for (let i = 0; i < 5; i++)
        b.box(xx + span * 0.14 * (i - 2), h + H * 0.52, depth * 0.971 + 0.128, 0.079, H * 0.5, 0.067, ruby)
      if (major) b.box(xx, h + H * 0.25, depth * 0.972 + 0.12, span * 0.72, 0.09, 0.14, gold, 21)
    }
    for (let side of major ? pair : [1]) {
      const n = clamp(round(W / 3.77), 2, 9)
      for (let k = 0; k <= n; k++) {
        let xx = (k / n - 0.5) * W * 0.964
        b.cyl(xx, h + H / 2, depth * side, 0.202, H, 0xa33323, 8)
        b.cyl(xx, h + 0.285, depth * side, 0.29, 0.52, 0xc4bcaa, 8)
        b.box(xx, h + H - 0.56, depth * side, 0.58, 0.28, 0.67, 0x2c706a)
        if (major) b.box(xx, h + H - 0.32, depth * side, 0.79, 0.23, 0.9, 0xe2a847)
      }
      b.box(0, h + H - 0.21, depth * side, W + 0.59, 0.491, 0.64, 0x793022)
      b.box(0, h + H - 0.51, depth * side, W + 0.37, 0.08, 0.59, 0xe5b866, 20)
      if (major && j > 0) {
        b.box(0, h + 0.79, (depth + 0.45) * side, W + 0.6, 0.13, 0.14, ivory)
        for (let k = 0; k <= n * 3; k++)
          b.box((k / (n * 3) - 0.5) * W, h + 0.38, (depth + 0.45) * side, 0.088, 0.79, 0.073, stone)
      }
    }
    if (major && !j) {
      for (let side of pair) {
        b.cyl(side * min(W * 0.38, 5.2), h + H - 0.65, depth + 0.66, 0.037, 1.12, gold)
        b.ball(side * min(W * 0.38, 5.2), h + H - 1.46, depth + 0.66, 0.39, 0.48, 0.39, 0xfe331c, 10, 5, 20)
        b.cyl(side * min(W * 0.38, 5.2), h + H - 2.02, depth + 0.66, 0.069, 0.28, gold, 5, M.NEON)
      }
      plaque(
        b,
        sg,
        q.label,
        0,
        h + H - 0.97,
        depth + 0.53,
        min(5.1, W * 0.33),
        min(1.53, H * 0.28),
        '#301f19',
        '#ffd87a',
        'old',
      )
    }
    const over = major ? 2.19 : 1.14
    eaves(b, 0, h + H, 0, W + over, L + over, lift, roof, major ? 1.02 : 0.45, 0.055, major ? 1 : 0)
  }
}
function pagoda(b, q) {
  b.origin(q.cx, q.base, q.cz)
  const a = PI / 8
  b.cyl(0, -0.82, 0, 6.9, 3.87, 0xbdab92, 8, M.STONE, 6.7, a)
  let y = 1.11
  for (let k = 0; k < 7; k++) {
    const r = 5.17 - 0.435 * k,
      h = k === 0 ? 7.01 : 5.01,
      edge = r * cos(a)
    b.cyl(0, y + h * 0.44, 0, r, h * 0.88, 0xdebd96, 8, 0, r - 0.17, a)
    for (let i = 0; i < 8; i++) {
      let f = (TAU * i) / 8,
        x = -sin(f) * edge,
        z = cos(f) * edge,
        c = (i + k) % 2 ? 0x78472f : 0x2c2722
      b.wall(x, y + h * 0.321, z, 1.118, h * 0.456, c, 0, f)
      b.ball(x, y + h * 0.554, z, 0.54, 0.514, 0.54, c, 8, 4)
      b.cyl(-sin(f + a) * r, y + h * 0.47, cos(f + a) * r, 0.139, h * 0.86, 0x964725, 7)
      b.beam(
        [-sin(f - a) * (r + 0.61), y + 1.02, cos(f - a) * (r + 0.61)],
        [-sin(f + a) * (r + 0.61), y + 1.02, cos(f + a) * (r + 0.61)],
        0.083,
        teak,
      )
      for (let s of [-a, 0])
        b.cyl(-sin(f + s) * (r + 0.59), y + 0.54, cos(f + s) * (r + 0.59), 0.08, 0.91, teak, 5)
    }
    for (let dy of [0, 0.162])
      b.cyl(0, y + dy + 0.057, 0, r + 0.8, 0.14, tint(0xac5030, 1 + dy), 8, 0, r + 0.81, a)
    b.cyl(0, y + h * 0.749, 0, r + 0.181, 0.39, teak, 8, 0, r + 0.83, a)
    b.cyl(0, y + h * 0.808, 0, r + 1.181, 0.18, 0xe59e52, 8, M.NEON, r + 1.215, a)
    b.cyl(0, y + h * 0.904, 0, r + 1.24, h * 0.192, 0x48595a, 8, M.TILE, k === 6 ? 0.41 : r - 0.39, a)
    for (let i = 0; i < 8; i++) {
      let f = (TAU * i) / 8 + a
      b.beam(
        [cos(f) * (r - 0.56), y + h, sin(f) * (r - 0.56)],
        [cos(f) * (r + 1.48), y + h * 0.89, sin(f) * (r + 1.48)],
        0.125,
        0x927744,
        6,
        21,
        0.076,
      )
    }
    y += h
  }
  b.cyl(0, (44.1 + y) / 2, 0, 0.68, 44.1 - y, 0xc39352, 9, 21, 0.08)
  for (let i = 0; i < 5; i++)
    b.cyl(0, y + 0.53 + i * 0.753, 0, 0.91 - i * 0.105, 0.42, 0xeab65e, 10, M.METAL, 0.58 - i * 0.1)
}
function lane(b, x, z, a, span, h, wall, roof) {
  b.origin(x, level(x, z), z, a)
  b.box(0, h * 0.42, 0, span, h * 1.16, 0.55, wall)
  b.box(0, 0.54, 0, span, 0.93, 0.58, 0x988e7c, 10)
  for (let i = 0, n = Math.ceil(span / 5); i <= n; i++)
    b.box(span * (i / n - 0.5), h * 0.5, 0, 0.49, h, 0.82, wall)
  for (let d of pair)
    b.face(
      [-span / 2, h, d * 0.59],
      [span / 2, h, d * 0.59],
      [span / 2, h + 0.34, 0],
      [-span / 2, h + 0.34, 0],
      roof,
      M.TILE,
      span,
      0.68,
    )
}
function precincts(b) {
  // Front walls stop short of occupied crossings, temple doors and side paths.
  lane(b, 4317, 1864, 0.137, 46, 3.1, 0xeeba48, slate)
  lane(b, 4369, 1871, 0.08, 11, 3.05, 0xedbc45, slate)
  for (let [x, z, h] of [
    [4347, 1754, 14],
    [4382, 1749, 10],
    [4364, 1786, 8],
  ]) {
    b.origin(x, level(x, z), z)
    b.cyl(0, h * 0.27, 0, 0.35, h * 0.58, 0x6e5342, 9, M.BARK, 0.15)
    for (let j = 0; j < 8; j++) {
      let a = j * 2.38,
        u = h * 0.23 * cos(a),
        v = h * 0.23 * sin(a),
        y = h * (0.53 + j * 0.041)
      b.beam([0, y - 2.8, 0], [u, y, v], 0.145, 0x665045, 4, M.BARK, 0.08)
      b.ball(u, y, v, h * 0.165, h * 0.217, h * 0.15, tint(0x8ca542, 0.91 + j * 0.026), 8, 5)
    }
  }
}
function plaza(b, q, sg) {
  const ya = q.osm === 197930872,
    yin = q.osm === 612815066,
    qun = q.osm === 227639340,
    yinzuo = q.osm === 3154477188,
    mos = q.osm === 1906851038
  const height = ya ? 28 : yin ? 36 : q.h
  const body = ya ? 0xd1b397 : yin ? 0xeee0cb : qun ? 0xe9dfd0 : mos ? 0xe6cb9e : 0xd3c7bf
  const accent = ya ? 0x8f2730 : yin ? 0xc95728 : qun ? 0x275698 : mos ? 0xcb8c47 : 0x732b36
  mass(b, q, height, body, ({ x, z, a, len: w }) => {
    if (w < 4.21) return
    const primary = ya
      ? z < 2020 && w > 110
      : yin
        ? w > 150
        : qun
          ? z < q.cz && w > 92
          : yinzuo
            ? z > q.cz && w > 100
            : w > 54
    fenestrate(b, w, 0.09, 7.87, 0.21, 0x385769, 3.67)
    for (let y = 8.1; y < height; y += 5.01) {
      b.box(0, y, 0.16, w, 0.45, 0.82, trim)
      if (!primary || ya) b.wall(0, y + 1.84, 0.21, w, 2.26, hues[q.osm % 3], M.PANE)
      else b.box(0, y + 0.51, 0.26, w, 0.18, 0.26, 0xac9481, 21)
    }
    b.box(0, height - 0.56, 0.11, w, 1.17, 0.73, accent, 21)
    b.box(0, height - 0.07, 0.418, w, 0.17, 0.18, 0xffca88, M.NEON)
    if (w < 24) return
    for (let i = 0, n = Math.ceil(w / (qun ? 4.1 : 6.9)); i <= n; i++) {
      const u = (i / n - 0.5) * w
      b.box(u, height * 0.5, 0.53, 0.49, height, 1, body, 21, yin ? 0.22 : 0)
      if (i % 3 === 0) b.box(u, height * 0.5, 1.05, 0.16, height, 0.07, qun ? 0x89d3f5 : 0xfdd399, M.NEON)
    }
    if (!primary) return
    const span = min(36, w * 0.35)
    plaque(
      b,
      sg,
      q.label,
      0,
      height - 5.6,
      1.31,
      span,
      span * 0.191,
      ya ? '#982e36' : qun ? '#263e6a' : '#312833',
      '#fff2d7',
    )
    b.box(0, 10, 1.13, w * 0.297, 1.99, 0.51, accent)
    entrance(b, min(17, w * 0.25), 7)
    for (let s of pair) {
      const posterWidth = min(w * 0.19, 19)
      b.box(s * w * 0.296, 17, 1.51, posterWidth + 0.6, 14, 0.62, dark)
      b.wall(
        s * w * 0.296,
        17,
        2.018,
        posterWidth,
        13.3,
        0xffffff,
        M.SCREEN,
        0,
        sg.poster((ya || qun ? 2 : 4) + (s === 1 ? 1 : 0)),
      )
    }
  })
  if (yin || ya) {
    const x = ya ? 4560 : 5890,
      z = ya ? 2052 : 2350,
      w = ya ? 45 : 58,
      l = ya ? 33 : 32,
      h = q.h - height
    b.origin(x, q.base + height, z, ya ? 0.356 : 0)
    b.box(0, h / 2 - 0.98, 0, w, h - 1.96, l, ya ? 0x86a6aa : 0x547a8e, M.TOWER)
    for (let j = 0; j < 4; j++) {
      const front = j % 2 === 0,
        N = front ? w : l,
        D = front ? l : w,
        t = (j * PI) / 2
      const a = world(x, q.base + height, z, ya ? 0.356 : 0)((-sin(t) * D) / 2, 0, (cos(t) * D) / 2)
      b.origin(...a, t + (ya ? 0.356 : 0))
      for (let i = 0; i <= 8; i++) {
        b.box(
          N * (i / 8 - 0.5),
          h / 2 - 0.74,
          0.18,
          i % 4 ? 0.44 : 1.31,
          h - 1.47,
          0.72,
          ya ? 0xe7d3c7 : 0xdbdfdf,
          21,
        )
      }
      for (let y = 3.5; y < h - 2; y += 3.48) b.box(0, y, 0.18, N, 0.28, 0.78, trim)
      b.box(0, h - 2.33, 0.32, N + 0.73, 1, 0.89, 0xc3c8be)
      b.box(0, h - 1.73, 0.66, N, 0.24, 0.21, 0xffd684, M.NEON)
    }
    b.origin(x, q.base + height, z, ya ? 0.356 : 0)
    b.box(0, h - 1, 0, w * 0.56, 2, l * 0.65, stone, 23)
  }
}
function library(b, q, sg) {
  mass(b, q, 31, 0xd3d1c7, ({ len: w, x, z, a }) => {
    b.wall(0, 14.6, 0.13, w, 29.4, 0x526c7c, M.GLASS, 0, [0, 0, w, 29.4])
    for (let j = 1; j <= 8; j++) {
      const y = 3.83 * j
      b.box(0, y, 0.15, w + 0.3, 1.2, 1.08, ivory, 21)
      b.box(0, y - 0.65, 0.6, w, 0.08, 0.2, 0xffdd97, 20)
    }
    if (w > 1.2)
      for (let n = Math.ceil(w / 4.35), j = 0; j < n; j++)
        b.box(w * ((j + 0.5) / n - 0.5), 15.6, 0.44, 0.36, 31.2, 0.5, 0xc9c6bd)
  })
  b.origin(3279, q.base, -960, -0.19)
  for (let d of pair) {
    for (let i = 0; i < 19; i++) {
      let u = i / 18,
        v = (i + 1) / 18
      const section = (t, f) => [
        d * 102 * t,
        34.1 + 1.6 * t * t - 1.56 * f,
        -0.15 + f * (59 - 11 * sin(PI * t) + 1.1 * t),
      ]
      for (let side of pair) {
        let A = section(u, side),
          B = section(v, side)
        A[1] = 34.1 + 1.6 * u * u
        B[1] = 34.1 + 1.6 * v * v
        const low = (t) => [t[0], 30.2, t[2]]
        b.face(A, B, section(v, 0), section(u, 0), 0xd5d7d3, M.ROOF)
        b.face(low(A), low(B), B, A, ivory, M.METAL)
        b.beam(low(A), low(B), 0.163, 0xfce698, 4, M.NEON)
        b.face(low(A), low(B), [B[0], 30.2, 0], [A[0], 30.2, 0], 0x75716a)
      }
    }
  }
  b.origin(3279, q.base, -960, -0.19)
  b.box(0, 14.6, 50, 44, 29.2, 6, 0x436d85, M.GLASS)
  for (let j = -7; j <= 7; j++) {
    const x = j * 3.2
    b.box(x, 15.2, 53.6, 0.21, 30.4, 0.69, ivory, 21)
    if (abs(j) > 4) b.box(x, 14.7, 56.6, 1.21, 30.1, 1.31, 0xe9e5d7)
  }
  plaque(b, sg, q.label, 0, 26.9, 54.7, 29, 4.63, '#32414a', '#fff6d8', 'serif')
  b.origin(3279 - 53 * sin(-0.19), q.base, -960 + 53 * cos(-0.19), -0.19)
  entrance(b, 24, 6.1)
}
function playhouse(b, q, sg) {
  mass(b, q, 15.4, 0xb3604d, ({ len: w, x, z }) => {
    if (w < 2.5) return
    fenestrate(b, w, 1.1, 11, 0.17, 0x546c7b)
    b.box(0, 13.4, 0.2, w, 2.64, 0.8, ivory, 21)
    b.box(0, 12, 0.61, w, 0.24, 0.11, gold, M.NEON)
    if (w > 30 && z < 750) {
      plaque(b, sg, q.label, 0, 12.85, 1.16, 14, 3.41, '#633126', '#ffdda1', 'serif')
      entrance(b, 13)
    }
  })
  b.origin(q.cx, q.base, q.cz, 0.073)
  b.box(-7, 17.8, 1, 28, 7.2, 35, 0xd1a598, M.STONE)
  eaves(b, -7, 21, 1, 36.8, 42.6, 4, 0x415865, 1.34, 0.038, 1)
  for (let j = 0; j <= 34; j++) {
    let t = j / 34 - 0.5,
      x = 26 - 10 * t * t,
      z = t * 59
    b.box(x, 9.5, z, 6.8, 19, 1.97, 0x4e8197, M.GLASS)
    b.box(x + 3.84, 9.2, z, 0.93, 18.4, 0.255, ivory, 21)
    b.box(x, 18.8 + 6 * t * t, z, 12, 0.98, 1.98, 0xeae2d4)
    b.box(x + 6, 18.52 + 6 * t * t, z, 0.122, 0.121, 1.925, 0xfed272, M.NEON)
  }
  b.origin(q.cx + 30, q.base, q.cz + 1, -PI / 2)
  plaque(b, sg, q.label, 0, 14.2, 1.9, 17, 3.81, '#75362a', '#ffdf99', 'serif')
  entrance(b, 16)
}
function exhibition(b, q, sg) {
  const big = q.site === 'expo',
    H = big ? 24.2 : 13
  mass(b, q, H, big ? 0xc2c9c7 : 0xb7a18a, ({ len: w, a, x, z }) => {
    if (w < 3.5) return
    fenestrate(b, w, 0.22, H - 1.5, 0.09, 0x4b7388, 2.82)
    b.box(0, H - 0.57, 0.36, w, 1.39, 1.46, ivory, 21)
    for (let x = 0.5; x < w; x += 7.9)
      b.box(x - w / 2, H * 0.5, 0.95, 0.79, H, 0.93, 0xd9cfc1, big ? M.METAL : M.STONE)
    if ((big && w > 145) || (!big && w > 26 && z > q.cz)) {
      plaque(b, sg, q.label, 0, H - 4.77, 1.79, big ? 48 : 19, big ? 5.08 : 3.6, '#374958', '#ffe090')
      entrance(b, big ? 30 : 14)
    }
  })
  if (big) {
    b.origin(-2078, q.base, -3558, -0.372)
    for (let d of pair) {
      b.cyl(94 * d, 11.8, 0, 24.6, 24.2, 0x6591a3, 36, M.GLASS)
      for (let j = 0; j <= 6; j++) b.cyl(94 * d, 4 * j, 0, 25.3, 0.58, ivory, 36, 21)
    }
    let last
    for (let i = -20; i <= 20; i++) {
      const x = i * 5,
        h = 32 - 0.00063 * x * x
      if (last) {
        b.face(last[0], last[1], [x, h, 33], [x, h, -33], 0xd0d7d3, M.ROOF)
        for (let d of pair)
          b.face([x - 5, 23.7, d * 33], [x, 23.7, d * 33], [x, h, d * 33], last[(d + 1) / 2], 0x879598, 21)
      }
      last = [
        [x, h, -33],
        [x, h, 33],
      ]
      b.beam(...last, 0.19, 0xf1eee8, 4, 21)
    }
  } else {
    b.origin(-3744, q.base, -7074, -0.544)
    b.box(0, 13.6, 0, 83, 1.34, 51, 0x977b60, 21)
    b.box(0, 15, 0, 51, 3.4, 36, 0xcac4b2, M.STONE)
  }
}
function ark(b, q, sg) {
  b.origin(-5033, q.base, -1320, 0.62)
  for (let [x, z, w, l] of [
    [-21, 1, 16, 24],
    [17, -2, 14, 20],
  ]) {
    b.box(x, 6, z, w, 12, l, 0x456677, M.GLASS)
    for (let y = 2; y < 12; y += 2.6) b.box(x, y, z, w + 0.31, 0.21, l + 0.29, slate, 21)
    for (let d of pair)
      for (let a of pair) {
        const i = z + a * l * 0.505
        b.beam([x + d * w * 0.5, 0, i], [x - d * w * 0.5, 12, i], 0.31, 0x465565, 6, 21)
      }
  }
  let last
  for (let i = -18; i <= 18; i++) {
    const t = i / 18,
      x = t * 45,
      u = t * t,
      h = 7.8 + 13.2 * u,
      y = 29.3 + t * 1.7
    const w = 16.5 * (1 - 0.53 * u)
    let edge = [
      [x, h, -w * 0.48],
      [x, h, w * 0.48],
      [x, y, w],
      [x, y, -w],
    ]
    if (last) {
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4,
          A = last[k],
          B = edge[k],
          C = edge[j],
          D = last[j]
        if (k === 2) b.face(A, B, C, D, 0x59656e, 21)
        else {
          const a = tint(0x616e76, 0.88 + noise(i, k) * 0.193)
          b.tri(A, B, D, a, M.METAL)
          b.tri(B, C, D, tint(a, 1.055), M.METAL)
          b.beam(B, D, 0.036, 0x252f39, 4)
          b.beam(B, C, 0.058, 0x26323e, 4)
        }
      }
    }
    if (Math.abs(i) === 18) {
      b.face(...edge, 0x314a58, M.PANE)
      for (let j = -5; j <= 5; j++)
        b.beam(
          [x + 0.15 * Math.sign(x), h, j * 0.64],
          [x + 0.15 * Math.sign(x), y, j * 1.49],
          0.132,
          0xb5b8b7,
        )
    }
    last = edge
  }
  for (let i = 0; i < 6; i++) b.torus(0, 0.19 + i * 0.002, 0, 6 + i * 4.29, 0.08, 0xb09468, 54, 21)
  for (let j = 0; j < 24; j++)
    b.beam([0, 0.19, 0], [cos((j * PI) / 12) * 28, 0.19, sin((j * PI) / 12) * 28], 0.08, 0x906e54)
  b.origin(-5033 + 5.81, q.base, -1320 - 8.14, 0.62 + PI)
  plaque(b, sg, q.label, -17, 4.8, 2.17, 13.3, 1.88, '#353e42', '#fcf1d4')
}
// The forecourt shares the angle of the long Wuluo Road frontage.
function publicSquare(b) {
  b.origin(4335.75, level(4335.75, 1997), 1997, PI + 0.335)
  b.plane(0, 0.088, 23.4, 248, 47, 0xe8ddcc, M.PAVE)
  for (let k = -12; k <= 12; k++) b.box(k * 10, 0.097, 24, 0.17, 0.012, 44, 0x9d958b)
  for (let j = 0; j < 6; j++) b.box(0, 0.098, 5 + j * 7.69, 242, 0.013, 0.14, 0x948471)
  for (let i of [-1, 1]) {
    for (let j of [1, 2, 3, 4, 5]) {
      const x = i * (j * 21 + 0.5)
      for (let z of [15.96, 39.36]) {
        if (z < 20 && j === 3) continue
        b.box(x, 0.422, z, 10, 0.78, 2.57, 0x9d9285, 23)
        b.box(x, 0.838, z, 10.3, 0.19, 2.81, 0xdfcbb4)
        for (let l = 0; l < 9; l++) {
          const a = x + (l - 4) * 1.04
          b.ball(a, 1.11, z, 0.81, 0.55, 0.89, l % 2 ? 0x64823e : 0x578244, 6, 4)
          b.ball(a, 1.12, z + 0.85, 0.51, 0.28, 0.37, l % 2 ? 0xf0ab63 : 0xd95b5e, 6, 3)
        }
        if (j % 2 === 0) {
          b.cyl(x, 2.35, z, 0.16, 3.86, 0x665142, 6)
          b.ball(x, 4.39, z, 1.9, 1.79, 1.86, 0x597536, 9, 5)
          b.ball(x + 0.85, 4.25, z + 0.56, 1.46, 1.38, 1.23, 0x5f893f, 9, 4)
          b.ball(x - 0.74, 5.17, z - 0.55, 1.58, 1.63, 1.61, 0x679445, 10, 5)
        }
        for (let t of [-1, 1]) b.box(x + t * 3.25, 0.57, z + 1.55, 2.93, 0.36, 0.67, 0xb48457)
      }
    }
    for (let j = 0; j < 6; j++) {
      const x = i * (13.73 + j * 20)
      b.cyl(x, 3.02, 31.4, 0.086, 6, 0x515551, 6, 21)
      b.cyl(x, 6.03, 31.4, 0.71, 0.14, 0xffeac4, 12, M.LAMP)
      b.cyl(x, 6.16, 31.4, 0.74, 0.14, 0x766557, 12, 21, 0.39)
    }
  }
  for (let i = -21; i <= 21; i++) {
    if (abs(i) < 3) continue
    b.cyl(i * 5, 0.421, 45.13, 0.19, 0.741, slate, 7, M.METAL, 0.135)
    b.cyl(i * 5, 0.69, 45.13, 0.153, 0.105, 0xffce77, 7, M.NEON)
  }
  b.origin()
}
// The two clocks face Nanhu, on the west elevation. Photo reference in
// 地图核对.md. The silhouette, depth and lower wings are approximate.
function readingTowers(b, q, sg) {
  const roof = 0x275269,
    linen = 0xf2f0dd,
    edge = 0xe4d9b9
  mass(b, q, 13.8, linen, ({ len: w, x }) => {
    if (w < 6) return
    for (let i = 0; i < 3; i++) fenestrate(b, w - 0.56, 1.1 + i * 4.12, 2.44, 0.13, 0x455d6d, 4)
    b.box(0, 13.6, 0.26, w + 0.37, 0.57, 0.94, edge)
    b.box(0, 13.9, 0.62, w + 0.42, 0.09, 0.15, 0xffc077, M.NEON)
  })
  b.origin(9217.4, q.base, 6702.5, PI / 2)
  for (let i = 0; i < 4; i++) b.box(0, 3.2 + 3.3 * i, 0.74, 38, 0.42, 1.87, linen)
  for (let i = -6; i <= 6; i++) b.box(i * 3, 6.62, 1.17, 0.28, 13.51, 0.88, edge)
  plaque(b, sg, '中南民族大学图书馆', 0, 12.8, 1.95, 19.8, 2.11, '#244956', '#fff0cc')
  entrance(b, 10.3, 4.62)
  for (let d of pair) {
    const cx = 9242,
      cz = 6702.5 + d * 27.7
    b.origin(cx, q.base, cz)
    b.box(0, 36, 0, 28.2, 46, 27.2, 0xd4d4c6, 23)
    b.box(0, 36, 0, 22, 46, 31.3, 0x577285, M.GLASS)
    b.box(0, 36, 0, 32, 46, 21, 0x415b70, M.GLASS)
    for (let i = 0; i < 12; i++) {
      const y = 14.07 + i * 3.89
      b.box(0, y, 0, 29.2, 0.61, 28.5, linen)
      b.box(0, y, 0, 32.45, 0.76, 21.7, edge)
      b.box(0, y, 0, 22.83, 0.63, 31.83, linen)
      for (let side of pair) {
        b.box(0, y + 0.63, side * 15.86, 20, 0.12, 0.17, 0xe4decf)
        b.box(side * 16.26, y + 0.63, 0, 0.12, 0.12, 20, 0xe4decf)
      }
    }
    for (let side of pair) {
      for (let z of [-10.15, -6.85, 6.85, 10.15]) {
        b.box(16.14 * side, 37.1, z, 0.98, 46, 1.11, linen)
        b.box(16.68 * side, 37.1, z, 0.09, 45.8, 0.147, gold, M.NEON)
        b.box(z, 37.17, 15.6 * side, 1.02, 46, 0.91, linen)
      }
      for (let i = -4; i <= 4; i++) b.box(i * 2.4, 37.56, side * 15.8, 0.131, 46, 0.29, ivory)
      for (let z of pair) {
        b.box(side * 13.82, 36.8, z * 13.62, 1.41, 46.5, 1.42, linen)
        b.box(side * 14.53, 37, z * 14.23, 0.1, 46.1, 0.1, gold, M.NEON)
      }
    }
    b.box(0, 59.45, 0, 32.7, 0.87, 32, edge)
    b.box(0, 60.2, 0, 31.4, 1.04, 31, linen)
    b.box(0, 60.85, 0, 35, 0.31, 34.7, gold, M.NEON)
    b.box(0, 63, 0, 23, 5.5, 22.8, 0xa6b9bc, M.GLASS)
    eaves(b, 0, 61.1, 0, 39, 38.6, 4.5, roof, 2.36, 0.25)
    b.box(0, 66.77, 0, 19.66, 4.6, 19.66, 0x426277, M.GLASS)
    for (let side of pair)
      for (let i = -4; i <= 4; i++) {
        b.box(i * 2.37, 66.29, side * 9.9, 0.42, 4.98, 0.61, linen)
        b.box(side * 9.9, 66.29, i * 2.37, 0.61, 4.98, 0.42, linen)
      }
    b.box(0, 68.7, 0, 21.4, 0.63, 21.4, ivory)
    b.box(0, 69.06, 0, 22, 0.24, 22, 0xffc173, M.NEON)
    eaves(b, 0, 69.19, 0, 29.2, 29.2, 8.18, roof, 2.2, 0.013)
    b.cyl(0, 78.15, 0, 0.88, 2.4, 0xe4b672, 8, 21, 0.25)
    b.cyl(0, 81.65, 0, 0.088, 6.55, 0xd7dfe2, 6, 21, 0.041)
    b.ball(0, 84.91, 0, 0.103, 0.103, 0.103, 0xff504b, 6, 4, M.LAMP)
    // Clock faces and narrow central window strips.
    for (let k of [-1, 1]) {
      b.origin(cx, q.base, cz, (k * PI) / 2)
      b.box(0, 49.9, 16.22, 12.51, 18.9, 0.71, linen)
      b.box(0, 36.48, 16.27, 9.43, 23, 0.74, 0x355c71, M.GLASS)
      for (let j = -4; j <= 4; j++) b.box(j * 1.086, 36.72, 16.69, 0.24, 24.43, 0.24, ivory)
      for (let j = 0; j < 24; j++) {
        const a = (j * TAU) / 24,
          c = ((j + 1) * TAU) / 24
        const pt = (a, r, z = 16.7) => [r * cos(a), 53.95 + r * sin(a), z]
        b.tri([0, 53.95, 16.694], pt(a, 4.45), pt(c, 4.45), 0xffecce, M.WHITE)
        b.beam(pt(a, 4.44), pt(c, 4.44), 0.16, 0x705642, 4)
        if (!(j % 2)) b.beam(pt(a, 3.52, 16.81), pt(a, 4.08, 16.81), 0.17, 0x504132, 4)
      }
      b.beam([0, 53.95, 16.85], [2.96, 55.51, 16.85], 0.162, 0x131e22, 4)
      b.beam([0, 53.95, 16.87], [-1.96, 55.17, 16.87], 0.234, 0x131e22, 4)
    }
  }
}
function campusLibrary(b, q, sg) {
  const H = q.h
  mass(b, q, H, 0xd0c9bd, ({ len: w }) => {
    if (w < 3) return
    const n = Math.max(2, Math.round(H / 4.1))
    for (let k = 0; k < n; k++) {
      b.box(0, ((k + 0.53) * H) / n, 0.12, w - 0.82, (H / n) * 0.56, 0.32, 0x3f6676, M.GLASS)
      b.box(0, ((k + 0.92) * H) / n, 0.24, w, 0.22, 0.77, 0xe0dbcd)
    }
    for (let j = 1; j < w; j += 4.6) b.box(j - w / 2, H / 2, 0.36, 0.44, H, 0.56, 0xe7decf)
    if (w > 23) b.box(0, H + 0.03, 0.21, w + 0.54, 0.62, 1.02, ivory)
  })
  let [x, z, a] =
    q.osm === 197685484
      ? [5921, 8023, 0.036]
      : q.osm === 197685492
        ? [5869, 8414.5, PI + 0.012]
        : [8590, 8221, 0.014]
  b.origin(x, q.base, z, a)
  plaque(b, sg, q.label, 0, 8.1, 1.06, 18.6, 2.07, '#273f46', '#ffe3b4')
  entrance(b, 13, 5.6)
}
function wutLibrary(b, q, sg) {
  const warm = 0xb39779,
    brown = 0x58473b
  mass(b, q, 29.7, 0xe7dec9, ({ len: w }) => {
    if (w < 8) return
    fenestrate(b, w - 0.75, 0.69, 27.35, 0.16, 0x486575, 2.79)
    for (let j = 0; j < w; j += 3.6) b.box(j - w / 2, 15.63, 0.52, 0.61, 27.78, 0.79, warm)
    b.box(0, 29.7, 0.12, w + 0.56, 0.84, 1.61, ivory)
  })
  b.origin(3629, q.base, 4267, 0.21)
  b.box(0, 29.24, 0.5, 110.4, 1.62, 15.7, 0xd0c4ac)
  b.box(0, 31.12, -13.8, 42, 3.14, 28, 0x7495a1, M.GLASS)
  b.box(0, 32.9, -13.8, 45, 0.51, 31, 0xeadac2)
  b.box(0, 16, 1.06, 48, 26.9, 1.37, 0x365668, M.GLASS)
  for (let d of pair) {
    b.box(d * 34.21, 16.91, 5.92, 29.3, 22.71, 1.2, 0x75543d)
    b.box(d * 34.21, 16.91, 6.62, 28.2, 21.15, 0.54, 0x4c5a62, M.GLASS)
    for (let j = 0; j < 28; j++) {
      const x = d * (20.25 + j * 1.04),
        y = 7.97 + j * 0.19
      b.box(x, 17.59, 7.16, 0.42, 20.51, 1.11, warm, 21, d * 0.19)
      b.box(x, y, 7.24, 0.47, 1.14, 1.24, 0xf0d7a6, M.NEON)
    }
    for (let j = 0; j < 6; j++) b.box(d * 18.9, 12.87, 1.86 + j * 0.79, 0.89, 25.69, 0.71, 0xece0c5)
    b.box(d * 36.7, 29.26, 8.06, 35.6, 1.6, 1.63, warm)
    b.box(d * 36.7, 28.12, 8.83, 35.5, 0.151, 0.124, gold, M.NEON)
    for (let k = 0; k < 3; k++) {
      b.beam([d * 16.6, 1.7, 6.9 + k * 0.45], [d * 19.02, 29.35, 6.9 + k * 0.45], 0.68, brown, 4)
      b.beam([d * 17.92, 19.2, 6.9 + k * 0.45], [d * 24, 29.33, 6.9 + k * 0.45], 0.75, warm, 4)
    }
  }
  for (let i = -5; i <= 5; i++) b.box(i * 3.06, 12.5, 1.92, 0.13, 24.83, 0.36, 0xceb995)
  b.box(0, 24, 5.11, 36, 0.56, 7.9, ivory)
  b.box(0, 6.09, 3.42, 33, 0.83, 8.19, brown)
  plaque(b, sg, '图 书 馆', 0, 20.65, 2.51, 12, 3.67, '#2e4450', '#fecb74', 'serif')
  entrance(b, 16)
  b.box(0, 0.21, 14.1, 31, 0.21, 19.2, 0xe3d6c4, M.PAVE)
  for (let d of pair)
    for (let j = 0; j < 7; j++) {
      const u = d * (28 + j * 3.7)
      b.box(u, 0.46, 13, 3.3, 0.62, 2.18, 0xb6b1a8)
      b.ball(u, 1.08, 13, 1.65, 0.63, 1.03, 0x617b39, 7, 4)
    }
}
function flyingClub(b, q, sg) {
  const sepia = 0xbb906d
  mass(
    b,
    q,
    8.64,
    sepia,
    ({ len: w }) => {
      if (w < 3) return
      for (let y of [1, 4.15, 8.12]) b.box(0, y, 0.11, w + 0.15, 0.25, 0.48, ivory)
      let n = max(1, round(w / 3.4))
      for (let i = 0; i < n; i++)
        for (const y of [2.55, 6.19]) {
          const x = w * ((i + 0.5) / n - 0.5)
          b.box(x, y, 0.11, 1.66, 2.11, 0.31, ivory)
          b.box(x, y, 0.29, 1.42, 1.92, 0.14, 0x344d57, M.PANE)
          b.box(x, y, 0.38, 0.063, 1.88, 0.09, trim)
          b.box(x, y + 0.36, 0.38, 1.37, 0.064, 0.09, trim)
        }
    },
    0x958375,
  )
  b.origin(1526, q.base, 4489, -PI / 2 + 0.026)
  b.box(0, 10.71, 0.8, 11.31, 4.4, 13.45, 0xc39b76, 23)
  b.box(0, 13.06, 0.8, 12.11, 0.35, 14.2, trim)
  b.cyl(0, 14.84, 1.7, 4.59, 3.28, 0x3f5e6a, 8, M.GLASS, 4.96, PI / 8)
  for (let i = 0; i < 8; i++) {
    let a = (i * PI) / 4 + PI / 8
    b.beam(
      [4.57 * sin(a), 13, 4.57 * cos(a) + 1.7],
      [4.99 * sin(a), 16.54, 4.99 * cos(a) + 1.7],
      0.18,
      ivory,
      4,
    )
  }
  b.cyl(0, 16.53, 1.7, 5.36, 0.39, ivory, 8, 0, 5.02, PI / 8)
  b.cyl(0, 16.86, 1.7, 5, 0.37, 0x7b706a, 8, 0, 0.87, PI / 8)
  b.cyl(0, 18.7, 1.7, 0.071, 3.6, 0x6b706f, 6, 21)
  b.box(0, 4.23, 12.42, 7.6, 0.45, 3.21, trim)
  for (let j of [-3, -1, 1, 3]) b.cyl(j, 2.18, 13.4, 0.2, 4.09, trim, 8)
  plaque(b, sg, '南湖机场旧址', 0, 5.61, 12.94, 6.5, 1.19, '#5d4033', '#fff1c5')
}
export function citySites(r, g) {
  const fn = {
    kaiwu:(b,q,sg)=>kaiwu(b,q,sg,mass),teaLane:(b,q,sg)=>teaLane(b,q,sg,mass),
    tieMen,arcade,terminal,meiStage,meiSeats,projectionRoom,huxin,seating,campusHall,gardenHall,bundHouse,
    readingTowers,
    wutLibrary,
    campusLibrary,
    flyingClub,
    dream,
    pagoda,
    baotong: temple,
    changchun: temple,
    plaza,
    library,
    playhouse,
    ark,
    expo: exhibition,
    museum: exhibition,
  }
  const tiles = new Tiles(455)
  for (const q of g.build) if (q.site && q.site!=='platform') fn[q.site](tiles.get(q.cx, q.cz), q, r.signs)
  precincts(tiles.get(4352, 1870))
  publicSquare(tiles.get(4335, 1997))
  tiles.finish(r, 4370, '三镇 · 街区建筑细部')
}
