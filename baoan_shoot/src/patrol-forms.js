import { T, P, V, loft } from './kit.js'
import { sparsePanel } from './patrol-detail.js'
import { M, C, both, badges } from './patrol-rig.js'

// Hard-surface silhouettes use cut corners and a real rim bevel so that the
// streetlights pick out a narrow edge even on the dark parts of the chassis.
function prism(outline, depth, bevel) {
  const p = [],
    n = outline.length
  let area = 0,
    x0 = 0,
    y0 = 0
  for (let i = 0; i < n; i++) {
    const [x, y] = outline[i],
      [u, v] = outline[(i + 1) % n]
    area += x * v - y * u
    x0 += x
    y0 += y
  }
  if (area < 0) outline = outline.slice().reverse()
  x0 /= n
  y0 /= n
  const row = (z, k) => outline.map(([x, y]) => [x0 + (x - x0) * k, y0 + (y - y0) * k, z])
  const front = row(depth * 0.5, 1 - bevel),
    back = row(-depth * 0.5, 1 - bevel)
  const triangle = (a, b, c) => p.push(...a, ...b, ...c)
  for (let j = 2; j < n; j++) {
    triangle(front[0], front[j - 1], front[j])
    triangle(back[0], back[j], back[j - 1])
  }
  const rows = bevel > 0 ? [back, row(-depth * 0.36, 1), row(depth * 0.36, 1), front] : [back, front]
  for (let k = 1; k < rows.length; k++) {
    const a = rows[k - 1],
      b = rows[k]
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      triangle(a[i], a[j], b[j])
      triangle(a[i], b[j], b[i])
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const loX = Math.min(...outline.map((q) => q[0])),
    loY = Math.min(...outline.map((q) => q[1]))
  const w = Math.max(...outline.map((q) => q[0])) - loX,
    h = Math.max(...outline.map((q) => q[1])) - loY
  const uv = [],
    shade = []
  for (let i = 0; i < p.length; i += 3) {
    const wall = i / 3 - 6 * (n - 2)
    const ring = Math.floor(wall / (6 * n))
    if (wall < 0) {
      uv.push((p[i] - loX) / w, (p[i + 1] - loY) / h)
      shade.push(1)
    } else {
      const j = wall % 6
      uv.push(j === 0 || j === 3 || j === 5 ? 0 : 1, p[i + 2] / depth + 0.5)
      shade.push(ring === 1 ? 0.9 : 1.21)
    }
  }
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.userData.rim = shade
  g.computeVertexNormals()
  return bevel > 0 ? sparsePanel(g, n) : g
}
export function profile(b, x, y, z, outline, d, c, m = M.armor, a = 0, rx = 0, rz = 0, rim = 0.054) {
  b.mesh(prism(outline, d, rim), x, y, z, c, m, a, rx, rz)
}
export function panel(b, x, y, z, w, h, d, c, m = M.armor, a = 0, rx = 0, rz = 0, cut = 0.17) {
  const u = w * 0.5,
    v = h * 0.5,
    k = Math.min(w, h) * cut
  profile(
    b,
    x,
    y,
    z,
    [
      [-u + k, -v],
      [u - k, -v],
      [u, -v + k],
      [u, v - k],
      [u - k, v],
      [-u + k, v],
      [-u, v - k],
      [-u, -v + k],
    ],
    d,
    c,
    m,
    a,
    rx,
    rz
  )
}
export function shell(b, x, y, z, rows, c, m = M.armor, n = 10, power = 0.57) {
  b.mesh(loft(rows, n, 'y', power, false), x, y, z, c, m)
}
export function cable(b, points, r, c = C.rubber, m = M.rubber, count = 8) {
  const curve = new T.CatmullRomCurve3(points.map((point) => V(...point)))
  b.mesh(new T.TubeGeometry(curve, count, r, 5, false), 0, 0, 0, c, m)
}
export function hingeCap(b, side, x, y, z, r, accent = C.steel) {
  const at = (shift, rad, d, c, m = M.metal, n = 12) =>
    b.cyl((x + shift * r) * side, y, z, r * rad, r * rad, d * r, c, m, n, 0, P)
  at(0, 1, 0.58, C.carbon, M.rubber)
  at(0.29, 0.86, 0.16, C.grey)
  at(0.4, 0.67, 0.15, C.black, M.rubber)
  at(0.5, 0.5, 0.12, accent)
  at(0.56, 0.21, 0.08, C.graphite, M.metal, 6)
  b.detail(() => {
    for (let i = 0; i < 3; i++) {
      const q = i * 2.0944
      b.cyl(
        (x + 0.43 * r) * side,
        y + Math.cos(q) * r * 0.76,
        z + Math.sin(q) * r * 0.76,
        r * 0.057,
        r * 0.057,
        r * 0.095,
        C.silver,
        M.steel,
        6,
        0,
        P
      )
    }
  })
}
export function piston(b, from, to, r, c = C.graphite) {
  const [x, y, z] = from,
    [u, v, w] = to
  const lerp = (t) => [x + (u - x) * t, y + (v - y) * t, z + (w - z) * t]
  b.rod(from, lerp(0.58), r, c, M.metal, 8, r * 1.05)
  b.rod(lerp(0.51), lerp(0.62), r * 1.12, C.carbon, M.rubber, 8)
  b.rod(lerp(0.62), to, r * 0.62, C.silver, M.steel, 8)
  b.rod(lerp(0.91), to, r * 0.91, C.steel, M.metal, 8)
}
export function grille(b, x, y, z, w, h, count = 5, a = 0, rx = 0) {
  b.local(
    x,
    y,
    z,
    a,
    () => {
      b.box(0, 0, 0, w, h, h * 0.055, C.black, M.rubber)
      for (let i = 0; i < count; i++)
        b.box(
          0,
          ((i + 0.5) / count - 0.5) * h,
          h * 0.04,
          w * 0.91,
          (h * 0.41) / count,
          h * 0.085,
          C.grey,
          M.metal,
          0,
          -0.39
        )
    },
    rx
  )
}
// Optical and drivetrain discs lie in the XY plane.
export function disc(b, x, y, z, r, d, c, m = M.metal, n = 14) {
  b.cyl(x, y, z, r, r, d, c, m, n, -P)
}
export function core(b, x, y, z, r, outer = C.steel) {
  disc(b, x, y, z, r, r * 0.47, C.black, M.rubber, 16)
  disc(b, x, y, z - r * 0.25, r * 0.89, r * 0.16, outer, M.metal, 16)
  disc(b, x, y, z - r * 0.34, r * 0.73, r * 0.13, C.carbon, M.rubber, 16)
  b.ring(x, y, z - r * 0.432, r * 0.58, r * 0.069, C.hot, M.heat, 0, 0, 16)
  disc(b, x, y, z - r * 0.43, r * 0.46, r * 0.13, 0xff3115, M.core, 16)
  disc(b, x, y, z - r * 0.51, r * 0.22, r * 0.05, 0xffaf60, M.core, 12)
  b.detail(() => {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * i) / 3
      disc(
        b,
        x + Math.cos(a) * r * 0.83,
        y + Math.sin(a) * r * 0.83,
        z - r * 0.35,
        r * 0.059,
        r * 0.06,
        C.black,
        M.rubber,
        6
      )
    }
  })
}
export function canister(b, x, y, z, h, r, color) {
  b.cyl(x, y, z, r, r, h, color, M.paint, 10)
  for (const s of both) {
    b.cyl(x, y + h * 0.47 * s, z, r * 1.06, r * 1.06, h * 0.085, C.black, M.rubber, 10)
    b.cyl(x, y + h * 0.373 * s, z, r * 1.017, r * 1.017, h * 0.05, C.steel, M.metal, 10)
  }
  b.cyl(x, y + h * 0.54, z, r * 0.38, r * 0.43, h * 0.11, C.graphite, M.metal, 9)
}
export function mark(b, x, y, z, w, h, kind, angle = Math.PI, rx = 0, rz = 0) {
  b.plane(x, y, z, w, h, 0xffffff, badges[kind], angle, rx, null, rz)
}
export function warning(b, x, y, z, w, h, angle = Math.PI, rx = 0) {
  mark(b, x, y, z, w, h, 'hazard', angle, rx)
}
