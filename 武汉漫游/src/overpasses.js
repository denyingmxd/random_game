import { tileWork } from './urban.js'
import { clamp, abs, level, min, max, cos, sin, PI, hypot, project } from './geo.js'
import { M } from './mesh.js'

// Use the same heights as the drivable surface, including on shared ramps.
// The structural span, portal lining and lamp meshes live in short-range tiles.
function sample(r, d) {
  const p = r.path.at(d),
    w = r.w / 2
  const y = r.roadY(d, p.x, p.z) - 0.024
  const a = r.path.at(d - 1),
    b = r.path.at(d + 1)
  let vx = b.x - a.x,
    vz = b.z - a.z,
    len = hypot(vx, vz) || 1
  let dx = vx / len,
    dz = vz / len
  return {
    p,
    y,
    d,
    rise: r.rise(d),
    theta: Math.atan2(dz, dx),
    pt: (off, h = 0) => [p.x - dz * off, y + h, p.z + dx * off],
    side: (sign, h = 0) => [p.x - dz * sign * w, y + h, p.z + dx * sign * w],
  }
}
function positions(r, interval) {
  let s = []
  for (let i = 0; i < r.profile.length; i += 2) s.push(min(r.path.len, r.profile[i] / 10))
  s.push(...r.path.ds)
  for (let i = interval; i < r.path.len; i += interval) s.push(i)
  s.sort((a, b) => a - b)
  return s.filter((v, i) => !i || v - s[i - 1] > 0.06).map((d) => sample(r, d))
}
// Use a single trim material for continuous lamps and wall tiles. The lamps
// use chainage along the road rather than a repeated full-scene texture.
const directions = {
  264411350: ['楚汉路','友谊大道'],
  426933532: ['大智路','天津路'],
  629739868: ['秦园中路','和平大道'],
  629739864: ['三阳路','中山大道'],
  388433250: ['团山路','湖心岛','鲁磨路'],
  425879115: ['红庙立交','湖心岛'],
  978034078: ['积玉桥'],
  978034079: ['张之洞路'],
  243164211: ['广八路','东湖'],243164213: ['珞狮北路','洪山广场'],
}
function tunnelFittings(b,r,signs) {
  const dest=directions[r.sid], L=r.path.len
  const boards=[]
  const use=(s)=>s>105 && s<L-107
  if(dest){
    if(r.sid===388433250)boards.push([1530,1],[5570,2])
    if(r.sid===425879115)boards.push([3905,1])
    if(r.sid===426933532)boards.push([2655,1])
    if([629739868,629739864,264411350].includes(r.sid))boards.push([L-124,1])
    const n=dest.length===1?755:1050
    for(let d=363; d<L-135; d+=n)if(boards.every(a=>abs(a[0]-d)>174)&&!r.forks.some(s=>abs(s-d)<130))
      boards.push([d,0])
    for(const [s,key] of boards) {
      if(!use(s))continue
      const a=sample(r,s)
      b.origin(a.p.x,a.y,a.p.z,a.theta+PI/2)
      b.box(0,5.22,0,r.w,.095,.24,0x444b52,M.METAL)
      const board=(x,w,label,bg)=>{
        b.box(x,4.55,0,w+.15,1.26,.14,0x25343d)
        b.box(x,5.16,0,w+.18,.061,.18,0xd0d9d4,M.WHITE)
        b.wall(x,4.55,.19,w,1.16,0xffffff,M.SIGN,0,signs.get(label,bg,'#f3faff','board'))
      }
      if(key) {
        const w=Math.min(4.27,r.w*.43)
        board(-w*.525,w,'↑  '+dest[0],'#096047')
        board(w*.525,w,dest[key]+'  ↗','#12577c')
      }else{
        const d=Math.max(1,Math.round((L-s)/100))
        const text=d>10?(d/10).toFixed(1)+' km':d*100+' m'
        board(0,5.47,'↑ '+dest[0]+'  '+text,'#12605a')
      }
      b.origin()
    }
  }
  for(let s=295;s<L-168;s+=363){
    if(boards.some(v=>abs(v[0]-s)<55)||r.forks.some(v=>abs(v-s)<98))continue
    const a=sample(r,s)
    b.origin(a.p.x,a.y,a.p.z,a.theta+PI/2)
    for(const x of [-.62,.62]){
      b.beam([x,4.86,-2.13],[x,4.86,2.13],.394,0xacb4b5,9,M.METAL)
      b.beam([x,4.86,1.92],[x,4.86,2.16],.423,0xd6dad8,10,M.METAL)
      b.beam([x,4.86,2.16],[x,4.86,2.19],.349,0x172026,10,M.SOLID)
      for(let d of [-1,1]){
        b.box(x,5.24,1.64*d,.083,.31,.18,0x5b646c)
        b.beam([x-.26,4.86-.24*d,2.2],[x+.26,4.86+.24*d,2.2],.031,0x838e96)
      }
    }
    b.origin()
  }
  return boards
}
function tunnel(b, r, signs, g) {
  const boards=r.apron?[]:tunnelFittings(b,r,signs)
  const L = r.path.len,
    w = r.w * 0.5,
    theme=[0x148c9e,0x4c6eac,0x169b80,0xcf6636,0x978143,0x2b7a9b][r.tubeGroup%6] || 0x238b96,
    lanes=clamp(Math.round(r.w/3.56),1,3)
  const portals = []
  if (r.portalIn) portals.push(r.entrySpan)
  if (r.portalOut) portals.push(L-r.entrySpan)
  let cross = positions(r, 6.8)
  for(const s of portals) cross.push(sample(r,s))
  cross.sort((a,b)=>a.d-b.d)
  const cladding=g.data.tubeWalls?.[r.idx]
  // At split and merge points the polygon union of all drivable lanes
  // defines each wall once. A backing board catches narrow floor seams.
  if(cladding)for(let i=0;i<cladding.length;i+=7){
    const w0=cladding
    const x=w0[i]/100,z=w0[i+1]/100,s=w0[i+2]/10
    const X=w0[i+3]/100,Z=w0[i+4]/100,S=w0[i+5]/10,j=w0[i+6]
    const len=hypot(X-x,Z-z)
    if(len<.01)continue
    const dx=(X-x)/len,dz=(Z-z)/len
    const point=(x,z,d,ext)=>{
      const y=r.roadY(d,x,z)-.024
      return (o,h)=>[x+dx*ext+dz*j*o,y+h,z+dz*ext-dx*j*o]
    }
    const a=point(x,z,s,-.035),q=point(X,Z,S,.035)
    b.face(a(0,-.59),q(0,-.59),q(0,5.98),a(0,5.98),theme,M.TUBE,max(.04,S-s),6.57,s,-.59)
    b.face(a(.26,-.21),q(.26,-.21),q(.26,.38),a(.26,.38),0x7d8589,M.WALL,len,.59,s)
    b.face(a(0,.38),q(0,.38),q(.26,.38),a(.26,.38),0xcbc4ae)
    b.face(a(0,4.41),q(0,4.41),q(.81,5.36),a(.81,5.36),0x9099a0,M.WALL,len,1.16,s)
  }
  for (let i = 1; i < cross.length; i++) {
    const a = cross[i - 1],
      q = cross[i],
      sp = q.d - a.d
    if (sp < 0.012) continue
    const s = (q.d + a.d) * 0.5,
      roof = !r.openCut(s)
    if(r.apron&&(r.apron[1]?s<r.rampEnd:s>r.rampEnd))continue
    const h = (p) => (roof ? 5.41 : max(0.94, -p.rise + 0.77))
    if (roof) {
      b.face(a.pt(-w-.19, 5.38), a.pt(w+.19, 5.38), q.pt(w+.19, 5.38), q.pt(-w-.19, 5.38), 0x404852, M.LINER, r.w+.38, sp, -w-.19, a.d)
      if (cladding) {
        if (r.forks.some(v=>abs(v-s)<150) || s<6 || s>L-6){
          b.face(a.pt(-w-.9,-.22),a.pt(w+.9,-.22),q.pt(w+.9,-.22),q.pt(-w-.9,-.22),0x555a5c,M.WALL)
          b.face(a.pt(-w-.9,5.56),a.pt(w+.9,5.56),q.pt(w+.9,5.56),q.pt(-w-.9,5.56),0x3b454d,M.WALL)
        }
        continue
      }
    }
    for (const j of [-1, 1]) {
      if(roof) {
        b.face(a.side(j,-.18),q.side(j,-.18),q.side(j,h(q)),a.side(j,h(a)),theme,M.TUBE,sp,5.59,a.d,-.18)
        // Raised maintenance ledge follows the floor profile through bends.
        const x=j*(w-.26)
        b.face(a.pt(x,-.05),q.pt(x,-.05),q.pt(x,.38),a.pt(x,.38),0x7d8589,M.WALL,sp,.4,a.d)
        b.face(a.pt(x,.38),q.pt(x,.38),q.side(j,.38),a.side(j,.38),0xcbc4ae)
        b.face(a.side(j,4.41),q.side(j,4.41),q.pt((w-.81)*j,5.36),a.pt((w-.81)*j,5.36),0x9099a0,M.WALL,sp,1.16,a.d)
      } else {
        b.face(a.side(j,-.21),q.side(j,-.21),q.side(j,h(q)),a.side(j,h(a)),0xcfcbbd,M.WALL,sp,h(a),a.d,0,0x838688)
        for (const [y,size,color] of [[.15,.35,0x65676a],[.68,.12,0xf6bf55],[1.04,.24,theme]]) {
          if(h(q)<y+size||h(a)<y+size) continue
          const f=(w-.036)*j
          b.face(a.pt(f,y),q.pt(f,y),q.pt(f,y+size),a.pt(f,y+size),color,M.WHITE,sp,size)
        }
        const u = j * (w + 0.41)
        b.face(a.side(j, h(a)), q.side(j, h(q)), q.pt(u, h(q)), a.pt(u, h(a)), 0xc8c5ae, M.METAL)
        b.face(a.pt(u, h(a)), q.pt(u, h(q)), q.pt(u, -q.rise - 0.32), a.pt(u, -a.rise - 0.32), 0x888884)
      }
    }
  }
  const bar = (d, portal)=>{
    const u = sample(r,d), t = u.theta
    if (portal) {
      b.box(...u.pt(0, 6.41), 1.48, 2.01, r.w + .58, 0x93999c, 23, t)
      b.box(...u.pt(0, 5.51), 1.59, .22, r.w + .56, 0xe9ece0, 24, t)
      b.box(...u.pt(0, 7.46), 1.61, .23, r.w + .62, 0xd1d2c2, 24, t)
      for (const j of [-1,1]) b.box(...u.pt(j*(w-.1),2.77),1.58,5.68,.4,0x939999,M.WALL,t)
      b.origin(u.p.x,u.y,u.p.z,t+(Math.abs(d-r.entrySpan)<.02?PI/2:-PI/2))
      b.wall(0,6.49,.91,min(r.w-.2,7.4),1.42,0xffffff,M.SIGN,0,signs.get(r.name,'#135767','#fff9e0','board'))
    } else {
      b.origin(u.p.x,u.y,u.p.z,t+PI/2)
      b.box(0,5.11,0,r.w,.16,.2,0x394857,M.METAL)
    }
    if(!portal||Math.abs(d-r.entrySpan)<.02) for(let i=0;i<lanes;i++){
      const x=(i+.5)*r.w/lanes-w
      b.box(x,4.88,0,1.22,.84,.3,0x13202c)
      b.beam([x,5.15,.18],[x,4.65,.18],.065,0x52fa9a,5,M.BULB)
      for(let j of [-1,1])b.beam([x,4.62,.18],[x+j*.26,4.87,.18],.063,0x52fa9a,5,M.BULB)
    }
    b.origin()
  }
  for (const s of portals) bar(s,true)
  if(r.apron)return
  for (let d=201; d<L-135; d+=267) {
    if(r.forks.some(v=>abs(v-d)<100)||boards.some(([s])=>abs(s-d)<48))continue
    bar(d,false)
    const p=sample(r,d+7)
    for(let j of [-1,1]){
      b.box(...p.pt((w-.15)*j,1.27),1.22,1.59,.15,0xa53b31,M.METAL,p.theta)
      b.box(...p.pt((w-.23)*j,1.36),.9,1.06,.04,0xddd6c7,M.WHITE,p.theta)
      b.box(...p.pt((w-.23)*j,2.52),.12,.14,.08,0xff6e37,M.BULB,p.theta)
    }
  }
}
function pier(b, g, r, s, foot) {
  if (s.rise < (foot ? 3.2 : 4.5)) return
  const { x, z } = s.p,
    w = foot ? 0.52 : min(1.96, r.w * 0.18),
    h = s.y - level(x, z) - 0.9
  if (h < 1) return
  if (g.wet(x, z)) {
    if (![664563038, 1479297392, 98582989, 236666710].includes(r.sid)) return
    const top = s.y - 1.6
    b.box(x, top / 2 - 0.51, z, 1.95, top + 1.02, r.w * 0.47, 0xb8b9b4, 23, s.theta)
    b.box(x, top - 0.07, z, 2.36, 0.88, r.w * 0.8, 0xb5b8b2, 23, s.theta)
    b.box(x, 0.44, z, 2.09, 1.24, r.w * 0.49, 0x697370, 23, s.theta)
    return
  }
  for (const a of g.rg.point(x, z)) {
    if (a.r === r || a.r.k > 5 || a.r.f & 8) continue
    const n = project(x, z, a.x, a.z, a.X, a.Z)
    if (n.d > a.r.w * 0.5 + w * 0.63 + 0.26) continue
    if (!a.r.profile || a.r.rise(a.start + a.l * n.v) < s.rise - 2) return
  }
  b.box(x, s.y - 0.91 - h * 0.5, z, w * 1.25, h + 0.4, w, 0xb7b6aa, M.WALL, s.theta)
  if (!foot) b.box(x, s.y - 1.26, z, 2.49, 0.85, r.w * 0.68, 0x939494, M.WALL, s.theta)
}
import {stairs}from './gate-stairs.js'
function raised(b, r, g) {
  if(r.gate)return stairs(b,r)
  const foot = r.k >= 6,
    span = r.path.len,
    w = r.w / 2
  const cross = positions(r, foot ? 4.2 : 21)
  for (let i = 1; i < cross.length; i++) {
    const a = cross[i - 1],
      q = cross[i],
      length = q.d - a.d
    if (max(q.rise, a.rise) < 0.25) continue
    let t = foot ? 0.39 : 1.1
    b.face(
      a.side(-1, -t),
      a.side(1, -t),
      q.side(1, -t),
      q.side(-1, -t),
      foot ? 0x767d82 : 0x858987,
      M.WALL,
      r.w,
      length,
    )
    for (let j of [-1, 1]) {
      b.face(
        a.side(j, -t),
        q.side(j, -t),
        q.side(j, 0.02),
        a.side(j, 0.02),
        foot ? 0x387d8c : 0xbab9ad,
        23,
        length,
        t,
        0,
        0,
        0x727776,
      )
      if (foot) {
        // Leave the inside of this bend open onto the deck.
        if ((r.sid === 1216728242 && q.d > span - 2.2 && j < 0) || (r.sid === 1568044481 && j < 0)) continue
        for (const h of [0.47, 1.23]) b.beam(a.side(j, h), q.side(j, h), 0.056, 0x316e88, 4, M.METAL)
        for (let k = 0; k < length; k += 1.63) {
          const m = sample(r, a.d + k)
          b.beam(m.side(j), m.side(j, 1.23), 0.064, 0x356b83, 4)
        }
      } else if (min(q.rise, a.rise) > 0.42) {
        b.face(
          a.side(j, 0.015),
          q.side(j, 0.015),
          q.side(j, 0.88),
          a.side(j, 0.88),
          0xd5d4c8,
          23,
          length,
          0.88,
          0,
          0,
          0x868984,
        )
        b.face(
          a.side(j, 0.88),
          q.side(j, 0.88),
          q.pt((w - 0.29) * j, 0.88),
          a.pt((w - 0.29) * j, 0.88),
          0xe7e4d9,
        )
        b.face(
          a.pt((w - 0.29) * j, 0.88),
          q.pt((w - 0.29) * j, 0.88),
          q.pt((w - 0.29) * j, 0.02),
          a.pt((w - 0.29) * j, 0.02),
          0xa5a8a7,
        )
      }
    }
  }
  if ([664563038, 1479297392, 98582989, 236666710].includes(r.sid)) {
    for (let s = 10; s < span - 4; s += 36) {
      const u = sample(r, s)
      b.cyl(...u.pt(w - 0.17, 4.4), 0.103, 8.8, 0xc8cbd2, 7, M.METAL, 0.073)
      b.beam(u.pt(w - 0.17, 8.56), u.pt(w - 2.18, 9.13), 0.09, 0xd6dde2, 6, M.METAL)
      b.box(...u.pt(w - 2.15, 9.06), 0.42, 0.16, 1.16, 0xffedc2, M.LAMP, u.theta)
    }
  }
  if (foot && r.rule & 32) {
    for (let s = 0.29; s < span; s += 0.46) {
      const u = sample(r, s)
      if (abs(r.rise(s + 0.2) - r.rise(s - 0.2)) < 0.04) continue
      b.box(...u.pt(0, 0.035), 0.48, 0.122, r.w - 0.16, 0xc4bdb2, 23, u.theta)
    }
  }
  if(r.rule&8192)return
  for (let d = foot ? 7.5 : 19; d < span - 4; d += foot ? 19 : 39) pier(b, g, r, sample(r, d), foot)
}
export function overpasses(render, g) {
  tileWork(
    render,
    g.routes.filter((v) => v.profile),
    780,
    (v) => [v.path.box.cx, v.path.box.cz],
    (b, v) => (v.tube ? tunnel(b, v, render.signs, g) : raised(b, v, g)),
    3120,
    '立交 · 天桥与下穿通道',
  )
}
