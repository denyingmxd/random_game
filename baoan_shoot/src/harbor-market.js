import { Kit, P, T, loft } from './kit.js'
import { TAU, random } from './space.js'
import { dark, fineDetails, label, localPoint, pearl, sides, tube, warm } from './harbor-detail.js'

// Six-metre lanes through the market meet on a compass in the paving.
// Keep tables, posts and sales counters outside those lanes.
const timber = 0x9e7251,
  iron = 0x302b2c
const bulb = new T.Color(1.92, 1.27, 0.51)
const shops = [
  [0x842e23, 0xff995d, '#ffa45d', 0],
  [0x33534a, 0xffdeb4, '#ffc589', 1],
  [0x265e72, 0x98faff, '#81ceff', 1],
  [0x80332e, 0xff6a3d, '#ff7c55', 0],
  [0xa7522b, 0xffca83, '#ffbb77', 0],
  [0x25453e, 0xffda9f, '#ffd293', 1],
  [0x994947, 0xffbeb5, '#ff92aa', 2],
  [0x253a5d, 0x81ddfa, '#5bc0ff', 0],
]

function lantern(k, x, y, z, c) {
  k.cyl(x, y + 0.227, z, 0.025, 0.025, 0.35, iron, 'solid', 5)
  k.mesh(
    loft(
      [
        [-0.244, 0.103, 0.103],
        [-0.18, 0.172, 0.172],
        [0, 0.21, 0.21],
        [0.18, 0.172, 0.172],
        [0.244, 0.103, 0.103],
      ],
      10,
      'y'
    ),
    x,
    y,
    z,
    c,
    'light'
  )
  for (const s of sides) k.cyl(x, y + s * 0.252, z, 0.096, 0.096, 0.061, iron, 'solid', 7)
  k.cyl(x, y - 0.366, z, 0.023, 0.051, 0.18, 0x933825, 'solid', 5)
  k.plane(x, y, z + 0.139, 1.49, 1.49, 0x9d4d2b, 'glow')
}

function display(k, id, menu, rnd) {
  // Pass shelf, a drinks fridge / cold cabinet with lit bottles and
  // a warm steel griddle or a stack of paper cups by the register.
  k.box(-2.43, 1.64, 2.134, 1.03, 1.26, 0.67, dark, 'metal')
  k.box(-2.43, 1.64, 2.48, 0.953, 1.18, 0.03, 0x363c43, 'light')
  for (let shelf = 0; shelf < 3; shelf++) {
    const y = 1.107 + 0.36 * shelf
    k.box(-2.43, y, 2.602, 0.964, 0.021, 0.244, 0xc6b9b4, 'metal')
    k.box(-2.43, y + 0.317, 2.649, 0.94, 0.019, 0.081, warm, 'light')
    for (let i = 0; i < 6; i++) {
      const x = -2.792 + i * 0.146
      const c = [0xc26025, 0x719650, 0xab3829, 0xc19b67, 0x3f8075, 0xa88e57][(i + id + shelf) % 6]
      k.cyl(x, y + 0.125, 2.604, 0.052, 0.059, 0.229, c, 'solid', 5)
      k.box(x, y + 0.125, 2.655, 0.091, 0.061, 0.024, pearl)
      k.cyl(x, y + 0.254, 2.604, 0.034, 0.034, 0.051, 0xf9c591, 'solid', 5)
    }
  }
  for (const s of sides) k.box(-2.43 + s * 0.487, 1.64, 2.644, 0.043, 1.26, 0.16, 0x929aa2, 'metal')
  if (menu === 0) {
    k.box(-0.696, 1.151, 2.333, 1.76, 0.173, 0.686, 0x68737d, 'metal')
    k.box(-0.696, 1.243, 2.333, 1.641, 0.046, 0.584, 0x402927)
    for (let i = 0; i < 10; i++) {
      const x = -1.383 + 0.148 * i
      k.box(x, 1.274, 2.422, 0.017, 0.017, 0.755, 0xb08c65)
      for (let j = 0; j < 3; j++)
        k.box(
          x,
          1.284,
          2.183 + 0.153 * j,
          rnd(0.081, 0.112),
          0.093,
          0.13,
          rnd() < 0.7 ? 0xc47334 : 0xe9a44f,
          'solid',
          rnd(-0.14, 0.14)
        )
    }
    for (let i = 0; i < 4; i++) k.cyl(-1.309 + i * 0.41, 1.151, 2.696, 0.036, 0.036, 0.052, dark, 'metal', 6, P)
    k.box(-0.697, 2.217, 1.81, 1.98, 0.264, 0.679, 0x938c86, 'metal')
    k.box(-0.697, 2.08, 2.059, 1.732, 0.023, 0.113, bulb, 'light')
  } else {
    k.box(-1.07, 1.235, 2.405, 0.79, 0.35, 0.573, 0xb38a60)
    for (let j = 0; j < 9; j++) {
      const x = -1.313 + (j % 3) * 0.236,
        z = 2.213 + Math.floor(j / 3) * 0.191
      k.cyl(
        x,
        1.423 + rnd(-0.033, 0.027),
        z,
        0.08,
        0.105,
        0.19,
        [0xeca936, 0x83a146, 0x993f23][(j + id) % 3],
        'solid',
        6
      )
    }
    for (let i = 0; i < 5; i++) {
      const h = rnd(0.26, 0.47)
      k.cyl(-0.41 + i * 0.166, 1.065 + h / 2, 2.467, 0.081, 0.063, h, i % 2 ? pearl : 0xc69260, 'solid', 6)
      k.cyl(-0.41 + i * 0.166, 1.068 + h, 2.467, 0.086, 0.086, 0.02, pearl, 'solid', 6)
    }
  }
  // Register and two terminals angled towards customers.
  k.box(1.694, 1.108, 2.46, 0.51, 0.081, 0.341, iron)
  k.box(1.694, 1.204, 2.467, 0.083, 0.192, 0.129, iron)
  k.box(1.694, 1.38, 2.481, 0.538, 0.349, 0.071, dark, 'solid', 0, -0.288)
  k.box(1.694, 1.38, 2.519, 0.484, 0.297, 0.018, 0x71acd0, 'light', 0, -0.288)
  for (const x of [0.73, 1.06]) {
    k.box(x, 1.201, 2.557, 0.222, 0.291, 0.045, 0xd1c3a0, 'solid', 0, -0.23)
    k.box(x, 1.212, 2.585, 0.166, 0.166, 0.031, x < 1 ? 0x396a64 : 0x2c4c72, 'solid', 0, -0.23)
  }
  for (let i = 0; i < 6; i++) {
    const x = (i % 3) * 0.154 + 2.192,
      z = 2.346 + Math.floor(i / 3) * 0.149
    k.cyl(x, 1.219, z, 0.043, 0.058, 0.307, [0xa6301b, 0xe28c28, 0x8e3c22][i % 3], 'solid', 6)
    k.cyl(x, 1.403, z, 0.016, 0.038, 0.063, pearl, 'solid', 5)
  }
}

function stall(k, detail, space, street, id, x, z, dir, rnd) {
  const [colour, accent, tint, menu] = shops[id],
    a = dir > 0 ? 0 : Math.PI
  const width = 7.53
  const box = (u, v, w, d, h, base = 0) => space.add(...localPoint(x, z, a, u, v), w, d, h, a, 'kiosk', base)
  box(0, -0.642, width, 4.089, 3.82)
  box(0, 2.094, width, 1.401, 1.082)
  box(0, 2.1, width, 1.444, 3.79, 2.503)
  for (const s of sides) box(s * 3.465, 2.096, 0.593, 1.395, 2.504, 1.082)
  street.glow(x, z + dir * 3.334, 5.34, 4.21, tint, 0.95)
  street.glow(x, z - dir * 2.87, 5.31, 2.88, tint, 0.64)
  street.shade(x, z, 5.18, 4.47, 0.89)
  k.local(x, 0, z, a, () => {
    k.box(0, 1.852, -0.645, width, 3.693, 4.09, 0x493b34)
    k.box(0, 1.851, -2.711, width - 0.098, 3.6, 0.081, colour)
    k.box(0, 1.337, -2.789, 5.755, 2.564, 0.129, iron)
    k.plane(0, 1.352, -2.866, 5.66, 2.441, 0xe3cec0, 'shop', Math.PI, 0, [
      (id % 3) * 0.241,
      0.352,
      0.474,
      0.297,
    ])
    label(k, 'food' + id, 0, 3.188, -2.943, 4.29, 0.946, Math.PI)
    k.box(0, 2.668, -2.987, 6.67, 0.067, 0.54, accent, 'light')
    k.box(0, 0.495, 2.079, width, 1.003, 1.44, colour)
    k.box(0, 0.134, 2.822, width - 0.08, 0.204, 0.061, iron)
    k.box(0, 0.937, 2.827, width - 0.17, 0.063, 0.055, accent, 'light')
    k.box(0, 1.027, 2.103, width + 0.035, 0.091, 1.632, 0xdabe99)
    const interior = [0xffd3ac, 0xffecd2, 0xd0e5ff, 0xe6bc9c][id % 4]
    k.plane(0, 1.791, 1.419, 6.917, 1.792, interior, 'shop', 0, 0, [0.013 + id * 0.032, 0.372, 0.738, 0.224])
    k.box(0, 2.127, 1.464, 6.76, 0.086, 0.16, iron)
    label(k, 'menu' + [0, 1, 6, 3, 4, 5, 2, 7][id], 0.529, 2.113, 1.58, 2.47, 0.662)
    label(k, 'open', 2.483, 2.29, 2.29, 1.047, 0.326)
    k.box(0, 3.038, 2.106, width, 1.075, 1.425, colour)
    k.box(0, 3.149, 2.845, 5.86, 1.044, 0.107, iron)
    label(k, 'food' + id, 0, 3.15, 2.909, 5.791, 0.997)
    k.box(0, 3.668, 0, width + 0.164, 0.197, 5.924, iron)
    k.box(0, 3.709, 0.051, width + 0.025, 0.055, 5.897, accent, 'light')
    k.box(0, 2.542, 2.499, 6.63, 0.053, 0.432, bulb, 'light')
    k.plane(0, 2.394, 2.634, 6.384, 1.255, 0x8e5434, 'glow', 0, -P)
    // Sloping fabric valance, timber side frames and metal shutters.
    for (let i = 0; i < 17; i++) {
      const u = (i - 8) * 0.432
      const canvas = i % 2 ? colour : id % 2 ? 0xd8c3a1 : 0xe8b487
      k.box(u, 2.603, 3.141, 0.435, 0.073, 1.011, canvas, 'solid', 0, 0.287)
      k.box(u, 2.399, 3.615, 0.43, 0.138, 0.073, canvas)
    }
    for (const s of sides) {
      k.box(s * 3.475, 1.283, 2.105, 0.596, 2.553, 1.462, timber)
      k.box(s * 3.618, 1.307, 2.884, 0.114, 2.574, 0.113, iron)
      k.box(s * 3.314, 1.522, 2.888, 0.052, 1.809, 0.072, accent, 'light')
      k.box(s * 3.618, 1.864, -2.843, 0.123, 3.52, 0.119, timber)
      k.box(s * 3.544, 3.124, 2.827, 0.064, 0.91, 0.051, accent, 'light')
      k.box(s * 3.781, 1.844, -0.113, 0.025, 3.451, 5.074, colour)
      k.plane(s * 3.808, 1.824, -0.43, 3.944, 2.168, interior, 'shop', s * P, 0, [
        0.065 + (id % 3) * 0.123,
        0.368,
        0.519,
        0.257,
      ])
      label(k, 'food' + id, s * 3.834, 3.221, -0.412, 3.41, 0.641, s * P)
      lantern(k, s * 2.96, 2.059, 3.441, id % 3 === 1 ? warm : 0xff6330)
    }
  })
  detail.local(x, 0, z, a, () => {
    display(detail, id, menu, rnd)
    for (let i = 0; i < 32; i++)
      detail.box((i - 15.5) * 0.213, 0.557, 2.823, 0.15, 0.633, 0.061, i % 2 ? timber : 0x855a3e)
    for (let i = 0; i < 4; i++) detail.box((i - 1.5) * 1.4, 1.335, -2.901, 0.061, 2.483, 0.111, iron)
    for (let i = 0; i < 5; i++)
      detail.box((i - 2) * 1.57, 3.818, -0.111, 0.059, 0.063, 5.644, 0x837469, 'metal')
    for (const s of sides) detail.box(s * 2.246, 3.982, -1.126, 1.337, 0.403, 1.041, 0x68676a, 'metal')
    detail.box(2.246, 4.201, -1.126, 0.88, 0.041, 0.6, iron)
    for (let i = 0; i < 6; i++)
      detail.box(2.246, 4.236, -1.376 + i * 0.101, 0.978, 0.026, 0.026, 0xb0aaa2, 'metal')
  })
}
function gate(k, space, street, x) {
  k.local(x, 0, 194, P, () => {
    for (const s of sides) {
      const u = s * 6.87
      k.box(u, 2.896, 0, 0.457, 5.792, 0.443, iron)
      k.box(u, 0.507, 0, 0.723, 1.014, 0.722, 0x878384)
      k.box(u, 0.987, 0, 0.746, 0.132, 0.74, 0x615349, 'metal')
      k.box(u, 3.173, 0, 0.504, 0.135, 0.524, 0xffa961, 'light')
      k.rod([u, 3.03, 0], [u - s * 2.06, 5.412, 0], 0.14, timber, 'solid', 5)
      for (const b of sides) k.box(u, 2.112, b * 0.256, 0.073, 1.93, 0.057, 0xffb470, 'light')
      space.add(x, 194 - u, 0.722, 0.72, 5.71, 0, 'post')
      street.glow(x, 194 - u, 2.31, 2.61, '#ff9452', 0.68)
    }
    k.box(0, 5.536, 0, 15.263, 0.279, 0.749, iron)
    k.box(0, 5.697, 0, 15.594, 0.102, 0.923, 0x894527)
    k.box(0, 5.393, 0, 14.876, 0.107, 0.657, 0xffcc87, 'light')
    k.box(0, 4.921, 0, 6.35, 1.594, 0.967, iron)
    for (const s of sides) {
      label(k, 'market', 0, 4.932, s * 0.492, 6.222, 1.532, s === 1 ? 0 : Math.PI)
      for (let i = 0; i < 3; i++) lantern(k, s * (3.776 + i * 0.948), 4.977, 0, i % 2 ? warm : 0xff7340)
    }
  })
  space.add(x, 194, 0.788, 13.65, 5.71, 0, 'beam', 4.151)
  street.glow(x, 194, 4.59, 7.36, '#ff9f5c', 0.43)
}

function festoon(k, x, twist) {
  const z1 = 186.113,
    z2 = 201.887
  for (const z of [z1, z2]) k.cyl(x, 4.963, z, 0.061, 0.081, 2.378, iron, 'solid', 5)
  const point = (i) => {
    const phase = i / 15
    return [x + twist * Math.sin(phase * Math.PI), 6.068 - phase * (1 - phase) * 3.589, z1 + (z2 - z1) * phase]
  }
  tube(
    k,
    Array.from({ length: 16 }, (_, i) => point(i)),
    0.023,
    iron,
    'solid',
    16,
    4
  )
  for (let i = 1; i < 15; i++) {
    const [u, y, v] = point(i)
    k.cyl(u, y - 0.079, v, 0.044, 0.048, 0.16, iron, 'solid', 5)
    k.cyl(u, y - 0.2, v, 0.081, 0.092, 0.146, bulb, 'light', 6)
    k.plane(u, y - 0.2, v, 1.573, 1.573, 0x8b4c1d, 'glow', P)
    k.plane(u, y - 0.2, v, 1.573, 1.573, 0x825127, 'glow')
  }
}

export function parasol(k, space, street, x, z, colour, angle = 0) {
  space.add(x, z, 3.338, 1.768, 1.036, angle, 'seat')
  space.add(x, z, 0.152, 0.152, 3.344, angle, 'pole', 1.036)
  street.shade(x, z, 2.729, 2.018, 0.672, angle)
  k.local(x, 0, z, angle, () => {
    k.cyl(0, 1.548, 0, 0.037, 0.061, 3.132, iron, 'metal', 6)
    k.cyl(0, 0.362, 0, 0.11, 0.167, 0.674, iron, 'solid', 8)
    k.cyl(0, 0.054, 0, 0.361, 0.416, 0.11, dark, 'solid', 8)
    k.cyl(0, 0.728, 0, 0.837, 0.819, 0.089, timber, 'solid', 12)
    for (const s of sides) {
      const u = s * 1.154
      for (const v of sides) k.box(u, 0.218, v * 0.54, 0.446, 0.427, 0.106, iron)
      k.box(u, 0.472, 0, 0.546, 0.098, 1.562, timber)
      for (let i = 0; i < 2; i++) k.box(u + s * 0.244, 0.717 + i * 0.192, 0, 0.104, 0.163, 1.562, timber)
      k.box(u + s * 0.241, 0.687, -0.547, 0.081, 0.433, 0.068, iron)
      k.box(u + s * 0.241, 0.687, 0.547, 0.081, 0.433, 0.068, iron)
    }
    for (let i = 0; i < 10; i++) {
      const a = (TAU * i) / 10
      k.rod([0, 3.021, 0], [Math.cos(a) * 2.264, 2.423, Math.sin(a) * 2.264], 0.026, pearl, 'solid', 4)
    }
    const canopy = [
      [2.348, 2.315, 2.315],
      [2.471, 2.337, 2.337],
      [3.079, 0.068, 0.068],
    ]
    k.mesh(loft(canopy, 10, 'y', 1, false), 0, 0, 0, colour)
    k.mesh(loft(canopy.slice().reverse(), 10, 'y', 1, false), 0, 0, 0, colour)
    k.mesh(
      loft(
        [
          [2.392, 2.34, 2.34],
          [2.444, 2.35, 2.35],
        ],
        10,
        'y',
        1,
        false
      ),
      0,
      0,
      0,
      pearl
    )
    k.cyl(0, 3.172, 0, 0.073, 0.143, 0.177, iron, 'solid', 8)
    k.cyl(0, 2.359, 0, 0.177, 0.12, 0.187, warm, 'light', 6)
    k.plane(0, 2.268, 0, 1.825, 1.825, 0x98623c, 'glow', 0, -P)
    for (const s of sides) k.cyl(s * 0.38, 0.863, 0.323, 0.071, 0.05, 0.176, warm, 'solid', 7)
  })
}

export function harborMarket(scene, space, street) {
  const k = new Kit(),
    detail = new Kit(),
    rnd = random(8817)
  for (const s of sides) {
    const xs = [-57.54, -49.84, -26.16, -18.46]
    for (const [i, x] of xs.entries())
      stall(k, detail, space, street, i + (s > 0 ? 4 : 0), x, 194 + 9.94 * s, -s, rnd)
    gate(k, space, street, -38 + 25.88 * s)
    for (const d of sides) {
      const x = -38 + s * (d < 0 ? 8.562 : 19.83)
      festoon(k, x, d * 0.57)
    }
    for (const z of [211.754, 218.968]) {
      const x = -38 + s * (z > 216 ? 15.603 : 10.787)
      parasol(k, space, street, x, z, z > 216 ? 0x425764 : 0xa14636, s * 0.319)
    }
  }
  const booths = k.build(scene),
    goods = fineDetails(detail, scene, street, '港湾美食街 • Counter details')
  booths.name = '港湾美食街 • Harbour Market'
  street.localReflection(booths, 121, 52)
  return ({ x, z }) => {
    const dx = x + 38,
      dz = z - 194,
      sq = dx * dx + dz * dz
    booths.visible = sq < 218 * 218
    goods.visible = sq < 63 * 63
  }
}
