import { M, Tiles, tint } from './mesh.js'
import { abs, PI, TAU, min, max, cos, sin, hypot, level, noise, project } from './geo.js'

// Design details use the mapped shoreline and mapped footways. The furniture,
// species, railings and path colour are an interpretation, not an inventory.
const trails = new Set([
  98845192, 98845193, 98845208, 635793281, 635793280, 645296910, 645296904, 1028110751, 1175591010,
  1175591014, 1497401687, 1497401693, 1497401695, 853597185, 1123508069, 443492432, 1479297395, 1530735412,
  1529519205,
])
const deep = 0x2c5757,
  bronze = 0x976139,
  cream = 0xf6e8ce
const anchors = [
  [6093, 7488, '南湖 · 狮子山', 98845192, 1],
  [6927, 5903, '南湖 · 北岸', 1497401687, 1],
  [7880, 8147, '南湖绿道', 853597185, -1],
  [4239, 5408, '南湖幸福湾', 645296910, 1],
]
const bench = (b, u, v, d = 1) => {
  for (let i of [-1, 1]) {
    b.box(u + 0.83 * i, 0.245, v, 0.095, 0.49, 0.51, deep, 21)
    b.box(u + 0.83 * i, 0.69, v - 0.246 * d, 0.068, 0.46, 0.073, deep, 21)
  }
  for (let j = -2; j <= 2; j++) b.box(u, 0.492, v + j * 0.105, 2.24, 0.069, 0.093, bronze)
  for (let j = 0; j < 3; j++) b.box(u, 0.609 + j * 0.129, v - d * 0.23, 2.23, 0.111, 0.067, 0xae7045)
}
const lamp = (b, x, z) => {
  b.cyl(x, 2.45, z, 0.081, 5, 0x435751, 6, 21, 0.06)
  b.cyl(x, 0.432, z, 0.134, 0.88, deep, 8, 21, 0.115)
  b.cyl(x, 5.03, z, 0.162, 0.67, 0xffefc4, 8, M.LAMP, 0.26)
  b.cyl(x, 5.42, z, 0.34, 0.125, deep, 8, 21, 0.21)
  b.cyl(x, 5.69, z, 0.094, 0.48, deep, 8, 21, 0.017)
}
function trail(tiles, g, r) {
  const path = r.path,
    east = r.sid === 853597185,
    dy = r.f & 2 ? 0.191 : east ? 0.246 : 0.156
  const w = east ? 1.2 : r.w * 0.5
  const tone =
    r.f & 2 ? 0xa0714d : r.name === '南湖绿道' ? 0xb75a44 : r.sid === 98845192 ? 0xb08866 : 0xba674e
  let last
  const pts = [...path.ds]
  for (let s = 5; s < path.len; s += 5) pts.push(s)
  pts.sort((a, b) => a - b)
  for (let s of pts) {
    if (last && s - last.s < 0.025) continue
    const p = path.at(s),
      a = path.at(s - 0.6),
      c = path.at(s + 0.6)
    const l = hypot(c.x - a.x, c.z - a.z) || 1,
      dx = (c.x - a.x) / l,
      dz = (c.z - a.z) / l
    const row = [-w + 0.013, -w + 0.12, -w + 0.195, w - 0.195, w - 0.12, w - 0.013].map((o) => {
      const x = p.x - dz * o,
        z = p.z + dx * o
      return [x, level(x, z) + dy, z]
    })
    if (last) {
      let b = tiles.get(p.x, p.z)
      for (let j = 0; j < 5; j++) {
        const col = j === 2 ? tone : j % 2 ? cream : 0x76604c
        b.face(
          last.row[j],
          last.row[j + 1],
          row[j + 1],
          row[j],
          col,
          j === 2 ? M.PAVE : 0,
          2 * w,
          s - last.s,
          0,
          last.s,
        )
      }
    }
    last = { row, s }
  }
  for (let s = 11; s < path.len - 3; s += 35) {
    const p = path.at(s)
    if (anchors.some(([x, z]) => hypot(x - p.x, z - p.z) < 19)) continue
    if (r.f & 2) continue
    const bank = path.at(s, w + 4),
      sign = east ? -1 : g.wet(bank.x, bank.z) ? -1 : 1
    const p2 = path.at(s, (w + 0.74) * sign)
    let car = g.nearest(p2.x, p2.z, { radius: 10, maxKind: 5 })
    if ((car && car.d < car.r.w / 2 + 0.88) || g.wet(p2.x, p2.z) || g.collision(p2.x, p2.z, 0.6)) continue
    let b = tiles.get(p2.x, p2.z)
    b.origin(p2.x, level(p2.x, p2.z) + 0.11, p2.z, Math.atan2(p.dz, p.dx))
    lamp(b, 0, 0)
    if (noise(s, p.x) < 0.23) bench(b, 2.67, 0, -sign)
    b.origin()
  }
}
// Step the quay down to the waterline. Keep elements on the water side
// within 2.6 m of land, outside the navigable boat lane.
function edgeDetail(tiles, g, e) {
  const dx = e.X - e.x,
    dz = e.Z - e.z,
    len = hypot(dx, dz)
  if (len < 0.6) return
  const u = dx / len,
    v = dz / len,
    midX = (e.x + e.X) / 2,
    midZ = (e.z + e.Z) / 2
  const sign = g.wet(midX - 0.35 * v, midZ + 0.35 * u) ? 1 : -1
  const b = tiles.get(midX, midZ)
  b.origin(midX, 0, midZ, Math.atan2(dz, dx))
  const w = len / 2,
    H = level(midX, midZ)
  const cap = H + 0.064
  const isPark = anchors.some(([x, z]) => project(x, z, e.x, e.z, e.X, e.Z).d < 19)
  const n = g.nearest(midX, midZ, { maxKind: 7, radius: 24, valid: (r) => trails.has(r.sid) })
  const rail = (isPark || (n && n.d < 11)) && len > 2
  b.face(
    [-w, -0.39, sign * 1.88],
    [w, -0.39, sign * 1.88],
    [w, H, 0.08 * sign],
    [-w, H, 0.08 * sign],
    rail ? 0xb5a693 : 0x879272,
    rail ? M.WALL : M.WOODLAND,
    len,
    H + 0.3,
  )
  if (rail) {
    b.box(0, H - 0.019, 0, len + 0.13, 0.184, 0.51, 0xc5bba7)
    const small = 2.6
    for (let y of [0.44, 0.71, 0.95]) b.box(0, cap + y, 0, len, 0.037, 0.037, deep, 21)
    b.box(0, cap + 1.1, 0, len, 0.094, 0.117, bronze, 21)
    for (let i = -w; i < w; i += small) {
      b.box(i, cap + 0.53, 0, 0.091, 1.07, 0.093, deep, 21)
      b.box(i, cap + 0.092, 0, 0.179, 0.184, 0.182, 0x4d615b, 21)
    }
  }
  b.origin()
  if (len < 3) return
  for (let s = 1.3; s < len; s += 5.9) {
    const x = e.x + s * u,
      z = e.z + s * v,
      k = noise(x, z)
    if (k > (rail ? 0.19 : 0.46)) continue
    const px = x - v * sign * 2.06,
      pz = z + u * sign * 2.06
    if (!g.wet(px, pz)) continue
    const m = tiles.get(px, pz)
    m.origin(px, 0, pz, Math.atan2(dz, dx))
    if (k < 0.088) {
      for (let j = 0; j < 9; j++) {
        const t = noise(x + j, z),
          p = (t - 0.5) * 3.12,
          q = (noise(j + x, z + 2) - 0.5) * 0.8
        m.cyl(p, 0.061 + t * 0.04, q, 0.18 + 0.12 * t, 0.041, tint(0x548448, 0.79 + t * 0.35), 7)
        if (j % 4 === 1) {
          m.cyl(p, 0.205, q, 0.016, 0.39, 0x438248, 5)
          m.cyl(p, 0.4, q, 0.051, 0.195, 0xf69ca4, 7, 0, 0.161)
          m.cyl(p, 0.472, q, 0.061, 0.104, 0xffe2a3, 6)
        }
      }
    } else {
      for (let j = 0; j < 15; j++) {
        const t = noise(x + j, z),
          a = (j - 7) * 0.159,
          l = 0.39 + 1.21 * t,
          sz = (t - 0.5) * 0.82
        m.tri(
          [a - 0.119, 0, sz],
          [a + 0.102, 0, sz - 0.05],
          [a + 0.23, l, sz + 0.11],
          tint(0x73933d, 0.8 + t * 0.4),
        )
        m.tri([a, 0, sz - 0.113], [a, 0, sz + 0.137], [a - 0.29, l * 0.78, sz - 0.14], 0x81974b)
        if (t > 0.77) m.cyl(a + 0.19, l - 0.04, sz + 0.09, 0.039, 0.303, 0xc5a868, 4)
      }
    }
    m.origin()
  }
}
function restStop(b, r, sign, title, sg, g, x, z) {
  const q = r.path.nearest(x, z)
  const theta = Math.atan2(q.dz, q.dx) + (sign === 1 ? 0 : PI)
  const y = level(x, z)
  const offset = r.sid === 853597185 ? 3.85 : r.sid === 98845192 ? 0.62 : 0
  b.origin(q.x - sin(theta) * offset, y + 0.165, q.z + cos(theta) * offset, theta)
  const P = (a, v) => [
    q.x + cos(theta) * a - sin(theta) * (v + offset),
    q.z + sin(theta) * a + cos(theta) * (v + offset),
  ]
  const square = (a, v, w, l) => {
    for (let du of [-0.5, 0.5])
      for (let dv of [-0.5, 0.5]) if (g.wet(...P(a + du * w, v + dv * l))) return false
    b.box(a, -0.087, v, w, 0.165, l, 0xc7b092, M.PAVE)
    for (let i = -w / 2; i < w / 2; i += 0.268) b.box(a + i, 0.001, v, 0.015, 0.015, l, bronze)
    return true
  }
  for (let j of [-1, 1]) {
    const d = square(j * 4.04, 2.28, 4.55, 1.52)
    if (d) bench(b, j * 4.03, 2.39)
    else bench(b, j * 4.21, -2.25)
    lamp(b, j * 7.1, -1.91)
    if (offset === 0 && !g.wet(...P(j * 7.8, -3.33))) {
      b.box(j * 7.8, 0.21, -3.33, 4.61, 0.46, 1.34, 0xc3b49c, M.WALL)
      for (let i = 0; i < 7; i++) {
        let a = j * 7.8 + 0.612 * (i - 3)
        b.ball(a, 0.68, -3.33, 0.51, 0.43, 0.54, i % 3 ? 0x57813e : 0x698d45, 7, 3)
        b.ball(a, 0.88, -2.92, 0.24, 0.15, 0.2, i % 2 ? 0xe78d72 : 0xf7c363, 6, 3)
      }
    }
  }
  const u = 5.6
  b.box(u, 1.26, -1.92, 1.89, 2.46, 0.19, deep, M.METAL)
  b.box(u, 2.483, -1.92, 2.11, 0.067, 0.318, bronze)
  b.wall(u, 2.072, -1.8, 1.78, 0.44, 0xffffff, M.SIGN, 0, sg.get(title, '#194e51', '#fff2cc'))
  b.wall(u, 0.863, -1.81, 1.62, 1.54, cream)
  for (let j = 0; j < 4; j++) b.box(u + 0.117, 0.38 + j * 0.078, -1.79, 1.04, 0.031, 0.02, deep)
  b.box(u, 1.15, -1.782, 1.24, 0.52, 0.026, 0x549da0, 0, 0.26)
  b.box(u - 0.37, 1.22, -1.76, 0.13, 0.13, 0.029, 0xc64e18)
  b.origin()
}
export function lakeside(renderer, g) {
  const tiles = new Tiles(470)
  for (let r of g.routes) if (trails.has(r.sid)) trail(tiles, g, r)
  for (let e of g.edges) {
    const n = g.lakeNames.get(e.j)
    if (n === '南湖' || n === '南湖幸福湾') edgeDetail(tiles, g, e)
  }
  for (const [x, z, n, id, sign] of anchors) {
    const r = g.routes.find((r) => r.sid === id)
    if (r) restStop(tiles.get(x, z), r, sign, n, renderer.signs, g, x, z)
  }
  tiles.finish(renderer, 1460, '南湖 · 环湖步道与岸线')
}
