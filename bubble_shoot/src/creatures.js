// Character rigs face +Z. Rigid islands are merged just once per species,
// then cloned by toys.js for the title, portraits and live opponents.
import { PI, TAU, p, group, box, ball, cyl, tube, rod, tor, curve, star, poly, fuse } from './art.js'
const dark = 0x342442,
  syrup = 0x943945,
  vanilla = 0xfff2d2,
  berry = 0xfe3165,
  peach = 0xff826e,
  gold = 0xffb52a,
  caramel = 0xd66a2f,
  cyan = 0x43ffed,
  cobalt = 0x2154c8,
  ink = 0x151943
const sides = [-1, 1]
function cherry(g, x, y, z, k = 1) {
  const h = group(g, x, y, z)
  h.scale.setScalar(k)
  ball(h, 0xed143d, 0, 0, 0, 0.267, 0.248, 0.267)
  ball(h, 0xffbdd1, -0.081, 0.104, 0.212, 0.067, 0.056, 0.021, 10)
  curve(
    h,
    0x6b4d37,
    [
      [0, 0.16, 0],
      [0.026, 0.39, 0],
      [0.154, 0.592, -0.054],
    ],
    0.033,
    7
  )
  ball(h, 0x78df3e, -0.104, 0.409, 0, 0.22, 0.083, 0.119, 10).rotation.z = -0.42
}
function piping(g, y, r, count, tint = vanilla) {
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count
    const q = ball(
      g,
      tint,
      r * Math.sin(a),
      y,
      r * Math.cos(a),
      (r * 3.9) / count,
      0.125 + (i % 3) * 0.031,
      0.129,
      10
    )
    q.rotation.y = a
  }
}
function candyFace(g, y, z, k, angry = false) {
  g.position.set(0, y, z)
  g.scale.setScalar(k)
  for (const s of sides) {
    const x = s * 0.357
    const o = group(g, x, 0, -0.051)
    o.rotation.y = s * 0.213
    o.rotation.z = angry ? s * 0.27 : 0
    ball(o, dark, 0, 0, 0, 0.133, 0.201, 0.06, 16)
    ball(o, 0xffffff, -0.026, 0.084, 0.054, 0.047, 0.05, 0.017, 8)
    ball(o, 0xffb89b, 0.037, -0.089, 0.053, 0.041, 0.027, 0.012, 8)
    if (angry) box(o, syrup, 0, 0.17, 0, 0.355, 0.098, 0.105, 0.046).rotation.z = s * 0.134
  }
}
function sweetSmile(g, x, y, z, k, frown = false) {
  const a = group(g, x, y, z)
  a.scale.setScalar(k)
  curve(
    a,
    dark,
    [
      [-0.16, 0, 0],
      [-0.068, frown ? 0.079 : -0.071, 0.008],
      [0, frown ? 0.087 : -0.06, 0.02],
      [0.068, frown ? 0.079 : -0.071, 0.008],
      [0.16, 0, 0],
    ],
    0.037,
    10
  )
}
function jelly({ body: b, eyes, spin, legs, arms }) {
  // A squishy fruit pudding in a fluted mould, with a cherry mounted on a spring.
  cyl(b, 0xff3968, 0, -0.108, 0, 0.79, 1.08, 1.334, 32)
  ball(b, 0xff7194, 0, 0.477, 0, 0.83, 0.44, 0.83, 24)
  tor(b, 0xff7d9a, 0, -0.764, 0, 0.954, 0.177, true, 28)
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    ball(b, 0xef224f, Math.sin(a) * 0.924, -0.7, Math.cos(a) * 0.924, 0.264, 0.286, 0.269, 12)
  }
  cyl(b, berry, 0, 0.542, 0, 0.717, 0.872, 0.29, 28)
  tor(b, 0xffb186, 0, 0.54, 0, 0.812, 0.101, true, 28)
  ball(b, 0xffe4bb, 0, 0.761, 0, 0.609, 0.224, 0.618, 18)
  piping(b, 0.777, 0.421, 9)
  spin.position.set(0.03, 0.918, 0.017)
  cherry(spin, 0, 0.108, 0, 1.005)
  candyFace(eyes, 0.058, 0.962, 0.98)
  sweetSmile(b, 0, -0.133, 0.966, 1.08)
  for (const s of sides) {
    ball(b, 0xffac9d, s * 0.582, -0.157, 0.738, 0.167, 0.077, 0.058).rotation.y = s * 0.593
    ball(legs, 0x983e83, 0.52 * s, -1.014, 0.108, 0.403, 0.258, 0.489)
    ball(legs, 0xdf4f94, 0.52 * s, -0.975, 0.17, 0.413, 0.216, 0.458)
    const h = arms[s > 0 ? 1 : 0]
    h.position.set(0.916 * s, -0.29, 0.01)
    ball(h, 0xff92a5, 0.125 * s, 0.128, 0.274, 0.245, 0.408, 0.264).rotation.z = -s * 0.42
    ball(h, 0xffd9c4, 0.12 * s, 0.247, 0.462, 0.069, 0.118, 0.051, 9)
  }
  ball(b, 0xffedce, -0.522, 0.705, 0.468, 0.119, 0.063, 0.083, 10).rotation.z = 0.5
}
function bee({ body: b, eyes, spin, legs, arms }) {
  // A honey drone with a striped abdomen and independently beating wings.
  ball(b, dark, 0, -0.09, -0.648, 0.847, 0.779, 1.152, 20)
  for (const z of [-0.74, -1.29]) {
    const r = z < -1 ? 0.666 : 0.877
    ball(b, 0xffb713, 0, -0.09, z, r, r * 0.944, 0.278, 18)
  }
  rod(b, dark, [0, -0.14, -1.52], [0, -0.21, -2.12], 0.24, 0.024)
  ball(b, 0xffc321, 0, 0.051, 0.098, 1.022, 0.89, 0.883, 24)
  ball(b, vanilla, 0, -0.106, 0.432, 0.872, 0.688, 0.588, 24)
  candyFace(eyes, 0.007, 1.032, 1.011, true)
  sweetSmile(b, 0, -0.196, 1.033, 0.86)
  for (const s of sides) {
    curve(
      b,
      dark,
      [
        [s * 0.335, 0.673, 0.089],
        [s * 0.437, 1.067, 0.033],
        [s * 0.695, 1.256, 0.083],
      ],
      0.052,
      10
    )
    ball(b, berry, s * 0.695, 1.256, 0.083, 0.157)
    ball(b, peach, s * 0.542, -0.229, 0.887, 0.108, 0.068, 0.046)
    const h = arms[s > 0 ? 1 : 0]
    h.position.set(0.698 * s, 0.36, -0.51)
    ball(h, 0xa8f5ff, 0.633 * s, 0.276, 0, 0.824, 0.431, 0.138, 18).rotation.z = s * 0.588
    ball(h, 0xd6fffd, 0.68 * s, 0.34, 0.054, 0.708, 0.339, 0.124, 16).rotation.z = s * 0.575
    ball(h, 0x75dff5, 0.574 * s, -0.17, -0.05, 0.639, 0.289, 0.158, 14).rotation.z = -s * 0.373
    ball(h, 0xfffffe, 1.086 * s, 0.645, 0.143, 0.203, 0.067, 0.029, 10).rotation.z = s * 0.483
    ball(legs, dark, s * 0.484, -0.741, 0.228, 0.204, 0.302, 0.29)
    tube(legs, caramel, s * 0.638, -0.737, 0.462, 0.235, 0.43)
    tube(legs, gold, s * 0.638, -0.737, 0.71, 0.259, 0.125)
    tube(legs, syrup, s * 0.638, -0.737, 0.791, 0.172, 0.078)
    tube(legs, 0xffef8d, s * 0.638, -0.737, 0.837, 0.094, 0.029)
  }
  spin.position.set(0, 0.89, 0.245)
  for (let i = 0; i < 5; i++) {
    const f = group(spin)
    f.rotation.z = (i * TAU) / 5
    ball(f, p.white, 0, 0.16, 0, 0.098, 0.153, 0.057, 10)
  }
  ball(spin, peach, 0, 0, 0.058, 0.112)
}
function cookie({ body: b, eyes, spin, legs, arms }) {
  // A double biscuit with icing trim, sugar buttons and a pair of mallets.
  tube(b, 0xffeee1, 0, 0.03, 0, 1.096, 0.643, 32)
  for (const s of sides) {
    tube(b, 0x9e492c, 0, 0.03, s * 0.392, 1.176, 0.296, 32)
    tube(b, 0xe58943, 0, 0.03, s * 0.481, 1.134, 0.235, 32)
    tor(b, 0xffbd72, 0, 0.03, s * 0.562, 1.021, 0.096, false, 36)
    tor(b, vanilla, 0, 0.03, s * 0.611, 0.919, 0.054, false, 36)
  }
  for (let i = 0; i < 21; i++) {
    const a = (i * TAU) / 21
    ball(b, 0xffcc82, Math.sin(a) * 1.102, 0.03 + Math.cos(a) * 1.102, 0.497, 0.132, 0.131, 0.129, 9)
    if (i >= 5 && i <= 16) continue
    tube(b, 0x863630, Math.sin(a) * 0.737, 0.03 + Math.cos(a) * 0.737, 0.606, 0.083, 0.065, 7)
  }
  candyFace(eyes, 0.088, 0.688, 1.228, true)
  sweetSmile(b, 0, -0.226, 0.646, 1.38, true)
  for (const s of sides) {
    tube(b, 0xff7661, s * 0.583, -0.168, 0.614, 0.135, 0.078)
    const h = arms[s > 0 ? 1 : 0]
    h.position.set(1.023 * s, -0.048, -0.038)
    rod(h, syrup, [0, 0, 0], [0.351 * s, -0.35, 0.28], 0.22)
    ball(h, 0xffd476, 0.327 * s, -0.31, 0.327, 0.279, 0.256, 0.266)
    const hammer = group(h, 0.39 * s, 0.173, 0.576)
    hammer.rotation.z = s * 0.27
    cyl(hammer, 0xad5838, 0, -0.417, 0, 0.088, 0.115, 0.97)
    tube(hammer, 0x9f344c, 0, 0.117, 0, 0.402, 0.572, 16)
    for (const j of sides) tube(hammer, 0xf84164, 0, 0.117, 0.283 * j, 0.464, 0.171, 16)
    tor(hammer, vanilla, 0, 0.117, 0.374, 0.365, 0.046, false, 18)
    star(hammer, 0xffd634, 0, 0.117, 0.389, 0.293)
    box(legs, syrup, 0.515 * s, -1.132, 0, 0.596, 0.476, 0.736, 0.191)
    box(legs, 0x23c7ad, 0.515 * s, -1.281, 0.127, 0.65, 0.271, 0.814, 0.122)
    ball(b, berry, s * 0.26, -0.649, 0.703, 0.304, 0.172, 0.13).rotation.z = -s * 0.261
  }
  ball(b, 0xffd530, 0, -0.651, 0.816, 0.164)
  spin.position.set(0, 1.14, 0)
  box(spin, 0x24ccb8, 0, 0.016, 0, 0.981, 0.24, 0.867, 0.113)
  box(spin, 0x128889, 0, 0.195, 0, 0.744, 0.299, 0.718, 0.12)
  star(spin, p.yellow, 0, 0.148, 0.39, 0.174)
}
function cake({ body: b, eyes, spin, legs, arms }) {
  // Three piped tiers, strawberries, a gold crown and a spiral candy sceptre.
  for (const [h, r, d, c] of [
    [-0.657, 1.11, 0.704, 0xde3267],
    [0.064, 1.031, 0.945, 0xff6f90],
    [0.814, 0.771, 0.551, berry],
  ]) {
    cyl(b, c, 0, h, 0, r * 0.964, r, d, 32)
    tor(b, 0xfab057, 0, h - d * 0.356, 0, 0.961 * r, 0.084, true, 28)
    cyl(b, vanilla, 0, h + d * 0.434, 0, 0.981 * r, 1.03 * r, 0.176, 32)
    piping(b, h + d * 0.377, 0.986 * r, r > 1 ? 21 : 16)
  }
  for (const s of sides) {
    ball(b, berry, 0.64 * s, 0.763, 0.643, 0.164, 0.234, 0.176)
    ball(b, 0x47cc55, 0.64 * s, 0.97, 0.643, 0.156, 0.046, 0.186)
    ball(b, berry, 0.453 * s, 1.148, 0.383, 0.129, 0.184, 0.154)
    ball(b, 0xffb392, 0.62 * s, -0.094, 0.814, 0.138, 0.069, 0.036).rotation.y = s * 0.45
    ball(legs, 0xbe2959, s * 0.508, -1.086, 0.063, 0.448, 0.267, 0.56)
    ball(legs, 0xf94967, s * 0.508, -1.039, 0.191, 0.45, 0.243, 0.479)
    const hand = arms[s > 0 ? 1 : 0]
    hand.position.set(1.004 * s, -0.274, -0.086)
    rod(hand, 0x923344, [0, 0.124, 0], [0.417 * s, -0.148, 0.151], 0.14)
    ball(hand, p.white, s * 0.46, -0.055, 0.397, 0.3, 0.334, 0.357)
    const pop = group(hand, s * 0.54, 0.279, 0.483)
    pop.rotation.z = -s * 0.221
    cyl(pop, 0xffda54, 0, -0.131, 0, 0.066, 0.076, 1.37)
    tube(pop, s === 1 ? 0xe42559 : 0x078fae, 0, 0.655, 0, 0.492, 0.227, 24)
    tor(pop, vanilla, 0, 0.655, 0.107, 0.441, 0.057)
    const pts = []
    for (let i = 0; i < 33; i++) {
      const a = i * 0.369,
        r = 0.012 * i
      pts.push([r * Math.cos(a), 0.655 + r * Math.sin(a), 0.118])
    }
    curve(pop, vanilla, pts, 0.047, 43, 6)
  }
  candyFace(eyes, 0.008, 1.062, 1.068, true)
  sweetSmile(b, 0, -0.193, 1.04, 1, true)
  spin.position.set(0, 1.147, 0)
  cyl(spin, 0xffb623, 0, 0.24, 0, 0.45, 0.369, 0.448)
  tor(spin, p.yellow, 0, 0.119, 0, 0.425, 0.089, true)
  for (let i = 0; i < 6; i++) {
    const h = group(spin)
    h.rotation.y = (i * TAU) / 6
    poly(
      h,
      0xffcd2e,
      [
        [-0.212, 0.421],
        [0, 0.826],
        [0.212, 0.421],
      ],
      0,
      0,
      0.336,
      0.093,
      0.025
    )
    ball(h, p.rose, 0, 0.792, 0.381, 0.089, 0.099, 0.093, 10)
    ball(h, p.sky, 0, 0.212, 0.417, 0.077, 0.109, 0.042, 10)
  }
  cherry(spin, 0, 0.72, 0, 0.674)
}
function optic(h, x, y, z, r, col) {
  const mount = group(h, x, y, z)
  tube(mount, 0x334b85, 0, 0, 0, r * 1.12, 0.21, 20)
  tube(mount, ink, 0, 0, 0.099, r, 0.144, 20)
  tor(mount, col, 0, 0, 0.17, r * 0.805, r * 0.095, false, 20, 6)
  ball(mount, col, 0, 0, 0.184, r * 0.455, r * 0.455, 0.105, 14)
  ball(mount, 0xffffff, -0.104 * r, 0.14 * r, 0.274, 0.155 * r, 0.155 * r, 0.03, 8)
  return mount
}
function eyesPanel(g, y, z, gap, col, k = 1) {
  g.position.set(0, y, z)
  for (const s of sides) {
    const eye = group(g, s * gap, 0, 0)
    eye.rotation.z = s * 0.224
    box(eye, col, 0, 0, 0, 0.195 * k, 0.394 * k, 0.093, 0.046, 2)
    box(eye, 0xfefff6, -0.012, 0.087, 0.052, 0.105 * k, 0.096 * k, 0.027, 0.012)
  }
}
function fox({ body: b, eyes, spin, legs, arms }) {
  // Forked orange antennae, a white mask and a segmented wagging tail.
  box(b, 0x0dc8c5, 0, 0.094, 0, 1.932, 1.621, 1.67, 0.634, 3)
  box(b, 0x06aea9, 0, -0.579, -0.184, 1.566, 0.846, 1.256, 0.389, 2)
  box(b, 0xf1faff, 0, 0.075, 0.516, 1.916, 1.127, 0.86, 0.416, 3)
  box(b, ink, 0, 0.11, 0.747, 1.723, 0.817, 0.476, 0.23, 3)
  eyesPanel(eyes, 0.105, 0.989, 0.387, 0x50ffe7)
  ball(b, vanilla, 0, -0.235, 0.953, 0.404, 0.235, 0.254)
  ball(b, ink, 0, -0.131, 1.145, 0.136, 0.084, 0.109)
  box(b, 0xff6336, 0, -0.682, 0.077, 1.735, 0.303, 1.388, 0.142, 2)
  star(b, p.yellow, 0, -0.681, 0.818, 0.226)
  for (const s of sides) {
    const ear = group(b, s * 0.592, 0.546, -0.058)
    ear.rotation.z = -0.262 * s
    poly(
      ear,
      0x01889b,
      [
        [-0.431, 0],
        [0, 1.154],
        [0.431, 0],
      ],
      0,
      0,
      -0.35,
      0.564,
      0.077
    )
    poly(
      ear,
      0x2bf1df,
      [
        [-0.385, 0],
        [0, 1.119],
        [0.385, 0],
      ],
      0,
      0,
      0.196,
      0.152,
      0.046
    )
    poly(
      ear,
      ink,
      [
        [-0.246, 0.19],
        [0, 0.954],
        [0.246, 0.19],
      ],
      0,
      0,
      0.37,
      0.061,
      0.023
    )
    poly(
      ear,
      p.orange,
      [
        [-0.147, 0.249],
        [0, 0.712],
        [0.147, 0.249],
      ],
      0,
      0,
      0.443,
      0.034,
      0.017
    )
    const h = arms[s > 0 ? 1 : 0]
    h.position.set(0.89 * s, -0.428, 0)
    box(h, cobalt, 0.194 * s, -0.156, 0.119, 0.379, 0.68, 0.687, 0.175)
    box(h, 0xffffff, 0.237 * s, -0.365, 0.219, 0.46, 0.444, 0.702, 0.182)
    for (let i = -1; i <= 1; i++)
      box(h, 0xffac2c, 0.236 * s + 0.118 * i, -0.402, 0.526, 0.074, 0.127, 0.264, 0.037)
    star(h, p.yellow, 0.305 * s, -0.143, 0.493, 0.125)
    for (let i = 0; i < 2; i++) {
      const cheek = group(b, 0.936 * s, -0.006 - 0.164 * i, 0.404)
      cheek.rotation.z = s * (0.51 - i * 0.311)
      box(cheek, 0xb9fbff, 0.092 * s, 0, 0, 0.52, 0.151, 0.24, 0.07)
    }
    box(legs, ink, 0.457 * s, -1.083, 0.083, 0.555, 0.494, 0.721, 0.206, 2)
    box(legs, 0x1ed8d8, 0.481 * s, -1.162, 0.174, 0.621, 0.327, 0.896, 0.15)
    box(legs, p.white, 0.481 * s, -1.303, 0.163, 0.62, 0.121, 0.843, 0.053)
  }
  spin.position.set(0, -0.596, -0.691)
  rod(spin, 0x1474ab, [0, 0, 0], [0.151, 0.489, -0.697], 0.167, 0.319)
  rod(spin, 0x04c7c3, [0.151, 0.489, -0.697], [0.366, 1.25, -1.022], 0.34, 0.469)
  rod(spin, p.white, [0.366, 1.25, -1.022], [0.522, 1.959, -0.989], 0.472, 0.049)
  tor(spin, p.yellow, 0.353, 1.213, -1.014, 0.44, 0.056, true).rotation.z = -0.22
}
function ufo({ body: b, eyes, spin, legs, arms }) {
  // The little green pilot sits in an open saucer on a spinning light skirt.
  cyl(b, 0x5137b1, 0, -0.353, 0, 1.24, 0.756, 0.538, 32)
  ball(b, 0x9351fd, 0, -0.106, 0, 1.391, 0.36, 1.391, 28)
  tor(b, 0xffffff, 0, -0.045, 0, 1.139, 0.111, true, 32)
  tor(b, ink, 0, 0.135, 0, 0.853, 0.098, true, 28)
  for (const s of sides) {
    const a = arms[s > 0 ? 1 : 0]
    a.position.set(s * 0.531, 0.827, 0)
    rod(a, 0x3ab844, [0, 0, 0], [s * 0.294, 0.498, 0], 0.06)
    ball(a, 0xccff36, s * 0.309, 0.519, 0, 0.159)
    ball(a, p.white, s * 0.291, 0.571, 0.137, 0.049)
  }
  ball(b, 0x81e832, 0, 0.528, 0, 0.796, 0.774, 0.745, 24)
  ball(b, 0xcdff69, 0, 0.626, 0.162, 0.729, 0.635, 0.609, 22)
  ball(b, ink, 0, 0.665, 0.632, 0.535, 0.468, 0.247, 24)
  eyes.position.set(0, 0.664, 0.872)
  ball(eyes, 0x45e7fa, 0, 0, 0, 0.279, 0.289, 0.083, 16)
  ball(eyes, ink, 0, 0, 0.061, 0.154, 0.193, 0.039, 14)
  ball(eyes, p.white, -0.087, 0.117, 0.108, 0.076, 0.081, 0.043, 10)
  spin.position.set(0, -0.205, 0)
  for (let j = 0; j < 12; j++) {
    const o = group(spin)
    o.rotation.y = (TAU * j) / 12
    tube(o, ink, 0, 0, 1.298, 0.138, 0.155, 12)
    tube(o, [p.yellow, cyan, p.rose][j % 3], 0, 0, 1.392, 0.097, 0.041, 12)
  }
  cyl(legs, ink, 0, -0.654, 0, 0.652, 0.479, 0.271)
  cyl(legs, cyan, 0, -0.837, 0, 0.45, 0.293, 0.23)
  cyl(legs, 0xc1fffb, 0, -1.038, 0, 0.292, 0.028, 0.323)
}
function tank({ body: b, eyes, spin, legs, arms }) {
  box(b, 0x3f457c, 0, -0.33, 0, 1.806, 1.074, 1.772, 0.308, 2)
  box(b, 0xf36b1e, 0, 0.26, 0, 1.826, 1.209, 1.576, 0.33, 2)
  box(b, 0xffaa3d, 0, 0.604, 0.043, 1.784, 0.475, 1.522, 0.198, 2)
  box(b, ink, 0, 0.459, 0.589, 1.617, 0.548, 0.545, 0.213, 2)
  eyesPanel(eyes, 0.454, 0.879, 0.333, 0xff6034, 0.792)
  tube(b, ink, 0, -0.145, 0.877, 0.41, 0.604)
  tube(b, 0x7397bc, 0, -0.145, 1.237, 0.323, 0.655)
  tube(b, 0x292e59, 0, -0.145, 1.64, 0.412, 0.344, 18)
  tor(b, 0xff5550, 0, -0.145, 1.811, 0.318, 0.058, false, 18, 6)
  tube(b, 0xffb336, 0, -0.145, 1.828, 0.197, 0.046, 18)
  spin.position.set(0, 0.899, 0)
  cyl(spin, ink, 0, 0, 0, 0.279, 0.296, 0.137, 12)
  rod(spin, ink, [0, 0.038, 0], [0, 0.299, 0], 0.069)
  box(spin, 0xffb13b, 0, 0.336, 0, 0.826, 0.186, 0.216, 0.083)
  box(spin, p.white, 0.318, 0.336, 0.042, 0.108, 0.157, 0.213, 0.046)
  for (const s of sides) {
    const h = arms[s > 0 ? 1 : 0]
    h.position.set(0.895 * s, 0.075, 0.083)
    box(h, 0xef5623, 0.109 * s, 0, 0, 0.445, 1.16, 1.24, 0.17)
    for (const i of [-1, 0, 1]) box(h, ink, 0.129 * s, 0.219 * i, 0.602, 0.261, 0.081, 0.115, 0.035)
    const tread = group(legs, 0.782 * s, -0.87, 0)
    box(tread, ink, 0, 0, 0, 0.671, 0.807, 1.97, 0.263, 2)
    for (let j = -2; j <= 2; j++)
      box(tread, 0x475286, 0, j * 0.135, 0.963 - 0.026 * j * j, 0.574, 0.072, 0.098, 0.035)
    for (let j = -1; j <= 1; j++) {
      const wheel = group(tread, 0.33 * s, 0, j * 0.548)
      wheel.rotation.y = (s * PI) / 2
      tube(wheel, 0x556696, 0, 0, 0, 0.254, 0.137, 12)
      tube(wheel, p.yellow, 0, 0, 0.08, 0.138, 0.04, 12)
    }
  }
}
function orion({ body: b, eyes, spin, legs, arms }) {
  // Armoured star marshal with a gravity ring and two floating rail cannons.
  box(b, ink, 0, -0.376, -0.083, 1.581, 1.228, 1.427, 0.553, 3)
  box(b, 0x5e41d0, 0, 0.294, 0, 1.911, 1.284, 1.523, 0.44, 3)
  box(b, 0xcdceff, 0, 0.389, 0.479, 1.821, 1.187, 0.741, 0.309, 2)
  box(b, ink, 0, 0.298, 0.637, 1.747, 0.821, 0.659, 0.282, 2)
  eyesPanel(eyes, 0.279, 0.981, 0.337, 0xff5365, 0.964)
  poly(
    b,
    0xffad19,
    [
      [-0.393, 0.232],
      [0, -0.103],
      [0.393, 0.232],
      [0.205, 0.26],
      [0, 0.124],
      [-0.205, 0.26],
    ],
    0,
    0.44,
    0.946,
    0.1,
    0.032
  )
  star(b, 0xffff78, 0, 0.791, 1.051, 0.195)
  optic(b, 0, -0.54, 0.511, 0.465, 0x49fcff)
  star(b, 0xffffae, 0, -0.533, 0.84, 0.208)
  for (const s of sides) {
    const horn = group(b, s * 0.829, 0.642, 0.063)
    horn.rotation.z = -s * 0.559
    cyl(horn, 0xff8133, 0, 0.269, 0, 0.174, 0.224, 0.576, 10)
    cyl(horn, gold, 0, 0.818, 0, 0.019, 0.182, 0.589, 10)
    tor(horn, p.yellow, 0, 0.296, 0, 0.212, 0.064, true, 16)
    const h = arms[s > 0 ? 1 : 0]
    h.position.set(1.267 * s, -0.163, -0.094)
    box(h, 0x392a81, 0, 0, 0.005, 0.803, 1.464, 1.261, 0.246, 2)
    box(h, 0x8551fa, 0, 0.394, 0, 0.915, 0.991, 1.289, 0.229, 2)
    box(h, 0xd4d3ff, 0, 0.64, 0, 0.964, 0.314, 1.219, 0.149)
    optic(h, 0, -0.172, 0.621, 0.474, 0xff405d)
    for (const k of sides)
      box(h, k === s ? 0xffc335 : p.white, k * 0.297, 0.433, 0.636, 0.127, 0.522, 0.143, 0.066).rotation.z =
        s * 0.43
    const wing = group(h, 0.22 * s, 0.038, -0.232)
    wing.rotation.z = -s * 0.553
    poly(
      wing,
      cobalt,
      [
        [-0.302, -0.53],
        [-0.262, 1.271],
        [0.284, 0.729],
        [0.27, -0.712],
      ],
      0,
      0,
      -0.421,
      0.224,
      0.055
    )
    box(legs, 0x453395, 0.418 * s, -1.022, 0, 0.687, 0.433, 0.732, 0.164, 2)
    cyl(legs, ink, s * 0.424, -1.217, 0.029, 0.282, 0.269, 0.152)
    cyl(legs, cyan, s * 0.424, -1.386, 0.029, 0.221, 0.017, 0.249)
  }
  spin.position.set(0, 0.083, -0.7)
  spin.rotation.x = 0.17
  tor(spin, 0xffb121, 0, 0, 0, 1.763, 0.082, false, 48)
  tor(spin, 0xfff4b5, 0, 0, 0.024, 1.703, 0.028, false, 48)
  for (let i = 0; i < 8; i++) {
    const a = group(spin)
    a.rotation.z = (TAU * i) / 8
    if (i % 2) star(a, 0xffca29, 0, 1.76, 0.023, 0.225)
    else {
      tube(a, 0x9d63ff, 0, 1.76, 0, 0.17, 0.193, 10)
      tube(a, cyan, 0, 1.76, 0.13, 0.088, 0.103, 10)
    }
  }
}
import { tanuki, lanternSprite, drummer, dragon } from './valleyCast.js'
import { penguin, owl, yak, polar } from './snowCast.js'
const sculpt = [
  jelly,
  bee,
  cookie,
  cake,
  fox,
  ufo,
  tank,
  orion,
  tanuki,
  lanternSprite,
  drummer,
  dragon,
  penguin,
  owl,
  yak,
  polar,
]
export function character(map, type, menu) {
  const model = group()
  const body = group(model),
    eyes = group(model),
    spin = group(model),
    legs = group(model),
    arms = [group(model), group(model)]
  sculpt[(map - 1) * 4 + type]({ body, eyes, spin, legs, arms })
  for (const [i, node] of model.children.entries()) {
    node.name = ['body', 'eyes', 'spin', 'legs', 'left', 'right'][i]
    fuse(node, i === 1 ? 'flat' : 'gloss', false, !menu)
  }
  return model
}
export function animateCharacter(rig, map, type, t, hop) {
  const [, eyes, spin, legs, left, right] = rig.children
  const bounce = Math.sin(t * 3.44)
  eyes.scale.y = eyes.scale.x * (1 - 0.9 * Math.max(0, Math.cos(t * 2.3 + type)) ** 160)
  legs.rotation.z = type === 2 && map === 2 ? 0 : hop * 0.103
  legs.position.y = Math.cos(t * 5.2) * 0.037
  if (map === 4) {
    if (type === 0) {
      const slide = 0.092 * Math.cos(4.4 * t)
      legs.rotation.y = 0.238 * bounce
      legs.rotation.z = slide
      spin.rotation.z = 0.384 + 0.217 * hop
      left.rotation.x = 0.131 + 0.443 * hop
      right.rotation.x = 0.131 - 0.443 * hop
      left.rotation.z = right.rotation.z = slide
    } else if (type === 1) {
      spin.rotation.y = t * 2.4
      spin.position.y = 1.119 + 0.041 * bounce
      left.rotation.z = 0.534 * Math.sin(t * 12)
      right.rotation.z = -left.rotation.z
      left.rotation.x = right.rotation.x = 0.168 * hop
    } else if (type === 2) {
      spin.rotation.z = 0.234 * hop
      left.rotation.x = 0.356 * hop
      right.rotation.x = -left.rotation.x
      legs.rotation.y = 0.129 * Math.sin(5.6 * t)
    } else {
      spin.rotation.z = 0.064 * bounce
      spin.rotation.y = 0.219 * hop
      left.rotation.z = -0.169 + 0.088 * hop
      right.rotation.z = 0.219 + 0.14 * bounce
      left.rotation.x = -0.182 - 0.081 * bounce
      right.rotation.x = 0.314 * hop
    }
  } else if (map === 3) {
    if (type === 0) spin.rotation.y = 0.469 * bounce
    if (type === 1) spin.rotation.z = 0.267 * bounce
    if (type === 2) {
      spin.rotation.z = 0.078 * bounce
      spin.position.z = 0.828 + 0.032 * Math.cos(t * 12.4)
    }
    if (type === 3) {
      spin.rotation.y = 0.278 * bounce
      spin.rotation.x = 0.171 * hop
    }
    const swing = type === 1 ? 0.558 * Math.sin(t * 13.2) : 0.162 * hop
    left.rotation.z = swing
    right.rotation.z = -swing
    left.rotation.x = type === 2 ? 0.331 * Math.sin(t * 9.3) + 0.047 : 0.19 * hop
    right.rotation.x = -left.rotation.x
  } else if (map === 1 && type === 1) {
    spin.rotation.z = t * 1.92
    left.rotation.z = -0.774 * Math.sin(t * 28)
    right.rotation.z = -left.rotation.z
  } else if (map === 2 && type === 3) {
    spin.rotation.z = t * 0.624
    left.position.y = -0.163 + 0.139 * bounce
    right.position.y = -0.163 - 0.139 * bounce
    left.rotation.x = 0.068 * hop
    right.rotation.x = -left.rotation.x
  } else {
    if (map === 2 && type === 1) spin.rotation.y = t * 3.97
    else if (map === 2 && type === 2) spin.rotation.y = t * 5.16
    else if (map === 2 && type === 0) spin.rotation.y = 0.638 * bounce
    else spin.rotation.z = 0.092 * bounce
    const k = type === 2 && map === 2 ? 0.03 : type === 3 ? 0.117 : 0.318
    left.rotation.x = hop * k
    right.rotation.x = -hop * k
    left.rotation.z = k * (0.077 + 0.541 * bounce)
    right.rotation.z = -left.rotation.z
  }
}
