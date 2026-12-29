import {qingchuan}from './qingchuan.js'
import { Batch, M, tint } from './mesh.js'
import { sin, cos, PI, TAU, min, max, rnd, abs, level, hypot, clamp } from './geo.js'
const red = 0xba3420,
  rust = 0x852f23,
  sandal = 0x663027,
  dark = 0x303a3f,
  metal = 0x284650,
  green = 0x166362,
  gold = 0xffc047,
  stone = 0xe6d4b4,
  ivory = 0xffedc9
const axes = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
// Four pitched faces in a curved loft. Corners rise separately from the ridge.
// azimuth 0 denotes the front face of a local pavilion (positive local z).
export function eaves(b, x, y, z, w, l, rise, color, tip = 1, crest = 0.19, detail = 1) {
  const n = detail ? 16 : 6,
    bands = detail ? 5 : 3
  const copper = color === 0xe79a26 || color === 0xf2a329
  for (let d = 0; d < 4; d++) {
    const [a, v] = axes[d],
      axis = d % 2 ? l : w,
      off = d % 2 ? w : l
    const apex = d % 2 ? max(0.05, (l - w) * 0.5 + w * crest) : max(0.05, (w - l) * 0.5 + l * crest)
    const top = d % 2 ? max(0.05, (w - l) * 0.5 + l * crest) : max(0.05, (l - w) * 0.5 + w * crest)
    function pt(u, t) {
      const _x = u * (axis * 0.5 + (apex - axis * 0.5) * t)
      const _z = off * 0.5 + (top - off * 0.5) * t
      const lift = tip * abs(u) ** 3.7 * (1 - t) ** 1.68
      return [x + a * _x - v * _z, y + rise * (t * 0.41 + t * t * 0.59) + lift, z + v * _x + a * _z]
    }
    let prev
    for (let i = 0; i <= n; i++) {
      let u = (i * 2) / n - 1
      let line = []
      for (let j = 0; j <= bands; j++) line.push(pt(u, j / bands))
      if (prev) {
        for (let j = 0; j < bands; j++)
          b.face(
            prev[j],
            line[j],
            line[j + 1],
            prev[j + 1],
            color,
            17,
            axis / n,
            rise / bands,
            (i * axis) / n,
            (j * rise) / bands,
          )
        const ta = prev[0],
          tb = line[0],
          ca = [ta[0], ta[1] - 0.25, ta[2]],
          cb = [tb[0], tb[1] - 0.25, tb[2]]
        b.face(ca, cb, tb, ta, copper ? 0xfbc545 : 0x686d68, 20)
        b.face(
          ca,
          cb,
          [x + 0.6 * (tb[0] - x), y - 0.23, z + 0.6 * (tb[2] - z)],
          [x + 0.6 * (ta[0] - x), y - 0.23, z + 0.6 * (ta[2] - z)],
          sandal,
        )
        if (detail)
          b.beam(
            [ta[0], ta[1] + 0.055, ta[2]],
            [tb[0], tb[1] + 0.055, tb[2]],
            0.103,
            copper ? gold : 0x868780,
            4,
            20,
          )
      }
      if (i === n) {
        for (let j = 0; j < bands; j++)
          b.beam(
            line[j],
            line[j + 1],
            0.156 * max(0.68, tip * 0.65),
            copper ? 0xffcc60 : 0x879291,
            5,
            M.NEON,
          )
        const f = line[0]
        const end = [f[0] + (a - v) * 0.49 * tip, f[1] + tip * 0.66 + 0.24, f[2] + (v + a) * 0.49 * tip]
        b.beam(f, end, 0.19 * max(0.7, tip * 0.59), copper ? 0xffca4d : 0x6d8180, 6, 21, 0.046)
        if (detail) b.ball(end[0], end[1], end[2], 0.138, 0.183, 0.138, gold, 6, 4, 20)
      }
      prev = line
    }
    if (d % 2 === 0) {
      let left = pt(-1, 1),
        right = pt(1, 1)
      b.face(
        left,
        right,
        [right[0], y + rise, right[2] - (d === 0 ? 2 : -2) * top],
        [left[0], y + rise, left[2] - (d === 0 ? 2 : -2) * top],
        color,
        17,
        apex * 2,
        top * 2,
      )
      b.beam(left, right, 0.158, copper ? 0xffc84a : 0x7f8b88, 5)
    }
  }
}
function storey(
  b,
  sg,
  x,
  y,
  z,
  w,
  l,
  h,
  n,
  label = '',
  rich = true,
  tile = 0xe79a26,
  wall = red,
  railing = true,
) {
  b.box(x, y + h * 0.43, z, w * 0.785, h * 0.86, l * 0.785, wall)
  b.box(x, y + 0.18, z, w + 1.14, 0.45, l + 1.14, rich ? 0x913722 : 0x98704e)
  b.box(x, y + 0.49, z, w + 1.21, 0.18, l + 1.21, ivory)
  b.box(x, y + h - 0.81, z, w + 1.34, 0.84, l + 1.34, green)
  b.box(x, y + h - 0.53, z, w + 1.58, 0.175, l + 1.58, rich ? gold : 0x597274, M.NEON)
  b.box(x, y + h - 0.13, z, w + 1.88, 0.29, l + 1.88, rust)
  for (let i = 0; i < 4; i++) {
    let width = i % 2 ? l : w,
      r = i % 2 ? w : l
    const [a, v] = axes[i]
    const at = (u, height, d) => [x + a * u - v * d, y + height, z + v * u + a * d]
    let steps = rich ? (Array.isArray(n)?n[i%2]:n) : max(3, Math.floor(width / 4)) | 1
    let dep = r / 2
    b.beam(at(-width / 2, h - 1.37, dep), at(width / 2, h - 1.37, dep), 0.23, wall, 5)
    for (let j = 0; j <= steps; j++) {
      const u = width * (j / steps - 0.5)
      if (j < steps) {
        const q = (u + (width * 0.5) / steps) * 0.786
        const half = (width * 0.339) / steps
        b.face(
          at(q - half, 0.54, dep * 0.79),
          at(q + half, 0.54, dep * 0.79),
          at(q + half, h - 1, dep * 0.79),
          at(q - half, h - 1, dep * 0.79),
          0x384044,
        )
        if (rich) {
          for (let k of [-0.72, -0.25, 0.25, 0.72])
            b.beam(
              at(q + half * k, 0.55, dep * 0.793),
              at(q + half * k, h - 1, dep * 0.793),
              0.059,
              0xce5a23,
            )
          for (let k of [0.75, h - 1.76])
            b.beam(at(q - half, k, dep * 0.793), at(q + half, k, dep * 0.793), 0.058, 0xe8ac65)
        }
      }
      if (j !== steps) {
        const p = at(u, 0, dep)
        b.cyl(p[0], y + h * 0.5, p[2], rich ? 0.29 : 0.25, h, wall, rich ? 9 : 6)
        b.cyl(p[0], y + 0.65, p[2], 0.387, 0.47, stone, 7)
        b.cyl(p[0], y + h - 1.34, p[2], 0.48, 0.27, rich ? gold : 0xcf804e, 7)
        b.beam(at(u, h - 1.31, dep - 0.14), at(u, h - 0.39, dep + 1.65), 0.157, red, 5)
        b.beam(at(u, h - 1.15, dep + 0.36), at(u, h - 0.48, dep + 1.59), 0.083, gold, 4)
        if (rich)
          b.beam(at(u - 0.6, h - 0.91, dep + 0.49), at(u + 0.6, h - 0.91, dep + 0.49), 0.175, 0x3d9b79)
      }
    }
    if (railing) {
      for (let l of [0.78, 1.44])
        b.beam(
          at(-width / 2 - 0.6, l, dep + 0.55),
          at(width / 2 + 0.6, l, dep + 0.55),
          0.071,
          rich ? 0xffcf80 : 0xc34c27,
          4,
        )
      let count = Math.round(width / 1.28)
      for (let j = 0; j <= count; j++) {
        let u = (width + 1.15) * (j / count - 0.5)
        b.beam(at(u, 0.46, dep + 0.55), at(u, 1.52, dep + 0.55), 0.074, rich ? 0xf4bf7e : 0xba4026)
      }
    }
    if (label && (!i || rich)) {
      let ww = min(width * 0.63, 9.2),
        p = at(0, h - 1.77, dep + 0.53),
        bg = '#123642'
      b.box(...p, ww + 0.17, 2.26, 0.26, tint(gold, 0.92), 0, i * PI * 0.5)
      b.wall(
        ...at(0, h - 1.77, dep + 0.685),
        ww,
        2.08,
        0xffffff,
        13,
        i * PI * 0.5,
        sg.get(label, bg, '#ffcf72', 'old'),
      )
    }
  }
  eaves(
    b,
    x,
    y + h,
    z,
    w + 6.34,
    l + 6.34,
    rich ? 3.52 : 3.26,
    tile,
    rich ? 1.52 : 1.18,
    rich ? 0.15 : 0.055,
    rich ? 1 : 0,
  )
}
function crane(b, x, y, z, s = 1) {
  const c = 0xe3a537
  const p = (a, d, v) => [x + a * s, y + d * s, z + v * s]
  b.beam(p(-0.22, 0, 0), p(0.05, 1.9, 0.02), 0.064 * s, c, 6)
  b.beam(p(0.21, 0, 0), p(0.02, 1.7, 0.02), 0.063 * s, c, 6)
  b.ball(...p(0, 2, 0), s * 0.9, s * 0.455, s * 0.5, c, 12, 6, 21)
  b.beam(p(0.66, 2.1, 0), p(0.95, 3.19, 0), 0.145 * s, c, 6, 21, 0.089 * s)
  b.beam(p(0.95, 3.19, 0), p(1.32, 3.4, 0), 0.093 * s, c, 6, 21, 0.138 * s)
  b.ball(...p(1.32, 3.41, 0), s * 0.212, s * 0.177, s * 0.171, c, 8, 5, 20)
  b.beam(p(1.48, 3.38, 0), p(2, 3.2, 0), 0.082 * s, 0xaf7424, 6, 0, 0.024 * s)
  for (let d of [-1, 1])
    for (let i = 0; i < 8; i++) {
      let k = i / 8
      b.tri(
        p(0.52, 2.13, d * 0.16),
        p(-0.72 - k * 0.6, 3.84 - k * 0.6, d * (2.32 - k * 0.55)),
        p(-1.15 - k * 0.7, 3.34 - k * 0.53, d * (2.34 - k * 0.66)),
        i % 2 ? gold : c,
        21,
      )
    }
}
function gate(b, sg, x, y, z, label, w = 16) {
  const stone = 0xddd1b7
  for (let a of [-0.48, -0.227, 0.227, 0.48]) {
    b.box(x + a * w, y + 4.3, z, 0.82, 8.9, 0.89, stone)
    b.box(x + a * w, y + 0.69, z, 1.7, 1.61, 1.89, 0xa69e8f)
  }
  for (let [u, h, s] of [
    [0, 8.7, 0.54],
    [-0.36, 7.17, 0.31],
    [0.36, 7.17, 0.31],
  ]) {
    b.box(x + u * w, y + h - 1.21, z, w * s, 2.66, 1.15, stone)
    eaves(b, x + u * w, y + h, z, w * s + 0.51, 3.45, 1.27, 0x425354, 0.48, 0.029, 0)
  }
  b.wall(
    x,
    y + 7.35,
    z + 0.592,
    w * 0.426,
    1.8,
    0xffffff,
    13,
    0,
    sg.get(label, '#dfd1b0', '#353638', 'old'),
  )
}
function mainTower(r, g) {
  const m = new Batch(),
    sg = r.signs,
    x = 676,
    z = 324,
    base = level(x, z),
    t = 1.917
  m.origin(x, base, z, t)
  for (let i = 0; i < 3; i++)
    m.box(0, 0.39 + i * 0.88, 0, 37 - i * 2.6, 0.88, 37 - i * 2.6, 0xd2c9b1, M.WALL)
  for (let d of [-1, 1]) {
    for (let j = 0; j < 14; j++) m.box(0, j * 0.19, d * (21.2 - j * 0.41), 9.6, 0.19, 1.4, 0xe3d8bc)
    for (let y of [-1, 1]) m.beam([y * 5, 0.22, d * 22], [y * 5, 3.15, d * 15.21], 0.273, 0xefe5cf)
  }
  let v = 2.61
  for (let j = 0; j < 5; j++) {
    const h = j === 0 ? 7.86 : 6.44
    const w = [25.1, 22.45, 21.65, 19.1, 16.65][j]
    storey(m, sg, 0, v, 0, w, w, h, j === 0 ? 7 : 5, j === 4 ? '黄鹤楼' : j === 0 ? '气吞云梦' : '', true)
    v += h + 1.74
  }
  eaves(m, 0, v + 0.99, 0, 13.34, 13.34, 2.64, 0xf3b035, 1.12, 0.075)
  m.cyl(0, v + 4.01, 0, 1.3, 1.51, gold, 10, 21, 0.79)
  for (let i = 0; i < 4; i++)
    m.ball(0, v + 4.92 + 0.65 * i, 0, 0.7 - i * 0.121, 0.46, 0.72 - i * 0.12, gold, 10, 5, 21)
  m.cyl(0, v + 7.49, 0, 0.196, 2.22, gold, 8, 0, 0.035)
  for (let i = 0; i < 4; i++) {
    const v = ((i + 0.5) * PI) / 2
    let a = sin(v) * 19,
      c = cos(v) * 19
    m.cyl(a, 1.64, c, 0.23, 3.5, 0xa83022, 7)
    m.ball(a, 3.85, c, 0.55, 0.71, 0.55, 0xeb3f21, 8, 6, 20)
  }
  m.cyl(0, 0.87, 37, 3.34, 1.81, 0xb7a890, 10, 0, 2.66)
  m.ball(0, 2.56, 37, 2.5, 1.64, 1.76, 0xb98331, 9, 4, 21)
  crane(m, -0.41, 3.52, 37, 1.29)
  crane(m, 0.38, 3.46, 38.47, 0.98)
  const sign = sg.get('黄 鹤 楼', '#504130', '#e9ba6c', 'old')
  m.wall(0, 1.1, 40.1, 3, 0.88, 0xffffff, 13, 0, sign)
  g.solidRect(x, z, 28, 28, base + 54, t)
  const walkway = (a, d, off = 0) => {
    const w = m.loc(a, 0, d)
    return [a, level(w[0], w[2]) - base + 0.43 + off, d]
  }
  for (let j = 0; j < 31; j++) {
    const a = 10 + j * 3
    for (let i = -4; i < 4; i++) {
      const u = i * 3
      m.face(walkway(u, a), walkway(u + 3, a), walkway(u + 3, a + 3), walkway(u, a + 3), 0xfff4dc, M.PAVE)
    }
    for (let u of [-11.3, 11.3]) {
      m.box(...walkway(u, a, 0.57), 0.51, 1.28, 0.5, stone)
      for (let d of [0.34, 0.93]) m.beam(walkway(u, a, d), walkway(u, a + 3, d), 0.089, ivory)
    }
  }
  for (let i = 0; i < 11; i++)
    for (let dir of [-1, 1]) {
      let a = dir * (21 + sin(i * 7) * 1.4),
        z = 17 + i * 7.4
      m.tree(...walkway(a, z, -0.41), 7.4 + sin(i * 5) * 1.54, i % 3 === 1 ? 2 : 0, i * 0.374)
    }
  g.lookouts.push({ x, z, y: base + 41, name: '黄鹤楼', r: 86, radius: 20.7, yaw: -1.207 })
  m.origin(943, level(943, 360), 360, 0.24)
  for (let j = 0; j < 3; j++)
    storey(
      m,
      sg,
      0,
      j * 7,
      0,
      24 - j * 2.4,
      15 - j * 2.1,
      5.21,
      5,
      j === 2 ? '白云阁' : '',
      false,
      0x455566,
    )
  g.solidRect(943, 360, 24, 16, level(943, 360) + 23, 0.24)
  const mesh = m.mesh(r.mat, r.scene, '黄鹤楼 · 白云阁')
  r.limit(mesh, 7050)
}
export function temples(r, g) {
  g.lookouts = []
  mainTower(r, g)
  const sg = r.signs
  function site(x, z, t, w, l, h, name, painter, dist = 4360, passage = 0) {
    const m = new Batch(),
      y = level(x, z)
    m.origin(x, y, z, t)
    m.box(0, -0.35, 0, w + 6, 0.99, l + 6, 0xc6beb0, 23)
    if (passage > 0) {
      const a = (passage + w) * 0.25
      for (let s of [-1, 1])
        g.solidRect(x + cos(t) * a * s, z + sin(t) * a * s, (w - passage) / 2, l, y + h, t)
    } else g.solidRect(x, z, w, l, y + h, t)
    painter(m, y)
    r.limit(m.mesh(r.mat, r.scene, name), dist)
  }
  qingchuan(r,g)
  for (let [x, z, h, t, name, col] of [
    [-406, -2198, 3, 0.4, '龙王阁', 0x434c53],
    [11580, -386, 5, 0.1, '楚天台', 0x374955],
    [7456, -2418, 2, -1.22, '行吟阁', 0x576572],
  ]) {
    site(x, z, t, 21, 17, 7.25 * h + 4, name, (b, y) => {
      for (let j = 0; j < h; j++)
        storey(
          b,
          sg,
          0,
          j * 7.25,
          0,
          22 - j * 1.8,
          18 - j * 1.6,
          5.6,
          5,
          j === h - 1 ? name : '',
          false,
          col,
        )
      g.lookouts.push({
        x,
        z,
        y: y + 7.25 * h + (h === 2 ? 6.7 : 1.05),
        name,
        r: 48,
        radius: 15.76,
        yaw: h === 2 ? 1.65 : h === 3 ? 2.29 : 0.42,
      })
    })
  }
  site(-3482, 248, -1.34, 38, 23, 23, '归元禅寺', (b, y) => {
    b.box(0, 0.16, 0, 132, 0.44, 134, 0xe9dac0, 2)
    storey(b, sg, 0, 0, 0, 41, 25, 9.61, 9, '大雄宝殿', true, 0xeb9a25)
    eaves(b, 0, 12.6, 0, 38, 22, 5, 0xf5b232, 1.44, 0.08)
    for (let d of [-1, 1]) {
      storey(b, sg, d * 47, 0, 0, 20, 62, 5.41, 7, '', false, 0x4a5051)
      storey(b, sg, d * 39, 0, 45, 16, 16, 6.31, 5, '', false, 0xd88221)
      storey(b, sg, d * 39, 7.89, 45, 13, 13, 5.43, 5, '', false, 0xe79a26)
      for (let i = 0; i < 6; i++) b.tree(d * 26, 0, -7 + i * 10, 10 + (i % 3) * 2, i % 2)
    }
    storey(b, sg, 0, 0, -51, 45, 19, 7.8, 7, '藏经阁', false, 0x8b652d)
    gate(b, sg, 0, 0, 63, '归元禅寺', 26)
    b.cyl(0, 1.03, 21, 2.2, 2.04, 0x725339, 12, 21, 3.4)
    for (let c of [-1, 1]) b.cyl(c * 1.8, 2.5, 21, 0.18, 2.58, 0x5c5035)
    eaves(b, 0, 3.69, 21, 6.43, 5.37, 1.38, 0x61776f, 0.38, 0.08)
  })
  site(-3024, -828, -0.1, 22, 13, 12, '古琴台', (b) => {
    storey(b, sg, 0, 0, 0, 22, 13, 5.72, 5, '古琴台', false, 0x335557)
    gate(b, sg, 0, 0.09, 20, '高山流水', 15)
    b.box(-26, 2.1, 0, 2, 5, 51, 0xf0e7cd)
    b.box(26, 2.1, 0, 2, 5, 51, 0xf0e7cd)
    eaves(b, -26, 4.5, 0, 5.05, 52, 1.45, 0x3b5051, 0.53, 0.03, 0)
    eaves(b, 26, 4.5, 0, 5.05, 52, 1.45, 0x3b5051, 0.53, 0.03, 0)
  })
  site(
    1146,
    2430,
    0.11,
    49,
    15,
    19,
    '起义门',
    (b) => {
      const gray = 0x817c71
      b.box(0, -0.098, 0, 18, 0.411, 55, 0xb5aea2, M.PAVE)
      b.box(0, 8.089, 0, 50, 0.482, 15.96, 0xada493, 23)
      const pt = (a, n, d) => [cos(a) * n, 3.42 + sin(a) * n, d]
      // Open barrel vault, including both reveals and each stone in the arch.
      for (let i = 0; i < 24; i++) {
        const a = (PI * i) / 24,
          h = (PI * (i + 1)) / 24
        const m = i % 2 === 1 ? 0x817c72 : 0x777266
        b.face(pt(a, 3.5, -7.5), pt(a, 3.5, 7.5), pt(h, 3.5, 7.5), pt(h, 3.5, -7.5), 0x584e44, 23, 15, 0.49)
        for (let d of [1, -1]) {
          let v = pt(a, 3.5, d * 7.5),
            q = pt(h, 3.5, d * 7.5)
          b.face(v, q, [q[0], 8, d * 7.5], [v[0], 8, d * 7.5], gray, 23, 1.14, 2.54)
          b.face(
            pt(a, 3.46, d * 7.69),
            pt(h - 0.004, 3.46, d * 7.69),
            pt(h - 0.004, 4.04, d * 7.69),
            pt(a, 4.04, d * 7.69),
            i % 2 === 1 ? 0xc6b89f : 0xaea18d,
            23,
            0.61,
            0.61,
          )
        }
      }
      for (let d of [-1, 1]) {
        b.box(d * 14, 4, 0, 21, 8, 15, gray, M.WALL)
        b.box(d * 3.53, 1.721, 0, 0.08, 3.42, 15, 0x675e55, 23)
        for (let j = -1; j <= 1; j++) {
          b.box(d * 3.47, 2.622, j * 5, 0.14, 0.78, 0.56, 0x523e2c)
          b.box(d * 3.37, 2.62, j * 5, 0.098, 0.585, 0.401, 0xffd492, 16)
        }
        for (let i = 0; i < 7; i++) {
          b.box(d * 3.749, 0.251 + i * 0.49, 7.575, 0.599, 0.46, 0.275, 0xcebea7, 23)
          b.box(d * 3.749, 0.251 + i * 0.49, -7.575, 0.599, 0.46, 0.275, 0xcebea7, 23)
        }
        for (let a of [-1, 1]) {
          for (let h = 0; h < 20; h++) {
            let y = 0.18 + h * 0.381,
              z = a * 7.523
            b.box(d * 14.44, y, z, 20.1, 0.013, 0.024, 0x645e54)
            for (let j = 0; j < 19; j++)
              b.box(d * (4.58 + j * 1.04 + (h % 2) * 0.52), y + 0.171, z, 0.013, 0.34, 0.024, 0x70675c)
          }
          b.box(d * 14.47, 0.341, a * 7.6, 20.04, 0.577, 0.23, 0x958d7c, 23)
          b.box(d * 7.18, 3.39, a * 7.58, 0.974, 0.871, 0.16, 0xabab9f, 23)
          b.box(d * 7.18, 3.39, a * 7.723, 0.663, 0.535, 0.164, 0x2b2724)
        }
        for (let i = -10; i <= 10; i++) {
          b.box(i * 2.27, 8.74, d * 6.97, 1.59, 1.11, 0.78, 0x99968d)
          b.box(i * 2.27, 9.31, d * 6.97, 1.687, 0.168, 0.98, 0xb6ac9d)
        }
        for (let j of [-1, 1]) {
          b.beam([j * 5.57, 7.22, d * 7.47], [j * 5.57, 7.22, d * 8.66], 0.068, sandal, 6)
          b.ball(j * 5.57, 6.56, d * 8.46, 0.46, 0.49, 0.46, 0xd83823, 12, 6, 20)
          b.cyl(j * 5.57, 6.04, d * 8.46, 0.12, 0.181, gold, 7, 20)
        }
      }
      b.wall(0, 7.82, 8.075, 3.039, 0.88, 0xffffff, 13, 0, sg.get('起 义 门', '#e4d9bc', '#4a4031', 'old'))
      storey(b, sg, 0, 8.18, 0, 25, 13, 6.27, 5, '起义门', true, 0x424955)
    },
    4360,
    6.81,
  )
  g.lookouts.push({name:'铁门关',x:-1052.73,z:-966,y:22.69,r:61,radius:15.395,yaw:1.67})
}
export { eaves as roof, storey, gate }
