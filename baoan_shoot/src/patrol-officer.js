import { P, V, loft } from './kit.js'
import { sparseCloth } from './patrol-detail.js'
import { sewn } from './agent-parts.js'
import { clamp, TAU } from './space.js'
import { M, C, Rig, both, hinge, pace, walk, badges } from './patrol-rig.js'
import { panel, profile, disc, mark, cable } from './patrol-forms.js'

// Fictional Bay Patrol. A checker yoke, luminous blue identification and broad
// reflective lettering remain readable against both the street and the atrium.
const navy = 0x20334f,
  blue = 0x2d4766,
  ink = 0x111e32,
  hem = 0x435c78,
  trim = 0x1c2939
const ice = 0xbfe8ea,
  cyan = 0x62e4ed,
  lime = 0xd4ec87,
  glove = 0x202d39,
  leather = 0x19232d
function fabric(b, rows, seed, color = blue, folds = 0.95, n = 13) {
  b.mesh(sparseCloth(sewn(rows, seed, folds, n), n, 5), 0, 0, 0, color, badges.cloth)
}
function contour(b, rows, c, m = M.fabric, n = 17, power = 0.84) {
  b.mesh(sparseCloth(loft(rows, n, 'y', power, true), n, rows.length > 5 ? 2 : 1), 0, 0, 0, c, m)
}
function buckle(b, x, y, z, w = 0.034, h = 0.036) {
  b.box(x, y, z, w, h, 0.011, C.black, M.rubber)
  b.box(x, y, z + 0.006, w * 0.65, h * 0.51, 0.008, C.graphite, M.metal)
  b.box(x, y + 0.19 * h, z + 0.011, w * 0.55, 0.004, 0.003, C.steel, M.steel)
}
function pouch(b, x, y, z, w, h, d, yaw) {
  b.local(x, y, z, yaw, () => {
    panel(b, 0, 0, 0, w, h, d, trim, M.fabric)
    panel(b, 0, h * 0.228, 0.006, w + 0.005, h * 0.479, d + 0.006, navy, M.fabric)
    b.box(0, 0, d * 0.53 + 0.005, w * 0.35, h * 0.83, 0.009, ink, M.rubber)
    b.box(0, h * 0.029, d * 0.55 + 0.01, w * 0.74, 0.008, 0.007, C.graphite, M.metal)
    b.cyl(0, h * 0.152, d * 0.52 + 0.012, 0.005, 0.005, 0.009, C.steel, M.steel, 7, P)
  })
}
function belt(b) {
  fabric(
    b,
    [
      [-0.128, 0.049, 0.056, 0, 0.011],
      [-0.11, 0.122, 0.09, 0, 0.011],
      [-0.06, 0.169, 0.114, 0, 0.018],
      [0.013, 0.172, 0.128],
      [0.07, 0.156, 0.119],
    ],
    12,
    navy,
    0.51
  )
  contour(
    b,
    [
      [-0.003, 0.163, 0.124],
      [0.009, 0.177, 0.128],
      [0.054, 0.174, 0.127],
      [0.061, 0.154, 0.121],
    ],
    ink,
    M.rubber,
    19,
    0.76
  )
  contour(
    b,
    [
      [0.015, 0.177, 0.133],
      [0.036, 0.176, 0.131],
    ],
    trim,
    M.armor,
    19,
    0.75
  )
  panel(b, 0, 0.032, -0.131, 0.071, 0.049, 0.018, C.graphite, M.metal)
  b.box(0, 0.032, -0.142, 0.049, 0.021, 0.006, ink, M.rubber)
  pouch(b, -0.143, 0.003, -0.083, 0.081, 0.113, 0.061, -2.04)
  pouch(b, -0.157, 0.012, 0.065, 0.093, 0.098, 0.056, -1.15)
  pouch(b, 0.131, 0.003, 0.09, 0.096, 0.109, 0.056, 1.01)
  pouch(b, 0.017, 0.011, 0.129, 0.109, 0.084, 0.047, 0.06)
  b.ring(-0.074, -0.008, 0.131, 0.019, 0.0036, C.steel, M.metal, 0, 0, 12)
  for (const s of both) b.box(0.091 * s, 0.027, -0.119, 0.014, 0.061, 0.012, C.grey, M.metal, -s * 0.321)
  b.detail(() => {
    cable(
      b,
      [
        [-0.077, -0.019, 0.135],
        [-0.124, -0.098, 0.109],
        [-0.17, -0.073, 0.077],
        [-0.165, 0.019, 0.051],
      ],
      0.004,
      ink,
      M.rubber
    )
  })
}
function torso(b) {
  fabric(
    b,
    [
      [0.026, 0.145, 0.099],
      [0.059, 0.157, 0.113],
      [0.086, 0.171, 0.126],
      [0.101, 0.164, 0.113],
      [0.129, 0.157, 0.115],
      [0.218, 0.171, 0.111],
      [0.356, 0.187, 0.134],
      [0.446, 0.219, 0.134],
      [0.495, 0.216, 0.123],
      [0.53, 0.2, 0.09],
      [0.555, 0.142, 0.088],
      [0.577, 0.111, 0.076],
    ],
    29,
    blue,
    0.86,
    18
  )
  contour(
    b,
    [
      [0.1, 0.16, 0.123],
      [0.133, 0.178, 0.132],
      [0.232, 0.184, 0.139],
      [0.378, 0.203, 0.146],
      [0.461, 0.181, 0.141],
      [0.507, 0.146, 0.118],
      [0.523, 0.121, 0.111],
    ],
    trim,
    M.fabric,
    20,
    0.72
  )
  // Padded ballistic panels and a full-width reflective identification band.
  b.soft(0, 0.321, 0.114, 0.31, 0.306, 0.068, 0.018, ink, M.fabric)
  b.soft(0, 0.346, 0.149, 0.276, 0.225, 0.036, 0.013, navy, M.fabric)
  b.box(0, 0.397, 0.168, 0.259, 0.104, 0.01, ink, M.armor)
  mark(b, 0, 0.398, 0.174, 0.247, 0.092, 'patrol', 0)
  b.box(0, 0.322, 0.168, 0.286, 0.035, 0.012, ice, M.foil)
  mark(b, 0, 0.322, 0.175, 0.272, 0.029, 'tape', 0)
  b.box(0, 0.21, 0.151, 0.262, 0.025, 0.014, ice, M.beacon)
  for (let i = 0; i < 2; i++) b.box(0, 0.28 - 0.031 * i, 0.169, 0.245, 0.017, 0.012, trim, M.fabric)
  for (let i = -2; i <= 2; i++) b.box(i * 0.052, 0.267, 0.176, 0.012, 0.054, 0.007, ink, M.fabric)
  b.soft(0, 0.339, -0.134, 0.283, 0.257, 0.064, 0.013, ink, M.fabric)
  panel(b, 0, 0.404, -0.166, 0.188, 0.086, 0.018, navy, M.armor)
  mark(b, -0.015, 0.405, -0.177, 0.121, 0.057, 'chest')
  b.box(0.066, 0.406, -0.177, 0.018, 0.048, 0.009, cyan, M.blue)
  b.box(0, 0.344, -0.161, 0.281, 0.028, 0.023, ice, M.foil)
  mark(b, 0, 0.344, -0.174, 0.256, 0.021, 'tape')
  b.box(0, 0.296, -0.166, 0.241, 0.024, 0.014, ink, M.rubber)
  b.box(0.067, 0.298, -0.181, 0.06, 0.009, 0.008, C.grey, M.armor)
  for (const s of both) {
    // Padded shoulder bridge, bright textile edge binding and radio fasteners.
    b.local(
      0.135 * s,
      0.497,
      0,
      -0.068 * s,
      () => {
        b.soft(0, 0.009, 0, 0.079, 0.059, 0.231, 0.015, navy, M.fabric)
        b.box(0, 0.038, 0, 0.06, 0.009, 0.212, ice, M.foil)
        b.box(0, 0.033, -0.026, 0.022, 0.021, 0.168, lime, M.foil)
        b.box(0, -0.026, 0.112, 0.069, 0.091, 0.025, blue, M.fabric, 0, 0.196)
        b.box(0, -0.026, 0.124, 0.044, 0.083, 0.009, ice, M.foil, 0, 0.196)
        b.box(0, -0.043, -0.129, 0.064, 0.12, 0.033, navy, M.fabric, 0, -0.305)
        b.box(0, -0.036, -0.145, 0.032, 0.117, 0.014, ice, M.foil, 0, -0.29)
        buckle(b, 0, -0.073, 0.131, 0.054, 0.044)
        b.box(0, -0.081, -0.161, 0.058, 0.044, 0.026, C.black, M.rubber, 0, -0.244)
        b.box(0, -0.076, -0.177, 0.039, 0.011, 0.005, C.steel, M.metal, 0, -0.244)
      },
      0,
      -0.148 * s
    )
    for (let i = 0; i < 3; i++) b.box(0.177 * s, 0.289 - i * 0.041, 0, 0.029, 0.026, 0.193, ink, M.rubber)
    b.box(0.192 * s, 0.268, 0.016, 0.014, 0.107, 0.031, C.graphite, M.metal)
    b.box(0.192 * s, 0.322, 0, 0.021, 0.023, 0.164, ice, M.foil)
    b.box(0.153 * s, 0.334, 0.103, 0.025, 0.269, 0.033, navy, M.fabric, s * 0.48)
    b.box(0.161 * s, 0.319, 0.121, 0.02, 0.282, 0.017, ice, M.foil, s * 0.48)
    b.box(0.161 * s, 0.232, 0.128, 0.032, 0.024, 0.023, C.black, M.rubber, s * 0.48)
  }
  for (let n = -1; n <= 1; n++) pouch(b, 0.078 * n, 0.211, -0.161, 0.072, 0.124, 0.057, Math.PI)
  contour(
    b,
    [
      [0.507, 0.104, 0.099],
      [0.541, 0.117, 0.108],
      [0.582, 0.108, 0.104],
      [0.591, 0.088, 0.088],
    ],
    navy,
    M.fabric,
    19
  )
  b.cyl(0, 0.609, 0, 0.074, 0.086, 0.127, trim, M.fabric, 14)
  // Shoulder microphone, speaker slits and curled lead to the radio.
  panel(b, -0.103, 0.463, -0.153, 0.056, 0.075, 0.043, trim, M.rubber, -0.16, -0.31)
  b.box(-0.113, 0.477, -0.167, 0.032, 0.014, 0.016, cyan, M.beacon, -0.16, -0.31)
  for (let i = 0; i < 3; i++)
    b.box(-0.108, 0.437 + i * 0.008, -0.181 + i * 0.003, 0.039, 0.003, 0.007, C.grey, M.metal)
  b.local(-0.171, 0.377, 0.099, -0.45, () => {
    panel(b, 0, 0, 0, 0.067, 0.178, 0.063, ink, M.rubber)
    b.box(0, 0.038, 0.035, 0.049, 0.043, 0.009, C.graphite, M.armor)
    b.box(0, 0.045, 0.041, 0.041, 0.017, 0.007, C.black, M.rubber)
    b.box(0.004, 0.046, 0.046, 0.026, 0.006, 0.003, cyan, M.blue)
    b.box(0, -0.021, 0.034, 0.074, 0.031, 0.016, blue, M.fabric)
    b.cyl(0.012, 0.09, 0, 0.009, 0.011, 0.036, C.grey, M.metal, 8)
    b.cyl(-0.013, 0.109, 0, 0.008, 0.013, 0.052, C.rubber, M.rubber, 8)
    b.rod([-0.013, 0.131, 0], [-0.031, 0.294, 0.012], 0.0032, C.black, M.rubber, 7, 0.006)
    b.rod([-0.03, 0.291, 0.012], [-0.033, 0.308, 0.014], 0.004, C.grey, M.armor, 6)
  })
  cable(
    b,
    [
      [-0.09, 0.437, -0.183],
      [-0.156, 0.376, -0.165],
      [-0.187, 0.423, -0.091],
      [-0.188, 0.511, 0.022],
      [-0.17, 0.453, 0.118],
    ],
    0.0054,
    C.black,
    M.rubber,
    12
  )
  b.detail(() => {
    cable(
      b,
      [
        [0.106, 0.551, 0.046],
        [0.078, 0.553, 0.105],
        [-0.063, 0.551, 0.119],
        [-0.104, 0.55, 0.043],
      ],
      0.004,
      hem,
      M.fabric
    )
    for (let j = 0; j < 9; j++)
      b.cyl(
        -0.109 - 0.006 * j,
        0.408 - 0.0037 * j,
        -0.178 + 0.001 * j,
        0.008,
        0.008,
        0.004,
        trim,
        M.rubber,
        6,
        0.2,
        -0.91
      )
  })
}
function helmet(b) {
  contour(
    b,
    [
      [-0.127, 0.044, 0.049, 0, 0.004],
      [-0.106, 0.071, 0.076, 0, -0.017],
      [-0.066, 0.082, 0.098, 0, -0.013],
      [-0.016, 0.095, 0.111],
      [0.042, 0.094, 0.113],
      [0.093, 0.082, 0.094],
      [0.13, 0.03, 0.036],
    ],
    ink,
    M.fabric
  )
  contour(
    b,
    [
      [-0.108, 0.038, 0.033, 0, -0.06],
      [-0.091, 0.064, 0.046, 0, -0.068],
      [-0.042, 0.077, 0.059, 0, -0.073],
      [-0.014, 0.078, 0.048, 0, -0.074],
      [0.009, 0.046, 0.034, 0, -0.081],
    ],
    trim,
    M.fabric,
    16
  )
  for (let n = 0; n < 3; n++)
    b.box(0, -0.044 - 0.013 * n, -0.131 + n * 0.004, 0.042 - 0.004 * n, 0.003, 0.004, C.graphite, M.armor)
  b.soft(0, 0.016, -0.087, 0.191, 0.086, 0.066, 0.018, C.black, M.rubber)
  contour(
    b,
    [
      [-0.017, 0.064, 0.019, 0, -0.101],
      [-0.012, 0.079, 0.031, 0, -0.1],
      [0.014, 0.092, 0.039, 0, -0.102],
      [0.043, 0.089, 0.034, 0, -0.103],
      [0.052, 0.073, 0.026, 0, -0.103],
    ],
    0x16344b,
    M.glass,
    21
  )
  b.soft(0, -0.014, -0.126, 0.031, 0.022, 0.022, 0.007, C.black, M.rubber)
  cable(
    b,
    [
      [-0.087, 0.033, -0.113],
      [-0.047, 0.036, -0.134],
      [0, 0.036, -0.14],
      [0.047, 0.036, -0.134],
      [0.087, 0.033, -0.113],
    ],
    0.0017,
    0x93ccd5,
    M.steel
  )
  // Navy rain helmet with a bevelled brow, twin reflective seams and comms cups.
  contour(
    b,
    [
      [0.008, 0.101, 0.119, 0, 0.014],
      [0.026, 0.124, 0.142, 0, 0.001],
      [0.052, 0.132, 0.153],
      [0.059, 0.128, 0.151],
    ],
    C.black,
    M.rubber,
    24
  )
  contour(
    b,
    [
      [0.048, 0.129, 0.154],
      [0.066, 0.132, 0.153],
      [0.097, 0.127, 0.143, 0, 0.003],
      [0.13, 0.108, 0.123, 0, 0.008],
      [0.155, 0.078, 0.086, 0, 0.004],
      [0.173, 0.042, 0.047],
      [0.178, 0.001, 0.001],
    ],
    navy,
    M.paint,
    28
  )
  contour(
    b,
    [
      [0.061, 0.132, 0.155],
      [0.079, 0.131, 0.152],
    ],
    ice,
    M.foil,
    28
  )
  b.soft(0, 0.057, -0.127, 0.191, 0.013, 0.098, 0.006, ink, M.armor, 0, -0.08)
  panel(b, 0, 0.098, -0.144, 0.126, 0.049, 0.016, ink, M.armor, 0, -0.197)
  mark(b, 0, 0.099, -0.154, 0.113, 0.044, 'helmet', Math.PI, 0.197)
  panel(b, 0, 0.065, 0.139, 0.119, 0.06, 0.037, ink, M.armor, 0, 0.17)
  b.box(0, 0.071, 0.159, 0.083, 0.012, 0.006, cyan, M.beacon, 0, 0.17)
  b.box(0, 0.052, 0.156, 0.053, 0.007, 0.005, C.grey, M.metal, 0, 0.17)
  for (const s of both) {
    cable(
      b,
      [
        [s * 0.03, 0.113, -0.133],
        [s * 0.035, 0.154, -0.077],
        [s * 0.036, 0.175, 0],
        [s * 0.035, 0.158, 0.074],
        [s * 0.029, 0.096, 0.141],
      ],
      0.0047,
      ice,
      M.foil
    )
    b.local(s * 0.117, 0.025, 0.006, s * P, () => {
      b.soft(0, 0.023, 0.008, 0.123, 0.039, 0.022, 0.007, trim, M.armor)
      b.box(0, 0.027, 0.023, 0.096, 0.013, 0.006, cyan, M.beacon)
      b.soft(0, -0.051, 0.005, 0.092, 0.127, 0.052, 0.019, ink, M.rubber, 0, 0, s * 0.116)
      b.soft(0, -0.049, 0.023, 0.069, 0.091, 0.033, 0.012, blue, M.armor, 0, 0, s * 0.116)
      b.cyl(0, -0.046, 0.043, 0.023, 0.023, 0.009, C.carbon, M.metal, 10, P)
      b.box(0, -0.046, 0.049, 0.025, 0.009, 0.004, ice, M.foil)
      for (const i of both)
        b.rod([0.035 * i, 0.016, 0.021], [0.032 * i, -0.046, 0.039], 0.0035, C.steel, M.metal, 6)
    })
    cable(
      b,
      [
        [s * 0.122, 0.036, 0.04],
        [s * 0.106, 0.05, 0.095],
        [s * 0.058, 0.047, 0.14],
      ],
      0.004,
      C.black
    )
  }
  cable(
    b,
    [
      [-0.151, -0.046, -0.014],
      [-0.136, -0.067, -0.097],
      [-0.062, -0.069, -0.132],
      [-0.027, -0.068, -0.14],
    ],
    0.0039,
    black,
    M.rubber
  )
  b.ell(-0.027, -0.067, -0.139, 0.019, 0.009, 0.008, C.black, M.rubber)
}
const black = C.black

function thigh(b, s) {
  fabric(
    b,
    [
      [-0.454, 0.051, 0.061],
      [-0.418, 0.075, 0.078],
      [-0.383, 0.073, 0.079],
      [-0.302, 0.084, 0.092],
      [-0.226, 0.082, 0.096],
      [-0.14, 0.091, 0.103],
      [-0.047, 0.094, 0.11],
      [0.029, 0.077, 0.091],
      [0.056, 0.062, 0.069],
    ],
    39 + s,
    navy,
    1.22
  )
  b.local(s * 0.078, -0.216, 0.021, s * 1.44, () => {
    b.soft(0, 0, 0, 0.131, 0.176, 0.052, 0.011, blue, M.fabric)
    b.soft(0, 0.054, 0.016, 0.128, 0.059, 0.039, 0.008, navy, M.fabric, 0, -0.096)
    b.box(0, 0.029, 0.034, 0.106, 0.01, 0.006, ink, M.rubber)
    b.box(0.027, 0.038, 0.04, 0.022, 0.031, 0.007, hem, M.fabric)
  })
  if (s > 0) {
    contour(
      b,
      [
        [-0.24, 0.089, 0.114],
        [-0.213, 0.09, 0.114],
      ],
      ink,
      M.rubber,
      14
    )
    panel(b, 0.11, -0.169, -0.024, 0.057, 0.151, 0.095, ink, M.rubber, 0, 0.116)
    b.box(0.117, -0.125, -0.049, 0.043, 0.109, 0.043, black, M.armor, 0, 0.336)
    b.box(0.11, -0.203, -0.019, 0.063, 0.063, 0.077, C.graphite, M.metal)
  }
  cable(
    b,
    [
      [0.067 * s, -0.107, 0.069],
      [0.065 * s, -0.218, 0.073],
      [0.054 * s, -0.346, 0.065],
    ],
    0.0026,
    hem,
    M.fabric,
    6
  )
}
function calf(b, s) {
  fabric(
    b,
    [
      [-0.459, 0.046, 0.055],
      [-0.412, 0.057, 0.061],
      [-0.337, 0.064, 0.071],
      [-0.291, 0.059, 0.069, 0, 0.008],
      [-0.222, 0.067, 0.076, 0, 0.011],
      [-0.16, 0.072, 0.08, 0, 0.012],
      [-0.074, 0.066, 0.072],
      [-0.018, 0.069, 0.078],
      [0.035, 0.068, 0.068],
      [0.059, 0.032, 0.041],
    ],
    77 + s,
    navy,
    1.2
  )
  b.soft(0, -0.026, -0.061, 0.114, 0.132, 0.052, 0.018, ink, M.fabric)
  panel(b, 0, -0.024, -0.078, 0.091, 0.107, 0.037, C.graphite, M.rubber)
  for (const i of both)
    b.box(i * 0.029, -0.021, -0.097, 0.009, 0.047, 0.006, C.carbon, M.armor, 0, 0, -0.17 * i)
  contour(
    b,
    [
      [-0.12, 0.073, 0.08],
      [-0.093, 0.073, 0.078],
    ],
    trim,
    M.rubber,
    15
  )
  contour(
    b,
    [
      [-0.334, 0.066, 0.078],
      [-0.32, 0.066, 0.078],
    ],
    ice,
    M.foil,
    15
  )
}
function boot(b, s) {
  contour(
    b,
    [
      [-0.098, 0.065, 0.145, 0, -0.054],
      [-0.077, 0.069, 0.148, 0, -0.055],
      [-0.06, 0.068, 0.144, 0, -0.054],
      [-0.042, 0.067, 0.139, 0, -0.051],
      [-0.013, 0.065, 0.117, 0, -0.024],
      [0.013, 0.061, 0.082],
      [0.083, 0.065, 0.077],
      [0.1, 0.048, 0.057],
    ],
    leather,
    M.rubber,
    15,
    0.72
  )
  contour(
    b,
    [
      [-0.103, 0.066, 0.145, 0, -0.056],
      [-0.095, 0.073, 0.152, 0, -0.055],
      [-0.073, 0.071, 0.149, 0, -0.055],
    ],
    black,
    M.rubber,
    16,
    0.67
  )
  b.box(0, 0.041, 0.077, 0.018, 0.091, 0.013, C.carbon, M.armor)
  b.soft(0, -0.027, 0.078, 0.098, 0.087, 0.026, 0.009, trim, M.rubber)
  for (let i = 0; i < 5; i++) b.box(0, -0.101, -0.157 + i * 0.049, 0.122, 0.013, 0.037, black, M.rubber)
  b.detail(() => {
    for (let i = 0; i < 4; i++) {
      const y = i * 0.022,
        z = -0.095 + i * 0.005
      b.rod([-0.037, y, z], [0.037, y + 0.011, z], 0.0034, C.grey, M.fabric, 5)
      b.rod([0.037, y, z], [-0.037, y + 0.011, z], 0.0034, C.grey, M.fabric, 5)
    }
  })
}
function sleeve(b, s) {
  fabric(
    b,
    [
      [-0.348, 0.037, 0.047],
      [-0.319, 0.058, 0.065],
      [-0.289, 0.063, 0.074],
      [-0.244, 0.064, 0.071],
      [-0.189, 0.072, 0.074],
      [-0.122, 0.072, 0.081],
      [-0.034, 0.08, 0.089],
      [0.003, 0.079, 0.091],
      [0.032, 0.074, 0.079],
      [0.061, 0.052, 0.058],
      [0.076, 0.004, 0.005],
    ],
    31 + s,
    blue,
    1.18
  )
  contour(
    b,
    [
      [-0.212, 0.074, 0.08],
      [-0.189, 0.074, 0.082],
    ],
    ice,
    M.foil,
    16,
    0.87
  )
  b.local(0.065 * s, -0.095, 0.007, s * 1.345, () => {
    panel(b, 0, -0.009, 0.006, 0.112, 0.123, 0.036, navy, M.fabric)
    b.box(0, 0.029, 0.026, 0.092, 0.021, 0.006, trim, M.rubber)
    mark(b, 0, 0.026, 0.031, 0.089, 0.024, 'helmet', 0)
    b.box(0, -0.018, 0.028, 0.091, 0.061, 0.006, ink, M.armor)
    mark(b, 0, -0.019, 0.033, 0.086, 0.061, 'unit', 0)
    b.box(0, -0.057, 0.024, 0.063, 0.007, 0.007, cyan, M.foil)
  })
}
function cuff(b, s) {
  fabric(
    b,
    [
      [-0.298, 0.036, 0.039],
      [-0.272, 0.048, 0.051],
      [-0.232, 0.053, 0.055],
      [-0.199, 0.055, 0.059],
      [-0.154, 0.063, 0.071],
      [-0.117, 0.063, 0.066],
      [-0.058, 0.065, 0.077],
      [-0.009, 0.066, 0.072],
      [0.029, 0.048, 0.055],
      [0.048, 0.012, 0.017],
    ],
    18 + s,
    blue,
    1.33
  )
  b.cyl(0, -0.241, 0, 0.056, 0.056, 0.042, ink, M.rubber, 12)
  b.cyl(0, -0.234, 0, 0.057, 0.057, 0.012, ice, M.foil, 12)
  b.cyl(0, -0.274, 0, 0.049, 0.044, 0.052, glove, M.rubber, 12)
  b.ell(0, -0.294, 0, 0.043, 0.045, 0.045, glove, M.rubber)
  if (s < 0) {
    panel(b, -0.032, -0.252, 0.041, 0.046, 0.047, 0.018, C.grey, M.steel, -0.48)
    b.box(-0.036, -0.252, 0.05, 0.036, 0.035, 0.011, black, M.glass, -0.48)
  }
}
function hands(b) {
  b.ell(0.026, -0.076, -0.302, 0.033, 0.047, 0.049, glove, M.rubber, -0.21, 0.097)
  b.soft(0.043, -0.074, -0.302, 0.036, 0.066, 0.047, 0.009, trim, M.armor)
  for (let i = 0; i < 3; i++) {
    const y = -0.077 - i * 0.016
    b.rod([0.043, y, -0.317], [0.022, y, -0.351], 0.01, glove, M.rubber, 7)
    b.rod([0.024, y, -0.351], [-0.02, y, -0.354], 0.01, leather, M.rubber, 7)
  }
  cable(
    b,
    [
      [0.042, -0.062, -0.302],
      [0.032, -0.047, -0.361],
      [0.015, -0.049, -0.384],
      [0.004, -0.05, -0.375],
    ],
    0.009,
    glove,
    M.rubber,
    6
  )
  cable(
    b,
    [
      [-0.006, -0.086, -0.298],
      [-0.029, -0.062, -0.321],
      [-0.028, -0.037, -0.359],
    ],
    0.012,
    glove,
    M.rubber,
    6
  )
  b.ell(-0.038, -0.034, -0.535, 0.032, 0.034, 0.054, glove, M.rubber, -0.18, 0.31)
  panel(b, -0.059, -0.034, -0.532, 0.018, 0.052, 0.064, trim, M.armor, -0.13, 0.32, -0.18)
  for (let i = 0; i < 4; i++) {
    const z = -0.584 + i * 0.018
    cable(
      b,
      [
        [-0.042, -0.031, z],
        [-0.018, -0.049, z],
        [0.023, -0.048, z],
        [0.037, -0.026, z],
        [0.037, -0.014, z],
      ],
      0.0094,
      glove,
      M.rubber,
      6
    )
    b.box(-0.044, -0.037, z, 0.015, 0.015, 0.011, trim, M.armor)
  }
  cable(
    b,
    [
      [-0.047, -0.043, -0.516],
      [-0.053, -0.012, -0.531],
      [-0.041, 0.018, -0.552],
      [-0.02, 0.027, -0.569],
    ],
    0.011,
    glove,
    M.rubber,
    7
  )
}
function carbine(b) {
  // Receiver, tapered shoulder stock, magazine well and optical aiming tube.
  profile(
    b,
    0,
    0,
    0,
    [
      [-0.041, 0.018],
      [-0.214, 0.019],
      [-0.262, 0.004],
      [-0.258, -0.023],
      [-0.141, -0.032],
      [-0.052, -0.099],
      [-0.031, -0.092],
    ],
    0.046,
    C.graphite,
    M.armor,
    -P
  )
  b.soft(0, -0.042, -0.037, 0.056, 0.122, 0.019, 0.007, black, M.rubber)
  disc(b, 0, 0, -0.243, 0.018, 0.102, C.steel, M.metal, 10)
  panel(b, 0, 0, -0.389, 0.056, 0.057, 0.247, 0x43515c, M.metal)
  b.box(0, 0.031, -0.39, 0.035, 0.011, 0.241, black, M.armor)
  b.box(0, -0.037, -0.392, 0.046, 0.024, 0.181, trim, M.armor)
  b.box(0, -0.078, -0.332, 0.038, 0.101, 0.039, black, M.rubber, 0, -0.236)
  panel(b, 0, -0.108, -0.452, 0.038, 0.159, 0.064, trim, M.armor, 0, 0.152)
  b.box(0, -0.186, -0.464, 0.046, 0.016, 0.072, C.carbon, M.rubber, 0, 0.152)
  b.box(0, -0.174, -0.461, 0.046, 0.007, 0.068, cyan, M.foil, 0, 0.152)
  for (const s of both) {
    b.box(0.029 * s, 0.002, -0.381, 0.003, 0.016, 0.127, ink, M.rubber)
    b.box(0.032 * s, 0.002, -0.35, 0.002, 0.009, 0.061, C.steel, M.metal)
    b.box(0.03 * s, 0.018, -0.442, 0.004, 0.007, 0.081, cyan, M.foil)
    b.box(0.021 * s, -0.115, -0.468, 0.005, 0.097, 0.012, C.grey, M.metal, 0, 0.152)
    b.cyl(0.034 * s, -0.012, -0.309, 0.007, 0.007, 0.008, C.steel, M.steel, 8, 0, P)
  }
  // Low profile optic with a blue lens and lateral windage knobs.
  b.box(0, 0.045, -0.363, 0.054, 0.023, 0.093, C.graphite, M.armor)
  b.box(0, 0.061, -0.363, 0.034, 0.018, 0.057, black, M.armor)
  disc(b, 0, 0.088, -0.365, 0.036, 0.084, trim, M.metal)
  disc(b, 0, 0.088, -0.402, 0.039, 0.027, C.carbon, M.rubber)
  disc(b, 0, 0.088, -0.417, 0.031, 0.006, 0x197996, M.glass)
  disc(b, 0, 0.088, -0.321, 0.028, 0.006, 0x165673, M.glass)
  b.cyl(-0.038, 0.088, -0.371, 0.013, 0.013, 0.022, C.grey, M.metal, 10, 0, P)
  b.cyl(0, 0.121, -0.364, 0.013, 0.013, 0.017, C.carbon, M.armor, 10)
  disc(b, 0, 0, -0.678, 0.012, 0.427, C.graphite, M.metal)
  disc(b, 0, 0, -0.607, 0.038, 0.216, black, M.armor, 8)
  b.box(0, 0.034, -0.612, 0.026, 0.011, 0.189, C.grey, M.metal)
  for (const s of both) {
    for (let i = 0; i < 5; i++)
      b.box(0.035 * s, 0.004, -0.526 - i * 0.036, 0.006, 0.016, 0.019, 0x4b5660, M.metal)
    b.box(0.038 * s, -0.016, -0.642, 0.009, 0.009, 0.093, C.graphite, M.metal)
  }
  disc(b, 0, 0, -0.751, 0.018, 0.045, C.grey, M.metal)
  disc(b, 0, 0, -0.851, 0.024, 0.113, C.carbon, M.metal)
  for (let i = 0; i < 3; i++) disc(b, 0, 0, -0.811 - 0.019 * i, 0.026, 0.007, C.grey, M.metal, 10)
  disc(b, 0, 0, -0.91, 0.014, 0.005, black, M.rubber)
  b.box(0, 0.053, -0.682, 0.017, 0.032, 0.012, black, M.metal)
  b.detail(() => {
    for (let i = 0; i < 16; i++) b.box(0, 0.038, -0.515 - i * 0.012, 0.03, 0.007, 0.007, C.carbon, M.armor)
  })
  hands(b)
}
export function makeOfficer() {
  const r = new Rig(6, 0.0078, 1.49, 0.91)
  r.part('base', null, 0, 0.945, 0, belt)
  r.part('trunk', null, 0, 0.945, 0, torso)
  r.part('head', null, 0, 1.628, -0.039, helmet)
  r.part('weapon', null, 0.13, 1.445, 0, carbine)
  for (const s of both) {
    r.part('thigh' + s, null, 0, 0, 0, (b) => thigh(b, s))
    r.part('shin' + s, null, 0, 0, 0, (b) => calf(b, s))
    r.part('foot' + s, null, 0, 0, 0, (b) => boot(b, s))
    r.part('sleeve' + s, null, 0, 0, 0, (b) => sleeve(b, s))
    r.part('cuff' + s, null, 0, 0, 0, (b) => cuff(b, s))
  }
  r.light('weapon', 0, 0, -0.918, 0.82, 1)
  r.light('trunk', -0.113, 0.477, -0.2, 0.245, 2)
  return r.build([1.12, 1.23], 32)
}
const start = V(),
  end = V(),
  pole = V(),
  legs = { hip: 0.093, width: 0.123, L: 0.436, R: 0.444, ankle: 0.106, lift: 0.109, stagger: 0.097 }
export function animateOfficer(u, e, dt) {
  const { j, wave: t, kick, gait: k } = u
  const run = clamp((u.speed - 2.29) / 3.9, 0, 1)
  pace(u, dt, clamp(0.131 + 0.051 * u.speed, 0.134, 0.391), 0.5 - run * 0.162)
  const lift = u.bob * (0.017 + 0.013 * run)
  const y = 0.945 - 0.018 * k + lift
  const breathe = Math.sin(t * 2.36) * 0.0037
  const aim = Math.max(u.alert, Math.min(1, kick * 3.8))
  const x = -0.022 * Math.sin(u.step * TAU) * k
  j.base.position.set(x, y, 0.022)
  j.base.rotation.set(-0.011 - 0.036 * run, -0.082 - 0.73 * u.footYaw + 0.093 * u.sway, -0.023 * u.sway, 'YXZ')
  walk(u, legs)
  j.trunk.position.set(x, y + breathe, 0.021)
  j.trunk.rotation.set(
    -0.112 - 0.163 * run - 0.019 * aim + 0.105 * u.head,
    -0.223 - 0.134 * aim + 0.04 * u.sway,
    -0.051 * u.dx * k - 0.028 * u.sway + 0.015 * aim,
    'YXZ'
  )
  j.trunk.updateMatrix()
  j.head.position.set(0.016 + 0.026 * aim, 0.683 - 0.011 * aim, -0.034).applyMatrix4(j.trunk.matrix)
  j.head.rotation.set(
    -0.047 - 0.104 * run + 0.77 * u.head - 0.034 * u.bob,
    0.33 * Math.sin(t * 0.861) * (1 - aim),
    -0.114 * aim - 0.019 * u.dx * k,
    'YXZ'
  )
  const gun = j.weapon
  gun.position.set(0.13 + x, 0.5 + y - 0.034 * (1 - aim) + breathe + 0.016 * kick, 0.026 * kick)
  gun.rotation.set(
    u.head * aim - (0.293 + 0.126 * run) * (1 - aim) + 0.057 * kick + 0.012 * u.bob,
    0.185 * (1 - aim) + 0.023 * u.sway,
    0.192 * (1 - aim) + 0.033 * u.sway,
    'YXZ'
  )
  gun.updateMatrix()
  for (const s of both) {
    start.set(s * 0.204, 0.493, 0).applyMatrix4(j.trunk.matrix)
    if (s > 0) end.set(0.031, -0.088, -0.281)
    else end.set(-0.054, -0.058, -0.491)
    end.applyMatrix4(gun.matrix)
    pole.set(s * (s > 0 ? 0.66 : 0.42), -0.92, 0.19)
    hinge(j['sleeve' + s], j['cuff' + s], start, end, pole, 0.319, 0.292, 0, s > 0 ? -0.27 : -0.29)
  }
}
