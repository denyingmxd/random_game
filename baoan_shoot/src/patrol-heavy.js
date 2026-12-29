import { P, V } from './kit.js'
import { clamp, TAU } from './space.js'
import { Rig, M, C, both, link, pace, walk } from './patrol-rig.js'
import {
  profile,
  panel,
  shell,
  disc,
  mark,
  grille,
  core,
  cable,
  piston,
  hingeCap,
  warning,
  canister,
} from './patrol-forms.js'

// A two-legged industrial platform. The central pressure hull hangs below the
// trunnions. The two shoulder assemblies independently track and recoil.
const oxide = 0x993a29,
  rust = 0xbf4931,
  wine = 0x68291f,
  tan = 0xaca891,
  blue = 0x364654
const metal = 0x697581,
  black = C.black

function carrier(b) {
  panel(b, 0, 0, 0, 1.42, 0.471, 0.776, blue, M.metal)
  for (const s of both) {
    b.cyl(0.516 * s, -0.013, 0, 0.294, 0.294, 0.414, C.carbon, M.metal, 12, 0, P)
    b.cyl(0.726 * s, -0.013, 0, 0.206, 0.206, 0.112, C.steel, M.steel, 12, 0, P)
    panel(b, 0.333 * s, 0.075, -0.333, 0.488, 0.328, 0.308, oxide, M.paint, -s * 0.18, 0, -s * 0.11)
    b.box(0.345 * s, 0.086, -0.489, 0.219, 0.072, 0.034, C.black, M.rubber, -s * 0.18)
    b.box(0.345 * s, 0.089, -0.512, 0.179, 0.022, 0.029, C.hot, M.heat, -s * 0.18)
  }
  panel(b, 0, -0.026, -0.364, 0.414, 0.437, 0.327, C.graphite, M.armor)
  grille(b, 0, 0.014, -0.533, 0.272, 0.196, 4, Math.PI)
  warning(b, 0, -0.128, -0.535, 0.273, 0.048)
  b.cyl(0, 0.295, 0, 0.575, 0.48, 0.35, C.black, M.rubber, 14)
  for (let n = 0; n < 3; n++) b.cyl(0, 0.19 + 0.115 * n, 0, 0.566, 0.566, 0.049, metal, M.metal, 16)
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10
    b.box(0.547 * Math.sin(a), 0.3, 0.547 * Math.cos(a), 0.071, 0.285, 0.085, C.graphite, M.metal, a)
  }
}
function thigh(b, s) {
  b.cyl(0, -0.39, 0, 0.226, 0.188, 0.713, C.black, M.metal, 10)
  shell(
    b,
    0,
    -0.371,
    0,
    [
      [-0.372, 0.145, 0.176],
      [-0.284, 0.217, 0.244],
      [0.095, 0.259, 0.288],
      [0.241, 0.229, 0.265],
      [0.323, 0.171, 0.21],
    ],
    blue,
    M.metal,
    10,
    0.57
  )
  panel(b, -s * 0.044, -0.402, -0.224, 0.336, 0.583, 0.139, oxide, M.paint, 0, 0.139)
  b.local(0.223 * s, -0.398, -0.021, s * P, () => {
    profile(
      b,
      0,
      0,
      0,
      [
        [-0.209, -0.22],
        [-0.17, -0.322],
        [0.129, -0.289],
        [0.251, 0.109],
        [0.127, 0.286],
        [-0.154, 0.226],
        [-0.237, 0.132],
      ],
      0.142,
      oxide,
      M.paint
    )
    panel(b, 0, -0.031, 0.051, 0.332, 0.37, 0.095, metal, M.armor)
    grille(b, 0, -0.077, 0.103, 0.244, 0.168, 5)
    mark(b, 0, 0.078, 0.103, 0.231, 0.073, 'numbers', 0)
    warning(b, 0, -0.258, 0.076, 0.227, 0.058, 0)
  })
  hingeCap(b, s, 0.207, -0.039, 0.012, 0.251, tan)
  b.cyl(0, -0.842, 0, 0.218, 0.218, 0.415, C.graphite, M.metal, 12, 0, P)
  for (const i of both) {
    piston(b, [i * 0.144, -0.077, 0.222], [i * 0.122, -0.796, 0.138], 0.064, C.grey)
    b.box(i * 0.123, -0.349, -0.312, 0.051, 0.365, 0.039, C.graphite, M.metal, 0, 0.139)
    b.box(i * 0.123, -0.379, -0.335, 0.026, 0.177, 0.021, C.steel, M.steel, 0, 0.139)
  }
  cable(
    b,
    [
      [0.102 * s, -0.068, 0.17],
      [0.224 * s, -0.237, 0.296],
      [0.216 * s, -0.459, 0.317],
      [0.194 * s, -0.766, 0.115],
    ],
    0.034
  )
}
function shin(b, s) {
  b.box(0, -0.525, 0, 0.303, 0.923, 0.343, blue, M.metal)
  shell(
    b,
    0,
    -0.396,
    -0.005,
    [
      [-0.441, 0.168, 0.192],
      [-0.32, 0.204, 0.226],
      [-0.222, 0.229, 0.257],
      [0.185, 0.247, 0.252],
      [0.303, 0.161, 0.203],
    ],
    C.graphite,
    M.metal,
    12,
    0.52
  )
  hingeCap(b, s, 0.186, 0, 0.006, 0.211, rust)
  panel(b, 0, -0.36, -0.217, 0.424, 0.656, 0.206, oxide, M.paint, 0, -0.106)
  b.local(0.203 * s, -0.43, 0, s * P, () => {
    panel(b, 0, 0, 0, 0.483, 0.511, 0.115, oxide, M.paint)
    b.box(0, 0.061, 0.061, 0.281, 0.227, 0.032, C.grey, M.metal)
    mark(b, 0.028, 0.063, 0.081, 0.205, 0.113, 'spec', 0)
    b.box(0, -0.123, 0.064, 0.359, 0.083, 0.027, black, M.rubber)
    b.box(0, -0.123, 0.083, 0.219, 0.021, 0.016, C.hot, M.heat)
  })
  b.box(0, -0.373, -0.333, 0.272, 0.293, 0.024, C.carbon, M.rubber, 0, -0.106)
  grille(b, 0, -0.381, -0.353, 0.214, 0.244, 5, Math.PI, 0.102)
  warning(b, 0, -0.611, -0.301, 0.298, 0.089, Math.PI, 0.099)
  b.cyl(0, -0.87, 0, 0.192, 0.161, 0.281, C.carbon, M.metal, 10)
  for (let i = 0; i < 4; i++) b.cyl(0, -0.786 - i * 0.051, 0, 0.197, 0.197, 0.025, metal, M.steel, 10)
  for (const q of both) piston(b, [q * 0.118, -0.153, 0.211], [q * 0.109, -0.895, 0.143], 0.053)
  b.detail(() => {
    cable(
      b,
      [
        [s * 0.14, -0.057, 0.045],
        [s * 0.305, -0.242, 0.168],
        [s * 0.29, -0.507, 0.19],
        [s * 0.183, -0.704, 0.071],
      ],
      0.021,
      C.black
    )
    for (const q of both) disc(b, q * 0.157, -0.302, -0.352, 0.026, 0.012, C.steel, M.metal, 6)
  })
}
function pad(b, s) {
  panel(b, 0, -0.156, -0.045, 0.544, 0.235, 0.767, blue, M.metal)
  b.box(0, -0.267, -0.054, 0.571, 0.063, 0.812, C.black, M.rubber)
  panel(b, 0, -0.158, 0.246, 0.58, 0.232, 0.267, metal, M.armor)
  panel(b, 0, -0.088, -0.051, 0.417, 0.222, 0.497, C.graphite, M.metal)
  b.cyl(0, -0.015, 0, 0.146, 0.146, 0.51, C.carbon, M.metal, 12, 0, P)
  hingeCap(b, s, 0.266, -0.012, 0, 0.12, C.steel)
  for (const i of both) {
    panel(b, 0.159 * i, -0.188, -0.386, 0.295, 0.213, 0.365, oxide, M.paint, 0, -0.236)
    b.box(0.159 * i, -0.245, -0.509, 0.282, 0.095, 0.115, C.black, M.rubber)
    b.box(0.159 * i, -0.157, -0.566, 0.21, 0.037, 0.02, C.steel, M.steel, 0, -0.24)
    b.box(0.159 * i, -0.08, -0.358, 0.124, 0.041, 0.202, C.carbon, M.metal, 0, -0.236)
    warning(b, 0.159 * i, -0.088, -0.424, 0.162, 0.088, 0, -P - 0.236)
  }
  for (let n = 0; n < 7; n++) b.box(0, -0.301, -0.433 + n * 0.116, 0.583, 0.04, 0.077, C.rubber, M.rubber)
}
function strut(b) {
  b.cyl(0, -0.38, 0, 0.074, 0.074, 0.73, C.black, M.rubber, 10)
  b.cyl(0, -0.38, 0, 0.078, 0.078, 0.451, C.grey, M.metal, 10)
  b.cyl(0, -1.02, 0, 0.043, 0.043, 0.833, C.silver, M.steel, 12)
  for (const h of [-0.074, -0.691, -1.352]) {
    b.cyl(0, h, 0, 0.092, 0.092, 0.101, C.carbon, M.metal, 10)
    b.cyl(0, h, 0, 0.096, 0.096, 0.027, oxide, M.paint, 10)
  }
  for (const h of [0, -1.44]) b.cyl(0, h, 0, 0.089, 0.089, 0.182, C.grey, M.metal, 10, 0, P)
}
function cockpit(b) {
  // The brow and two cut cheek panels surround a single smoked optical array.
  panel(b, 0, 0.009, 0.028, 0.906, 0.501, 0.865, black, M.armor)
  panel(b, 0, 0.156, 0.049, 0.976, 0.254, 0.917, rust, M.paint, 0, -0.098)
  panel(b, 0, 0.224, 0.075, 0.757, 0.177, 0.611, oxide, M.paint)
  panel(b, 0, 0.112, -0.373, 0.961, 0.163, 0.338, wine, M.metal, 0, -0.256)
  panel(b, 0, -0.003, -0.405, 0.875, 0.19, 0.218, 0x132334, M.glass, 0, -0.12)
  b.box(0, 0.061, -0.527, 0.696, 0.026, 0.013, C.steel, M.steel, 0, -0.116)
  b.box(0, -0.031, -0.518, 0.661, 0.057, 0.017, C.black, M.rubber)
  b.box(0, -0.027, -0.532, 0.537, 0.019, 0.014, C.hot, M.core)
  disc(b, -0.15, -0.021, -0.539, 0.088, 0.06, C.carbon, M.metal)
  disc(b, -0.15, -0.021, -0.573, 0.061, 0.027, C.hot, M.core)
  disc(b, -0.15, -0.021, -0.593, 0.023, 0.014, 0xffcd7f, M.core)
  grille(b, 0, -0.163, -0.42, 0.371, 0.114, 4, Math.PI)
  for (const s of both) {
    panel(b, 0.334 * s, -0.163, -0.349, 0.252, 0.204, 0.273, oxide, M.paint, s * -0.192, 0.117, s * 0.188)
    b.box(0.334 * s, -0.146, -0.501, 0.114, 0.042, 0.038, C.black, M.rubber)
    b.box(0.334 * s, -0.144, -0.523, 0.091, 0.021, 0.012, C.hot, M.heat)
    b.box(s * 0.262, 0.312, 0.071, 0.074, 0.035, 0.478, metal, M.metal)
    b.cyl(0.426 * s, 0.268, 0.288, 0.045, 0.067, 0.11, C.graphite, M.metal, 8)
    b.rod([s * 0.426, 0.301, 0.288], [s * 0.462, 0.524, 0.304], 0.018, C.black, M.rubber, 7, 0.032)
    b.rod([s * 0.46, 0.508, 0.303], [s * 0.465, 0.545, 0.306], 0.019, C.hot, M.lamp, 8)
    hingeCap(b, s, 0.448, -0.026, 0.051, 0.169, rust)
    b.detail(() => {
      for (let i = 0; i < 4; i++)
        b.box(0.155 * s, 0.311, -0.074 + 0.082 * i, 0.151, 0.012, 0.027, C.black, M.rubber)
    })
  }
}
function hull(b) {
  shell(
    b,
    0,
    0,
    0.01,
    [
      [-0.578, 0.431, 0.377],
      [-0.496, 0.612, 0.411],
      [-0.257, 0.799, 0.493],
      [0.232, 0.881, 0.552],
      [0.662, 0.755, 0.523],
      [0.855, 0.65, 0.446],
      [0.939, 0.47, 0.373],
    ],
    blue,
    M.metal,
    12,
    0.49
  )
  // Armoured chest and inset turbine inlet. Thick black rebates give a sense
  // of depth at street scale, even when the reticle is covering the center.
  panel(b, 0, 0.004, -0.446, 1.232, 1.049, 0.337, wine, M.paint)
  disc(b, 0, 0, -0.529, 0.505, 0.18, black, M.rubber, 20)
  disc(b, 0, 0, -0.558, 0.459, 0.194, metal, M.metal, 20)
  disc(b, 0, 0, -0.628, 0.416, 0.071, C.black, M.rubber, 20)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12
    disc(b, 0.433 * Math.cos(a), 0.433 * Math.sin(a), -0.66, 0.018, 0.023, C.carbon, M.metal, 6)
    if (i % 2 === 0)
      b.box(0.469 * Math.cos(a), 0.469 * Math.sin(a), -0.61, 0.038, 0.091, 0.031, C.steel, M.metal, 0, 0, a)
  }
  panel(b, 0, 0.57, -0.454, 0.729, 0.237, 0.268, oxide, M.paint, 0, -0.196)
  mark(b, 0, 0.57, -0.594, 0.327, 0.136, 'boss', Math.PI, 0.198)
  b.box(0, -0.412, -0.541, 0.484, 0.102, 0.035, black, M.rubber)
  panel(b, 0, 0.421, 0.481, 1.11, 1.088, 0.347, C.graphite, M.armor)
  panel(b, 0, 0.211, 0.631, 0.742, 0.81, 0.112, oxide, M.paint)
  grille(b, 0, 0.254, 0.699, 0.551, 0.398, 8)
  mark(b, 0, -0.04, 0.696, 0.376, 0.146, 'boss', 0)
  for (const s of both) {
    // The shoulder bearings are separate from the weapon slides.
    b.cyl(s * 0.692, 0.724, 0.061, 0.382, 0.382, 0.519, C.carbon, M.metal, 16, 0, P)
    b.cyl(s * 0.745, 0.724, 0.061, 0.341, 0.341, 0.354, C.grey, M.metal, 16, 0, P)
    panel(b, s * 0.665, 0.32, 0.012, 0.516, 0.817, 0.918, oxide, M.paint, 0, 0, -s * 0.13)
    grille(b, s * 0.729, 0.202, -0.459, 0.223, 0.372, 6, Math.PI)
    panel(b, s * 0.716, -0.13, -0.034, 0.268, 0.343, 0.673, blue, M.armor, -s * 0.14)
    panel(b, s * 0.661, -0.281, -0.166, 0.288, 0.26, 0.615, oxide, M.paint, s * 0.12, 0.18, s * 0.19)
    b.box(s * 0.71, -0.301, -0.505, 0.104, 0.047, 0.031, C.hot, M.lamp)
    panel(b, 0.492 * s, 0.168, 0.562, 0.38, 0.839, 0.521, black, M.rubber)
    canister(b, 0.54 * s, 0.207, 0.732, 0.758, 0.149, oxide)
    grille(b, 0.803 * s, 0.05, 0.315, 0.312, 0.252, 4, s * P)
    cable(
      b,
      [
        [0.373 * s, -0.262, -0.242],
        [0.681 * s, -0.473, -0.223],
        [0.861 * s, -0.39, 0.028],
        [0.797 * s, 0.056, 0.249],
      ],
      0.054
    )
    cable(
      b,
      [
        [0.659 * s, 0.223, 0.461],
        [0.772 * s, 0.084, 0.585],
        [0.603 * s, -0.149, 0.712],
        [0.393 * s, -0.206, 0.436],
      ],
      0.048
    )
    b.detail(() => {
      for (let n = 0; n < 3; n++)
        b.box(0.895 * s, 0.191 + n * 0.091, 0.067, 0.039, 0.039, 0.314, C.steel, M.metal)
      cable(
        b,
        [
          [0.685 * s, 0.048, -0.269],
          [0.808 * s, -0.187, -0.27],
          [0.883 * s, -0.231, 0.067],
          [0.77 * s, 0.183, 0.365],
        ],
        0.018,
        C.warning,
        M.paint
      )
      for (let i = 0; i < 3; i++)
        piston(b, [0.418 * s, -0.526, i * 0.155 - 0.137], [0.673 * s, -0.164, i * 0.17 - 0.151], 0.043)
    })
  }
}
function turbine(b) {
  for (let n = 0; n < 10; n++) {
    const a = (n * TAU) / 10
    b.local(
      0.303 * Math.cos(a),
      0.303 * Math.sin(a),
      -0.033,
      0,
      () => {
        b.box(0, 0, 0, 0.176, 0.094, 0.042, C.grey, M.metal, 0, 0, 0.331)
        b.box(0.011, 0.006, -0.023, 0.126, 0.025, 0.009, 0xff471a, M.vent, 0, 0, 0.331)
      },
      0,
      a
    )
  }
  b.ring(0, 0, -0.039, 0.215, 0.024, C.silver, M.metal, 0, 0, 22)
  b.ring(0, 0, -0.037, 0.254, 0.013, C.hot, M.core, 0, 0, 22)
  disc(b, 0, 0, -0.028, 0.201, 0.047, black, M.rubber, 20)
  disc(b, 0, 0, -0.055, 0.177, 0.027, C.hot, M.core, 20)
  disc(b, 0, 0, -0.074, 0.109, 0.033, 0xffac48, M.core, 18)
}
function vane(b, s) {
  panel(b, 0, 0, 0, 0.358, 0.71, 0.149, rust, M.paint, s * -0.113, 0.06, -s * 0.151)
  b.box(0, 0.051, -0.091, 0.222, 0.283, 0.054, black, M.rubber, s * -0.118, 0.071, -s * 0.151)
  for (let i = 0; i < 4; i++)
    b.box(
      -s * 0.018,
      -0.049 + i * 0.059,
      -0.12,
      0.18,
      0.026,
      0.028,
      i % 2 ? C.steel : C.hot,
      i % 2 ? M.metal : M.vent,
      0,
      -0.073,
      -s * 0.146
    )
  warning(b, -0.024 * s, -0.203, -0.086, 0.173, 0.054, Math.PI + s * -0.113, -0.063, s * 0.151)
}
function launcher(b, s) {
  // Split breech, external sight, rotary barrel cage and lifting lugs.
  panel(b, 0, 0.008, 0.06, 0.856, 0.831, 1.256, blue, M.metal, 0, 0.046)
  panel(b, 0, 0.181, 0.127, 0.922, 0.612, 1.286, oxide, M.paint, 0, 0.036)
  panel(b, 0, 0.425, 0.089, 0.661, 0.249, 0.951, rust, M.paint)
  panel(b, 0.291 * s, 0.094, 0.064, 0.407, 0.729, 1.128, oxide, M.paint)
  panel(b, 0.432 * s, 0.166, 0.115, 0.196, 0.452, 0.914, black, M.metal)
  b.local(0.524 * s, 0.194, 0.103, s * P, () => {
    panel(b, 0, 0, 0, 0.741, 0.357, 0.073, rust, M.paint)
    mark(b, 0, 0.019, 0.041, 0.384, 0.156, 'boss', 0)
    for (const i of both) {
      b.box(0.268 * i, -0.036, 0.039, 0.029, 0.222, 0.023, C.grey, M.metal)
      for (const d of both) disc(b, 0.268 * i, 0.084 * d - 0.033, 0.06, 0.018, 0.018, C.black, M.rubber, 6)
    }
  })
  b.box(0.419 * s, -0.131, -0.092, 0.201, 0.091, 0.464, C.black, M.rubber)
  b.box(0.519 * s, -0.127, -0.092, 0.032, 0.029, 0.379, 0xff6529, M.vent)
  panel(b, 0, -0.348, 0.187, 0.669, 0.276, 0.869, C.graphite, M.metal)
  panel(b, 0, 0.011, -0.477, 0.806, 0.748, 0.288, C.carbon, M.metal)
  panel(b, 0, 0.021, -0.572, 0.713, 0.707, 0.168, metal, M.paint)
  disc(b, 0, 0, -0.592, 0.354, 0.221, black, M.rubber, 16)
  disc(b, 0, 0, -0.669, 0.327, 0.099, oxide, M.metal, 16)
  disc(b, 0, 0, -0.719, 0.295, 0.102, C.grey, M.metal, 16)
  disc(b, 0, 0, -0.762, 0.265, 0.085, C.black, M.metal, 16)
  for (const q of both) {
    b.box(q * 0.204, 0.543, 0.21, 0.091, 0.073, 0.518, C.graphite, M.metal)
    b.box(q * 0.204, 0.58, 0.24, 0.043, 0.019, 0.258, C.steel, M.steel)
    panel(b, 0.317 * q, 0.318, -0.515, 0.147, 0.178, 0.159, wine, M.paint)
    disc(b, 0.317 * q, 0.334, -0.609, 0.049, 0.039, black, M.rubber, 10)
    disc(b, 0.317 * q, 0.334, -0.634, 0.033, 0.023, C.hot, M.heat, 10)
    b.rod([q * 0.179, -0.315, -0.523], [q * 0.176, -0.319, -0.762], 0.039, C.steel, M.metal)
  }
  panel(b, 0, 0.375, -0.455, 0.351, 0.156, 0.329, C.graphite, M.paint)
  warning(b, 0, 0.379, -0.623, 0.292, 0.087)
  grille(b, 0, 0.163, 0.786, 0.544, 0.302, 6)
  mark(b, 0, -0.049, 0.775, 0.308, 0.092, 'hot', 0)
  hingeCap(b, s, 0.451, -0.211, 0.319, 0.159, tan)
  for (let k = 0; k < 3; k++) {
    b.box(s * 0.427, -0.261, -0.219 + 0.115 * k, 0.097, 0.149, 0.074, C.grey, M.metal)
    b.box(s * 0.476, -0.278, -0.22 + 0.115 * k, 0.016, 0.056, 0.038, black, M.rubber)
  }
  cable(
    b,
    [
      [s * 0.242, -0.19, 0.513],
      [s * 0.418, -0.466, 0.485],
      [s * 0.378, -0.529, 0.167],
      [s * 0.249, -0.318, -0.091],
    ],
    0.043
  )
  b.detail(() => {
    cable(
      b,
      [
        [s * 0.221, -0.244, 0.577],
        [s * 0.314, -0.535, 0.533],
        [s * 0.251, -0.588, 0.224],
        [s * 0.122, -0.331, -0.091],
      ],
      0.022,
      C.warning,
      M.rubber
    )
    for (let k = 0; k < 3; k++)
      b.box(0.114 * s, 0.554, -0.313 + k * 0.093, 0.213, 0.021, 0.045, C.black, M.rubber)
  })
}
function barrels(b) {
  disc(b, 0, 0, -0.132, 0.128, 0.324, C.graphite, M.metal)
  for (let i = 0; i < 4; i++) {
    const a = i * P,
      x = 0.159 * Math.cos(a),
      y = 0.159 * Math.sin(a)
    disc(b, x, y, -0.288, 0.079, 0.575, C.carbon, M.metal, 10)
    disc(b, x, y, -0.179, 0.089, 0.191, C.steel, M.steel, 10)
    disc(b, x, y, -0.393, 0.085, 0.14, metal, M.metal, 10)
    disc(b, x, y, -0.544, 0.087, 0.133, C.grey, M.metal, 10)
    disc(b, x, y, -0.607, 0.071, 0.027, black, M.rubber, 10)
    disc(b, x, y, -0.623, 0.044, 0.011, C.hot, M.heat, 10)
    b.box(x * 1.47, y * 1.47, -0.392, 0.017, 0.029, 0.168, C.hot, M.heat, 0, 0, a)
  }
  for (const z of [-0.064, -0.291, -0.504]) {
    disc(b, 0, 0, z, 0.265, 0.062, C.graphite, M.metal, 16)
    disc(b, 0, 0, z + 0.016, 0.269, 0.022, oxide, M.paint, 16)
  }
  disc(b, 0, 0, -0.556, 0.071, 0.085, C.steel, M.metal, 10)
  disc(b, 0, 0, -0.602, 0.053, 0.023, C.hot, M.heat, 10)
}
function radiator(b) {
  panel(b, 0, 0, 0, 0.439, 0.252, 0.693, C.graphite, M.metal)
  for (let i = 0; i < 6; i++) {
    b.box(0, 0.077, -0.266 + i * 0.108, 0.399, 0.148, 0.044, oxide, M.paint, 0, -0.19)
    b.box(0, 0.088, -0.3 + i * 0.108, 0.299, 0.096, 0.015, 0xff7328, M.vent, 0, -0.19)
  }
  warning(b, 0, 0.026, 0.346, 0.337, 0.092, 0)
}
export function makeHeavy() {
  const r = new Rig(5, 0.053, 3.61, 2.12)
  r.part('base', null, 0, 1.725, 0, carrier)
  r.part('hull', null, 0, 2.56, 0, hull)
  r.part('head', 'hull', 0, 1.12, -0.067, cockpit)
  r.part('iris', 'hull', 0, 0, -0.644, turbine)
  for (const s of both) {
    r.part('vane' + s, 'hull', 0.525 * s, 0.012, -0.539, (b) => vane(b, s))
    r.part('gun' + s, null, 1.015 * s, 3.35, 0, (b) => launcher(b, s))
    r.part('rotor' + s, 'gun' + s, 0, 0, -0.708, barrels)
    r.part('radiator' + s, 'gun' + s, 0, 0.344, 0.699, radiator)
    r.part('thigh' + s, null, 0, 0, 0, (b) => thigh(b, s))
    r.part('shin' + s, null, 0, 0, 0, (b) => shin(b, s))
    r.part('foot' + s, null, 0, 0, 0, (b) => pad(b, s))
    r.part('drive' + s, null, 0, 0, 0, strut)
    r.light('rotor' + s, 0, 0, -0.639, 2.67, 1, s)
  }
  r.light('hull', 0, 0, -0.789, 2.22)
  r.light('head', -0.149, -0.023, -0.622, 0.831)
  return r.build([3.45, 3.126], 67)
}
const legs = {
  hip: 0.488,
  width: 0.596,
  L: 0.872,
  R: 1.038,
  ankle: 0.321,
  lift: 0.247,
  stagger: 0.183,
  knee: -1,
}
const start = V(),
  end = V()
export function animateHeavy(u, e, dt) {
  const { j, wave: t, kick, emp, charge, impact } = u
  const phase = u.stage
  const open = clamp(u.brace + 0.141 * phase, 0, 1)
  pace(u, dt, clamp(0.32 + u.speed * 0.119, 0.32, 0.663), 0.49)
  const noise = Math.sin(t * 43) * emp
  const h = -0.275 * emp - 0.139 * u.brace + 0.061 * u.bob + 0.014 * Math.cos(t * 2.24) - 0.038 * impact
  const x = -0.102 * u.sway + 0.016 * noise
  j.base.position.set(x, 1.725 + h, 0.019 + 0.171 * emp)
  j.base.rotation.set(0, -0.76 * u.footYaw - 0.041 * u.sway, 0.022 * u.sway, 'YXZ')
  walk(u, legs)
  j.hull.position.set(0.81 * x, 2.56 + h, 0.064 * kick + 0.067 * impact)
  j.hull.rotation.set(
    -0.139 * emp + 0.061 * kick + 0.046 * impact,
    0.04 * u.sway,
    0.018 * noise + 0.022 * u.sway - 0.036 * impact,
    'YXZ'
  )
  j.head.rotation.set(
    0.44 * u.head + 0.018 * Math.cos(t * 1.7) - 0.253 * emp,
    0.083 * Math.sin(t * 1.06) * (1 - charge),
    0.033 * noise,
    'YXZ'
  )
  u.spin = (u.spin + dt * (0.37 + phase * 0.23 + open * 2.67 + 3.2 * kick) * (1 - emp)) % TAU
  j.iris.rotation.z = u.spin
  for (const side of both) {
    const selected = (e.side || 1) === side
    const recoil = selected ? kick : 0,
      power = selected ? u.brace : 0
    const leaf = j['vane' + side],
      gun = j['gun' + side],
      rotor = j['rotor' + side]
    leaf.position.x = side * (0.525 + 0.131 * open)
    leaf.rotation.y = -side * (open * 0.482 + 0.072 * impact)
    gun.position.set(1.015 * side + 0.56 * x, 3.35 + h * 0.68 + 0.093 * power, 0.226 * recoil)
    gun.rotation.set(
      u.head - 0.46 * emp + 0.038 * recoil + 0.016 * noise - 0.052 * (1 - u.alert),
      side * 0.011,
      side * 0.022 * u.sway,
      'YXZ'
    )
    rotor.position.z = -0.708 + 0.124 * recoil
    const advance = dt * (0.21 + phase * 0.207 + power * 9.7 + recoil * 4.4) * (1 - emp)
    if (side < 0) rotor.rotation.z = -(u.leftSpin = (u.leftSpin + advance) % TAU)
    else rotor.rotation.z = u.rightSpin = (u.rightSpin + advance) % TAU
    j['radiator' + side].rotation.x = -0.098 - 0.433 * open - 0.214 * recoil - 0.194 * phase
    start.set(side * 0.762, -0.091, -0.132).applyMatrix4(j.base.matrix)
    end.copy(j['foot' + side].position)
    end.x += side * 0.245
    end.z -= 0.061
    link(j['drive' + side], start, end, 1.44, u.footYaw)
  }
}
