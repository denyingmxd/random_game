import { angle, PI, level, sin, cos, abs, max, min, hypot, clamp, project, Grid } from './geo.js'
import { M } from './mesh.js'

function curb(g, x, z, w, depth) {
  if (g.collision(x, z, w) || g.wet(x, z) || g.nearbyBridge(x, z, 2)) return false
  for (const e of g.rg.point(x, z)) {
    const r = e.r
    if (r.k > 5 || r.f & 8 || r.tube) continue
    const a = project(x, z, e.x, e.z, e.X, e.Z)
    if (r.profile && abs(r.rise(e.start + e.l * a.v)) > 3.2) continue
    if (a.d < r.w * 0.5 + depth) return false
  }
  return true
}
function fitShelter(g, x, z, t, metro) {
  const w = metro ? 2.38 : 3.65
  for (const dx of [0, -w, w])
    for (const dz of [-0.28, metro ? -2.1 : 1.27]) {
      if (!curb(g, x + dx * cos(t) - dz * sin(t), z + dx * sin(t) + dz * cos(t), 0.56, 0.24)) return false
    }
  return true
}
function transitPoint(g, x, z, metro, name) {
  let close = null,
    best = Infinity
  for (const e of g.rg.query(x, z, metro ? 100 : 48)) {
    let r = e.r
    if (!r.k || r.k > 5 || r.tube || r.bridge || r.f & 8 || r.rule & 4) continue
    const a = project(x, z, e.x, e.z, e.X, e.Z),
      s = e.start + e.l * a.v
    if (a.d > (metro ? 106 : 43) || (r.profile && abs(r.rise(s)) > 2)) continue
    const side = (z - a.z) * e.dx - (x - a.x) * e.dz
    const d = r.f & 1 && abs(side) < r.w * 0.51 ? 1 : side >= 0 ? 1 : -1
    const score =
      abs(a.d - r.w * 0.5 - 1.95) +
      (!metro && r.k === 5 ? 19 : 0) +
      (!metro && r.name && name.startsWith(r.name.slice(0, 3)) ? -5 : 0) +
      (r.f & 1 && d < 0 ? 16 : 0)
    if (score >= best) continue
    best = score
    close = { a, r, s, d, dx: e.dx, dz: e.dz, t: angle(e.dx, e.dz) + (d * PI) / 2 }
  }
  if (!close) {
    if (metro && curb(g, x, z, 0.66, 0.42)) return { x, z, t: 0, roof: false }
    return
  }
  const { a, r, s, d, dx, dz, t } = close
  if (metro && curb(g, x, z, 0.6, 0.18)) return { x, z, t, roof: fitShelter(g, x, z, t, true), r, s, d }
  let tiny = null
  for (const add of metro ? [2.4, 3.7, 1.3] : [2.03, 2.97, 1.36]) {
    const off = (r.w * 0.5 + add) * d
    for (const back of [0, 3.6, -3.6, 7, -7]) {
      const u = a.x - dz * off + dx * back,
        v = a.z + dx * off + dz * back
      if (hypot(u - x, v - z) > (metro ? 10 : 23) || !curb(g, u, v, 0.62, 0.29)) continue
      let q = {
        x: u,
        z: v,
        r,
        s: clamp(s + back, 0, r.path.len),
        d,
        t,
        roof: fitShelter(g, u, v, t, metro),
      }
      if (q.roof) return q
      if (!tiny) tiny = q
    }
  }
  return tiny
}
// Entrances sitting on a building outline do not always fit a canopy.
// Try an adjoining kerb or a smaller sign, preserving the mapped point for
// search. The approach position lets the camera see the sign from outside.
function locateGate(g,x,z,name,general){
  let base=transitPoint(g,x,z,true,name),best=null,score=Infinity
  let yaw=base?.t??0
  const probe=(cx,cz,d)=>{
    if(d>score||!curb(g,cx,cz,.52,.21))return
    const form=base&&d<.02
    for(const turn of [0,1,-1,2]){
      const t=yaw+turn*PI*.5,dx=sin(t),dz=cos(t)
      const roof=!general&&fitShelter(g,cx,cz,t,true)
      for(let depth of [5.8,3.8,2.8]){
        let a=cx-dx*depth,b=cz+dz*depth
        if(!curb(g,a,b,.62,.27)||!curb(g,(cx+a)*.5,(cz+b)*.5,.56,.22))continue
        const cost=d+(roof?0:1.64)+(5.8-depth)*.61+abs(turn)*.23
        if(cost<score){
          score=cost
          best={x:cx,z:cz,t,roof,outside:{x:a,z:b,yaw:t}}
        }
        break
      }
    }
  }
  probe(x,z,0)
  if(base)probe(base.x,base.z,hypot(base.x-x,base.z-z))
  for(const d of [1.67,3.55,5.56,8.3,11.1,13.9,17.5,21.7,25.5]){
    if(score<=d)break
    for(let i=0;i<18;i++){
      const t=2*PI*i/18
      probe(x+d*sin(t),z+d*cos(t),d)
    }
  }
  return best||base
}
// Use mapped bus stop/platform positions, and mapped subway entrance nodes.
// Offset onto a free kerb, or omit the prop where even a pole would block traffic.
export function transit(g, sg, post) {
  const occupied = new Grid(20),
    stats = { stops: 0, exits: 0, shelters: 0, storefronts: 0 }
  const rows = g.data.poi
  // Keep visual kerb offsets separate from the original mapped stop.
  // A station with no mapped gate gets one generic boarding point.
  g.transitProps=new Map()
  const gates=rows.filter(a=>a[4]==='地铁口').map(a=>a[0])
  const atlas = sg.atlas
  for (const [name, x, z, cat, kind, rank, id, _, note] of rows) {
    const general=kind==='地铁站' && !gates.some(n=>n.startsWith(name.slice(0,-3)+'站'))
    const metro = kind === '地铁口' || general
    if (!metro && kind !== '公交站') continue
    const p = metro?locateGate(g,x,z,name,general):transitPoint(g, x, z, false, name)
    if (!p) continue
    let gap = metro ? 2.4 : 13
    if (
      occupied
        .query(p.x, p.z, gap)
        .some((q) => hypot(q.x - p.x, q.z - p.z) < (metro === q.metro ? gap : metro ? 2.6 : 4.4))
    )
      continue
    const label = atlas.plate(name, 0, metro ? '#07547f' : '#0c604e')
    if (!label) continue
    const v = { ...p, metro, label, name, type: 'transit', code: id, number: parseInt(note) || 0 }
    if(metro){
      // Face into the rear of a roofed entrance, leave room in front to
      // alight and see the sign. A generic marker carries no invented exit.
      if(general){v.roof=false;stats.points=(stats.points||0)+1}
      const letter=/站([A-Z][0-9a-z]?)口$/.exec(name)?.[1]
      if(letter)v.letter=atlas.glyph(letter)
      const lines=note?.match(/\d+(?=号线)|阳逻/g)||[]
      v.paint=lines.map(n=>n==='阳逻'?0xd73b7f:lineColor[+n]).filter(Boolean)
      if(v.roof)stats.halls=(stats.halls||0)+1
    }
    g.transitProps.set(id,v)
    occupied.put(p.x, p.z, p.x, p.z, v)
    post(p, v)
    if (metro){if(!general)stats.exits++}
    else {
      if (p.r) (p.r.halts ??= []).push({ s: p.s, d: p.d, name })
      stats.stops++
      if (p.roof) stats.shelters++
    }
  }
  // Named units are attached only to a mapped footprint at their own
  // coordinates. Do not turn an entire institution into a row of shops.
  const candidates = []
  for (const [name, x, z, cat, kind, rank, id] of rows) {
    if (!['餐饮', '商业', '住宿', '教育', '医疗', '人文', '服务'].includes(cat) || name.length > 14)
      continue
    let b = g.collision(x, z, 0.65)
    if (!b || b.id < 0 || b.site || b.h < 5.7 || b.kind === 6 || b.kind === 7) continue
    const same = id === 'w' + b.osm / 2 || id === 'r' + (b.osm - 1) / 2
    if (!same && (!id.startsWith('n') || max(b.X - b.x, b.Z - b.z) > 80)) continue
    const street = g.nearest(x, z, { radius: 110, maxKind: 4, minKind: 1, named: true })
    if (!street) continue
    const hot =
      /武珞路|珞狮|珞珈山路|珞喻路|楚平路|南湖|建安街|八一路|沿江大道|汉阳大道|解放大道|江汉路|民生路/.test(
        street.r.name,
      )
    const score =
      rank * 0.29 + (same ? 33 : 0) + (hot ? 38 : 0) - street.d * 0.37 + (street.r.k < 4 ? 14 : 0)
    candidates.push({ b, name, cat, score })
  }
  candidates.sort((a, b) => b.score - a.score)
  for (const { b, name, cat } of candidates) {
    if (b.plate) continue
    const color =
      {
        教育: '#712d38',
        人文: '#75432a',
        住宿: '#1e3038',
        商业: '#5e3231',
        医疗: '#14716c',
        服务: '#1d4662',
      }[cat] || '#742e27'
    const plate = atlas.plate(name, 2, color)
    if (!plate) break
    b.plate = { plate, cat, name }
    stats.storefronts++
  }
  return stats
}
const lineColor = [
  0, 0x146fa4, 0xeb83b6, 0xd9a640, 0x7eaf43, 0xcf3729, 0x128e74, 0xc66b36, 0x89ab91, 0, 0, 0xf2a456,
  0x866ba0, 0, 0, 0, 0x9fb781, 0, 0, 0x4f89b5,
]
export function renderStop(b, v, sg, busStop) {
  const { metro, label, number, name, roof, t } = v
  b.origin(v.x, level(v.x, v.z) + 0.11, v.z, t)
  if (!metro && roof) {
    busStop(b, sg, label, 0)
    return
  }
  const frame = metro ? 0x183855 : 0x18644f,
    rail = 0xc5ccca,
    light = 0xffefc3
  const x = roof ? -2.13 : 0
  b.box(x, 1.76, 0, 0.139, 3.65, 0.147, rail, 21)
  b.box(x, 1.44, 0, 0.22, 1.09, 0.23, frame)
  b.box(x, 2.91, 0, 1.93, 0.89, 0.17, frame)
  const stripe = metro ? lineColor[number] || 0x479ab4 : 0xe9ad45
  b.box(x, 2.51, 0, 1.94, 0.096, 0.19, stripe, 20)
  for (let d of [-1, 1]) {
    b.wall(x, 2.82, d * 0.094, 1.84, 0.394, 0xffffff, M.SIGN, d === 1 ? 0 : PI, label)
    b.wall(x, 3.163, d * 0.094, 1.073, 0.27, 0xffffff, M.SIGN, d === 1 ? 0 : PI, metro ? sg.tower : sg.bus)
  }
  if(metro){
    const bar=v.paint?.length?v.paint:[stripe]
    for(let i=0;i<bar.length;i++)b.box(x-.96+(i+.5)*1.92/bar.length,2.515,0,1.92/bar.length,.106,.204,bar[i],M.NEON)
    if(v.letter){
      b.box(x,3.741,0,.584,.577,.146,frame)
      for(const j of [-1,1])b.wall(x,3.729,j*.079,.454,.416,0xffffff,M.SIGN,j===1?0:PI,v.letter)
    }
  }
  if (!roof) return
  for (const dx of [-2.16, 2.16]) {
    for (const dz of [-2.44, -0.78]) b.box(dx, 1.72, dz, 0.14, 3.5, 0.14, rail, 21)
    b.box(dx, 1.35, -1.62, 0.078, 2.36, 1.65, 0x397189, M.PANE)
    b.box(dx, 0.42, -1.63, 0.43, 0.85, 2.48, 0xb5b3aa, 23)
  }
  b.box(0, 3.49, -1.54, 4.89, 0.315, 3.41, 0x69808b, 21)
  b.box(0, 3.541, 0.131, 4.95, 0.73, 0.21, frame)
  b.box(0, 3.862, 0.248, 4.97, 0.155, 0.08, stripe, 20)
  b.wall(0, 3.46, 0.251, 3.43, 0.56, 0xffffff, M.SIGN, 0, label)
  if(v.letter)b.wall(2.106,3.5,.251,.491,.492,0xffffff,M.SIGN,0,v.letter)
  if(v.paint?.length)for(let i=0;i<v.paint.length;i++)b.box(-2.485+(i+.5)*4.97/v.paint.length,3.867,.26,4.97/v.paint.length,.165,.102,v.paint[i],M.NEON)
  b.box(0,.065,-.12,4.22,.061,.226,0xffc834)
  for(let k=0;k<4;k++)b.box(0,3.173,-.43-k*.48,3.86,.031,.123,0xe1e5e1,M.METAL)
  b.box(0, 3.172, -1.44, 3.7, 0.09, 0.31, light, M.LAMP)
  b.box(0, 1.34, -2.48, 4.29, 2.79, 0.147, 0x233542)
  for (let j = 0; j < 8; j++) b.box(0, 0.141 + j * 0.041, -0.4 - j * 0.267, 3.98, 0.078, 0.26, 0x878e8c, 23)
  for (let j of [-1.83, 0, 1.83]) b.beam([j, 1.04, -0.12], [j, 1.39, -2.44], 0.053, rail, 6, 21)
}
