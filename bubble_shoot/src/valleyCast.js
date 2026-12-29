// The valley animals face +Z. Their torso, blink, ornaments, feet and
// two arms are separate batches so a crowd can still be animated cheaply.
import { PI, TAU, p, group, box, ball, cyl, tube, rod, tor, star, curve } from './art.js'

const leftRight = [-1, 1],
  black = 0x261931,
  pink = 0xff7b6c,
  milk = 0xfff4d4,
  scarlet = 0xf82d25,
  jade = 0x16b69d,
  gold = 0xffb328,
  brown = 0x763737
function pupil(g, x, y, z, r, tilt = 0, iris = black) {
  const a = group(g, x, y, z)
  a.rotation.z = tilt
  ball(a, iris, 0, 0, 0, r * 0.87, r * 1.21, r * 0.491)
  ball(a, 0xffffff, -r * 0.287, r * 0.46, r * 0.425, r * 0.287, r * 0.317, r * 0.121, 10)
  ball(a, 0xffecb6, r * 0.312, -r * 0.48, r * 0.447, r * 0.127, r * 0.137, r * 0.061, 8)
}
function grin(g, y, z, w = 0.26) {
  curve(
    g,
    black,
    [
      [-w, y, z - 0.024],
      [0, y - 0.136, z],
      [w, y, z - 0.024],
    ],
    0.034,
    12,
    6
  )
}
function paw(g, c, x, y, z, s = 1) {
  ball(g, c, x, y, z, 0.313 * s, 0.322 * s, 0.328 * s, 13)
  for (let j = -1; j <= 1; j++)
    ball(g, milk, x + 0.151 * s * j, y + 0.072 * s, z + 0.261 * s, 0.066 * s, 0.1 * s, 0.096 * s, 9)
}

export function tanuki({ body, eyes, arms, legs, spin }) {
  const fur = 0xe2773b,
    mask = 0x662e37
  ball(body, fur, 0, -0.556, 0, 0.79, 0.722, 0.727)
  ball(body, milk, 0, -0.665, 0.366, 0.603, 0.512, 0.411)
  ball(body, fur, 0, 0.372, 0, 1.043, 0.856, 0.841, 20)
  ball(body, milk, 0, 0.178, 0.407, 0.919, 0.562, 0.531, 18)
  eyes.position.y = 0.466
  for (const [i, s] of leftRight.entries()) {
    const a = arms[i]
    a.position.set(0.719 * s, -0.501, 0.095)
    ball(a, mask, 0.152 * s, -0.176, 0.121, 0.268, 0.416, 0.295).rotation.z = s * 0.423
    paw(a, brown, s * 0.227, -0.267, 0.26, 0.891)
    box(legs, black, 0.405 * s, -1.209, 0.104, 0.542, 0.386, 0.726, 0.161, 2)
    ball(body, mask, 0.783 * s, 1.021, -0.02, 0.42, 0.455, 0.253).rotation.z = -s * 0.35
    ball(body, pink, 0.783 * s, 1.021, 0.136, 0.267, 0.271, 0.137)
    ball(body, mask, 0.511 * s, 0.436, 0.715, 0.486, 0.32, 0.193).rotation.z = s * 0.151
    pupil(eyes, 0.47 * s, 0.016, 0.897, 0.182, -s * 0.15)
    ball(body, pink, 0.678 * s, 0.17, 0.823, 0.144, 0.079, 0.051)
    ball(body, milk, 0.183 * s, 0.206, 0.892, 0.246, 0.188, 0.16)
    ball(body, milk, 0.427 * s, 0.838, 0.671, 0.183, 0.062, 0.073).rotation.z = s * 0.212
    for (let j = 0; j < 2; j++) {
      const side = group(body, s * (0.851 + 0.034 * j), 0.061 + j * 0.147, 0.561)
      side.rotation.z = s * (0.079 - j * 0.376)
      ball(side, fur, 0, 0, 0, 0.292, 0.137, 0.166, 10)
    }
  }
  ball(body, black, 0, 0.298, 1.061, 0.14, 0.087, 0.074)
  grin(body, 0.156, 1.034, 0.122)
  tor(body, jade, 0, -0.274, 0, 0.716, 0.142, true, 24, 8)
  ball(body, gold, 0, -0.359, 0.841, 0.167)
  box(body, black, 0, -0.38, 0.999, 0.113, 0.025, 0.017)
  // A large leaf instead of a helmet and a banded, animated tail.
  ball(body, 0x61c741, -0.036, 1.261, 0.031, 0.684, 0.118, 0.419).rotation.z = -0.217
  rod(body, 0x35824b, [-0.32, 1.212, 0.13], [0.054, 1.67, 0.045], 0.045, 0.026, 7)
  ball(body, p.lime, 0.221, 1.703, 0.079, 0.244, 0.088, 0.115).rotation.z = 0.34
  spin.position.set(-0.44, -0.761, -0.387)
  for (let k = 0; k < 6; k++) {
    const r = 0.299 + 0.117 * Math.sin(k * 0.665)
    ball(spin, k % 2 ? mask : fur, -0.173 * k, 0.163 * k, -0.194 * k, r, r, r, 11)
  }
}

export function lanternSprite({ body, eyes, arms, legs, spin }) {
  const red = 0xf92644
  ball(body, red, 0, 0.021, 0, 1.063, 1.101, 0.941, 20)
  for (const i of [-2, -1, 0, 1, 2]) {
    const r = Math.sqrt(1 - (i * 0.328) ** 2)
    const line = tor(body, i === 0 ? 0xfe7332 : 0xde2034, 0, i * 0.352, 0, 1.048 * r, 0.031, true, 24, 5)
    line.scale.y = 0.906
  }
  for (const s of leftRight) {
    cyl(body, black, 0, s * 0.982, 0, 0.591, 0.591, 0.211, 16)
    cyl(body, gold, 0, s * 0.882, 0, 0.692, 0.694, 0.097, 16)
    cyl(body, gold, 0, s * 1.098, 0, 0.534, 0.532, 0.063, 16)
    ball(body, milk, s * 0.411, 0.123, 0.86, 0.304, 0.384, 0.126).rotation.z = s * 0.19
    pupil(eyes, s * 0.402, 0.058, 0.982, 0.19, s * 0.054)
    ball(body, 0xffac68, s * 0.649, -0.194, 0.728, 0.168, 0.072, 0.058, 12)
    ball(body, black, s * 0.397, 0.446, 0.93, 0.34, 0.065, 0.075).rotation.z = s * 0.331
    ball(body, scarlet, s * 0.489, 0.538, 0.813, 0.131, 0.143, 0.096)
  }
  eyes.position.y = 0.089
  ball(body, black, 0, -0.273, 0.914, 0.182, 0.176, 0.059)
  ball(body, pink, 0, -0.357, 0.962, 0.111, 0.074, 0.031)
  tor(body, gold, 0, 1.232, 0, 0.226, 0.06, false, 16, 5)
  star(body, p.yellow, 0, 0.708, 0.822, 0.184)
  for (const [i, s] of leftRight.entries()) {
    const wing = arms[i]
    wing.position.set(s * 0.915, 0.051, -0.059)
    ball(wing, milk, 0.286 * s, 0.17, 0, 0.431, 0.248, 0.144).rotation.z = s * 0.472
    ball(wing, milk, 0.442 * s, 0.361, -0.031, 0.297, 0.274, 0.155)
    ball(wing, milk, 0.722 * s, 0.391, 0.039, 0.268, 0.129, 0.1).rotation.z = s * 0.394
    ball(wing, gold, 0.256 * s, 0.17, 0.141, 0.241, 0.064, 0.054).rotation.z = s * 0.45
    ball(legs, black, 0.287 * s, -1.227, 0, 0.198, 0.183, 0.207)
  }
  spin.position.y = -1.08
  for (let j = -1; j <= 1; j++) {
    cyl(spin, j === 0 ? red : gold, 0.125 * j, -0.344, 0, 0.044, 0.102, 0.524, 7).rotation.z = 0.247 * j
    ball(spin, 0xfea516, 0.176 * j, -0.626, 0, 0.096, 0.142, 0.085, 8)
  }
}
export function drummer({ body, eyes, arms, legs, spin }) {
  const indigo = 0x2d3263,
    blue = 0x1978cd
  ball(body, indigo, 0, -0.511, -0.031, 1.109, 0.699, 0.821)
  ball(body, milk, 0, 0.371, 0.016, 1.124, 0.927, 0.82, 20)
  eyes.position.y = 0.528
  for (const [i, s] of leftRight.entries()) {
    ball(body, black, 0.849 * s, 1.063, 0.039, 0.395, 0.394, 0.244)
    ball(body, 0xad5463, 0.863 * s, 1.046, 0.19, 0.229, 0.247, 0.146)
    ball(body, black, 0.45 * s, 0.496, 0.758, 0.33, 0.357, 0.148).rotation.z = s * 0.643
    pupil(eyes, 0.452 * s, 0, 0.91, 0.165, -s * 0.156, 0x392756)
    ball(body, scarlet, 0.452 * s, 0.754, 0.854, 0.29, 0.071, 0.067).rotation.z = s * 0.358
    ball(body, pink, 0.756 * s, 0.256, 0.662, 0.161, 0.09, 0.061)
    box(legs, indigo, s * 0.518, -1.123, 0.077, 0.695, 0.456, 0.896, 0.209, 2)
    box(legs, blue, s * 0.518, -1.279, 0.099, 0.715, 0.159, 0.918, 0.06)
    const arm = arms[i]
    arm.position.set(s * 0.865, -0.147, 0.124)
    ball(arm, blue, 0.203 * s, -0.184, 0.016, 0.421, 0.497, 0.429)
    ball(arm, indigo, 0.288 * s, -0.332, 0.43, 0.326, 0.354, 0.376)
    rod(arm, 0xef903e, [0.292 * s, -0.558, 0.276], [0.129 * s, 0.371, 1.183], 0.082, 0.071, 8)
    ball(arm, scarlet, 0.098 * s, 0.402, 1.214, 0.205)
    tor(arm, gold, 0.088 * s, 0.399, 1.217, 0.188, 0.03, true, 12, 6)
  }
  ball(body, milk, 0, 0.257, 0.863, 0.346, 0.212, 0.146)
  ball(body, black, 0, 0.325, 1.009, 0.145, 0.09, 0.059)
  grin(body, 0.191, 1.008, 0.135)
  ball(body, blue, 0, 1.159, 0.033, 0.861, 0.277, 0.729)
  tor(body, gold, 0, 1.089, 0.054, 0.762, 0.062, true, 24, 6)
  star(body, 0xffc628, 0, 1.17, 0.802, 0.209)
  spin.position.set(0, -0.607, 0.828)
  tube(spin, scarlet, 0, 0, 0, 0.756, 0.76)
  tube(spin, 0xffd990, 0, 0, 0.384, 0.684, 0.075)
  tor(spin, gold, 0, 0, 0.361, 0.735, 0.051)
  tor(spin, black, 0, 0, 0.428, 0.618, 0.034)
  for (let i = 0; i < 14; i++)
    ball(
      spin,
      gold,
      0.577 * Math.cos((TAU * i) / 14),
      0.577 * Math.sin((TAU * i) / 14),
      0.462,
      0.038,
      0.037,
      0.038,
      7
    )
  star(spin, scarlet, 0, 0, 0.456, 0.416)
}

export function dragon({ body, eyes, legs, arms, spin }) {
  const red = 0xf73221,
    flame = 0xff7824,
    mane = 0xab1f35,
    horn = 0xffcf57,
    chin = 0xffd67a
  // A broad vermilion head, a little serpentine belly and a curved tail.
  ball(body, red, 0, -0.579, -0.119, 0.962, 0.852, 0.83, 18)
  ball(body, chin, 0, -0.608, 0.266, 0.754, 0.771, 0.566, 16)
  for (let j = 0; j < 3; j++) {
    const y = -0.658 - j * 0.214,
      z = 0.794 - 0.047 * j * j
    curve(
      body,
      0xf59832,
      [
        [-0.511 + j * 0.027, y, z - 0.1],
        [0, y - 0.073, z],
        [0.511 - j * 0.027, y, z - 0.1],
      ],
      0.031,
      14,
      6
    )
  }
  ball(body, mane, 0, 0.371, -0.213, 1.32, 1.048, 0.928, 20)
  ball(body, red, 0, 0.351, 0.183, 1.179, 1.001, 0.897, 22)
  eyes.position.y = 0.489
  for (const [i, s] of leftRight.entries()) {
    const tuft = group(body, 0.943 * s, 0.151, 0.015)
    for (let j = 0; j < 4; j++) {
      const y = 0.647 - j * 0.302
      const t = group(tuft, 0, y, 0)
      t.rotation.z = s * (0.423 - j * 0.396)
      rod(t, j % 2 ? mane : flame, [0, 0, 0], [0.661 * s, 0.191, -0.062], 0.27, 0.055, 10)
      ball(t, j % 2 ? mane : flame, 0.133 * s, 0, 0.15, 0.391, 0.271, 0.324)
      ball(t, 0xffaf24, 0.204 * s, 0.056, 0.426, 0.341, 0.078, 0.074).rotation.z = 0.139 * s
    }
    // Forked gold antlers and dark-lined ears.
    ball(body, red, 1.071 * s, 0.929, -0.203, 0.246, 0.639, 0.288).rotation.z = -s * 0.862
    ball(body, pink, 1.11 * s, 0.969, 0.007, 0.126, 0.429, 0.09).rotation.z = -s * 0.862
    const antler = [
      [0.573 * s, 1.068, -0.163],
      [0.763 * s, 1.51, -0.267],
      [0.647 * s, 1.898, -0.231],
    ]
    rod(body, horn, antler[0], antler[1], 0.205, 0.142, 13)
    rod(body, horn, antler[1], antler[2], 0.142, 0.088, 13)
    ball(body, horn, ...antler[1], 0.141)
    ball(body, horn, ...antler[2], 0.089)
    rod(body, horn, antler[1], [1.112 * s, 1.787, -0.163], 0.118, 0.075, 10)
    ball(body, horn, 1.112 * s, 1.787, -0.163, 0.076)
    ball(body, 0xff9728, 0.586 * s, 1.129, -0.145, 0.242, 0.108, 0.219)
    // Layered cheeks, bright eyes, thick flame brows.
    ball(body, milk, 0.548 * s, 0.502, 0.932, 0.395, 0.431, 0.187, 18)
    ball(eyes, 0x006771, 0.478 * s, 0, 1.103, 0.246, 0.293, 0.074)
    pupil(eyes, 0.473 * s, -0.001, 1.164, 0.196, s * 0.077)
    ball(body, 0xff8970, 0.837 * s, 0.224, 0.817, 0.231, 0.089, 0.061, 14)
    curve(
      body,
      mane,
      [
        [0.147 * s, 0.703, 1.068],
        [0.497 * s, 0.913, 1.038],
        [0.895 * s, 0.955, 0.817],
        [1.224 * s, 1.194, 0.548],
      ],
      0.111,
      16,
      8
    )
    curve(
      body,
      0xffc32b,
      [
        [0.167 * s, 0.729, 1.134],
        [0.559 * s, 0.942, 1.102],
        [0.961 * s, 1.012, 0.856],
        [1.193 * s, 1.204, 0.582],
      ],
      0.083,
      15,
      7
    )
    // Pearl-tipped curling whiskers. Their silhouette stays clear of the eyes.
    curve(
      body,
      gold,
      [
        [0.39 * s, 0.093, 1.267],
        [0.907 * s, -0.019, 1.32],
        [1.334 * s, 0.038, 1.21],
        [1.61 * s, 0.288, 1.163],
        [1.583 * s, 0.488, 1.125],
        [1.416 * s, 0.49, 1.163],
      ],
      0.039,
      21,
      7
    )
    ball(body, 0xffe77f, s * 1.409, 0.49, 1.161, 0.081)
    const arm = arms[i]
    arm.position.set(0.788 * s, -0.414, 0.097)
    ball(arm, red, 0.204 * s, -0.186, 0.132, 0.354, 0.421, 0.355).rotation.z = s * 0.425
    tor(arm, gold, 0.309 * s, -0.347, 0.369, 0.324, 0.064, false, 18, 6).rotation.y = s * 0.42
    paw(arm, flame, 0.371 * s, -0.371, 0.48, 1.129)
    ball(legs, mane, s * 0.513, -1.211, -0.042, 0.439, 0.27, 0.476)
    for (let j = -1; j <= 1; j++)
      ball(legs, horn, s * 0.485 + j * 0.163, -1.259, 0.343, 0.089, 0.107, 0.174, 9)
  }
  // Jade forehead jewel and layered red crest.
  for (let j = 0; j < 4; j++) {
    const z = 0.429 - j * 0.387
    rod(body, j % 2 ? mane : flame, [0, 1.032, z], [0.013, 1.637 - j * 0.052, z - 0.335], 0.222, 0.033, 10)
  }
  box(body, gold, 0, 1.029, 0.876, 0.343, 0.343, 0.116, 0.065).rotation.z = PI * 0.25
  box(body, jade, 0, 1.029, 0.94, 0.234, 0.234, 0.118, 0.044).rotation.z = PI * 0.25
  ball(body, chin, 0, -0.023, 1.002, 0.642, 0.391, 0.334)
  ball(body, mane, 0, -0.106, 1.282, 0.435, 0.223, 0.11)
  ball(body, pink, 0, -0.216, 1.37, 0.222, 0.088, 0.057)
  for (const s of leftRight) {
    rod(body, milk, [0.315 * s, 0.032, 1.37], [0.32 * s, -0.182, 1.392], 0.077, 0.021, 10)
    ball(body, 0xffb131, 0.205 * s, 0.132, 1.233, 0.342, 0.223, 0.242)
    ball(body, brown, s * 0.21, 0.208, 1.441, 0.067, 0.084, 0.041).rotation.z = s * 0.385
  }
  tor(body, 0x137f8a, 0, -0.472, 0.059, 0.857, 0.106, true, 24, 7)
  ball(body, gold, 0, -0.544, 0.913, 0.18)
  ball(body, jade, 0, -0.542, 1.021, 0.113)
  spin.position.set(-0.473, -0.741, -0.496)
  for (let k = 0; k < 9; k++) {
    const a = k * 0.283,
      r = 0.429 - 0.028 * k
    const x = -Math.sin(a) * 1.337,
      y = -0.409 * Math.sin(a) + k * 0.11,
      z = -k * 0.192
    ball(spin, k % 2 ? flame : red, x, y, z, r, r, r, 13)
    if (k % 2) rod(spin, gold, [x, y + r * 0.53, z], [x, y + r + 0.16, z - 0.124], 0.109, 0.006, 7)
  }
}
