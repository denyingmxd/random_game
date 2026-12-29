import { T, P, loft } from './kit.js'
import { C, M, patch, lead, sewn, clasp } from './agent-parts.js'

const sides = [-1, 1]
function section(b, rows, tone, material = M.armor, sides = 22, power = 0.89) {
  b.mesh(loft(rows, sides, 'y', power), 0, 0, 0, tone, material)
}
function utility(b, x, y, z, width, height, depth, rot, fasten = false) {
  b.local(x, y, z, rot, () => {
    b.soft(0, 0, 0, width, height, depth, 0.013, C.vest, M.fabric)
    b.soft(0, height * 0.26, 0.006, width + 0.005, height * 0.45, depth + 0.012, 0.008, C.strap, M.fabric)
    b.box(0, height * 0.085, depth * 0.5 + 0.012, width * 0.87, 0.009, 0.005, C.trim, M.armor)
    b.box(0, 0.001, depth * 0.5 + 0.01, width * 0.28, height * 0.82, 0.008, C.tape, M.fabric)
    if (fasten) clasp(b, 0, -height * 0.16, depth * 0.5 + 0.017, width * 0.46, 0.029)
    else b.cyl(0, height * 0.117, depth * 0.5 + 0.015, width * 0.083, width * 0.083, 0.005, C.steel, M.armor, 8, P)
  })
}
export function hips(b) {
  b.mesh(
    sewn(
      [
        [-0.133, 0.048, 0.056, 0, 0.023],
        [-0.115, 0.129, 0.078, 0, 0.018],
        [-0.067, 0.173, 0.119, 0, 0.015],
        [-0.02, 0.168, 0.13, 0, 0.01],
        [0.035, 0.161, 0.115],
        [0.075, 0.155, 0.112],
        [0.084, 0.122, 0.09],
      ],
      4,
    ),
    0,
    0,
    0,
    0x333e43,
    M.fabric,
  )
  // Double-web belt, fitted buckle, individual keepers, rear utility pockets.
  section(
    b,
    [
      [-0.004, 0.167, 0.127, 0, 0.008],
      [0.002, 0.177, 0.134, 0, 0.008],
      [0.057, 0.174, 0.124],
      [0.063, 0.162, 0.117],
    ],
    C.trim,
    M.rubber,
    28,
    0.76,
  )
  section(
    b,
    [
      [0.013, 0.178, 0.134, 0, 0.008],
      [0.045, 0.177, 0.131, 0, 0.003],
    ],
    C.strap,
    M.fabric,
    28,
    0.77,
  )
  b.soft(0, 0.025, -0.131, 0.084, 0.053, 0.02, 0.008, C.graphite, M.armor)
  b.box(0, 0.026, -0.142, 0.048, 0.027, 0.006, C.rubber, M.armor)
  for (const side of sides) {
    b.box(side * 0.071, 0.024, -0.128, 0.018, 0.061, 0.014, C.vest, M.fabric, 0.14 * -side)
    b.box(side * 0.117, 0.02, 0.118, 0.021, 0.064, 0.012, C.graphite, M.armor, side * 0.3)
    utility(b, side * 0.15, 0.015, 0.065, 0.084, 0.123, 0.064, side * 1.1, true)
  }
  utility(b, -0.032, 0.008, 0.14, 0.175, 0.095, 0.056, -0.04, true)
  // Carabiner and a short coiled safety line.
  b.ring(0.078, 0.003, 0.163, 0.02, 0.0037, C.fastener, M.armor, 0, 0, 14)
  lead(
    b,
    [
      [0.078, -0.01, 0.17],
      [0.119, -0.065, 0.151],
      [0.164, -0.092, 0.131],
      [0.189, -0.055, 0.078],
      [0.183, 0.005, 0.061],
    ],
    0.005,
    0x20282a,
    M.rubber,
  )
  b.box(0.183, -0.022, 0.093, 0.012, 0.028, 0.018, C.fastener, M.armor, 0.6)
}
function backUnit(b) {
  // Slim rainproof field pack. Its panels sit on the spine rather than hanging
  // below the plate carrier. Back of player faces camera in shoulder view.
  b.soft(0, 0.302, 0.155, 0.293, 0.365, 0.094, 0.027, C.trim, M.fabric)
  b.soft(0, 0.3, 0.187, 0.26, 0.335, 0.075, 0.023, 0x465651, M.fabric)
  b.soft(0, 0.333, 0.221, 0.25, 0.242, 0.021, 0.014, C.carbon, M.rubber)
  b.soft(0, 0.338, 0.229, 0.237, 0.213, 0.023, 0.012, C.strap, M.fabric)
  b.soft(0, 0.411, 0.239, 0.226, 0.062, 0.009, 0.003, C.trim, M.armor)
  b.plane(-0.022, 0.412, 0.244, 0.166, 0.049, 0xc2cacc, patch('S Z   /   0 7', '#c9d3d2', '#192327', 420, 110))
  b.box(0.075, 0.412, 0.245, 0.008, 0.034, 0.002, C.amber, M.light, 0, 0, -0.39)
  b.box(0.091, 0.412, 0.245, 0.008, 0.034, 0.002, C.amber, M.light, 0, 0, -0.39)
  // Horizontal wet nylon PALS loops.
  for (let i = 0; i < 3; i++) {
    const y = 0.353 - i * 0.042
    b.box(0, y - 0.004, 0.241, 0.22, 0.027, 0.008, 0x1b2226, M.fabric)
    for (let n = -2; n <= 2; n++) {
      b.soft(n * 0.043, y, 0.245, 0.04, 0.022, 0.01, 0.003, 0x485852, M.fabric)
      b.box(n * 0.043, y + 0.008, 0.2505, 0.037, 0.0015, 0.001, C.tape, M.armor)
    }
  }
  b.soft(0, 0.181, 0.217, 0.243, 0.104, 0.065, 0.014, 0x343e42, M.fabric)
  b.box(0, 0.202, 0.251, 0.218, 0.005, 0.003, C.rubber, M.rubber)
  b.box(0.005, 0.211, 0.249, 0.209, 0.005, 0.004, C.tape, M.fabric)
  for (const s of sides) {
    b.box(0.069 * s, 0.176, 0.249, 0.019, 0.054, 0.009, C.strap, M.fabric)
    b.box(0.069 * s, 0.183, 0.253, 0.023, 0.007, 0.006, C.trim, M.armor)
  }
  b.box(-0.068, 0.194, 0.255, 0.018, 0.011, 0.006, C.steel, M.armor)
  b.box(-0.072, 0.178, 0.257, 0.009, 0.027, 0.005, C.trim, M.fabric, 0, 0, -0.32)
  for (const side of sides) {
    b.box(side * 0.096, 0.179, 0.252, 0.019, 0.089, 0.009, C.trim, M.rubber)
    b.box(side * 0.096, 0.18, 0.258, 0.011, 0.03, 0.003, 0x899596, M.armor)
    // Shoulder straps, edge piping, zip pull and hard stoppers.
    b.local(
      0.147 * side,
      0.32,
      0.172,
      side * 0.09,
      () => {
        b.soft(0, 0, 0, 0.05, 0.367, 0.06, 0.014, C.trim, M.fabric)
        b.box(0, 0.008, 0.034, 0.037, 0.347, 0.014, C.tape, M.fabric)
        b.box(0, 0.004, 0.043, 0.02, 0.324, 0.007, C.strap, M.fabric)
        clasp(b, 0, 0.043, 0.052, 0.049, 0.056)
        b.box(0, -0.045, 0.056, 0.03, 0.112, 0.01, C.trim, M.fabric)
        b.box(0, -0.084, 0.064, 0.034, 0.014, 0.005, C.graphite, M.armor)
        b.box(0, -0.121, 0.057, 0.035, 0.008, 0.008, C.steel, M.armor)
      },
      0,
      -side * 0.074,
    )
    lead(
      b,
      [
        [side * 0.123, 0.147, 0.231],
        [side * 0.127, 0.213, 0.227],
        [side * 0.125, 0.368, 0.221],
        [side * 0.112, 0.472, 0.191],
        [side * 0.075, 0.477, 0.18],
      ],
      0.004,
      C.tape,
      M.fabric,
      12,
    )
  }
  // Grab handle and two-point radio cable.
  lead(
    b,
    [
      [-0.069, 0.456, 0.176],
      [-0.06, 0.518, 0.182],
      [0, 0.524, 0.185],
      [0.06, 0.518, 0.182],
      [0.07, 0.455, 0.176],
    ],
    0.011,
    C.rubber,
    M.rubber,
  )
  b.box(0, 0.523, 0.183, 0.088, 0.025, 0.026, C.graphite, M.armor)
  for (const s of sides) {
    // Separate cinch buckles and webbing at the base of the shoulder yoke.
    b.box(s * 0.099, 0.459, 0.209, 0.022, 0.045, 0.02, C.trim, M.rubber, 0, 0.55, s * -0.31)
    b.box(s * 0.099, 0.459, 0.22, 0.027, 0.015, 0.009, C.steel, M.armor, 0, 0.42, s * -0.31)
    b.box(s * 0.099, 0.458, 0.225, 0.013, 0.008, 0.002, C.leather, M.armor, 0, 0.42, s * -0.31)
    lead(
      b,
      [
        [s * 0.02, 0.515, 0.176],
        [s * 0.035, 0.524, 0.177],
        [s * 0.051, 0.508, 0.182],
        [s * 0.07, 0.481, 0.195],
      ],
      0.003,
      C.tape,
      M.fabric,
      7,
    )
  }
  const x = -0.187
  b.local(x, 0.373, 0.143, -0.31, () => {
    b.soft(0, 0, 0, 0.07, 0.19, 0.063, 0.01, C.rubber, M.armor)
    b.box(0, 0.051, 0.033, 0.054, 0.05, 0.008, C.steel, M.armor)
    b.box(0, 0.059, 0.038, 0.045, 0.022, 0.003, 0x132023, M.armor)
    b.box(0.005, 0.06, 0.04, 0.029, 0.007, 0.001, 0x80d9cc, M.light)
    b.box(-0.021, 0.035, 0.039, 0.006, 0.006, 0.003, C.amber, M.light)
    b.box(0, -0.038, 0.034, 0.078, 0.104, 0.017, C.vest, M.fabric)
    b.box(0, -0.001, 0.044, 0.081, 0.015, 0.008, C.trim, M.rubber)
    for (let i = 0; i < 3; i++) b.box(0, -0.027 - i * 0.017, 0.044, 0.051, 0.005, 0.005, C.strap, M.fabric)
    b.cyl(0.017, 0.103, 0, 0.011, 0.011, 0.024, 0x262c32, M.armor, 9)
    b.cyl(-0.016, 0.118, 0, 0.011, 0.015, 0.056, C.rubber, M.rubber)
    b.rod([-0.016, 0.145, 0], [-0.046, 0.37, 0.014], 0.0035, C.trim, M.armor, 6, 0.0063)
    b.rod([-0.045, 0.364, 0.014], [-0.048, 0.387, 0.015], 0.004, C.strap, M.armor, 6)
  })
  lead(
    b,
    [
      [-0.152, 0.454, 0.139],
      [-0.209, 0.523, 0.083],
      [-0.153, 0.563, 0.002],
      [-0.09, 0.555, -0.033],
    ],
    0.005,
    C.rubber,
    M.rubber,
  )
}
function collar(b) {
  // Folded hood, collar lining and the seam around its upper edge.
  b.mesh(
    sewn(
      [
        [0.424, 0.126, 0.063, 0, 0.102],
        [0.453, 0.167, 0.075, 0, 0.095],
        [0.488, 0.194, 0.065, 0, 0.114],
        [0.511, 0.188, 0.065, 0, 0.124],
        [0.522, 0.184, 0.065, 0, 0.107],
        [0.544, 0.172, 0.059, 0, 0.128],
        [0.552, 0.167, 0.057, 0, 0.103],
        [0.57, 0.141, 0.058, 0, 0.105],
        [0.575, 0.115, 0.03, 0, 0.13],
      ],
      7,
      1.2,
      24,
    ),
    0,
    0,
    0,
    C.fold,
    M.fabric,
  )
  section(
    b,
    [
      [0.498, 0.138, 0.11],
      [0.566, 0.142, 0.121],
      [0.596, 0.13, 0.107],
      [0.598, 0.112, 0.085],
    ],
    C.graphite,
    M.fabric,
  )
  lead(
    b,
    [
      [-0.17, 0.524, 0.114],
      [-0.093, 0.504, 0.179],
      [-0.026, 0.49, 0.192],
      [0.076, 0.495, 0.185],
      [0.17, 0.521, 0.139],
    ],
    0.006,
    C.tape,
    M.fabric,
  )
  lead(
    b,
    [
      [-0.145, 0.553, 0.127],
      [-0.094, 0.55, 0.177],
      [-0.008, 0.54, 0.192],
      [0.09, 0.549, 0.178],
      [0.153, 0.543, 0.142],
    ],
    0.004,
    C.seam,
    M.fabric,
  )
  lead(
    b,
    [
      [-0.116, 0.53, 0.161],
      [-0.066, 0.524, 0.185],
      [0.006, 0.514, 0.189],
      [0.124, 0.529, 0.166],
    ],
    0.004,
    C.shadow,
    M.fabric,
  )
  for (const side of sides) {
    lead(
      b,
      [
        [side * 0.105, 0.593, -0.049],
        [side * 0.12, 0.567, -0.015],
        [side * 0.174, 0.538, 0.086],
        [side * 0.144, 0.478, 0.136],
      ],
      0.009,
      C.shadow,
      M.rubber,
    )
    lead(
      b,
      [
        [side * 0.085, 0.526, -0.099],
        [side * 0.092, 0.566, -0.022],
        [side * 0.112, 0.57, 0.09],
        [side * 0.089, 0.563, 0.136],
      ],
      0.005,
      C.seam,
      M.fabric,
    )
  }
}
export function torso(b) {
  b.mesh(
    sewn(
      [
        [0.026, 0.148, 0.108],
        [0.055, 0.173, 0.115],
        [0.072, 0.169, 0.111],
        [0.09, 0.181, 0.127],
        [0.108, 0.171, 0.115],
        [0.153, 0.169, 0.116],
        [0.231, 0.161, 0.119],
        [0.32, 0.185, 0.126],
        [0.375, 0.196, 0.142],
        [0.45, 0.211, 0.139],
        [0.485, 0.223, 0.125],
        [0.511, 0.229, 0.103],
        [0.535, 0.203, 0.092],
        [0.548, 0.166, 0.084],
        [0.567, 0.104, 0.078],
        [0.587, 0.072, 0.063],
      ],
      35,
      0.94,
      26,
      0.85,
    ),
    0,
    0,
    0,
    C.shell,
    M.fabric,
  )
  b.cyl(0, 0.581, 0, 0.082, 0.092, 0.14, C.trim, M.fabric, 18)
  // Carrier, front rifle pouches and horizontal side straps.
  section(
    b,
    [
      [0.123, 0.168, 0.115],
      [0.142, 0.181, 0.133],
      [0.248, 0.187, 0.134],
      [0.385, 0.201, 0.158],
      [0.46, 0.185, 0.149],
      [0.489, 0.157, 0.132],
      [0.493, 0.141, 0.125],
    ],
    C.vest,
    M.fabric,
    26,
    0.74,
  )
  b.soft(0, 0.341, -0.141, 0.293, 0.239, 0.074, 0.021, C.trim, M.fabric)
  for (let j = 0; j < 4; j++) b.box(0, 0.43 - j * 0.036, -0.18, 0.264, 0.019, 0.009, C.strap, M.fabric)
  for (let i = -1; i <= 1; i++) utility(b, i * 0.085, 0.22, -0.164, 0.079, 0.141, 0.064, Math.PI, true)
  for (const side of sides) {
    for (let i = 0; i < 3; i++) {
      b.box(side * 0.182, 0.318 - i * 0.043, 0, 0.028, 0.032, 0.217, C.trim, M.armor)
      b.box(side * 0.197, 0.321 - i * 0.043, 0.009, 0.006, 0.014, 0.182, C.strap, M.fabric)
    }
    b.box(side * 0.199, 0.278, 0.032, 0.01, 0.111, 0.032, C.trim, M.armor)
    b.box(side * 0.206, 0.278, 0.032, 0.008, 0.038, 0.041, C.steel, M.armor)
    b.box(side * 0.211, 0.277, 0.032, 0.006, 0.023, 0.023, C.leather, M.armor)
    b.local(
      side * 0.141,
      0.486,
      0,
      side * -0.05,
      () => {
        b.soft(0, 0.021, 0, 0.073, 0.074, 0.238, 0.017, C.strap, M.fabric)
        b.box(0, 0.061, 0, 0.035, 0.006, 0.217, C.trim, M.armor)
        b.box(0, 0.01, -0.122, 0.056, 0.131, 0.039, C.strap, M.fabric, 0, -0.35)
        b.box(0, -0.013, -0.149, 0.068, 0.053, 0.026, C.rubber, M.armor, 0, -0.4)
        b.box(0, -0.001, -0.162, 0.038, 0.018, 0.01, 0x6a7573, M.armor, 0, -0.4)
      },
      0,
      -side * 0.156,
    )
  }
  collar(b)
  backUnit(b)
}
const shellProfile = [
  [0.041, 0.136, 0.154, 0, -0.005],
  [0.054, 0.137, 0.154, 0, -0.004],
  [0.08, 0.134, 0.144, 0, 0.003],
  [0.103, 0.128, 0.139, 0, 0.006],
  [0.136, 0.107, 0.12, 0, 0.009],
  [0.152, 0.086, 0.099, 0, 0.007],
  [0.168, 0.057, 0.061],
  [0.175, 0.023, 0.028],
  [0.176, 0.002, 0.002],
]
// Conformal hook-and-loop panels follow the hard shell without being buried
// in it when the helmet is seen from the back or under side lighting.
function shellPanel(b, from, to, angle, halfWidth, color, material = M.fabric, thickness = 0.0018) {
  const points = [],
    uv = [],
    indices = [],
    segments = 8
  for (let i = from; i <= to; i++) {
    const [h, x, z, , dz = 0] = shellProfile[i]
    for (let j = 0; j <= segments; j++) {
      const a = angle + halfWidth * ((2 * j) / segments - 1),
        curve = (v) => Math.sign(v) * Math.abs(v) ** 0.89
      points.push(
        (x + thickness) * curve(Math.cos(a)),
        h + thickness * 0.44,
        dz + (z + thickness) * curve(Math.sin(a)),
      )
      uv.push(j / segments, (i - from) / (to - from))
      if (j && i > from) {
        const n = (i - from) * (segments + 1) + j,
          base = n - segments - 1
        indices.push(base - 1, n - 1, base, base, n - 1, n)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  b.mesh(geo, 0, 0, 0, color, material)
}
// Distinct, slightly asymmetric helmet. Raised crown rails and attached ear
// protection cast readable side silhouettes in the shoulder camera.
export function helmet(b) {
  section(
    b,
    [
      [-0.131, 0.039, 0.052, 0, 0.012],
      [-0.105, 0.066, 0.085, 0, -0.018],
      [-0.056, 0.087, 0.101, 0, -0.013],
      [0.002, 0.091, 0.103],
      [0.064, 0.087, 0.095],
      [0.11, 0.068, 0.083],
      [0.136, 0.006, 0.006],
    ],
    C.shadow,
    M.fabric,
  )
  // Soft face covering, goggle seal and one wraparound dark lens.
  section(
    b,
    [
      [-0.116, 0.027, 0.032, 0, -0.051],
      [-0.1, 0.056, 0.047, 0, -0.072],
      [-0.079, 0.067, 0.048, 0, -0.08],
      [-0.052, 0.074, 0.052, 0, -0.082],
      [-0.025, 0.078, 0.045, 0, -0.086],
      [-0.016, 0.074, 0.042, 0, -0.084],
      [0.003, 0.052, 0.03, 0, -0.088],
    ],
    C.trim,
    M.fabric,
    18,
    0.8,
  )
  for (let i = 0; i < 3; i++)
    b.box(0, -0.051 - i * 0.012, -0.134 + i * 0.002, 0.053 - i * 0.005, 0.004, 0.004, C.graphite, M.armor)
  for (const s of sides)
    lead(
      b,
      [
        [0.068 * s, -0.027, -0.108],
        [0.06 * s, -0.049, -0.121],
        [0.046 * s, -0.083, -0.119],
        [0.024 * s, -0.102, -0.115],
      ],
      0.002,
      C.strap,
      M.fabric,
      7,
    )
  b.soft(0, 0.022, -0.088, 0.191, 0.081, 0.065, 0.022, C.rubber, M.rubber)
  section(
    b,
    [
      [-0.01, 0.057, 0.022, 0, -0.099],
      [-0.006, 0.075, 0.029, 0, -0.101],
      [0.005, 0.085, 0.036, 0, -0.103],
      [0.024, 0.091, 0.037, 0, -0.103],
      [0.047, 0.086, 0.033, 0, -0.104],
      [0.052, 0.072, 0.026, 0, -0.101],
    ],
    0x143246,
    M.lens,
    25,
  )
  lead(
    b,
    [
      [-0.082, 0.035, -0.119],
      [-0.057, 0.041, -0.132],
      [0, 0.042, -0.139],
      [0.058, 0.041, -0.132],
      [0.082, 0.035, -0.119],
    ],
    0.002,
    0x7b9aab,
    M.armor,
    13,
  )
  b.soft(0, -0.012, -0.127, 0.035, 0.025, 0.025, 0.009, black, M.rubber)
  // Elastomer edge and an overhanging shell with a shallower rear bowl.
  section(
    b,
    [
      [0.001, 0.104, 0.135, 0, 0.007],
      [0.019, 0.123, 0.145],
      [0.041, 0.137, 0.157, 0, -0.004],
      [0.049, 0.138, 0.157, 0, -0.005],
      [0.053, 0.131, 0.151],
    ],
    C.rubber,
    M.rubber,
    32,
  )
  section(b, shellProfile, 0x454f52, M.armor, 32)
  shellPanel(b, 1, 3, P, 1.48, 0x282f32, M.fabric)
  shellPanel(b, 3, 5, P, 0.26, C.trim, M.fabric)
  for (const s of sides) {
    shellPanel(b, 3, 6, P + s * 0.87, 0.394, 0x343d40)
    shellPanel(b, 3, 6, P + s * 0.397, 0.068, 0x202528, M.rubber, 0.0031)
    shellPanel(b, 3, 4, P + s * 1.52, 0.28, 0x273130)
    shellPanel(b, 2, 3, P + s * 0.74, 0.1, C.tape, M.armor, 0.004)
    lead(
      b,
      [
        [0.066 * s, 0.046, 0.144],
        [0.084 * s, 0.043, 0.13],
        [0.123 * s, 0.033, 0.088],
        [0.137 * s, 0.033, 0.042],
      ],
      0.0036,
      C.trim,
      M.rubber,
      10,
    )
    // Headset lead and a separate rear strap retainer.
    lead(
      b,
      [
        [0.065 * s, 0.08, 0.146],
        [0.086 * s, 0.066, 0.129],
        [0.104 * s, 0.055, 0.107],
        [0.13 * s, 0.034, 0.074],
      ],
      0.0043,
      C.steel,
      M.armor,
      10,
    )
    b.box(0.09 * s, 0.069, 0.118, 0.023, 0.032, 0.011, C.leather, M.rubber, s * 0.68)
    b.box(0.092 * s, 0.076, 0.122, 0.013, 0.005, 0.008, C.tape, M.armor, s * 0.68)
  }
  // Back shroud, battery box and IR beacon.
  b.soft(0, 0.068, 0.127, 0.145, 0.072, 0.056, 0.01, C.trim, M.armor, 0, 0.205)
  b.soft(0, 0.069, 0.15, 0.111, 0.053, 0.022, 0.007, C.graphite, M.armor, 0, 0.205)
  b.box(0, 0.064, 0.162, 0.079, 0.032, 0.006, C.rubber, M.rubber, 0, 0.205)
  b.box(0, 0.078, 0.17, 0.034, 0.004, 0.002, 0xffb052, M.light, 0, 0.205)
  b.plane(0, 0.06, 0.168, 0.045, 0.014, 0xc9d1d4, patch('B  0 7'), 0, 0.205)
  for (const s of sides) {
    b.box(s * 0.061, 0.069, 0.157, 0.012, 0.058, 0.013, C.strap, M.fabric, 0, 0.205)
    b.cyl(s * 0.061, 0.082, 0.168, 0.004, 0.004, 0.005, C.steel, M.armor, 8, P)
    b.box(s * 0.049, 0.069, 0.165, 0.005, 0.041, 0.003, C.rubber, M.rubber, 0, 0.205)
  }
  b.soft(0, 0.171, 0.006, 0.052, 0.017, 0.091, 0.005, C.rubber, M.armor)
  b.soft(0, 0.182, 0.003, 0.034, 0.007, 0.051, 0.003, 0x626962, M.armor)
  b.box(0, 0.181, 0.044, 0.021, 0.006, 0.003, C.amber, M.light)
  // Brow bracket folded flat at rest.
  b.soft(0, 0.099, -0.132, 0.062, 0.059, 0.026, 0.004, C.rubber, M.armor, 0, -0.38)
  b.box(0, 0.089, -0.151, 0.041, 0.04, 0.012, C.steel, M.armor, 0, -0.38)
  b.box(0, 0.087, -0.16, 0.021, 0.029, 0.007, C.trim, M.armor, 0, -0.38)
  for (const s of sides) {
    lead(
      b,
      [
        [0.039 * s, 0.094, -0.13],
        [0.041 * s, 0.138, -0.093],
        [0.044 * s, 0.168, -0.009],
        [0.044 * s, 0.157, 0.064],
        [0.04 * s, 0.103, 0.134],
      ],
      0.004,
      C.trim,
      M.rubber,
      13,
    )
    b.local(0.12 * s, 0.047, 0.002, s * P, () => {
      b.soft(0, 0.011, 0.01, 0.142, 0.043, 0.02, 0.008, C.leather, M.armor)
      b.box(0.001, 0.01, 0.022, 0.109, 0.011, 0.008, C.strap, M.armor)
      for (let i = -2; i <= 2; i++) b.box(i * 0.019, 0.01, 0.026, 0.008, 0.018, 0.005, C.rubber, M.armor)
      b.soft(0, -0.065, 0.001, 0.089, 0.114, 0.05, 0.02, C.rubber, M.rubber, 0, 0, s * 0.14)
      b.soft(0, -0.061, 0.022, 0.076, 0.093, 0.029, 0.013, C.graphite, M.armor, 0, 0, s * 0.14)
      b.cyl(0, -0.061, 0.04, 0.023, 0.023, 0.007, 0x272f31, M.armor, 12, P)
      b.cyl(0, -0.061, 0.044, 0.014, 0.014, 0.002, 0x475256, M.armor, 12, P)
      b.box(0, -0.061, 0.046, 0.013, 0.004, 0.001, C.amber, M.armor)
      for (const i of sides) b.rod([0.035 * i, 0.008, 0.022], [0.032 * i, -0.065, 0.037], 0.0037, C.tape, M.armor)
    })
    lead(
      b,
      [
        [0.124 * s, 0.035, 0.037],
        [0.116 * s, 0.033, 0.093],
        [0.055 * s, 0.037, 0.134],
      ],
      0.004,
      C.rubber,
      M.armor,
      9,
    )
  }
  lead(
    b,
    [
      [-0.151, -0.042, -0.018],
      [-0.129, -0.059, -0.093],
      [-0.057, -0.064, -0.135],
      [-0.026, -0.065, -0.141],
    ],
    0.004,
    C.trim,
    M.armor,
  )
  b.ell(-0.025, -0.066, -0.142, 0.022, 0.01, 0.009, C.rubber, M.rubber)
}
const black = 0x11171b

// Each bone points down local -Y. Its local +Z faces the player's back
// except during twisting motions, where the bend-plane axis takes over.
export function thigh(b, side) {
  b.mesh(
    sewn(
      [
        [-0.468, 0.045, 0.055],
        [-0.444, 0.069, 0.075],
        [-0.418, 0.075, 0.079],
        [-0.389, 0.075, 0.079],
        [-0.373, 0.08, 0.085],
        [-0.345, 0.078, 0.082],
        [-0.32, 0.085, 0.095],
        [-0.288, 0.079, 0.09],
        [-0.224, 0.086, 0.1],
        [-0.143, 0.091, 0.111],
        [-0.061, 0.091, 0.111],
        [-0.008, 0.089, 0.101],
        [0.033, 0.076, 0.09],
        [0.059, 0.053, 0.063],
      ],
      side * 13,
      1.4,
      17,
    ),
    0,
    0,
    0,
    0x36434a,
    M.fabric,
  )
  // Reinforced side seams, cargo pockets, restrained leg straps and drop pouch.
  lead(
    b,
    [
      [side * 0.076, -0.038, 0.044],
      [side * 0.083, -0.19, 0.038],
      [side * 0.076, -0.31, 0.041],
      [side * 0.067, -0.367, 0.043],
    ],
    0.004,
    C.tape,
    M.fabric,
    10,
  )
  b.local(side * 0.077, -0.221, 0.034, side * 1.3, () => {
    b.soft(0, 0, 0, 0.128, 0.177, 0.054, 0.01, C.fold, M.fabric)
    b.box(0, -0.045, 0.026, 0.111, 0.006, 0.009, C.tape, M.fabric)
    b.soft(0, 0.056, 0.012, 0.129, 0.067, 0.052, 0.008, C.strap, M.fabric, 0, -0.1)
    b.box(0, 0.033, 0.039, 0.096, 0.009, 0.006, C.trim, M.armor)
    b.box(-0.036, 0.039, 0.042, 0.023, 0.035, 0.004, C.trim, M.rubber)
  })
  if (side > 0) {
    for (const h of [-0.135, -0.266]) b.cyl(0, h, 0, 0.114, 0.114, 0.029, C.rubber, M.rubber, 14)
    b.local(side * 0.125, -0.203, -0.01, side * 1.88, () => {
      b.soft(0, 0, 0, 0.094, 0.143, 0.059, 0.013, C.trim, M.armor, 0, 0, 0.11)
      b.box(0, -0.021, 0.035, 0.062, 0.05, 0.019, C.graphite, M.armor)
      b.box(0.012, 0.085, 0, 0.032, 0.07, 0.037, C.graphite, M.armor, 0, 0, -0.23)
      b.box(0, 0.017, 0.033, 0.083, 0.031, 0.009, C.rubber, M.rubber)
    })
  }
}
export function calf(b, side) {
  b.mesh(
    sewn(
      [
        [-0.449, 0.052, 0.054],
        [-0.417, 0.056, 0.067],
        [-0.374, 0.062, 0.064],
        [-0.348, 0.058, 0.066],
        [-0.328, 0.066, 0.076, 0, 0.005],
        [-0.298, 0.064, 0.07, 0, 0.006],
        [-0.28, 0.071, 0.077, 0, 0.011],
        [-0.238, 0.064, 0.068, 0, 0.01],
        [-0.18, 0.072, 0.081, 0, 0.016],
        [-0.094, 0.07, 0.074, 0, 0.005],
        [-0.06, 0.074, 0.076],
        [-0.014, 0.073, 0.075],
        [0.056, 0.061, 0.067],
      ],
      32 + side,
      1.22,
      16,
    ),
    0,
    0,
    0,
    0x344047,
    M.fabric,
  )
  b.ell(0, 0.004, 0, 0.076, 0.08, 0.079, C.fold, M.fabric)
  b.soft(0, -0.012, -0.056, 0.136, 0.146, 0.058, 0.021, C.trim, M.fabric)
  b.soft(0, -0.012, -0.076, 0.114, 0.119, 0.041, 0.016, C.graphite, M.armor)
  for (const i of [-1, 1]) {
    b.box(i * 0.037, -0.01, -0.097, 0.006, 0.055, 0.005, C.rubber, M.armor, 0, 0, -i * 0.2)
    b.box(0, i * 0.036 - 0.012, -0.098, 0.054, 0.007, 0.003, C.trim, M.rubber)
  }
  b.cyl(0, -0.097, 0, 0.08, 0.08, 0.033, C.rubber, M.rubber, 14)
}
export function boot(b, s) {
  const rows = [
    [-0.102, 0.061, 0.144, 0, -0.055],
    [-0.097, 0.068, 0.147, 0, -0.055],
    [-0.075, 0.07, 0.147, 0, -0.055],
    [-0.067, 0.068, 0.141, 0, -0.055],
    [-0.038, 0.066, 0.143, 0, -0.054],
    [-0.02, 0.064, 0.126, 0, -0.037],
    [-0.005, 0.064, 0.093, 0, -0.007],
    [0.022, 0.064, 0.08],
    [0.058, 0.065, 0.076],
    [0.074, 0.067, 0.078],
    [0.1, 0.066, 0.079],
    [0.105, 0.056, 0.068],
    [0.101, 0.034, 0.039],
    [0.093, 0.0001, 0.0001],
  ]
  section(b, rows, C.leather, M.rubber, 18, 0.75)
  b.ell(0, 0.063, 0.006, 0.061, 0.064, 0.073, C.leather, M.rubber)
  section(
    b,
    [
      [0.067, 0.066, 0.078],
      [0.075, 0.07, 0.081],
      [0.089, 0.07, 0.081],
      [0.097, 0.066, 0.079],
    ],
    C.trim,
    M.armor,
    18,
    0.75,
  )
  section(
    b,
    [
      [-0.103, 0.064, 0.144, 0, -0.055],
      [-0.097, 0.072, 0.15, 0, -0.056],
      [-0.078, 0.073, 0.148, 0, -0.056],
      [-0.072, 0.07, 0.146, 0, -0.055],
    ],
    C.trim,
    M.armor,
    18,
    0.73,
  )
  for (let i = 0; i < 8; i++) b.box(0, -0.101, -0.17 + i * 0.033, 0.129, 0.01, 0.02, 0x171b1e, M.rubber)
  b.soft(0, -0.026, 0.08, 0.106, 0.09, 0.032, 0.008, C.shadow, M.armor)
  b.box(0, 0.047, 0.075, 0.019, 0.108, 0.013, C.carbon, M.rubber)
  b.box(0, 0.058, 0.083, 0.014, 0.031, 0.003, C.tape, M.armor)
  for (let j = 0; j < 4; j++) {
    const y = j * 0.022,
      z = -0.1 + j * 0.006
    b.rod([-0.041, y, z], [0.041, y + 0.014, z - 0.003], 0.0037, C.tape, M.fabric, 5)
    b.rod([0.041, y, z], [-0.041, y + 0.014, z - 0.003], 0.0037, C.tape, M.fabric, 5)
  }
}
export function upperArm(b, side) {
  b.mesh(
    sewn(
      [
        [-0.354, 0.036, 0.042],
        [-0.333, 0.055, 0.061],
        [-0.303, 0.062, 0.073],
        [-0.287, 0.063, 0.067],
        [-0.261, 0.07, 0.079],
        [-0.244, 0.064, 0.072],
        [-0.21, 0.07, 0.083],
        [-0.18, 0.069, 0.076],
        [-0.154, 0.073, 0.08],
        [-0.083, 0.076, 0.09],
        [-0.03, 0.081, 0.094],
        [0.004, 0.08, 0.091],
        [0.032, 0.073, 0.083],
        [0.055, 0.056, 0.062],
        [0.071, 0.032, 0.039],
        [0.079, 0.004, 0.004],
      ],
      side * 21,
      1.21,
      18,
    ),
    0,
    0,
    0,
    C.shell,
    M.fabric,
  )
  b.ell(0, -0.024, 0, 0.076, 0.089, 0.092, C.shell, M.fabric)
  lead(
    b,
    [
      [side * 0.062, 0.029, 0.007],
      [side * 0.068, -0.017, 0.04],
      [side * 0.046, -0.133, 0.061],
      [side * 0.04, -0.219, 0.059],
    ],
    0.0036,
    C.seam,
    M.fabric,
  )
  b.local(side * 0.067, -0.125, 0.012, side * 1.21, () => {
    b.soft(0, -0.005, 0.004, 0.121, 0.143, 0.035, 0.011, C.fold, M.fabric)
    b.soft(0, -0.002, 0.013, 0.096, 0.094, 0.028, 0.008, C.trim, M.rubber)
    b.box(0, 0.028, 0.028, 0.082, 0.015, 0.004, C.tape, M.fabric)
    b.box(-0.023, 0.029, 0.032, 0.025, 0.009, 0.002, C.amber, M.light)
    b.plane(0, -0.006, 0.029, 0.075, 0.04, 0xd4d8d7, patch('SZ 07', '#bdc7bf', '#1f282c', 210, 102))
    b.box(0, -0.031, 0.029, 0.063, 0.004, 0.002, C.strap, M.fabric)
    b.box(0.001, 0.061, 0.025, 0.095, 0.008, 0.012, C.vest, M.rubber)
    b.box(0.034, 0.052, 0.033, 0.013, 0.024, 0.008, C.steel, M.armor)
  })
}
export function foreArm(b, side) {
  b.mesh(
    sewn(
      [
        [-0.296, 0.035, 0.033],
        [-0.282, 0.047, 0.049],
        [-0.264, 0.052, 0.054],
        [-0.245, 0.051, 0.056],
        [-0.237, 0.055, 0.06],
        [-0.225, 0.05, 0.054],
        [-0.21, 0.058, 0.065],
        [-0.195, 0.055, 0.057],
        [-0.168, 0.062, 0.069, 0, 0.004],
        [-0.142, 0.059, 0.063],
        [-0.119, 0.066, 0.072],
        [-0.083, 0.068, 0.077],
        [-0.058, 0.066, 0.07],
        [-0.037, 0.067, 0.077],
        [-0.008, 0.064, 0.068],
        [0.024, 0.057, 0.061],
        [0.048, 0.031, 0.041],
        [0.055, 0.006, 0.006],
      ],
      25 + side,
      1.62,
      18,
    ),
    0,
    0,
    0,
    C.shell,
    M.fabric,
  )
  b.soft(0, -0.047, 0.046, 0.102, 0.116, 0.052, 0.018, C.fold, M.fabric)
  lead(
    b,
    [
      [side * 0.034, -0.015, 0.063],
      [side * 0.031, -0.115, 0.068],
      [side * 0.032, -0.165, 0.063],
      [side * 0.021, -0.238, 0.054],
    ],
    0.0024,
    C.seam,
    M.fabric,
  )
  b.cyl(0, -0.246, 0, 0.058, 0.056, 0.032, C.trim, M.rubber, 16)
  b.cyl(0, -0.269, 0, 0.052, 0.05, 0.026, C.graphite, M.armor, 16)
  b.cyl(0, -0.285, 0, 0.047, 0.044, 0.034, C.leather, M.rubber, 16)
  b.ell(0, -0.293, 0, 0.043, 0.052, 0.046, C.glove, M.rubber)
  b.cyl(0, -0.243, 0, 0.059, 0.059, 0.005, C.strap, M.fabric, 16)
  if (side === -1) {
    b.local(
      -0.026,
      -0.247,
      0.044,
      -0.33,
      () => {
        b.soft(0, 0, 0.001, 0.052, 0.057, 0.022, 0.007, C.carbon, M.armor)
        b.soft(0, 0, 0.009, 0.045, 0.051, 0.016, 0.004, C.steel, M.armor)
        b.box(0, 0, 0.019, 0.038, 0.043, 0.003, C.rubber, M.armor)
        b.plane(
          0,
          -0.005,
          0.021,
          0.034,
          0.019,
          0xbfc8c0,
          patch('20:47', '#a8e7df', '#101516', 174, 72),
          0,
          0,
          null,
          Math.PI,
        )
        b.box(-0.002, 0.01, 0.021, 0.023, 0.002, 0.001, C.amber, M.light)
        b.box(0.013, 0.01, 0.021, 0.003, 0.002, 0.001, C.print, M.armor)
        b.box(-0.023, 0, 0.01, 0.005, 0.012, 0.008, C.steel, M.armor)
        for (const s of sides)
          for (const r of sides) {
            b.cyl(s * 0.019, r * 0.022, 0.017, 0.002, 0.002, 0.003, C.fastener, M.armor, 6, P)
          }
      },
      -0.11,
    )
  }
}
