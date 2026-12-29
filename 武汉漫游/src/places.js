import {constellation,guangguFrontages} from './starlight.js'
import {column as gateColumn,hanlin}from './hanlin.js'
import {firstCampus}from './sakura.js'
import { Batch, M, tint } from './mesh.js'
import { PI, TAU, min, max, sin, cos, mix, level, angle, hypot, abs, clamp, round, rnd } from './geo.js'
import { landmark } from './skyline.js'
import { roof, storey, gate } from './temples.js'
const stone = 0xe4d6b9,
  trim = 0xf1e9d7,
  white = 0xecefe9,
  granite = 0xabaa9f,
  copper = 0x386959,
  red = 0xa53a22,
  amber = 0xffc169,
  light = 0xffdf91,
  dark = 0x364351,
  steel = 0x72848a,
  blue = 0x9ec5da
const plaque = (sg, s, c = '#3f4037', f = '#fcecb3', t = 'serif') => sg.get(s, c, f, t)
function steps(b, x, y, z, w, h, n = 12, depth = 0.41, c = stone) {
  for (let i = 0; i < n; i++) {
    const H = h * (1 - i / n)
    b.box(x, y + H / 2, z + i * depth, w, H, depth + 0.019, c)
  }
}
function column(b, x, y, z, r, h, c = trim, simple = false) {
  b.box(x, y + 0.093 * h, z, r * 2.87, 0.184 * h, 2.87 * r, stone)
  b.box(x, y + 0.185 * h, z, r * 3.11, 0.034 * h, 3.11 * r, c)
  b.cyl(x, y + 0.544 * h, z, r, 0.747 * h, c, 14, 0, r * 0.86)
  b.cyl(x, y + 0.945 * h, z, r * 0.91, h * 0.084, c, 13, 0, r * 1.42)
  b.box(x, y + 0.988 * h, z, r * 3.12, 0.047 * h, 3.12 * r, c)
  if (!simple) {
    for (let i of [0.207, 0.23, 0.889, 0.904])
      b.cyl(x, y + i * h, z, r * (i > 0.5 ? 1 : 1.14), 0.175 * r, 0xf3debc, 13)
    for (let a = 0; a < TAU - 0.01; a += TAU / 7) {
      b.ball(x + r * cos(a), y + 0.945 * h, z + r * sin(a), 0.28 * r, r * 0.43, 0.28 * r, stone, 6, 4)
    }
  }
}
function pointed(b, x, y, z, w, h, d, col, mat = 0, a = 0.39) {
  const f = (Y, W, D) => [
    [x - W, y + Y, z - D],
    [x + W, y + Y, z - D],
    [x + W, y + Y, z + D],
    [x - W, y + Y, z + D],
  ]
  b.loft([f(0, w / 2, d / 2), f(h, (w * a) / 2, (d * a) / 2)], col, mat)
}
function arch(b, x, y, z, w, h, col, r = 0.13, lit = false) {
  let a = w * 0.5,
    H = h - a
  if (lit) {
    b.wall(x, y + H * 0.5, z, w, H, 0x263237, 19)
    for (let i = 0; i < 12; i++) {
      const p = (i * PI) / 12,
        u = ((i + 1) * PI) / 12
      b.tri(
        [x, y + H, z],
        [x + cos(p) * a, y + H + sin(p) * a, z],
        [x + cos(u) * a, y + H + sin(u) * a, z],
        0x342921,
        19,
      )
    }
  }
  b.torus(x, y + H, z + 0.03, a, r, col, 12, 0, 1, 0, PI)
  for (let s of [-1, 1]) b.box(x + s * a, y + 0.5 * H, z, r * 1.8, H, r * 1.8, col)
}
function clocks(sg, b, x, y, z, w) {
  const uv = sg.get('时钟', null, '#ffffff', 'clock')
  for (let i = 0; i < 4; i++) {
    const t = (i * PI) / 2
    b.wall(
      x - sin(t) * (w * 0.5 + 0.082),
      y,
      z + cos(t) * (w * 0.5 + 0.082),
      w * 0.657,
      w * 0.657,
      0xffffff,
      26,
      t,
      uv,
    )
  }
}
function customs(r, g) {
  const sg = r.signs
  landmark(r, g, '江汉关大楼', 194, -3170, -1.157, 37, 40, 48, (b, y) => {
    const col = 0xd6c5a5,
      hi = 0xeadac1
    b.box(0, 1.4, 0, 39, 2.88, 41, col, 23)
    b.box(0, 3.14, 0, 39.6, 0.667, 41.4, hi)
    b.box(0, 11.29, -0.9, 37.74, 15.93, 36.78, 0xbfb196, 10)
    b.box(0, 20.4, 0, 39.98, 2.76, 41.09, stone, 23)
    b.box(0, 21.98, 0, 40.74, 0.62, 42.14, trim)
    b.box(0, 22.42, 0, 41.33, 0.21, 42.31, amber, 20)
    b.box(0, 22.75, 0, 40.15, 0.553, 41.83, stone)
    b.box(0, 23.03, 0, 37, 0.22, 39, 0x85776d)
    for (let d of [-1, 1]) {
      for (let j = 0; j < 8; j++) {
        let x = (j - 3.5) * 4.84
        column(b, x, 3.49, d * 19.22, 0.81, 15.55, hi)
        if (j < 7) {
          let a = x + 2.42
          for (let k = 0; k < 4; k++) {
            let Y = 4.01 + k * 3.63,
              Z = d === 1 ? 17.534 : -19.34
            b.box(a, Y + 1.117, Z, 2.14, 2.484, 0.166, 0x382418, 19)
            b.box(a, Y + 1.097, Z + d * 0.099, 0.099, 2.401, 0.133, 0x785f40)
            b.box(a, Y + 1.675, Z + d * 0.099, 2.057, 0.093, 0.123, 0xd3b786)
            b.box(a, Y - 0.107, Z + d * 0.16, 2.65, 0.221, 0.555, trim)
          }
        }
        if (j > 0 && j < 7) column(b, d * 19.12, 3.49, x * 1.066, 0.781, 15.55, hi, true)
      }
      for (let j of [3.4, 18.92, 19.56, 21.3]) {
        b.box(0, j, d * 20.63, 40, 0.15, 0.39, trim)
        b.box(d * 20, j, 0, 0.33, 0.15, 41, trim)
      }
      b.box(0, 20.43, d * 20.68, 13.84, 2.531, 0.38, 0xd2bd9a)
      b.wall(
        0,
        20.47,
        d * 20.9,
        11.1,
        2.27,
        0xffffff,
        13,
        d === 1 ? 0 : PI,
        plaque(sg, '江 漢 關', '#deccab', '#352819', 'old'),
      )
    }
    steps(b, 0, 0.021, 20.64, 13.89, 3.44, 19, 0.32)
    for (let d of [-1, 1]) {
      b.box(d * 7.27, 1.89, 23.11, 0.71, 3.72, 6.14, stone)
      b.cyl(d * 7.26, 4.34, 25.61, 0.148, 1.64, 0x5a5148)
      b.ball(d * 7.26, 5.219, 25.61, 0.412, 0.534, 0.412, light, 10, 6, 25)
    }
    for (let j = -1; j <= 1; j++) arch(b, j * 4.78, 3.43, 17.924, 2.42, 4.153, stone, 0.163, true)
    // The square bell tower sits over the roof, with a dial on each face.
    b.box(0, 25.333, 1.0, 11.77, 5.04, 11.77, stone, 10)
    b.box(0, 27.941, 1.0, 12.281, 0.61, 12.281, hi)
    b.box(0, 32.077, 1.0, 10.9, 7.931, 10.9, 0x766d5d, 23)
    b.box(0, 36.0, 1.0, 12.104, 0.57, 12.104, trim)
    for (let u of [-1, 1])
      for (let v of [-1, 1]) column(b, u * 5.376, 28.259, 1 + v * 5.376, 0.61, 7.462, hi, true)
    for (let u of [-1, 1])
      for (let i = -1; i <= 1; i++) {
        b.box(i * 2.91, 31.846, 1 + u * 5.524, 1.789, 5.42, 0.173, 0x342d26)
        b.box(u * 5.524, 31.846, 1 + i * 2.91, 0.173, 5.42, 1.789, 0x342d26)
      }
    b.box(0, 36.48, 1, 12.212, 0.31, 12.212, light, 20)
    b.box(0, 39.8, 1, 9.23, 6.71, 9.23, 0x514938)
    clocks(sg, b, 0, 39.821, 1, 9.23)
    for (let u of [-1, 1])
      for (let v of [-1, 1]) b.box(u * 4.61, 39.76, 1 + v * 4.61, 1.35, 6.839, 1.35, stone)
    b.box(0, 43.31, 1, 11.36, 0.538, 11.36, hi)
    b.box(0, 43.76, 1, 12.43, 0.35, 12.43, amber, 20)
    pointed(b, 0, 43.94, 1, 12.51, 3.63, 12.51, copper, 21, 0.17)
    b.cyl(0, 48.06, 1, 0.724, 1.347, granite, 8)
    b.cyl(0, 51.74, 1, 0.128, 6.923, stone, 6)
    b.box(1.74, 54.168, 1, 3.63, 1.927, 0.061, red)
    g.lookouts.push({ name: '江汉关', r: 66, radius: 9, x: 194, z: -3170, y: y + 47, yaw: 1.95 })
  })
  landmark(r, g, '汇丰银行旧址', 395, -3725, -1.014, 48, 44, 27, (b) => {
    b.box(0, 2.34, 0, 51, 4.73, 49, 0xc0ad91, 23)
    b.box(0, 12.773, -1, 48, 16.95, 41, stone, 10)
    b.box(0, 4.783, 0, 51.74, 0.512, 49.66, trim)
    b.box(0, 22.231, 0, 52.09, 3.11, 50, stone)
    b.box(0, 24, 0, 53.121, 0.71, 50.66, light, 20)
    b.box(0, 24.381, 0, 52.91, 0.38, 50.31, trim)
    b.box(0, 25.65, 0, 47, 2.46, 41, granite, 10)
    for (let j = 0; j < 8; j++) column(b, (j - 3.5) * 6.33, 5.02, 22.73, 1.048, 15.61, 0xf7e7ce)
    for (let s of [-1, 1])
      for (let j = 0; j < 6; j++) column(b, 24.11 * s, 5.02, j * 6.45 - 17.87, 0.923, 15.61, stone, true)
    b.wall(0, 22.31, 25.078, 18.63, 2.309, 0xffffff, 13, 0, plaque(sg, '汇 丰 银 行', '#e6d5b8', '#312b22'))
    steps(b, 0, 0, 24.46, 20.86, 5.018, 22, 0.344)
  })
  landmark(r, g, '汉口水塔', -507, -3497, 0.59, 16, 16, 42, (b, y) => {
    b.cyl(0, 2.67, 0, 10.13, 5.41, 0x753426, 8, 7, 9.781, 0.3927)
    b.cyl(0, 19.15, 0, 8.912, 29.23, 0xa85135, 8, 23, 8.79, 0.3927)
    b.cyl(0, 33.79, 0, 9.464, 6.271, 0x963a22, 8, 23, 9.464, 0.3927)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      for (let i = 0; i < 5; i++) {
        let x = -sin(a) * 8.39,
          z = cos(a) * 8.39
        b.wall(x, 8.46 + i * 5.44, z, 1.735, 2.829, 0x513428, 19, a)
        b.wall(x * 1.007, 8.46 + i * 5.44, z * 1.007, 0.121, 2.829, trim, 0, a)
      }
      b.box(
        8.812 * cos(a + 0.3927),
        20.48,
        8.812 * sin(a + 0.3927),
        0.759,
        32.33,
        0.77,
        0xbf6544,
        0,
        a + 0.3927,
      )
      for (let i = 0; i < 4; i++)
        b.box(
          -sin(a) * 8.952 + (i - 1.5) * cos(a) * 1.54,
          37.611,
          cos(a) * 8.952 + (i - 1.5) * sin(a) * 1.54,
          0.98,
          1.581,
          0.775,
          0xb05b39,
          0,
          a,
        )
    }
    for (let h of [1.3, 5.33, 10.852, 15.932, 21.05, 26.58, 31.333, 36.796])
      b.cyl(0, h, 0, h > 30 ? 9.964 : 9.262, 0.58, 0xd5a273, 8, 0, h > 30 ? 9.964 : 9.262, 0.3927)
    b.cyl(0, 39.39, 0, 3.738, 4.415, red, 8, 7)
    b.cyl(0, 42.52, 0, 4.079, 1.86, dark, 8, 17, 0.64)
    b.cyl(0, 44, 0, 0.17, 2.48, stone, 6)
    b.wall(0, 4.099, 9.484, 6.756, 1.663, 0xffffff, 13, 0, plaque(sg, '汉口水塔', '#80371c', '#ffda94'))
  })
}
function gudesi(r, g) {
  landmark(r, g, '古德寺', 1146, -7890, 0.27, 38.4, 31.9, 37, (b, y) => {
    const sand = 0xbcb5a7,
      cream = 0xe5dac3
    b.box(0, 1.173, 0, 43.06, 2.437, 38.39, sand, 23)
    b.box(0, 8.199, 0, 34.11, 12.581, 27.06, 0xa6a095, 23)
    for (let d of [-1, 1]) {
      b.box(0, 2.742, d * 16.74, 42, 0.63, 4.271, cream)
      for (let j = -4; j <= 4; j++) {
        let x = j * 4.48
        b.box(x, 7.517, d * 16.15, 0.687, 10.856, 0.651, 0xb4a991)
        if (j < 4) {
          arch(b, x + 2.24, 3.02, 16.14 * d, 4.341, 7.32, cream, 0.155)
          arch(b, x + 2.24, 3.02, 13.68 * d, 2.923, 7.25, sand, 0.145, true)
          b.torus(x + 2.24, 11.511, 16.136 * d, 0.819, 0.168, cream, 15, 0, 1)
        }
      }
      for (let j = -3; j <= 3; j++) b.box(d * 18.23, 8.3, 4.57 * j, 0.617, 11.572, 0.67, cream)
      b.box(0, 12.968, d * 16.139, 38.04, 0.89, 0.73, cream)
    }
    steps(b, 0, 0.015, 18.74, 21.53, 2.998, 16, 0.379)
    b.box(0, 14.339, 0, 39.64, 2.173, 34.43, cream, 23)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        let x = i * 13.615,
          z = j * 11.425,
          H = i || j ? 11.5 : 19.51,
          r = i || j ? 4.424 : 5.993
        b.cyl(x, 15.96, z, r + 1.051, 1.52, sand, 10)
        b.cyl(x, 17.326, z, r, 2.166, cream, 10, 10)
        for (let k = 0; k < 4; k++)
          b.cyl(
            x,
            18.62 + H * 0.092 * k,
            z,
            r * (1.04 - 0.123 * k),
            H * 0.112,
            cream,
            10,
            23,
            r * (0.89 - 0.122 * k),
          )
        b.cyl(x, 18.55 + H * 0.568, z, r * 0.5, H * 0.421, sand, 10, 0, 0.49)
        b.cyl(x, 18.415 + H * 0.825, z, 0.268, H * 0.263, light, 7, 21, 0.046)
        for (let k = 0; k < 8; k++) {
          let u = x + cos((k * PI) / 4) * r,
            v = z + sin((k * PI) / 4) * r
          b.cyl(u, 18.249, v, 0.497, 5.77, sand, 6, 0, 0.347)
          b.cyl(u, 21.561, v, 0.621, 2.115, stone, 6, 0, 0.076)
        }
      }
    b.wall(
      0,
      12.827,
      16.689,
      5.29,
      1.172,
      0xffffff,
      13,
      0,
      plaque(r.signs, '古 德 寺', '#4f4233', '#f8cc72', 'old'),
    )
  })
}

function museum(r, g) {
  const sg = r.signs,
    slate = 0x39434d,
    wall = 0x793628
  landmark(r, g, '湖北省博物馆', 6711, -1541, 0.08, 134, 75, 42, (b, y) => {
    b.box(0, 0.07, 0, 253, 0.26, 249, 0xf7e7d3, M.PAVE)
    b.box(0, 3.44, -3, 150, 7.285, 76, 0xb0b0a1, 23)
    b.box(0, 7.43, -3, 151.5, 0.613, 77.5, trim)
    b.box(0, 13.26, -0.43, 126, 11.671, 50, 0x833d27, 23)
    b.box(0, 11.92, 24.97, 54.6, 8.51, 1.88, 0x4d645c, 19)
    for (let j = -6; j <= 6; j++) b.box(j * 3.99, 11.91, 26.25, 0.36, 8.55, 0.42, 0x443c33)
    steps(b, 0, 0.15, 35.08, 53, 7.286, 42, 0.407, 0xc7c4ba)
    for (let k of [-1, 1]) {
      for (let j = 0; j <= 12; j++) {
        const x = (j - 6) * 9.98
        b.cyl(x, 13.808, k * 30, 1.061, 12.78, wall, 10)
        for (let i = 0; i < 4; i++) {
          b.box(x, 18.12 + i * 0.54, k * 30, 2.5 + 1.646 * i, 0.56, 2.4 + 1.71 * i, i % 2 ? red : stone)
        }
      }
    }
    roof(b, 0, 20.534, -0.55, 146, 78, 8.77, slate, 2.438, 0.024, 1)
    b.box(0, 26.31, 0, 95.67, 7.554, 46.31, 0xccc39f, 10)
    for (let d of [-1, 1]) {
      b.box(0, 27.856, d * 23.33, 95, 0.64, 1.39, wall)
      b.box(0, 30.434, d * 24.123, 107, 0.581, 1.309, light, 20)
      for (let j = -5; j <= 5; j++) b.box(j * 9.23, 28.656, d * 23.574, 1.43, 5.53, 1.111, wall)
    }
    roof(b, 0, 31.165, 0, 119, 62, 11.23, slate, 2.29, 0.018, 1)
    b.box(0, 42.51, 0, 66.35, 0.765, 1.53, steel)
    b.wall(
      0,
      17.476,
      34.43,
      26.68,
      3.344,
      0xffffff,
      13,
      0,
      plaque(sg, '湖 北 省 博 物 馆', '#812d21', '#ffdd8a', 'old'),
    )
    for (let d of [-1, 1]) {
      let x = d * 92.56
      b.box(x, 2.924, 61, 53.78, 5.947, 69.47, granite, 23)
      b.box(x, 9.852, 61, 47.12, 9.144, 65, 0x8a4d3e, 10)
      for (let j = -2; j <= 2; j++) {
        b.box(x + j * 9.111, 10.65, 94.01, 1.3, 9.67, 1.29, red)
        b.box(x + j * 9.111, 15.57, 94.02, 6.51, 2.694, 5.127, stone)
      }
      roof(b, x, 16.751, 61, 65, 83, 11, slate, 1.826, 0.018)
      steps(b, x, 0.13, 95.41, 32.41, 5.896, 26, 0.37)
      for (let j = 0; j < 7; j++) b.tree(d * 57.3, 0.212, 44 + j * 10, 8.8 + (j % 2) * 1.27, 0, j * 0.49)
      const [u, , v] = b.loc(x, 0, 61)
      g.solidRect(u, v, 54, 69, y + 25, 0.08)
    }
    // Stylised bronze display in the plaza.
    for (let x of [-11, 11]) {
      b.box(x, 0.44, 86, 4.194, 0.868, 4.137, 0x968d72)
      b.cyl(x, 2.245, 86, 1.111, 2.76, 0x466552, 12, 21, 1.858)
      b.cyl(x, 3.674, 86, 1.962, 0.217, 0x7a8158, 16, 21)
      for (let k = -1; k <= 1; k++) b.cyl(x + k * 1.24, 1.42, 86, 0.223, 2.6, 0x475d48)
    }
  })
}
function academy(r, g) {
  const sg = r.signs,
    wall = 0xded0b4,
    tile = 0x226358
  firstCampus(r,g)
  hanlin(r,g)
  landmark(r, g, '武汉大学图书馆', 6473, 1372, -0.19, 121, 87, 31, (b) => {
    b.box(0, 11.67, 0, 124, 24.143, 88, wall, 10)
    for (let s of [-1, 1]) {
      b.box(s * 39.731, 13.556, 6.022, 34.558, 28.042, 86.17, 0xd0c9b7, 24)
      roof(b, s * 39.731, 28.37, 6.097, 39.83, 93.177, 4.63, tile, 1.2, 0.078, 0)
      for (let j = 0; j < 5; j++) b.box(s * (j * 3.547 + 4), 13.572, 45.36, 1.057, 25.557, 2.063, trim)
    }
    b.box(0, 14.211, 45, 36.34, 21.17, 0.74, 0x5c7b73, 19)
    roof(b, 0, 26.566, 0, 51.24, 100, 6.87, tile, 1.38, 0.083, 0)
    b.wall(0, 24.003, 47, 22, 3.33, 0xffffff, 13, 0, plaque(sg, '武汉大学图书馆'))
  })
  // The new and historical gates occupy separate plazas along the same axis.
  for (const [title, px, pz, theta, s, sy] of [
    ['武汉大学牌坊', 6016, 1586, 0.88, 0.47, 0.64],
    ['武汉大学老牌坊', 5223, 2133, 0.91, 0.36, 0.52],
  ])
    landmark(r, g, title, px, pz, theta, 0, 0, 15 * sy, (b, y) => {
      b.cs *= s
      b.sn *= s
      for (let d of [-1, 1])
        for (let i = 0; i < 2; i++) {
          let x = d * (i ? 14.41 : 6.68),
            H = i ? 9.64 : 12.618
          gateColumn(b,x,H,i)
          let [a, , z] = b.loc(x, 0, 0)
          g.solidRect(a, z, 1.4 * s, 1.4 * s, y + H * sy, theta)
          if (i) {
            b.box(d * 10.53, 7.585, 0, 10.39, 1.959, 1.061, stone)
            b.box(d * 10.53, 8.83, 0, 10.72, 0.263, 1.516, trim)
          }
        }
      for (let d of [-1, 1]) {
        b.box(0, 10.086, d * 0.54, 14.18, 3.03, 0.132, stone)
        b.wall(
          0,
          10.108,
          d * 0.637,
          13.093,
          2.662,
          0xffffff,
          13,
          d > 0 ? 0 : PI,
          plaque(sg, d > 0 ? '學 大 漢 武 立 國' : '醫 農 工 理 法 文', '#ded5bf', d>0?'#162239':'#234d40', 'old'),
        )
      }
      for (let h of [7.998, 8.649, 11.829]) b.box(0, h, 0, 16.3, 0.434, 1.916, trim)
      b.box(0, 12.64, 0, 15.07, 0.768, 1.013, stone)
      b.box(0, 13.114, 0, 16.783, 0.349, 1.65, trim)
      for(let z of [-1,1])for(let [h,w] of [[9.037,16.31],[12.283,16.84]]){
        for(let i=-17;i<=17;i++){
          const x=i*w/35
          b.beam([x,h,z*.354],[x,h-.121,z*1.14],.109,0x296454,6,M.TILE)
          b.ball(x,h-.128,z*1.14,.109,.091,.1,0x347165,7,4)
        }
      }
      for(let side of [-1,1])for(let z of [-1,1]){
        for(let i=0;i<13;i++)b.box(side*(7.664+i*.446),7.61,z*.556,.254,1.044,.089,0xc2bba8)
      }
      for (let i = 1; i < b.pos.length; i += 3) b.pos[i] = y + (b.pos[i] - y) * sy
    })
}
function revolution(r, g) {
  const sg = r.signs
  landmark(r, g, '红楼', 1044, 585, 0.081, 79, 32, 25, (b) => {
    const brick = 0xa7402d
    b.box(0, 0.584, 0, 86, 1.212, 38, 0xbcb4a0, 23)
    b.box(0, 7.092, 0, 80, 12.145, 28.11, brick, 23)
    for (let j = -9; j <= 9; j++) {
      for (let i of [0, 1]) {
        arch(b, j * 4.016, 1.182 + i * 5.907, 14.233, 2.421, 4.556, 0xe79e78, 0.22, true)
        let x = 2 + j * 4.016
        b.box(x, 4.468 + i * 5.907, 17.36, 0.681, 6.712, 0.746, red, 23)
        b.box(x, 6.59 + i * 5.907, 17.36, 0.945, 0.534, 1, trim)
      }
    }
    for (let i of [1.145, 7.071, 13.371]) b.box(0, i, 0.33, 82, 0.44, 36.65, trim)
    pointed(b, 0, 13.596, 0, 84, 5.373, 37, 0x553f3e, 17, 0.8)
    for (let s of [-1, 1]) {
      b.box(s * 35.121, 7.64, 0, 12.874, 13.352, 39.171, 0xac553e, 10)
      pointed(b, s * 35.121, 14.47, 0, 13.891, 4.44, 39.674, red, 17, 0.58)
    }
    b.box(0, 10.091, 11.9, 18.99, 18.573, 15.39, 0xbb533b, 23)
    for (let j = -1; j <= 1; j++) {
      arch(b, j * 4.64, 1.3, 19.72, 3.02, 6.199, trim, 0.238, true)
      arch(b, j * 4.64, 8.11, 19.72, 3.18, 5.962, trim, 0.197, true)
    }
    b.box(0, 15.61, 19.62, 19.44, 1.71, 0.758, stone)
    b.wall(
      0,
      15.611,
      20.08,
      16.68,
      1.915,
      0xffffff,
      13,
      0,
      plaque(sg, '武昌起义军政府旧址', '#ead4a6', '#6b2b22'),
    )
    b.box(0, 19.963, 11.86, 20.43, 0.643, 16, stone)
    pointed(b, 0, 20.369, 11.89, 21, 5.483, 16.78, 0x81392d, 17, 0.34)
    b.cyl(0, 28.164, 11.912, 0.169, 7.252, 0xe8ddc8, 6)
    b.box(2.432, 30.195, 11.912, 4.823, 3.155, 0.037, 0xbd2e1c)
    steps(b, 0, 0.014, 19.418, 19.44, 1.312, 8, 0.43)
    b.box(0, -0.068, 36, 140, 0.342, 42, 0xefe7d5, M.PAVE)
  })
  landmark(r, g, '辛亥革命博物院', 980, 1153, 0.075, 151, 94, 34, (b, y) => {
    const c = 0x9f3729
    b.box(0, 6.2, 0, 150, 12.5, 93, 0x8e7064, 23)
    b.box(0, 16.6, 0, 149, 8.4, 93, 0x542e25, 19)
    for (let d of [-1, 1]) {
      const outline = (x0, x1, z, y0, y1) => [
        [x0 * d, y0, z],
        [x1 * d, y1, z],
        [x1 * d, y1, -z],
        [x0 * d, y0, -z],
      ]
      b.loft([outline(0, 74, 46.5, 4.36, 18.55), outline(0, 84, 56.235, 29.73, 35.98)], c, 23)
      for (let i = 0; i < 28; i++) {
        const k = i / 28,
          x = d * 83 * k
        b.beam([x, 16.76 + k * 6.84, 53.59], [x, 30.189 + k * 6.14, 56.762], 0.436, 0xc06746, 4)
      }
      b.box(d * 47.76, 8.04, -35, 57.946, 16, 21.613, red, 23)
    }
    const tablet = plaque(sg, '辛 亥 革 命 博 物 院', '#892318', '#f2d186', 'old')
    b.wall(0, 12.46, -48.57, 48.781, 6.344, 0xffffff, 13, PI, tablet)
    // A recessed glazed entrance, dark bronze mullions and light stone square.
    b.box(0, -0.11, 78, 124, 0.411, 73, 0xe2d9c7, M.PAVE)
    b.box(0, 3.07, 46.74, 68, 5.99, 0.42, 0x47707c, 19)
    for (let i = -16; i <= 16; i++) {
      b.box(i * 2.01, 3.19, 47.05, 0.132, 5.74, 0.22, 0x4e3828)
      if (i % 4 === 0) b.box(i * 2.01, 3.17, 47.32, 0.51, 5.84, 0.67, 0xad8168, 23)
      if (i % 2 === 0 && abs(i) < 8) {
        b.box(i * 2.01 + 1.01, 2.35, 47.12, 1.76, 3.4, 0.212, 0x7b9b9f, 19)
        b.box(i * 2.01 + 1.54, 2.35, 47.29, 0.05, 1.1, 0.11, 0xffdb8c, 21)
      }
    }
    b.box(0, 5.96, 48.82, 74, 0.63, 5.06, 0x603a2c, 23)
    b.box(0, 5.82, 51.391, 71, 0.113, 0.09, amber, 16)
    b.box(0, 0.37, 48.46, 75, 0.601, 3.52, trim)
    steps(b, 0, 0.091, 50.38, 75, 0.566, 5, 0.57, trim)
    b.box(0, 11.71, 49.69, 42.73, 5.713, 5.421, 0x812716, 23)
    b.wall(0, 11.71, 52.54, 41.68, 5.27, 0xffffff, 13, 0, tablet)
    for (let d of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = d * (42 + i * 5.6)
        b.cyl(x, 9.2, 63, 0.088, 18.4, steel, 8, 21)
        b.ball(x, 18.54, 63, 0.235, 0.235, 0.235, amber, 7, 5)
        b.box(x + 1.827, 16.81, 63, 3.65, 2.58, 0.053, 0xca3726)
      }
      for (let i = 0; i < 7; i++) {
        b.box(d * 22, 0.12, 54.4 + i * 8, 0.257, 0.08, 7.38, 0x89766d)
        b.box(d * 38, 0.41, 56 + i * 8, 4.54, 0.699, 1.642, granite, 23)
        b.box(d * 38, 1.08, 56 + i * 8, 4.15, 0.76, 1.47, 0x526d38)
      }
    }
  })
}

function sights(r, g) {
  const sg = r.signs
  landmark(r, g, '汉秀剧场', 5039, -462, 0.11, 93, 88, 61, (b) => {
    const ring = (y, a) => [
      sin(a) * (42 + 14 * sin((PI * y) / 62)),
      y,
      cos(a) * (42 + 14 * sin((PI * y) / 62)),
    ]
    b.cyl(0, 29.91, 0, 42.43, 59.845, 0x422823, 56, 0, 42)
    b.cyl(0, 4.517, 0, 46, 8.972, 0x5c3730, 54, 19)
    b.cyl(0, 59.08, 0, 45.55, 3.75, 0xac3d22, 54, 21)
    b.cyl(0, 61, 0, 41.53, 0.772, 0x736867, 54, 0)
    for (let j = 0; j < 13; j++) {
      let a = j * 3.983 + 8.195,
        t = ring(a, PI * 0.5)[0]
      b.cyl(0, a, 0, t - 1.451, 4.135, 0x541f1b, 63, 0, ring(a + 3.98, PI * 0.5)[0] - 1.451)
      b.torus(0, a, 0, t, 0.431, 0xff663c, 66, 20)
    }
    for (let i = 0; i < 90; i++) {
      let a = (i * TAU) / 90
      for (let j = 0; j < 13; j++) {
        let y = 8.25 + j * 3.986
        let p = ring(y, a),
          q = ring(y + 3.986, a),
          d = ring(y, a + TAU / 90),
          e = ring(y + 3.986, a + TAU / 90)
        b.beam(p, q, 0.884, i % 5 ? 0xc63b23 : 0xed5233, 5, i % 5 ? 0 : 20)
        b.face(p, d, e, q, 0x9e2518, 23)
        if (j % 2 === 0)
          b.beam(
            [p[0] * 1.011, p[1], p[2] * 1.011],
            [e[0] * 1.011, e[1], e[2] * 1.011],
            0.29,
            0xdc321e,
            4,
            20,
          )
      }
    }
    for (let a of [0, 1, 2, 3])
      b.wall(
        56.633 * sin((a * PI) / 2),
        32,
        56.633 * cos((a * PI) / 2),
        18,
        9.977,
        0xffffff,
        13,
        (-a * PI) / 2,
        plaque(sg, '汉 秀', '#991c0c', '#ffe6a6', 'old'),
      )
    b.torus(0, 9.275, 0, 48.275, 1.084, amber, 80, 20)
  })
  constellation(r)
  guangguFrontages(r,g)
  landmark(r, g, '洪山体育馆', 3731, 174, 0.04, 96, 79, 28, (b) => {
    b.cyl(0, 9, 0, 48.4, 18.16, 0xcbd4d3, 52, 22, 54.166)
    b.cyl(0, 19.6, 0, 58, 3.812, white, 48, 21, 54)
    b.cyl(0, 23.921, 0, 54.21, 4.756, 0xd3d1bf, 48, 0, 38)
    b.cyl(0, 26.504, 0, 37.72, 0.805, 0x887e73, 48)
    for (let i = 0; i < 40; i++) {
      const a = (i * TAU) / 40
      b.beam([48 * cos(a), 0.3, 48 * sin(a)], [54.676 * cos(a), 18, 54.676 * sin(a)], 0.843, trim, 5)
    }
    b.wall(
      0,
      13.784,
      54.4,
      21.9,
      4.549,
      0xffffff,
      13,
      0,
      plaque(sg, '洪 山 体 育 馆', '#e9ebe0', '#aa3f20'),
    )
  })
}
function qintai(r, g) {
  const sg = r.signs
  for (let n = 0; n < 2; n++) {
    let X = n ? -3179 : -3462,
      Z = n ? -1439 : -1486,
      t = n ? 0.13 : 0.17,
      L = n ? 54 : 103,
      D = n ? 41 : 54,
      H = n ? 23 : 30
    let name = n ? '琴台音乐厅' : '琴台大剧院'
    landmark(r, g, name, X, Z, t, L * 1.72, D * 1.55, H + 24, (b, y) => {
      b.box(0, 2.125, 0, L * 2 + 16, 4.24, D * 2.04, 0xbfc8be, 23)
      b.box(0, H * 0.5, -4, L * 1.78, H, D * 1.54, 0x7cc6d4, 22)
      if (!n) b.box(-24.84, H * 0.91, -13.5, 69.244, H * 1.1, 62, 0xd7dacf, 24)
      const shell = (u, v) =>
        H + 8.3 * cos(PI * 1.321 * u + 0.42) + 5 * cos(v * 2) + 5 * u + (n ? 0.944 : 3.752) * v
      const strips = n ? 21 : 34
      for (let i = 0; i < strips; i++) {
        let u = (i * 2) / strips - 1,
          u1 = u + 1.67 / strips
        const x = u * L,
          X = u1 * L
        const p = (a, v, d) => [a * L, shell(a, v) + d, v * (D + 6) + (n ? 0 : cos(a * PI) * 6)]
        for (let j = 0; j < 9; j++) {
          let k = (j * 2) / 9 - 1,
            m = k + 2 / 9
          b.face(p(u, k, 0), p(u, m, 0), p(u1, m, 0), p(u1, k, 0), 0xb3cac7, 21)
          b.face(p(u, k, 0), p(u, m, 0), p(u, m, -1.8), p(u, k, -1.8), white)
          b.face(p(u1, k, 0), p(u1, m, 0), p(u1, m, -1.8), p(u1, k, -1.8), 0xd7dddc)
        }
        for (let d of [-1, 1]) {
          const end = p(u, d, -0.52),
            right = p(u1, d, -0.52)
          const toe = [x * 0.876, 4.24, d * (D * 0.87)]
          b.beam(end, toe, 1.096, i % 3 === 0 ? 0xd7f1d3 : 0xe6ede5, 4)
          b.face(end, right, [right[0], right[1] - 1.65, right[2]], [end[0], end[1] - 1.65, end[2]], white)
          b.beam(end, right, 0.217, 0x93ffee, 5, 20)
          b.beam([end[0] + 0.7, end[1], end[2]], toe, 0.169, 0xb3fbe8, 4, 20)
        }
      }
      steps(b, 0, 0.018, D * 1.012, L * 1.69, 4.202, 22, 0.466, granite)
      b.box(0, 7.883, D * 0.961, L * 1.15, 6.893, 7.332, 0x38616e, 19)
      b.box(0, 11.822, D * 0.975, L * 1.27, 0.822, 13.845, white)
      b.wall(
        0,
        13.765,
        D * 1.024,
        25.491,
        4.91,
        0xffffff,
        13,
        0,
        plaque(sg, name, '#d4ebe6', '#0d5f5d', 'old'),
      )
    })
  }
  landmark(r, g, '琴台美术馆', -3980, -1537, 0.12, 189, 85, 24, (b, y) => {
    b.box(0, 4.44, 0, 202, 9.057, 85, 0x90bac7, 22)
    for (let j = 0; j < 28; j++) {
      let x = -108 + j * 7.92,
        h = 6.98 + 10.73 * (0.68 + 0.629 * cos(j * 0.49))
      for (let i = 0; i < 17; i++) {
        let z = i * 5.899 - 49,
          Y = max(1, h * 0.6 + 7 * cos(i * 0.24 + j * 0.217) + 5.91 * sin(i * 0.31) + 1.611)
        b.box(x, Y * 0.5, z, 7.756, Y, 5.834, 0xe5e3d6, 23, 0, i % 6 === 0 ? 0x7b9380 : 0xe7e3d6)
      }
    }
    b.wall(
      -28,
      6.543,
      51.199,
      29.554,
      4.804,
      0xffffff,
      13,
      0,
      plaque(sg, '琴台美术馆', '#fff0dc', '#333833', 'old'),
    )
  })
}
// Platform halls face the forecourt. Keep the vehicle corridor between the
// canopy and the plaza clear rather than placing decorative cars on the road.
function arrivals(sg, b, x, z, t, depth, span) {
  const y = b.y
  b.origin(x - depth * cos(t), y, z - depth * sin(t), t + PI / 2)
  const glass = 0x6196ae,
    frame = 0xc6d7d5,
    brass = 0xd6c098
  b.plane(0, 0.071, 56, span * 2 + 72, 117, 0xe4dfcd, 2)
  for (let i = -6; i <= 6; i++) {
    let u = i * 13.12
    if (Math.abs(u) > span) continue
    b.box(u, 5.61, 0.7, 12.98, 11.13, 1.78, glass, 22)
    b.box(u, 1.89, 1.77, 9.21, 3.78, 0.28, 0x243f49, 19)
    for (let j = -2; j <= 2; j++) {
      b.box(u + j * 2.244, 1.956, 1.926, 0.113, 3.91, 0.098, frame)
      if (j < 2) b.box(u + (j + 0.5) * 2.244, 1.399, 1.947, 2.19, 0.104, 0.08, 0xecbaa2, 20)
    }
    for (let s of [-1, 1]) {
      b.box(u + s * 5.223, 5.76, 1.729, 0.47, 11.396, 0.62, brass, 21)
      b.beam([u + s * 5.223, 3.886, 1.7], [u + s * 5.223, 6.848, 7.384], 0.194, frame)
    }
    b.box(u, 6.803, 4.525, 13.1, 0.256, 6.91, 0xa6bec3, 21)
    b.box(u, 6.943, 7.96, 13.128, 0.535, 0.247, 0xe0e5dd)
    b.box(u, 6.65, 7.82, 12.612, 0.118, 0.166, 0xffedc5, 20)
    b.box(u, 4.726, 1.827, 10.026, 1.684, 0.35, 0x154976)
    const text = i === 0 ? '欢迎来到武汉' : i < 0 ? '出站口　→' : '↑　进站口'
    b.wall(u, 4.739, 2.018, 8.2, 1.479, 0xffffff, 13, 0, sg.get(text, '#144470', '#fffdeb'))
  }
  for (let j = -20; j <= 20; j++) {
    const u = j * 4.15
    if (Math.abs(u) > span + 2 || Math.abs(u) < 6) continue
    b.cyl(u, 0.438, 9.73, 0.16, 0.816, steel, 7, 21)
    b.cyl(u, 0.657, 9.73, 0.166, 0.083, light, 7, 20)
  }
  for (let s of [-1, 1]) {
    const u = s * 25.9
    for (let i = 0; i < 6; i++) {
      let X = u + s * 12 * i,
        Z = 69 + 5 * sin(i)
      b.box(X, 0.352, Z, 6, 0.61, 2.44, granite)
      b.box(X, 0.662, Z, 6.145, 0.185, 2.576, 0xb8b0a4)
      for (let j = -1; j <= 1; j++) b.ball(X + j * 1.62, 1.06, Z, 1.18, 0.75, 1.13, 0x59824d, 7, 4)
      if (i % 2 === 0) {
        b.cyl(X, 4, Z, 0.147, 8, steel, 8)
        b.box(X, 8, Z, 4.781, 0.281, 0.41, steel)
        for (let k of [-1, 1]) b.box(X + k * 1.545, 7.865, Z, 1.72, 0.168, 0.364, light, 16)
      }
    }
    b.box(s * 15.98, 1.58, 77, 0.43, 3.028, 0.288, dark)
    b.box(s * 15.98, 3.472, 77, 6.86, 1.37, 0.324, dark)
    b.wall(
      s * 15.98,
      3.472,
      77.18,
      6.77,
      1.295,
      white,
      13,
      0,
      sg.get(s < 0 ? '← 公交站' : '地铁站 →', '#105572', '#fffdde'),
    )
  }
}
function stations(r, g) {
  const sg = r.signs
  landmark(r, g, '武汉站', 12367, -6610, -0.286, 246, 560, 77, (b) => {
    b.box(0, 9.55, 0, 246, 19.13, 569, 0xa5c4c9, 22)
    b.box(0, 24.554, 0, 250, 12.926, 281, blue, 22)
    for (let j = -4; j <= 4; j++) {
      let z = j * 61.72,
        w = 135 - abs(j) * 6.22
      const shape = (u, d) => [
        u * w,
        (34 + 26 * (1 - abs(j) * 0.18) + 12 * (1 - abs(u))) * (0.9 + 0.13 * cos(u * PI * 1.868)) +
          (1 - d * d) * 5.682,
        z + d * 30.62,
      ]
      for (let i = -16; i < 16; i++) {
        const u = i / 16,
          a = (i + 1) / 16
        for (let k = -3; k < 3; k++) {
          const v = k / 3,
            d = (k + 1) / 3
          let A = shape(u, v),
            B = shape(u, d),
            C = shape(a, d),
            D = shape(a, v)
          b.face(A, B, C, D, abs(k) < 2 && i % 4 === 0 ? 0x82aebb : 0xd3dce0, i % 4 === 0 ? 19 : 21)
          if (k === -3 || k === 2) b.beam(A, D, 1.186, white)
          if (i === -16 || i === 15) b.beam(A, B, 1.13, light, 5, 20)
        }
        if (i % 5 === 0) {
          let q = shape(u, 0)
          b.beam([q[0], 14, q[2]], [q[0], q[1], q[2]], 1.51, white, 6)
        }
      }
    }
    for (let s of [-1, 1]) {
      for (let i = -5; i <= 5; i++) {
        b.beam([s * 116, 12, i * 29.81], [s * 135, 49, i * 27.95], 1.815, white, 5)
        b.beam([s * 116, 12, i * 29.81], [s * 119, 56, i * 27.95 - 14], 1.059, white, 5)
      }
      b.box(s * 124.75, 25, 0, 4.12, 36, 218, 0x92bfd3, 22)
      b.wall(
        s * 136.22,
        42.88,
        0,
        59.171,
        13.861,
        0xffffff,
        13,
        (-s * PI) / 2,
        plaque(sg, '武 汉 站', '#ebeae3', '#bb301c'),
      )
    }
    arrivals(sg, b, 12367, -6610, -0.286, 126.55, 83)
  })
  landmark(r, g, '汉口站', -3919, -7926, -0.32, 498, 273, 81, (b) => {
    b.box(0, 9.314, 0, 486, 18.71, 258, 0xb8ada3, 10)
    b.box(0, 14.531, 109, 471.172, 28.992, 57.486, 0xd1b082, 10)
    for (let i = -4; i <= 4; i++) {
      let x = i * 54.46
      pointed(b, x, 18.94, -15, 54.21, 6.652, 206, steel, 21, 0.896)
      for (let j = -1; j <= 1; j++) arch(b, x + j * 15.613, 3.11, 138.349, 10.4, 19.012, stone, 0.875, true)
    }
    b.box(0, 28.88, 111, 489.177, 1.731, 63.459, stone)
    for (let s of [-1, 1]) {
      b.box(s * 192, 23.63, 111, 43.64, 47.64, 66.871, 0xb39368, 10)
      b.box(s * 192, 47.47, 111, 45.684, 2.486, 70.63, trim)
      pointed(b, s * 192, 48.74, 111, 42.13, 9.361, 63.83, 0x3c664d, 21, 0.53)
      for (let j = 0; j < 7; j++) column(b, s * (40 + j * 23.092), 1.37, 141, 2.481, 26.742, 0xe2c58d, true)
    }
    b.box(0, 26.821, 120, 58, 53.73, 52.263, 0xe3c198, 23)
    arch(b, 0, 3, 147, 35, 37, stone, 0.71, true)
    b.box(0, 54.42, 120, 62, 1.75, 56.712, trim)
    b.box(0, 63.04, 120, 25.571, 16.384, 25.57, stone)
    clocks(sg, b, 0, 62.83, 120, 25.57)
    pointed(b, 0, 71.36, 120, 29.847, 10.761, 29.847, 0x427763, 21, 0.357)
    b.wall(0, 46.928, 146.335, 37.119, 8.801, 0xffffff, 13, 0, plaque(sg, '汉 口 站', '#debe90', '#a42a1a'))
    steps(b, 0, 0.04, 146.65, 84.22, 3.02, 14, 0.582)
    for (let i = -4; i <= 4; i++) {
      const x = i * 3.72
      b.box(x, 6.21, 147.37, 3.66, 6.4, 0.282, 0x354a59, 19)
      b.box(x, 6.221, 147.62, 0.15, 6.327, 0.176, 0xe9cf9e)
      b.box(x, 5.168, 147.71, 3.61, 0.124, 0.19, light, 20)
    }
    b.box(0, 10.714, 148.31, 34.41, 1.634, 6.05, 0x896c4b, 21)
    b.wall(
      0,
      10.714,
      151.35,
      15.236,
      1.516,
      white,
      13,
      0,
      sg.get('↑ 进站口   出站口 →', '#614832', '#ffe9b7'),
    )
    b.plane(0, 0.066, 205, 396, 128, 0xf9f4df, 2)
  })
  landmark(r, g, '武昌站', 2138, 2106, 0.589, 184, 281, 37, (b) => {
    // North apron is shared with the bus terminal. The shed overhangs
    // a loading lane and passengers can walk beneath it.
    b.box(0, 9.339, 0, 172.51, 18.712, 281, 0xb6c7cb, 24)
    for(let x=-78;x<83;x+=24)b.box(x,9.2,-139,1.3,18.46,1.3,0xd8dcda)
    for (let j = -3; j <= 3; j++) pointed(b, j * 24.496, 18.66, 0, 24.141, 4.865, 322, 0xb8b9b3, 21, 0.816)
    for (let s of [-1, 1]) {
      b.box(s * 79.81, 17.67, 0, 26.444, 35.634, 199.421, blue, 22)
      b.box(s * 89.66, 35.629, 0, 32.61, 2.41, 211.531, 0xdcc290)
      b.box(s * 89.66, 37.231, 0, 31.422, 0.694, 211.425, light, 20)
      for (let i = -8; i <= 8; i++) {
        b.box(s * 94.28, 17.32, i * 11.87, 2.35, 35, 2.88, 0xe9d8b0)
        b.box(s * 94.28, 32.33, i * 11.87, 4.65, 5.31, 7.75, 0xe3cca2)
      }
      b.wall(
        s * 98.27,
        32.78,
        0,
        42.984,
        8.72,
        0xffffff,
        13,
        (-s * PI) / 2,
        plaque(sg, '武 昌 站', '#eae1c7', '#a6301f'),
      )
    }
    arrivals(sg, b, 2138, 2106, 0.589, 94.53, 75)
  })
}
export function places(r, g) {
  customs(r, g)
  gudesi(r, g)
  museum(r, g)
  academy(r, g)
  revolution(r, g)
  sights(r, g)
  qintai(r, g)
  stations(r, g)
}
