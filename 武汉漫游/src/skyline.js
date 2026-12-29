import { Batch, M, tint } from './mesh.js'
import { PI, TAU, sin, cos, abs, max, min, hypot, level, clamp, rnd, mix } from './geo.js'
const cream = 0xfff1d0,
  white = 0xe6e5db,
  glass = 0xb2e5f9,
  steel = 0x8197a1,
  sky = 0x6ac5ff,
  red = 0xff4937,
  amber = 0xffbe60
// All shaft sections are laid out from their own base point, using metres.
export function landmark(r, g, name, x, z, rot, w, l, h, paint, reach = 5100) {
  const b = new Batch(),
    y = level(x, z)
  b.origin(x, y, z, rot)
  if (w * l > 0) g.solidRect(x, z, w, l, h + y, rot)
  paint(b, y)
  const mesh = b.mesh(r.mat, r.scene, name)
  if (mesh) r.limit(mesh, reach)
  return mesh
}
function guishan(r, g) {
  landmark(
    r,
    g,
    '龟山电视塔',
    -1431,
    -889,
    0.06,
    34,
    34,
    311.4,
    (b, y) => {
      b.cyl(0, -5, 0, 33, 12, 0x9e9a8a, 32, 23, 32)
      b.cyl(0, 3.52, 0, 29, 5.24, 0xd4d7cd, 28, 22, 25)
      b.cyl(0, 7.97, 0, 24, 5.24, 0xcfd5d8, 28, 0, 17.5)
      b.cyl(0, 16, 0, 18.8, 11.4, 0xebe2cc, 32, 0, 12)
      b.cyl(0, 82, 0, 12.1, 122.4, 0xcbccc3, 32, 0, 6.32)
      for (let j = 0; j < 18; j++) {
        const a = (j * TAU) / 18,
          dx = cos(a),
          dz = sin(a)
        b.beam(
          [dx * 11.96, 21.7, dz * 11.96],
          [dx * 6.28, 143.12, dz * 6.28],
          0.26,
          j % 3 === 0 ? 0xffd584 : 0xb7c1bd,
          4,
          j % 3 === 0 ? 20 : 0,
          0.158,
        )
      }
      for (let [y, r, h, t, c, m] of [
        [129, 7.3, 5, 14.3, 0x889899, 0],
        [134, 14.3, 3.2, 14.3, 0xa6d1d5, 22],
        [137.2, 14.6, 1.7, 11.8, white, 20],
        [138.9, 11.8, 6, 23.7, 0xa7b1aa, 0],
        [144.9, 23.7, 2, 25.8, amber, 20],
        [146.9, 25.8, 2.9, 25.8, 0xece4c1, 0],
        [149.8, 25.8, 5.1, 25.4, 0x9bc0d4, 8],
        [154.9, 25.8, 1, 25.8, white, 20],
        [155.9, 25.8, 3.5, 24.2, 0xa1cede, 22],
        [159.4, 24.2, 2.8, 18.8, white, 0],
        [162.2, 18.8, 1.12, 18.7, 0x6bdcff, 20],
        [163.32, 17.3, 5.54, 16.3, 0x88bad2, 8],
        [168.86, 16.4, 1.96, 13.9, cream, 20],
        [170.82, 13.9, 4.85, 11.4, 0xb4c0c3, 22],
        [175.67, 11.8, 2.5, 7.68, 0xe1ddd0, 0],
        [178.17, 7.68, 3.6, 5.3, 0xf1e7d5, 0],
      ]) {
        b.cyl(0, y + h / 2, 0, r, h, c, 36, m, t)
      }
      for (let y of [25, 63, 109, 124]) {
        let radius = 12.3 - (y - 20) * 0.0476
        b.cyl(0, y, 0, radius, 0.91, 0xdacdbc, 24, M.NEON)
      }
      for (let j = 0; j < 12; j++) {
        let a = (j * TAU) / 12
        b.beam(
          [cos(a) * 11.76, 139, sin(a) * 11.76],
          [cos(a) * 25.72, 146.54, sin(a) * 25.72],
          0.5,
          0xeeeeea,
          4,
          20,
        )
        b.beam([cos(a) * 26, 146.2, sin(a) * 26], [cos(a) * 25.4, 159, sin(a) * 25.4], 0.287, white, 5, 20)
      }
      for (let k = 0; k < 18; k++) {
        let t = k / 18,
          a = k % 2 === 0 ? 0xd43a31 : 0xf4f1e3
        b.cyl(
          0,
          182 + (k + 0.5) * 7.15,
          0,
          4.22 - 3.81 * t,
          7.23,
          a,
          10,
          k % 2 === 0 ? 20 : 0,
          4.03 - 3.8 * t,
        )
        if (k === 0 || k === 2 || k === 6 || k === 10)
          b.cyl(0, 182 + k * 7.15, 0, 7.4 - 3.4 * t, 1.46, white, 12, 20)
      }
      b.ball(0, 311.3, 0, 0.92, 0.95, 0.92, 0xff3723, 9, 5, 37)
      let uv = r.signs.get('龟山电视塔', '#163a5d', '#ffe6a6', 'serif')
      b.wall(0, 151, 26.7, 22.7, 5.21, 0xffffff, 13, 0, uv)
      b.wall(0, 151, -26.7, 22.7, 5.21, 0xffffff, 13, PI, uv)
      g.lookouts.push({ x: -1431, z: -889, y: y + 155, name: '龟山电视塔', r: 66, radius: 28.6, yaw: 2.11 })
    },
    12000,
  )
}
// Tapered, slightly twisted curtain walls. Each visible floor has its own
// horizontal spandrel, with narrow vertical ribs running up the glazed corners.
function tower(b, rows, form, opt = {}) {
  const count = opt.n || 24
  let ring
  for (let k = 0; k < rows.length; k++) {
    let [y, r, angle = 0, x = 0, z = 0, col = glass, mat = 8] = rows[k]
    let q = []
    for (let j = 0; j < count; j++) {
      let a = (j * TAU) / count,
        [u, v] = form(a, r, y)
      q.push([x + cos(angle) * u - sin(angle) * v, y, z + sin(angle) * u + cos(angle) * v])
    }
    if (k > 0)
      for (let j = 0; j < count; j++) {
        let j2 = (j + 1) % count,
          l = hypot(q[j][0] - q[j2][0], q[j][2] - q[j2][2])
        let bottom = rows[k - 1][0]
        b.face(
          ring[j],
          ring[j2],
          q[j2],
          q[j],
          col,
          mat,
          l,
          y - bottom,
          j * 3.5,
          bottom,
          tint(col, k === 1 ? 0.6 : 0.91),
        )
        if (opt.rib && j % opt.rib === 0) {
          const trim = j % Math.max(4, opt.rib * 2) === 0
          b.beam(
            ring[j],
            q[j],
            opt.r || 0.37,
            trim ? opt.light || sky : opt.rim || steel,
            4,
            trim ? 20 : 21,
          )
        }
        if (opt.edge || k === rows.length - 1) b.beam(q[j], q[j2], 0.5, opt.light || cream, 4, 20)
      }
    if (k === rows.length - 1)
      for (let j = 0; j < count; j++) b.tri(q[j], q[(j + 1) % count], [x, y, z], opt.cap || steel)
    ring = q
  }
}
function signature(r, g) {
  const oval = (a, r) => [cos(a) * r, sin(a) * r]
  const rounded = (a, r) => [
    Math.sign(cos(a)) * Math.pow(abs(cos(a)), 0.58) * r,
    Math.sign(sin(a)) * Math.pow(abs(sin(a)), 0.58) * r,
  ]
  const triangle = (a, r) => [cos(a) * r * (1 + 0.16 * cos(3 * a)), sin(a) * r * (1 + 0.16 * cos(3 * a))]
  landmark(
    r,
    g,
    '武汉绿地中心',
    2629,
    -3969,
    0.11,
    82,
    81,
    476,
    (b, y) => {
      b.box(0, 6, 0, 89, 12, 92, 0x9abed8, M.GLASS)
      const rows = [
        [0, 43, 0],
        [21, 45, 0],
        [85, 43, -0.023],
        [149, 42, -0.051],
        [224, 38.2, -0.089],
        [301, 35, -0.118],
        [353, 31.8, -0.14],
        [399, 29.1, -0.15],
        [445, 27.9, -0.16],
        [461, 27.7, -0.17, 0, 0, 0x83bede, 8],
        [475.6, 27.31, -0.17, 0, 0, 0xcce7f2, 22],
      ]
      tower(b, rows, triangle, { n: 42, rib: 2, r: 0.34, light: 0x72c6ff, cap: 0x748e9d })
      for (let v = 0; v < 3; v++) {
        let a = (v * TAU) / 3,
          prev
        for (let [h, r, t] of rows) {
          const p = (k) => [
            (r * 1.16 + 0.6) * cos(a + t) + sin(a + t) * k,
            h,
            (r * 1.16 + 0.6) * sin(a + t) - cos(a + t) * k,
          ]
          if (prev) {
            b.face(prev[0], prev[1], p(1.56), p(-1.56), white, 21)
            b.beam(prev[2], p(0), 0.71, 0xdadfdc, 6, 20)
          }
          prev = [p(-1.56), p(1.56), p(0)]
        }
      }
      for (let i = 0; i < 7; i++)
        b.cyl(0, 445 + i * 4.61, 0, 28 - i * 0.19, 0.43, 0x76edff, 36, M.NEON, 28 - i * 0.19, -0.11, false)
      b.cyl(0, 475.56, 0, 16, 1.5, 0xb5c2c4, 18)
      g.lookouts.push({
        x: 2629,
        z: -3969,
        y: y + 452,
        radius: 59,
        r: 112,
        name: '武汉绿地中心',
        yaw: -1.94,
      })
    },
    13500,
  )
  landmark(
    r,
    g,
    '武汉中心',
    -4829,
    -5171,
    -0.46,
    62,
    65,
    438,
    (b, y) => {
      let rows = []
      for (let j = 0; j < 16; j++) {
        let t = j / 15
        rows.push([438 * t, 34 + sin(t * PI) * 3 - t * t * 8, t * 0.744, -t * t * 6, 4 * t, 0xb9e1f1, 9])
      }
      tower(b, rows, (a, r, y) => [cos(a) * r * 0.85, sin(a) * r * 1.08], {
        n: 36,
        rib: 2,
        r: 0.61,
        light: 0xadc9de,
      })
      b.cyl(0, 438.7, 0, 18, 1.6, 0xa5b6c2, 24)
      g.lookouts.push({ x: -4829, z: -5171, y: y + 422, radius: 49, r: 96, name: '武汉中心', yaw: 2.1 })
    },
    13000,
  )
  landmark(
    r,
    g,
    '民生银行大厦',
    -2133,
    -5183,
    1.22,
    82,
    47,
    333,
    (b, y) => {
      b.box(0, 21, 0, 89, 42, 49, 0xb9c7d2, 10)
      for (let d of [-1, 1]) {
        b.box(d * 24, 119, 0, 20, 230, 33, 0xa1c2e3, 9)
        b.box(d * 17, 134, 0, 12, 265, 38, 0xabcbe3, 8)
        for (let s of [-1, 1]) b.box(d * 22, 116, s * 18, 1.4, 231, 2, 0x91e0fa, 20)
      }
      tower(
        b,
        [
          [0, 23],
          [224, 23],
          [263, 20],
          [287, 19],
          [296, 15],
          [300, 11],
        ],
        (a, r) => [0.76 * cos(a) * r, 1.09 * sin(a) * r],
        { rib: 2, light: 0xf0f0ff },
      )
      b.cyl(0, 314, 0, 2.2, 39.15, 0xdbdcdf, 10, 21, 0.23)
      b.ball(0, 333.3, 0, 0.84, 0.8, 0.84, red, 8, 4, 37)
    },
    9800,
  )
  for (let [x, z, H, radius, title, t, mode, light] of [
    [2769, -4186, 329, 33, '武汉长江中心', 0.58, 0, 0xf4b661],
    [-33, -2744, 330, 34, '武汉长江航运中心', 0.44, 1, 0x72deff],
    [1299, -6737, 330, 30, '武汉天地', 0.37, 2, 0xffdb97],
  ]) {
    landmark(
      r,
      g,
      title,
      x,
      z,
      t,
      radius * 1.84,
      radius * 1.88,
      H,
      (b, y) => {
        const f = (a, r) => (mode === 1 ? [cos(a) * r * 0.83, sin(a) * r] : rounded(a, r))
        b.box(0, 8, 0, radius * 2.14, 16, radius * 2.13, 0xbbe0e9, 8)
        tower(
          b,
          [
            [3, radius],
            [H * 0.37, radius, 0, 0, 0, 0xb4d5e7, 8],
            [H * 0.71, radius * 0.924, mode * 0.01, 0, 0, 0xc0dbeb, 9],
            [H - 21, radius * 0.867],
            [H, radius * 0.84, 0, 0, 0, 0xa5cfde, 22],
          ],
          f,
          { n: 28, rib: 2, r: 0.37, light },
        )
        for (let d of [-1, 1]) {
          b.box(0, H - 6, d * (radius * 0.85 + 0.4), radius * 0.69, 7.85, 1.5, 0x8dc3e0, 20)
          b.wall(
            0,
            H - 6,
            d * (radius * 0.85 + 1.2),
            radius * 0.75,
            7,
            0xffffff,
            13,
            d === 1 ? 0 : PI,
            r.signs.get(title, '#175167', '#ffffff'),
          )
        }
      },
      10800,
    )
  }
  landmark(r, g, '晴川酒店', -952, -1087, 0.18, 40, 92, 87, (b, y) => {
    b.box(0, 9, 0, 48, 18, 96, 0xb99587, 10)
    b.box(0, 47, 0, 29.5, 77, 85, 0xffc9ad, 10)
    for (let u of [-1, 1]) for (let v of [-1, 1]) b.box(u * 14.8, 50, v * 39, 2.6, 76, 6.5, 0xca8265, 23)
    b.box(0, 87, 0, 31, 2.4, 86, 0xedca94, 20)
    b.box(0, 89, 0, 18, 4.3, 53, 0xddd6cd)
    b.wall(
      15,
      81,
      0,
      36,
      6.8,
      0xffffff,
      13,
      -PI / 2,
      r.signs.get('晴 川 饭 店', '#eae5d9', '#a64620', 'serif'),
    )
  })
}
export function skyline(r, g) {
  guishan(r, g)
  signature(r, g)
}
