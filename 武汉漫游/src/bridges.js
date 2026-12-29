// Bridge profiles share their exact metre paths with traffic and road physics.
import { Batch, M, tint } from './mesh.js'
import {promenade} from './promenades.js'
import { PI, TAU, hypot, angle, sin, cos, round, max, min, mix, BASE, level, abs, clamp } from './geo.js'
const white = 0xe9eade,
  metal = 0x53616b,
  stone = 0xc8bb9e,
  red = 0xe74721,
  amber = 0xffcb71
const styles = {
  first: 0x60746c,
  tianxing: 0x698091,
  red: 0xef4a1c,
  gold: 0xed971b,
  second: 0xd9e1dc,
  steel: 0x5b97a5,
  moon: 0xf9f3ec,
  arch: 0x44a0c3,
  rainbow: 0xe72c20,
  white: 0xf1eee3,
  triple: 0xf2f4ed,
  blue: 0x8bbcdc,
  beam: 0xd6cab2,
}
function pt(b, s, u, y) {
  const p = b.at(s, u)
  return [p.x, y, p.z]
}
function frame(b, q, s) {
  const p = b.at(s)
  q.origin(p.x, 0, p.z, Math.atan2(p.dz, p.dx))
}
function emit(r, b, m, dist, label) {
  const a = m.mesh(r.mat, r.scene, b.name + label)
  if (a) r.limit(a, dist)
}
function pillar(g, m, b, s, w, d, y, color = 0xc9c3b6, foot = true) {
  const { x, z } = b.at(s)
  frame(b, m, s)
  m.box(0, (y - 2) * 0.5, 0, d, y + 2, w, color)
  for (let i of [-1, 1]) m.cyl(0, (y - 2) * 0.5, i * w * 0.5, d * 0.5, y + 2, color, 10)
  if (foot) {
    m.box(0, 0.66, 0, d + 1.35, 3.9, w + 2, 0x8c8576)
    m.box(0, 2.62, 0, d + 1.5, 0.34, w + 2.3, 0xeee1bf)
  }
  m.box(0, y - 0.74, 0, d + 1.08, 1.49, w + 3.4, 0xddd8ca)
  m.origin()
  if (g.wet(x, z)) g.piers.push({ x, z, r: Math.max(3.8, w * 0.48), s, b })
}
function surface(r, g, b) {
  const k = b.i,
    w = b.w / 2,
    road = w - 2.65,
    h = b.h,
    body = styles[b.type],
    m = new Batch(),
    details = new Batch(),
    light = new Batch()
  const steps = Math.ceil(b.len / 13)
  let prev
  const stations = Array.from({ length: steps + 1 }, (_, i) => (i * b.len) / steps)
  if (b.stair) stations.push(b.accessS - 1.55, b.accessS + 1.55)
  for(const v of b.openings||[])stations.push(v.s-1.48,v.s+1.48)
  stations.sort((x, z) => x - z)
  for (const s of stations) {
    const y = b.height(s)
    const p = (u) => pt(b, s, u, y),
      a = (u) => pt(b, s, u, y - 1.44),
      z = (u, v) => pt(b, s, u, y + v)
    if (prev) {
      const q = prev
      const span = s - prev.s
      m.face(
        q.p(-road),
        q.p(road),
        p(road),
        p(-road),
        0xffffff,
        40 + clamp(2 * round(road / 3.46), 2, 6),
        1,
        span,
        0,
        q.s,
      )
      m.face(q.a(w), q.a(-w), a(-w), a(w), 0x655e53)
      for (const side of [-1, 1]) {
        const v = side * w,
          t = side * road
        m.face(q.z(t, 0.13), q.z(v, 0.13), z(v, 0.13), z(t, 0.13), 0xeee1ca, M.PAVE)
        m.face(q.p(t), q.z(t, 0.13), z(t, 0.13), p(t), 0xaba99e)
        m.face(q.a(v), a(v), z(v, 0.13), q.z(v, 0.13), body)
        m.face(
          q.z(v + 0.06 * side, -0.99),
          q.z(v + 0.06 * side, -0.19),
          z(v + 0.06 * side, -0.19),
          z(v + 0.06 * side, -0.99),
          k === 0 ? 0xffd889 : 0xffb365,
          M.NEON,
        )
        const mid=(q.s+s)*.5
        if(k===0||k===4){
          const line=(offset)=>side*(road+offset)
          const paint=(a,d,h,c)=>m.face(q.z(line(a),h),q.z(line(d),h),z(line(d),h),z(line(a),h),c)
          paint(.149,1.366,.148,k===0?0x748f80:0x738e8f)
          paint(1.384,1.46,.154,0xf4efe9)
        }
        const gap=b.openings?.some(v=>v.side===side&&abs(mid-v.s)<1.4799)
        if (!gap&&!(b.stair && side === 1 && abs(mid - b.accessS) < 1.55)) {
          m.face(q.z(v, 0), z(v, 0), z(v, 0.45), q.z(v, 0.45), 0xb1a995)
          m.beam(q.z(v, 1.36), z(v, 1.36), 0.123, k === 0 ? 0x60766c : 0xe9e6dd, 4)
          for (let x of [0.65, 0.88, 1.1])
            details.beam(q.z(v, x), z(v, x), 0.043, k === 0 ? 0x788e80 : 0xc6ccca, 4)
          for (let e = 0; e < 5; e++) {
            let st = q.s + (e / 5) * span,
              Y = b.height(st)
            const u = b.at(st, v)
            details.box(u.x, Y + 0.86, u.z, 0.107, 1.1, 0.107, 0x99a699)
          }
        }
        if (k !== 0) {
          m.face(q.z(t, 0.02), z(t, 0.02), z(t, 0.79), q.z(t, 0.79), 0xd2ccb8)
          m.beam(q.z(t, 0.89), z(t, 0.89), 0.077, 0xd9d7ca)
        } else {
          details.beam(q.z(t, 0.98), z(t, 0.98), 0.058, 0x7d897f)
          details.beam(q.z(t, 0.56), z(t, 0.56), 0.034, 0x879488)
        }
      }
    }
    prev = { s, p, a, z }
  }
  // Concrete approach viaducts, kept separate from tower and river piers.
  for (let s = 28; s < b.len - 22; s += 38) {
    if (s > b.a - 12 && s < b.b + 12) continue
    if ((k === 0 && abs(s-b.focus)<587)||(b.type === 'tianxing' && abs(s - b.focus) < 552)) continue
    let y = b.height(s) - 1.4,
      q = b.at(s)
    if (y < level(q.x, q.z) + 1) continue
    frame(b, m, s)
    if(k===6) m.box(0,(y+2.8)/2,0,2.55,y-2.8,3.64,0xbebaba)
    else for (let d of [-1, 1]) m.box(0, (y + 2.8) / 2, d * road * 0.56, 2.14, y - 2.8, 2.84, 0xafa99e)
    m.box(0, y - 0.87, 0, 2.55, 1.78, road * 1.74, 0xc4bcb2)
    m.origin()
  }
  // A rhythm of paired streetlamps and illuminated lane edges.
  for (let s = 14; s < b.len - 4; s += k === 0 ? 29.8 : 37.3) {
    const y = b.height(s)
    frame(b, light, s)
    for (let d of [-1, 1]) {
      let w = d * (road + 0.2)
      if (k === 0) {
        light.cyl(0, y + 3.25, w, 0.143, 6.58, 0x35615c, 7, 0, 0.083)
        light.cyl(0, y + 0.54, w, 0.239, 1.02, 0x5b7974, 8)
        light.cyl(0, y + 6.72, w, 0.25, 0.39, 0x224b48, 7, 0, 0.33)
        light.ball(0, y + 7.11, w, 0.345, 0.49, 0.345, 0xfff9d8, 7, 5, 16)
        for (let j of [-1, 1]) {
          light.beam([0, y + 5.21, w], [0, y + 5.97, w + j], 0.082, 0x295c55, 5)
          light.ball(0, y + 6.12, w + j, 0.263, 0.334, 0.263, 0xfff9da, 7, 4, 16)
        }
      } else {
        light.beam([0, y + 0.5, w], [0, y + 9, w - d * 0.57], 0.136, 0xc1cace, 5, 21, 0.068)
        light.beam([0, y + 9, w - d * 0.57], [0, y + 9.72, w - d * 3.5], 0.095, 0xdfdfdc)
        light.box(0, y + 9.65, w - d * 3.48, 0.51, 0.176, 1.23, 0xffefca, M.LAMP)
      }
    }
  }
  emit(r, b, m, 7800, ' • 桥体')
  emit(r, b, details, 1540, ' • 步道')
  emit(r, b, light, 2450, ' • 桥灯')
}
function truss(g, b, r, m) {
  const h = b.h - 1.36,
    rail = h - 12.2,
    a = b.focus - 576,
    c = a + 1152,
    color = 0x648275,
    dark = 0x4d655f
  for (let s = a + 128; s < c - 4; s += 128) pillar(g, m, b, s, 17.4, 7.8, rail - 0.05, 0xc2bcaf)
  for (let i = 0; i < 90; i++) {
    let s = a + 12.8 * i,
      t = s + 12.8
    const p = (u, y) => pt(b, s, u, y),
      q = (u, y) => pt(b, t, u, y)
    m.face(p(9, rail), p(-9, rail), q(-9, rail), q(9, rail), 0x6b716b)
    for (let d of [-1, 1]) {
      let w = d * 9.8
      m.beam(p(w, rail), q(w, rail), 1.02, 0xb6aa79, 4, M.NEON)
      m.beam(p(w, h - 0.4), q(w, h - 0.4), 0.81, 0xf0c275, 4, M.NEON)
      m.beam(p(w, rail), p(w, h), 0.56, dark, 4)
      m.beam(p(w + d * 0.46, rail), q(w + d * 0.46, h), 0.219, 0xffd694, 4, M.NEON)
      m.beam(p(w, h), q(w, rail), 0.494, color, 4)
      m.beam(p(w, rail), q(w, h), 0.443, color, 4)
      m.beam(p(w + d * 0.76, rail), q(w + d * 0.76, rail), 0.149, 0xffd075, 4, M.NEON)
      for (let j of [-0.78, 0.78])
        m.beam(p(d * 3 + j, rail + 0.14), q(d * 3 + j, rail + 0.14), 0.119, 0x48463f)
    }
    m.beam(p(-10.1, rail), p(10.1, rail), 0.73, dark)
    m.beam(p(-10, rail), q(10, rail), 0.414, color)
  }
  // Pale bridgehead towers, tinted green eaves, lantern crowns and red finials.
  for (const s of [a, c]) {
    pillar(g, m, b, s, 19, 13.5, rail, 0xcabd9b)
    frame(b, m, s)
    m.box(0, rail + 5.4, 0, 13.7, 12.8, 23, 0x9d8f73)
    for (let d of [-1, 1]) {
      const u = d * 15.46
      m.box(0, b.h * 0.5, u, 12, b.h + 1.6, 7.8, 0xb9aa89)
      m.box(0, rail - 0.43, u, 12.8, 2.13, 9.1, 0xd7c29b)
      m.box(0, b.h + 3.85, u, 10.55, 10.84, 6.56, 0xede1bf)
      m.box(0, b.h + 5.18, u, 11.25, 0.52, 7.39, 0xdecba3)
      m.box(0, b.h + 0.08, u, 12.7, 1.34, 8.13, 0xd6c8ae)
      for (let v = -1; v <= 1; v++) {
        m.box(v * 2.55, b.h + 5.3, u + d * 3.29, 1.34, 4.69, 0.13, 0x314554, M.PANE)
        for (let l of [-1, 1]) {
          m.box(l * 5.29, b.h + 5.3, u + v * 1.84, 0.15, 4.6, 0.79, 0x434d56)
          m.box(l * 6.05, b.h - 8.7, u + v * 1.93, 0.19, 11.2, 0.82, 0x475153)
        }
      }
      for (let v of [-1, 1]) {
        m.box(v * 4.74, b.h + 5.1, u + d * 3.36, 0.63, 8.22, 0.52, 0xf2ddba)
        m.box(v * 5.59, rail * 0.55, u + d * 3.98, 0.95, rail * 0.99, 0.72, 0xe7d9b0)
      }
      for (let z of [0, 1]) {
        let y = b.h + 9.34 + z * 2.66
        m.cyl(0, y + 0.81, u, 7.18 - z * 0.7, 1.61, 0x43695d, 8, 0, 3.71 - z * 0.84, PI / 8)
        m.cyl(0, y + 0.035, u, 7.23 - z * 0.7, 0.21, amber, 8, M.NEON, 7.25 - z * 0.7, PI / 8)
        m.cyl(0, y + 1.98, u, 3.62 - z * 0.61, 1.23, z ? 0x457869 : 0xbb4230, 8)
      }
      m.cyl(0, b.h + 15.2, u, 2.83, 1.99, 0x3c6c64, 8, 0, 0.33)
      m.ball(0, b.h + 16.9, u, 0.65, 0.81, 0.65, 0xc43324, 8, 4)
      m.cyl(0, b.h + 18.03, u, 0.071, 2, 0xe5bb61, 6)
      const f = b.at(s)
      const town = s === a ? '汉阳' : '武昌'
      const bottom = b.at(s, d * 23.94),
        top = b.place(s + (s === a ? 3 : -3), d * (b.w * 0.5 - 1.38))
      const outward = f.yaw + (d * PI) / 2
      bottom.y = level(bottom.x, bottom.z) + 0.147
      bottom.yaw = outward + PI
      bottom.bridge = -1
      top.y += 0.169
      top.yaw = f.yaw + (s === a ? 0 : PI)
      b.lifts ??= []
      b.lifts.push({ top, bottom, town, s, side: d, outward })
      const mount = b.at(s, d * 19.62)
      const rot = outward + PI
      m.origin(mount.x, BASE, mount.z, rot)
      m.plane(0, 0.101, 3.004, 13.042, 8.643, 0xf7efe1, 2)
      m.box(0, 2.531, -0.867, 6.032, 5.099, 2.77, 0xcaba96)
      m.box(0, 1.918, 0.573, 3.362, 3.673, 0.165, 0x26383f)
      m.box(-0.69, 1.767, 0.695, 1.344, 3.24, 0.109, 0x8a9ea4, 21)
      m.box(0.69, 1.767, 0.695, 1.344, 3.24, 0.109, 0x9caeb0, 21)
      m.box(0, 3.832, 1.025, 5.81, 0.225, 2.23, 0x514b43)
      m.box(0, 3.688, 1.13, 4.77, 0.079, 0.092, amber, 20)
      m.wall(
        0,
        4.496,
        0.553,
        4.15,
        0.916,
        0xffffff,
        13,
        0,
        r.signs.get(town + ' · 登桥口', '#205449', '#fff2b2', 'board'),
      )
      for (let u of [-1, 1]) {
        m.box(u * 2.76, 1.951, 0.59, 0.519, 3.938, 0.716, 0xe1cbaa)
        m.box(u * 2.224, 2.43, 0.628, 0.276, 0.754, 0.203, 0xffeda3, 27)
      }
      const at = b.at(s, d * 16.557)
      g.solidRect(at.x, at.z, 12.64, 7.302, b.height(s) - 1.2, rot)
      frame(b, m, s)
    }
    m.origin()
  }
  b.rail = { a: a + 2, b: c - 2, y: rail + 0.21 }
  b.clearance = (s) => (Math.min(abs(s - a), abs(s - c)) < 22 ? b.h + 20 : 0)
}
function suspend(g, b, r, m) {
  const gold = b.i === 6
  const under=gold?g.routes.filter(r=>r.rule&8192):[]
  function lowAt(s){
    if(!under.length)return b.h-11.7
    const p=b.at(s)
    return min(...under.map(r=>{
      const v=r.path.nearest(p.x,p.z)
      return r.roadY(v.s,v.x,v.z)-.29
    }))
  }
  const w = b.w / 2 + 0.55,
    h = b.h,
    H = gold ? 203 : 119
  const half = gold ? 845 : 425
  const c = b.focus
  const towers = gold ? [c - half, c + half] : [c - 850, c, c + 850]
  const col = gold ? 0xf5ab17 : 0xf44519
  const lit = gold ? 0xffbd41 : 0xff5936
  for (let j = 0; j < towers.length; j++) {
    let s = towers[j]
    pillar(g, m, b, s, w * 2 + 10, 16.5, gold?lowAt(s)-1:h-4, 0xb0a99a, true)
    frame(b, m, s)
    for (let d of [-1, 1]) {
      let at = d * (w + 6.38),
        to = d * (w + 0.8)
      m.beam([0, gold?lowAt(s)-1.6:h - 8, at], [0, h + H, to], 6.17, col, 8, M.METAL, 4.65)
      m.box(0, h + H + 1.54, to, 9.8, 4, 8.32, col)
      m.box(0, h - 3, at, 10.41, 16.2, 10.08, tint(col, 0.85))
      m.beam([4.29, h, at], [3.32, h + H, to], 0.21, lit, 4, M.NEON)
      m.beam([-4.29, h, at], [-3.32, h + H, to], 0.21, lit, 4, M.NEON)
      m.ball(0, h + H + 4.08, to, 0.83, 0.85, 0.83, 0xff5225, 6, 4, 37)
    }
    for (let v of gold ? [0.47, 0.945] : [0.44, 0.88, 0.975]) {
      m.box(0, h + H * v, 0, 6.9, gold ? 9 : 5.45, w * 2 + 4.7, col, M.METAL)
      if (v < 0.96)
        for (let d of [-1, 1])
          m.beam([0, h + H * v, d * (w - 9.68)], [0, h + H * v - 7.61, d * w], 1.92, col, 5)
    }
    if (j === 0 || gold || j === 2) {
      const uv = r.signs.get(b.name, '#ad341a', '#ffe49c', 'serif')
      for (let side of [-1, 1])
        m.wall(
          side * 3.51,
          h + H * (gold ? 0.945 : 0.88),
          0,
          22.47,
          4.49,
          0xffffff,
          13,
          side < 0 ? PI / 2 : -PI / 2,
          uv,
        )
    }
    m.origin()
  }
  const path = [
    Math.max(1, towers[0] - (gold ? 389 : 213)),
    ...towers,
    Math.min(b.len - 1, towers.at(-1) + (gold ? 381 : 213)),
  ]
  b.clearance = (s) => {
    if (s < path[0] - 14 || s > path.at(-1) + 14) return 0
    if (towers.some((a) => abs(a - s) < 16)) return h + H + 6
    let i = 1
    while (i + 1 < path.length && s > path[i]) i++
    const a = path[i - 1],
      c = path[i],
      t = clamp((s - a) / (c - a), 0, 1)
    const height = i === 1 ? t * t : i === path.length - 1 ? (1 - t) * (1 - t) : (2 * t - 1) ** 2
    return h + 12 + (H - 5) * height
  }
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      c = path[i],
      num = Math.ceil((c - a) / 13.2)
    const fy = (t) =>
      i === 1
        ? mix(b.height(a) + 1, h + H, t * t)
        : i === path.length - 1
          ? mix(b.height(c) + 1, h + H, (1 - t) * (1 - t))
          : h + 6.3 + (H - 6.3) * (2 * t - 1) ** 2
    for (let d of [-1, 1]) {
      let prev = null
      for (let k = 0; k <= num; k++) {
        let t = k / num,
          s = mix(a, c, t),
          y = fy(t),
          point = pt(b, s, d * (w + 0.8), y)
        if (prev) {
          m.beam(prev, point, 0.81, col, 6, M.NEON)
          if (k < num)
            m.beam(pt(b, s, d * (w - 0.65), b.height(s) - 0.45), point, 0.133, 0xffab6d, 4, M.NEON)
        }
        prev = point
      }
    }
  }
  if (gold) {
    // The gold truss straddles two distinct three-lane lower alignments.
    // Its lower chord follows the grades, leaving clear space between the piers.
    for(let s=254;s<2270;s+=15.9){
      const t=min(s+15.9,2270)
      const z=lowAt(s),Z=lowAt(t),H=b.height(s)-1.3,B=b.height(t)-1.3
      for(let d of [-1,1]){
        const o=d*19.36
        m.beam(pt(b,s,o,z),pt(b,t,o,Z),.62,col)
        m.beam(pt(b,s,o,z),pt(b,t,o,B),.52,col)
        m.beam(pt(b,s,o,H),pt(b,t,o,Z),.52,col)
        m.beam(pt(b,s,o,H),pt(b,s,o,z),.37,col)
        m.beam(pt(b,s,d*12.2,H-.08),pt(b,min(s+3.4,t),d*12.2,H-.08),.126,0xffdda6,5,M.LAMP)
        m.beam(pt(b,s,d*4,z+.28),pt(b,t,d*4,Z+.28),.091,0xf6ac39,5,M.NEON)
      }
      m.face(pt(b,s,-19.36,z),pt(b,t,-19.36,Z),pt(b,t,19.36,Z),pt(b,s,19.36,z),0x515954,M.METAL)
      m.beam(pt(b,s,-19.36,z-.35),pt(b,s,19.36,z-.35),.48,col,5)
    }
  }
}

// Two water channels with the island in between. The cable-stayed main
// truss belongs over the southern channel. Tower and girder dimensions
// follow the published 98+196+504+196+98 m arrangement, the longitudinal
// offset uses the middle of the mapped channel rather than surveyed piers.
function tianxing(g,b,r,m){
  const mid=b.focus, lo=mid-546, hi=mid+546, paint=0xd8dacf, steel=0x657a87, light=0xf7e5b6
  const y=b.h, deck=y-15.2
  const rail=new Batch()
  const towers=[mid-252,mid+252]
  b.clearance=s=>{
    const n=min(...towers.map(d=>abs(d-s)))
    return n>259?0:y+153*(1-clamp((n-17)/243,0,1))+7
  }
  for(let s of towers){
    pillar(g,m,b,s,37,14,7.35,0xbdbab0)
    frame(b,m,s)
    for(let i of [-1,1]){
      m.beam([0,6.4,i*14.4],[0,49,i*19.15],5.9,paint,8,0,3.86)
      m.beam([0,48,i*19.15],[0,112,i*4.43],4.02,paint,8,0,3.53)
      m.beam([0,108,i*4.83],[0,191.2,i*2.5],3.72,paint,8,0,3.15)
      m.beam([3.86,49,i*19.15],[3.56,112,i*4.43],.165,0xffd698,5,M.NEON)
      m.box(0,191.86,i*2.5,6.8,1.7,6.39,0xb3bcb9,M.METAL)
      m.ball(0,193,i*4,.5,.6,.5,0xff5f36,7,4,M.FLASH)
    }
    m.box(0,23.91,0,9.13,4.91,39,0xd8d6cf)
    m.box(0,100.8,0,5.3,4.2,12,paint)
    m.box(0,150.3,0,5.87,81.92,6.93,0xc8c7b7)
    for(let side of [-1,1]) for(let j=0;j<16;j++){
      const d=31+14*j, end=s+side*d
      for(let strip of [-1,0,1]){
        const head=m.loc(side*2.78,118.2+4.51*j,strip*(5.9-.111*j))
        const tail=pt(b,end,strip*15,y+.28)
        m.origin()
        m.beam(head,tail,.185,0xecf1eb,4,j%4===0?M.NEON:0)
        frame(b,m,s)
      }
    }
    m.origin()
  }
  // Four tracks under the driving deck. The three truss planes support
  // the three cable fans, leaving paired railway tracks in each bay.
  for(let s=lo;s<hi-.1;s+=14){
    const d=s+14
    let p=(x,h)=>pt(b,s,x,h), q=(x,h)=>pt(b,d,x,h)
    m.face(p(-15,deck),p(15,deck),q(15,deck),q(-15,deck),0x8f9998,23,30,14)
    for(let x of [-15,0,15]){
      m.beam(p(x,deck),q(x,deck),1.06,steel,5)
      m.beam(p(x,deck),p(x,y-.55),.71,steel,4)
      m.beam(p(x,s<mid?deck:y-.93),q(x,s<mid?y-.93:deck),.72,0x889dad,4)
      if(x) m.beam(p(x*1.054,deck),q(x*1.054,deck),.15,light,5,M.NEON)
    }
    m.beam(p(-15,deck-.38),p(15,deck-.38),.62,steel,4)
    for (const x of [-10.4,-4.33,4.33,10.4]) for(const j of [-.73,.73])
      rail.beam(p(x+j,deck+.2),q(x+j,deck+.2),.113,0x393f46)
  }
  for (let s of [lo,mid-448,mid+448,hi]) pillar(g,m,b,s,27.4,7.4,deck-.17)
  for (let s=b.a+17;s<lo-16;s+=54) pillar(g,m,b,s,b.w*.79,4.58,y-1.28,0xb7b9b6,g.wet(b.at(s).x,b.at(s).z))
  for (let s=hi+26;s<b.b-8;s+=56) pillar(g,m,b,s,b.w*.79,4.58,y-1.28)
  for(let s=lo;s<hi;s+=41) {
    frame(b,rail,s)
    for(let d of [-1,1]) {
      rail.box(0,deck+4.4,d*14.1,.23,8.9,.29,0x4e5b61)
      rail.box(0,deck+8.2,d*7.3,.25,.25,13.85,0x737579)
    }
    rail.origin()
  }
  emit(r,b,rail,1900,' • 四线铁路')
  b.rail={a:lo+2,b:hi-2,y:deck+.22}
}

function cableStayed(g, b, m) {
  const base = b.h,
    k = b.i,
    c = b.focus,
    style = styles[b.type]
  const q = k === 7 ? 605 : k === 2 ? 200 : k === 11 ? 310 : 74
  const height = k === 7 ? 158 : k === 11 ? 146 : k === 2 ? 118 : 72
  const stations = k === 7 ? [c - q, c, c + q] : k === 5 ? [c] : [c - q, c + q]
  const gap = k === 7 ? 284 : k === 2 ? 192 : k === 11 ? 303 : 93
  b.clearance = (s) => {
    const d = min(...stations.map((a) => abs(s - a)))
    if (d > gap + 24) return 0
    return base + height * (1 - clamp((d - 16) / (gap + 10), 0, 1)) + 6
  }
  for (let s of stations) {
    let width = b.w / 2
    pillar(g, m, b, s, width * 2, 10, base - 1, 0xc5c4b9)
    frame(b, m, s)
    for (let d of [-1, 1]) {
      let u = d * (width + (k===2?5.74:1.8))
      const peak = k === 2 || k === 11 ? d * (width - 2) : d * 2
      m.beam([0, base - 4, u], [0, base + height * 0.3, d * (width - 1)], 4.77, style, 6, 0, 3.93)
      m.beam([0, base + height * 0.3, d * (width - 1)], [0, base + height, peak], 3.95, style, 6, 0, 2.4)
      m.beam([0, base + height, peak], [0, base + height + 2, peak], 2.4, 0xffcb68, 6, 20)
      for (let side of [-1, 1])
        for (let j = 1; j <= 17; j++) {
          let u = j / 17,
            t = s + side * (10 + gap * u)
          const ty = b.height(t)
          let end = b.at(t, d * (width + (k===2?.14:-1.3)))
          const start = [
            0,
            base + height * (0.56 + 0.422 * u),
            mix(d * (width - 1), peak, 0.405 + 0.595 * u),
          ]
          let Y = m.loc(...start)
          m.origin()
          m.beam(Y, [end.x, ty, end.z], 0.178, k === 2 ? 0xf3eee5 : 0xd2e8eb, 4, j % 4 === 0 ? 20 : 0)
          frame(b, m, s)
        }
    }
    for (let h of k === 2 ? [0.24, 0.84, 0.95] : [0.23, 0.69])
      m.box(0, base + height * h, 0, 5.31, 4.7, width * (h < 0.3 ? 2.05 : k === 2 ? 1.72 : 1.01), style)
    m.origin()
  }
  const d1 = stations[0] - gap - 17,
    d2 = stations.at(-1) + gap + 18
  for (let s = b.a + 35; s < b.b - 15; s += 63)
    if (s < d1 || s > d2) pillar(g,m,b,s,b.w*.71,5.4,b.height(s)-1)
}
function archBridge(g, b, m) {
  let c = b.focus,
    len = b.i === 3 ? 278 : b.i === 9 ? 406 : b.i === 10 ? 253 : 195
  let a = clamp(c - len / 2, 24, b.len - 40 - len),
    h = b.h,
    w = b.w / 2 + (b.i===10?3.77:b.i===4?1.07:0),
    peak = b.i === 3 ? 47 : b.i === 9 ? 69 : b.i === 10 ? 52 : 18
  let col = styles[b.type]
  b.clearance = (s) => {
    if (s < a - 13 || s > a + len + 13) return 0
    let q = clamp((s - a) / len, 0, 1) * 2 - 1
    return h + 9 + peak * (b.i === 10 ? q * q : 1 - q * q)
  }
  for (let s of [a, a + len]) pillar(g, m, b, s, w * 2 + 6, 8, b.height(s) - 1.2)
  if (b.i === 10) {
    for (let s of [a, a + len]) {
      frame(b, m, s)
      for (let d of [-1, 1]) {
        m.box(0, b.height(s) + 26, d * w, 8, 55, 6.6, col)
        m.box(0, b.height(s) + 52, d * w, 9, 5, 7.8, 0xe4efec)
        m.cyl(0, b.height(s) + 58, d * w, 4.6, 9, col, 4, 0, 1.1, PI / 4)
      }
      m.box(0, b.height(s) + 42, 0, 6, 7.42, w * 2, col)
      m.origin()
    }
  }
  const n = 42
  for (let d of [-1, 1]) {
    let prev = null,
      lower = null
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        s = a + t * len,
        k = b.i === 10 ? (2 * t - 1) ** 2 : 1 - (2 * t - 1) ** 2
      let y = b.height(s) + 1.18 + peak * k
      let v = d * (w - (b.i === 9 ? 5.6 * k : 0))
      const q = pt(b, s, v, y),
        f = pt(b, s, v, y + 3.48)
      if (prev) m.beam(prev, q, b.i === 4 ? 1.09 : 1.62, col, 8, M.NEON)
      if (b.i === 3 && prev) (m.beam(lower, f, 0.8, col, 6), m.beam(prev, f, 0.42, col, 5))
      if (i % 2 === 0) {
        if (y > b.height(s) + 6.15 && (b.i === 4 || b.i === 3 || b.i === 9))
          m.beam(q, pt(b, s, -v, y), b.i === 4 ? 0.46 : 0.54, col, 4)
        m.beam(pt(b, s, d * (w - 0.75), b.height(s) + 0.19), q, 0.151, col, 5)
        if (b.i === 4 && prev) m.beam(pt(b, s - (len / n) * 2, d * w, b.height(s)), q, 0.42, col)
      }
      prev = q
      lower = f
    }
  }
}
export function bridges(r, g) {
  g.piers = []
  promenade(r,g)
  for (let b of g.bridges) {
    surface(r, g, b)
    const m = new Batch()
    if (b.i === 0) truss(g, b, r, m)
    else if (b.i === 1 || b.i === 6) suspend(g, b, r, m)
    else if (b.type==='tianxing') tianxing(g,b,r,m)
    else if ([2, 5, 7, 11].includes(b.i)) cableStayed(g, b, m)
    else if ([3, 4, 9, 10].includes(b.i)) archBridge(g, b, m)
    else for (let s = b.a + 40; s < b.b - 10; s += 75) pillar(g, m, b, s, b.w * 0.75, 6, b.height(s) - 1.1)
    emit(r, b, m, 8700, ' • 主跨')
  }
}
