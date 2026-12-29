// Offline ecological dressing. The output contains decorative points, not a tree survey.
// Each 512 m tile stores 4 bytes per tree: two 11-bit offsets, a species and height.
import { loadWorld } from './world.mjs'
import {
  Geo,
  polyInside,
  project,
  level,
  BASE,
  rnd,
  noise,
  bbox,
  cos,
  sin,
  hypot,
  clamp,
  PI,
  floor,
  min,
  max,
  round,
  abs,
} from '../src/geo.js'
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const g = new Geo(loadWorld()),
  rand = rnd(9811037)
let count = 0,
  phase = 0
const cells = new Map(),
  taken = new Set(),
  size = 512
const clearings = [
  [5958, 1617, 54, 19, 0.557],
  [6460, 1853, 55, 19, 0.381],
  [907, 585, 56, 19, 0.92],
  [1376, 788, 55, 18, 0.079],
  [4347, 1855, 13, 30, 0.11],
  [2409, 869, 8, 19, 0.51],
  [676, 324, 98, 40, 0.35],
  [550, 278, 56, 22, 0.35],
  [943, 360, 27, 21, 0.22],
  [-970, -960, 37, 36, 0.22],
  [-981, -1038, 34, 37, 0.18],
  [-1431, -889, 37, 36, 0.12],
  [-3024, -828, 26, 27, -0.1],
  [-3482, 248, 79, 79, 0.23],
  [-406, -2198, 18, 18, 0.4],
  [6644, 840, 54, 24, -0.2],
  [6540, 828, 49, 39, -0.19],
  [6557, 889, 109, 12, -0.213],
  [6473, 1372, 66, 56, -0.19],
  [6016, 1586, 12, 14, 0.88],
  [5223, 2133, 8, 6, 0.91],
  [6711, -1541, 128, 126, 0.08],
  [1044, 585, 46, 46, 0.08],
  [980, 1153, 83, 60, 0.07],
  [1146, 2430, 29, 14, 0.11],
  [9893, 4624, 34, 34, 0.1],
  [1146, -7890, 25, 26, 0.27],
  [-3462, -1486, 116, 71, 0.17],
  [-3179, -1439, 61, 49, 0.13],
  [-3980, -1537, 121, 58, 0.12],
  [-3919, -7926, 263, 165, -0.32],
  [2138, 2106, 111, 165, 0.589],
  [12367, -6610, 138, 295, -0.286],
  [3731, 174, 59, 59, 0.1],
  [5039, -462, 59, 57, 0],
  [11580, -386, 19, 19, 0.1],
  [7456, -2418, 18, 15, -1.22],
  [194, -3170, 21, 25, -1.16],
  [395, -3725, 28, 28, -1.01],
  [-507, -3497, 12, 13, 0.45],
  [2629, -3969, 61, 57, 0.51],
  [-4829, -5171, 51, 46, -0.37],
  [-33, -2744, 54, 55, 0.44],
  [2769, -4186, 49, 46, 0.4],
  [-2133, -5183, 49, 32, 1.22],
  [-952, -1087, 27, 51, 0.18],
  [1299, -6737, 42, 46, 0.34],
  [225, -3125, 30, 3, 0.43],
  [1140, -7855, 6, 21, 0.26],
  [-724, -1644, 11, 11, 0],
  [1038, 659, 9, 17, 0.02],
  [263, -3030, 9, 9, 0],
  [898, -4320, 11, 11, 0],
  [11575, -354, 7, 22, 0.2],
  [-881, -1036, 10, 10, 0],
]
for (const [x, z, w, d, a] of clearings) g.solidRect(x, z, w * 2, d * 2, 70, a)
for (let port of g.ports) {
  const v = port.point(0, -9.8)
  g.solidRect(v.x, v.z, 34.1, 24.296, 40, port.t)
}
const clearViews = [
  [1036, 670, 1044, 592, 15.2],
  [3731, 161, 3726, 263, 22.5],
  [-532, -3455, -507, -3497, 7.1],
  [-513, -3469, -511, -3505, 5.2],
  [1142, 2461, 1147, 2404, 5.8],
  [9876, 4732, 9893, 4624, 13.5],
  [1128, -7820, 1146, -7890, 8.8],
  [-3832, -7683, -3919, -7926, 66],
  [12111, -6535, 12367, -6610, 37],
  [1963, 1991, 2138, 2106, 32],
  [-3519, -1336, -3462, -1486, 33],
  [-3193, -1344, -3179, -1439, 25],
  [-3999, -1439, -3980, -1537, 26],
  [6567, 939, 6557, 887, 6.44],
  [6490, 1460, 6473, 1372, 12.1],
  [969, 1269, 980, 1153, 18.6],
  [-1147, -582, -1165, -552, 8.6],
  [-173, 36, -196, 68, 8.1],
  [5993, 1605, 6016, 1586, 9],
  [936, -4311, 982, -4274, 18],
  [-516, -1729, -448, -1751, 16],
  [-554, -1751, -435, -1752, 15],
  [-1448, -825, -1431, -889, 12],
  [-528, -3442, -507, -3497, 13],
  [1140, -7812, 1146, -7890, 15],
  [7484, -2406, 7456, -2418, 10],
  [7495, -2439, 7456, -2418, 12],
  [7456, -2418, 7436, -2403, 15],
  [1408, -6701, 1299, -6737, 12],
  [1479, -6402, 1299, -6737, 12],
  [-950, -951, -910, -944, 14],
  [-937, -1042, -949, -1049, 7],
  [-3018, -791, -3024, -828, 11],
  [232, -3150, 194, -3170, 16],
  [-3505, -1338, -3467, -1477, 18],
  [6750, 1959, 6736, 1904, 14],
  [949, -4316, 976, -4259, 18],
  [639, 262, 686, 242, 11],
]
for (let [x, z, X, Z, w] of clearViews)
  g.solidRect((x + X) / 2, (z + Z) / 2, hypot(x - X, z - Z) + 9, w * 2, 48, Math.atan2(Z - z, X - x))
const blocked = (x, z, skip = -999) => {
  for (let s of g.rg.point(x, z)) {
    let r = s.r
    if (r.idx === skip || r.f & 8) continue
    const pad = r.w / 2 + (r.bridge ? 3.7 : r.k <= 3 ? 0.87 : r.k >= 6 ? 0.28 : 0.53)
    if (
      x < min(s.x, s.X) - pad ||
      x > max(s.x, s.X) + pad ||
      z < min(s.z, s.Z) - pad ||
      z > max(s.z, s.Z) + pad
    )
      continue
    if (project(x, z, s.x, s.z, s.X, s.Z).d < pad) return true
  }
  return false
}
function add(x, z, h, k, skip = -101) {
  const xx = floor(x / 4),
    zz = floor(z / 4),
    cid = xx * 10000 + zz
  if(x>7182&&x<7370&&z>444&&z<534&&g.surface(x,z).ling)return
  if (!g.inside(x, z, 1) || taken.has(cid) || g.collision(x, z, 0.95) || blocked(x, z, skip) || g.wet(x, z))
    return false
  let i = floor(x / size),
    j = floor(z / size),
    ck = (i + 64) * 128 + j + 64,
    v = cells.get(ck)
  if (!v) cells.set(ck, (v = { i, j, t: [] }))
  v.t.push(
    (floor((x - i * size) * 4) |
      (floor((z - j * size) * 4) << 11) |
      (min(255, round(h * 12)) << 22) |
      (k << 30)) >>>
      0,
  )
  taken.add(cid)
  count++
  return true
}
function done(name) {
  console.log('Trees', name, count - phase, 'total', count)
  phase = count
}
for (let r of g.routes) {
  let { path, w, k } = r
  if (r.profile || r.bridge || r.f & 14 || k === 8 || k === 5 || path.len < 13) continue
  const sakura = /樱花大道|樱花路|樱园/.test(r.name)
  if (k === 7 && path.len < 139 && !sakura) continue
  let row = k === 6 && /户部巷|昙华林|黎黄陂/.test(r.name)
  if (row && r.name === '户部巷') continue
  let off =
    k === 6
      ? r.name === '江汉路'
        ? w * 0.42
        : w * 0.5 + 1.29
      : w * 0.5 + (k === 0 ? 4.91 : k === 7 ? 2.23 : 1.16)
  const sep = sakura ? 6.68 : row ? 21 : k === 6 ? 12.2 : [22, 14, 13, 14, 17, 39, 16, 21][k]
  const broad = r.name.includes('大道') || r.name.includes('东湖')
  const base = rand() > 0.524 ? 1 : 0
  for (let d of [-1, 1]) {
    for (let s = 4 + rand() * (sep - 4); s < path.len - 2; s += sep * (0.91 + rand() * 0.2)) {
      if ((k === 7 || k === 0) && rand() < 0.41) continue
      let a = path.at(s, d * off)
      if (!sakura && !broad && k === 4 && rand() < 0.36) continue
      if (g.wg.point(a.x, a.z).length && g.shore(a.x, a.z, 1) < 0.71) continue
      let pink = sakura || (a.x > 6410 && a.x < 7090 && a.z > 673 && a.z < 1083 && rand() < 0.69)
      const h = pink
        ? 7.14 + rand() * 2.71
        : (k <= 2 ? (broad ? 10.77 : 9.2) : k <= 4 ? 8.2 : 7.78) + rand() * 3.385
      add(a.x, a.z, h, pink ? 2 : r.name.includes('绿道') && rand() < 0.3 ? 3 : base, r.idx)
    }
  }
}
done('roads')
for (let e of g.edges) {
  if (!e.big) continue
  let l = hypot(e.X - e.x, e.Z - e.z)
  if (l < 4) continue
  for (let a = rand() * 11; a < l; a += 10.7 + rand() * 4.8) {
    let k = a / l,
      dx = (e.X - e.x) / l,
      dz = (e.Z - e.z) / l,
      w = 3.6 + rand() * 5.71
    let x = e.x + l * k * dx,
      z = e.z + l * k * dz
    const side = g.wet(x - dz * 2, z + dx * 2) ? -1 : 1
    let willow = x > 5570 || x < -5050 || rand() < 0.18
    if (rand() < (willow ? 0.85 : 0.73))
      add(x - dz * w * side, z + dx * w * side, 7.62 + rand() * 6.63, willow ? 3 : rand() > 0.53 ? 1 : 0)
  }
}
done('shore')
function park(x, z, X, Z, step, k, test) {
  for (let i = x; i < X; i += step)
    for (let j = z; j < Z; j += step) {
      let a = i + rand() * step,
        b = j + rand() * step
      const cluster =
        0.5 +
        0.16 * sin(a * 0.043 + b * 0.026) +
        0.11 * cos(a * 0.094 - b * 0.074) +
        0.29 * sin(a * 0.018 - b * 0.02)
      if (
        (k === 1 && rand() > 0.39 + cluster * 0.74) ||
        (k === 2 && rand() > 0.126 + cluster * 0.33) ||
        (k === 3 && rand() > 0.62 + cluster * 0.8)
      )
        continue
      if (!test(a, b)) continue
      let h = (k === 3 ? 8.93 : k === 2 ? 4.8 : 7.86) + rand() * 5.635 + cluster * 3.5
      const pink =
        ((a > 6423 && a < 7011 && b > 671 && b < 1046) ||
          (a > 10800 && a < 11470 && b > 380 && b < 1023)) &&
        rand() < 0.47
      add(a, b, pink ? 6.6 + rand() * 3.197 : h, pink ? 2 : rand() > (k === 3 ? 0.77 : 0.546) ? 1 : 0)
    }
}
for (let k of [3, 1, 2])
  for (let [t, rings] of g.data.green) {
    if (k !== t) continue
    let { x, z, X, Z } = bbox(rings[0])
    let inside = (a, b) => polyInside(a, b, rings[0]) && !rings.some((p, i) => i > 0 && polyInside(a, b, p))
    park(x, z, X, Z, k === 1 ? 10.32 : k === 3 ? 7.31 : 13.6, k, inside)
  }
done('park')
import { hills } from '../src/geo.js'
for (let { x, z, w, l, h } of hills) {
  park(x - w, z - l, x + w, z + l, 7.1, 3, (x, z) => level(x, z) > BASE + 1.85)
}
done('hills')
// Extra rows mark the two river parks and the Wuchang scenic ridges.
for (let [x, z, X, Z] of [
  [-1996, -1298, -780, -572],
  [345, 44, 2220, 815],
  [6302, 531, 7296, 1703],
  [7360, -2970, 7731, -1438],
  [-4757, -1640, -2890, -815],
]) {
  park(x, z, X, Z, 8.664, 1, (x, z) => rand() < 0.8)
}
for (let z = -6040; z < -2007; z += 12) {
  for (let x = floor(0.55 * (-z - 2500)) - 200; x < 0.55 * (-z - 2500) + 552; x += 11) {
    if (g.wet(x, z) || g.shore(x, z, 172) > 164 || rand() < 0.28) continue
    add(x + rand() * 6, z + rand() * 7, 9.3 + rand() * 5.4, rand() < 0.52 ? 0 : 1)
  }
}
done('promenade')
const words = [cells.size]
for (let [id, { i, j, t }] of cells) {
  words.push(id, t.length)
  for (let p of t) words.push(p)
}
const packed = gzipSync(new Uint8Array(new Uint32Array(words).buffer), { level: 9 })
writeFileSync('assets/trees.bin.gz', packed)
console.log('chunks', cells.size, 'packed', packed.length)
