import { P, V } from './kit.js'
import { TAU, clamp } from './space.js'
import { Rig, M, C, both, hinge, link, pace, walk } from './patrol-rig.js'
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

const grey = 0x919c9c,
  bone = 0xc4c9be,
  red = 0xbe3d2a,
  black = 0x202936
function pelvis(b) {
  panel(b, 0, 0, 0, 0.374, 0.173, 0.244, C.graphite, M.metal)
  panel(b, 0, 0.013, -0.087, 0.275, 0.147, 0.132, black, M.paint)
  profile(
    b,
    0,
    -0.044,
    -0.147,
    [
      [-0.095, 0.045],
      [0.095, 0.045],
      [0.067, -0.057],
      [-0.067, -0.057],
    ],
    0.053,
    grey
  )
  b.cyl(0, 0.111, 0, 0.122, 0.149, 0.119, C.black, M.rubber, 10)
  for (let n = 0; n < 3; n++)
    b.cyl(0, 0.093 + 0.029 * n, 0, 0.149 - 0.011 * n, 0.149 - 0.011 * n, 0.018, C.steel, M.steel, 10)
  for (const s of both) {
    b.box(s * 0.143, 0.042, -0.125, 0.04, 0.049, 0.023, C.steel, M.metal)
    b.box(s * 0.144, 0.042, -0.138, 0.023, 0.015, 0.007, C.hot, M.heat)
  }
}
function thigh(b, s) {
  hingeCap(b, s, 0.07, -0.019, 0, 0.094, C.steel)
  b.cyl(0, -0.218, 0, 0.087, 0.067, 0.362, C.carbon, M.metal, 10)
  piston(b, [0, -0.06, 0.075], [0, -0.411, 0.069], 0.034)
  shell(
    b,
    0,
    0,
    -0.021,
    [
      [-0.363, 0.062, 0.043],
      [-0.34, 0.082, 0.085],
      [-0.191, 0.094, 0.09],
      [-0.119, 0.103, 0.082],
      [-0.087, 0.067, 0.061],
    ],
    grey,
    M.paint,
    10,
    0.45
  )
  panel(b, 0, -0.238, -0.095, 0.118, 0.204, 0.058, bone, M.paint, 0, 0.096)
  b.box(0, -0.269, -0.127, 0.052, 0.023, 0.01, C.carbon, M.rubber, 0, 0.096)
  b.local(0.091 * s, -0.205, -0.004, s * P, () => {
    panel(b, 0, 0, 0, 0.116, 0.201, 0.035, C.graphite, M.metal)
    b.box(0, 0.042, 0.017, 0.056, 0.07, 0.01, red, M.paint)
    b.box(0, -0.041, 0.021, 0.076, 0.037, 0.008, C.black, M.rubber)
    b.detail(() => {
      for (const i of both) b.box(i * 0.019, -0.041, 0.026, 0.006, 0.027, 0.006, C.steel, M.metal)
    })
  })
  b.cyl(0, -0.426, 0, 0.084, 0.084, 0.157, C.carbon, M.rubber, 10, 0, P)
}
function shin(b, s) {
  hingeCap(b, s, 0.081, -0.009, 0, 0.078, red)
  b.box(0, -0.247, 0, 0.124, 0.421, 0.135, black, M.metal)
  shell(
    b,
    0,
    0,
    -0.019,
    [
      [-0.393, 0.059, 0.078],
      [-0.347, 0.087, 0.089],
      [-0.129, 0.099, 0.099],
      [-0.086, 0.091, 0.076],
      [-0.07, 0.051, 0.061],
    ],
    C.graphite,
    M.metal,
    10,
    0.56
  )
  panel(b, 0, -0.036, -0.059, 0.155, 0.165, 0.093, grey, M.paint)
  profile(
    b,
    0,
    -0.021,
    -0.105,
    [
      [-0.046, -0.048],
      [0.047, -0.048],
      [0.052, 0.03],
      [0, 0.066],
      [-0.054, 0.03],
    ],
    0.019,
    red,
    M.paint
  )
  panel(b, 0.011 * s, -0.222, -0.101, 0.143, 0.255, 0.051, bone, M.paint, 0, -0.093)
  b.box(0.027 * s, -0.211, -0.13, 0.028, 0.182, 0.014, black, M.rubber, 0, -0.093)
  b.box(0.027 * s, -0.137, -0.141, 0.018, 0.044, 0.006, C.hot, M.heat, 0, -0.093)
  piston(b, [0, -0.096, 0.089], [0, -0.455, 0.056], 0.025, C.grey)
  for (let i = 0; i < 4; i++) b.cyl(0, -0.398 - i * 0.021, 0, 0.065, 0.065, 0.012, C.steel, M.metal, 9)
  b.detail(() => {
    cable(
      b,
      [
        [s * 0.065, -0.107, 0.001],
        [s * 0.09, -0.129, 0.064],
        [s * 0.07, -0.287, 0.115],
        [s * 0.041, -0.43, 0.061],
      ],
      0.012
    )
    for (const q of both) disc(b, 0.012 * s + q * 0.051, -0.308, -0.122, 0.008, 0.01, C.graphite, M.metal, 6)
  })
}
function boot(b, s) {
  b.cyl(0, 0, 0, 0.059, 0.059, 0.162, C.carbon, M.metal, 10, 0, P)
  shell(
    b,
    0,
    0,
    0,
    [
      [-0.129, 0.101, 0.156, 0, -0.052],
      [-0.108, 0.109, 0.178, 0, -0.052],
      [-0.073, 0.108, 0.168, 0, -0.054],
      [-0.051, 0.1, 0.164, 0, -0.053],
      [-0.013, 0.088, 0.111, 0, -0.011],
      [0.015, 0.066, 0.087],
    ],
    C.graphite,
    M.rubber,
    12,
    0.49
  )
  panel(b, 0, -0.052, -0.14, 0.197, 0.096, 0.163, grey, M.paint, 0, -0.194)
  b.box(0, -0.088, -0.199, 0.211, 0.045, 0.056, C.black, M.rubber)
  b.box(0, -0.05, 0.093, 0.196, 0.099, 0.078, C.carbon, M.rubber)
  for (let i = 0; i < 5; i++) b.box(0, -0.121, -0.179 + 0.067 * i, 0.207, 0.025, 0.048, C.black, M.rubber)
  b.cyl(0.089 * s, 0.003, 0, 0.041, 0.041, 0.021, C.steel, M.metal, 9, 0, P)
}
function trunk(b) {
  shell(
    b,
    0,
    0,
    0,
    [
      [-0.217, 0.139, 0.115],
      [-0.183, 0.193, 0.126],
      [-0.035, 0.231, 0.147],
      [0.077, 0.282, 0.17],
      [0.136, 0.308, 0.18],
      [0.197, 0.268, 0.147],
      [0.245, 0.159, 0.122],
      [0.249, 0.064, 0.074],
    ],
    black,
    M.metal,
    12,
    0.6
  )
  b.cyl(0, 0.263, 0, 0.086, 0.103, 0.128, C.black, M.rubber)
  b.cyl(0, 0.295, 0, 0.106, 0.106, 0.026, C.grey, M.metal, 10)
  panel(b, 0, 0.092, 0.151, 0.342, 0.297, 0.127, C.graphite, M.metal)
  grille(b, 0, 0.051, 0.219, 0.211, 0.179, 7)
  mark(b, 0, 0.181, 0.216, 0.139, 0.049, 'numbers', 0)
  for (const s of both) {
    panel(b, 0.204 * s, 0.146, -0.008, 0.247, 0.169, 0.287, grey, M.paint, 0, 0.118, -s * 0.217)
    b.cyl(0.307 * s, 0.133, 0, 0.105, 0.105, 0.145, C.black, M.rubber, 10, 0, P)
    b.local(0.139 * s, 0.062, -0.158, -s * 0.19, () => {
      profile(
        b,
        0,
        0,
        0,
        [
          [-0.112, 0.047],
          [-0.092, 0.126],
          [0.102, 0.085],
          [0.108, 0.009],
          [0.076, -0.056],
          [-0.071, -0.052],
        ],
        0.078,
        bone,
        M.paint,
        0,
        0,
        -0.37 * s
      )
      b.box(0.02 * s, 0.029, -0.042, 0.124, 0.047, 0.018, C.carbon, M.rubber, 0, 0, 0.21 * s)
      b.box(0.022 * s, 0.033, -0.055, 0.105, 0.012, 0.007, C.hot, M.heat, 0, 0, 0.21 * s)
    })
    panel(b, 0.128 * s, -0.099, -0.116, 0.139, 0.133, 0.093, C.grey, M.armor, -0.26 * s, 0, s * -0.232)
    for (let i = 0; i < 3; i++)
      b.box(
        0.132 * s,
        -0.061 - i * 0.031,
        -0.171,
        0.083,
        0.012,
        0.012,
        C.black,
        M.rubber,
        -0.26 * s,
        0,
        s * -0.19
      )
    canister(b, 0.207 * s, 0.021, 0.147, 0.307, 0.047, red)
    cable(
      b,
      [
        [0.219 * s, 0.172, 0.102],
        [0.156 * s, 0.199, 0.183],
        [0.115 * s, 0.185, 0.229],
        [0.061 * s, 0.172, 0.199],
      ],
      0.015,
      C.rubber
    )
    b.detail(() => {
      cable(
        b,
        [
          [0.236 * s, 0.087, -0.033],
          [0.24 * s, -0.044, 0.036],
          [0.192 * s, -0.16, 0],
          [0.125 * s, -0.201, -0.076],
        ],
        0.014,
        C.carbon
      )
      b.rod([0.146 * s, -0.206, -0.071], [0.197 * s, -0.046, -0.076], 0.013, C.steel, M.metal, 7)
    })
  }
  core(b, 0, 0, -0.195, 0.103)
}
function head(b) {
  panel(b, 0, 0, 0, 0.254, 0.25, 0.261, C.graphite, M.armor)
  panel(b, 0, 0.071, -0.014, 0.284, 0.107, 0.279, bone, M.paint, 0, -0.167)
  panel(b, 0, 0.018, -0.123, 0.263, 0.095, 0.066, C.black, M.rubber)
  b.box(0, 0.016, -0.161, 0.208, 0.031, 0.017, 0x400e12, M.glass)
  b.box(0, 0.017, -0.17, 0.193, 0.011, 0.007, C.hot, M.core)
  disc(b, 0.055, 0.017, -0.17, 0.025, 0.015, C.black, M.rubber, 10)
  disc(b, 0.055, 0.017, -0.182, 0.017, 0.01, 0xff8d43, M.core, 10)
  panel(b, 0, -0.068, -0.109, 0.171, 0.1, 0.078, C.carbon, M.metal)
  grille(b, 0, -0.067, -0.151, 0.096, 0.06, 3, Math.PI)
  for (const s of both) {
    hingeCap(b, s, 0.132, -0.016, 0.012, 0.056, red)
    b.box(s * 0.09, -0.062, -0.132, 0.03, 0.08, 0.046, grey, M.metal, 0, 0.07, -s * 0.32)
    b.box(s * 0.08, 0.12, 0.012, 0.023, 0.018, 0.131, C.grey, M.metal)
  }
  b.rod([-0.106, 0.082, 0.067], [-0.114, 0.232, 0.084], 0.011, C.black, M.rubber, 7, 0.017)
  b.rod([-0.114, 0.217, 0.081], [-0.114, 0.239, 0.084], 0.01, C.hot, M.lamp)
}
function upper(b, s) {
  hingeCap(b, s, 0.034, 0, 0, 0.091, red)
  b.cyl(0, -0.153, 0, 0.07, 0.059, 0.241, C.graphite, M.metal, 10)
  panel(b, 0, -0.112, 0, 0.146, 0.184, 0.172, C.grey, M.paint)
  panel(b, 0.048 * s, -0.056, 0, 0.121, 0.208, 0.225, red, M.paint, 0, 0, s * 0.14)
  b.box(0.086 * s, -0.04, -0.116, 0.054, 0.061, 0.008, C.carbon, M.armor)
  mark(b, 0.105 * s, -0.069, 0, 0.115, 0.055, 'hazard', s * P, 0, -s * 0.145)
  b.cyl(0, -0.27, 0, 0.077, 0.077, 0.144, C.black, M.metal, 12, 0, P)
}
function shieldMount(b) {
  b.box(0, -0.124, 0, 0.117, 0.247, 0.114, C.carbon, M.metal)
  panel(b, 0, -0.121, 0, 0.145, 0.177, 0.164, grey, M.paint)
  b.cyl(0, -0.265, 0, 0.057, 0.057, 0.099, C.steel, M.metal)
}
function barrier(b) {
  // The elbow drives the grip behind the protected spine. Two ceramic leaves
  // fold against it when the field collapses, uncovering the chest emitter.
  b.box(0, 0.066, 0.133, 0.081, 0.248, 0.049, C.black, M.rubber)
  for (const y of [-0.06, 0.186]) b.box(0, y, 0.075, 0.074, 0.033, 0.119, C.steel, M.metal)
  panel(b, 0, 0, 0, 0.296, 1.065, 0.117, C.graphite, M.metal)
  panel(b, 0.004, 0.02, -0.053, 0.257, 0.974, 0.05, red, M.paint)
  panel(b, -0.013, 0.022, -0.083, 0.209, 0.862, 0.018, black, M.armor)
  b.box(-0.102, -0.004, -0.099, 0.052, 0.724, 0.028, C.black, M.rubber)
  b.box(-0.102, -0.002, -0.115, 0.024, 0.679, 0.012, C.grey, M.metal)
  b.box(0.023, -0.052, -0.097, 0.037, 0.613, 0.016, C.grey, M.metal)
  for (const k of both) {
    b.box(0.002, k * 0.469, -0.081, 0.265, 0.039, 0.011, C.carbon, M.rubber)
    warning(b, 0.003, 0.469 * k, -0.091, 0.251, 0.033)
    for (let j = 0; j < 3; j++)
      disc(b, -0.092 + 0.092 * j, k * 0.417, -0.103, 0.011, 0.016, C.steel, M.metal, 6)
  }
  mark(b, 0.006, 0.287, -0.106, 0.148, 0.072, 'warning')
  for (const y of [-0.35, 0.32]) b.cyl(0.136, y, -0.074, 0.027, 0.027, 0.193, C.steel, M.metal, 9)
}
function shieldWing(b, end) {
  const w = 0.211
  panel(b, w * 0.5, 0, 0.038, w, 1.012, 0.075, C.black, M.rubber)
  panel(b, w * 0.5, 0.007, 0.013, w - 0.012, 0.945, 0.056, end ? grey : bone, M.paint)
  b.box(w * 0.5, 0.194, -0.022, w * 0.97, 0.137, 0.016, C.graphite, M.armor)
  b.box(w * 0.5, 0.196, -0.031, w * 0.91, 0.091, 0.013, 0x2d393d, M.glass)
  b.box(w * 0.5, 0.225, -0.04, w * 0.87, 0.012, 0.004, C.hot, M.shield)
  b.box(w * 0.5, 0.297, -0.022, w * 0.99, 0.047, 0.011, red, M.paint)
  b.box(w * 0.5, -0.309, -0.026, w * 0.98, 0.045, 0.028, black, M.armor)
  b.box(w * 0.5, -0.307, -0.041, w * 0.81, 0.014, 0.003, 0xff7630, M.shield)
  if (!end) {
    mark(b, w * 0.51, -0.034, -0.019, w * 0.79, 0.091, 'sentry')
    warning(b, w * 0.51, -0.223, -0.024, w * 0.93, 0.048)
  } else {
    b.box(w - 0.023, -0.071, -0.031, 0.035, 0.789, 0.036, C.carbon, M.metal)
    b.box(w - 0.023, -0.07, -0.053, 0.011, 0.651, 0.005, C.hot, M.shield)
    mark(b, w * 0.397, 0.044, -0.025, 0.093, 0.055, 'spec')
  }
  for (const s of both) {
    panel(b, w * 0.5, s * 0.431, -0.027, w * 0.95, 0.09, 0.03, C.grey, M.metal)
    for (const x of [0.04, w - 0.04]) disc(b, x, s * 0.432, -0.047, 0.014, 0.016, C.steel, M.steel, 6)
  }
}
function cannon(b) {
  hingeCap(b, 1, 0.071, 0, -0.035, 0.072, C.steel)
  panel(b, 0, 0.004, -0.168, 0.175, 0.169, 0.34, grey, M.metal)
  panel(b, 0, 0.041, -0.208, 0.183, 0.131, 0.253, bone, M.paint, 0, -0.087)
  b.box(0, 0.118, -0.192, 0.115, 0.039, 0.245, C.graphite, M.armor)
  b.box(0, 0.143, -0.224, 0.058, 0.026, 0.118, C.black, M.metal)
  disc(b, 0, 0.143, -0.284, 0.02, 0.015, C.hot, M.heat, 9)
  for (const s of both) {
    mark(b, 0.093 * s, 0.042, -0.171, 0.132, 0.054, 'spec', s * P)
    b.box(0.085 * s, -0.054, -0.206, 0.025, 0.029, 0.149, C.carbon, M.rubber)
    b.box(0.099 * s, -0.054, -0.206, 0.006, 0.013, 0.138, C.hot, M.heat)
  }
  disc(b, 0, 0, -0.336, 0.102, 0.087, C.graphite, M.metal)
  disc(b, 0, 0, -0.362, 0.09, 0.042, red, M.paint)
}
function tube(b) {
  disc(b, 0, 0, -0.136, 0.066, 0.297, C.black, M.metal)
  disc(b, 0, 0, -0.078, 0.079, 0.137, C.steel, M.metal)
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    b.box(0.066 * Math.cos(a), 0.066 * Math.sin(a), -0.187, 0.017, 0.022, 0.152, C.grey, M.metal, 0, 0, a)
    b.box(0.055 * Math.cos(a), 0.055 * Math.sin(a), -0.291, 0.011, 0.015, 0.074, C.hot, M.heat, 0, 0, a)
  }
  disc(b, 0, 0, -0.321, 0.072, 0.092, C.graphite, M.metal)
  disc(b, 0, 0, -0.367, 0.053, 0.018, C.black, M.rubber)
  disc(b, 0, 0, -0.376, 0.029, 0.006, C.hot, M.heat, 12)
  b.ring(0, 0, -0.369, 0.057, 0.004, C.hot, M.heat, 0, 0, 16)
}
export function makeSentry() {
  const form = new Rig(4, 0.012, 1.67, 1.03)
  form.part('base', null, 0, 0.98, 0, pelvis)
  form.part('chest', null, 0, 1.37, 0, trunk)
  form.part('head', 'chest', 0, 0.45, -0.052, head)
  form.part('shield', null, -0.405, 1.03, -0.435, barrier)
  form.part('gauge', 'shield', -0.102, -0.333, -0.124, (b) =>
    b.box(0, 0.336, 0, 0.024, 0.671, 0.007, C.hot, M.shield)
  )
  form.part('wing', 'shield', 0.136, 0, -0.094, (b) => shieldWing(b, false))
  form.part('tip', 'wing', 0.211, 0, 0.092, (b) => b.local(0, 0, -0.092, 0, () => shieldWing(b, true)))
  form.part('gun', null, 0.405, 1.285, 0, cannon)
  form.part('barrel', 'gun', 0, 0, -0.336, tube)
  form.part('fore', null, 0, 0, 0, shieldMount)
  for (const s of both) {
    form.part('upper' + s, null, 0, 0, 0, (b) => upper(b, s))
    form.part('thigh' + s, null, 0, 0, 0, (b) => thigh(b, s))
    form.part('shin' + s, null, 0, 0, 0, (b) => shin(b, s))
    form.part('foot' + s, null, 0, 0, 0, (b) => boot(b, s))
  }
  form.light('chest', 0, 0, -0.264, 0.84)
  form.light('head', 0.055, 0.017, -0.204, 0.35)
  form.light('barrel', 0, 0, -0.386, 1.27, 1)
  return form.build([1.58, 1.48], 37)
}
const stride = { hip: 0.153, width: 0.199, L: 0.435, R: 0.481, ankle: 0.134, lift: 0.136 }
const from = V(),
  to = V(),
  pole = V()
export function animateSentry(u, e, dt) {
  const { j, wave: t, kick, emp, charge, impact } = u
  pace(u, dt, clamp(0.145 + 0.054 * u.speed, 0.14, 0.343))
  const h = 0.019 * u.bob + 0.005 * Math.cos(t * 1.93) - 0.182 * emp - 0.039 * u.brace
  const turn = u.sway * 0.05,
    noise = emp * Math.cos(t * 39)
  j.base.position.set(-turn * 0.31, 0.977 + h, 0.021 + 0.068 * emp)
  j.base.rotation.set(0, -u.footYaw * 0.79 - turn * 0.81, -turn * 0.28, 'YXZ')
  walk(u, stride)
  j.chest.position.set(-turn * 0.31, 1.37 + h, 0.018 * kick + 0.028 * impact)
  j.chest.rotation.set(
    -0.056 - 0.19 * emp + 0.043 * kick + 0.088 * impact,
    -0.038 + turn,
    0.018 * noise + 0.017 * u.sway - 0.049 * impact,
    'YXZ'
  )
  j.chest.updateMatrix()
  j.head.rotation.set(
    0.67 * u.head + 0.018 * Math.sin(t * 2.41) - 0.45 * emp + 0.035 * noise,
    0.107 * Math.sin(t * 1.12) * (1 - charge) + 0.084 * impact,
    0.045 * noise,
    'YXZ'
  )
  const fold = u.fold
  j.shield.position.set(
    -0.405 - 0.048 * fold + 0.012 * u.sway,
    1.03 + h - 0.144 * fold + 0.012 * Math.cos(t * 2.1),
    -0.435 + 0.142 * fold + 0.062 * impact
  )
  j.shield.rotation.set(
    0.033 - 0.26 * fold + 0.13 * impact,
    0.04 + 0.58 * fold + 0.033 * u.sway,
    -0.043 - 0.112 * emp,
    'YXZ'
  )
  j.shield.updateMatrix()
  j.wing.rotation.y = 2.99 * fold
  j.tip.rotation.y = -2.93 * fold
  j.gauge.scale.y = Math.max(0.001, u.shield)
  j.gun.position.set(0.405, 1.285 + h * 0.65 + 0.025 * u.brace + 0.024 * kick, 0.041 * kick)
  j.gun.rotation.set(
    0.065 * kick + u.head - 0.49 * emp - 0.073 * (1 - u.alert) + 0.018 * noise,
    0.018 * u.sway,
    -0.081 * emp,
    'YXZ'
  )
  j.barrel.position.z = -0.336 + 0.066 * kick
  u.spin = (u.spin + dt * (0.11 + u.brace * 4.03 + 3.27 * kick) * (1 - emp)) % TAU
  j.barrel.rotation.z = -u.spin
  from.set(0.34, 0.16, 0).applyMatrix4(j.chest.matrix)
  link(j.upper1, from, j.gun.position, 0.27)
  from.set(-0.34, 0.16, 0).applyMatrix4(j.chest.matrix)
  to.set(0, 0.054, 0.139).applyMatrix4(j.shield.matrix)
  pole.set(-0.47, -0.9, 0.48)
  hinge(j['upper-1'], j.fore, from, to, pole, 0.27, 0.29)
}
