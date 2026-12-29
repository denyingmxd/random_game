import {beachEdge} from './ling.js'
import { Batch, M, tint } from './mesh.js'
import { tileWork } from './urban.js'
import { bench, pot, lightPole } from './quarters.js'
import { nearPort } from './ports.js'
import {
  PI,
  TAU,
  sin,
  cos,
  BASE,
  min,
  max,
  abs,
  hypot,
  level,
  floor,
  round,
  rnd,
  noise,
  clamp,
  angle,
} from './geo.js'
const ivory = 0xe7e1cf,
  navy = 0x183752,
  metal = 0x697c86,
  stone = 0xcbbea3,
  amber = 0xffc56d,
  ruby = 0xb52916,
  brown = 0x8a5230
function docks(r, g, p) {
  const b = new Batch(),
    { W, L, x, z, t, i } = p
  b.origin(x, 0, z, t)
  const sg = r.signs,
    blue = i === 2 || i === 4 ? 0x724035 : 0x19517a,
    lake = p.type === 0
  const name = sg.get(p.name, lake ? '#265759' : '#144963', '#fff3cf', 'board')
  const big = sg.get(p.name, null, '#ffdd9a', 'serif')
  const h = p.height(L)
  if(p.partner!=null){
    const to=g.ports[p.partner].name
    const mark=sg.get('开往  '+to,lake?'#11604e':'#274461','#ffecd1')
    for(let k of [-1,1]){
      b.box(k*5.72,BASE+2.52,1.82,3.895,1.073,.179,metal)
      b.wall(k*5.72,BASE+2.54,1.716,3.81,1.006,0xffffff,13,PI,mark)
      b.cyl(k*5.72,BASE+1.022,1.828,.077,2.207,metal,8,21)
    }
  }
  // A gently sloped pedestrian gangway with a flat floating pontoon.
  b.box(0, h * 0.5 - 0.34, L, W * 2, h + 0.67, 11.24, blue, 21)
  b.box(0, h - 0.144, L, W * 2 + 0.24, 0.283, 11.517, ivory)
  b.box(0, h - 0.511, L, W * 2 + 0.133, 0.158, 11.471, amber, 20)
  b.box(0, h - 0.041, L, W * 2 - 0.23, 0.082, 10.946, 0xb99069, 23)
  for (let j = 0; j <= 21; j++)
    b.box(0, h + 0.004, L - 5.218 + j * 0.489, W * 2 - 0.38, 0.014, 0.038, brown)
  for (let k = 0; k <= 12; k++) {
    let v = -7 + ((L + 3) * k) / 13,
      u = -7 + ((L + 3) * (k + 1)) / 13
    const a = p.height(v),
      c = p.height(u)
    b.face([-3.67, a, v], [3.67, a, v], [3.67, c, u], [-3.67, c, u], 0xf1ddbe, 2)
    for (let j of [-1, 1]) {
      let w = j * 3.6
      b.beam([w, a - 0.231, v], [w, c - 0.231, u], 0.263, navy, 4)
      b.box(w, a + 0.565, v, 0.103, 1.21, 0.103, ivory)
      for (let y of [0.5, 1.11]) b.beam([w, a + y, v], [w, c + y, u], 0.057, ivory, 6)
      if (k % 2 === 0 && v < 19) {
        b.cyl(w, a * 0.5 - 0.37, v, 0.298, a + 0.742, 0x49423b, 8)
        b.cyl(w, a + 0.34, v, 0.342, 0.974, brown, 8)
      }
    }
  }
  // The water-side signs can be read from the boat and the bank.
  for (let d of [-1, 1]) {
    for (let k = 0; k < 12; k++) {
      const u = (k - 5.5) * W * 0.162
      b.cyl(u, h + 0.642, L + d * 5.37, 0.076, 1.213, ivory, 5)
      if (d > 0 && k % 2 === 0) b.torus(u, h - 0.781, L + 5.779, 0.46, 0.126, 0x2b3236, 10, 0, 1)
    }
    for (let u of [-1, 1]) {
      let a = d === 1 ? 3.553 : 4.21,
        m = (W - a) * 0.5
      b.box((a + m) * u, h + 1.176, L + d * 5.37, 2 * m, 0.081, 0.094, ivory)
      b.box((a + m) * u, h + 0.628, L + d * 5.37, 2 * m, 0.046, 0.064, amber, 20)
    }
    for (let j of [0, 1]) {
      let k = d * (5 + j * (W - 9))
      for (let v of [-2.71, 2.66]) b.cyl(k, h + 2.036, L + v, 0.146, 4.21, blue, 7)
      b.box(k, h + 4.148, L, 0.132, 0.211, 6.31, metal)
    }
    const canopy=W-6.789
    b.box(d*(4.025+canopy*.5), h+4.028,L,canopy,.39,6.083,ivory)
    b.box(d*(4.025+canopy*.5), h+4.242,L,canopy+.271,.148,6.37,blue)
    if(W>32)for(let i=0;i<3;i++){
      for(let u of [-2.71,2.66])b.cyl(d*(9+i*9),h+2.036,L+u,.137,4.21,blue,7)
    }
    for (let j = 0; j < (lake ? 2 : 4); j++) bench(b, d * (6.8 + j * 3.61), h + 0.033, L - 0.951)
    b.box(0, h + 5.276, L + d * 2.581, 21.741, 2.281, 0.33, navy)
    b.wall(0, h + 5.35, L + d * 2.771, 16.55, 1.99, 0xffffff, 13, d > 0 ? 0 : PI, big)
    b.box(0, h + 6.51, L + 2.777 * d, 21.85, 0.164, 0.309, amber, 20)
    b.torus(d * (W - 1.27), h + 0.94, L + 5.449, 0.486, 0.109, 0xea3720, 19, 0, 1)
    for (let k of [L - 4.174, L + 4.174]) {
      b.cyl(d * (W - 0.673), h + 1.604, k, 0.168, 3.436, navy, 8)
      b.ball(d * (W - 0.673), h + 3.492, k, 0.262, 0.29, 0.262, amber, 7, 5, 25)
    }
    lightPole(b, d * 5.33, BASE + 0.176, -5.23, 5.99, true)
    b.box(d * 4.54, BASE + 2.982, -1.711, 0.536, 6.167, 0.587, blue)
    b.box(d * 4.54, BASE + 0.636, -1.711, 1, 1.39, 1.06, ivory)
    b.wall(0, BASE + 5.382, -1.72 + d * 0.422, 9.531, 1.717, 0xffffff, 13, d > 0 ? 0 : PI, name)
    b.box(0, BASE + 6.552, -1.711, 11.561, 0.27, 1.52, blue)
    b.box(0, BASE + 4.318, -1.711, 10.371, 0.119, 1.058, amber, 20)
    pot(b, d * 7.483, BASE + 0.079, -7.145, 2.5)
  }
  b.box(0, BASE + 5.358, -1.714, 10.27, 1.906, 0.796, blue)
  b.box(0, BASE + 0.066, -9.642, 22.45, 0.199, 18.24, 0xebdfce, 2)
  for (let u of [-1, 1])
    for (let d of [-1, 1]) b.box(u * 7.86, h + 4.326, L + d * 2.61, 0.193, 2.712, 0.171, navy)
  if (!lake) {
    b.box(-12.2, BASE + 1.51, -6.321, 9.41, 3.19, 5.683, ivory, 23)
    b.box(-12.2, BASE + 1.994, -6.335, 9.511, 1.53, 5.821, 0x245568, 19)
    b.box(-12.2, BASE + 3.567, -6.321, 10.614, 0.593, 6.57, blue)
    b.wall(
      -12.2,
      BASE + 3.509,
      -9.672,
      5.974,
      0.681,
      0xffffff,
      13,
      PI,
      sg.get('轮 渡 · 候 船', '#184e73', '#ffffff'),
    )
    for (let i = -1; i <= 1; i++) b.box(-12.2 + i * 2.447, BASE + 1.849, -9.26, 0.165, 2.748, 0.266, ivory)
  }
  let m = b.mesh(r.mat, r.scene, p.name)
  if (m) r.limit(m, 2260)
}
function steamship(r, g) {
  // Permanently moored river steamer alongside the waterfront. The shallow
  // decks and tall funnels set it apart from the moving commuter ferries.
  const q = g.ports[4],
    b = new Batch(),
    start = q.point(-93, 53),
    hull = 0x20282f,
    mahogany = 0x6a3527
  b.origin(start.x, 0, start.z, q.t)
  const f = (w, l, y) => [
    [-l, y, 0],
    [-l * 0.813, y, -w * 0.863],
    [-l * 0.653, y, -w],
    [l * 0.763, y, -w],
    [l * 0.924, y, -w * 0.823],
    [l, y, 0],
    [l * 0.924, y, w * 0.823],
    [l * 0.763, y, w],
    [-l * 0.653, y, w],
    [-l * 0.813, y, w * 0.863],
  ]
  b.loft([f(7.346, 52.512, -3.6), f(9.167, 57.419, 4.32)], hull, 21)
  b.loft([f(9.27, 57.52, 4.28), f(9.31, 57.64, 4.84)], ivory)
  for (let j = 0; j < 3; j++) {
    let y = 4.91 + 3.471 * j,
      w = 7.862 - j * 0.623,
      l = 43.19 - j * 5.061
    b.box(0, y + 1.536, 0, l * 2, 3.264, w * 2 - 3.444, mahogany, 23)
    b.box(0, y + 3.209, 0, l * 2 + 0.416, 0.536, w * 2 + 0.133, ivory)
    for (let d of [-1, 1]) {
      b.box(0, y + 3.31, d * (w + 0.136), l * 2 + 0.741, 0.161, 0.147, amber, 20)
      for (let k = -l + 0.61; k < l - 0.34; k += 3.39) {
        b.box(k, y + 1.548, d * w, 0.159, 3.384, 0.181, ivory)
        b.box(k + 1.51, y + 1.558, d * (w - 1.508), 1.863, 1.743, 0.188, 0x536464, 19)
        b.box(k + 1.51, y + 2.598, d * (w - 1.476), 1.941, 0.107, 0.312, amber, 20)
      }
      for (let a of [0.527, 0.964]) b.box(0, y + a, d * w, 2 * l, 0.069, 0.08, ivory)
    }
  }
  for (let u of [-1, 1]) {
    b.cyl(u * 11.647, 19.632, 0, 2.012, 10.46, 0xbd8447, 12)
    b.cyl(u * 11.647, 24.353, 0, 2.19, 2.74, hull, 12)
    b.cyl(u * 11.647, 22.122, 0, 2.147, 1.842, ruby, 12)
    b.cyl(u * 38.645, 14.712, 0, 0.197, 22.741, ivory, 7, 0, 0.089)
    b.beam([u * 38.645, 24.63, 0], [u * 52, 4.74, 0], 0.052, metal)
    b.wall(
      0,
      3.036,
      u * 9.279,
      11.869,
      2.55,
      0xffffff,
      13,
      u > 0 ? 0 : PI,
      r.signs.get('知 音 号', '#19262d', '#ffefce', 'serif'),
    )
    for (let j = 0; j < 29; j++) {
      let x = 1.316 * j + 1
      b.ball(x * u, 23.32 - 4 * sin((j * PI) / 30), 0, 0.131, 0.152, 0.131, 0xffdd77, 6, 4, 25)
    }
  }
  const m = b.mesh(r.mat, r.scene, '知音号 · 停泊')
  r.limit(m, 3650)
  for (let j = -4; j <= 4; j++) {
    let [x, , z] = b.loc(11.6 * j, 1, 0)
    g.piers.push({ x, z, r: 9.4 })
  }
}
function crane(r, g, ax, az, dir) {
  const v = g.dock(ax, az, true, 1),
    x = v.x - 23 * sin(v.yaw),
    z = v.z + 23 * cos(v.yaw)
  let b = new Batch(),
    red = 0xb33425,
    beam = 0xdd9437
  b.origin(x, BASE, z, v.yaw + PI + dir)
  for (let u of [-1, 1])
    for (let d of [-1, 1]) {
      b.beam([u * 13, 1, d * 5.76], [u * 8.71, 22.44, d * 4.131], 1.123, red, 6)
      b.box(u * 13, 1, d * 5.76, 2.351, 1.87, 6.049, 0x40494b)
      b.box(u * 13, 0.217, 0, 0.216, 0.276, 78, 0x66625d)
      b.beam([u * 13, 2, d * 5.83], [u * 9, 16, -d * 4.68], 0.221, red)
    }
  for (let u of [-1, 1]) {
    b.box(0, 22.672, u * 4.28, 38.628, 2.203, 1.65, red)
    b.box(0, 24.12, u * 4.28, 39.686, 0.14, 2.669, beam, 20)
    for (let j = -4; j <= 4; j++) b.box(j * 4.745, 22.18, 0, 0.578, 0.662, 9.642, red)
    b.beam([2.872 * u, 21.58, 0], [0.39 * u, 11.59, 0], 0.142, 0x29353d)
    b.box(4 * u, 11.526, 0, 6.261, 0.751, 3.36, beam)
  }
  b.box(-6.79, 18.48, -4.693, 3.47, 3.265, 3.36, 0xc1bb97, 10)
  b.box(-6.79, 19.93, -4.693, 3.787, 0.494, 3.569, red)
  let m = b.mesh(r.mat, r.scene, '旧港 · 龙门吊')
  r.limit(m, 3500)
}
function terrace(r, g) {
  const river = g.data.water.reduce(
    (best, q, i) => (q[0].some((x, j) => j % 2 === 0 && x < -11000) && q[0].length > 2000 ? i : best),
    -1,
  )
  const lake = g.data.water.reduce((best, q, i) => (q[0].length > 5000 ? i : best), -1)
  const walls = [],
    paths = [],
    decoration = []
  const data = g.edges.filter((e) => e.j === river || e.j === lake || e.j === 93)
  for (let e of data) {
    if(beachEdge(g,e))continue
    let x = e.x,
      z = e.z,
      X = e.X,
      Z = e.Z
    const l = hypot(X - x, Z - z),
      dx = (X - x) / l,
      dz = (Z - z) / l
    if (!g.inside((x + X) / 2, (z + Z) / 2, 12) || l > 820 || l < 0.54) continue
    const sign = g.wet((x + X) / 2 - dz, (z + Z) / 2 + dx) ? 1 : -1
    const nx = -dz * sign,
      nz = dx * sign
    const town = e.j === river,
      central = town && x > -4250 && x < 3770 && z > -6940 && z < 2580
    const walk = central || (!town && l < 190 && x < 12700)
    const pt = (s, w, y) => [x + dx * s + nx * w, y, z + dz * s + nz * w]
    const w = central ? 4.47 : 1.38
    if (walk) walls.push({ x, z, l, w, pt, town })
    const r = rnd(31747 * floor(z) + round(x * 264))
    const num = round(l / (walk ? 13 : 33) + r() - 0.5)
    for (let j = 0; j < num; j++) {
      let s = ((j + 0.5) * l) / num,
        u = x + dx * s,
        v = z + dz * s
      if (nearPort(g, u, v, 19) || g.nearbyBridge(u, v, 15)) continue
      let a = u - nx * 0.65,
        d = v - nz * 0.65
      if (g.wet(a, d)) continue
      if (walk && level(a, d) < BASE + 0.3 && !g.collision(a, d, 1)) {
        decoration.push({ x: a, z: d, l: l / num, t: angle(-nx, -nz), k: floor(r() * 8), town })
      } else if (!town) {
        paths.push({ x: u, z: v, h: r() * 1.43 + 1.638, a: r() })
      }
    }
  }
  tileWork(
    r,
    walls,
    512,
    (s) => [s.x, s.z],
    (b, { l, w, pt, town }) => {
      let y = BASE + 0.074
      b.face(
        pt(0, -w, y),
        pt(l, -w, y),
        pt(l, 0.27, y),
        pt(0, 0.27, y),
        town ? 0xf2e5cd : 0xdbb882,
        2,
        l,
        w,
      )
      b.face(
        pt(0, 0.28, y),
        pt(l, 0.28, y),
        pt(l, 0.37, y - 0.57),
        pt(0, 0.37, y - 0.57),
        0xafa58e,
        23,
        l,
        0.57,
      )
      b.face(
        pt(0, 0.33, y - 0.15),
        pt(l, 0.33, y - 0.15),
        pt(l, 0.34, y - 0.224),
        pt(0, 0.34, y - 0.224),
        town ? 0xffcd85 : 0xffcd65,
        20,
      )
      if (town) {
        let k = 0
        for (let q of [3.0, 2.29, 1.52, 0.86, 0.21]) {
          const a = 0.318 + k * 0.624,
            d = a + 0.65
          b.face(pt(0, a, q), pt(l, a, q), pt(l, d, q), pt(0, d, q), 0xbcb2a2, 23, l, 0.65)
          b.face(pt(0, d, q), pt(l, d, q), pt(l, d, q - 0.696), pt(0, d, q - 0.696), 0x898474, 23, l, 0.696)
          k++
        }
      }
    },
    2710,
    '江堤 · 缆桩台阶',
  )
  tileWork(
    r,
    decoration,
    293,
    (q) => [q.x, q.z],
    (b, { x, z, l, k, t, town }) => {
      b.origin(x, BASE + 0.12, z, t)
      const L = min(l * 0.5, 8.2)
      for (let a of [-1, 1]) {
        b.box(a * L * 0.67, 0.464, 0, 0.341, 0.962, 0.339, stone)
        b.box(a * L * 0.67, 0.98, 0, 0.438, 0.12, 0.434, ivory)
      }
      for (let h of [0.42, 0.836]) b.box(0, h, 0, L * 1.94, 0.081, 0.094, 0x535d61)
      if (k % 3 === 0) lightPole(b, 0, 0, -0.79, 5.77, true)
      if (k === 1 || k === 5) bench(b, 0, 0, -2.48, 0)
      if (k === 6) pot(b, 0, 0, -1.11, 3.663)
      if (k === 3) b.torus(0, 1.032, -0.166, 0.372, 0.091, 0xee4f16, 14, 0, 1)
      b.origin()
    },
    615,
    '堤岸 · 栏杆',
  )
  tileWork(
    r,
    paths,
    370,
    (q) => [q.x, q.z],
    (b, q) => {
      b.ball(q.x, 0.418, q.z, q.h * 1.2, q.h, q.h, 0x797260, 7, 4)
      b.ball(q.x + 1.71, 1.1, q.z + 1, q.h * 0.876, q.h * 0.68, q.h * 0.9, 0x645f43, 7, 3)
    },
    880,
    '东湖 · 岸石',
  )
}
export function waterfront(r, g) {
  for (let p of g.ports) docks(r, g, p)
  steamship(r, g)
  terrace(r, g)
  crane(r, g, -2785, 2532, 0)
  crane(r, g, -2950, 2855, 0.14)
  crane(r, g, -3545, 3545, 0)
}
