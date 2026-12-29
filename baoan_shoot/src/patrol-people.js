import { P, V, loft } from './kit.js'
import { TAU, clamp } from './space.js'
import { M, C, both, badges, Rig, hinge } from './patrol-rig.js'
import { sparseCloth } from './patrol-detail.js'
import { openBook, shopperBag, seated } from './patrol-seated.js'
import { cable } from './patrol-forms.js'

const milk = 0xefe8d3,
  linen = 0xf1eadd,
  coal = 0x222937,
  jeans = 0x415366
const skin = { gloss: 0.12, signal: 0, slot: 15, plain: true }
const hair = { gloss: 0.22, signal: 0, slot: 15 }

// Ordinary clothes and carried objects identify a neighbourhood without
// borrowing the patrol's checks, beacons, equipment or interaction markers.
export const wardrobes = {
  barista: { job: true, f: 1, shirt: milk, trim: 0x285449, hair: 0x262026, hat: 0x29574b, scale: 1 },
  cook: { job: true, shirt: 0xead6b5, trim: 0x9e4130, hair: 0x261f20, hat: 0x983b2e, scale: 1 },
  visitor: {
    f: 1,
    shirt: 0xdb9347,
    trim: 0x7c4732,
    trouser: jeans,
    shoe: milk,
    hair: 0x372822,
    hat: 0xe9d6aa,
    bag: 0x66554d,
    drink: true,
    scale: 0.96,
  },
  sprinter: {
    run: true,
    shirt: 0x299796,
    trim: 0xc7ef84,
    trouser: 0x283041,
    shoe: 0xe96743,
    hair: 0x211f24,
    scale: 1.025,
  },
  pacer: {
    run: true,
    f: 1,
    shirt: 0xd95448,
    trim: milk,
    trouser: 0x313445,
    shoe: 0xe1e9bb,
    hair: 0x302524,
    visor: true,
    scale: 0.951,
  },
  reader: {
    shirt: 0x833f4b,
    trim: 0xd0af99,
    trouser: 0xb49b76,
    shoe: 0x3e4859,
    hair: 0x24222a,
    glasses: true,
    books: true,
    bag: 0x253849,
    scale: 1.011,
  },
  artist: {
    f: 1,
    shirt: 0x94bcbc,
    trim: 0x40656e,
    trouser: 0x3c5167,
    shoe: linen,
    hair: 0x372928,
    bag: 0xbf7143,
    phone: true,
    scale: 0.947,
  },
  shopper: {
    shirt: 0xb1a184,
    trim: 0x443c31,
    trouser: 0x384957,
    shoe: 0x774f39,
    hair: 0x322620,
    carry: true,
    scale: 1.032,
  },
  break: {
    f: 1,
    shirt: 0xc67850,
    trim: 0x683523,
    trouser: 0x344455,
    shoe: 0xeadbc0,
    hair: 0x2f2525,
    seated: true,
    phone: true,
    scale: 1,
  },
  study: {
    shirt: 0x426a61,
    trim: 0x233e38,
    trouser: 0x485570,
    shoe: 0xb7ada2,
    hair: 0x302119,
    glasses: true,
    seated: true,
    study: true,
    scale: 1,
  },
  shelf: {
    f: 1,
    shirt: 0xded4b9,
    trim: 0x93754a,
    trouser: 0x374867,
    shoe: milk,
    hair: 0x1f1b1c,
    books: true,
    shelf: true,
    scale: 0.979,
  },
}
function form(b, rows, c, m = M.fabric, sides = 12, power = 0.94, spacing = 2) {
  if (rows.length >= 4) {
    const close = (row, delta) => [row[0] + delta, 0.0002, 0.0002, row[3] || 0, row[4] || 0]
    rows = [close(rows[0], -0.0005), ...rows, close(rows[rows.length - 1], 0.0005)]
  }
  const mesh = loft(rows, sides, 'y', power, true)
  if (m === badges.cloth) {
    const p = mesh.attributes.position
    for (let k = 1; k < rows.length - 1; k++)
      for (let i = 0; i < sides; i++) {
        const n = k * sides + i,
          a = (TAU * i) / sides
        const ripple = 0.0019 * Math.sin(p.getY(n) * 66 + 3 * a) + 0.0011 * Math.sin(p.getY(n) * 43 - 5 * a)
        p.setXYZ(
          n,
          p.getX(n) + Math.cos(a) * ripple,
          p.getY(n) + 0.002 * Math.sin(a * 3 + k),
          p.getZ(n) + Math.sin(a) * ripple
        )
      }
    mesh.computeVertexNormals()
  }
  b.mesh(sparseCloth(mesh, sides, spacing), 0, 0, 0, c, m)
}
function face(b, o) {
  const { f } = o
  const rows = [
    [-0.114, 0.021, 0.031, 0, -0.042],
    [-0.108, 0.037, 0.047, 0, -0.031],
    [-0.092, 0.052, 0.061, 0, -0.023],
    [-0.071, 0.063, 0.074, 0, -0.013],
    [-0.056, 0.069, 0.082, 0, -0.006],
    [-0.041, 0.073, 0.087, 0, -0.001],
    [-0.033, 0.075, 0.091],
    [-0.022, 0.078, 0.094],
    [-0.011, 0.081, 0.094],
    [0.002, 0.081, 0.092],
    [0.018, 0.082, 0.095],
    [0.043, 0.083, 0.097, 0, 0.002],
    [0.063, 0.081, 0.094, 0, 0.004],
    [0.084, 0.073, 0.088, 0, 0.007],
    [0.103, 0.056, 0.071, 0, 0.009],
    [0.118, 0.032, 0.047, 0, 0.011],
    [0.126, 0.003, 0.003, 0, 0.011],
  ]
  const geo = loft(rows, 32, 'y', 0.875, true)
  const { position: p, uv } = geo.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    // The nose and lips are part of the continuous facial surface. A single
    // projection keeps the painted eyelids in place as the head turns.
    if (z < -0.044) {
      const bridge = 0.016 * Math.exp(-((x / 0.012) ** 2 + ((y + 0.022) / 0.027) ** 2))
      const tip = 0.009 * Math.exp(-((x / 0.019) ** 2 + ((y + 0.033) / 0.009) ** 2))
      const lip = 0.005 * Math.exp(-((x / 0.026) ** 2 + ((y + 0.064) / 0.012) ** 2))
      p.setZ(i, z - bridge - tip - lip)
    }
    const v = z > 0.014 ? 0.92 : clamp(0.5 + y / 0.24, 0.008, 0.992)
    uv.setXY(i, (0.5 - x / 0.206) * 0.5 + (f ? 0.5 : 0), v)
  }
  geo.computeVertexNormals()
  b.mesh(sparseCloth(geo, 32, 2), 0, 0, 0, o.tint, badges.face)
  for (const s of both) {
    b.ell(0.08 * s, -0.018, 0.006, 0.011, 0.025, 0.014, o.skin, skin)
    b.detail(() => {
      b.ell(0.089 * s, -0.018, 0.004, 0.003, 0.015, 0.007, 0xa9654c, skin)
      if (f && !o.run) b.ell(0.086 * s, -0.038, 0.002, 0.004, 0.004, 0.004, 0xffdf8c, M.metal)
    })
  }
}
function hairstyle(b, o) {
  const { f } = o
  const h = loft(
    [
      [-0.064, 0.088, 0.101, 0, 0.012],
      [0.006, 0.094, 0.106, 0, 0.008],
      [0.058, 0.094, 0.11, 0, 0.003],
      [0.09, 0.083, 0.099, 0, 0.008],
      [0.111, 0.066, 0.075, 0, 0.014],
      [0.131, 0.042, 0.052, 0, 0.018],
      [0.135, 0.001, 0.001, 0, 0.014],
    ],
    24,
    'y',
    0.91
  )
  const p = h.attributes.position
  for (let k = 0; k < 3; k++)
    for (let i = 0; i < 24; i++) {
      const n = 24 * k + i,
        x = p.getX(n),
        z = p.getZ(n)
      const fringe = clamp((0.017 - z) * 14, 0, 1)
      const hairline = (f ? 0.117 : 0.109) + 0.14 * x + Math.sin(x * 62) * 0.006 + Math.sin(x * 211) * 0.004
      p.setY(n, p.getY(n) + (k === 0 ? hairline : k === 1 ? 0.062 : 0.029) * fringe)
      if (k === 0) {
        const nape = p.getY(n) - (f ? 0.038 : 0.018) * (1 - fringe) + Math.sin(i * 7) * 0.004
        p.setXYZ(n, x * (f ? 0.99 : 0.9), nape, z * (f ? 0.91 : 0.73))
      }
    }
  if (o.hat || o.visor) h.scale(0.94, 0.924, 0.92)
  h.computeVertexNormals()
  b.mesh(sparseCloth(h, 24, 2), 0, 0, 0, o.hair, hair)
  if (!o.hat && !o.visor) {
    const part = f ? -1 : 1
    b.ell(0.019 * part, 0.081, -0.061, 0.067, 0.032, 0.043, o.hair, hair, -0.11 * part, 0.39, -0.09 * part)
    b.detail(() => {
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.034 * part
        cable(
          b,
          [
            [x * 0.73 + 0.03 * part, 0.125, -0.036],
            [x * 0.93, 0.093, -0.082 + x * x * 5],
            [x - 0.017 * part, 0.056 + 0.053 * x * part, -0.089 + 4 * (x - 0.017 * part) ** 2],
          ],
          0.009 - i * 0.00065,
          i === 2 ? 0x332727 : o.hair,
          hair,
          5
        )
      }
    })
  }
  if (f) {
    b.ell(0, 0.023, 0.099, 0.043, 0.044, 0.043, o.hair, hair)
    b.cyl(0, 0.032, 0.118, 0.037, 0.035, 0.021, o.trim, M.fabric, 10, -0.45)
    if (!o.job) {
      form(
        b,
        [
          [-0.174, 0.009, 0.014, 0, 0.188],
          [-0.132, 0.023, 0.029, 0, 0.178],
          [-0.04, 0.028, 0.029, 0, 0.147],
          [0.026, 0.032, 0.034, 0, 0.13],
          [0.067, 0.027, 0.025, 0, 0.117],
        ],
        o.hair,
        hair,
        11
      )
    }
  }
  if (o.hat || o.visor) {
    const color = o.hat || o.trim
    form(
      b,
      [
        [0.037, 0.099, 0.114],
        [0.055, 0.103, 0.12],
        [0.089, 0.097, 0.112],
        [0.125, 0.077, 0.094],
        [0.142, 0.036, 0.046],
        [0.147, 0.002, 0.004],
      ],
      color,
      badges.cloth,
      20
    )
    form(
      b,
      [
        [0.037, 0.1, 0.114],
        [0.046, 0.104, 0.118],
        [0.05, 0.103, 0.118],
      ],
      o.visor ? o.shirt : o.trim,
      M.fabric,
      18
    )
    if (o.drink) {
      form(
        b,
        [
          [0.021, 0.137, 0.143],
          [0.026, 0.143, 0.147],
          [0.044, 0.099, 0.113],
        ],
        color,
        M.fabric,
        26
      )
      b.ell(0, 0.024, 0, 0.138, 0.004, 0.14, color, M.fabric)
    } else {
      b.ell(0, 0.037, -0.095, 0.095, 0.009, 0.077, color, M.fabric, 0, -0.102)
      b.box(0, 0.079, -0.109, 0.052, 0.019, 0.006, linen, M.fabric, 0, -0.37)
    }
  }
  if (o.glasses)
    for (const s of both) {
      b.ring(0.034 * s, 0, -0.098, 0.026, 0.0026, 0x342e28, M.armor, 0, -s * 0.26, 13)
      b.rod([0.058 * s, 0.007, -0.091], [0.086 * s, 0.006, 0.005], 0.002, 0x45332a, M.armor, 5)
      if (s > 0) b.rod([-0.009, 0.004, -0.105], [0.009, 0.004, -0.105], 0.0023, 0x352e2b, M.armor, 6)
    }
}
function backpack(b, o) {
  const { bag } = o
  for (const s of both) {
    // A broad strap over the shoulder with buckle and a narrow free end.
    b.local(
      0.126 * s,
      0.49,
      0,
      0.035 * s,
      () => {
        b.soft(0, 0.006, 0, 0.054, 0.034, 0.207, 0.012, bag, M.fabric)
        b.soft(0, -0.104, -0.099, 0.048, 0.236, 0.027, 0.01, bag, M.fabric, 0, -0.127)
        b.box(0, -0.177, -0.127, 0.051, 0.043, 0.011, coal, M.rubber, 0, -0.126)
        b.box(0, -0.178, -0.133, 0.037, 0.009, 0.008, C.steel, M.metal)
        b.box(0, -0.239, -0.121, 0.026, 0.087, 0.012, bag, M.fabric, 0, 0.168)
        cable(
          b,
          [
            [0, -0.292, -0.102],
            [s * 0.049, -0.345, 0],
            [0, -0.344, 0.158],
          ],
          0.011,
          bag,
          M.fabric,
          6
        )
      },
      0,
      s * 0.115
    )
  }
  b.soft(0, 0.289, 0.155, 0.319, 0.407, 0.138, 0.049, bag, M.fabric)
  b.soft(0, 0.281, 0.19, 0.303, 0.403, 0.109, 0.047, bag, badges.cloth)
  b.soft(0, 0.209, 0.245, 0.261, 0.184, 0.067, 0.029, bag, M.fabric)
  b.box(0, 0.272, 0.277, 0.216, 0.009, 0.008, coal, M.rubber)
  b.box(-0.082, 0.257, 0.285, 0.011, 0.032, 0.008, C.steel, M.metal, 0, 0.059, 0.196)
  b.box(0, 0.368, 0.246, 0.081, 0.044, 0.009, o.drink ? linen : o.trim, M.fabric)
  b.box(0, 0.368, 0.252, 0.052, 0.008, 0.004, bag, M.fabric)
  cable(
    b,
    [
      [-0.05, 0.473, 0.177],
      [-0.04, 0.524, 0.177],
      [0.029, 0.524, 0.177],
      [0.051, 0.477, 0.177],
    ],
    0.008,
    bag,
    M.fabric,
    7
  )
  b.cyl(-0.145, 0.295, 0.185, 0.04, 0.039, 0.14, 0x9ac4c2, M.paint, 8)
  b.cyl(-0.145, 0.374, 0.185, 0.024, 0.036, 0.028, 0xe5dbb9, M.fabric, 8)
  b.cyl(-0.145, 0.394, 0.185, 0.024, 0.024, 0.014, coal, M.rubber, 8)
  b.soft(-0.141, 0.211, 0.182, 0.089, 0.148, 0.119, 0.022, bag, M.fabric)
}
function torso(b, o) {
  const { job, shirt, trim, run } = o
  form(
    b,
    [
      [job ? 0.101 : 0.026, 0.176, 0.127],
      [job ? 0.114 : 0.049, 0.18, 0.134],
      [0.139, 0.154, 0.115],
      [0.165, 0.149, 0.116],
      [0.293, 0.176, 0.118],
      [0.352, 0.188, 0.128],
      [0.417, 0.193, 0.127],
      [0.461, 0.205, 0.115],
      [0.497, 0.184, 0.105],
      [0.516, 0.137, 0.089],
      [0.527, 0.063, 0.064],
    ],
    shirt,
    badges.cloth,
    17
  )
  form(
    b,
    [
      [0.51, 0.069, 0.072],
      [0.528, 0.067, 0.069],
      [0.546, 0.065, 0.067],
    ],
    trim,
    M.fabric,
    14
  )
  for (const s of both) b.ell(0.148 * s, 0.444, 0, 0.061, 0.052, 0.068, shirt, badges.cloth)
  form(
    b,
    [
      [0.505, 0.062, 0.065],
      [0.582, 0.053, 0.056],
      [0.638, 0.052, 0.056, 0, 0.004],
    ],
    o.skin,
    skin
  )
  if (job) {
    form(
      b,
      [
        [0.103, 0.169, 0.136],
        [0.275, 0.171, 0.13],
        [0.405, 0.182, 0.132],
      ],
      trim,
      M.fabric,
      14
    )
    b.soft(0, 0.315, -0.128, 0.239, 0.196, 0.023, 0.01, trim, M.fabric)
    for (const s of both)
      b.box(0.089 * s, 0.451, -0.119, 0.023, 0.156, 0.014, trim, M.fabric, 0, -0.34, -s * 0.23)
    b.box(-0.067, 0.367, -0.142, 0.079, 0.034, 0.01, milk, M.fabric)
    b.box(-0.068, 0.367, -0.15, 0.048, 0.007, 0.003, trim, M.fabric)
    b.box(0.046, 0.257, -0.138, 0.119, 0.015, 0.007, 0x885943, M.fabric)
  } else {
    form(
      b,
      [
        [0.014, 0.175, 0.131],
        [0.02, 0.181, 0.135],
        [0.044, 0.181, 0.134],
      ],
      shirt,
      M.fabric,
      14
    )
    if (run) {
      b.box(0, 0.332, -0.133, 0.185, 0.102, 0.008, milk, M.fabric)
      // Race bib. Its digits share the same draw as the garment.
      for (let i = -1; i < 2; i++) {
        const x = -i * 0.055
        const digits = o.f ? [3, 2, 7] : [1, 0, 8]
        const strokes = { 0: 119, 1: 36, 2: 93, 3: 109, 7: 37, 8: 127 }
        for (let j = 0; j < 7; j++) {
          if (!(strokes[digits[i + 1]] & (1 << j))) continue
          const [u, v, h] = [
            [0, 1, 0],
            [-1, 0.5, 1],
            [1, 0.5, 1],
            [0, 0, 0],
            [-1, -0.5, 1],
            [1, -0.5, 1],
            [0, -1, 0],
          ][j]
          b.box(
            x - u * 0.017,
            0.332 + v * 0.03,
            -0.14,
            h ? 0.008 : 0.035,
            h ? 0.032 : 0.008,
            0.004,
            coal,
            M.fabric
          )
        }
      }
      for (const s of both)
        b.box(s * 0.083, 0.417, 0.11, 0.021, 0.17, 0.012, trim, M.fabric, 0, -0.24, s * 0.39)
    } else {
      b.box(0, 0.268, -0.13, 0.009, 0.476, 0.009, trim, M.fabric)
      b.box(0.063, 0.402, -0.129, 0.053, 0.018, 0.009, milk, M.fabric)
      form(
        b,
        [
          [0.477, 0.109, 0.098, 0, 0.018],
          [0.501, 0.134, 0.136, 0, 0.034],
          [0.531, 0.127, 0.123, 0, 0.035],
          [0.568, 0.101, 0.106, 0, 0.027],
          [0.574, 0.078, 0.083, 0, 0.025],
        ],
        shirt,
        M.fabric,
        15
      )
      for (const s of both)
        cable(
          b,
          [
            [s * 0.049, 0.517, -0.087],
            [s * 0.039, 0.474, -0.127],
            [s * 0.047, 0.389, -0.137],
          ],
          0.0045,
          linen,
          M.fabric,
          6
        )
      if (o.bag) backpack(b, o)
    }
  }
}
function pelvis(b, o) {
  form(
    b,
    [
      [-0.113, 0.057, 0.067, 0, 0.011],
      [-0.093, 0.127, 0.097, 0, 0.01],
      [-0.049, 0.163, 0.116],
      [0.015, 0.163, 0.115],
      [0.069, 0.148, 0.103],
    ],
    o.trouser,
    badges.cloth,
    15
  )
}
function sleeve(b, o) {
  const short = o.job || o.run
  if (short)
    form(
      b,
      [
        [-0.306, 0.045, 0.046],
        [-0.255, 0.052, 0.052],
        [-0.202, 0.052, 0.06],
        [-0.128, 0.058, 0.063],
        [-0.056, 0.064, 0.071],
        [0.018, 0.057, 0.057],
        [0.043, 0.031, 0.036],
      ],
      short ? o.skin : o.shirt,
      short ? skin : badges.cloth,
      11
    )
  if (short) {
    form(
      b,
      [
        [-0.202, 0.076, 0.078],
        [-0.18, 0.073, 0.075],
        [-0.087, 0.075, 0.079],
        [-0.021, 0.078, 0.083],
        [0.035, 0.069, 0.076],
        [0.063, 0.046, 0.057],
        [0.071, 0.017, 0.023],
      ],
      o.shirt,
      badges.cloth,
      12
    )
    form(
      b,
      [
        [-0.205, 0.077, 0.079],
        [-0.184, 0.075, 0.077],
      ],
      o.trim,
      M.fabric,
      12,
      1,
      1
    )
  } else {
    form(
      b,
      [
        [-0.305, 0.066, 0.069],
        [-0.25, 0.071, 0.076],
        [-0.201, 0.067, 0.073],
        [-0.139, 0.073, 0.074],
        [-0.077, 0.075, 0.081],
        [0, 0.082, 0.083],
        [0.042, 0.063, 0.061],
        [0.066, 0.029, 0.027],
      ],
      o.shirt,
      badges.cloth,
      13
    )
  }
}
function lowerArm(b, s, o) {
  const short = o.job || o.run
  b.ell(
    0,
    0,
    0,
    short ? 0.047 : 0.064,
    short ? 0.048 : 0.068,
    short ? 0.048 : 0.069,
    short ? o.skin : o.shirt,
    short ? skin : badges.cloth
  )
  if (short) {
    form(
      b,
      [
        [-0.272, 0.031, 0.03],
        [-0.23, 0.03, 0.031],
        [-0.141, 0.04, 0.042],
        [-0.093, 0.047, 0.049],
        [-0.049, 0.049, 0.051],
        [0.003, 0.043, 0.046],
        [0.028, 0.032, 0.035],
      ],
      o.skin,
      skin,
      11
    )
  } else {
    form(
      b,
      [
        [-0.246, 0.045, 0.047],
        [-0.217, 0.053, 0.055],
        [-0.185, 0.051, 0.055],
        [-0.13, 0.061, 0.06],
        [-0.075, 0.058, 0.063],
        [-0.023, 0.066, 0.069],
        [0.018, 0.067, 0.066],
        [0.041, 0.043, 0.048],
      ],
      o.shirt,
      badges.cloth,
      12
    )
    form(
      b,
      [
        [-0.264, 0.034, 0.036],
        [-0.251, 0.045, 0.047],
        [-0.222, 0.046, 0.046],
      ],
      o.trim,
      M.fabric,
      11
    )
  }
  if (o.run && s < 0) {
    b.cyl(0, -0.23, 0, 0.034, 0.034, 0.032, coal, M.rubber, 10)
    b.box(-0.034, -0.23, 0, 0.014, 0.046, 0.041, coal, M.rubber)
    b.box(-0.042, -0.23, 0, 0.004, 0.033, 0.031, 0x9acccd, M.glass)
  }
}

function hand(b, s, o) {
  const c = o.skin
  if (s > 0 && (o.drink || o.job)) {
    b.ell(0.004, -0.044, -0.009, 0.021, 0.056, 0.041, c, skin)
    b.rod([-0.002, -0.013, 0.014], [-0.05, -0.021, 0.027], 0.012, c, skin, 7, 0.017)
    for (let i = 0; i < 4; i++) {
      const h = -0.027 - i * 0.018
      b.rod([0.009, h, -0.025], [-0.023, h, -0.056], 0.01, c, skin, 7, 0.011)
      b.rod([-0.018, h, -0.053], [-0.061 + i * 0.005, h + 0.004, -0.053], 0.009, c, skin, 7, 0.01)
    }
  } else {
    form(
      b,
      [
        [-0.124, 0.013, 0.021, 0, 0.004],
        [-0.107, 0.019, 0.034],
        [-0.074, 0.024, 0.039],
        [-0.03, 0.025, 0.043],
        [0.008, 0.028, 0.032],
        [0.018, 0.026, 0.026],
      ],
      c,
      skin,
      10
    )
    b.ell(-s * 0.014, -0.055, -0.037, 0.015, 0.04, 0.016, c, skin, 0, 0.19, -s * 0.28)
    b.detail(() => {
      for (let i = 0; i < 3; i++)
        b.box(0, -0.098, -0.017 + i * 0.017, 0.041, 0.034, 0.0008, 0xc48a6e, skin, 0, 0, -s * 0.073)
    })
  }
  if (s > 0 && (o.drink || o.job)) {
    const x = -0.042
    b.cyl(x, -0.06, -0.014, 0.044, 0.032, 0.139, o.job ? milk : 0xd8b37d, M.fabric, 12)
    b.cyl(x, -0.048, -0.014, 0.043, 0.039, 0.057, o.job ? o.trim : 0x775641, M.fabric, 12)
    b.cyl(x, 0.013, -0.014, 0.046, 0.047, 0.013, milk, M.armor, 12)
    b.cyl(x, 0.025, -0.014, 0.04, 0.044, 0.013, milk, M.armor, 12)
  }
  if (s < 0 && o.carry) shopperBag(b, 0.002, -0.351, 0, 0xefd9ad)
  if (s < 0 && o.books) {
    for (let i = 0; i < 2; i++) {
      const x = 0.021 + 0.029 * i,
        c = i ? 0x447983 : 0xbd8552
      b.box(x, 0.051, -0.041, 0.026, 0.258, 0.194, c, M.fabric, 0, -0.145)
      b.box(x, 0.047, -0.043, 0.021, 0.247, 0.195, linen, M.fabric, 0, -0.145)
      b.box(x, 0.066, 0.054, 0.024, 0.245, 0.01, c, M.fabric, 0, -0.145)
    }
  }
  if (s > 0 && o.phone) {
    b.local(
      -0.041,
      -0.006,
      -0.026,
      -0.21,
      () => {
        b.soft(0, 0, 0, 0.074, 0.145, 0.012, 0.005, 0x22272e, M.metal)
        b.box(0, 0, 0.007, 0.065, 0.134, 0.004, 0x87c5ce, M.glass)
        b.box(0, 0.014, 0.01, 0.058, 0.052, 0.003, 0x28628a, M.rubber)
        for (let j = 0; j < 2; j++)
          b.cyl(0.021, 0.054 - 0.018 * j, -0.008, 0.007, 0.007, 0.005, C.grey, M.glass, 7, P)
      },
      -0.68
    )
  }
}
function thigh(b, s, o) {
  if (o.run) {
    form(
      b,
      [
        [-0.445, 0.049, 0.053],
        [-0.393, 0.055, 0.059],
        [-0.314, 0.058, 0.066],
        [-0.175, 0.074, 0.076],
        [-0.046, 0.081, 0.084],
        [0.029, 0.059, 0.067],
      ],
      o.trouser,
      M.fabric,
      11
    )
    form(
      b,
      [
        [-0.259, 0.092, 0.092],
        [-0.248, 0.091, 0.094],
        [-0.141, 0.087, 0.103],
        [-0.049, 0.091, 0.115],
        [0.011, 0.079, 0.086],
      ],
      o.trouser,
      badges.cloth,
      12
    )
    form(
      b,
      [
        [-0.26, 0.093, 0.095],
        [-0.245, 0.093, 0.098],
      ],
      o.trim,
      M.fabric,
      12,
      1,
      1
    )
    b.box(s * 0.09, -0.147, 0, 0.009, 0.18, 0.033, o.trim, M.fabric)
  } else {
    form(
      b,
      [
        [-0.451, 0.061, 0.064],
        [-0.427, 0.073, 0.076],
        [-0.389, 0.069, 0.073],
        [-0.355, 0.073, 0.081],
        [-0.316, 0.074, 0.084],
        [-0.188, 0.087, 0.094],
        [-0.117, 0.086, 0.096],
        [-0.064, 0.087, 0.094],
        [0.004, 0.075, 0.079],
        [0.027, 0.055, 0.065],
      ],
      o.trouser,
      badges.cloth,
      12
    )
    b.box(s * 0.086, -0.082, 0.002, 0.008, 0.119, 0.109, o.trouser, M.fabric)
    b.box(s * 0.091, -0.048, 0.006, 0.007, 0.008, 0.092, coal, M.fabric, 0, -0.29)
  }
}
function calf(b, o) {
  const r = o.run
  const w = r ? 0.038 : 0.056
  b.ell(0, 0, 0, r ? 0.052 : 0.069, r ? 0.053 : 0.074, r ? 0.055 : 0.073, o.trouser, badges.cloth)
  form(
    b,
    [
      [-0.417, w, 0.048],
      [-0.371, w + 0.003, 0.054],
      [-0.322, w, 0.051],
      [-0.281, w + 0.005, 0.05],
      [-0.187, r ? 0.049 : 0.062, 0.061, 0, 0.01],
      [-0.12, r ? 0.055 : 0.066, 0.068, 0, 0.01],
      [-0.071, r ? 0.052 : 0.067, 0.064],
      [-0.036, r ? 0.048 : 0.063, r ? 0.056 : 0.074],
      [0.007, r ? 0.051 : 0.068, r ? 0.054 : 0.074],
      [0.047, r ? 0.037 : 0.051, r ? 0.041 : 0.059],
    ],
    o.trouser,
    badges.cloth,
    12
  )
  if (r) {
    form(
      b,
      [
        [-0.434, 0.041, 0.046],
        [-0.366, 0.042, 0.051],
        [-0.309, 0.043, 0.052],
      ],
      milk,
      M.fabric,
      12
    )
    form(
      b,
      [
        [-0.345, 0.044, 0.053],
        [-0.331, 0.044, 0.053],
      ],
      o.shirt,
      M.fabric,
      12,
      1,
      1
    )
  } else {
    form(
      b,
      [
        [-0.415, 0.059, 0.06],
        [-0.402, 0.059, 0.061],
        [-0.383, 0.061, 0.064],
      ],
      o.trouser,
      M.fabric,
      12
    )
  }
}
function shoe(b, s, o) {
  form(
    b,
    [
      [-0.088, 0.047, 0.117, 0, -0.057],
      [-0.079, 0.057, 0.132, 0, -0.059],
      [-0.059, 0.058, 0.134, 0, -0.059],
      [-0.055, 0.052, 0.13, 0, -0.056],
    ],
    o.run ? milk : 0xd1c4ad,
    M.rubber,
    13,
    0.74
  )
  form(
    b,
    [
      [-0.063, 0.057, 0.131, 0, -0.057],
      [-0.043, 0.056, 0.13, 0, -0.055],
      [-0.03, 0.054, 0.124, 0, -0.05],
      [-0.012, 0.052, 0.084, 0, -0.019],
      [0.021, 0.05, 0.066],
      [0.032, 0.047, 0.059],
    ],
    o.shoe,
    M.fabric,
    13,
    0.79
  )
  for (let i = 0; i < 4; i++)
    b.box(0, -0.017 + i * 0.008, -0.117 + i * 0.014, 0.082, 0.006, 0.006, linen, M.fabric, 0, -0.41)
  b.box(0.053 * s, -0.031, -0.058, 0.008, 0.016, 0.075, o.trim, M.fabric, 0, -0.34)
  b.box(0, -0.007, 0.065, 0.023, 0.055, 0.008, o.trim, M.fabric)
}
export function makePerson(outfit) {
  const o = { ...outfit, skin: outfit.f ? 0xefba94 : 0xd39a73, tint: outfit.f ? 0xffe8d3 : 0xebc5a4 }
  const r = new Rig(7, 0.0098, 1.39, 0.9)
  r.part('trunk', null, 0, 0.92, 0, (b) => torso(b, o))
  r.part('head', 'trunk', 0, 0.677, -0.029, (b) => {
    face(b, o)
    hairstyle(b, o)
  })
  if (!o.job) r.part('base', null, 0, 0.92, 0, (b) => pelvis(b, o))
  if (o.study) r.part('book', null, -0.108, 0.92, -0.439, openBook)
  if (o.seated && !o.study) r.part('tote', null, -0.51, 0.657, 0.11, (b) => shopperBag(b, 0, 0, 0, 0xdbc298))
  for (const s of both) {
    r.part('sleeve' + s, null, 0, 0, 0, (b) => sleeve(b, o))
    r.part('arm' + s, null, 0, 0, 0, (b) => lowerArm(b, s, o))
    r.part('hand' + s, null, 0, 0, 0, (b) => hand(b, s, o))
    if (o.job) continue
    r.part('thigh' + s, null, 0, 0, 0, (b) => thigh(b, s, o))
    r.part('shin' + s, null, 0, 0, 0, (b) => calf(b, o))
    r.part('foot' + s, null, 0, 0, 0, (b) => shoe(b, s, o))
  }
  return r.build([1.08, 1.13], 24)
}
const from = V(),
  to = V(),
  pole = V()
export function animatePerson(actor, t) {
  const { beat, gait: k, outfit: o, u } = actor
  if (o.seated) {
    seated(actor, t)
    return
  }
  const j = u.j,
    run = o.run ? 1 : 0
  const swing = Math.cos(beat * TAU) * k
  const shift = Math.sin(beat * TAU) * k
  const idle = Math.sin(t * 2.15 + u.seed)
  const look = Math.sin(t * 1.22 + u.seed)
  let h = o.job
    ? 0.944
    : 0.936 - 0.019 * k - 0.026 * run * k - (0.023 + 0.013 * run) * Math.cos(beat * TAU * 2 - 1.12 * run) * k
  if (!o.job) {
    const nominal = h
    for (const s of both) {
      const ankle = j['foot' + s].position
      const horizontal = (ankle.x - 0.085 * s) ** 2 + ankle.z ** 2
      h = Math.min(h, ankle.y + Math.sqrt(Math.max(0, 0.88 ** 2 - horizontal)))
    }
    h = Math.max(nominal - 0.065, h)
    j.base.position.set(-0.017 * shift, h, 0)
    j.base.rotation.set(0, -0.089 * swing, 0.025 * shift)
    j.base.updateMatrix()
    for (const s of both) {
      from.set(0.085 * s, 0, 0).applyMatrix4(j.base.matrix)
      pole.set(s * 0.137, 0, -1)
      hinge(j['thigh' + s], j['shin' + s], from, j['foot' + s].position, pole, 0.441, 0.436)
    }
  }
  const working = o.job ? 0.098 * look : 0
  const turning = 0.16 * swing + 0.045 * idle + working
  const lookDown = o.job ? 0.11 : o.shelf ? -0.12 - 0.14 * idle : o.phone ? 0.16 + 0.145 * Math.sin(t * 1.4) : 0
  const glance = o.job
    ? 0.27 * look
    : o.shelf
      ? -0.135 + 0.207 * look
      : o.books
        ? -0.24 - 0.241 * look
        : o.phone
          ? 0.21 + 0.2 * look
          : o.drink
            ? 0.41 * look
            : 0.091 * look
  j.trunk.position.set(-0.017 * shift + working * 0.31, h + idle * 0.004, 0)
  j.trunk.rotation.set(-0.032 - 0.109 * run * k + 0.015 * idle, turning, 0.024 * shift + actor.bank, 'YXZ')
  j.trunk.updateMatrix()
  j.head.rotation.set(
    0.06 * run * k - 0.025 - 0.034 * idle - lookDown,
    -0.57 * turning + glance,
    -0.028 * shift - 0.018 * look,
    'YXZ'
  )
  for (const s of both) {
    from.set(s * 0.174, 0.441, 0.002).applyMatrix4(j.trunk.matrix)
    const rocking = -s * swing
    let pitch = 0.08 * rocking
    if (o.job) {
      const serve = 0.5 + 0.5 * Math.sin(t * 1.48 + u.seed)
      if (s > 0) to.set(0.147 + 0.044 * look, 1.254 + 0.132 * serve, -0.325 - 0.144 * serve)
      else to.set(-0.158 + 0.062 * idle, 1.24 + 0.015 * idle, -0.354 + 0.044 * look)
      pitch = s > 0 ? 0 : -0.38
    } else if (s > 0 && o.shelf) {
      to.set(0.169 + 0.047 * idle, 1.477 + 0.083 * look, -0.417 - 0.024 * idle)
      pitch = 1.47
    } else if (s < 0 && o.carry) {
      to.set(-0.304, h - 0.039, -0.018 + 0.072 * rocking)
      pitch = 0.102 * rocking
    } else if (s > 0 && (o.drink || o.phone)) {
      to.set(o.drink ? 0.208 : 0.14, 1.215 + 0.032 * shift, -0.436 + 0.026 * look)
      pitch = 0.01 * shift
    } else if (s < 0 && o.books) {
      to.set(-0.276, 1.016 + 0.012 * shift, -0.21 + 0.035 * rocking)
    } else if (o.run) {
      to.set(s * (0.218 + 0.044 * rocking), h + 0.248 - 0.135 * rocking, -0.205 + 0.205 * rocking)
      pitch = 1.48 - 0.51 * rocking
    } else {
      to.set(s * (0.229 + 0.011 * look), h - 0.075 + 0.052 * rocking * rocking, -0.063 + 0.198 * rocking)
      pitch = -0.21 * rocking
    }
    pole.set(s * 0.165, -0.711, 0.93)
    hinge(j['sleeve' + s], j['arm' + s], from, to, pole, 0.302, 0.263)
    const hand = j['hand' + s]
    hand.position.copy(to)
    hand.rotation.set(pitch, -s * 0.083, s * 0.11)
  }
}
