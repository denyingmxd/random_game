import { T, P, group, build, loft } from './kit.js'
import { C, M, patch, lead } from './agent-parts.js'
import { fitGlass } from './agent-optic.js'

export const weapons = [
  {
    name: 'AR  /  07',
    reach: 0.634,
    handle: 0.305,
    guard: 0.442,
    grip: 0.248,
    scope: 0.096,
    color: 0x645d50,
    accent: 0xf8ad55,
  },
  {
    name: 'PD  /  11',
    reach: 0.432,
    handle: 0.226,
    guard: 0.307,
    grip: 0.192,
    scope: 0.088,
    color: 0x465058,
    accent: 0x89d1d0,
  },
  {
    name: 'DM  /  40',
    reach: 0.838,
    handle: 0.338,
    guard: 0.558,
    grip: 0.294,
    scope: 0.105,
    color: 0x6f7459,
    accent: 0xc5d585,
  },
]
const black = 0x151b20,
  rail = 0x31383d,
  flat = 0x444a4f,
  dark = 0x24282c
// Extrude an edge-softened side profile. Coordinates are forward and up.
function part(b, coords, width, c, m = M.gun, bevel = 0.0018, offset = 0) {
  const path = new T.Shape(coords.map(([s, y]) => new T.Vector2(s, y)))
  const g = new T.ExtrudeGeometry(path, {
    depth: width,
    steps: 1,
    bevelEnabled: bevel > 0,
    bevelSegments: 1,
    bevelSize: bevel,
    bevelThickness: bevel,
  })
  g.translate(0, 0, -width * 0.5).rotateY(P)
  b.mesh(g, offset, 0, 0, c, m)
}
function barrel(b, z0, z1, r, c, m = M.gun, sides = 14, r0 = r) {
  b.cyl(0, 0, -(z1 + z0) / 2, r, r0, z1 - z0, c, m, sides, -P)
}
function pin(b, x, y, z, r, c = C.steel, side = 1) {
  b.cyl(side * x, y, z, r, r, 0.005, c, M.gun, 8, 0, -P)
  b.cyl(side * (x + 0.0025), y, z, r * 0.42, r * 0.42, 0.002, black, M.armor, 6, 0, -P)
}
function railSet(b, z0, z1, w, y) {
  b.box(0, y, -(z0 + z1) / 2, w * 0.76, 0.009, z1 - z0, black, M.armor)
  const len = z1 - z0,
    n = Math.max(2, Math.floor(len / 0.013))
  for (let i = 0; i < n; i++) b.box(0, y + 0.005, -z0 - ((i + 0.5) * len) / n, w, 0.006, 0.0075, flat, M.gun)
}
function stock(b, w, id) {
  const end = w.handle
  b.ring(0.027, -0.017, 0.177, 0.009, 0.0025, C.steel, M.armor, 0, P, 12)
  b.box(0.024, -0.009, 0.177, 0.01, 0.011, 0.02, C.rubber, M.armor)
  if (id === 1) {
    for (const side of [-1, 1]) {
      b.box(side * 0.019, -0.007, 0.149, 0.009, 0.016, 0.163, flat, M.gun)
      b.box(side * 0.019, -0.009, 0.089, 0.017, 0.023, 0.039, dark, M.gun)
    }
    part(
      b,
      [
        [-end, -0.095],
        [-end, 0.024],
        [-end + 0.012, 0.023],
        [-end + 0.034, 0.009],
        [-end + 0.027, -0.02],
        [-end + 0.012, -0.04],
        [-end + 0.017, -0.078],
      ],
      0.042,
      black,
      M.armor,
    )
    return
  }
  barrel(b, -end + 0.02, -0.041, 0.018, rail)
  for (const z of [0.062, 0.074, 0.134]) barrel(b, -z - 0.004, -z + 0.004, 0.021, black)
  part(
    b,
    [
      [-end + 0.018, 0.02],
      [-0.157, 0.021],
      [-0.124, 0.002],
      [-0.125, -0.021],
      [-0.168, -0.021],
      [-0.189, -0.035],
      [-0.237, -0.036],
      [-end + 0.018, -0.099],
    ],
    0.046,
    rail,
    M.armor,
  )
  part(
    b,
    [
      [-end, -0.11],
      [-end, 0.016],
      [-end + 0.011, 0.024],
      [-end + 0.025, 0.016],
      [-end + 0.02, -0.026],
      [-end + 0.026, -0.099],
    ],
    0.053,
    black,
    M.rubber,
    0.004,
  )
  b.soft(0, 0.012, (end + 0.139) * 0.5, 0.052, 0.026, end - 0.169, 0.007, dark, M.rubber)
  for (const side of [-1, 1]) {
    b.box(side * 0.024, -0.013, 0.221, 0.006, 0.015, 0.073, black, M.armor)
    pin(b, 0.027, -0.01, 0.191, 0.005, flat, side)
    pin(b, 0.027, -0.01, 0.24, 0.004, flat, side)
  }
}
// Carved silhouettes and separate receiver, lower polymer grip, safety and bolts.
function receiver(b, w, id) {
  const col = w.color
  part(
    b,
    [
      [-0.058, -0.016],
      [-0.058, 0.018],
      [-0.045, 0.032],
      [0.137, 0.032],
      [0.161, 0.02],
      [0.163, -0.026],
      [0.016, -0.032],
      [0.008, -0.022],
    ],
    0.054,
    col,
  )
  part(
    b,
    [
      [-0.052, -0.015],
      [-0.034, -0.047],
      [0.047, -0.038],
      [0.076, -0.062],
      [0.139, -0.062],
      [0.15, -0.044],
      [0.148, -0.017],
    ],
    0.048,
    rail,
    M.armor,
  )
  part(
    b,
    [
      [-0.016, -0.024],
      [0.02, -0.026],
      [0.024, -0.044],
      [-0.003, -0.131],
      [-0.037, -0.124],
      [-0.046, -0.113],
      [-0.027, -0.047],
    ],
    0.038,
    dark,
    M.rubber,
    0.004,
  )
  b.box(0, -0.125, 0.02, 0.044, 0.01, 0.045, black, M.armor, 0, 0.18)
  b.box(0, -0.064, -0.042, 0.012, 0.005, 0.058, rail, M.armor)
  b.box(0, -0.05, -0.066, 0.012, 0.029, 0.006, rail, M.armor)
  lead(
    b,
    [
      [0, -0.033, -0.036],
      [0, -0.046, -0.032],
      [0, -0.056, -0.041],
    ],
    0.0033,
    black,
    M.gun,
    6,
  )
  for (const s of [-1, 1]) {
    // Receiver lugs, stamped channels and fire selector.
    b.box(0.028 * s, 0.012, -0.047, 0.003, 0.018, 0.123, dark, M.armor)
    b.box(0.03 * s, 0.012, -0.048, 0.002, 0.011, 0.116, black, M.armor)
    b.box(0.031 * s, 0.012, -0.024, 0.002, 0.01, 0.061, flat, M.gun)
    b.box(0.029 * s, 0.027, -0.057, 0.006, 0.006, 0.134, C.steel, M.gun)
    b.box(0.029 * s, -0.009, -0.098, 0.005, 0.01, 0.053, flat, M.gun)
    for (const [y, z] of [
      [-0.008, 0.022],
      [-0.007, -0.032],
      [-0.009, -0.143],
      [0.008, 0.038],
    ])
      pin(b, 0.03, y, z, 0.0042, C.steel, s)
    b.cyl(s * 0.031, -0.026, -0.007, 0.009, 0.009, 0.007, flat, M.gun, 14, 0, P)
    b.box(s * 0.037, -0.024, 0.003, 0.009, 0.008, 0.026, black, M.armor, 0, 0.3)
    b.box(s * 0.042, -0.021, 0.008, 0.001, 0.002, 0.008, w.accent, M.light, 0, 0.3)
    b.box(s * 0.026, -0.045, -0.103, 0.004, 0.019, 0.046, col, M.armor)
    b.plane(s * 0.0285, -0.045, -0.103, 0.035, 0.011, 0xbfc6c7, patch(w.name), s * P)
  }
  b.box(0, 0.026, 0.053, 0.077, 0.012, 0.025, dark, M.gun)
  b.box(0, 0.016, 0.059, 0.066, 0.016, 0.013, rail, M.gun)
  b.box(0, 0.027, 0.063, 0.043, 0.008, 0.007, flat, M.gun)
  b.box(0, 0.027, 0.067, 0.027, 0.005, 0.002, black, M.armor)
  for (const x of [-0.008, 0, 0.008]) b.box(x, 0.027, 0.068, 0.004, 0.0014, 0.001, C.steel, M.gun)
  for (const s of [-1, 1]) {
    b.box(s * 0.024, 0.013, 0.067, 0.01, 0.014, 0.009, black, M.armor)
    b.box(s * 0.024, 0.018, 0.072, 0.006, 0.0025, 0.0018, C.steel, M.gun)
    for (const y of [0.025, 0.028, 0.031]) b.box(s * 0.032, y, 0.066, 0.012, 0.001, 0.003, C.steel, M.gun)
  }
  railSet(b, -0.045, 0.166, 0.032, 0.036)
  // A short rear iron sight folded behind the optic.
  b.box(0, 0.046, 0.034, 0.043, 0.011, 0.02, black, M.armor)
  for (const s of [-1, 1]) {
    b.box(0.016 * s, 0.053, 0.034, 0.011, 0.013, 0.015, rail, M.gun)
    b.box(0.016 * s, 0.053, 0.042, 0.004, 0.004, 0.001, C.print, M.light)
  }
}
function furniture(b, w, id) {
  const end = w.guard,
    col = w.color
  barrel(b, 0.13, w.reach - 0.05, 0.012, rail)
  const riser = id === 1 ? 0.151 : 0.158
  // Faceted octagonal forward shroud; long series of real recessed vent lips.
  const sleeve = loft(
    [
      [-end, 0.03, 0.035],
      [-end + 0.006, 0.033, 0.037],
      [-riser - 0.002, 0.033, 0.037],
      [-riser, 0.029, 0.034],
    ],
    12,
    'z',
    0.79,
    false,
  )
  b.mesh(sleeve, 0, 0, 0, id === 1 ? dark : col, M.gun)
  railSet(b, riser, end - 0.004, 0.03, 0.036)
  barrel(b, end - 0.002, end + 0.013, 0.025, black)
  barrel(b, end + 0.017, end + 0.023, 0.018, C.steel)
  for (let s of [-1, 1]) {
    for (const y of [-0.015, 0.012]) {
      for (let z = 0.187; z < end - 0.012; z += 0.037) {
        b.box(0.0318 * s, y, -z, 0.002, 0.01, 0.026, black, M.armor)
        b.box(0.033 * s, y - 0.004, -z, 0.001, 0.001, 0.019, C.steel, M.gun)
      }
    }
    b.box(0.034 * s, 0.0, -(end + riser) / 2, 0.004, 0.004, end - riser, rail, M.armor)
    for (const z of [riser + 0.012, end - 0.01]) pin(b, 0.035, 0.001, -z, 0.0042, C.steel, s)
  }
  if (id === 1)
    part(
      b,
      [
        [0.246, -0.031],
        [0.27, -0.04],
        [0.26, -0.1],
        [0.238, -0.094],
      ],
      0.028,
      black,
      M.rubber,
    )
  if (id === 0) {
    // Compact illuminator mounted left.
    b.box(-0.042, -0.009, -0.378, 0.018, 0.025, 0.067, black, M.armor)
    b.cyl(-0.057, -0.008, -0.375, 0.014, 0.014, 0.098, rail, M.gun, 10, P)
    b.cyl(-0.057, -0.008, -0.411, 0.02, 0.019, 0.037, dark, M.armor, 12, P)
    for (const z of [0.411, 0.419, 0.428]) b.cyl(-0.057, -0.008, -z, 0.02, 0.02, 0.004, flat, M.gun, 12, P)
  }
  const a = w.reach
  const tight = id === 2
  const tip = tight ? 0.13 : id === 1 ? 0.074 : 0.064
  barrel(b, a - tip - 0.018, a - tip, 0.022, black)
  barrel(b, a - tip, a, tight ? 0.026 : 0.018, rail, M.gun, 16)
  for (let i = 0; i < 3; i++)
    barrel(b, a - tip + 0.003 + i * 0.007, a - tip + 0.007 + i * 0.007, tight ? 0.027 : 0.02, dark)
  if (!tight)
    for (const side of [-1, 1])
      for (let z = a - 0.032; z < a - 0.006; z += 0.011)
        b.box(side * 0.017, 0, -z, 0.003, 0.018, 0.005, black, M.armor)
  b.cyl(0, 0, -a - 0.0005, 0.01, 0.01, 0.002, 0x050609, M.armor, 12, -P)
  if (id === 0) {
    b.box(0, 0.049, -end + 0.032, 0.028, 0.014, 0.051, black, M.armor)
    for (const s of [-1, 1]) b.box(s * 0.011, 0.06, -end + 0.022, 0.005, 0.018, 0.01, flat, M.gun)
  }
}
// Rounded-rectangle optic with an open sight line. No opaque lens across the reticle.
function optic(b, w, id) {
  const z = id === 1 ? -0.067 : id === 2 ? -0.09 : -0.082
  const eye = w.scope
  b.soft(0, 0.054, z, 0.06, 0.019, id === 2 ? 0.13 : 0.078, 0.003, dark, M.armor)
  for (const s of [-1, 1]) {
    b.box(s * 0.027, 0.051, z, 0.018, 0.018, 0.062, flat, M.gun)
    for (const i of [-1, 1]) pin(b, 0.036, 0.051, z + 0.019 * i, 0.006, black, s)
  }
  if (id === 2) {
    // Raised rear eyecup, ocular relief, narrow locking rings and zoom scale.
    for (const a of [-0.165, -0.044]) {
      b.box(0, 0.058, a, 0.052, 0.015, 0.025, dark, M.armor)
      b.ring(0, eye, a, 0.041, 0.0045, black, M.armor, 0, 0, 32)
    }
    const section = [
      [-0.29, 0.047],
      [-0.267, 0.047],
      [-0.216, 0.042],
      [-0.063, 0.042],
      [-0.047, 0.045],
      [0.021, 0.045],
      [0.031, 0.048],
      [0.041, 0.048],
      [0.045, 0.046],
      [0.045, 0.038],
      [0.038, 0.0375],
      [0.024, 0.0385],
      [-0.211, 0.038],
      [-0.29, 0.042],
      [-0.29, 0.047],
    ]
    b.mesh(
      loft(
        section.map(([a, r]) => [a, r, r]),
        52,
        'z',
        1,
      ),
      0,
      eye,
      0,
      0x1f272e,
      M.gun,
    )
    for (const q of [0.043, 0.028, 0.008, -0.018, -0.046, -0.213, -0.258, -0.279])
      b.ring(0, eye, q, q > -0.213 ? 0.045 : 0.046, 0.0018, q === -0.018 ? w.accent : flat, M.gun, 0, 0, 40)
    for (const q of [0.045, 0.043, 0.036])
      b.ring(0, eye, q, q > 0.044 ? 0.045 : 0.038, 0.0009, q === 0.045 ? C.steel : black, M.armor, 0, 0, 52)
    for (let s = 0; s < 48; s++) {
      const phi = (s * Math.PI) / 24,
        x = Math.cos(phi),
        y = Math.sin(phi)
      b.box(0.046 * x, eye + 0.046 * y, -0.005, 0.003, 0.003, 0.027, dark, M.armor, 0, 0, phi)
      if (s % 12 < 3 || s % 12 > 9) {
        const major = s % 12 === 0
        b.box(
          0.0418 * x,
          eye + 0.0418 * y,
          0.0453,
          major ? 0.004 : 0.0019,
          0.0008,
          0.0009,
          major ? w.accent : C.steel,
          major ? M.light : M.gun,
          0,
          0,
          phi,
        )
      }
    }
    b.cyl(0, eye + 0.049, -0.108, 0.02, 0.02, 0.019, dark, M.armor, 20)
    b.cyl(0, eye + 0.061, -0.108, 0.022, 0.022, 0.009, flat, M.gun, 20)
    b.box(0, eye + 0.061, -0.085, 0.003, 0.008, 0.002, w.accent, M.light)
    b.cyl(-0.052, eye, -0.108, 0.017, 0.016, 0.024, dark, M.armor, 20, 0, P)
    b.cyl(-0.061, eye, -0.108, 0.019, 0.019, 0.007, flat, M.gun, 20, 0, P)
    for (let k = -3; k <= 3; k++) {
      const phi = k * 0.31
      b.box(
        0.022 * Math.sin(phi),
        eye + 0.061,
        -0.108 + 0.022 * Math.cos(phi),
        0.0025,
        0.008,
        0.0015,
        rail,
        M.gun,
        phi,
      )
      b.box(
        -0.061,
        eye + 0.019 * Math.sin(phi),
        -0.108 + 0.019 * Math.cos(phi),
        0.007,
        0.0015,
        0.0015,
        rail,
        M.gun,
        0,
        -phi,
      )
    }
    return
  }
  const w0 = id === 1 ? 0.023 : 0.029,
    h = id === 1 ? 0.019 : 0.025
  const outline = new T.Shape()
  function arch(path, r, q, edge) {
    const t = edge
    path.moveTo(-r, -q)
    path.lineTo(r, -q)
    path.lineTo(r, q - t)
    path.quadraticCurveTo(r, q, r - t, q)
    path.lineTo(-r + t, q)
    path.quadraticCurveTo(-r, q, -r, q - t)
    path.lineTo(-r, -q)
  }
  arch(outline, w0 + 0.007, h + 0.007, 0.014)
  const hole = new T.Path()
  arch(hole, w0, h, 0.009)
  outline.holes.push(hole)
  const g = new T.ExtrudeGeometry(outline, {
    curveSegments: 5,
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.0014,
    bevelSize: 0.001,
    bevelSegments: 1,
  })
  b.mesh(g, 0, eye, z - 0.011, rail, M.gun)
  const inner = new T.ExtrudeGeometry(outline, { curveSegments: 4, depth: 0.003, bevelEnabled: false })
  b.mesh(inner, 0, eye, z + 0.015, 0x171d22, M.armor)
  b.soft(0, eye - h - 0.009, z, 0.059, 0.016, 0.059, 0.004, dark, M.armor)
  b.soft(0, eye - h - 0.014, z + 0.042, 0.06, 0.017, 0.011, 0.0024, rail, M.gun)
  b.box(0, eye - h - 0.014, z + 0.048, 0.052, 0.011, 0.002, C.rubber, M.rubber)
  for (const s of [-1, 1]) {
    b.box(0.031 * s, eye - h - 0.006, z, 0.008, 0.013, 0.033, rail, M.gun)
    b.box(0.016 * s, eye - h - 0.014, z + 0.05, 0.012, 0.009, 0.003, flat, M.armor)
    b.box(0.016 * s, eye - h - 0.014, z + 0.052, 0.006, 0.0012, 0.001, C.print, M.light)
    if (s === 1) b.box(0.016 * s, eye - h - 0.014, z + 0.052, 0.0012, 0.0058, 0.001, C.print, M.light)
    b.cyl((w0 + 0.009) * s, eye - 0.006, z, 0.009, 0.009, 0.01, black, M.armor, 12, 0, P)
    b.cyl((w0 + 0.014) * s, eye - 0.006, z, 0.007, 0.007, 0.004, flat, M.gun, 12, 0, P)
    for (let i = -1; i <= 1; i++)
      b.box(0.027 * s, eye - h - 0.014 + 0.004 * i, z + 0.048, 0.004, 0.0015, 0.001, flat, M.gun)
  }
  b.box(0, eye - h - 0.014, z + 0.05, 0.006, 0.002, 0.002, w.accent, M.light)
}
function magazine(b, w, id) {
  const width = id === 1 ? 0.028 : 0.037
  const front = id === 1 ? 0.117 : id === 2 ? 0.151 : 0.136
  const h = id === 1 ? 0.195 : id === 2 ? 0.146 : 0.185
  const x = front - 0.052
  const c = id === 2 ? w.color : dark
  const shape = [
    [x, -0.039],
    [front, -0.039],
    [front, -0.098],
    [front + 0.022, -h + 0.016],
    [x + 0.016, -h],
    [x - 0.003, -0.106],
  ]
  part(b, shape, width, c, M.armor, 0.0025)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      b.box(
        (width * 0.5 + 0.003) * s,
        -0.098 - 0.002 * (2 - i),
        -(x + 0.012 + i * 0.015),
        0.003,
        0.062,
        0.006,
        rail,
        M.gun,
        0,
        0.076,
      )
      b.box((width * 0.5 + 0.003) * s, -0.14, -(x + 0.021 + i * 0.015), 0.003, 0.029, 0.006, flat, M.gun, 0, 0.25)
    }
  }
  b.box(0, -0.04, -(x + 0.026), width - 0.007, 0.007, 0.047, black, M.armor)
  b.cyl(-0.005, -0.038, -(x + 0.023), 0.0045, 0.0045, 0.04, 0xa77b42, M.gun, 8, P)
  b.box(0, -h + 0.006, -(x + 0.044), width + 0.012, 0.015, 0.068, black, M.rubber, 0, 0.22)
  b.box(0, -h + 0.017, -(x + 0.043), width + 0.011, 0.004, 0.065, w.accent, M.armor, 0, 0.22)
}
// Gloved fingers wrap the grip or clamp the handguard. The shooting hand and
// support hand have separate parent spaces for the magazine change animation.
export function rightHand(b) {
  const dark = M.rubber,
    hard = M.armor
  b.ell(0.018, -0.083, 0.037, 0.037, 0.05, 0.049, C.glove, dark, -0.14, 0.14)
  b.ell(0.037, -0.081, 0.038, 0.023, 0.039, 0.043, C.leather, dark, 0, 0.24)
  for (let i = 0; i < 3; i++) {
    const y = -0.076 - i * 0.017,
      z = 0.027 - i * 0.006
    b.rod([0.038, y, z], [0.033, y, -0.005], 0.0092, C.glove, dark, 8, 0.0105)
    b.ell(0.034, y, -0.001, 0.011, 0.011, 0.013, C.graphite, hard)
    b.rod([0.032, y, -0.005], [-0.017, y - 0.001, -0.012 + i * 0.004], 0.0095, C.glove, dark, 8, 0.01)
    b.ell(-0.018, y, -0.008 + i * 0.004, 0.011, 0.009, 0.012, C.glove, dark)
  }
  lead(
    b,
    [
      [0.034, -0.064, 0.032],
      [0.03, -0.052, -0.022],
      [0.015, -0.046, -0.041],
      [0, -0.047, -0.036],
    ],
    0.009,
    C.glove,
    dark,
    10,
    7,
  )
  lead(
    b,
    [
      [-0.006, -0.087, 0.061],
      [-0.03, -0.064, 0.031],
      [-0.035, -0.042, -0.013],
    ],
    0.012,
    C.glove,
    dark,
    9,
    8,
  )
  b.soft(0.032, -0.112, 0.035, 0.039, 0.025, 0.044, 0.008, C.graphite, hard)
}
export function supportHand(b) {
  b.ell(-0.039, -0.042, 0.019, 0.03, 0.037, 0.058, C.glove, M.rubber, -0.19, 0.37)
  b.soft(-0.057, -0.031, 0.016, 0.02, 0.045, 0.066, 0.008, C.carbon, M.armor, -0.12, 0.37, -0.17)
  for (let i = 0; i < 4; i++) {
    const z = -0.03 + i * 0.019
    const h = -0.03 - 0.003 * i
    const finger = [
      [-0.046, h, z],
      [-0.024, h - 0.02, z],
      [0.014, h - 0.022, z],
      [0.038, h - 0.014, z],
      [0.043, h + 0.009, z],
    ]
    lead(b, finger, 0.0095, C.glove, M.rubber, 9, 7)
    b.ell(-0.047, h, z, 0.011, 0.013, 0.01, C.graphite, M.armor)
    b.ell(0.043, h + 0.009, z, 0.0096, 0.012, 0.01, C.glove, M.rubber)
    b.box(-0.06, h + 0.003, z, 0.005, 0.014, 0.009, C.tape, M.armor)
  }
  lead(
    b,
    [
      [-0.039, -0.048, 0.052],
      [-0.054, -0.004, 0.027],
      [-0.044, 0.023, 0.013],
      [-0.027, 0.031, -0.015],
    ],
    0.0118,
    C.glove,
    M.rubber,
    11,
    8,
  )
  b.ell(-0.025, 0.028, -0.016, 0.015, 0.011, 0.015, C.leather, M.rubber)
  b.ell(-0.053, 0.009, 0.021, 0.01, 0.016, 0.012, C.graphite, M.armor, 0, -0.39)
  lead(
    b,
    [
      [-0.059, -0.027, 0.043],
      [-0.063, -0.001, 0.026],
      [-0.052, 0.022, 0.004],
      [-0.04, 0.029, -0.005],
    ],
    0.0013,
    C.tape,
    M.armor,
    8,
  )
  b.box(-0.064, -0.015, 0.043, 0.007, 0.008, 0.028, C.graphite, M.armor, -0.15, -0.2)
  b.cyl(-0.056, -0.037, 0.062, 0.037, 0.04, 0.032, C.leather, M.rubber, 12, 1.02)
}
export function makeGun(id) {
  const w = weapons[id]
  const root = group(null)
  build(root, (b) => {
    receiver(b, w, id)
    stock(b, w, id)
    rightHand(b)
    if (id !== 2) {
      furniture(b, w, id)
      optic(b, w, id)
    }
  })
  const scope = id === 2 ? build(root, (b) => optic(b, w, id)) : null
  const guard = id === 2 ? build(root, (b) => furniture(b, w, id)) : null
  const lens = fitGlass(scope || root, id, w.scope)
  const mag = build(root, (b) => magazine(b, w, id))
  const muzzle = group(root, 0, 0, -w.reach)
  const support = build(root, supportHand, 0, 0, -w.grip)
  return { root, mag, muzzle, support, lens, scope, guard }
}
