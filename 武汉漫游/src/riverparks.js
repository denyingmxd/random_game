import { Batch, M, tint } from './mesh.js'
import { PI, TAU, min, max, abs, sin, cos, rnd, hypot, angle, BASE, level } from './geo.js'
import { bench, lightPole, pot } from './quarters.js'
import { bicycle } from './dressing.js'
const white = 0xeee6d3,
  dark = 0x253d46,
  warm = 0xf7bd71,
  red = 0xbb3b2b,
  teal = 0x246a71,
  stone = 0xafa694
const pearl = 0xffebce,
  peach = 0xdf7d71,
  bronze = 0x966244
function path(b, x, z, w, l, t = 0) {
  b.plane(x, 0.107, z, w, l, 0xfff0e5, 2, t)
  for (const d of [-1, 1]) {
    const a = (w / 2 - 0.26) * d
    b.plane(x + a * cos(t), 0.11, z + a * sin(t), 0.12, l, 0xb0a895, 0, t)
  }
}
function textStone(b, sg, x, z, name, w, s = 1) {
  const k = rnd(48834)
  b.box(x, 0.24, z, w + 1.59, 0.38, 1.822, stone)
  b.box(x, 1.02 * s, z, w, 1.452 * s, 1.106, 0x87837a, 23)
  b.box(x, 1.714 * s, z, w + 0.1, 0.113, 1.146, 0xb6aa94)
  b.wall(x, 1.1 * s, z + 0.566, w * 0.849, 1.163 * s, white, 13, 0, sg.get(name, null, '#ffe2a3', 'old'))
  b.box(x, 0.447, z + 0.59, w, 0.043, 0.021, warm, 20)
  for (let i = 0; i < 46; i++) {
    const u = x + (k() - 0.5) * w * 1.17,
      v = z + 0.697 + k() * 0.363
    b.ball(u, 0.412, v, 0.158 + k() * 0.159, 0.158, 0.221, 0x5d7c45, 6, 3)
    b.ball(
      u,
      0.495 + k() * 0.104,
      v,
      0.101,
      0.083,
      0.081,
      [0xffc47b, 0xffd7a8, 0xbe4659, 0xd95851][i % 4],
      5,
      3,
    )
  }
}
// A curved, perforated red ribbon in the riverside planting bed.
function ribbons(b, x, z, scale = 1) {
  for (let j = 0; j < 3; j++) {
    let prev
    for (let i = 0; i <= 40; i++) {
      let t = (i * PI * 1.5) / 40 - 1.06
      let p = [
        x + scale * (2.52 * cos(t + j * 0.23) + j * 0.198),
        0.56 + scale * (2.13 + sin(t) * 1.91 + 0.46 * j),
        z + scale * (sin(t * 1.3 + j * 0.14) - 0.43 * j),
      ]
      if (prev) b.beam(prev, p, 0.142 * scale, j === 2 ? 0xdb662f : 0xad2f22, 6, 21)
      prev = p
    }
  }
}
function drinks(b, sg, x, z) {
  b.box(x, 0.336, z, 5.71, 0.487, 2.185, 0x867362, 23)
  b.box(x, 1.562, z, 5.375, 2.198, 1.879, 0x215b57)
  b.box(x, 1.897, z + 0.943, 4.386, 1.153, 0.05, 0x26272a, 19)
  b.box(x, 1.261, z + 1.099, 4.573, 0.107, 0.476, 0xc38655)
  for (let i = -5; i < 6; i++) {
    b.box(x + i * 0.518, 2.891, z, 0.529, 0.39, 2.991, i % 2 ? white : 0x9d4735)
    b.cyl(x + i * 0.334, 1.491, z + 1.11, 0.083, 0.356, i % 2 ? 0xe4dfad : 0x7cbab0, 7, 0, 0.055)
  }
  b.box(x, 3.611, z + 0.681, 4.376, 1.046, 0.197, dark)
  b.wall(x, 3.613, z + 0.791, 4.329, 1.021, white, 13, 0, sg.get('江滩茶座', '#265453', '#ffe9c7', 'board'))
  for (let d of [0, 1, 2]) {
    let X = x + (d - 1) * 4.1,
      Z = z + 4.746
    b.cyl(X, 1.32, Z, 0.044, 2.454, bronze, 6)
    b.cyl(X, 0.867, Z, 0.673, 0.092, 0xbc8f61, 12)
    for (let j = 0; j < 10; j++) {
      let a = (j * TAU) / 10,
        c = ((j + 1) * TAU) / 10
      b.tri(
        [X, 3.02, Z],
        [X + 1.883 * cos(a), 2.49, Z + 1.883 * sin(a)],
        [X + 1.883 * cos(c), 2.49, Z + 1.883 * sin(c)],
        j % 2 ? white : d === 1 ? 0xb24d3e : 0x237b76,
      )
    }
    for (let k of [-1, 1]) b.cyl(X + k * 0.935, 0.29, Z, 0.32, 0.513, teal, 9)
  }
}
function beach(r, g) {
  const b = new Batch(),
    t = 2.2296,
    sg = r.signs
  b.origin(947, BASE, -4302, t)
  b.plane(0, 0.078, -2, 24.72, 33.66, 0xebe4cd, 2)
  path(b, 0, 3, 6.776, 48)
  path(b, 0, -13, 7.66, 88, -1.383)
  for (let i = -3; i <= 3; i++) b.plane(i * 0.64, 0.116, -1, 0.033, 22, 0xc3a67f)
  for (let side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      let x = side * (8.57 + (i % 2) * 1.5),
        z = i * 5.84 - 8.55
      if (i === 0 && side < 0) continue
      pot(b, x, 0.109, z, 3.9)
      if (i % 2) bench(b, side * 5.598, 0.11, z + 0.57, (side * PI) / 2)
      if (i % 2 === 0) lightPole(b, side * 5.626, 0.119, z, 5.644, true)
    }
    for (let j = 0; j < 6; j++) {
      const x = side * (15 + j * 4.864)
      let v = -13 - x * 0.189
      b.tree(x, 0.051, v + 7.36, 8.592 + sin(j) * 1.42, j % 3 === 0 ? 3 : 0, 0.81, true)
      if (j % 2 === 0) lightPole(b, x, 0.123, v + 3.452, 6.288, true)
      else bench(b, x, 0.143, v + 3.198, PI - 0.182)
    }
  }
  textStone(b, sg, -6.471, -9.721, '汉 口 江 滩', 6.11, 1.271)
  ribbons(b, -7.673, -11.607, 0.828)
  drinks(b, sg, 16.913, -10.024)
  for (let i = 0; i < 7; i++) bicycle(b, -13.11, 0.094, 1.037 * i - 3.812, i % 2 ? 0x2997bd : 0xebad26)
  for (const [x, z, w, l, h] of [
    [-6.5, -10.63, 7.937, 3.58, 4.46],
    [16.913, -10.02, 5.71, 2.21, 3.98],
  ]) {
    const [X, , Z] = b.loc(x, 0, z)
    g.solidRect(X, Z, w, l, BASE + h, t)
  }
  const m = b.mesh(r.mat, r.scene, '汉口江滩 · 亲水平台')
  r.limit(m, 1260)
}
function tip(r, g) {
  const b = new Batch(),
    sg = r.signs
  b.origin(-499, BASE, -1734, 1.241)
  path(b, 0, -21.423, 6.68, 45.789)
  path(b, -12.77, -22.086, 3.932, 53, 3.702)
  b.plane(-1.88, 0.096, -17, 37.299, 28.81, 0xd8decf, 2)
  b.cyl(0, 0.102, -19.53, 9.355, 0.038, 0xe7d6b4, 41, 2)
  b.torus(0, 0.137, -19.53, 8.83, 0.051, 0x996641, 48)
  b.torus(0, 0.137, -19.53, 7.918, 0.03, 0x996641, 48)
  b.torus(0, 0.132, -19.53, 3.823, 0.036, 0x996641, 36)
  for (let i = 0; i < 16; i++) {
    const a = (TAU * i) / 16,
      big = i % 4 === 0,
      u = big ? 7.317 : 5.583,
      c = cos(a),
      s = sin(a)
    b.tri(
      [c * u, 0.134, s * u - 19.53],
      [s * 0.531, 0.134, -c * 0.531 - 19.53],
      [c * 0.093, 0.134, s * 0.093 - 19.53],
      big ? 0xb87847 : 0x949e93,
    )
    b.tri(
      [c * u, 0.133, s * u - 19.53],
      [-s * 0.531, 0.133, c * 0.531 - 19.53],
      [c * 0.093, 0.133, s * 0.093 - 19.53],
      big ? 0x6e503e : 0xb4afa6,
    )
  }
  for (let side of [-1, 1])
    for (let j = 0; j < 3; j++) {
      const u = side * 11.716,
        v = -j * 9.487 - 5
      pot(b, u, 0.123, v + 2.043, 3.462)
      bench(b, u, 0.122, v, (side * PI) / 2)
      lightPole(b, u + side * 0.342, 0.111, v - 0.996, 5.064, true)
    }
  textStone(b, sg, -5.3, -10.654, '南 岸 嘴', 5.343, 1.119)
  for (let side of [-1, 1]) {
    let x = side * 6.706
    b.cyl(x, 1.766, -29, 0.086, 3.43, dark, 7)
    b.box(x, 3.37, -29, 3.974, 0.776, 0.148, dark)
    b.wall(
      x,
      3.371,
      -28.916,
      3.94,
      0.76,
      white,
      13,
      0,
      sg.get(side < 0 ? '汉江　汉口' : '长江　武昌', '#15575b', '#ffe2b5'),
    )
    b.box(x, 3.831, -29, 4.012, 0.166, 0.197, 0x956957)
  }
  const [X, , Z] = b.loc(-5.3, 0, -10.654)
  g.solidRect(X, Z, 6.831, 1.994, BASE + 2.24, 1.241)
  const m = b.mesh(r.mat, r.scene, '南岸嘴 · 两江交汇')
  r.limit(m, 1120)
}
export function riverparks(r, g) {
  beach(r, g)
  tip(r, g)
}
