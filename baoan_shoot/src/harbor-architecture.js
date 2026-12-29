import { T, V, P, Kit, canvas, canvasTexture, makeMaterial } from './kit.js'
import { random } from './space.js'
import { crop } from './mall.js'
import {
  fineDetails,
  label,
  localPoint,
  sides,
  white,
  warm,
  pearl,
  dark,
  surface,
  tube,
} from './harbor-detail.js'
import { parasol } from './harbor-market.js'

const trim = 0xb8b6b4,
  honey = 0xffc888,
  steel = 0x394349
const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos

// The theatre faces the bay. Soft uplights are baked into the ribbed wall,
// keeping the deep overhang readable without adding scene lights.
function auditoriumWall() {
  const rnd = random(24021),
    w = 1024,
    h = 1024
  const c = canvas(w, h)
  const wash = c.createLinearGradient(0, 0, 0, h)
  wash.addColorStop(0, '#34363c')
  wash.addColorStop(0.67, '#615544')
  wash.addColorStop(1, '#b07e39')
  c.fillStyle = wash
  c.fillRect(0, 0, w, h)
  c.globalCompositeOperation = 'lighter'
  c.save()
  c.scale(1, 1.84)
  for (const x of [122, 515, 905]) {
    const y = (h + 53) / 1.84
    const s = c.createRadialGradient(x, y, 0, x, y, 487)
    s.addColorStop(0, '#fffab5')
    s.addColorStop(0.157, '#d6994c')
    s.addColorStop(0.43, '#643f29')
    s.addColorStop(1, '#120f0900')
    c.fillStyle = s
    c.fillRect(-10, -10, w + 20, h)
  }
  c.restore()
  c.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 170; i++) {
    c.fillStyle = 'rgba(16,13,14,' + rnd(0.218, 0.484) + ')'
    c.fillRect(i * 6, 0, 1.5, h)
    c.fillStyle = 'rgba(255,224,179,' + rnd(0.049, 0.244) + ')'
    c.fillRect(i * 6 + 2, 0, 1.1, h)
  }
  for (let i = 0; i < 18; i++) {
    c.fillStyle = '#14121842'
    c.fillRect(0, i * 60, w, 1)
  }
  return makeMaterial({ map: canvasTexture(c), vertexColors: true })
}
function theatre(scene, space, street) {
  const k = new Kit(),
    cx = -109,
    cz = 211,
    angle = 1.308
  const box = (x, z, w, d, h, base = 0, kind = 'block') =>
    space.add(...localPoint(cx, cz, angle, x, z), w, d, h, angle, kind, base)
  const light = (x, z, w, d, c, a) => street.glow(...localPoint(cx, cz, angle, x, z), w, d, c, a, angle)
  box(0, -0.9, 43.8, 28.4, 10.41)
  box(0, -3.38, 31.88, 21.69, 40.179, 10.4)
  box(0, 0, 52.516, 35.24, 6.483, 5.667)
  street.shade(cx, cz, 36, 24, 0.95, angle)
  const wall = auditoriumWall()
  // Broad podium, recessed double-height glass doors, bronze fins, and
  // a narrower stage tower with the two sharply leaning exterior cheeks.
  k.box(0, 3.097, -0.906, 43.741, 6.194, 28.266, 0x263343)
  k.box(0, 5.954, 0, 52.56, 0.537, 35.227, 0xaba8a1)
  k.box(0, 6.348, 0, 52.85, 0.299, 35.469, 0xe1d8d1)
  k.box(0, 6.147, 0, 52.923, 0.121, 35.517, 0xe4b783, 'light')
  k.box(-0.22, 8.164, -1.579, 42.98, 3.846, 27.062, pearl)
  k.box(0, 8.217, 10.964, 42.899, 3.803, 4.15, 0xc9b69a)
  k.box(0, 10.199, 10.911, 42.919, 0.127, 4.391, 0xffda97, 'light')
  k.box(0, 25.163, -3.395, 31.85, 29.927, 21.683, 0x7e7974)
  k.plane(0, 25.149, 7.481, 31.39, 29.838, white, wall)
  k.box(0, 40.327, 0.816, 36.675, 0.473, 30.134, 0xd5d1c9)
  k.box(0, 40.257, 15.078, 36.588, 0.192, 0.206, 0xdbcfc6, 'metal')
  k.box(0, 40.59, 0.125, 34.923, 0.06, 27.583, 0x797a7b)
  for (let j = -5; j <= 5; j++) k.box(j * 3.099, 40.642, 0.212, 0.096, 0.051, 27.314, 0x9a9791)
  for (const s of sides) {
    k.box(16.879 * s, 40.849, 0.176, 0.264, 0.526, 27.238, 0xb2b3b0)
    k.box(0, 40.861, 0.176 + s * 13.471, 33.677, 0.514, 0.268, 0xc4c1bd)
    k.box(s * 8.264, 41.132, -7.567, 11.861, 0.977, 4.917, 0x757878)
    for (let i = -4; i <= 4; i++) k.box(s * 8.264 + i * 1.204, 41.677, -7.567, 0.925, 0.106, 4.331, 0x454e59)
    k.box(s * 16.84, 41.197, 13.543, 0.213, 0.23, 0.231, 0xff6547, 'light')
  }
  k.box(0, 10.625, 7.661, 27.89, 0.184, 0.494, 0x674427, 'metal')
  for (let i = 0; i < 13; i++) {
    const u = (i - 6) * 2.247
    k.cyl(u, 10.595, 8.407, 0.228, 0.236, 0.228, steel, 'metal', 7)
    k.cyl(u, 10.734, 8.407, 0.192, 0.172, 0.061, honey, 'light', 7)
    k.plane(u, 11.726, 8.443, 3.9, 5.721, 0x8c552e, 'glow')
  }
  for (const s of sides) {
    k.box(0, 3.191, s > 0 ? 13.287 : -15.072, 44.04, 5.571, 0.079, 0x36515e, 'glass')
    // Walls sweep toward the roof. The wing widens on the seaward side.
    const foot = 15.144 * s,
      tip = 16.857 * s
    const edge = (y, u, v) => [
      foot + ((tip - foot) * (y - 5.916)) / 34.564 + u,
      y,
      9.738 + (y - 5.916) * 0.178 + v,
    ]
    const f0 = edge(5.916, -1.583, 0),
      f1 = edge(5.916, 1.583, 0)
    const t0 = edge(40.507, -1.583, 0),
      t1 = edge(40.507, 1.583, 0)
    const b0 = edge(5.916, -1.583, -23.7),
      b1 = edge(5.916, 1.583, -23.7)
    const r0 = edge(40.507, -1.583, -29.324),
      r1 = edge(40.507, 1.583, -29.324)
    surface(
      k,
      [
        [f0, f1],
        [t0, t1],
      ],
      pearl
    )
    surface(
      k,
      [
        [b1, b0],
        [r1, r0],
      ],
      0xaaa49e
    )
    surface(
      k,
      [
        [b0, f0],
        [r0, t0],
      ],
      s < 0 ? 0xddd7d0 : 0xccaa79
    )
    surface(
      k,
      [
        [f1, b1],
        [t1, r1],
      ],
      s < 0 ? 0xcbaa79 : 0xddd7d0
    )
    k.rod(f0, t0, 0.042, 0xf0c993, 'light', 4)
    k.rod(f1, t1, 0.031, 0xe4cba1, 'light', 4)
    // Vertical cladding seams and recessed wall lights, visible from the
    // market on the north side and from the sea walk on the south side.
    for (let j = 0; j < 21; j++) {
      const f = j / 20
      k.rod(
        edge(6.491, 1.598 * s, -23.7 * f),
        edge(40.463, 1.598 * s, -29.324 * f),
        0.052,
        0xa8a7a6,
        'solid',
        4
      )
    }
    for (let j = 0; j <= 12; j++) {
      const y = 6.519 + 2.746 * j
      k.rod(edge(y, -1.582, 0.017), edge(y, 1.582, 0.017), 0.029, 0xaba9a6, 'solid', 4)
    }
    k.box(s * 21.897, 2.824, -0.849, 0.166, 5.649, 28.142, 0x303e4c, 'glass')
    for (let i = 0; i < 12; i++) {
      const v = -13.7 + i * 2.333
      k.box(s * 22.007, 2.808, v, 0.236, 5.604, 0.094, trim, 'metal')
      if (i % 3 === 0) k.box(s * 22.15, 2.898, v, 0.054, 5.574, 0.076, honey, 'light')
    }
    k.box(s * 25.896, 5.679, 0, 0.067, 0.081, 34.84, warm, 'light')
    for (let j = 0; j < 3; j++) {
      const z = -10.4 + 10.42 * j
      k.box(s * 24.291, 2.868, z, 0.479, 5.742, 0.49, 0x958775, 'metal')
      box(s * 24.291, z, 0.484, 0.5, 5.783, 0, 'pier')
    }
    // Rarely seen service face of the stage, including the loading bay.
    k.local(0, 0, s > 0 ? 13.371 : -15.127, s > 0 ? 0 : pi, () => {
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 10.82
        k.plane(
          x,
          2.562,
          0.03,
          10.78,
          5.121,
          i % 2 ? 0xd0bd9e : 0xa9acb1,
          'shop',
          0,
          0,
          [0.067, 0.684, 0.798, 0.248]
        )
      }
      for (let j = -9; j <= 9; j++) {
        const x = j * 2.357
        k.box(x, 2.839, 0.117, 0.1, 5.708, 0.178, 0x665444, 'metal')
        k.box(x + 0.047, 5.543, 0.21, 2.389, 0.083, 0.078, warm, 'light')
        if (j % 4 === 0) k.box(x, 2.786, 0.269, 0.082, 5.421, 0.063, 0xfed994, 'light')
      }
      for (const b of sides) {
        k.box(b * 12.58, 2.911, 1.795, 0.331, 5.822, 0.391, 0xb7a999, 'metal')
        k.box(b * 19.26, 2.914, 0.264, 2.82, 4.849, 0.137, steel)
        k.plane(b * 19.26, 2.942, 0.343, 2.676, 4.659, white, 'ads', 0, 0, crop(b < 0 ? 0 : 1))
        k.box(b * 5.753, 2.056, 0.228, 0.19, 4.112, 0.204, 0x696056, 'metal')
        k.box(b * 3.817, 1.637, 0.313, 0.069, 1.692, 0.118, pearl, 'metal')
        k.box(b * 9.136, 3.744, 0.252, 4.992, 1.246, 0.188, 0x262421)
        label(k, b < 0 ? 'stage' : 'theatre', b * 9.136, 3.742, 0.355, 4.896, 1.145)
      }
      k.box(0, 4.26, 0.212, 11.862, 1.181, 0.196, 0x171f27)
      label(k, 'venue', 0, 4.284, 0.316, 6.995, 1.108)
    })
    for (const b of sides) box(b * 12.58, s > 0 ? 15.17 : -16.922, 0.35, 0.416, 5.818, 0, 'pier')
    k.box(s * 22.093, 5.629, 0.741, 0.084, 0.067, 34.433, 0xffebc7, 'light')
    light(s * 22.98, -0.68, 4.938, 19.223, '#ffdc9e', 0.75)
    light(0, s * 16.05, 29.67, 6.52, '#ffce88', 0.862)
  }
  // Black-stone reflecting pools flank the main approach.
  for (const s of sides) {
    const x = s * 15.641
    k.box(x, 0.212, 20.855, 17.13, 0.425, 4.964, 0x4f555d)
    k.box(x, 0.436, 20.854, 16.879, 0.047, 4.694, 0x17415b, 'glass')
    for (const d of sides) {
      k.box(x, 0.47, 20.853 + d * 2.398, 17.061, 0.111, 0.151, 0x343940)
      k.box(x, 0.323, 20.854 + d * 2.506, 16.875, 0.059, 0.058, 0xffd493, 'light')
      k.box(x + d * 8.494, 0.47, 20.853, 0.149, 0.12, 4.961, 0x343940)
    }
    for (let j = -3; j <= 3; j++) {
      k.cyl(x + j * 2.136, 0.468, 20.84, 0.111, 0.098, 0.049, 0x87e1fc, 'light', 8)
      k.plane(x + j * 2.136, 0.496, 20.84, 1.414, 2.436, 0x41709b, 'glow', 0, -P)
    }
    box(x, 20.855, 17.126, 4.958, 0.529, 0, 'pool')
    light(x, 22.176, 12.392, 3.751, '#74c6ff', 0.579)
  }
  k.box(0, 8.374, 13.067, 20.575, 2.579, 0.261, 0x29333a)
  label(k, 'venue', 0, 8.395, 13.225, 15.56, 2.438)
  label(k, 'venue', 0, 8.312, -15.131, 15.48, 2.461, pi)
  const theatre = k.build(scene, cx, 0, cz)
  theatre.rotation.y = angle
  theatre.name = '滨海演艺中心 • Performing Arts Centre'
}

// The eastern arcade is an S-shaped ribbon, with continuous floor plates
// and glazed storefronts. Narrow chords double as the collision surfaces.
function arcade(scene, space, street) {
  const k = new Kit()
  const path = new T.CatmullRomCurve3([
    V(89, 0, 180.03),
    V(106, 0, 185.75),
    V(126, 0, 185.021),
    V(140, 0, 186.674),
    V(146.123, 0, 197.861),
    V(141.723, 0, 216.64),
    V(142.965, 0, 230.632),
    V(148.728, 0, 242.71),
  ])
  const division = 24
  function point(i, dist, y) {
    const t = i / division,
      p = path.getPointAt(t),
      d = path.getTangentAt(t)
    return [p.x - dist * d.z, y, p.z + dist * d.x]
  }
  function edge(dist, y) {
    return Array.from({ length: division + 1 }, (_, i) => point(i, dist, y))
  }
  function slab(y, depth, h) {
    const a = edge(-8.35, y),
      b = edge(depth, y)
    const c = edge(-8.35, y + h),
      d = edge(depth, y + h)
    surface(k, [b, d], pearl)
    surface(k, [c, d], 0xb8aca1, 'solid', true)
    surface(k, [a, b], 0xb69870)
    surface(k, [a, c], 0xe7dcce, 'solid', true)
    for (const i of [0, division])
      surface(
        k,
        [
          [a[i], b[i]],
          [c[i], d[i]],
        ],
        0xe6ded2,
        'solid',
        i > 0
      )
    tube(k, edge(depth + 0.022, y + 0.206), 0.069, 0xffd390, 'light', division * 3, 5)
    tube(k, edge(depth - 0.26, y - 0.032), 0.06, 0xffecc3, 'light', division * 3, 5)
  }
  for (let level = 0; level < 3; level++) {
    const base = [0, 5.173, 9.898][level],
      h = [4.518, 4.086, 4.009][level]
    const depth = [0, -0.733, -2.168][level]
    const back = edge(-8.114, base),
      front = edge(depth, base)
    const backTop = edge(-8.114, base + h + 0.071),
      frontTop = edge(depth, base + h + 0.071)
    surface(k, [back, backTop], 0x55717f, 'glass', true)
    for (const i of [0, division]) {
      surface(
        k,
        [
          [back[i], front[i]],
          [backTop[i], frontTop[i]],
        ],
        0x45616c,
        'glass',
        i > 0
      )
      const pos = point(i, depth, base + h * 0.5)
      k.cyl(...pos, 0.129, 0.129, h, pearl, 'solid', 7)
      const [bx, , bz] = back[i],
        [fx, , fz] = front[i]
      const angle = Math.atan2(bz - fz, fx - bx) + (i === 0 ? 0 : pi)
      const width = Math.hypot(fx - bx, fz - bz)
      k.local((fx + bx) * 0.5, base, (fz + bz) * 0.5, angle, () => {
        k.box(0, h * 0.5, 0.181, width - 0.004, h, 0.287, steel)
        k.plane(0, h * 0.496, 0.356, width - 0.231, h - 0.113, white, 'shop', 0, 0, [
          0.109,
          (level % 3) / 3 + 0.02,
          0.527,
          0.287,
        ])
        k.box(0, h - 0.751, 0.529, 4.916, 1.052, 0.203, dark)
        label(k, level === 0 ? 'help' : i === 0 ? 'music' : 'tide', 0, h - 0.747, 0.646, 4.804, 0.949)
        for (const s of sides) {
          k.box(s * (width * 0.5 - 0.237), h * 0.5, 0.41, 0.131, h, 0.154, trim, 'metal')
          k.box(s * (width * 0.5 - 0.237), h * 0.5, 0.497, 0.057, h - 0.198, 0.048, honey, 'light')
          k.box(s * (width * 0.5 - 1.741), h * 0.5, 0.41, 0.088, h, 0.086, dark)
        }
      })
    }
    for (let j = 0; j < division; j++) {
      const start = front[j],
        end = front[j + 1]
      const x = (start[0] + end[0]) * 0.5,
        z = (start[2] + end[2]) * 0.5
      const a = Math.atan2(start[2] - end[2], end[0] - start[0])
      const w = Math.hypot(end[0] - start[0], end[2] - start[2])
      const labelId = (Math.floor(j / 3) + level) % 4
      k.local(x, base, z, a, () => {
        k.box(0, h * 0.5, -0.646, w + 0.198, h + 0.036, 1.27, 0x244355)
        k.box(0, h * 0.5, -4.19, w + 0.159, h - 0.04, 6.284, 0x525763)
        if (level !== 2) {
          const st = (Math.floor(j / 2) + level) % 3
          k.plane(0, h * 0.499, 0.042, w + 0.028, h - 0.062, 0xe9ded5, 'shop', 0, 0, [
            0.004 + (j % 2) * 0.49,
            st / 3 + 0.004,
            0.49,
            0.32,
          ])
          if (j % 3 === 1) {
            k.box(0, h - 0.76, 0.117, w * 0.895, 0.804, 0.164, dark)
            label(k, ['tide', 'cafe', 'music', 'deck'][labelId], 0, h - 0.76, 0.205, w * 0.873, 0.751)
          }
        } else {
          k.plane(0, h * 0.499, 0.042, w + 0.02, h - 0.062, 0xe5eced, 'office', 0, 0, [
            (j % 5) * 0.19,
            0.025,
            0.183,
            0.147,
          ])
          k.box(0, h * 0.499, 0.088, 0.054, h, 0.125, steel, 'metal')
        }
        for (const s of sides) k.box((s * (w - 0.062)) / 2, h * 0.5, 0.061, 0.087, h, 0.166, 0xa09d97, 'metal')
        if (level === 0) {
          if (j % 2 === 1) k.box(0.14, 1.671, 0.141, 0.082, 1.438, 0.082, pearl, 'metal')
          if (j % 4 === 1) k.box(-w * 0.456, 2.417, 0.145, 0.086, 4.137, 0.087, 0xffd9a1, 'light')
        }
      })
      if (level === 0) {
        space.add(...localPoint(x, z, a, 0, -4.033), w + 0.115, 8.226, 13.97, a, 'block')
        if (j % 3 === 1) street.glow(...localPoint(x, z, a, 0, 1.169), 6.61, 4.51, '#fcba78', 0.756, a)
      }
    }
  }
  for (const [y, d, h] of [
    [4.512, 2.514, 0.691],
    [9.254, 1.116, 0.67],
    [13.883, 1.971, 0.748],
  ]) {
    slab(y, d, h)
    const line = edge(d - 0.525, y + h)
    for (let j = 0; j <= division; j++) {
      k.rod(line[j], point(j, d - 0.525, y + h + 1.082), 0.046, steel, 'metal', 5)
      if (j % 2 === 1) {
        const [x, b, z] = point(j, d - 0.701, y + h + 0.677)
        const angle = Math.atan2(line[j - 1][2] - line[j + 1][2], line[j + 1][0] - line[j - 1][0])
        k.box(x, y + h + 0.194, z, 3.047, 0.411, 0.729, 0x766555, 'solid', angle)
        k.box(x, y + h + 0.408, z, 2.894, 0.033, 0.682, 0x33492d, 'solid', angle)
        k.plane(x, b + 0.193, z, 3.38, 1.911, 0x949375, 'hedge', angle)
        k.plane(x, b + 0.159, z, 2.131, 1.734, 0x7e8a77, 'hedge', angle + 1.198)
        if (y > 13 && j % 4 === 1) {
          const pos = point(j, -5.273, y + h + 0.442)
          k.local(...pos, angle, () => {
            k.box(0, 0, 0, 3.683, 0.873, 2.643, 0x989ba0)
            k.box(0, 0.445, 0, 3.427, 0.039, 2.38, 0x505968)
            for (let i = -4; i <= 4; i++) k.box(i * 0.359, 0.497, 0, 0.069, 0.09, 2.397, 0xa6a7a9)
          })
        }
      }
    }
    tube(k, edge(d - 0.525, y + h + 1.072), 0.073, pearl, 'metal', division * 2, 5)
    tube(k, edge(d - 0.525, y + h + 0.558), 0.028, trim, 'solid', division * 2, 4)
  }
  // Outdoor seating follows the concave eastern wall, leaving the wheel's
  // ticket booths and the through-route to the promenade unobstructed.
  for (const [x, z, a, c] of [
    [97.8, 191.1, 0.31, 0xc6ad88],
    [109.39, 193.43, -0.14, 0x6e3c37],
    [122.431, 192.77, 0.089, 0xd1ac7b],
    [134.41, 205.9, 0.91, 0x604d75],
    [132.193, 227.11, 1.61, 0xbee4e6],
    [133.662, 234.97, 1.53, 0x865339],
  ]) {
    parasol(k, space, street, x, z, c, a)
  }
  const band = k.build(scene)
  band.name = '东岸商街 • East Waterfront'
  street.localReflection(band, 164, 78)
}

// Braided light sculptures. Fine wire is filtered in the fragment shader,
// so the two crossed helices do not alias into a flickering mass at range.
function braids() {
  return new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 st;
      varying vec3 tint;
      varying float dist;
      void main(){
        st=uv;tint=color;
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        dist=length(p.xyz);
      }`,
    fragmentShader: `
      varying vec2 st;
      varying vec3 tint;
      varying float dist;
      uniform float clock;
      float wire(float d){
        float fw=min(.5,.62*fwidth(d)+.001);
        float edge=abs(fract(d+.5)-.5);
        return 1.-smoothstep(.051-fw,.055+fw,edge);
      }
      void main(){
        float coil=st.y*5.1;
        float mesh=wire(st.x*36.+coil)+wire(st.x*36.-coil);
        float band=wire(st.y*9.);
        float a=.6+.4*cos(6.2831853*(st.x*3.+st.y*.68)-clock*.591);
        vec3 col=mix(tint,tint.gbr,.32*a);
        col=mix(col,vec3(.82,.69,.61),.106+.16*a);
        gl_FragColor=vec4(col,(.077+.452*mesh+.19*band)*(1.-smoothstep(55.,176.,dist)));
      }`,
  })
}
function lanternTrees(k, space, street) {
  const mat = braids()
  const ribs = new Kit()
  function pavilion(x, z, angle, colour, tint, scale = 1) {
    const count = 40
    const profile = (y, w, d, u = 0) =>
      Array.from({ length: count + 1 }, (_, j) => {
        const a = (j / count) * 2 * pi
        return [(u + w * cos(a)) * scale, y * scale, d * sin(a) * scale]
      })
    ribs.local(x, 0, z, angle, () =>
      k.local(x, 0, z, angle, () => {
        for (const s of sides) {
          const v = s * 5.147
          const support = [
            profile(0.07, 0.73, 0.653, v),
            profile(0.863, 0.84, 0.709, v),
            profile(2.061, 1.036, 0.865, v),
            profile(3.774, 1.617, 1.286, v),
            profile(4.994, 2.46, 2.398, v),
            profile(5.775, 3.916, 3.611, v),
            profile(6.103, 5.075, 4.143, v),
          ]
          surface(k, support, colour, mat)
          for (let i = 0; i < count; i += 5) {
            tube(
              ribs,
              support.map((r, j) => r[(i + j * 2) % count]),
              0.046,
              0xb0b8be,
              'metal',
              7,
              3
            )
            tube(
              ribs,
              support.map((r, j) => r[(i - j * 2 + count) % count]),
              0.033,
              colour,
              'light',
              7,
              3
            )
          }
          k.cyl(v * scale, 0.259, 0, 0.872 * scale, 0.96 * scale, 0.518, steel, 'metal', 12)
          k.cyl(v * scale, 0.423, 0, 0.926 * scale, 0.941 * scale, 0.104, colour, 'light', 12)
          k.cyl(v * scale, 0.861, 0, 0.266 * scale, 0.439 * scale, 0.981, 0x4e5867, 'metal', 8)
          k.plane(v * scale, 0.617, 0.434 * scale, 3.461 * scale, 4.607 * scale, colour, 'glow')
          const p = localPoint(x, z, angle, v * scale, 0)
          space.add(...p, 1.882 * scale, 1.77 * scale, 3.537 * scale, angle, 'pier')
          space.add(...p, 4.192 * scale, 4.066 * scale, 5.95 * scale, angle, 'pier', 3.537 * scale)
          street.glow(...p, 4.832, 5.368, tint, 0.98, angle)
        }
        const canopy = [
          profile(5.682, 0.481, 0.32),
          profile(5.96, 6.437, 2.541),
          profile(6.033, 9.367, 4.112),
          profile(6.373, 10.281, 4.703),
          profile(6.981, 10.571, 4.88),
          profile(7.881, 9.531, 4.484),
          profile(8.742, 6.725, 3.76),
          profile(9.029, 3.867, 2.374),
          profile(9.171, 0.241, 0.163),
        ]
        surface(k, canopy, colour, mat)
        for (const j of [3, 5, 7]) tube(k, canopy[j].slice(0, count), 0.055, colour, 'light', count, 5, true)
        for (let i = 0; i < count; i += 2)
          tube(
            ribs,
            canopy.map((r, j) => r[(i + j) % count]),
            0.046,
            0xc9cecf,
            'solid',
            10,
            3
          )
        for (const j of [-5, 0, 5])
          k.plane(j * scale, 6.9 * scale, 0, 14.98 * scale, 8.95 * scale, colour, 'glow')
        k.plane(0, 6.374 * scale, 0, 21.44 * scale, 8.38 * scale, colour, 'glow', 0, -P)
      })
    )
    street.glow(x, z, 12.388 * scale, 6.71 * scale, tint, 0.851, angle)
    space.add(x, z, 18.766 * scale, 8.927 * scale, 8.891 * scale, angle, 'canopy', 5.701 * scale)
  }
  pavilion(-71.486, 216.83, 0.91, 0xaf99fd, '#ad87ff')
  pavilion(-32.53, 233.17, -0.219, 0x23e3c2, '#40e0ca', 0.939)
  pavilion(114.37, 232.94, 0.781, 0x8ac7ff, '#63c5fc', 1.114)
  return { clock: mat.uniforms.clock, ribs }
}

export function harborArchitecture(scene, space, street) {
  theatre(scene, space, street)
  arcade(scene, space, street)
  const k = new Kit()
  const { clock, ribs } = lanternTrees(k, space, street)
  const stitches = fineDetails(ribs, scene, street, '灯树骨架 • Woven light frames')
  const trees = k.build(scene)
  trees.name = '湾区灯树 • Lantern Grove'
  street.localReflection(trees, 141, 72)
  return (t, p) => {
    clock.value = t
    trees.visible = p.z > 52
    stitches.visible = p.z > 116
  }
}
