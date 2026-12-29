import { T, P, canvas, canvasTexture, makeMaterial, loft } from './kit.js'
import { random } from './space.js'
import { warm, pearl, dark, sides, label, tube, surface, localPoint } from './harbor-detail.js'

const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos,
  bronze = 0x676664
const led = new T.Color(1.68, 1.18, 0.718)
let leaves

// A shared cutout for coconut fronds. Each one bends along a different
// three-dimensional path, with the paired leaflets painted into the atlas.
function fronds() {
  if (leaves) return leaves
  const c = canvas(256, 512),
    rnd = random(77135)
  c.strokeStyle = '#e0de92'
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(128, 512)
  c.lineTo(128, 3)
  c.stroke()
  for (const s of sides)
    for (let i = 0; i < 45; i++) {
      const t = (i + rnd(0.1, 0.7)) / 46,
        y = 501 - 470 * t
      const spread = (0.22 + 0.8 * sin(t * pi) ** 0.64) * rnd(0.84, 1.01)
      const u = 117 * s * spread
      const tip = y - (27 + 68 * spread) * (0.41 + 0.6 * t)
      const g = c.createLinearGradient(128, y, 128 + u, tip)
      const l = Math.floor(rnd(0, 37))
      g.addColorStop(0, 'rgb(' + (79 + l) + ',' + (118 + l) + ',' + (49 + 0.6 * l) + ')')
      g.addColorStop(0.67, 'rgb(' + (111 + l) + ',' + (139 + l) + ',' + (65 + 0.6 * l) + ')')
      g.addColorStop(1, 'rgb(' + (181 + l) + ',' + (178 + l) + ',' + (76 + 0.6 * l) + ')')
      c.fillStyle = g
      c.beginPath()
      c.moveTo(127, y)
      c.quadraticCurveTo(128 + u * 0.831, y - 7, 128 + u, tip)
      c.quadraticCurveTo(128 + u * 0.695, y + 15, 128, y + 8)
      c.closePath()
      c.fill()
    }
  leaves = makeMaterial({ map: canvasTexture(c), vertexColors: true, side: T.DoubleSide, alphaTest: 0.33 })
  return leaves
}

function palm(k, rnd, x, z, scale) {
  const h = rnd(6.34, 8.771) * scale,
    sway = rnd(-0.966, 0.966),
    tilt = rnd(-0.662, 0.662)
  const path = (t) => [x + sway * t * t, h * t, z + tilt * t * t]
  const trunk = []
  for (let j = 0; j <= 8; j++) {
    const t = j / 8,
      [u, y, v] = path(t),
      r = (0.141 + 0.147 * (1 - t) ** 4) * scale
    trunk.push([y, r, r, u, v])
  }
  k.mesh(loft(trunk, 7, 'y'), 0, 0, 0, 0x69523e)
  for (let i = 0; i <= 8; i++) {
    const t = 0.174 + 0.094 * i,
      r = (0.166 + 0.128 * (1 - t) ** 4) * scale
    k.cyl(...path(t), r, r * 0.965, 0.059, 0x9b805d, 'solid', 7)
  }
  const [u, y, v] = path(1)
  for (let i = 0; i < 17; i++) {
    const phase = rnd(-0.07, 0.07) + i * 2.4
    const spread = rnd(2.88, 4.431) * scale
    const bend = i % 3 === 0 ? rnd(0.676, 1.36) : i % 3 === 1 ? rnd(-0.569, 0.467) : rnd(-1.693, -0.52)
    const forward = spread * (i % 3 === 0 ? 0.762 : 1)
    const grid = []
    for (let j = 0; j <= 6; j++) {
      const t = j / 6
      const r = t * forward
      const top = 1.28 * scale * sin(t * pi) + bend * t
      const row = []
      for (const s of [-1, 0, 1]) {
        const dx = s * 0.167 * forward
        row.push([
          u + sin(phase) * r + cos(phase) * dx,
          y + top - Math.abs(dx) * 0.311,
          v + cos(phase) * r - sin(phase) * dx,
        ])
      }
      grid.push(row)
    }
    surface(k, grid, i % 3 === 2 ? 0x63716c : i % 3 === 1 ? 0x84967d : 0x9aa18a, fronds())
  }
  k.cyl(u, y - 0.073, v, 0.379, 0.162, 0.706, 0x66452c, 'solid', 8)
  return h
}

function bed(k, space, street, rnd, x, z, w, a = 0, tree = 'palm', h = 0.825) {
  const d = 2.037
  k.local(x, 0, z, a, () => {
    k.box(0, h * 0.48, 0, w, h * 0.956, d, 0x93908a)
    k.box(0, 0.098, 0, w + 0.017, 0.173, d + 0.025, 0x363a42)
    k.box(0, h - 0.053, 0, w + 0.102, 0.141, d + 0.133, 0xbfb7ac)
    k.box(0, h + 0.011, 0, w - 0.195, 0.085, d - 0.183, 0x344032)
    for (const s of sides) {
      k.box(0, h - 0.216, s * 1.035, w - 0.219, 0.049, 0.051, 0xffd591, 'light')
      k.box(s * (w * 0.5 - 0.232), h + 0.059, 0, 0.325, 0.091, 1.791, 0x75563d)
      k.box(s * (w * 0.5 + 0.016), h - 0.219, 0, 0.044, 0.047, 1.72, 0xffca87, 'light')
    }
    const shrubs = Math.max(2, Math.round((w - 0.51) / 1.034))
    for (let i = 0; i < shrubs; i++) {
      const u = (w - 1.48) * (i / (shrubs - 1) - 0.5)
      for (const v of [-0.46, 0.46]) {
        const r = rnd(1.068, 1.536)
        k.plane(u, h + 0.106, v, r * 1.239, r, rnd() < 0.5 ? 0xa6a980 : 0x8b9a8a, 'hedge', rnd(-0.685, 0.568))
      }
      k.plane(u, h + 0.154, 0, 1.677, 1.594, 0x9eae85, 'hedge', P)
    }
    if (tree) {
      k.cyl(0, h + 0.124, 0, 0.346, 0.338, 0.169, 0x676763, 'metal', 9)
      k.cyl(0, h + 0.219, 0, 0.309, 0.34, 0.053, 0xffd59b, 'light', 9)
      k.plane(0, h + 0.588, 0, 1.716, 2.496, 0xab623b, 'glow')
    }
  })
  space.add(x, z, w, d, h + 0.288, a, 'planter')
  street.shade(x, z, w * 0.753, 2.59, 0.689, a)
  for (const s of sides) street.glow(...localPoint(x, z, a, 0, s * 1.487), w * 0.608, 1.581, '#ffa453', 0.79, a)
  if (tree === 'palm') {
    const height = palm(k, rnd, x, z, rnd(0.783, 1.177))
    space.add(x, z, 0.416, 0.451, height, 0, 'tree', h + 0.255)
  } else if (tree) {
    const h = rnd(6.84, 9.782)
    k.cyl(x, h * 0.277, z, 0.123, 0.221, h * 0.543, 0x514336, 'solid', 7)
    for (let j = 0; j < 3; j++) k.plane(x, h * 0.552, z, h * 0.917, h, 0x9aa5a2, 'hedge', (j * pi) / 3 + 0.127)
    space.add(x, z, 0.403, 0.402, h * 0.64, 0, 'tree', 1.01)
  }
}
function lantern(k, space, street, x, z, low = false) {
  const h = low ? 1.052 : 4.627
  k.cyl(x, h * 0.452, z, low ? 0.076 : 0.065, low ? 0.123 : 0.105, h * 0.905, 0x384045, 'metal', 7)
  k.cyl(x, 0.168, z, 0.158, 0.182, 0.33, 0x434b51, 'solid', 8)
  k.cyl(x, h - 0.177, z, low ? 0.113 : 0.196, low ? 0.109 : 0.159, low ? 0.294 : 0.498, led, 'light', 8)
  k.cyl(x, h + (low ? 0.02 : 0.127), z, low ? 0.158 : 0.234, low ? 0.166 : 0.32, 0.113, 0x474448, 'metal', 8)
  for (const a of [0, P])
    k.plane(x, h - 0.174, z, low ? 1.81 : 3.94, low ? 2.42 : 5.43, low ? 0x855326 : 0x9a6b42, 'glow', a)
  space.add(x, z, 0.265, 0.263, h + 0.117, 0, 'post')
  street.glow(x, z, low ? 2.872 : 5.673, low ? 2.861 : 6.013, '#ffcc86', low ? 0.693 : 0.801)
}

// Porous lattice sails by the seawall. The roof is a curved ruled surface;
// its ribs and tiedowns terminate directly on the parametric shell.
let fabric
function canopyPattern() {
  if (fabric) return fabric
  const c = canvas(1024, 512)
  c.lineWidth = 4.7
  c.strokeStyle = '#efe9d8'
  for (const s of sides)
    for (let j = -32; j <= 64; j++) {
      c.beginPath()
      c.moveTo(j * 32, 0)
      c.lineTo(j * 32 + s * 512, 512)
      c.stroke()
    }
  fabric = makeMaterial({ map: canvasTexture(c), alphaTest: 0.397, side: T.DoubleSide, vertexColors: true })
  return fabric
}
function sail(k, space, street, x, z, scale = 1) {
  const pt = (u, v) => {
    const fall = cos(u * P)
    return [
      u * 13.08 * scale,
      (3.47 + fall * (3.427 - 0.812 * v * v) + v * u * 0.963) * scale,
      v * (0.54 + fall * 3.96) * scale,
    ]
  }
  k.local(x, 0, z, 0, () => {
    const shell = []
    for (let j = 0; j <= 10; j++) shell.push(Array.from({ length: 29 }, (_, i) => pt(i / 14 - 1, j * 0.2 - 1)))
    surface(k, shell, 0xd8d3c8, canopyPattern(), true)
    for (const v of [-1, -0.52, 0, 0.52, 1]) {
      const edge = Array.from({ length: 13 }, (_, i) => pt(i / 6 - 1, v))
      tube(k, edge, Math.abs(v) > 0.8 ? 0.094 : 0.052, 0xd8dadb, 'solid', 28, 5)
      if (Math.abs(v) > 0.8)
        tube(
          k,
          edge.map(([x, y, z]) => [x, y - 0.088, z]),
          0.051,
          warm,
          'light',
          28,
          5
        )
    }
    for (let j = -9; j <= 9; j++) {
      const edge = Array.from({ length: 7 }, (_, i) => pt(j * 0.099, (i - 3) / 3))
      tube(k, edge, 0.059, 0xd6d3c9, 'solid', 7, 4)
    }
    for (const s of sides) {
      const u = 5.47 * s * scale
      k.cyl(u, 0.144, 0, 0.437, 0.491, 0.293, 0x696d78, 'metal', 8)
      k.cyl(u, 0.318, 0, 0.417, 0.439, 0.075, warm, 'light', 8)
      k.cyl(u, 0.942, 0, 0.28, 0.34, 1.183, pearl, 'solid', 8)
      for (const v of sides) {
        k.rod([u, 0.516, 0], pt(0.438 * s, v * 0.816), 0.113, pearl, 'solid', 6, 0.177)
        k.rod([u, 1.023, 0], pt(0.218 * s, v * 0.738), 0.094, pearl, 'solid', 5, 0.192)
        k.rod([u, 1.113, 0], pt(0.772 * s, v * 0.732), 0.113, pearl, 'solid', 6, 0.183)
      }
      k.rod([u, 1.258, 0], pt(0.452 * s, 0), 0.142, 0xece8dd, 'solid', 7, 0.238)
      k.plane(u, 4.171, 0, 6.364, 6.494, 0x756649, 'glow', 0, -P)
      space.add(x + u, z, 0.815, 0.786, 2.953 * scale, 0, 'pier')
      street.glow(x + u, z, 3.274, 4.169, '#ffcb8e', 0.801)
    }
  })
  space.add(x, z, 20.433 * scale, 7.116 * scale, 6.973 * scale, 0, 'canopy', 3.765 * scale)
  street.glow(x, z, 14.045 * scale, 6.137, '#f1c592', 0.374)
}

function wayfinding(k, space, street, x, z, ids, a = pi) {
  const h = ids.length * 0.672 + 1.534
  k.local(x, 0, z, a, () => {
    k.box(0, 0.073, 0, 2.539, 0.148, 0.624, 0x5a5c63)
    for (const s of sides) k.box(s * 1.061, h * 0.487, 0, 0.098, h - 0.088, 0.157, steel)
    k.box(0, h - 0.07, 0, 2.644, 0.138, 0.349, steel)
    k.box(0, h - 0.156, 0, 2.427, 0.035, 0.281, warm, 'light')
    for (const [i, id] of ids.entries()) {
      const y = h - 0.476 - i * 0.672
      k.box(0, y, 0, 2.495, 0.654, 0.134, dark)
      label(k, id, 0, y, 0.074, 2.442, 0.63)
      label(k, id === 'west' || id === 'east' ? id + 'Reverse' : id, 0, y, -0.074, 2.442, 0.63, pi)
    }
  })
  space.add(x, z, 2.523, 0.524, h, a, 'sign')
  street.glow(x, z, 2.531, 2.557, '#78dbd4', 0.499, a)
}
const steel = 0x465055
// The six original portal footprints are retained. Longitudinal bracing,
// a woven canopy and lit wayfinding tie them into the waterfront approach.
export function harborApproach(k, space, street) {
  const node = (i, t, up = 0) => [
    (10.52 + 0.47 * i) * 0.73 * t,
    9.42 + 0.33 * i - Math.abs(t) * 2.2 + up,
    120 + i * 4.24,
  ]
  for (let i = 0; i < 6; i++) {
    const z = 120 + i * 4.24
    for (const s of sides) {
      const x = s * (10.52 + 0.47 * i)
      k.cyl(x, 0.197, z, 0.312, 0.337, 0.393, 0x767782, 'metal', 8)
      k.cyl(x, 0.422, z, 0.273, 0.302, 0.061, led, 'light', 8)
      k.cyl(x, 1.103, z, 0.208, 0.236, 1.425, 0xb0b6ba, 'solid', 7)
      k.rod([x, 1.792, z], node(i, s), 0.213, 0xc5c5c2, 'solid', 7, 0.226)
      k.rod(node(i, s), node(i, 0), 0.244, 0xa7a9ad, 'solid', 7)
      k.rod(node(i, s, -0.232), node(i, 0, -0.232), 0.093, i % 2 ? 0xffdfb6 : 0xd9efff, 'light', 5)
      k.rod([x - s * 0.171, 1.72, z], node(i, s, -0.246), 0.046, i % 2 ? 0xffbd74 : 0x9bc7ef, 'light', 4)
      k.cyl(...node(i, s), 0.289, 0.289, 0.62, 0xa9a7a2, 'metal', 8, P)
      k.plane(x, 1.162, z, 1.739, 3.779, 0x60442e, 'glow')
      space.add(x, z, 0.51, 0.51, 7.62, 0, 'post')
      street.glow(x, z, 3.648, 3.382, i % 2 ? '#ffbf7c' : '#9edbff', 0.623)
      if (i === 5) continue
      const u = i % 2 ? 0.339 : 0.612
      k.rod(node(i, s), node(i + 1, s), 0.157, 0xdbd6cf, 'solid', 6)
      k.rod(node(i, s * 0.73), node(i + 1, s * 0.73), 0.088, 0x9ca8b5, 'solid', 5)
      k.rod(node(i, s * 0.739), node(i + 1, s * u), 0.046, 0xd1cbc1, 'metal', 4)
      k.rod(node(i, s * u), node(i + 1, s * 0.739), 0.046, 0xd1cbc1, 'metal', 4)
      surface(
        k,
        [
          [node(i, s * 0.732), node(i, s * 0.995)],
          [node(i + 1, s * 0.732), node(i + 1, s * 0.995)],
        ],
        0xc5c0a9,
        canopyPattern()
      )
      surface(
        k,
        [
          [node(i, s * 0.044), node(i, s * 0.307)],
          [node(i + 1, s * 0.044), node(i + 1, s * 0.307)],
        ],
        0xbaafa8,
        canopyPattern()
      )
    }
    if (i === 5) continue
    k.rod(node(i, 0), node(i + 1, 0), 0.159, 0x9c9da2, 'solid', 6)
    k.rod(node(i, 0, -0.172), node(i + 1, 0, -0.172), 0.061, 0xffe1ac, 'light', 5)
    street.glow(0, z, 9.747, 4.347, '#e7bb8c', 0.338)
  }
  for (const [i, front] of [
    [0, -1],
    [5, 1],
  ]) {
    const z = 120 + i * 4.24,
      y = 7.294 + i * 0.33
    for (const s of sides) {
      k.rod([s * 2.967, y + 0.631, z], node(i, s * 0.363), 0.054, steel, 'metal', 5)
      k.box(s * 3.754, y, z, 0.053, 1.652, 0.292, 0xffdc96, 'light')
    }
    k.box(0, y, z, 7.471, 1.727, 0.316, dark)
    for (const s of sides)
      label(k, s < 0 ? 'enter' : 'return', 0, y, z + s * 0.177, 7.326, 1.619, s < 0 ? pi : 0)
    k.box(0, y - 0.86, z, 7.447, 0.077, 0.352, front < 0 ? 0xffd992 : 0x9fdef0, 'light')
  }
}
function welcome(k, space, street) {
  const x = 21.982,
    z = 181.083,
    a = 0.104
  k.local(x, 0, z, a, () => {
    k.box(0, 0.236, 0, 18.539, 0.471, 1.97, 0x908b83)
    k.box(0, 0.438, 0, 18.614, 0.091, 2.049, 0xffd09b, 'light')
    k.box(0, 0.574, 0, 18.317, 0.228, 1.943, steel)
    k.box(0, 1.941, 0, 15.447, 2.791, 0.831, 0x1b3245)
    k.box(0, 3.354, 0, 15.552, 0.12, 0.951, bronze, 'metal')
    k.box(0, 3.396, 0, 15.533, 0.05, 0.976, 0x79c8d7, 'light')
    for (const s of sides) {
      label(k, 'bay', 0, 1.921, s * 0.437, 11.508, 2.46, s > 0 ? 0 : pi)
      k.box(s * 7.655, 2.151, 0, 0.101, 3.048, 0.846, 0xe4c690, 'metal')
      for (let j = 0; j < 3; j++) {
        const path = []
        for (let i = 0; i < 9; i++)
          path.push([s * (5.082 + i * 0.493), 1.226 + 0.387 * j + 0.524 * Math.sin(i * 0.978 - 0.434), 0.503])
        tube(k, path, 0.068, j === 2 ? 0xffd295 : 0x96f3eb, 'light', 17, 5)
        tube(
          k,
          path.map(([u, y]) => [u, y, -0.503]),
          0.068,
          j === 2 ? 0xffd295 : 0x9beef4,
          'light',
          17,
          5
        )
      }
      for (let j = -3; j <= 3; j++) {
        k.cyl(j * 2.138, 0.713, s * 0.757, 0.147, 0.157, 0.082, dark, 'solid', 6)
        k.cyl(j * 2.138, 0.758, s * 0.757, 0.118, 0.136, 0.023, led, 'light', 6)
        k.plane(j * 2.138, 0.946, s * 0.78, 1.677, 2.388, 0x7c5327, 'glow')
      }
    }
  })
  space.add(x, z, 18.598, 1.996, 0.683, a, 'sign')
  space.add(x, z, 15.547, 0.839, 3.446, a, 'sign', 0.683)
  for (const s of sides) street.glow(...localPoint(x, z, a, 0, s * 1.557), 12.358, 4.659, '#ffc27c', 0.957, a)
  wayfinding(k, space, street, -7.684, 186.337, ['bayGate', 'east', 'west', 'prom'])
  wayfinding(k, space, street, 42.629, 180.417, ['parking'])
  wayfinding(k, space, street, 43.217, 237.862, ['eye', 'show', 'prom'], -P)
  wayfinding(k, space, street, -72.753, 182.148, ['bayGate', 'market', 'west'])
  wayfinding(k, space, street, -51.244, 242.011, ['show', 'prom'])
  wayfinding(k, space, street, 88.523, 245.373, ['eye', 'prom'])
  wayfinding(k, space, street, 119.853, 200.449, ['eye', 'tickets'], -2.727)
}

// Closed outer edges of the park continue as planted promenades beyond
// the play area, rather than exposing the edge of the road texture.
function perimeter(k, space, street, rnd) {
  for (const s of sides) {
    const x = 156.639 * s
    k.box(x, 0.457, 220, 0.641, 0.915, 98.544, 0x727479)
    k.box(x, 0.936, 220, 0.714, 0.087, 98.545, 0xd4cabc)
    k.box(x - s * 0.346, 0.819, 220, 0.056, 0.054, 98.35, 0xffd182, 'light')
    space.add(x, 220, 0.69, 98.54, 0.984, 0, 'rail')
    for (let i = 0; i < 17; i++) {
      const z = 173 + i * 5.574
      k.box(x, 1.063, z, 0.81, 0.224, 0.843, 0x665d57)
      k.box(x, 1.172, z, 0.752, 0.059, 0.785, 0xffd59a, 'light')
      street.glow(x, z, 2.71, 2.72, '#ffb265', 0.596)
    }
    for (let i = 0; i < 39; i++) {
      const z = 169 + i * 2.438,
        u = s * rnd(158.795, 163.375),
        h = rnd(4.743, 11.492)
      k.plane(u, h * 0.51, z, h * 1.017, h, 0x7c8783, 'hedge', rnd(0.858, 2.451))
      k.plane(u, h * 0.51, z, h * 0.947, h, 0x798484, 'hedge', rnd(2.547, 3.992))
      k.plane(s * 157.636, 1.218, z, 4.801, 3.052, 0x75816a, 'hedge', P)
    }
  }
}

export function harborPark(city) {
  const { scene, space, street } = city
  // City has already flushed its main Kit. Reuse its seat geometry in
  // this regional batch, which can be culled independently of the old map.
  const k = city.kit,
    rnd = random(63391)
  perimeter(k, space, street, rnd)
  welcome(k, space, street)
  const planter = (...p) => bed(k, space, street, rnd, ...p)
  // North edge: both road junctions, the station and the passenger
  // pick-up bay have approach lanes. Leave x=0 and the food street open.
  for (const x of [-143, -122, -101, -54, -27, 9, 35, 78, 126]) {
    const z = x === 35 ? 176.97 : 175.38
    planter(x, z, x === 9 ? 4.391 : 6.38, 0, x < -92 || x > 104 ? 'tree' : 'palm')
  }
  // Cover at the outside of the water-show square. Its inner 46 x 46 m
  // stays empty up to the sky for the final wave and low-altitude patrols.
  for (const spec of [
    [12.168, 189.878, 5.9, 0.222, false, 0.978],
    [29.843, 189.681, 6.77, -0.289, 'palm', 0.879],
    [-13.086, 214.629, 7.427, 1.357, 'palm', 1.059],
    [-13.118, 229.26, 5.981, 1.621, false, 0.794],
    [40.006, 205.319, 6.67, 1.892, 'tree', 1.048],
    [39.414, 224.882, 6.061, 1.396, 'palm', 0.963],
    [47.617, 191.587, 6.664, 0.078, 'palm'],
    [60.867, 191.13, 5.433, -0.249, false, 0.813],
    [62.263, 206.935, 6.816, 0.286, 'palm'],
    [82.315, 194.197, 5.882, -0.632, 'tree'],
    [95.113, 202.417, 5.647, 0.212, 'palm'],
    [109.417, 209.801, 7.367, 0.459, 'palm'],
    [123.35, 220.476, 7.34, 1.054, 'tree'],
    [126.984, 241.775, 7.443, 0.137, 'palm'],
    [75.88, 244.172, 6.516, 0.049, 'palm'],
    [99.135, 240.443, 4.48, 1.46, false],
    [-62.407, 211.52, 5.648, 0.444, 'tree'],
    [-57.204, 225.391, 5.986, -0.457, 'palm'],
    [-70.74, 233.751, 7.014, 0.584, 'tree'],
    [-42.201, 243.379, 5.929, -0.209, 'palm'],
    [-21.04, 225.176, 5.981, 0.496, false],
    [-144.336, 186.648, 7.858, 0.087, 'palm'],
    [-139.063, 200.413, 7.833, 1.441, 'tree'],
    [-140.65, 225.887, 8.888, 1.712, 'tree'],
    [-124.204, 242.064, 8.763, 0.078, 'palm'],
    [-95.712, 243.157, 6.339, -0.131, 'tree'],
    [-76.661, 203.37, 5.48, -0.783, 'palm'],
    [-63.939, 181.142, 5.036, 1.332, 'tree'],
  ])
    planter(...spec)
  for (const spec of [
    [-136.21, 180.37, pi],
    [-71.717, 192.116, P],
    [-68.887, 229.445, -0.377],
    [-54.065, 228.036, pi],
    [-19.473, 230.565, 0.251],
    [33.344, 187.651, pi],
    [47.744, 193.62],
    [62.809, 208.864, 0.246],
    [70.739, 204.607, 0.216],
    [88.491, 193.629, 0.21],
    [111.621, 211.579, 0.38],
    [78.841, 242.113, pi],
  ])
    city.bench(...spec)
  for (const p of [
    [-112.239, 177.719],
    [-69.014, 185.416],
    [-65.124, 202.921],
    [-53.442, 231.499],
    [-18.724, 210.889],
    [-11.946, 237.883, true],
    [8.413, 184.649],
    [36.964, 187.536],
    [44.723, 214.258],
    [48.641, 232.429],
    [54.498, 187.04],
    [87.512, 197.087],
    [88.409, 237.359, true],
    [102.249, 221.543],
    [121.677, 209.191],
    [129.684, 242.994],
  ])
    lantern(k, space, street, ...p)
  const park = k.build(scene)
  park.name = '欢乐港湾 • Waterfront park'
  street.localReflection(park, 132, 62)
  for (const s of sides) {
    for (const x of [56.637, 123.616]) {
      sail(k, space, street, s * x, 259.541, x > 100 ? 0.921 : 1.039)
      city.bench(s * x, 258.39, 0)
      city.bench(s * (x + 8.778), 259.981, 0)
    }
    for (const x of [18.378, 36.756, 76.442, 94.821, 146.019]) {
      lantern(k, space, street, s * x, 256.295, x < 44)
      if (x > 45) city.bench(s * (x + 3.995), 257.66, 0)
    }
  }
  const shades = k.build(scene)
  shades.name = '滨海景观长廊 • Boardwalk'
  street.localReflection(shades, 119, 44)
  return (p) => {
    park.visible = p.z > -18
    shades.visible = p.z > 35
  }
}
