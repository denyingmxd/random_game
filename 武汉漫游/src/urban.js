import {fields}from './stadia.js'
import {meiWay} from './meiyuan.js'
import {hostelRoad} from './college.js'
import {beachEdge,lingWay} from './ling.js'
import { Batch, M, tint } from './mesh.js'
import {
  cos,
  sin,
  TAU,
  PI,
  rnd,
  level,
  BASE,
  noise,
  hills,
  laneCount,
  round,
  floor,
  sqrt,
  smooth,
  bbox,
  max,
  min,
  abs,
  hypot,
  clamp,
} from './geo.js'

export function tileWork(driver, pieces, size, coord, emit, dist, name) {
  const m = new Map()
  for (let o of pieces) {
    let [x, z] = coord(o)
    const id = floor(x / size) * 4096 + floor(z / size)
    let group = m.get(id)
    if (!group) m.set(id, (group = []))
    group.push(o)
  }
  for (let group of m.values()) {
    const b = new Batch()
    for (let obj of group) emit(b, obj)
    let mesh = b.mesh(driver.mat, driver.scene, name)
    if (mesh && dist > 0) driver.limit(mesh, dist)
  }
}
export function terrain(r, g) {
  const d = g.data
  const center = (p) => [p[0][0], p[0][1]]
  const cut = (p, i, k) => {
    const parts = d.cuts?.[k]?.[i]
    if (!parts) return [p]
    return parts.map((v) => v.map((r) => r.map((u) => u * 0.1)))
  }
  tileWork(
    r,
    d.land.flatMap((p, i) => cut(p, i, 0)),
    3200,
    center,
    (b, p) => b.polygon(p, BASE, 0xf9fbf4, M.GROUND),
    0,
    '江岸 · 陆地',
  )
  tileWork(
    r,
    d.green.flatMap(([type, p], i) => cut(p, i, 1).map((q) => [type, q])),
    1200,
    (v) => center(v[1]),
    (b, [t, p]) => {
      b.polygon(
        p,
        BASE + 0.014 + t * 0.008,
        [0, 0xd1eecc, 0xf5ffdd, 0xc7e5cd, 0x88b688, 0xffcccc, 0xfff6ee][t],
        t === 6 ? M.PAVE : t === 3 ? M.WOODLAND : M.GRASS,
      )
    },
    7350,
    '城市绿地',
  )
  fields(r,g)
  tileWork(
    r,
    g.edges.filter((e) => e.big && !beachEdge(g,e)),
    780,
    (o) => [o.x, o.z],
    (b, e) => {
      let l = hypot(e.X - e.x, e.Z - e.z)
      b.face(
        [e.x, -0.75, e.z],
        [e.X, -0.75, e.Z],
        [e.X, BASE + 0.02, e.Z],
        [e.x, BASE + 0.02, e.z],
        0xafa99b,
        23,
        l,
        4.6,
        0,
        0,
        0x5f6a62,
      )
    },
    4250,
    '岸壁',
  )
  // Small shore polygons also need a visible edge from a boat.
  tileWork(
    r,
    g.edges.filter((e) => !e.big),
    920,
    (e) => [e.x, e.z],
    (b, e) => {
      b.face(
        [e.x, -1, e.z],
        [e.X, -1, e.Z],
        [e.X, BASE, e.Z],
        [e.x, BASE, e.z],
        0x817e64,
        0,
        1,
        1,
        0,
        0,
        0x416057,
      )
    },
    1800,
    '湖岸',
  )
  // Densely tessellate only the hilly portions of the city.
  const seen = new Set()
  for (const hill of hills) {
    const a = new Batch(),
      step = 8
    let z0 = floor((hill.z - hill.l) / step) * step,
      x0 = floor((hill.x - hill.w) / step) * step
    for (let z = z0; z < hill.z + hill.l; z += step)
      for (let x = x0; x < hill.x + hill.w; x += step) {
        const k = x * 30000 + z
        if (seen.has(k)) continue
        const y = level(x, z),
          a1 = level(x + step, z),
          a2 = level(x + step, z + step),
          a3 = level(x, z + step)
        if (max(y, a1, a2, a3) < BASE + 0.015 || g.wet(x + step / 2, z + step / 2)) continue
        seen.add(k)
        if(d.cuts?.[2]?.[k]){
          for(let p of cut(null,k,2)){
            const u=bbox(p[0])
            if(g.wet(u.cx,u.cz)&&u.cx>7175&&u.cx<7378&&u.cz>413&&u.cz<537) continue
            a.polygon(p,level,0xdcf8c5,M.WOODLAND)
          }
          continue
        }
        a.face(
          [x, y, z],
          [x + step, a1, z],
          [x + step, a2, z + step],
          [x, a3, z + step],
          0xdcf8c5,
          M.WOODLAND,
        )
      }
    let mesh = a.mesh(r.mat, r.scene, '山脊')
    if (mesh) r.limit(mesh, 7200)
  }
}
function joins(path, i, off) {
  const q = path.p,
    k = i * 2
  let ax = q[k],
    az = q[k + 1],
    a = i === 0 ? k + 2 : k - 2,
    d = i === 0 ? -1 : 1
  let dx = (ax - q[a]) * d,
    dz = (az - q[a + 1]) * d,
    l = hypot(dx, dz) || 1
  dx /= l
  dz /= l
  if (k + 2 < q.length && k > 0) {
    let vx = q[k + 2] - ax,
      vz = q[k + 3] - az,
      t = hypot(vx, vz) || 1
    vx /= t
    vz /= t
    let m = max(0.68, 1 + vx * dx + vz * dz)
    dx = (dx + vx) / m
    dz = (dz + vz) / m
  }
  return [ax - dz * off, az + dx * off]
}
const roadCo = (x, z, h) => [x, level(x, z) + h, z]
const lift = [0.25, 0.224, 0.201, 0.183, 0.168, 0.151, 0.139, 0.121, 0.111]
export function paintRoad(b, r) {
  if (r.gate || r.bridge || r.f & 8 || lingWay(r.sid)||hostelRoad(r.sid)||meiWay(r.sid)) return
  const w = r.w,
    kind = r.k,
    path = r.path,
    p = path.p
  const lanes = laneCount(r)
  const key = kind < 5 ? 40 + lanes + (r.f & 1 ? 8 : 0) : kind === 5 ? 1 : kind === 8 ? 34 : 2
  const col =
    kind === 6 ? 0xf3e6d6 : kind === 7 ? 0xd7ccba : kind === 8 ? 0x716959 : kind === 5 ? 0xededec : 0xfdfdfc
  const sidewalk = !r.profile && kind <= 4 && !(r.f & 4) && kind !== 0
  let h = lift[kind]
  if (r.f & 2) h += 0.05
  let L = joins(path, 0, -w / 2),
    R = joins(path, 0, w / 2)
  let sl = sidewalk ? joins(path, 0, -w / 2 - 2.3) : null,
    sr = sidewalk ? joins(path, 0, w / 2 + 2.3) : null
  for (let i = 1; i < path.ds.length; i++) {
    const A = joins(path, i, -w / 2),
      B = joins(path, i, w / 2)
    const a = path.ds[i - 1],
      l = path.ds[i] - a
    const hill = hills.some(
      (q) =>
        abs(p[2 * i] - q.x) < q.w + min(l, 190) + 20 && abs(p[2 * i + 1] - q.z) < q.l + min(l, 190) + 20,
    )
    const steps = hill || r.profile ? min(250, Math.ceil(l / (r.tube ? 2.5 : r.profile ? 7 : 5))) : 1
    if (sidewalk) {
      let nsl = joins(path, i, -w / 2 - 2.3),
        nsr = joins(path, i, w / 2 + 2.3)
      strand(sl, L, nsl, A, 0.097, 0xeedfc9, 2)
      strand(R, sr, B, nsr, 0.097, 0xeedfc9, 2)
      sl = nsl
      sr = nsr
    }
    strand(L, R, A, B, h, col, key, true)
    function strand(ll, rr, aa, bb, h, c, mat, mid = false) {
      const cols = hill && mid ? max(1, Math.ceil(w / 5)) : 1
      let pt = (u, t) => {
        let x0 = ll[0] + (rr[0] - ll[0]) * u,
          x1 = aa[0] + (bb[0] - aa[0]) * u,
          z0 = ll[1] + (rr[1] - ll[1]) * u,
          z1 = aa[1] + (bb[1] - aa[1]) * u
        const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t
        if (r.tube) return [x, r.roadY(a + t*l, x, z) - 0.024, z]
        return roadCo(x, z, h + (r.profile ? r.rise(a + t * l) : 0))
      }
      for (let j = 0; j < cols; j++) {
        let lo = j / cols,
          hi = (j + 1) / cols,
          A = pt(lo, 0),
          B = pt(hi, 0)
        for (let s = 1; s <= steps; s++) {
          let D = pt(lo, s / steps),
            C = pt(hi, s / steps)
          b.face(A, B, C, D, c, mat, 1 / cols, l / steps, lo, a + ((s - 1) * l) / steps)
          if (r.f & 2 && mid && !r.profile) {
            if (j === 0) b.face([A[0], -0.7, A[2]], [D[0], -0.7, D[2]], D, A, 0xa29886)
            if (j === cols - 1) b.face([B[0], -0.7, B[2]], [C[0], -0.7, C[2]], C, B, 0xa29886)
          }
          A = D
          B = C
        }
      }
    }
    L = A
    R = B
  }
}
export function streets(r, g) {
  for (let k = 0; k < 2; k++)
    tileWork(
      r,
      g.routes.filter((v) => (k ? v.k >= 5 : v.k < 5)),
      k ? 790 : 1250,
      (v) => [v.path.box.cx, v.path.box.cz],
      paintRoad,
      k ? 2350 : 6420,
      k ? '里巷步道' : '市区道路',
    )
}
const colors = [
  [0xe4d7c3, 0xf0dfc9, 0xffffff, 0xe1e8ec, 0xc6b4a3],
  [0xfff7ed, 0xe6dcce, 0xe6e4e1, 0xfff2e0, 0xedddc9],
  [0xe8dfce, 0xead8bc, 0xe2e4de, 0xfff4d8, 0xe1cabc],
  [0xc7e1f0, 0xaee0eb, 0x9abfcf, 0xcde5e7, 0xdde5eb],
  [0xe1dbcf, 0xf8e1c4, 0xffffff, 0xfbd7b8, 0xd6baab],
  [0xd3d4d4, 0xf1e8d8, 0xece6e0, 0xdbc8a6],
  [0xccb895, 0xe3cbb0, 0xb69a89, 0xe0d6c4],
  [0xdb9955, 0xf0d89e, 0xead9ab, 0xe3b07a],
  [0xaed8ea, 0xcce4ff, 0x9dc9ec, 0xfdede1],
]
const materials = [M.FLAT, M.HOME, M.STONE, M.GLASS, M.BRICK, M.WHITE, M.WALL, M.WALL, M.TOWER]
import {shade as westPortal}from './hanlin.js'
function block(b, q) {
  if(q.osm===2971642228)return westPortal(b,q)
  const { p, kind: k, top, base, h, cx, cz } = q
  const C = colors[k],
    v = noise(cx, cz),
    col = q.envelope?.[0]||C[floor(C.length * v)]
  const office=k===2 && !q.canopy && h>6.1
  const mat = office ? (v>.68 ? M.RIBBON : M.OFFICE) : materials[k],
    lo = q.through?q.through:q.part ? base-.021 : q.canopy ? top - 0.3 : base < BASE + 0.001 ? BASE - 0.15 : BASE - 0.36
  const ao = tint(col, k === 3 || k === 8 ? 0.69 : 0.72)
  let roof = [0x9b9892, 0xb8b4ad, 0xb7aea1, 0x898d91, 0x817365, 0x9da9af, 0x9b8a7c, 0x414858, 0x808b96][k]
  if(q.envelope?.[1])roof=q.envelope[1]
  const roofShape=q.envelope?.[2]
  let v0 = h + base - lo
  let high = k === 3 || k === 8
  let rep = k === 0 ? 18 : k === 1 ? 20 : k === 4 ? 11.7 : 3.56
  let units =
    k === 0 || k === 1 || k === 4
      ? round(h / (rep / (k === 4 ? 3 : 6))) * (rep / (k === 4 ? 3 : 6)) + (base - lo)
      : v0
  if (units <= 1) units = v0
  let long = 0,
    first = 2
  for (let j = p.length - 2, i = 2; i < p.length; j = i, i += 2) {
    let x = p[j],
      z = p[j + 1],
      a = p[i],
      d = p[i + 1],
      l = hypot(a - x, d - z)
    if (l > long) {
      long = l
      first = j
    }
    if (l < 0.02) continue
    let tw = k === 4 ? max(1, round(l / 3.28)) * 3.28 : l
    if(office){
      const n=max(2,round(h/3.54)),m=max(1,round(l/(v>.68?2.37:3.31)))
      const foot=(lo-base)*n/h
      b.face([x, lo, z], [a, lo, d], [a, top, d], [x, top, z], col, mat, m, n-foot, 0, foot, ao)
    }else b.face([x, lo, z], [a, lo, d], [a, top, d], [x, top, z], col, mat, tw, units, 0, lo - base, ao)
  }
  let ring = p.slice(2)
  if(q.through){
    b.polygon([ring],lo,0xb7b6ae,M.WALL)
    for(let a of q.feet){
      for(let j=a.length-2,i=0;i<a.length;j=i,i+=2){
        const x=a[j],z=a[j+1],u=a[i],v=a[i+1],l=hypot(u-x,v-z)
        b.face([x,q.lowerBase,z],[u,q.lowerBase,v],[u,lo,v],[x,lo,z],col,M.WALL,l,lo-q.lowerBase,0,0,ao)
        b.beam([x,lo-.265,z],[u,lo-.265,v],.066,0x574e44,5)
        if(l>3.678)b.beam([x,lo-.365,z],[u,lo-.365,v],.028,0xffcf87,4,M.NEON)
      }
    }
  }
  if (q.canopy) {
    b.polygon([ring], top, 0xa7a89e, M.METAL)
    b.polygon([ring], lo, 0xcacdc8)
    for (let i = 0; i < ring.length; i += 2) {
      if (i > 0 && hypot(ring[i] - ring[i - 2], ring[i + 1] - ring[i - 1]) < 4) continue
      b.box(ring[i], (base + lo) * 0.5, ring[i + 1], 0.14, lo - base, 0.14, 0xa5a49c, M.METAL)
    }
    return
  }
  if(!q.parts && !q.part && ((roofShape===1 || roofShape===2)||(!roofShape&&(k===4||k===7||(k===6&&v>.55))))&&ring.length===8&&long<108){
    let idx = (first - 2) / 2
    let [a1, b1, c1, d1] = [0, 1, 2, 3].map((i) => {
      let j = ((idx + i) % 4) * 2
      return [ring[j], top, ring[j + 1]]
    })
    const height = clamp(min(long, h) * 0.18, 1.05, 3.4)
    const end = (a, d) => [(a[0] + d[0]) / 2, top + height, (a[2] + d[2]) / 2]
    let u = end(a1, d1),
      v1 = end(b1, c1),
      tile = q.envelope?.[1]||(k === 4 ? (v > 0.25 ? 0x9a4731 : 0x4e5863) : 0x495659)
    if(roofShape===2){
      for(const i of [0,2]){
        const delta=(u[i]-v1[i])*.16
        u[i]-=delta;v1[i]+=delta
      }
    }
    b.face(a1, b1, v1, u, tile, 17, long, 4)
    b.face(c1, d1, u, v1, tile, 17, long, 4)
    b.tri(a1, d1, u, col)
    b.tri(b1, c1, v1, col)
  } else {
    q.flat = true
    b.polygon([ring], top, tint(roof, 0.86 + v * 0.23), M.ROOF)
  }
  if(q.part){
    // A slim parapet emphasizes the step at each setback, without
    // projecting a whole tower roof over a lower podium.
    if(h>8)for(let j=ring.length-2,i=0;i<ring.length;j=i,i+=2){
      const x=ring[j],z=ring[j+1],X=ring[i],Z=ring[i+1]
      b.face([x,top-.7,z],[X,top-.7,Z],[X,top+.31,Z],[x,top+.31,z],tint(col,.87),M.METAL)
    }
  }
  if (!q.parts && (h >= 64 || (high && h > 27)) && long > 13 && q.X - q.x > 13 && q.Z - q.z > 13) {
    const w = min(13, (q.X - q.x) * 0.32),
      l = min(10, (q.Z - q.z) * 0.34)
    b.box(cx, top + 1.86, cz, w, 3.9, l, 0xb3b2a9)
    if (high || h > 118)
      (b.cyl(cx, top + 6, cz, 0.31, 8.2, 0xe0e1df, 5, 0, 0.14),
        b.cyl(cx, top + 10, cz, 0.5, 1.05, 0xff3e32, 6, 37))
  }
}
export function metropolis(r, g) {
  const a = [],
    b = [],
    c = []
  for (let v of g.build) {
    if (v.site) continue
    if (v.h > 86) a.push(v)
    else if (v.h >= 29) b.push(v)
    else c.push(v)
  }
  for(const part of g.towerParts)if(!part.site)(part.top>85?a:b).push(part)
  const fn = (q) => [q.cx, q.cz]
  tileWork(r, a, 1310, fn, block, 8950, '天际线')
  tileWork(r, b, 830, fn, block, 5550, '楼群')
  tileWork(r, c, 700, fn, block, 3120, '街坊')
}
