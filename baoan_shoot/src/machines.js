// Local geometry for the night patrol's cars and unmanned vehicles.
// All units are metres. A vehicle faces -Z and rests on y=0.
import { T, Kit, V, P, group, glow, mat, tex, loft, mtext, canvas, canvasTexture, makeMaterial } from './kit.js'
import { TAU, clamp, smooth, mix, delta, random } from './space.js'

const BLACK = 0x10141b,
  RUBBER = 0x13171b,
  GUN = 0x323a43,
  SILVER = 0xacb8c1
const GLASS = 0x07121e,
  ORANGE = 0xff661f,
  RED = 0xff2315
const sides = [-1, 1],
  axles = [-1.395, 1.357]
const coldLED = new T.Color(1.48, 1.93, 2.55)
const tailLED = new T.Color(1.6, 0.013, 0.005)
const brakeLED = new T.Color(3.71, 0.049, 0.008)

// A section consists of ordered points on a cross contour. Connecting
// consecutive sections lets panels flare around the wheels or wrap a lens.
function sheet(k, rows, col, m, flip = false, faceted = false) {
  const coords = [],
    ix = [],
    count = rows[0].length
  for (let i = 0; i < rows.length; i++)
    for (let j = 0; j < count; j++) {
      coords.push(...rows[i][j])
      if (!i || !j) continue
      const d = i * count + j,
        c = d - 1,
        b = d - count,
        a = b - 1
      if (flip) ix.push(a, c, b, b, c, d)
      else ix.push(a, b, c, b, d, c)
    }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setIndex(ix)
  if (faceted) g = g.toNonIndexed()
  g.computeVertexNormals()
  k.mesh(g, 0, 0, 0, col, m)
}

// Sweep a thin section along the trim rather than drawing screen-space lines.
function piping(k, points, r, col, m = 'solid', seg = 5) {
  const p = points.map((v) => V(...v)),
    u = V(),
    v = V(),
    f = V()
  const rows = p.map((o, i) => {
    f.subVectors(p[Math.min(p.length - 1, i + 1)], p[Math.max(0, i - 1)]).normalize()
    if (i === 0) u.set(Math.abs(f.x) < 0.8 ? 1 : 0, Math.abs(f.x) < 0.8 ? 0 : 1, 0)
    v.crossVectors(f, u).normalize()
    u.crossVectors(v, f).normalize()
    const row = []
    for (let j = 0; j <= seg; j++) {
      const a = (j * TAU) / seg
      row.push(
        o
          .clone()
          .addScaledVector(u, r * Math.cos(a))
          .addScaledVector(v, r * Math.sin(a))
          .toArray()
      )
    }
    return row
  })
  sheet(k, rows, col, m)
}

// Longitudinal stations of the lower bodyshell. Width, shoulder, centreline
// heights are independently interpolated. Narrow endpoints round the bumpers.
const stations = [
  [-2.318, 0.448, 0.564, 0.586],
  [-2.288, 0.616, 0.59, 0.604],
  [-2.203, 0.79, 0.638, 0.63],
  [-2.07, 0.893, 0.683, 0.668],
  [-1.87, 0.941, 0.742, 0.7],
  [-1.64, 0.968, 0.797, 0.724],
  [-1.4, 0.975, 0.817, 0.753],
  [-1.22, 0.963, 0.82, 0.773],
  [-1.03, 0.95, 0.81, 0.791],
  [-0.867, 0.936, 0.8, 0.806],
  [-0.54, 0.921, 0.791, 0.815],
  [-0.12, 0.918, 0.793, 0.827],
  [0.48, 0.923, 0.823, 0.849],
  [0.91, 0.951, 0.876, 0.865],
  [1.24, 0.979, 0.917, 0.874],
  [1.5, 0.98, 0.935, 0.886],
  [1.8, 0.965, 0.927, 0.907],
  [2.026, 0.948, 0.912, 0.929],
  [2.16, 0.91, 0.889, 0.925],
  [2.248, 0.846, 0.863, 0.912],
  [2.299, 0.738, 0.849, 0.893],
  [2.319, 0.63, 0.842, 0.872],
]
function section(z) {
  let i = 1
  while (i < stations.length - 1 && z > stations[i][0]) i++
  const a = stations[i - 1],
    b = stations[i],
    t = clamp((z - a[0]) / (b[0] - a[0]), 0, 1)
  return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)]
}

// A fan follows the actual perimeter of each end. A rectangular cap leaves
// gaps between the fascia and the shoulder crease when seen through a mirror.
function sealBody(k, row, col, front) {
  const contour = row.concat(
    row
      .slice(0, -1)
      .reverse()
      .map(([x, y, z]) => [-x, y, z])
  )
  const coords = [0, 0.414, row[0][2], ...contour.flat()],
    ix = []
  for (let i = 0; i < contour.length; i++) {
    const a = i + 1,
      b = ((i + 1) % contour.length) + 1
    if (front) ix.push(0, b, a)
    else ix.push(0, a, b)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  k.mesh(geo, 0, 0, 0, col, 'paint')
}

function lower(k, color, hero, utility) {
  const detail = hero ? 16 : 8
  const cuts = stations.map((t) => t[0]).filter((z) => hero || axles.every((v) => Math.abs(z - v) > 0.395))
  for (const z of axles) {
    cuts.push(z - 0.414, z + 0.414)
    for (let i = 0; i <= detail; i++) cuts.push(z - 0.395 * Math.cos((Math.PI * i) / detail))
  }
  cuts.sort((a, b) => a - b)
  const rows = cuts.map((z) => {
    const [w, h, c] = section(z),
      dist = Math.min(...axles.map((v) => Math.abs(z - v)))
    const arch = dist <= 0.396
    const b = arch ? 0.351 + Math.sqrt(Math.max(0, 0.395 ** 2 - dist ** 2)) : 0.165
    const edge = arch ? w + 0.003 : w - 0.04
    const top = utility ? h + 0.042 : h
    const crease = (1 - Math.min(dist / 0.88, 1)) * 0.021
    const contour = [
      [edge, b, z],
      [w - (arch ? 0 : 0.031), mix(b, top, 0.132), z],
      [w - (arch ? 0.004 : 0.019), mix(b, top, 0.27), z],
      [w - 0.012 + crease * 0.4, mix(b, top, 0.54), z],
      [w, mix(b, top, 0.735), z],
      [w - 0.006, mix(b, top, 0.776), z],
      [w - 0.009, mix(b, top, 0.897), z],
      [w - 0.037, top - 0.006, z],
      [w - 0.097, top + 0.006, z],
      [w * 0.707, mix(c, top, 0.57), z],
      [w * 0.49, mix(c, top, 0.159) + 0.014, z],
      [0, c, z],
    ]
    return hero ? contour : [0, 2, 4, 6, 7, 9, 11].map((i) => contour[i])
  })
  for (const s of sides) {
    const half = rows.map((row) => row.map(([x, y, z]) => [x * s, y, z]))
    sheet(k, half, color, 'paint', s < 0)
    // A return lip and wheel well keep the fenders solid in a low camera view.
    const lip = half.map((row) => {
      const [x, y, z] = row[0]
      return [[s * Math.min(Math.abs(x) * 0.9, 0.665), y - 0.035, z], row[0]]
    })
    sheet(k, lip, BLACK, 'solid', s < 0)
    for (const z of axles) {
      const arc = []
      for (let j = 0; j <= detail; j++) {
        const t = (j * Math.PI) / detail,
          v = z - 0.396 * Math.cos(t)
        arc.push([(section(v)[0] + 0.005) * s, 0.348 + 0.396 * Math.sin(t), v])
      }
      piping(k, arc, hero ? 0.012 : 0.016, utility ? RUBBER : 0x1d222a, 'solid', hero ? 4 : 3)
      k.cyl(s * 0.755, 0.35, z, 0.343, 0.343, 0.123, BLACK, 'solid', detail, 0, P)
    }
    // Rocker and side shut lines.
    const sill = [
      [-1.003, 0.891],
      [-0.78, 0.926],
      [0.45, 0.919],
      [0.88, 0.942],
      [0.958, 0.928],
    ]
    sheet(
      k,
      sill.map(([z, x]) => [
        [s * (x - 0.025), 0.114, z],
        [s * (x + 0.004), 0.153, z],
        [s * x, 0.207, z],
      ]),
      GUN,
      'metal',
      s < 0
    )
    if (hero) {
      const shut = half
        .filter((row) => row[0][2] >= -2.203 && row[0][2] <= -1.02)
        .map((row) => [row.at(-2)[0], row.at(-2)[1] + 0.001, row.at(-2)[2]])
      piping(k, shut, 0.0038, 0x22303b, 'solid', 4)
      piping(
        k,
        sill.map(([z, x]) => [s * (x + 0.006), 0.165, z]),
        0.008,
        SILVER,
        'metal',
        4
      )
      // Trace the actual stamped door section. A straight line would dive in
      // and out of the side panel where the crease changes direction.
      const doorPoint = (z, j) => {
        const i = cuts.findIndex((c) => c >= z)
        const t = (z - cuts[i - 1]) / (cuts[i] - cuts[i - 1])
        const [x, y] = half[i - 1][j].map((v, n) => mix(v, half[i][j][n], t))
        return [x + 0.001 * s, y, z]
      }
      const seam = [-0.849, -0.856, -0.857, -0.859, -0.846, -0.823, -0.774].map((z, n) => doorPoint(z, 7 - n))
      for (const z of cuts) if (z > -0.774 && z < 0.687) seam.push(doorPoint(z, 1))
      seam.push(...[0.687, 0.751, 0.795, 0.827, 0.831, 0.846, 0.852].map((z, n) => doorPoint(z, 1 + n)))
      piping(k, seam, 0.0047, new T.Color(color).multiplyScalar(0.16), 'solid', 4)
      const vent = [
        [0.734, 0.286, 0.908],
        [0.906, 0.301, 0.939],
        [0.951, 0.463, 0.95],
        [0.882, 0.418, 0.948],
      ]
      sheet(
        k,
        [vent.slice(0, 2), vent.slice(2).reverse()].map((row) => row.map(([z, y, x]) => [s * x, y, z])),
        BLACK,
        'solid',
        s > 0
      )
      piping(
        k,
        [
          [s * 0.914, 0.286, 0.735],
          [s * 0.946, 0.308, 0.91],
          [s * 0.955, 0.462, 0.952],
        ],
        0.012,
        GUN,
        'metal',
        4
      )
    }
    const z = hero ? 0.585 : 0.077
    k.box(s * 0.934, 0.729, z, 0.021, 0.037, 0.221, BLACK, 'solid', s * 0.08)
    k.box(s * 0.946, 0.736, z - 0.005, 0.009, 0.014, 0.174, SILVER, 'metal', s * 0.08)
    if (!hero) {
      k.box(s * 0.956, 0.777, 0.956, 0.02, 0.032, 0.182, BLACK, 'solid', s * 0.09)
      k.box(s * 0.967, 0.783, 0.952, 0.014, 0.015, 0.143, SILVER, 'metal', s * 0.09)
      piping(
        k,
        [
          [s * 0.921, utility ? 0.834 : 0.79, 0.319],
          [s * 0.926, 0.642, 0.298],
          [s * 0.91, 0.458, 0.245],
          [s * 0.899, 0.218, 0.218],
        ],
        0.005,
        new T.Color(color).multiplyScalar(0.24),
        'solid',
        3
      )
    }
  }
  k.box(0, 0.173, 0, 1.447, 0.098, 4.27, RUBBER)
  sealBody(k, rows[0], color, true)
  sealBody(k, rows.at(-1), color, false)
}

// Each glasshouse station: z, half width at belt, belt y, half width at
// cant rail, cant y, crown y, longitudinal curvature across the windshield.
const coupe = [
  [-1.014, 0.725, 0.775, 0.68, 0.784, 0.799, -0.065],
  [-0.932, 0.8, 0.79, 0.744, 0.825, 0.848, -0.083],
  [-0.756, 0.823, 0.801, 0.756, 0.914, 0.96, -0.104],
  [-0.425, 0.836, 0.823, 0.709, 1.102, 1.169, -0.116],
  [-0.113, 0.848, 0.834, 0.665, 1.272, 1.337, -0.082],
  [0.064, 0.853, 0.845, 0.655, 1.324, 1.393, -0.04],
  [0.319, 0.862, 0.856, 0.661, 1.348, 1.418, 0],
  [0.706, 0.872, 0.879, 0.653, 1.32, 1.401, 0.053],
  [0.945, 0.868, 0.893, 0.663, 1.278, 1.362, 0.068],
  [1.25, 0.837, 0.909, 0.66, 1.188, 1.262, 0.089],
  [1.55, 0.803, 0.914, 0.657, 1.069, 1.128, 0.096],
  [1.836, 0.755, 0.916, 0.672, 0.972, 1.001, 0.067],
  [1.996, 0.661, 0.916, 0.587, 0.921, 0.927, 0.018],
]
function cabin(k, color, hero, style) {
  const utility = style === 1,
    taxi = style === 2,
    boxy = utility || taxi
  const rows = coupe.map(([z, w, b, r, h, c, sag], i) => {
    if (utility) {
      z += i > 6 ? Math.min(0.273, (i - 6) * 0.086) : -0.15 * Math.max(0, (6 - i) / 6)
      w += 0.013
      r += 0.065
    }
    if (taxi) z += i > 8 ? -0.109 : 0
    const raise = utility
      ? [0.035, 0.075, 0.115, 0.2, 0.255, 0.282, 0.282, 0.29, 0.313, 0.385, 0.483, 0.51, 0.015][i]
      : taxi
        ? [0, 0, 0.02, 0.044, 0.063, 0.063, 0.062, 0.069, 0.07, 0.05, 0, 0, 0][i]
        : 0
    return [z, w, b + (utility ? 0.03 : 0), r, h + raise, c + raise, sag]
  })
  for (const s of sides) {
    const side = rows.map(([z, w, b, r, h, c, sag]) => [
      [s * (w + 0.033), b - 0.079, z],
      [s * w, b, z],
      [s * (0.79 * w + 0.21 * r + 0.004), mix(b, h, 0.21), z],
      [s * r, h, z],
      [s * (r - 0.076), mix(c, h, 0.44), z + sag * 0.21],
      [s * r * 0.56, mix(c, h, 0.13), z + sag * 0.72],
      [0, c, z + sag],
    ])
    const edge = (i, j) => side[i][j]
    const painted = boxy ? 10 : 9
    const border = (i = 0, j = 12) => side.slice(i, j + 1).map((a) => a[3])
    // Continuous fascia and doors below the belt.
    sheet(
      k,
      side.map((r) => r.slice(0, 2)),
      color,
      'paint',
      s < 0
    )
    sheet(
      k,
      side.slice(0, painted + 1).map((r) => r.slice(1, 4)),
      GLASS,
      'glass',
      s < 0
    )
    sheet(
      k,
      side.slice(painted).map((r) => r.slice(1, 4)),
      color,
      'paint',
      s < 0
    )
    sheet(
      k,
      side.slice(0, 6).map((r) => r.slice(3)),
      GLASS,
      'glass',
      s < 0
    )
    sheet(
      k,
      side.slice(5, 9).map((r) => r.slice(3)),
      hero ? 0x141922 : color,
      'paint',
      s < 0
    )
    sheet(
      k,
      side.slice(8).map((r) => r.slice(3)),
      GLASS,
      'glass',
      s < 0
    )
    // Painted pillars with dark window gasket and a thin brushed trim.
    piping(k, border(1, 11), 0.042, color, 'paint', hero ? 7 : 4)
    piping(
      k,
      side.slice(1, painted + 1).map((r) => r[1]),
      0.018,
      BLACK,
      'solid',
      4
    )
    if (hero) piping(k, [[s * 0.871, 0.887, 0.854], edge(7, 3)], 0.027, BLACK, 'solid', 5)
    else piping(k, [edge(6, 1), edge(6, 3)], 0.039, BLACK, 'solid', 5)
    piping(k, [edge(painted, 1), edge(painted, 3)], boxy ? 0.05 : 0.065, color, 'paint')
    if (hero) {
      // A black sill slopes into a full-width parcel shelf. It follows the
      // window base so the paint underneath never shows through the rear glass.
      const trim = side.slice(1, 12).map(([_, p]) => {
        const [x, y, z] = p
        const [, shoulder, crown] = section(z)
        const height = Math.max(shoulder, crown, y) + 0.019
        return [
          [x - 0.014 * s, y + 0.002, z],
          [x * 0.877, height, z],
          [0, height, z],
        ]
      })
      sheet(k, trim, 0x101722, 'solid', s < 0)
      sheet(
        k,
        [
          [
            [s * 0.748, 0.925, 1.827],
            [0, 0.932, 1.827],
          ],
          [
            [s * 0.63, 0.939, 1.945],
            [0, 0.941, 1.977],
          ],
        ],
        0x171b23,
        'solid',
        s < 0
      )
      piping(
        k,
        side.slice(1, 10).map((r) => [r[1][0] + 0.018 * s, r[1][1] - 0.007, r[1][2]]),
        0.008,
        SILVER,
        'metal'
      )
      piping(
        k,
        side.slice(2, 10).map((r) => [r[3][0] + 0.024 * s, r[3][1] - 0.013, r[3][2]]),
        0.012,
        BLACK
      )
      for (const i of [5, 8]) piping(k, side[i].slice(3), 0.014, BLACK)
      piping(k, side[1].slice(3), 0.018, GUN)
      piping(
        k,
        [
          [s * 0.235, 0.861, -1.012],
          [s * 0.598, 0.842, -0.969],
        ],
        0.008,
        BLACK
      )
      // Door-mounted aerodynamic mirrors.
      k.rod([s * 0.802, 0.856, -0.635], [s * 0.95, 0.943, -0.605], 0.021, BLACK, 'solid', 6, 0.046)
      k.ell(s * 0.975, 0.953, -0.615, 0.141, 0.058, 0.077, color, 'paint', s * 0.2)
      k.ell(s * 0.97, 0.95, -0.568, 0.116, 0.043, 0.023, 0x80919e, 'metal', s * 0.2)
      k.box(s * 1.065, 0.95, -0.665, 0.068, 0.008, 0.019, 0xe9dfbd, 'light', s * 0.26)
    } else {
      k.box(s * 0.945, 0.918, -0.61, 0.22, 0.079, 0.129, BLACK, 'solid', s * 0.28)
    }
    if (utility)
      piping(
        k,
        border(5, 10).map(([x, y, z]) => [x, y + 0.044, z]),
        0.022,
        SILVER,
        'metal'
      )
  }
  if (hero) {
    const fin = loft(
      [
        [0.635, 0.003, 0.002, 0, 1.406],
        [0.713, 0.028, 0.021, 0, 1.409],
        [0.817, 0.018, 0.044, 0, 1.424],
        [0.842, 0, 0, 0, 1.414],
      ],
      6,
      'z',
      0.85
    )
    k.mesh(fin, 0, 0, 0, BLACK, 'solid')
  }
  if (taxi) {
    k.box(0, 1.536, 0.13, 0.55, 0.13, 0.219, 0x13c4a5, 'light')
    k.plane(0, 1.543, 0.244, 0.48, 0.104, 0xffffff, mtext('出租车 · TAXI', '', '#143a46', '#7bffd2', 384, 84))
    k.plane(
      0,
      1.543,
      0.018,
      0.48,
      0.104,
      0xffffff,
      mtext('出租车 · TAXI', '', '#143a46', '#7bffd2', 384, 84),
      Math.PI
    )
    for (const s of sides) {
      k.box(s * 0.927, 0.521, -0.074, 0.016, 0.155, 1.59, 0x019bc4)
      k.box(s * 0.929, 0.619, -0.074, 0.013, 0.025, 1.59, 0xfff6ce)
    }
  }
}

// Sweep a tapered lens around the front or rear corner.
function ribbon(k, s, face, pts, offset, thickness, color, material, proud = 0) {
  const runs = pts.map(([x, y, z, f = 1]) => [
    [s * (x + proud * x), y + offset - (thickness * f) / 2, face * (z + proud)],
    [s * (x + proud * x), y + offset + (thickness * f) / 2, face * (z + proud)],
  ])
  sheet(k, runs, color, material, face === s)
}
const frontLens = [
  [0.387, 0.505, 2.323, 0.08],
  [0.502, 0.534, 2.321, 0.97],
  [0.65, 0.553, 2.297, 1],
  [0.786, 0.574, 2.224, 0.95],
  [0.857, 0.607, 2.149, 0.7],
  [0.893, 0.646, 2.083, 0.05],
]
const backLens = [
  [0.0, 0.686, 2.323, 0.8],
  [0.42, 0.695, 2.323, 0.8],
  [0.54, 0.699, 2.324, 1.09],
  [0.667, 0.704, 2.321, 1.2],
  [0.766, 0.715, 2.294, 1.22],
  [0.858, 0.753, 2.247, 0.97],
  [0.904, 0.793, 2.177, 0.2],
  [0.933, 0.807, 2.116, 0.05],
]
const intake = [
  [0.451, 0.331, 2.323, 0.56],
  [0.638, 0.336, 2.299, 1.04],
  [0.784, 0.358, 2.224, 1],
  [0.83, 0.405, 2.181, 0.3],
]
const sideskirt = [
  [0.48, 0.327, 2.326, 0.88],
  [0.694, 0.327, 2.321, 1],
  [0.798, 0.323, 2.281, 1],
  [0.877, 0.333, 2.229, 0.62],
]
function lights(k, hero) {
  for (const s of sides) {
    ribbon(k, s, -1, frontLens, 0, 0.107, BLACK, 'solid')
    ribbon(k, s, -1, frontLens, 0.022, 0.016, hero ? coldLED : 0xafbec9, hero ? 'light' : 'metal', 0.009)
    ribbon(k, s, -1, intake, 0, 0.189, BLACK, 'solid')
    ribbon(k, s, 1, backLens, 0, 0.143, BLACK, 'solid')
    ribbon(k, s, 1, backLens, 0, 0.029, hero ? tailLED : 0x992a1a, hero ? 'light' : 'solid', 0.009)
    ribbon(k, s, 1, sideskirt, 0, 0.171, BLACK, 'solid')
    if (hero) {
      ribbon(k, s, -1, frontLens.slice(1, 4), -0.014, 0.026, coldLED, 'light', 0.011)
      ribbon(k, s, -1, intake, -0.092, 0.024, 0x607280, 'metal', 0.008)
      for (let i = -1; i <= 1; i++) ribbon(k, s, -1, intake, i * 0.047, 0.007, GUN, 'metal', 0.013)
      // Outer brake segments align with the wraparound tail.
      for (let i = 0; i < 6; i++) {
        const u = i / 5
        const z = 2.333 - 0.039 * u * u,
          x = 0.545 + 0.21 * u
        k.box(s * x, 0.66 + 0.008 * u, z, 0.015, 0.036, 0.009, 0xef2414, 'light', s * u * 0.275, 0, s * 0.27)
      }
      const edge = [0, 0.45, 0.61, 0.737, 0.841, 0.915].map((x, i) => [
        s * x,
        0.878 + 0.016 * Math.min(i / 2, 1),
        [2.304, 2.304, 2.304, 2.292, 2.245, 2.132][i],
      ])
      piping(k, edge, 0.015, GUN, 'metal')
      piping(
        k,
        [
          [s * 0.604, 0.849, 2.322],
          [s * 0.618, 0.721, 2.325],
          [s * 0.605, 0.531, 2.324],
          [s * 0.575, 0.482, 2.324],
          [s * 0.473, 0.455, 2.323],
        ],
        0.005,
        0x24252a
      )
      // Contoured diffuser and reflectors return into the rear quarter.
      const apron = [
        [0, 0.236, 2.337, 0.95],
        [0.33, 0.237, 2.337, 0.96],
        [0.48, 0.247, 2.336, 1.14],
        [0.606, 0.26, 2.33, 1.23],
        [0.797, 0.267, 2.288, 1.28],
        [0.891, 0.244, 2.203, 0.92],
        [0.944, 0.205, 2.037, 0.15],
      ]
      ribbon(k, s, 1, apron, 0, 0.152, 0x20242b, 'solid')
      ribbon(k, s, 1, apron, -0.056, 0.023, 0x49505a, 'metal', 0.006)
      ribbon(
        k,
        s,
        1,
        [
          [0.5, 0.365, 2.34, 0.2],
          [0.67, 0.369, 2.333],
          [0.807, 0.37, 2.288],
          [0.879, 0.382, 2.227, 0.21],
        ],
        0,
        0.041,
        RUBBER,
        'solid',
        0.002
      )
      for (const x of [0.351, 0.817])
        k.cyl(
          s * x,
          0.461,
          x > 0.6 ? 2.258 : 2.32,
          0.013,
          0.013,
          0.014,
          GUN,
          'solid',
          8,
          P,
          0,
          s * (x > 0.6 ? 0.549 : 0)
        )
      for (let i = 0; i < 3; i++)
        k.box(s * (0.186 + i * 0.139), 0.188, 2.277, 0.024, 0.128, 0.135, GUN, 'solid', 0, -0.16)
      // Rear diffusers have flush dark outlets instead of cylinder tips.
      ribbon(k, s, 1, sideskirt, -0.034, 0.011, 0x9bacae, 'metal', 0.014)
      ribbon(k, s, 1, sideskirt, 0.032, 0.017, 0xd8200b, 'light', 0.021)
      k.box(s * 0.844, 0.548, -2.152, 0.048, 0.012, 0.011, 0xffa646, 'light', s * 0.8)
      // Scissor side skirt indicators are visible without turning actual lamps on.
      k.box(s * 0.928, 0.407, -1.871, 0.016, 0.021, 0.061, ORANGE, 'light')
    }
  }
  k.box(0, 0.315, -2.319, 0.893, 0.244, 0.012, BLACK)
  k.box(0, 0.193, -2.309, 0.981, 0.063, 0.055, GUN, 'solid', 0, 0.13)
  k.box(0, 0.21, 2.302, 1.134, 0.107, 0.057, RUBBER)
  if (hero) {
    for (let i = 0; i < 4; i++) k.box(0, 0.221 + 0.048 * i, -2.331, 0.857, 0.01, 0.008, GUN, 'metal')
    // The roof stop lamp is positioned just inside the upper hatch edge.
    k.box(0, 1.35, 1.02, 0.419, 0.016, 0.025, 0x771716, 'solid', 0, 0.43)
    k.box(0, 0.483, 2.325, 0.504, 0.183, 0.009, 0x343338, 'solid')
    k.box(0, 0.588, 2.327, 0.543, 0.019, 0.026, GUN, 'metal')
    for (const s of sides) {
      for (const face of sides) {
        const y = face > 0 ? 0.793 : 0.488
        k.box(s * 0.045, y, face * 2.329, 0.099, 0.015, 0.012, SILVER, 'metal', 0, 0, s * 0.31)
        k.box(s * 0.068, y + 0.017, face * 2.331, 0.019, 0.039, 0.011, 0xdde0e1, 'metal', 0, 0, -s * 0.71)
      }
      ribbon(k, s, 1, backLens, -0.006, 0.006, 0xffc195, 'light', 0.012)
      k.box(s * 0.186, 0.575, 2.328, 0.088, 0.013, 0.023, 0xffeac9, 'light')
      ribbon(
        k,
        s,
        -1,
        [
          [0, 0.159, 2.326],
          [0.44, 0.159, 2.326],
          [0.71, 0.152, 2.265],
          [0.855, 0.168, 2.114],
          [0.904, 0.175, 2.036, 0.22],
        ],
        0,
        0.044,
        GUN,
        'metal',
        0.004
      )
      ribbon(
        k,
        s,
        1,
        [
          [0, 0.177, 2.328],
          [0.416, 0.177, 2.328],
          [0.76, 0.181, 2.297],
          [0.897, 0.191, 2.172, 0.6],
        ],
        0,
        0.062,
        GUN,
        'metal',
        0.003
      )
    }
  }
}
// One atlas supplies different local registrations to the whole street
// without breaking the parked-car batch into one draw per licence plate.
const plates = [
  'D78269',
  'F09001',
  'D68731',
  'D73129',
  'D31566',
  'F06297',
  'D91832',
  'D18735',
  '258GY',
  '7E982',
  '31K86',
  '6FD27',
  '7D139',
  'LK237',
  '6Z153',
  '19HN3',
  '710KM',
  '82K23',
  'A6P32',
  '358DE',
  'ZK256',
  '48W06',
  '2PV70',
  'U3275',
]
let registry,
  taxiNumber = 0,
  streetNumber = 0
function plateAtlas() {
  const width = 320,
    row = 80,
    c = canvas(width, row * plates.length)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '700 54px "Microsoft YaHei",Arial,sans-serif'
  for (const [i, code] of plates.entries()) {
    const green = i < 8,
      top = i * row
    const bg = c.createLinearGradient(0, top, 0, top + row)
    bg.addColorStop(0, green ? '#cee2cd' : '#254680')
    bg.addColorStop(1, green ? '#79cf93' : '#154898')
    const ink = green ? '#182929' : '#cbdffb'
    c.fillStyle = bg
    c.fillRect(0, top, width, row)
    c.fillStyle = ink
    c.fillRect(5, top + 6, width - 10, row - 12)
    c.fillStyle = bg
    c.fillRect(7, top + 8, width - 14, row - 16)
    c.fillStyle = ink
    c.fillText('粤', 32, top + 42, 40)
    c.fillText('B', 71, top + 42, 33)
    c.fillText('·', 96, top + 41, 15)
    const pitch = 205 / code.length
    for (let j = 0; j < code.length; j++) c.fillText(code[j], 104 + (j + 0.5) * pitch, top + 42, pitch * 0.91)
  }
  return makeMaterial({ vertexColors: true, map: canvasTexture(c) })
}
function registration(k, hero, style, id = 0) {
  if (!registry) registry = plateAtlas()
  const i = hero ? id % 3 : style === 2 ? 3 + (taxiNumber++ % 5) : 8 + (streetNumber++ % 16)
  const uv = [0, (plates.length - i - 0.965) / plates.length, 1, 0.93 / plates.length]
  for (const s of sides) {
    const y = s === 1 ? 0.475 : 0.36
    k.box(0, y, s * 2.334, 0.477, 0.142, 0.024, BLACK)
    k.plane(0, y, s * 2.349, 0.455, 0.124, 0xffffff, registry, s > 0 ? 0 : Math.PI, 0, uv)
    if (hero) {
      for (const a of sides) k.box(a * 0.199, y + 0.053, s * 2.352, 0.008, 0.008, 0.012, SILVER, 'metal')
    }
  }
}

function wheel(k, s, hero, style = 0) {
  // Wheel axis is X. Wheel centres are modelled at the origin, so a front
  // wheel can roll freely inside its steering pivot.
  const seg = hero ? 24 : 12
  const outer = s * 0.129
  k.cyl(0, 0, 0, 0.349, 0.349, 0.232, RUBBER, 'solid', seg, 0, P)
  if (hero) {
    k.cyl(s * 0.118, 0, 0, 0.334, 0.334, 0.021, BLACK, 'solid', seg, 0, P)
    k.cyl(outer, 0, 0, 0.271, 0.271, 0.012, 0x1c2228, 'solid', seg, 0, P)
  }
  k.cyl(s * 0.137, 0, 0, 0.222, 0.222, 0.009, hero ? 0x40474c : 0x333943, 'solid', seg, 0, P)
  if (hero) {
    k.ring(outer, 0, 0, 0.303, 0.014, 0x192026, 'solid', 0, P, 24)
    k.ring(s * 0.142, 0, 0, 0.259, 0.011, 0xc3c9cc, 'metal', 0, P, 24)
    k.ring(s * 0.143, 0, 0, 0.19, 0.007, 0x414954, 'solid', 0, P, 24)
    for (let i = 0; i < 24; i++) {
      const th = (i * TAU) / 24
      k.box(s * 0.142, 0.174 * Math.cos(th), 0.174 * Math.sin(th), 0.006, 0.015, 0.013, BLACK, 'solid', 0, th)
    }
  }
  for (let j = 0; j < 5; j++) {
    const a = (j * TAU) / 5
    k.local(
      0,
      0,
      0,
      0,
      (g) => {
        const x = s * (hero ? 0.155 : 0.146)
        g.box(x, 0.151, 0, 0.019, 0.227, 0.049, hero ? 0x3c434e : 0x9ba2a5, 'metal', 0, 0.086)
        if (hero) {
          g.box(s * 0.168, 0.158, -0.017, 0.016, 0.206, 0.012, 0xd1d7db, 'metal', 0, 0.096)
          g.box(x, 0.178, 0.061, 0.022, 0.162, 0.024, 0x8e99a3, 'metal', 0, 0.375)
          g.cyl(s * 0.178, 0.051, 0, 0.009, 0.009, 0.014, SILVER, 'metal', 5, 0, P)
        }
      },
      a
    )
  }
  k.cyl(s * 0.164, 0, 0, 0.073, 0.073, 0.025, BLACK, 'solid', seg * 0.5, 0, P)
  k.cyl(s * 0.18, 0, 0, 0.027, 0.027, 0.016, style === 1 ? 0x718392 : SILVER, 'metal', seg * 0.5, 0, P)
}
function cockpit(k) {
  // The top of the closed lower shell doubles as the cabin floor.
  k.box(0, 0.825, 0.226, 1.49, 0.076, 1.886, BLACK)
  k.box(0, 0.859, -0.598, 1.398, 0.084, 0.362, 0x222831, 'solid', 0, -0.119)
  k.box(0, 0.91, -0.537, 0.577, 0.112, 0.039, BLACK, 'solid', 0, -0.17)
  k.box(0, 0.926, -0.511, 0.514, 0.034, 0.009, 0x395269, 'solid', 0, -0.17)
  k.ring(-0.389, 0.895, -0.279, 0.157, 0.017, BLACK, 'solid', -0.34, 0, 14)
  k.rod([-0.389, 0.886, -0.273], [-0.389, 0.862, -0.441], 0.065, 0x1d2732, 'solid', 8)
  k.box(-0.389, 0.896, -0.274, 0.263, 0.043, 0.021, BLACK, 'solid', 0, -0.34)
  k.box(0, 1.245, -0.138, 0.243, 0.059, 0.043, BLACK)
  k.rod([0, 1.245, -0.148], [0, 1.337, -0.102], 0.014, GUN, 'solid', 5)
  k.box(0, 0.884, 1.23, 1.344, 0.052, 0.687, 0x1b202a, 'solid', 0, -0.04)
  for (const s of sides) {
    const x = 0.391 * s
    const seat = loft(
      [
        [0.806, 0.224, 0.091, x, 0.397],
        [0.965, 0.215, 0.069, x, 0.462],
        [1.039, 0.152, 0.067, x, 0.488],
        [1.061, 0.093, 0.05, x, 0.496],
        [1.074, 0, 0, x, 0.496],
      ],
      8,
      'y',
      0.65
    )
    k.mesh(seat, 0, 0, 0, 0x171e26)
    const headrest = loft(
      [
        [1.069, 0.104, 0.051, x, 0.496],
        [1.126, 0.114, 0.066, x, 0.511],
        [1.151, 0.097, 0.058, x, 0.521],
        [1.167, 0, 0, x, 0.521],
      ],
      8,
      'y',
      0.52
    )
    k.mesh(headrest, 0, 0, 0, 0x242b36)
    for (const a of sides) {
      k.rod([x + 0.047 * a, 1.035, 0.489], [x + 0.047 * a, 1.117, 0.5], 0.008, 0x485461, 'solid', 5)
      k.rod([x + 0.183 * a, 0.801, 0.338], [x + 0.171 * a, 1.017, 0.428], 0.046, 0x282d32, 'solid', 6, 0.054)
    }
  }
}
function driver(mass) {
  // Two dark shapes remain readable through the tinted canopy. The raised
  // helmet rim and blue visor follow the outline of the on-foot player.
  const k = new Kit()
  k.mesh(
    loft(
      [
        [-0.34, 0.176, 0.121, 0, 0.062],
        [-0.192, 0.215, 0.119, 0, 0.022],
        [-0.138, 0.169, 0.094, 0, 0.006],
        [-0.11, 0.083, 0.075],
        [-0.081, 0.075, 0.067],
      ],
      8,
      'y',
      0.73
    ),
    0,
    0,
    0,
    0x202936
  )
  k.mesh(
    loft(
      [
        [-0.129, 0.061, 0.072, 0, -0.041],
        [-0.093, 0.09, 0.105, 0, -0.02],
        [0.037, 0.118, 0.122],
        [0.089, 0.098, 0.114],
        [0.119, 0, 0],
      ],
      10,
      'y',
      0.75
    ),
    0,
    0,
    0,
    0x101623
  )
  k.mesh(
    loft(
      [
        [0.025, 0.126, 0.153],
        [0.062, 0.142, 0.159],
        [0.098, 0.128, 0.147],
        [0.146, 0.081, 0.092],
        [0.158, 0, 0],
      ],
      10,
      'y',
      0.9
    ),
    0,
    0,
    0,
    0x3b4657
  )
  k.box(0, 0.004, -0.111, 0.181, 0.064, 0.059, 0x23445a)
  k.box(0, 0.021, -0.142, 0.147, 0.009, 0.006, 0x8eabbb)
  k.box(0, 0.042, 0.15, 0.094, 0.024, 0.019, 0x90afba)
  for (const s of sides) {
    k.cyl(s * 0.114, 0.011, 0.005, 0.06, 0.056, 0.043, 0x283445, 'solid', 8, 0, P)
    k.box(s * 0.11, 0.074, 0.025, 0.046, 0.048, 0.103, 0x161e28)
    k.rod([s * 0.171, -0.191, 0.037], [s * 0.23, -0.308, -0.227], 0.064, 0x212a39, 'solid', 7, 0.076)
    k.rod([s * 0.23, -0.308, -0.226], [s * 0.13, -0.202, -0.482], 0.048, 0x293240, 'solid', 7, 0.059)
    k.ell(s * 0.129, -0.202, -0.482, 0.042, 0.045, 0.049, 0x10171e)
  }
  const figure = k.build(mass, -0.39, 1.125 - 0.466, 0.237)
  figure.visible = false
  return figure
}
function buildBody(k, color, hero, style = 0, id = 0) {
  lower(k, color, hero, style === 1)
  cabin(k, color, hero, style)
  lights(k, hero)
  registration(k, hero, style, id)
  if (hero) cockpit(k)
}
function contactShadow(k) {
  k.plane(0, 0.025, 0, 3.74, 6.82, 0x07080d, 'decal', 0, -P)
  for (const z of axles)
    for (const s of sides) k.plane(s * 0.85, 0.029, z, 0.754, 1.075, 0x070913, 'decal', 0, -P)
}
// The same cross sections as the close coupe. Below about 35 screen
// pixels a fixed set of tinted windows and tyres replaces the cockpit,
// articulated suspension, interior lights, trim and individual wheel spokes.
function distantShell(root, color, style = 0, moving = false) {
  const detail = group()
  detail.add(...root.children.slice())
  root.add(detail)
  const k = new Kit()
  const sections = stations
    .filter((v, i) => i % 3 === 0 || i === stations.length - 1)
    .map(([z, w, h, t]) => [z, w, (t - 0.156) * 0.5, 0, (t + 0.156) * 0.5])
  k.mesh(
    loft([[-2.332, 0.001, 0.001, 0, 0.4], ...sections, [2.333, 0.001, 0.001, 0, 0.52]], 12, 'z', 0.45),
    0,
    0,
    0,
    color,
    'paint'
  )
  const lift = style === 1 ? 0.257 : style === 2 ? 0.08 : 0
  const cabin = [
    [-1.11, 0.63, 0.015, 0, 0.764],
    [-0.36, 0.774, 0.215 + lift * 0.32, 0, 0.949 + lift * 0.28],
    [0.131, 0.752, 0.321 + lift * 0.5, 0, 1.047 + lift * 0.5],
    [0.68, 0.74, 0.32 + lift * 0.5, 0, 1.052 + lift * 0.5],
    [1.29, 0.7, 0.208 + lift * 0.53, 0, 1.01 + lift * 0.54],
    [1.92, 0.57, 0.05, 0, 0.9],
  ]
  k.mesh(loft(cabin, 10, 'z', 0.64), 0, 0, 0, 0x1b2937, 'paint')
  k.box(0, 1.368 + lift, 0.41, 1.265, 0.061, 0.91, color, 'paint')
  k.box(0, 0.17, 0, 1.79, 0.19, 4.09, 0x1a1b24, 'solid')
  for (const s of sides) {
    k.box(s * 0.713, 1.087 + lift * 0.4, 0.484, 0.108, 0.569 + lift, 0.086, 0x171927, 'solid', 0, 0, 0.24 * s)
    k.box(s * 0.64, 0.59, -2.204, 0.383, 0.073, 0.26, coldLED, 'light')
    k.box(s * 0.58, 0.682, 2.264, 0.58, 0.081, 0.145, tailLED, 'light')
    k.plane(0.66 * s, 0.544, -2.377, 1.65, 0.825, 0xcfe1ff, 'glow', Math.PI)
    k.plane(0.648 * s, 0.714, 2.381, 1.32, 0.7, 0xee241b, 'glow')
    if (style === 2) k.box(0, 1.532, 0.28, 0.74, 0.173, 0.3, 0xe4f9ef, 'light')
    for (const z of axles) {
      k.cyl(0.856 * s, 0.348, z, 0.352, 0.352, 0.269, 0x131925, 'solid', 10, 0, P)
      k.cyl(0.99 * s, 0.348, z, 0.195, 0.195, 0.018, 0x828793, 'solid', 8, 0, P)
    }
    if (moving) k.plane(0.65 * s, 0.041, -3.74, 2.24, 5.67, 0x7392b6, 'glow', 0, -P)
  }
  k.plane(0, 0.034, 0, 3.77, 6.92, 0x0b0d12, 'decal', 0, -P)
  const far = k.build(root)
  far.visible = false
  return (eye, force = false) => {
    const d2 = eye.distanceToSquared(root.position)
    // Hysteresis keeps the mesh stable if the car creeps along a boundary.
    const near = force || d2 < (detail.visible ? 79 * 79 : 71 * 71)
    detail.visible = near
    far.visible = !near
    return near
  }
}
// Moving background traffic shares the car body kit. Axles are separate so
// the tyres can steer and roll without animating the stationary street props.
export function roadCar(scene, color, style) {
  const root = group(scene)
  const k = new Kit()
  contactShadow(k)
  buildBody(k, color, false, style)
  for (const side of sides) {
    k.plane(0.662 * side, 0.041, -3.89, 2.23, 5.82, 0x7392b6, 'glow', 0, -P)
    k.plane(0.668 * side, 0.552, -2.397, 1.72, 0.92, 0xcfe1ff, 'glow', Math.PI)
    k.plane(0.7 * side, 0.71, 2.392, 1.21, 0.57, 0xee241b, 'glow')
    k.plane(0.671 * side, 0.042, 2.62, 1.44, 1.96, 0x94120a, 'glow', 0, -P)
  }
  k.build(root)
  const pivots = []
  for (const side of sides) {
    const tire = new Kit()
    wheel(tire, side, false, style)
    const unit = tire.build(null)
    for (const z of axles) {
      const p = unit.clone()
      root.add(p)
      p.position.set(0.793 * side, 0.349, z)
      pivots.push(p)
    }
  }
  const lightParts = new Kit()
  for (const side of sides) {
    lightParts.plane(0.681 * side, 0.641, 2.39, 1.55, 1.17, 0xff1b0e, 'glow')
    lightParts.plane(0.681 * side, 0.038, 3, 1.73, 2.9, 0xb32014, 'glow', 0, -P)
  }
  const brake = lightParts.build(root)
  const indicators = sides.map((side) => {
    const built = new Kit()
    for (const sign of sides) {
      built.box(0.78 * side, 0.59, 2.308 * sign, 0.208, 0.073, 0.087, 0xffa727, 'light')
      built.plane(0.765 * side, 0.569, sign * 2.452, 1.5, 1.3, 0xff9922, 'glow')
    }
    return built.build(root)
  })
  return { root, pivots, brake, indicators, chooseDetail: distantShell(root, color, style, true) }
}
export function parked(k, color = 0x7c8594, style = 0) {
  contactShadow(k)
  buildBody(k, color, false, style)
  for (const z of axles)
    for (const s of sides) k.local(s * 0.793, 0.349, z, 0, (g) => wheel(g, s, false, style))
}

// The three channels store low beam, tail and reversing light footprints.
// A single precomputed texture is shared by all cars. Each low beam flares
// outwards after a narrow near field, with a longer cutoff on the kerb side.
let footprint
function lightProfile() {
  const w = 128,
    h = 192,
    data = new Uint8Array(w * h * 4)
  const bell = (x, s) => Math.exp((-x * x) / (s * s))
  const fade = (x) => {
    x = clamp(x, 0, 1)
    return x * x * (3 - 2 * x)
  }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w - 0.5,
        v = (j + 0.5) / h
      const x = u * 10,
        d = 16.2 * v,
        rx = u * 4.8,
        rd = 4.2 * (1 - v)
      let head = 0,
        tail = 0,
        backup = 0
      for (const s of sides) {
        const offset = x - s * (0.661 + 0.041 * d)
        const cutoff = fade((14.6 + s * 1.29 - d) / 4.1)
        const near = 0.41 * bell(d - 0.82, 0.98) * bell(offset, 0.295 + 0.076 * d)
        const low = 0.128 * bell(d - 5.45, 6.25) * bell(offset, 0.457 + 0.152 * d)
        const focus = 0.093 * bell(d - 6.65, 4.45) * bell(offset, 0.33 + 0.064 * d)
        head += cutoff * (near + low + focus + 0.035 * bell(d - 3.45, 4.4) * bell(offset, 1.53))
        const err = rx - s * (0.66 + 0.079 * rd)
        tail +=
          0.59 * bell(rd - 0.59, 0.53) * bell(err, 0.269) + 0.135 * bell(rd - 0.81, 1.25) * bell(err, 0.62)
        backup += 0.44 * bell(rd - 0.85, 1.18) * bell(err, 0.39 + 0.206 * rd)
      }
      const n = (i + j * w) * 4,
        edge = fade((0.5 - Math.abs(u)) * 10)
      data[n] = Math.round(255 * edge * head * fade(d / 0.43))
      data[n + 1] = Math.round(255 * edge * tail * fade(rd / 0.32))
      data[n + 2] = Math.round(255 * edge * backup * fade(rd / 0.44))
      data[n + 3] = 255
    }
  const texture = new T.DataTexture(data, w, h)
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}
function castOnRoad(k) {
  if (!footprint) footprint = lightProfile()
  const levels = V(0.74, 0.34, 0)
  // UVs follow the car. Asphalt grain stays fixed to the road as it passes
  // through the light. Front, rear, brake and reverse share one draw call.
  const material = new T.ShaderMaterial({
    uniforms: {
      pattern: { value: footprint },
      pavement: { value: tex.asphalt || footprint },
      levels: { value: levels },
    },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec2 st, street;
      varying float front;
      void main(){
        st=uv;
        front=step(position.z,0.);
        vec4 p=modelMatrix*vec4(position,1.);
        street=p.xz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D pattern,pavement;
      uniform vec3 levels;
      varying vec2 st, street;
      varying float front;
      void main(){
        vec3 light=texture2D(pattern,st).rgb*levels;
        float wet=clamp(.622+3.77*texture2D(pavement,street*.241).r,.53,1.43);
        float white=mix(light.b,light.r,front);
        vec3 col=vec3(.534,.736,.947)*white+vec3(.92,.037,.009)*light.g*(1.-front);
        gl_FragColor=vec4(col*wet,1.);
      }`,
  })
  k.plane(0, 0.043, -10.2, 10, 16.2, 0xffffff, material, 0, -P)
  k.plane(0, 0.043, 4.12, 4.8, 4.2, 0xffffff, material, 0, -P)
  return levels
}

function signals(mass, reverse) {
  const lamp = new Kit()
  if (!reverse) lamp.box(0, 1.354, 1.028, 0.406, 0.022, 0.028, brakeLED, 'light', 0, 0.43)
  for (const s of sides) {
    if (reverse) {
      ribbon(
        lamp,
        s,
        1,
        [
          [0.527, 0.291, 2.326, 0.8],
          [0.697, 0.291, 2.316],
          [0.781, 0.295, 2.281, 0.45],
        ],
        0,
        0.033,
        coldLED,
        'light',
        0.027
      )
    } else {
      ribbon(lamp, s, 1, backLens, 0.002, 0.052, brakeLED, 'light', 0.014)
      ribbon(lamp, s, 1, sideskirt, 0.033, 0.029, RED, 'light', 0.024)
    }
  }
  const emitter = lamp.build(mass, 0, -0.466, 0)
  emitter.visible = false
  return emitter
}

// Small convex beads in the clear coat bend reflections at close range.
// Mipmaps blend the normals back to flat panels as the camera pulls away.
let beads
function rainNormals() {
  const size = 192,
    data = new Uint8Array(size * size * 4),
    rnd = random(27891)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = 128
    data[i + 2] = data[i + 3] = 255
  }
  for (let n = 0; n < 212; n++) {
    const cx = rnd(0, size),
      cy = rnd(0, size)
    const rx = 1.07 + rnd(0, 1) ** 2 * 2.4,
      ry = rx * rnd(0.87, 1.37)
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x - cx) / rx,
          dy = (y - cy) / ry,
          r = dx * dx + dy * dy
        if (r >= 1) continue
        const idx = 4 * (((x + size) % size) + size * ((y + size) % size))
        data[idx] = 128 + Math.round(107 * dx)
        data[idx + 1] = 128 + Math.round(107 * dy)
        data[idx + 2] = 128 + Math.round(127 * Math.sqrt(1 - 0.711 * r))
      }
  }
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

// A lacquered panel reflects buildings most at grazing angles. Using one
// coefficient over the whole car made the doors look like grey mirrors.
const finishes = new WeakMap()
function clearcoat(source) {
  if (finishes.has(source)) return finishes.get(source)
  const finish = source.clone()
  finish.reflectivity = source === mat.paint ? 0.59 : source === mat.glass ? 0.7 : 0.26
  finish.defines = { ...finish.defines, COAT_BASE: source === mat.glass ? 0.53 : 0.255 }
  if (source === mat.paint || source === mat.glass) {
    if (!beads) beads = rainNormals()
    finish.normalMap = beads
    finish.normalScale.setScalar(source === mat.glass ? 0.19 : 0.112)
  }
  if (source === mat.glass) {
    finish.transparent = true
    finish.opacity = 0.762
    finish.depthWrite = true
  }
  finish.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <envmap_fragment>',
      `
      vec3 beforeCoat = outgoingLight;
      #include <envmap_fragment>
      float facing = clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float edge = 1. - facing;
      outgoingLight = mix(beforeCoat,outgoingLight,mix(COAT_BASE,1.,edge*edge));
    `
    )
  }
  finishes.set(source, finish)
  return finish
}
function coatPanels(group) {
  for (const piece of group.children) {
    const m = piece.material
    if (m !== mat.paint && m !== mat.glass && m !== mat.metal) continue
    piece.material = clearcoat(m)
    if (m !== mat.paint && m !== mat.glass) continue
    const { position: p, color: c, uv } = piece.geometry.attributes
    // Bake a soft falloff beneath the shoulder line and in the wheel wells.
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      uv.setXY(i, 1.64 * (0.9 * x + 0.72 * z), 1.64 * (0.96 * y + 0.41 * z - 0.62 * x))
      if (m !== mat.paint) continue
      const shadow = 0.36 + 0.72 * clamp((y - 0.12) / 0.61, 0, 1)
      c.setXYZ(i, c.getX(i) * shadow, c.getY(i) * shadow, c.getZ(i) * shadow)
    }
  }
}
let carSequence = 0
export class Car {
  constructor(scene, color = 0xe66832) {
    this.root = group(scene)
    this.root.name = 'Seafront coupe'
    this.root.userData.noProbe = true
    this.prevSpeed = 0
    this.steering = 0
    const shell = new Kit()
    buildBody(shell, color, true, 0, carSequence++)
    const mass = group(this.root, 0, 0.466, 0)
    this.chassis = mass
    coatPanels(shell.build(mass, 0, -0.466, 0))
    this.driver = driver(mass)
    this.stopLamp = signals(mass, false)
    this.reverseLamp = signals(mass, true)
    this.wheels = []
    for (const s of sides) {
      const tire = new Kit()
      wheel(tire, s, true)
      let first
      for (const z of axles) {
        const pivot = group(this.root, s * 0.793, 0.349, z)
        const roll = group(pivot)
        if (first) roll.add(first.clone())
        else {
          first = tire.build(roll)
          coatPanels(first)
        }
        this.wheels.push({ pivot, roll, front: z < 0, s })
      }
    }
    const base = new Kit()
    contactShadow(base)
    this.levels = castOnRoad(base)
    for (const s of sides) base.box(0.939 * s, 0.387, 1.53, 0.012, 0.217, 0.067, 0xea451b, 'solid', 0, -0.073)
    base.build(this.root)
    this.rear = []
    for (const s of sides) {
      glow(mass, 0.674 * s, 0.09, -2.306, 0xcfe9ff, 1.15, 0.56, 0.63)
      this.rear.push(glow(mass, 0.668 * s, 0.235, 2.363, 0xff2114, 1.04, 0.47, 0.62))
    }
    this.chooseDetail = distantShell(this.root, color)
  }
  update(p, dt = 0, time = 0) {
    this.root.position.set(p.x, 0, p.z)
    this.root.rotation.y = -p.yaw
    const speed = p.speed || 0,
      drive = !!p.driving
    const steer = p.steer || 0,
      force = clamp(Math.abs(speed) * 0.066, 0, 1)
    const accel = dt > 0.0001 ? clamp((speed - this.prevSpeed) / dt, -18, 18) : 0
    this.prevSpeed = speed
    this.steering = smooth(this.steering, steer, dt * 13)
    this.driver.visible = drive
    this.driver.rotation.y = -this.steering * 0.109
    this.driver.rotation.z = 0.057 * this.steering * force
    const lean = 0.043 * this.steering * force
    const pitch = 0.00255 * accel
    this.chassis.rotation.z = smooth(this.chassis.rotation.z, lean, dt * 7)
    this.chassis.rotation.x = smooth(this.chassis.rotation.x, pitch, dt * 8)
    this.chassis.position.y = 0.466 + force * (0.004 * Math.sin(18 * time) + 0.002 * Math.cos(28 * time))
    for (const w of this.wheels) {
      w.roll.rotation.x = (w.roll.rotation.x - (speed * dt) / 0.349) % TAU
      if (w.front)
        w.pivot.rotation.y = -this.steering * (0.48 - 0.17 * force) * (1 + 0.04 * w.s * this.steering)
    }
    const braking = !!p.brake || (drive && accel < -4 && speed > 0)
    const reversing = drive && speed < -0.14
    this.stopLamp.visible = braking
    this.reverseLamp.visible = reversing
    this.levels.set(drive ? 1 : 0.58, braking ? 1.43 : 0.32, reversing ? 1 : 0)
    for (const r of this.rear) {
      r.material.opacity = smooth(r.material.opacity, braking ? 0.97 : 0.5, dt * 28)
      r.scale.set(braking ? 1.57 : 1.04, braking ? 0.99 : 0.645, 1)
    }
  }
}

// A common optical core makes all three machines legible at dusk. Silhouette,
// duct count, armour and auxiliary pods identify the individual threat class.
const droneTemplates = new Map()
const CHASSIS = 0x1b232f,
  JOINT = 0x414c58
const warningLED = new T.Color(2.85, 0.031, 0.003)
const emberLED = new T.Color(2.13, 0.24, 0.007)
const standby = new T.Color(0.004, 0.08, 0.13)
const alarm = new T.Color(2.95, 0.035, 0.002)
const ice = new T.Color(0.18, 1.7, 2.5)
const chargeColor = new T.Color(2.7, 1.04, 0.125)
const droneScale = [0.8, 1.15, 2.4]
const dtype = [
  { shell: 0xb4bcc2, trim: 0xe95b1a, belly: 0.225, body: 0.34, chin: 0.394 },
  { shell: 0x697482, trim: 0xfb8120, belly: 0.256, body: 0.388, chin: 0.424 },
  { shell: 0x343b46, trim: 0xf4471d, belly: 0.313, body: 0.427, chin: 0.468 },
]
function bladeGeometry() {
  const rotor = new Kit()
  for (let i = 0; i < 4; i++) {
    rotor.local(0, 0, 0, i * P, (k) => {
      k.box(0.53, 0, 0.035, 0.9, 0.039, 0.155, 0x2a3440, 'metal', -0.147, 0.093)
      k.box(0.913, 0, 0.092, 0.066, 0.041, 0.162, 0xd5ac71, 'metal', -0.147, 0.093)
    })
  }
  return rotor.build(null).children[0].geometry
}
function fan(k, x, y, z, r, kind) {
  const { shell, trim } = dtype[kind]
  const seg = kind === 2 ? 16 : 12
  // A hollow, stepped intake profile. Open through the middle so the
  // animation can be seen from the underside during a low flyover.
  const profile = [
    [1, -0.147],
    [0.968, 0.154],
    [0.904, 0.198],
    [0.822, 0.126],
    [0.832, -0.136],
    [0.929, -0.181],
    [1, -0.147],
  ]
  const rings = profile.map(([radius, level]) =>
    Array.from({ length: seg + 1 }, (_, j) => {
      const a = (j * TAU) / seg
      return [x + r * radius * Math.cos(a), y + r * level, z + r * radius * Math.sin(a)]
    })
  )
  sheet(k, rings.slice(0, 3), shell, 'metal', true, true)
  sheet(k, rings.slice(2), CHASSIS, 'solid', true, true)
  k.cyl(x, y, z, 0.063 * r, 0.21 * r, r * 0.46, CHASSIS, 'solid', 7)
  k.cyl(x, y + 0.199 * r, z, r * 0.118, r * 0.128, r * 0.1, JOINT, 'solid', 7)
  k.cyl(x, y - 0.263 * r, z, r * 0.155, r * 0.111, r * 0.073, emberLED, 'light', 7)
  k.box(x, y - 0.134 * r, z, r * 1.76, r * 0.088, r * 0.068, JOINT, 'solid')
  const outward = x > 0 ? 1 : -1
  // Mechanical exhaust louvers and a narrow navigation strip break up the
  // ring at the shallow angles seen by a player standing on the street.
  const fascia = z > 0 ? 1 : -1
  const azimuth = (outward * fascia > 0 ? 1 : -1) * 0.262
  k.local(x + outward * r * 0.256, y, z + fascia * r * 0.952, azimuth, (o) => {
    o.box(0, 0, 0, 0.52 * r, 0.213 * r, 0.062 * r, BLACK)
    o.box(
      0,
      0.055 * r,
      0.036 * r * fascia,
      0.416 * r,
      0.047 * r,
      0.012 * r,
      kind === 0 ? emberLED : warningLED,
      'light'
    )
    for (let n = -1; n <= 1; n++)
      o.box(
        0.157 * n * r,
        -0.045 * r,
        0.039 * r * fascia,
        0.079 * r,
        0.07 * r,
        0.021 * r,
        JOINT,
        'metal',
        0,
        0,
        0.31
      )
    o.box(-0.263 * r * fascia * outward, 0, 0, 0.047 * r, 0.235 * r, 0.061 * r, trim)
  })
  for (const side of sides) {
    const th = side * 0.59,
      ct = Math.cos(th),
      st = Math.sin(th)
    k.box(
      x + outward * 0.954 * r * ct,
      y,
      z + 0.954 * r * st,
      0.056 * r,
      0.221 * r,
      0.349 * r,
      trim,
      'solid',
      -outward * th
    )
  }
  k.box(x + outward * 0.99 * r, y - 0.045 * r, z, 0.048 * r, 0.129 * r, 0.49 * r, warningLED, 'light')
}
function shellBody(k, kind) {
  const { shell, trim, body: w, belly: h, chin: l } = dtype[kind]
  const boss = kind === 2
  const spine = [
    [-0.882, 0.06, 0.09, -0.045],
    [-0.795, 0.499, 0.478, 0.025],
    [-0.51, 0.832, 0.668, 0.005],
    [-0.127, 0.918, 0.791, -0.014],
    [0.4, 0.862, 0.75, 0.061],
    [0.762, 0.605, 0.543, 0.052],
    [1.109, 0.294, 0.342, -0.065],
    [1.115, 0, 0, -0.065],
  ].map(([z, r, q, y]) => [z * l, r * w, q * h, 0, y * h])
  k.mesh(loft(spine, 8, 'z', 0.52, false), 0, 0, 0, CHASSIS, 'solid')
  // Roof armour, raised battery hump, twin cheek plates and service hatches.
  const upper = [
    [-0.87, 0.138, 0.007, 0.55],
    [-0.4, 0.715, 0.27, 0.673],
    [0.281, 0.817, 0.254, 0.719],
    [0.872, 0.552, 0.207, 0.571],
    [1.087, 0.335, 0.067, 0.479],
    [1.11, 0, 0, 0.429],
  ].map(([z, r, q, y]) => [z * l, r * w, q * h, 0, y * h])
  k.mesh(loft(upper, 8, 'z', 0.48, false), 0, 0, 0, shell, 'metal')
  k.box(0, h * 0.958, 0.052, w * 0.742, 0.018, 0.292, GUN)
  for (let i = 0; i < (boss ? 6 : 3); i++) {
    k.box(0, h * 0.998, 0.149 - i * 0.043, w * 0.54, 0.013, 0.017, JOINT, 'metal')
  }
  k.box(0, h * 0.9, -l * 0.38, w * 0.59, h * 0.063, 0.061, trim)
  for (const s of sides) {
    const cheek = [
      [-0.832, 0.033, 0.108, 0.423, 0.12],
      [-0.636, 0.246, 0.394, 0.587, 0.088],
      [-0.142, 0.173, 0.547, 0.782, 0.096],
      [0.521, 0.136, 0.49, 0.78, 0.175],
      [0.86, 0.071, 0.22, 0.58, 0.174],
    ].map(([z, r, q, x, y]) => [z * l, w * r, h * q, w * x * s, h * y])
    k.mesh(loft(cheek, 6, 'z', 0.46, false), 0, 0, 0, shell, 'metal')
    k.box(s * 0.66 * w, h * 0.148, -0.721 * l, w * 0.219, 0.045, 0.024, trim, 'solid', -s * 0.73)
    k.box(s * 0.69 * w, h * 0.095, -0.729 * l, w * 0.169, 0.019, 0.033, emberLED, 'light', -s * 0.73)
    k.box(s * 0.908 * w, h * 0.235, 0.069, 0.04, h * 0.25, 0.197, JOINT, 'solid')
    k.box(s * 0.957 * w, h * 0.274, 0.032, 0.022, 0.023, 0.119, warningLED, 'light')
    k.box(s * 0.353 * w, h * 0.117, 0.896 * l, 0.071, 0.038, 0.048, warningLED, 'light')
    // Guard below the optical sphere and an exposed stabilising link.
    k.rod(
      [s * 0.69 * w, -h * 0.201, -0.53 * l],
      [s * 0.484 * w, -h * 0.792, -0.329 * l],
      0.029,
      GUN,
      'metal',
      6
    )
    k.rod(
      [s * 0.484 * w, -h * 0.79, -0.428 * l],
      [s * 0.484 * w, -h * 0.79, 0.481 * l],
      0.026,
      JOINT,
      'solid',
      6
    )
    k.rod(
      [s * 0.494 * w, -h * 0.721, 0.358 * l],
      [s * 0.716 * w, -h * 0.3, 0.486 * l],
      0.023,
      JOINT,
      'solid',
      6
    )
    k.rod(
      [s * 0.484 * w, -h * 0.79, -0.436 * l],
      [s * 0.484 * w, -h * 0.79, -0.287 * l],
      0.031,
      trim,
      'solid',
      5
    )
    if (kind !== 0) {
      const x = s * w * 0.744
      k.box(x, -h * 0.63, 0.035, 0.162, 0.202, 0.419, CHASSIS, 'solid', 0, -0.082)
      k.box(x, -h * 0.69, 0.057, 0.173, 0.155, 0.276, shell, 'metal', 0, -0.082)
      k.cyl(x, -h * 0.705, -0.244, 0.059, 0.061, 0.25, BLACK, 'solid', 8, P)
      k.cyl(x, -h * 0.705, -0.346, 0.043, 0.063, 0.092, trim, 'metal', 8, P)
      k.cyl(x, -h * 0.705, -0.379, 0.038, 0.038, 0.032, BLACK, 'solid', 8, P)
      k.cyl(x, -h * 0.705, -0.397, 0.022, 0.022, 0.006, emberLED, 'light', 8, P)
      k.box(x, -h * 0.7, -0.083, 0.166, 0.057, 0.076, trim)
      k.box(x + s * 0.082, -h * 0.699, 0.059, 0.012, 0.083, 0.167, JOINT, 'solid')
      for (let i = 0; i < 3; i++)
        k.box(x + s * 0.092, -h * 0.699, 0.011 + 0.043 * i, 0.008, 0.076, 0.023, trim, 'solid', 0, -0.29)
      k.rod([s * 0.26 * w, h * 0.601, 0.26], [s * 0.341 * w, h * 1.59, 0.336], 0.012, JOINT, 'metal', 5, 0.019)
      // Raised brow shields and a pair of amber locking lights distinguish
      // the armoured craft even when the rear rotors line up with the front.
      k.rod(
        [s * 0.109, h * 0.711, -l * 0.732],
        [s * 0.274, h * 0.479, -l * 0.601],
        0.027,
        trim,
        'solid',
        6,
        0.044
      )
      k.rod([s * 0.154, h * 0.622, -l * 0.727], [s * 0.248, h * 0.478, -l * 0.666], 0.014, emberLED, 'light', 6)
      if (boss) {
        for (let j = 0; j < 4; j++) {
          k.box(s * w * 0.953, h * 0.19, 0.192 - j * 0.043, 0.047, 0.132, 0.022, 0x9da9b4, 'metal', 0, -0.33)
        }
        k.box(s * w * 0.344, h * 0.621, 0.342, 0.111, 0.225, 0.284, 0x566674, 'metal', s * 0.15, -0.26)
        k.box(s * w * 0.36, h * 0.841, 0.431, 0.117, 0.043, 0.106, trim, 'solid', s * 0.15, -0.26)
        k.box(s * w * 0.36, h * 0.798, 0.495, 0.113, 0.029, 0.026, warningLED, 'light')
      }
    }
  }
  // Three concentric lens rings and a raised, high-visibility red focal spot.
  const r = boss ? 0.163 : kind === 1 ? 0.146 : 0.126
  k.cyl(0, -0.021, -l * 0.777, r * 1.338, r * 1.147, 0.136, BLACK, 'solid', 12, P)
  k.cyl(0, -0.021, -l * 0.86, r * 0.99, r * 1.08, 0.136, SILVER, 'metal', 12, P)
  k.cyl(0, -0.021, -l * 0.932, r * 0.87, r * 0.91, 0.096, BLACK, 'solid', 12, P)
  k.ring(0, -0.021, -l * 0.93 - 0.048, r * 0.817, r * 0.069, warningLED, 'light', 0, 0, 14)
  k.cyl(0, -0.021, -l * 0.937 - 0.044, 0.06, 0.066, 0.023, warningLED, 'light', 12, P)
  k.cyl(0, -0.021, -l * 0.937 - 0.062, 0.029, 0.029, 0.017, 0xffd6a3, 'light', 9, P)
}

function commandPod(k, s, trim) {
  // Swept stabilisers, underslung batteries and chevron markings belong
  // to the six-rotor platform only.
  const fin = loft(
    [
      [0.105, 0.039, 0.151, s * 0.291, 0.277],
      [0.24, 0.038, 0.145, s * 0.329, 0.334],
      [0.402, 0.024, 0.089, s * 0.39, 0.436],
      [0.449, 0.022, 0.067, s * 0.407, 0.482],
      [0.461, 0, 0, s * 0.407, 0.487],
    ],
    6,
    'y',
    0.47,
    false
  )
  k.mesh(fin, 0, 0, 0, 0x566575, 'metal')
  k.rod([s * 0.347, 0.281, 0.22], [s * 0.407, 0.448, 0.42], 0.023, trim, 'solid', 5)
  k.box(s * 0.408, 0.44, 0.481, 0.056, 0.034, 0.132, 0xef5825, 'solid', 0, 0.052, -s * 0.19)
  k.box(s * 0.405, 0.443, 0.415, 0.058, 0.026, 0.019, warningLED, 'light')
  const power = loft(
    [
      [-0.366, 0.05, 0.058, s * 0.45, -0.128],
      [-0.295, 0.097, 0.101, s * 0.465, -0.139],
      [-0.057, 0.103, 0.104, s * 0.473, -0.154],
      [0.286, 0.088, 0.096, s * 0.453, -0.128],
      [0.367, 0.049, 0.068, s * 0.431, -0.102],
    ],
    8,
    'z',
    0.55,
    false
  )
  k.mesh(power, 0, 0, 0, 0x53606f, 'metal')
  k.cyl(s * 0.449, -0.131, -0.373, 0.071, 0.08, 0.041, BLACK, 'solid', 8, P)
  k.box(s * 0.449, -0.131, -0.396, 0.094, 0.073, 0.018, JOINT)
  for (let j = -1; j <= 1; j++)
    k.box(s * 0.449, -0.131 + 0.024 * j, -0.408, 0.071, 0.012, 0.017, emberLED, 'light')
  k.rod([s * 0.289, -0.107, -0.181], [s * 0.456, -0.17, -0.179], 0.057, BLACK, 'solid', 6)
  k.rod([s * 0.279, -0.086, 0.181], [s * 0.456, -0.1, 0.221], 0.045, trim, 'solid', 6)
  k.box(s * 0.568, -0.127, 0.046, 0.019, 0.123, 0.36, BLACK)
  for (let j = 0; j < 4; j++) {
    k.box(
      s * 0.579,
      -0.126,
      -0.065 + j * 0.069,
      0.011,
      0.117,
      0.031,
      j === 0 ? 0xc1bdb1 : trim,
      'solid',
      0,
      -0.38
    )
  }
  k.box(s * 0.476, -0.253, -0.043, 0.118, 0.023, 0.393, BLACK)
  k.box(s * 0.481, -0.269, -0.056, 0.055, 0.022, 0.305, 0x9c3220, 'solid')
  k.box(s * 0.481, -0.271, -0.067, 0.021, 0.023, 0.241, warningLED, 'light')
}
function frame(kind) {
  const k = new Kit(),
    pods = []
  const { shell, trim } = dtype[kind]
  shellBody(k, kind)
  const layout =
    kind === 2
      ? [
          [0.599, 0.012, -0.509, 0.218],
          [0.731, 0.206, 0.009, 0.24],
          [0.58, 0.136, 0.497, 0.218],
        ]
      : kind === 1
        ? [
            [0.622, 0.035, -0.365, 0.261],
            [0.569, 0.104, 0.394, 0.256],
          ]
        : [
            [0.599, 0.029, -0.365, 0.261],
            [0.567, 0.078, 0.373, 0.243],
          ]
  for (const s of sides) {
    for (const [r, y, z, q] of layout) {
      const x = r * s,
        mount = s * (kind === 0 ? 0.245 : 0.293)
      const base = [mount, 0.037, z * 0.178],
        tip = [x, y, z]
      k.rod(base, tip, kind === 2 ? 0.057 : 0.042, JOINT, 'solid', 6, 0.073)
      k.rod([mount, 0.027, z * 0.597], [x - s * 0.133, y - 0.033, z], 0.026, shell, 'metal', 5)
      k.rod([mount, 0.082, z * 0.25], [x - s * 0.12, y + 0.04, z * 0.823], 0.025, trim, 'solid', 5)
      fan(k, x, y, z, q, kind)
      pods.push({ x, y, z, radius: q * 0.814, sign: s * z > 0 ? 1 : -1 })
    }
  }
  if (kind === 2) {
    // Ventral armour and paired target paint across the command platform.
    k.box(0, -0.215, 0.019, 0.265, 0.083, 0.489, BLACK)
    for (let i = 0; i < 4; i++) k.box(0, -0.26, 0.126 - 0.058 * i, 0.167, 0.013, 0.024, emberLED, 'light')
    for (const s of sides) {
      commandPod(k, s, trim)
      k.rod([s * 0.36, 0.049, 0.273], [s * 0.535, 0.159, 0.486], 0.041, JOINT, 'metal', 6, 0.075)
      k.rod([s * 0.2, 0.012, 0.286], [s * 0.38, 0.021, 0.673], 0.048, shell, 'metal', 6, 0.063)
      k.rod([s * 0.383, 0.024, 0.671], [s * 0.374, 0.088, 0.573], 0.032, trim, 'solid', 5)
      k.box(s * 0.374, 0.025, 0.674, 0.075, 0.058, 0.041, warningLED, 'light')
      k.box(s * 0.235, 0.174, -0.23, 0.063, 0.065, 0.251, trim, 'solid', -s * 0.61, 0.08)
    }
  }
  const obj = k.build(null)
  return { obj, pods, blade: bladeGeometry() }
}
const rotorTransform = new T.Matrix4(),
  rotorScale = V(1, 1, 1)
// Optional body-mounted test kit. Drones are pooled across game modes,
// so switch the pod and the relay lights on or off on every reuse.
function flightKit(deck, type, pods) {
  const rig = group(deck)
  const badge = new Kit(),
    mount = new Kit()
  const h = dtype[type].belly
  for (const v of pods) {
    badge.ring(v.x, v.y + 0.042, v.z, v.radius * 1.21, 0.019, 0xffcc19, 'light', P, 0, 24)
    badge.box(v.x, v.y + 0.027, v.z, 0.16, 0.082, 0.151, 0xffd138, 'light')
  }
  for (const side of sides) {
    badge.rod(
      [side * 0.118, h * 0.51, 0.163],
      [side * 0.186, h * 0.63 + 0.168, 0.224],
      0.019,
      0xffc11c,
      'light',
      7
    )
    badge.ell(side * 0.186, h * 0.63 + 0.167, 0.224, 0.028, 0.029, 0.028, 0xffdf5e, 'light')
    mount.rod([side * 0.122, -h * 0.57, -0.014], [side * 0.111, -h - 0.078, -0.138], 0.023, 0xaeb9be, 'metal')
  }
  const relay = badge.build(rig)
  mount.box(0, -h - 0.071, -0.137, 0.249, 0.036, 0.224, 0x573c1d, 'metal')
  mount.build(rig)
  const pod = new Kit()
  pod.soft(0, 0, 0, 0.235, 0.185, 0.138, 0.037, 0xffbf22, 'solid')
  for (const s of sides) {
    pod.cyl(0, 0, s * 0.074, 0.088, 0.087, 0.05, 0x1a1e2b, 'metal', 16, P)
    pod.ell(0, 0, s * 0.096, 0.074, 0.074, 0.061, 0x122645, 'glass')
    pod.ring(0, 0, s * 0.105, 0.074, 0.009, 0x66d5ec, 'light', 0, 0, 16)
  }
  const gimbal = pod.build(rig, 0, -h - 0.179, -0.137)
  return { rig, relay, gimbal }
}
export class Drone {
  constructor(scene, type = 0) {
    this.type = clamp(type | 0, 0, 2)
    this.root = group(scene)
    this.root.name = ['Surveyor', 'Warden', 'Command'][this.type]
    this.deck = group(this.root)
    this.deck.scale.setScalar(droneScale[this.type])
    if (!droneTemplates.has(this.type)) droneTemplates.set(this.type, frame(this.type))
    const { obj, pods, blade } = droneTemplates.get(this.type)
    this.pods = pods
    const shell = obj.clone()
    this.deck.add(shell)
    this.lamps = new T.MeshBasicMaterial({ vertexColors: true })
    this.hit = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0xe4b576 })
    this.surfaces = []
    for (const part of shell.children) {
      if (part.material === mat.light) part.material = this.lamps
      else this.surfaces.push([part, part.material])
    }
    this.rotors = new T.InstancedMesh(blade, mat.metal, pods.length)
    this.rotors.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.deck.add(this.rotors)
    const l = dtype[this.type].chin
    this.beacon = glow(this.deck, 0, -0.021, -0.937 * l - 0.092, 0xff3712, 1.21, 0.86)
    this.pulse = glow(this.deck, 0, -0.024, -0.937 * l - 0.097, 0xff7b31, 0.36, 0.57)
    this.tilt = 0
    this.pitch = 0
    this.spin = 0
    this.prev = null
    this.wasHit = false
    this.root.visible = false
  }
  update(p, dt = 0, time = 0) {
    if (p.dead) {
      this.root.visible = false
      this.prev = null
      return
    }
    this.root.visible = true
    this.root.position.set(p.x, p.y, p.z)
    const yaw = p.yaw || 0
    this.root.rotation.y = -yaw
    const stunned = !!(p.stun > 0),
      charge = clamp(p.charge || 0, 0, 1),
      flash = clamp(p.flash || 0, 0, 1)
    // Bank into a strafe and pitch into forward travel. Use the existing
    // motion samples, with clamping for a reused hull or a teleport.
    const rate = this.prev === null || dt < 0.0001 ? 0 : 1 / dt
    const vx = rate ? (p.x - this.prevX) * rate : 0,
      vz = rate ? (p.z - this.prevZ) * rate : 0
    const sy = Math.sin(yaw),
      cy = Math.cos(yaw)
    const strafe = vx * cy + vz * sy,
      forward = vx * sy - vz * cy
    const yawSpeed = rate ? delta(yaw, this.prev) * rate : 0
    this.prev = yaw
    this.prevX = p.x
    this.prevZ = p.z
    this.tilt = smooth(this.tilt, clamp(-strafe * 0.022 - yawSpeed * 0.027, -0.22, 0.22), dt * 6)
    this.pitch = smooth(this.pitch, clamp(-forward * 0.018, -0.131, 0.103), dt * 6)
    const cycle = time * 2.5 + p.z * 0.041 + p.x * 0.18
    if (p.testFlight && !this.kit) this.kit = flightKit(this.deck, this.type, this.pods)
    if (this.kit) {
      const { rig, relay, gimbal } = this.kit
      rig.visible = !!p.testFlight
      relay.visible = !!p.relay && !stunned
      gimbal.rotation.y = Math.sin(cycle * 0.63) * 0.48
      gimbal.rotation.x = -0.18 - 0.11 * Math.sin(cycle)
      gimbal.rotation.z = -this.tilt
    }
    this.deck.rotation.x = stunned
      ? 0.22 + Math.sin(time * 30) * 0.042
      : -0.052 + this.pitch + 0.052 * Math.sin(cycle) + flash * 0.081
    this.deck.rotation.z = this.tilt + (stunned ? 0.16 * Math.sin(time * 18) : Math.sin(cycle * 1.76) * 0.032)
    this.spin = (this.spin + dt * (stunned ? 4 : 33 - 5 * this.type + charge * 9 + Math.sin(cycle) * 2)) % TAU
    for (let i = 0; i < this.pods.length; i++) {
      const { x, y, z, radius, sign } = this.pods[i]
      rotorTransform
        .makeRotationY(this.spin * sign + i * 1.064)
        .scale(rotorScale.setScalar(radius))
        .setPosition(x, y, z)
      this.rotors.setMatrixAt(i, rotorTransform)
    }
    this.rotors.instanceMatrix.needsUpdate = true
    if (!this.rotors.boundingSphere) this.rotors.boundingSphere = new T.Sphere(V(), 1.05)
    const hit = flash > 0.42
    if (hit !== this.wasHit) {
      for (const [mesh, base] of this.surfaces) mesh.material = hit ? this.hit : base
      this.wasHit = hit
    }
    if (hit) {
      const pulse = (flash - 0.42) * 1.7
      this.hit.emissive.setRGB(0.74 * pulse, 0.18 * pulse, 0.033 * pulse)
    }
    const heartbeat = 0.5 + 0.5 * Math.sin(2 * cycle + 12 * charge)
    if (stunned) {
      this.lamps.color.copy(standby)
      this.beacon.material.color.copy(ice)
      this.pulse.material.color.copy(ice)
    } else if (p.relay) {
      this.lamps.color.setRGB(1.74, 1.64, 0.28)
      this.beacon.material.color.setRGB(2.76, 1.62, 0.01).lerp(chargeColor, charge * charge)
      this.pulse.material.color.setRGB(2, 1.23, 0.02)
    } else {
      this.lamps.color.setScalar(0.89 + 0.4 * heartbeat + 1.1 * charge)
      this.beacon.material.color.copy(alarm).lerp(chargeColor, charge * charge)
      this.pulse.material.color.copy(chargeColor)
    }
    this.beacon.material.opacity = stunned ? 0.38 + 0.55 * heartbeat : 0.63 + charge * 0.34
    this.beacon.scale.setScalar(0.97 + 1.24 * charge + 0.052 * heartbeat)
    this.pulse.scale.set(0.41 + charge * 1.65, 0.16 + charge * 0.132, 1)
    this.pulse.material.opacity = 0.41 + 0.53 * charge
  }
}
