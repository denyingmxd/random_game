// Ice rink team. Local forward is +Z. Eyes and limb pivots are shared by
// the title figurines and the same models during a game.
import { p, PI, TAU, group, box, ball, cyl, tube, rod, tor, star, curve } from './art.js'

const sides = [-1, 1],
  ink = 0x141f44,
  snow = 0xf8fdff,
  ice = 0x66e4ff,
  blush = 0xff83a1,
  plum = 0x461d40,
  gold = 0xffb219,
  sky = 0x3889ff,
  blue = 0x1654ce,
  red = 0xf22948

function eye(g, x, z, r, t = 0, base = ink) {
  const a = group(g, x, 0, z)
  a.rotation.z = t
  ball(a, base, 0, 0, 0, r * 0.86, r * 1.21, r * 0.54, 14)
  ball(a, 0xffffff, -r * 0.233, r * 0.446, r * 0.495, r * 0.277, r * 0.328, r * 0.1, 9)
  ball(a, ice, r * 0.208, -r * 0.456, r * 0.524, r * 0.132, r * 0.126, r * 0.055, 7)
}
function flake(g, x, y, z, r) {
  const a = group(g, x, y, z)
  for (let i = 0; i < 3; i++) {
    const b = group(a)
    b.rotation.z = (i * PI) / 3
    box(b, snow, 0, 0, 0, r * 0.16, 2 * r, 0.037)
    for (const s of sides)
      box(b, snow, s * r * 0.168, r * 0.653, 0, r * 0.135, r * 0.48, 0.036).rotation.z = -s * 0.735
  }
}
function scarf(body, tail, y, r, col, trim) {
  const band = group(body, 0, y, 0)
  band.rotation.z = -0.069
  tor(band, col, 0, 0.012, 0, r, 0.17, true, 24)
  tor(band, trim, 0, -0.09, 0, r + 0.024, 0.049, true, 24)
  ball(band, col, 0.416, -0.011, r - 0.035, 0.254, 0.202, 0.204, 13)
  tail.position.set(0.412, y - 0.028, r + 0.06)
  box(tail, col, 0.005, -0.331, 0.047, 0.319, 0.727, 0.118, 0.052)
  box(tail, trim, 0.005, -0.526, 0.051, 0.322, 0.085, 0.139, 0.021)
  for (let i = -1; i <= 1; i++) box(tail, col, i * 0.106, -0.714, 0.035, 0.057, 0.128, 0.082)
}
// The small skier has a racing bib, a knitted hat, separate skis and poles.
export function penguin({ body, eyes, legs, arms, spin }) {
  const coat = 0x213465,
    cheek = 0xfffaf0
  ball(body, coat, 0, -0.485, 0, 0.786, 0.792, 0.697, 19)
  ball(body, cheek, 0, -0.612, 0.328, 0.616, 0.59, 0.431)
  ball(body, coat, 0, 0.368, -0.023, 0.98, 0.881, 0.832, 19)
  ball(body, snow, 0, 0.253, 0.456, 0.871, 0.627, 0.497, 18)
  eyes.position.y = 0.439
  for (const [i, s] of sides.entries()) {
    const k = group(body, s * 0.37, 0.437, 0.803)
    k.rotation.y = s * 0.287
    tube(k, 0xf98b0b, 0, 0, 0.037, 0.393, 0.147, 15)
    tube(k, p.yellow, 0, 0, 0.094, 0.372, 0.119, 15)
    tube(k, ink, 0, 0, 0.129, 0.314, 0.118, 16)
    tube(k, 0x2c728f, 0, 0, 0.163, 0.27, 0.073, 14)
    eye(eyes, s * 0.352, 1.042, 0.146, s * 0.19, 0x0b1530)
    ball(body, blush, s * 0.609, 0.026, 0.779, 0.097, 0.047, 0.028, 10)
    const a = arms[i]
    a.position.set(s * 0.686, -0.408, -0.033)
    ball(a, coat, s * 0.195, -0.103, 0.049, 0.237, 0.496, 0.263).rotation.z = s * 0.762
    ball(a, red, s * 0.415, -0.256, 0.181, 0.212, 0.227, 0.226, 12)
    rod(a, 0x67c8e5, [s * 0.511, -0.8, -0.236], [s * 0.385, 0.061, 0.353], 0.037)
    ball(a, p.yellow, s * 0.396, 0.074, 0.354, 0.066, 0.068, 0.063, 9)
    cyl(a, red, s * 0.507, -0.722, -0.194, 0.108, 0.1, 0.059, 10)
    const foot = group(legs, s * 0.414, -1.22, 0.014)
    foot.rotation.y = s * -0.115
    ball(foot, gold, 0, 0.136, 0.153, 0.313, 0.172, 0.411, 14)
    box(foot, red, 0, -0.035, 0, 0.473, 0.149, 1.873, 0.061)
    box(foot, 0xffcc21, 0, 0.026, 0.711, 0.431, 0.069, 0.281, 0.021)
    box(foot, red, 0, 0.046, 1.047, 0.472, 0.138, 0.385, 0.061).rotation.x = -0.485
    box(foot, snow, 0, 0.095, 1.046, 0.483, 0.142, 0.079, 0.025).rotation.x = -0.485
  }
  ball(body, p.orange, 0, 0.081, 0.932, 0.229, 0.098, 0.259)
  ball(body, 0xffcb19, 0, 0.131, 0.986, 0.224, 0.069, 0.231)
  ball(body, red, 0, 1.053, -0.073, 0.827, 0.583, 0.723)
  cyl(body, 0xe41c50, 0, 1.042, 0, 0.826, 0.904, 0.241, 22)
  tor(body, snow, 0, 0.991, 0, 0.847, 0.061, true)
  cyl(body, p.yellow, 0, 1.297, -0.061, 0.623, 0.768, 0.183)
  ball(body, snow, -0.114, 1.782, -0.109, 0.269, 0.28, 0.269, 14)
  star(body, p.yellow, 0, 1.225, 0.735, 0.2)
  scarf(body, spin, -0.277, 0.654, p.rose, p.yellow)
  ball(body, snow, 0, -0.81, -0.655, 0.22)
}
// Paired layered feathers pivot at their roots instead of scaling the torso.
export function owl({ body, eyes, arms, legs, spin }) {
  const cool = 0x9fcfff,
    deep = 0x2d57b9
  ball(body, cool, 0, -0.45, -0.124, 0.744, 0.734, 0.729, 17)
  ball(body, snow, 0, -0.656, 0.203, 0.581, 0.539, 0.463)
  for (let j = 0; j < 3; j++)
    for (const s of sides)
      ball(
        body,
        0x74bee9,
        s * (0.105 + 0.194 * j),
        -0.719 + 0.056 * j,
        0.663 - 0.04 * j,
        0.081,
        0.128,
        0.046,
        10
      ).rotation.z = -s * 0.446
  ball(body, 0xd6f0ff, 0, 0.331, -0.039, 1.047, 0.902, 0.838, 20)
  eyes.position.y = 0.347
  for (const [i, s] of sides.entries()) {
    ball(body, snow, s * 0.415, 0.304, 0.389, 0.621, 0.637, 0.517)
    ball(body, deep, s * 0.394, 0.357, 0.794, 0.387, 0.409, 0.144)
    ball(body, 0xffbc2d, s * 0.394, 0.354, 0.849, 0.319, 0.344, 0.129)
    eye(eyes, s * 0.389, 0.982, 0.209, s * 0.12)
    const brow = group(body, s * 0.48, 0.766, 0.776)
    brow.rotation.z = s * 0.357
    ball(brow, snow, 0, 0, 0, 0.485, 0.142, 0.144, 13)
    ball(body, deep, s * 0.727, 1.007, -0.039, 0.199, 0.515, 0.235, 12).rotation.z = -s * 0.593
    ball(body, snow, s * 0.653, 0.985, 0.115, 0.199, 0.465, 0.197, 12).rotation.z = -s * 0.576
    ball(body, blush, s * 0.713, 0.031, 0.724, 0.12, 0.052, 0.024, 10)
    const a = arms[i]
    a.position.set(s * 0.678, -0.27, -0.072)
    for (let n = 0; n < 4; n++) {
      const b = group(a, s * (0.274 + n * 0.188), -0.174 + n * 0.106, -0.007 - n * 0.034)
      b.rotation.z = s * (1.944 + n * 0.105)
      ball(b, n < 2 ? deep : 0x53baff, 0, -0.162, 0, 0.213, 0.515, 0.217, 13)
      ball(b, n % 2 ? snow : 0xc8eeff, 0, 0.023, 0.084, 0.211, 0.438, 0.187, 12)
    }
    ball(a, snow, s * 0.249, 0.115, 0.113, 0.633, 0.297, 0.214, 13).rotation.z = s * 0.21
    ball(legs, gold, s * 0.309, -1.094, 0.115, 0.221, 0.178, 0.325, 13)
    for (let j = -1; j <= 1; j++)
      ball(legs, 0x91461e, s * 0.309 + 0.118 * j, -1.121, 0.351, 0.06, 0.081, 0.11, 9)
  }
  ball(body, 0xf9880d, 0, 0.105, 0.883, 0.147, 0.206, 0.138)
  cyl(body, 0xffbc36, 0, 0.055, 0.947, 0.151, 0.009, 0.225, 9)
  tor(body, deep, 0, -0.418, -0.115, 0.664, 0.094, true)
  star(body, gold, 0, -0.421, 0.729, 0.211)
  spin.position.set(0, 1.151, 0.037)
  const gem = group(spin, 0, 0.245, 0)
  cyl(gem, ice, 0, 0.074, 0, 0.001, 0.226, 0.23, 6)
  cyl(gem, sky, 0, -0.155, 0, 0.226, 0.001, 0.226, 6)
  tor(gem, p.yellow, 0, -0.041, 0, 0.352, 0.033, true, 20)
}

// A low centre of gravity makes the charge read differently from a skier.
export function yak({ body, eyes, legs, arms, spin }) {
  const wool = 0x743b33,
    dark = 0x461f31,
    tan = 0xa85a3b,
    honey = 0xffda8c
  ball(body, wool, 0, -0.279, -0.219, 1.027, 0.88, 0.936, 17)
  ball(body, tan, 0, 0.229, 0.11, 1.088, 0.849, 0.872, 18)
  eyes.position.y = 0.211
  for (const [i, s] of sides.entries()) {
    // Segmented, tapering horn with a copper cuff.
    const points = [
      [s * 0.723, 0.604, 0.074],
      [s * 1.084, 0.653, 0.083],
      [s * 1.327, 0.963, 0.154],
      [s * 1.345, 1.232, 0.221],
      [s * 1.236, 1.432, 0.35],
    ]
    for (let j = 0; j < 4; j++) {
      rod(
        body,
        j === 0 ? gold : 0xffefc4,
        points[j],
        points[j + 1],
        [0.302, 0.251, 0.163, 0.087][j],
        [0.251, 0.163, 0.087, 0.014][j],
        12
      )
      if (j < 3)
        ball(
          body,
          j === 0 ? gold : 0xffefc4,
          ...points[j + 1],
          [0.25, 0.163, 0.085][j],
          undefined,
          undefined,
          12
        )
    }
    ball(body, wool, s * 1.003, 0.16, 0.023, 0.255, 0.148, 0.322).rotation.z = s * 0.568
    ball(body, plum, s * 0.875, -0.331, -0.176, 0.295, 0.317, 0.826)
    ball(body, wool, s * 0.698, 0.283, 0.554, 0.373, 0.585, 0.284)
    eye(eyes, s * 0.496, 0.961, 0.155, s * 0.178, 0x200e24)
    ball(body, dark, 0.499 * s, 0.507, 0.887, 0.267, 0.092, 0.089, 13).rotation.z = s * 0.314
    const a = arms[i]
    a.position.set(s * 0.864, -0.406, 0.018)
    ball(a, blue, 0.105 * s, -0.061, 0.003, 0.347, 0.383, 0.413)
    ball(a, ice, 0.159 * s, 0.014, 0.034, 0.336, 0.344, 0.437, 12)
    cyl(a, 0x9cffee, 0.208 * s, 0.323, -0.035, 0.01, 0.255, 0.625, 5).rotation.z = -0.437 * s
    ball(a, wool, s * 0.157, -0.297, 0.188, 0.281, 0.363, 0.326)
    ball(a, dark, s * 0.177, -0.487, 0.33, 0.244, 0.232, 0.28, 10)
    for (const d of sides) {
      ball(legs, wool, s * 0.57, -0.842, d * 0.421, 0.332, 0.42, 0.359, 13)
      cyl(legs, dark, s * 0.592, -1.108, d * 0.433, 0.261, 0.284, 0.258, 10)
      cyl(legs, 0x2bcadf, s * 0.593, -1.028, d * 0.436, 0.278, 0.283, 0.067, 10)
    }
    ball(body, wool, s * 0.801, -0.468, 0.591, 0.273, 0.399, 0.256, 12)
    ball(body, blush, s * 0.674, -0.076, 0.891, 0.136, 0.063, 0.052, 9)
  }
  ball(body, honey, 0, -0.188, 0.887, 0.658, 0.366, 0.292)
  for (const s of sides)
    ball(body, dark, s * 0.24, -0.163, 1.152, 0.071, 0.112, 0.041, 10).rotation.z = -s * 0.314
  tor(body, gold, 0, -0.349, 1.132, 0.144, 0.04, false, 13)
  for (let i = -2; i <= 2; i++) {
    ball(body, wool, i * 0.32, 0.786 + Math.cos(i) * 0.147, 0.483 - 0.037 * i * i, 0.327, 0.383, 0.407, 12)
    ball(body, tan, i * 0.32, 0.837 + Math.cos(i) * 0.144, 0.538 - 0.037 * i * i, 0.221, 0.301, 0.392, 11)
  }
  tor(body, blue, 0, -0.643, -0.021, 0.814, 0.104, true)
  spin.position.set(0, -0.586, 0.856)
  cyl(spin, gold, 0, -0.186, 0.054, 0.115, 0.196, 0.307, 10)
  cyl(spin, p.yellow, 0, -0.301, 0.054, 0.21, 0.21, 0.066, 10)
  ball(spin, dark, 0, -0.368, 0.054, 0.062, 0.073, 0.062, 10)
  for (let j = -1; j <= 1; j++)
    cyl(body, j ? sky : ice, j * 0.429, 0.953, -0.238, 0.002, 0.325, j ? 0.918 : 1.37, 5).rotation.z =
      -j * 0.39
}

function iceCrown(g) {
  cyl(g, blue, 0, 0.052, 0, 0.674, 0.555, 0.253, 16)
  tor(g, gold, 0, -0.047, 0, 0.601, 0.067, true)
  tor(g, p.yellow, 0, 0.116, 0, 0.687, 0.058, true)
  for (let i = 0; i < 8; i++) {
    const n = group(g)
    n.rotation.y = (i * TAU) / 8
    const b = group(n, 0, 0.126, 0.568)
    b.rotation.x = 0.235
    const h = i % 2 ? 0.44 : 0.689
    cyl(b, i % 2 ? 0x45c1ff : 0xb7f9ff, 0, h * 0.43, 0, 0.008, 0.295, h, 5)
    ball(b, p.yellow, 0, h, 0, 0.077, 0.075, 0.075, 9)
    ball(b, i % 2 ? blue : red, 0, 0.033, 0.181, 0.089, 0.153, 0.071, 9)
  }
}
function paw(a, s) {
  ball(a, snow, 0.122 * s, -0.529, 0.26, 0.351, 0.374, 0.339, 13)
  ball(a, 0x89cbfa, 0.133 * s, -0.557, 0.548, 0.219, 0.176, 0.083, 13)
  for (let k = -1; k <= 1; k++)
    ball(
      a,
      0x528cd4,
      0.128 * s + 0.177 * k,
      -0.315 + 0.035 * Math.cos(k),
      0.546 - Math.abs(k) * 0.03,
      0.067,
      0.087,
      0.072,
      9
    )
}
export function polar({ body, eyes, legs, arms, spin }) {
  const fur = 0xe1f7ff,
    face = 0xfffae9,
    navy = 0x153c91
  ball(body, blue, 0, -0.467, -0.045, 0.941, 0.875, 0.766, 19)
  ball(body, fur, 0, -0.534, 0.234, 0.734, 0.78, 0.617, 17)
  const cape = group(body, 0, -0.338, -0.399)
  cape.rotation.x = 0.28
  ball(cape, red, 0, -0.274, -0.159, 1.136, 0.835, 0.425, 18)
  ball(cape, 0xc71847, 0, -0.452, -0.142, 1.102, 0.673, 0.356, 15)
  for (let j = 0; j < 2; j++)
    ball(body, navy, 0, -0.675 - j * 0.245, 0.822 - j * 0.062, 0.061, 0.054, 0.039, 9)
  ball(body, fur, 0, 0.554, -0.007, 1.054, 0.894, 0.906, 21)
  ball(body, snow, 0, 0.412, 0.241, 0.991, 0.72, 0.739, 20)
  eyes.position.y = 0.601
  for (const [i, s] of sides.entries()) {
    ball(body, fur, s * 0.798, 1.117, 0.031, 0.328, 0.341, 0.269)
    ball(body, 0x6ab0e5, s * 0.809, 1.127, 0.207, 0.202, 0.216, 0.117, 13)
    const root = group(body, s * 0.457, 0.814, 0.866)
    root.rotation.z = s * 0.316
    ball(root, navy, 0, 0.026, 0.013, 0.244, 0.068, 0.066, 13)
    eye(eyes, s * 0.422, 0.948, 0.119, s * 0.146)
    ball(body, blush, s * 0.64, 0.304, 0.789, 0.136, 0.069, 0.046, 11).rotation.y = s * 0.497
    ball(body, face, s * 0.158, 0.327, 0.871, 0.362, 0.279, 0.234, 14)
    curve(
      body,
      ink,
      [
        [0, 0.357, 1.104],
        [s * 0.083, 0.267, 1.109],
        [s * 0.188, 0.248, 1.109],
        [s * 0.253, 0.309, 1.087],
      ],
      0.019,
      10,
      6
    )
    ball(legs, fur, s * 0.53, -1.129, 0.11, 0.402, 0.321, 0.509, 14)
    for (let j = -1; j <= 1; j++)
      ball(legs, 0x92cbf8, s * 0.539 + j * 0.156, -1.112, 0.576 - 0.043 * j * j, 0.058, 0.087, 0.079, 9)
    const a = arms[i]
    a.position.set(s * 0.931, -0.204, -0.024)
    ball(a, snow, s * 0.172, -0.216, 0.038, 0.405, 0.598, 0.408)
    ball(a, navy, s * 0.171, 0.108, 0, 0.439, 0.324, 0.514)
    ball(a, sky, s * 0.168, 0.158, 0, 0.412, 0.31, 0.509)
    tor(a, gold, 0.158 * s, 0.039, 0, 0.439, 0.056, true, 17)
    cyl(a, ice, s * 0.234, 0.475, 0, 0.008, 0.239, 0.576, 5).rotation.z = -s * 0.429
    paw(a, s)
    if (i === 0) {
      // Snow globe staff with a small jewel and a cut-ice star.
      const wand = group(a, -0.343, -0.523, 0.561)
      wand.rotation.z = 0.203
      cyl(wand, navy, 0, 0.332, 0, 0.079, 0.084, 1.816, 12)
      for (const y of [-0.54, 0.368, 1.006]) cyl(wand, gold, 0, y, 0, 0.1, 0.112, 0.134, 10)
      cyl(wand, blue, 0, 1.109, 0, 0.286, 0.099, 0.291, 9)
      ball(wand, 0x5fe8ff, 0, 1.431, 0, 0.416, 0.439, 0.412, 10)
      tor(wand, gold, 0, 1.316, 0, 0.404, 0.035, true, 17)
      star(wand, snow, 0, 1.456, 0.378, 0.219)
      ball(wand, snow, -0.126, 1.645, 0.298, 0.067, 0.107, 0.053, 9)
    }
  }
  ball(body, ink, 0, 0.477, 1.106, 0.175, 0.111, 0.106, 14)
  ball(body, p.white, -0.041, 0.51, 1.201, 0.046, 0.02, 0.014, 10)
  tor(body, red, 0, -0.207, 0, 0.827, 0.147, true, 26)
  tor(body, gold, 0, -0.286, 0, 0.85, 0.067, true, 26)
  tube(body, gold, 0, -0.328, 0.917, 0.262, 0.129, 14)
  tube(body, blue, 0, -0.328, 1.013, 0.209, 0.085, 15)
  flake(body, 0, -0.328, 1.072, 0.157)
  spin.position.set(0, 1.353, -0.075)
  iceCrown(spin)
}
