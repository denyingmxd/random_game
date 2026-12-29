import { T, P, Kit, mtext, canvas, canvasTexture, makeMaterial } from './kit.js'
import { TAU } from './space.js'
const W = 0xffffff
const stone = 0x41404a,
  lip = 0x66646b,
  bronze = 0xb0773f
// The curtain wall bends around the reading room. Flat panels on the chord
// let the deep recesses catch the low sun individually, even up close.
function facade(g, p, q, start, n, side, solid = true) {
  const { k, r } = g
  const dx = q[0] - p[0],
    dz = q[1] - p[1],
    x = (p[0] + q[0]) / 2,
    z = (p[1] + q[1]) / 2,
    a = -Math.atan2(dz, dx),
    w = Math.hypot(dx, dz),
    base = 6.85,
    dy = 3.59,
    h = dy * 5 + 0.65
  k.local(x, 0, z, a, () => {
    k.box(0, base + h / 2, -0.405, w + 0.13, h, 0.817, stone)
    k.box(0, base, -0.05, w + 0.205, 0.47, 0.86, 0x65646a)
    k.box(0, base - 0.207, 0.17, w + 0.164, 0.054, 0.14, 0xffcc82, 'light')
    k.box(0, base + h - 0.02, 0, w + 0.246, 0.28, 0.53, 0x817c76)
    k.box(0, base + h + 0.137, -0.01, w + 0.21, 0.027, 0.55, 0xc6ac86, 'metal')
    for (let i = 0; i < 5; i++) {
      const y = base + i * dy + 1.99
      const band = (i === 1 || i === 3) && side === 0 && Math.abs(x) < 22
      const count = Math.max(1, Math.round(w / 2.72))
      const step = w / count
      // Narrow vertical openings are alternately recessed and flush.
      for (let j = 0; j < count; j++) {
        const u = (j + 0.5) * step - w / 2
        const wide = band || (i + start + j * 3) % 5 === 1
        const dark = r() < 0.39
        const tint = dark ? 0x7d849c : r() < 0.5 ? 0xffdfaf : 0xfff0da
        const gw = step * (wide ? 0.958 : 0.674)
        k.box(u, y, 0.012, gw + 0.13, 2.59, 0.042, 0x151c26)
        k.plane(
          u,
          y,
          0.04,
          gw,
          2.46,
          tint,
          dark ? 'office' : 'cuBooks',
          0,
          0,
          dark ? [r(0.012, 0.85), r(0.034, 0.86), 0.055, 0.084] : [r(0.002, 0.853), 0.675, 0.135, 0.312]
        )
        k.box(u - 0.38, y, 0.115, 0.046, 2.57, 0.147, 0x383841, 'metal')
        if (!wide) k.box(u + gw / 2 + 0.13, y, 0.15, 0.168, 2.72, 0.37, 0x585962)
      }
      k.box(0, y - 1.34, 0.13, w + 0.116, 0.125, 0.295, lip)
      k.box(0, y + 1.306, 0.072, w + 0.104, 0.071, 0.199, 0x312f35)
    }
    const count = Math.round(w / 0.575)
    for (let j = 0; j < count; j++) {
      const u = ((j + 0.5) / count) * w - w * 0.5
      k.box(
        u,
        base + h * 0.49,
        0.237,
        j % 4 === 0 ? 0.148 : 0.051,
        h - 0.42,
        j % 4 === 0 ? 0.36 : 0.216,
        j % 4 ? 0x73717a : 0x484950
      )
    }
    if (side !== 0 || Math.abs(x) > 5.6) {
      for (let j = 0; j < Math.ceil(w / 3.4); j++) {
        const u = ((j + 0.5) / Math.ceil(w / 3.4)) * w - w * 0.5
        k.box(u, 3.37, -0.74, 0.306, 6.74, 0.61, bronze)
        k.box(u + 0.105, 3.37, -0.425, 0.056, 6.74, 0.066, 0xffda8e, 'light')
        if (solid)
          g.solid(
            x + Math.cos(a) * u - Math.sin(a) * 0.74,
            z - Math.sin(a) * u - Math.cos(a) * 0.74,
            0.338,
            0.63,
            6.89,
            a,
            'post',
            0,
            false
          )
      }
    }
    if (solid) g.solid(x - 0.4 * Math.sin(a), z - 0.4 * Math.cos(a), w, 0.88, base + h, a, 'block', base, false)
  })
}
function bookcase(g, x, z, a = 0, w = 5.6) {
  const { k, r } = g
  k.local(x, 0, z, a, () => {
    k.box(0, 1.34, 0, w, 2.68, 0.77, 0x694328)
    for (let s of [-1, 1]) {
      k.plane(
        0,
        1.36,
        0.39 * s,
        w - 0.12,
        2.42,
        0xe5d4bc,
        'cuBooks',
        s < 0 ? Math.PI : 0,
        0,
        [0.005, 0.752, 0.175, 0.154]
      )
      for (let n = 0; n <= 6; n++) k.box(0, 0.12 + 0.405 * n, s * 0.423, w, 0.061, 0.163, 0xae7646)
      for (let i = 0; i < 11; i++)
        k.box(
          r(-w * 0.45, w * 0.45),
          0.365 + Math.floor(r(0, 6)) * 0.405,
          s * 0.43,
          r(0.037, 0.083),
          r(0.197, 0.322),
          0.12,
          r() < 0.5 ? 0xd0a671 : 0x575966
        )
    }
    for (let i = 0; i <= 4; i++) k.box((i / 4 - 0.5) * w, 1.335, 0, 0.062, 2.68, 0.956, 0x966a4a)
    k.box(0, 2.69, 0, w + 0.18, 0.138, 1.22, 0x9c6844)
    k.box(0, 2.613, 0, w, 0.043, 1.17, 0xffda91, 'light')
  })
  g.solid(x, z, w, 0.98, 2.73, a, 'shelf')
}
function desk(g, x, z) {
  const { k } = g
  k.local(x, 0, z, 0, () => {
    k.box(0, 0.79, 0, 3.34, 0.108, 1.3, 0xa0653e)
    k.box(0, 1.06, 0, 2.22, 0.24, 0.098, 0x6a635c)
    k.box(0, 1.19, 0, 2.25, 0.038, 0.13, 0xffdeb0, 'light')
    for (let s of [-1, 1]) {
      k.box(s * 1.45, 0.44, 0, 0.087, 0.85, 1.18, 0x4f3832)
      for (let t of [-1, 1]) {
        k.box(s * 0.775, 0.47, t * 0.8, 0.55, 0.093, 0.52, 0xb38151)
        k.box(s * 0.775, 0.74, t * 1.054, 0.58, 0.599, 0.066, 0xba8451)
        k.cyl(s * 0.775, 0.248, t * 0.8, 0.074, 0.132, 0.49, 0x353137, 'solid', 6)
        k.box(s * 0.91, 0.855, t * 0.38, 0.37, 0.031, 0.29, 0xf1e9d6, 'solid', s * 0.31)
        k.box(s * 0.91, 0.879, t * 0.38, 0.37, 0.022, 0.29, t === 1 ? 0xa75332 : 0x546071, 'solid', s * 0.31)
      }
    }
  })
  g.solid(x, z, 3.31, 2.13, 0.91, 0, 'desk')
}
function inside(g) {
  const { k, street } = g
  for (let side of [-1, 1]) {
    const a = -P * side
    const x = side * 16
    k.box(x, 3.25, 36.1, 0.36, 6.5, 31.81, 0x845734)
    for (let part of [28, 44]) {
      k.plane(x - side * 0.2, 3.23, part, 15.9, 5.52, 0xffdeaa, 'cuBooks', a, 0, [0, 0.667, 1, 0.33])
      k.box(x - side * 0.297, 6.11, part, 0.27, 0.153, 15.9, 0xffcd7c, 'light')
    }
    g.solid(x, 36.1, 0.36, 31.81, 6.5, 0, 'block')
    for (let z of [26.2, 31, 36.6, 42.2, 47.1]) bookcase(g, side * 12.16, z, 0, 5.87)
    for (let z of [26.8, 34.9, 43]) {
      desk(g, side * 5.57, z)
      k.rod([side * 5.57, 3.26, z], [side * 5.57, 6.45, z], 0.024, 0x352c2b)
      k.box(side * 5.57, 3.54, z, 3, 0.19, 0.2, 0x553422)
      k.box(side * 5.57, 3.427, z, 2.93, 0.061, 0.19, 0xffefce, 'light')
      street.glow(side * 5.57, z, 5, 6, '#ffab5c', 0.73)
    }
    for (let z of [21.08, 50.9]) {
      k.box(9.94 * side, 3.29, z, 12.19, 6.64, 0.124, 0x83a9bf, 'cuPane')
      g.solid(9.94 * side, z, 12.27, 0.15, 6.56, 0, 'glass')
      for (let i = 0; i <= 6; i++) k.box((3.92 + i * 2.024) * side, 3.26, z, 0.081, 6.52, 0.27, 0x785d4b)
      k.box(9.94 * side, 3.46, z, 12.19, 0.091, 0.21, 0x725944)
      k.box(9.94 * side, 1.16, z, 12.19, 0.103, 0.14, 0xedca91, 'light')
      k.box(0, 4.87, z, 7.73, 3.12, 0.181, 0x98a3ba, 'cuPane')
      k.box(0, 3.26, z, 7.78, 0.23, 0.243, 0x3a322e)
    }
    for (let i = 0; i < 12; i++) {
      const z = 21.9 + i * 2.52
      k.box(side * 8.28, 6.455, z, 16.44, 0.15, 0.101, 0xb17c46)
      k.box(side * 2.48, 6.31, z, 1.56, 0.06, 0.095, 0xffdc98, 'light')
    }
  }
  street.slab(0, 36, 31.8, 32, '#956c53')
  street.slab(0, 36, 6.1, 32, '#d7bd98')
  street.glow(0, 35, 8.9, 19, '#ffc285', 0.54)
  for (let t of [0, 1, 2]) {
    const y = 5.86 - t * 0.37
    k.ring(0, y, 36.55, 2.16 - t * 0.49, 0.053, 0xffde9b, 'light', P, 0, 46)
    for (let b of [0, 2.094, 4.189]) {
      const x = (2.16 - t * 0.49) * Math.cos(b),
        z = 36.55 + (2.16 - t * 0.49) * Math.sin(b)
      k.rod([x, y, z], [x, 6.53, z], 0.013, 0xccb599)
    }
  }
  g.plate(0, 4.28, 51.038, 0, 7.32, 1.52, '大学图书馆', 'UNIVERSITY LIBRARY', '#ffe6bc', '#352c2a')
  g.plate(
    0,
    4.28,
    21.21,
    0,
    7.32,
    1.52,
    '中园   ↑   上园',
    'MIDDLE CAMPUS    /    UPPER CAMPUS',
    '#ffe6bc',
    '#352c2a'
  )
  for (let side of [-1, 1]) {
    g.solid(side * 3.11, 52.54, 0.4, 1.28, 0.93, 0, 'gate')
    k.box(side * 3.11, 0.475, 52.54, 0.37, 0.95, 1.28, 0x454547, 'metal')
    k.box(side * 3.11, 0.974, 52.54, 0.323, 0.061, 1.19, 0x6af3cb, 'light')
  }
}
export function universityLibrary(g) {
  const { k, street } = g
  const front = (i) => [-36 + 4.5 * i, 55 - 7.6 * ((i - 8) / 8) ** 2]
  for (let i = 0; i < 16; i++) {
    const p = front(i),
      q = front(i + 1)
    facade(g, p, q, i, 16, 0)
    const x = p[0] + 2.25,
      end = (p[1] + q[1]) / 2 - 0.42
    k.box(x, 15.995, (end + 20) * 0.5, 4.54, 18.38, end - 20, 0x35323c)
    k.box(x, 6.574, (end + 20) * 0.5, 4.55, 0.36, end - 19.3, 0x976542)
    g.solid(x, (end + 20) * 0.5, 4.53, end - 20, 25.29, 0, 'block', 6.4, false)
  }
  // Opposite facade and the two short ends.
  for (let i = 0; i < 8; i++) facade(g, [36 - i * 9, 20], [27 - i * 9, 20], i, 8, 2)
  for (let i = 0; i < 4; i++) {
    facade(g, [36, 47.4 - i * 6.85], [36, 40.55 - i * 6.85], i, 4, 1)
    facade(g, [-36, 20 + i * 6.85], [-36, 26.85 + i * 6.85], i, 4, 3)
  }
  for (let side of [-1, 1]) {
    k.box(side * 24.91, 3.36, 34.5, 17.71, 6.72, 25.2, 0x4b3d36)
    g.solid(side * 24.91, 34.5, 17.71, 25.2, 6.8, 0, 'block')
    for (let [x, z, a, w] of [
      [side * 24.91, 47.128, 0, 17.62],
      [side * 33.785, 34.5, side * P, 25.17],
      [side * 24.91, 21.88, Math.PI, 17.62],
    ]) {
      k.plane(x, 3.2, z, w, 6.18, W, 'cuBooks', a, 0, [0, 0.671, 1, 0.323])
      const count = Math.ceil(w / 0.534)
      k.local(x, 0, z, a, () => {
        for (let j = 0; j < count; j++)
          k.box(((j + 0.5) * w) / count - w / 2, 3.21, 0.34, 0.153, 6.54, 0.68, 0xab6d36, 'solid', 0.176)
      })
    }
    const cx = side * 21.55
    // Pools are inset into the paving. The inner lip blocks cars at the edge.
    street.slab(cx, 62.6, 33.48, 14.38, '#00f4ff')
    g.solid(cx, 62.6, 33.35, 14.32, 1.86, 0, 'water', 0, false)
    for (let j of [-1, 1]) {
      k.box(cx + j * 16.88, 0.108, 62.6, 0.36, 0.245, 14.81, 0x646164)
      k.box(cx, 0.108, 62.6 + j * 7.28, 33.76, 0.245, 0.39, 0x77716c)
      k.box(cx, 0.149, 62.6 + j * 7.07, 33.48, 0.035, 0.049, 0xffdc8e, 'light')
    }
    for (let i = 0; i < 8; i++) {
      const x = (7.62 + i * 4.08) * side
      k.box(x, 0.13, 69.83, 0.72, 0.32, 0.644, 0x3b3936)
      k.box(x, 0.302, 69.83, 0.67, 0.069, 0.56, 0xffe5a3, 'light')
      street.glow(x, 70.25, 2.2, 2.1, '#ffb757', 0.67)
    }
    street.glow(cx, 54.22, 21, 7.4, '#ffa353', 0.62)
    for (let x of [10, 23, 33]) g.tree(x * side, 15.25, 8 + g.r(0, 4))
    g.bed(side * 12.1, 73.24, 12.31, 1.73, 0.46, true, true)
    g.bed(side * 32.8, 73.24, 8.96, 1.81, 0.54, true, true)
    g.lamp(side * 4.36, 60.34, side * P, 0.93, true)
    g.lamp(side * 4.36, 66.24, side * P, 0.93, true)
    g.cycle(side * 42.4, 52.84, side * P, 6)
  }
  k.box(0, 6.816, 55.32, 17.62, 2.68, 0.55, 0x292734)
  k.box(0, 8.18, 55.38, 17.64, 0.113, 0.62, 0xa98d5f)
  g.plate(
    0,
    6.869,
    55.609,
    0,
    16.44,
    2.07,
    '香港中文大学（深圳）',
    'THE CHINESE UNIVERSITY OF HONG KONG, SHENZHEN',
    '#fff1d5',
    '#292734',
    { scale: 0.541, weight: 700 }
  )
  g.plate(0, 7.44, 19.44, Math.PI, 13.25, 2, '大学图书馆', 'UNIVERSITY LIBRARY', '#fff3e1', '#292734')
  k.box(0, 25.24, 36, 59.4, 0.37, 27.48, 0x4b4b51)
  for (let x of [-25, -13, 18, 25]) {
    k.box(x, 26.47, 30, 5.43, 2.38, 5.15, 0x898887)
    for (let i = 0; i < 8; i++) k.box(x, 25.58 + i * 0.25, 32.606, 4.97, 0.067, 0.18, 0x3a3a44)
  }
  inside(g)
  g.flush()
}
