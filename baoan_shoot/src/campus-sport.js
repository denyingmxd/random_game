import { P } from './kit.js'
import { TAU } from './space.js'
import { courts } from './campus-ground.js'

function mast(g, x, z, a, h = 16) {
  const k = g.k
  k.local(x, 0, z, a, () => {
    k.cyl(0, h / 2, 0, 0.102, 0.245, h, 0x87858a, 'solid', 8)
    k.box(0, h, -0.22, 3.82, 1.77, 0.267, 0x353848)
    for (let s of [-1, 1]) {
      k.rod([0, h - 2.9, 0], [1.58 * s, h + 0.2, -0.4], 0.084, 0x7e7373)
      for (let i = -2; i <= 2; i++) {
        k.box(i * 0.72, h + s * 0.39, 0, 0.62, 0.62, 0.32, 0xbdc1c1, 'solid', 0, -0.25)
        k.plane(i * 0.72, h + s * 0.39, 0.197, 0.53, 0.46, 0xecfaff, 'light', 0, -0.25)
      }
    }
    k.plane(0, h, 0.52, 12.4, 6.3, 0xb0c3de, 'glow')
    k.plane(0, h, 0.43, 29, 8, 0x495978, 'glow')
    k.box(0, 0.43, 0, 0.77, 0.86, 0.72, 0x878589)
  })
  g.solid(x, z, 0.58, 0.59, h, 0, 'post')
  g.street.glow(x + Math.sin(a) * 9.4, z + Math.cos(a) * 9.4, 23, 25, '#ddeaff', 0.245)
}
function frame(g, x, z, a) {
  const k = g.k
  k.local(x, 0, z, a, () => {
    for (let s of [-1, 1]) {
      const u = s * 3.54
      k.cyl(u, 1.21, 0, 0.074, 0.074, 2.42, 0xf4f4e4, 'solid', 6)
      k.rod([u, 0, -1.61], [u, 2.4, -0.72], 0.037, 0xf3ecdb)
      k.rod([u, 2.396, 0], [u, 2.396, -0.73], 0.044, 0xf3ecdb)
      k.plane(u, 1.16, -0.64, 1.27, 2.32, 0xe8e5d9, 'cuNet', P, 0, [0, 0, 8, 15])
    }
    k.rod([-3.59, 2.41, 0], [3.59, 2.41, 0], 0.077, 0xe6e5d4)
    k.plane(0, 1.17, -1.12, 7.1, 2.54, 0xf1ebe0, 'cuNet', 0, 0.357, [0, 0, 39, 13])
    k.plane(0, 2.36, -0.385, 7.17, 0.757, 0xdedeca, 'cuNet', 0, P, [0, 0, 39, 4])
  })
  g.solid(x, z - 1.07 * Math.cos(a), 7.15, 0.238, 2.42, a, 'net')
}
function hoop(g, x, z, a) {
  const k = g.k
  k.local(x, 0, z, a, () => {
    k.box(0, 0.437, 0, 1.18, 0.88, 1.41, 0x1f6069)
    k.box(0, 0.93, -0.18, 0.39, 0.92, 0.49, 0x2a7983)
    k.rod([0, 1, -0.19], [0, 3.6, 1.43], 0.107, 0x43898d)
    k.rod([0, 0.76, -0.15], [0, 2.79, 0.385], 0.068, 0x468187)
    k.box(0, 3.64, 1.37, 1.91, 1.23, 0.093, 0x87afc0, 'cuPane')
    for (let s of [-1, 1]) {
      k.box(0.926 * s, 3.64, 1.4, 0.061, 1.26, 0.092, 0xf8efdc)
      k.box(0, 3.64 + s * 0.604, 1.4, 1.91, 0.063, 0.088, 0xf8efdc)
      k.box(0, 3.32 + s * 0.211, 1.45, 0.65, 0.046, 0.056, 0xae3827)
      k.box(s * 0.29, 3.32, 1.45, 0.052, 0.46, 0.064, 0xb13724)
    }
    k.ring(0, 3.05, 1.791, 0.252, 0.025, 0xe54d23, 'solid', P, 0, 14)
    for (let j = 0; j < 9; j++) {
      const t = (j * TAU) / 9
      k.rod(
        [0.163 * Math.sin(t + 0.53), 2.6, 1.79 + 0.163 * Math.cos(t + 0.53)],
        [0.25 * Math.sin(t), 3.05, 1.79 + 0.25 * Math.cos(t)],
        0.012,
        0xe6ddcb,
        'solid',
        3
      )
    }
    k.box(0, 0.89, 0.426, 0.31, 0.81, 0.128, 0x258f96)
  })
  g.solid(x, z, 1.14, 1.52, 1.44, a, 'post')
  g.solid(x + Math.sin(a) * 1.38, z + Math.cos(a) * 1.38, 1.84, 0.17, 4.24, a, 'board', 3.07, false)
}
export function track(g) {
  const { k } = g
  frame(g, -109, 26.53, 0)
  frame(g, -109, 83.49, Math.PI)
  for (let side of [-1, 1]) {
    for (let z of [18.9, 91.1]) mast(g, -109 + side * 28.43, z, -side * P, 16.72)
    for (let z of [28.5, 81.7]) {
      g.bench(-109 + side * 26.35, z, -side * P)
      g.solid(-109 + side * 26.35, z, 1.97, 3.33, 1.135, 0, 'crate')
      k.box(-109 + side * 26.35, 0.534, z, 1.946, 1.068, 3.29, 0x294b5a)
      k.box(-109 + side * 26.35, 0.95, z, 1.977, 0.09, 3.32, 0xffdd98, 'light')
    }
  }
  // Cantilevered west stand, alternating banks of seats and deep stairwells.
  for (let i = 0; i < 10; i++) {
    const y = 0.37 + i * 0.672,
      x = -160.4 - i * 1.226
    k.box(x, y * 0.5, 55, 1.29, y, 67.7, 0xa99d92)
    k.box(x + 0.647, y - 0.08, 55, 0.09, 0.087, 67.73, 0xe1ceb1)
    for (let col = 0; col < 6; col++) {
      const z = 25.4 + col * 11.56
      k.box(x, y + 0.25, z, 0.654, 0.32, 9.24, col % 2 ? 0x917db8 : 0x664786)
      k.box(x - 0.308, y + 0.53, z, 0.136, 0.448, 9.24, col % 2 ? 0x685588 : 0x623b73)
      if (i % 2 === 0)
        for (let n = 0; n < 9; n++) k.box(x - 0.22, y + 0.47, z - 4.4 + n * 1.11, 0.32, 0.33, 0.047, 0xc0abab)
    }
  }
  g.solid(-165.99, 55, 12.67, 67.74, 7.34, 0, 'stand')
  k.box(-175.18, 6.94, 55, 6.1, 13.88, 68, 0x674643)
  g.solid(-175.18, 55, 6.16, 68, 13.91, 0, 'block')
  k.box(-167.5, 15, 55, 22, 0.761, 72.42, 0xdbd8d4, 'solid', 0, 0, 0.124)
  k.box(-156.58, 16.11, 55, 0.229, 0.42, 72.5, 0xffe6c4, 'light')
  for (let i = 0; i < 11; i++) {
    const z = 21.72 + i * 6.696
    k.rod([-175, 8, z], [-157, 15.66, z], 0.176, 0x9a9694)
    k.rod([-175, 13, z], [-157, 15.66, z], 0.123, 0xe6d7b6)
    k.box(-163, 15.04, z, 11.6, 0.082, 0.29, 0xfcf0e1, 'light', 0, 0, 0.131)
  }
  g.plate(
    -156.54,
    15.84,
    55,
    P,
    25.4,
    2.86,
    '香港中文大学（深圳）',
    'UNIVERSITY SPORTS FIELD',
    '#ffdd9d',
    '#4b2550'
  )
  for (let z of [34, 55, 76]) {
    g.plate(-158.92, 1.11, z, P, 20.6, 1.37, 'CUHK(SZ)    ·    ATHLETICS', '', '#fff0cd', '#51224c')
    k.box(-158.99, 1, z, 0.129, 1.85, 20.76, 0x493643)
    g.solid(-158.99, z, 0.16, 20.76, 1.86, 0, 'sign')
  }
  for (let i = 0; i < 4; i++) g.bench(-74.7, 38.1 + i * 11.32, -P)
  g.sign(-87.87, 99, 0, '田径场', 'ATHLETICS FIELD', '↑  ')
  g.flush()
}
export function sportCourts(g) {
  const { k } = g
  for (const [x, z] of courts) for (let s of [-1, 1]) hoop(g, x + 14.8 * s, z, -s * P)
  for (let s of [-1, 1]) {
    const x = 105 + 35.9 * s
    for (let z of [-111, -145, -173, -194]) mast(g, x, z, -s * P, 12.23)
    for (let z of [-126, -181]) g.bench(x - s * 1.32, z, -s * P)
    for (let j of [-194.9, -111]) {
      const at = 105 + 21.2 * s
      k.plane(at, 1.55, j, 28.75, 3.1, 0x255862, 'cuNet', 0, 0, [0, 0, 148, 16])
      g.solid(at, j, 28.7, 0.12, 3.1, 0, 'net', 0, false)
      for (let i = 0; i <= 8; i++) k.box(at - 14.38 + i * 3.595, 1.57, j, 0.112, 3.14, 0.125, 0x336368)
      k.box(at, 3.1, j, 28.82, 0.119, 0.12, 0x356a71)
    }
  }
  for (const z of [-145, -171]) {
    for (let x of [88, 122]) {
      const m = x === 88 ? 1 : -1
      k.box(x, 0.498, z, 6.84, 0.97, 1.27, 0x275660)
      k.box(x, 1.028, z, 6.96, 0.17, 1.38, 0xac7651)
      g.solid(x, z, 6.86, 1.33, 1.08, 0, 'bench')
      g.plate(
        x,
        0.52,
        z + 0.646,
        0,
        5.99,
        0.631,
        'UPPER CAMPUS   /   ' + (m > 0 ? 'A' : 'B'),
        '',
        '#f3dcb6',
        '#2c545e'
      )
    }
  }
  g.sign(114.3, -108.3, 0, '上园球场', 'UPPER CAMPUS COURTS')
  g.cycle(128.5, -106.4, 0, 9)
  g.flush()
}
