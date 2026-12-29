import {inField}from './field.js'
import {meiWay,lawn} from './meiyuan.js'
import {hostelRoad,clearCourt}from './college.js'
import {lingWay,shoreZ} from './ling.js'
import * as T from 'three'
import { transit, renderStop } from './street-signs.js'
import { Batch, M, tint } from './mesh.js'
import { storeSigns, bench, pot, lightPole } from './quarters.js'
import { nearTrees } from './groves.js'
import {
  level,
  BASE,
  hypot,
  delta,
  min,
  max,
  abs,
  PI,
  TAU,
  angle,
  cos,
  sin,
  floor,
  round,
  clamp,
  noise,
  project,
  rnd,
} from './geo.js'
const steel = 0x62757b,
  black = 0x273139,
  warm = 0xffda7e,
  white = 0xe6ece2,
  green = 0x236f52
const lift = [0.25, 0.224, 0.201, 0.183, 0.168, 0.151, 0.139, 0.121, 0.111]
function signs(r, g) {
  let a = r.signs
  const roads = new Map()
  for (const q of g.routes) {
    if (
      q.k < 1 ||
      q.k > 4 ||
      q.f & 8 ||
      q.rule & 128 ||
      q.path.len < 10 ||
      q.profile ||
      q.bridge ||
      !q.name ||
      roads.has(q.name)
    )
      continue
    const uv = a.plate(q.name, 1, '#176149', '#f4f1df')
    if (uv) roads.set(q.name, uv)
  }
  return {
    atlas: a,
    roads,
    bus: a.get('公 交 站', '#096354', '#fcfff3'),
    tower: a.get('武汉地铁', '#005087', '#ffffff'),
    rivers: a.get('两 江 四 岸', '#215557', '#ffe7ac', 'serif'),
    library: a.get('自 助 借 还', '#145447', '#ffffff'),
    news: a.get('长 江 日 报', '#fdf4e3', '#b6351d', 'serif'),
    park: a.get('城 市 绿 道', '#2e6f46', '#fcfaf0'),
    speed: a.get('请 慢 行', '#266a9a', '#ffffff'),
    food: storeSigns(r),
    fuel: a.get('充 电 站', '#1f7759', '#f2fff2'),
  }
}
import{inBayi,inHanlin}from './square.js'
function open(g, x, z, skip, margin = 1.05, w = 0.36) {
  if(inHanlin(x,z)||inBayi(x,z))return false
  if(x>-71&&x< -24&&z>-359&&z< -314)return false
  if (lawn(x,z)||clearCourt(x,z)||inField(g,x,z)||g.collision(x, z, w) || g.wet(x, z)) return false
  if (x>7181&&x<7370&&z>428&&z<541&&z-shoreZ(g,x)<9.2)return false
  for (let s of g.rg.point(x, z)) {
    if (
      s.r === skip ||
      (s.r.k > 5 && s.r.sid !== 853597185 && s.r.sid !== 98845192 && s.r.sid !== 1497401687) ||
      s.r.f & 8
    )
      continue
    if (project(x, z, s.x, s.z, s.X, s.Z).d < s.r.w * 0.5 + margin) return false
  }
  return true
}
function crossing(b, g, q, r, w, sg, sign, style) {
  const y = level(q.x, q.z) + lift[r.k] + 0.027
  b.origin(q.x, y, q.z, q.yaw)
  if(style.stripe)for (let x = -w * 0.5 + 0.67; x < w * 0.5 - 0.27; x += 0.88) b.plane(x, 0.016, 0, 0.423, 3.953, 0xf6f1db)
  if(!style.signal)return
  for(let dir of [-1,1]){
    if(style.dir&&dir!==style.dir)continue
    const divided=r.f&1
    b.plane(divided?0:dir*w*.25,0.019,dir*2.911,divided?w-.65:w*.5-.39,.273,0xf8f3e8)
  }
  let x = w * 0.5 + 0.779
  let h = 5.836
  sign = sg.roads.get(style.road) || sign
  const span=r.f&1?w:w*.5
  const arm=clamp(span*.6+.68,2.7,10.4)
  for (let d of [-1, 1]) {
    if(style.dir&&d!==style.dir)continue
    // On split carriageways the first metre past the kerb can be
    // the next road. Try both verges, keeping the lamp over this lane.
    let side=d
    const free=sign=>{
      const c=b.loc(sign*x,0,0)
      return open(g,c[0],c[2],r,.022)
    }
    if(!free(d)){
      if(!(r.f&1)||!free(-d))continue
      side*=-1
    }
    const post=side*x
    const lens=side*(x-arm)
    b.cyl(post,h/2,.125,.112,h+.49,steel,7,21,.083)
    b.cyl(post,.47,.125,.164,.94,0x666766,6)
    b.box(post-side*arm*.5,h,.125,arm+.04,.153,.171,steel)
    if(arm>4)b.beam([post,h+.19,.125],[lens,h,.125],.048,steel,5)
    b.box(lens,h,.131,1.79,.678,.33,0x151f24)
    b.box(lens,h+.333,.245*d+.125,1.84,.057,.31,0x101d25)
    for(let i=0;i<3;i++){
      const color=[0xff4526,0xffc338,0x58ff9f][i]
      b.ball(lens+d*(i-1)*.558,h,.194*d+.131,.203,.203,.087,color,9,5,style.phase?39:36)
    }
    b.box(post,3.56,.17,.296,.748,.362,black)
    for(const state of [-1,1])b.box(post,3.56-state*.165,.17+d*.203,.216,.187,.064,state===1?0xff4526:0x58ff9f,style.phase?36:39)
    if(r.maxspeed && arm>3.42){
      const xx=lens+side*1.63
      b.beam([xx,h,.02],[xx,h,.27],.513,0xc83422,14)
      b.ball(xx,h,.125,.516,.516,.215,0xdb3626,14,7)
      b.ball(xx,h,.195*d+.125,.416,.416,.115,0xfffcf6,14,6)
      const uv=sg.atlas.glyph(String(r.maxspeed),'#fffcf6','#151f22')
      if(uv)b.wall(xx,h,.320*d+.125,.571,.571,white,13,d<0?PI:0,uv)
    }
    if (sign) {
      b.box(side * (x - 0.456), 4.543, 0.167, 1.878, 0.548, 0.105, green)
      b.wall(side * (x - 0.456), 4.543, 0.236, 1.817, 0.468, 0xffffff, 13, 0, sign)
      b.wall(side * (x - 0.456), 4.543, 0.101, 1.817, 0.468, 0xffffff, 13, PI, sign)
    }
  }
}
function arrow(b, w) {
  b.plane(0, 0.001, 0.173, 0.216, 2.868, 0xf1eddf)
  b.tri([-0.66, 0.002, -0.819], [0.66, 0.002, -0.819], [0, 0.002, -2.447], 0xf1efe4)
}
export function bicycle(b, x, y, z, c = 0xe9af38) {
  let w = 0.325
  for (let dir of [-1, 1]) {
    b.torus(x + dir * 0.517, y + w, z, w, 0.025, 0x263036, 10, 0, 1)
    b.beam([x + dir * 0.517, y + w, z], [x + 0.06, y + 0.36, z], 0.02, steel)
    b.beam([x + dir * 0.517, y + w, z], [x + dir * 0.299, y + 0.801, z], 0.025, c)
  }
  b.beam([x - 0.302, y + 0.811, z], [x + 0.05, y + 0.34, z], 0.025, c)
  b.beam([x + 0.051, y + 0.34, z], [x + 0.349, y + 0.81, z], 0.033, c)
  b.beam([x - 0.366, y + 0.754, z], [x + 0.345, y + 0.785, z], 0.03, c)
  b.box(x - 0.319, y + 0.871, z, 0.232, 0.057, 0.132, black)
  b.box(x + 0.356, y + 0.865, z, 0.042, 0.228, 0.052, black)
  b.box(x + 0.354, y + 0.976, z, 0.059, 0.058, 0.442, black)
  b.box(x + 0.523, y + 0.71, z, 0.244, 0.204, 0.178, c)
}
function busStop(b, sg, name, k) {
  for (let j of [-1, 1]) {
    b.box(j * 3.21, 1.439, 0, 0.133, 2.974, 0.127, 0x535c61)
    b.box(j * 3.215, 1.437, 0.253, 0.06, 2.178, 0.655, 0x235455, 19)
  }
  const c = k % 2 ? 0x126453 : 0x1c5e88
  b.box(0, 2.942, 0.463, 7.542, 0.239, 1.856, c)
  b.box(0, 2.776, 1.078, 7.211, 0.051, 0.33, 0xffefb6, 16)
  b.box(2.21, 1.556, 0, 1.875, 2.191, 0.138, white)
  b.wall(2.21, 2.312, 0.078, 1.729, 0.434, 0xffffff, 13, 0, name || sg.bus)
  for (let i = 0; i < 6; i++) {
    b.box(2.19, 0.766 + i * 0.233, 0.073, 1.584, 0.087, 0.029, c)
    b.box(1.55, 0.806 + i * 0.233, 0.075, 0.186, 0.079, 0.031, 0x93261a)
  }
  bench(b, -1.017, 0.06, 0.234)
  b.wall(-1.19, 1.821, 0.019, 3.264, 0.872, 0xffffff, 32, 0, sg.rivers)
  b.wall(-1.19, 1.821, -0.019, 3.264, 0.872, 0xffffff, 32, PI, sg.rivers)
  b.box(0, 3.27, 0.51, 6.91, 0.63, 0.134, c)
  for (const side of [-1, 1])
    b.wall(0, 3.27, 0.51 + side * 0.079, 3.54, 0.587, 0xffffff, 13, side > 0 ? 0 : PI, name || sg.bus)
}
function board(b, uv) {
  b.box(0, 1.643, 0, 0.102, 3.421, 0.107, steel)
  b.box(0, 2.835, 0, 2.283, 0.651, 0.106, green)
  for (let d of [-1, 1]) b.wall(0, 2.836, d * 0.059, 2.22, 0.585, 0xffffff, 13, d < 0 ? PI : 0, uv)
}
function bin(b, x = 0, z = 0) {
  b.box(x, 0.596, z, 0.856, 0.984, 0.432, 0x485957)
  b.box(x, 0.621, z, 0.042, 1.019, 0.475, 0xa7b3ae)
  for (let d of [-1, 1]) {
    b.box(x + d * 0.233, 0.558, z, 0.395, 0.724, 0.45, d > 0 ? 0x225f81 : 0x225845)
    b.box(x + d * 0.23, 0.894, z, 0.332, 0.101, 0.442, 0x102124)
  }
  b.box(x, 1.206, z, 0.944, 0.148, 0.541, steel)
}
function railings(b, r, s, d) {
  const off = d * (r.w * 0.5 + 0.036),
    a = r.path.at(s, off),
    c = r.path.at(s + 6.86, off)
  b.origin()
  for (let q of [a, c]) b.box(q.x, level(q.x, q.z) + 0.625, q.z, 0.168, 1.11, 0.168, steel)
  for (let h of [0.811, 1.163])
    b.beam([a.x, level(a.x, a.z) + h, a.z], [c.x, level(c.x, c.z) + h, c.z], 0.057, 0xe3e9da, 5)
}
function club(b, sg, col) {
  b.box(0, 0.788, 0, 2.717, 1.54, 1.881, 0xbe9c74, 23)
  b.box(0, 2.093, 0, 2.688, 1.333, 1.862, 0x243f3d, 19)
  b.box(0, 2.961, 0, 3.361, 0.451, 2.455, col)
  b.wall(0, 2.953, 1.249, 2.695, 0.374, 0xffffff, 13, 0, sg.news)
  for (let d of [-1, 1]) b.box(d * 1.36, 1.814, 0.966, 0.117, 1.844, 0.122, col)
}
function routeFurniture(b, g, v, sg) {
  const { r, s, d, id, type } = v
  if(meiWay(r.sid)||lingWay(r.sid)||hostelRoad(r.sid)||r.rule&16384)return
  const path = r.path,
    w = r.w,
    K = r.k,
    curb = K < 5 && K !== 0
  const boardname = sg.roads.get(r.name)
  const p = path.at(s)
  if (type === 'cross') {
    if (g.nearbyBridge(p.x, p.z, 8) || g.wet(p.x, p.z)) return
    crossing(b, g, p, r, w, sg, boardname, v.mark)
    return
  }
  if (type === 'track') {
    const a = path.at(s),
      c = path.at(s + 7.7),
      l = hypot(c.x - a.x, c.z - a.z)
    b.origin(a.x, level(a.x, a.z) + 0.162, a.z, a.yaw)
    for (let u of [-0.755, 0.755]) b.box(u, 0.04, -l / 2, 0.087, 0.131, l, 0xa8a59a, 21)
    for (let i = 0; i < l; i += 0.744) b.box(0, -0.023, -i, 2.681, 0.105, 0.242, 0x5f503e)
    return
  }
  if (type === 'arrow') {
    if (level(p.x, p.z) > BASE + 0.021 || g.nearbyBridge(p.x, p.z, 4)) return
    const q = path.at(s, d * w * 0.252)
    b.origin(q.x, level(q.x, q.z) + lift[K] + 0.028, q.z, q.yaw + (d < 0 && !(r.f & 1) ? PI : 0))
    arrow(b, w)
    return
  }
  const offset = w * 0.5 + (K === 0 ? 0.876 : curb ? 0.693 : 1.418)
  let q = path.at(s, d * offset)
  let h = level(q.x, q.z) + 0.104
  if (!open(g, q.x, q.z, r, 0.659)) return
  const t = q.yaw - PI * 0.5 + (d > 0 ? PI : 0)
  if (type === 'lamp') {
    if(hypot(q.x-391,q.z+4241)<7.6)return
    if(q.x>424&&q.x<500&&q.z> -4372&&q.z< -4301&&abs((q.x-460)*1.19+q.z+4326)<9.27)return
    if(q.x> -1033&&q.x< -941&&q.z> -989&&q.z< -894)return
    // Keep the old engineering axial vista and museum steps free of poles.
    if(q.z>1054&&q.z<1228&&q.x>6320&&q.x<6834&&(
      q.z<1119&&abs(q.x-6800-(q.z-1096)*.107)<10.586||
      q.z<1104&&abs(q.x-6355.5-(q.z-1074)*.118)<6.574||
      q.z>1143&&abs(q.x-6480)<14.763))return
    b.origin(q.x, h, q.z, q.yaw)
    lightPole(b, 0, 0, 0, K < 2 ? 10.198 : K === 2 ? 8.346 : K === 3 ? 7.778 : 5.655, K >= 5 || K === 4, -d)
    if (K > 0 && K < 4 && id % 3 === 0) {
      b.box(0, 4.762, 0.459, 0.071, 0.065, 1.028, steel)
      b.box(0, 3.928, 0.478, 0.039, 1.622, 0.702, id % 6 ? 0x9b3726 : 0x186375)
      b.wall(0.029, 4.016, 0.479, 0.671, 0.526, 0xffffff, 13, -PI / 2, sg.rivers)
    }
    if (K === 0 || r.f & 2) railings(b, r, s, d)
  } else {
    q = path.at(s, d * (offset + 1.19))
    if (!open(g, q.x, q.z, r, 0.626, 0.87)) return
    h = level(q.x, q.z) + 0.137
    b.origin(q.x, h, q.z, t)
    if (type === 'road') {
      if (boardname) board(b, boardname)
      if (id % 5 === 0) bin(b, 1.128, 0.02)
    } else if (id % 11 === 0 && K < 5) {
      let away = path.at(s, d * (offset + 2.66))
      if (open(g, away.x, away.z, r, 1, 1.67)) {
        b.origin(away.x, h, away.z, t)
        club(b, sg, id % 2 ? 0x315e5b : 0xb63628)
      }
    } else if (id % 5 === 1) {
      bicycle(b, -0.81, 0.021, 0.34)
      bicycle(b, 0.957, 0.022, 0.385, 0x269cbe)
    } else if (id % 5 === 2) pot(b, 0, 0, 0, 2.11)
    else if (id % 5 === 0) bin(b)
    else bench(b, 0, 0, 0)
  }
}
function storeFront(b, g, block, sg) {
  if(block.through)return
  const { p, id, h, kind } = block
  if (h < 5.7 || kind === 6 || kind === 7 || block.base > 9) return
  let best = null
  for (let j = p.length - 2, i = block.start; i < p.length; j = i, i += 2) {
    let x = p[j],
      z = p[j + 1],
      X = p[i],
      Z = p[i + 1],
      l = hypot(X - x, Z - z)
    if (l < 7.1 || l > 159) continue
    let a = (x + X) / 2,
      c = (z + Z) / 2,
      t = Math.atan2(Z - z, X - x)
    if ((a - block.cx) * -sin(t) + (c - block.cz) * cos(t) < 0) t += PI
    let score = 32
    for (let seg of g.rg.point(a, c)) {
      let r = seg.r
      if (r.profile || r.f & 8 || r.k === 0 || r.k > 6 || r.bridge) continue
      let q = project(a, c, seg.x, seg.z, seg.X, seg.Z)
      let along = (q.x - a) * -sin(t) + (q.z - c) * cos(t)
      if (along <= 1.7 || q.d > r.w * 0.5 + 19 || along < q.d * 0.726) continue
      if (g.styledRoutes.has(r.idx) && q.d < r.w * 0.5 + 13) continue
      let value = q.d - r.w * 0.5 + (r.k === 5 ? 8 : 0)
      if (value < score) score = value
    }
    if (score >= 25 || (best && score >= best.score)) continue
    best = { a, c, l, t, score }
  }
  if (!best || (!block.plate && noise(block.cx, block.cz) < 0.39)) return
  const { a: x, c: z, l, t } = best
  b.origin(x, block.base, z, t)
  if (block.plate) {
    const { plate, cat, name } = block.plate
    const width = min(l * 0.875, clamp(name.length * 0.99, 4, 14.25))
    const n = min(6.65, width)
    b.box(0, 2.05, 0.16, n, 4.1, 0.44, 0x393936, 21)
    b.wall(0, 1.82, 0.408, n - 0.12, 3.34, 0x466a77, M.PANE)
    b.box(0, 1.92, 0.46, 0.1, 3.68, 0.129, 0xb5b1a3)
    b.box(0, 4.22, 0.46, width + 0.19, 1.37, 0.38, 0xf1e8d4, 21)
    b.wall(0, 4.22, 0.668, width, 1.226, 0xffffff, M.SIGN, 0, plate)
    b.box(0, 3.52, 0.74, width + 0.21, 0.087, 1.26, 0xbab19c, 21)
    return
  }
  const bays = clamp(round(l / 11.46), 1, 7),
    w = l / bays
  for (let i = 0; i < bays; i++) {
    const u = (i + 0.5) * w - l / 2,
      s = (id + 7 * i) % 20
    const set = kind === 4 ? 0 : (id + 3 * i) % 4
    b.wall(u, 1.931, 0.053, w - 0.155, 3.724, 0xffffff, set === 0 ? 11 : 12)
    b.box(u, 4.109, 0.071, w - 0.042, 0.827, 0.186, set === 0 ? 0x652a20 : 0x395356)
    b.wall(u, 4.136, 0.178, min(w * 0.831, 6.433), 0.746, 0xffffff, 13, 0, sg.food[set][s])
    b.box(u - w * 0.5, 1.991, 0.1, 0.246, 3.811, 0.339, 0xb3a89a, 23)
    if (s % 3 === 0) {
      b.face(
        [u - w * 0.5, 3.23, 0.964],
        [u + w * 0.5, 3.23, 0.964],
        [u + w * 0.5, 3.715, 0.084],
        [u - w * 0.5, 3.715, 0.084],
        s % 2 ? 0x154f48 : 0x9e2c1d,
      )
    }
  }
  b.box(0, 0.118, 0.336, l, 0.154, 0.724, 0x99958c)
}
const cell = 126
export class Dressing {
  constructor(r, g) {
    this.r = r
    this.g = g
    this.sg = signs(r, g)
    this.index = new Map()
    this.cache = new Map()
    this.time = 0
    this.at = null
    this.order = []
    this.jobs()
  }
  jobs() {
    const g = this.g,
      idx = this.index
    const post = (q, v) => {
      const k = floor(q.x / cell) * 1024 + floor(q.z / cell)
      if (!idx.has(k)) idx.set(k, [])
      idx.get(k).push(v)
    }
    this.transit = transit(g, this.sg, post)
    for (let r of g.routes) {
      let path = r.path,
        k = r.k,
        l = path.len
      if (r.profile || r.bridge || r.f & 8 || g.styledRoutes.has(r.idx) || l < 10) continue
      const rand = rnd(10542 * r.idx + 424),
        pitch = [42, 37, 33, 32, 35, 65, 25, 39, 7.72][k]
      if (k === 8) {
        for (let s = 1; s < l; s += pitch) post(path.at(s), { type: 'track', r, s, d: 0, id: r.idx })
        continue
      }
      if ((k === 5 && !r.name) || (k === 7 && l < 64)) continue
      for (let i = 0, s = 3 + rand() * (pitch * 0.63); s < l - 2; s += pitch, i++) {
        let id = round(rand() * 21383),
          d = i % 2 ? 1 : -1
        post(path.at(s), { type: 'lamp', r, s, d, id })
        if (k <= 2 && r.w > 12) post(path.at(s), { type: 'lamp', r, s, d: -d, id })
        if (k < 4 && l > 90 && i % 3 === 1)
          for (let d of [1, -1]) post(path.at(s + 5), { type: 'arrow', r, s: s + 5, d, id })
        if (k > 0 && i % 2 === 0 && s < l - 14) {
          let z = s + 11,
            type = k <= 4 && r.name && id % 3 === 0 ? 'road' : 'misc'
          post(path.at(z), { type, r, s: z, d: -d, id })
        }
      }
    }
    for(const a of g.crossings)post(a,{type:'cross',r:a.r,s:a.s,d:1,id:a.r.idx,mark:a})
    for (let b of g.build)
      if (!b.site && b.kind !== 6 && b.kind !== 7 && b.h > 5.7) {
        post({ x: b.cx, z: b.cz }, { type: 'face', b })
      }
  }
  create(key) {
    let items = this.index.get(key) || [],
      b = new Batch(),
      g = this.g
    for (let item of items) {
      if (item.type === 'face') storeFront(b, g, item.b, this.sg)
      else if (item.type === 'transit') renderStop(b, item, this.sg, busStop)
      else routeFurniture(b, g, item, this.sg)
    }
    let mesh = b.mesh(this.r.mat, this.r.scene, '路灯 · 站牌 · 沿街店铺')
    if (mesh) mesh.renderOrder = 1
    const tile = { mesh, last: this.time }
    this.cache.set(key, tile)
    return tile
  }
  update(p, all = false) {
    const r = this.r
    let radius = p.y > 348 ? 0 : p.y > 206 ? 138 : r.quality === 0 ? 176 : r.quality === 1 ? 284 : 364
    if (!this.at || hypot(p.x - this.at.x, p.z - this.at.z) > 32 || radius !== this.at.radius || all) {
      let tiles = [],
        stamp = ++this.time
      this.at = { x: p.x, z: p.z, radius }
      for (let [key, t] of this.cache) if (t.mesh) t.mesh.visible = false
      if (radius)
        for (let u = floor((p.x - radius) / cell); u <= floor((p.x + radius) / cell); u++) {
          for (let v = floor((p.z - radius) / cell); v <= floor((p.z + radius) / cell); v++) {
            let id = u * 1024 + v,
              d = hypot((u + 0.5) * cell - p.x, (v + 0.5) * cell - p.z)
            if (!this.index.has(id) || d > radius + 85) continue
            const tile = this.cache.get(id)
            if (!tile) tiles.push({ d, id })
            else {
              if (tile.mesh) tile.mesh.visible = true
              tile.last = stamp
            }
          }
        }
      this.order = tiles.sort((a, b) => b.d - a.d)
      if (this.cache.size > 128) {
        let keys = [...this.cache].sort((a, b) => a[1].last - b[1].last)
        for (let [id, tile] of keys) {
          if (this.cache.size < 90 || tile.last === stamp) break
          const m = tile.mesh
          if (m) {
            this.r.scene.remove(m)
            m.geometry.dispose()
          }
          this.cache.delete(id)
        }
      }
    }
    let count = 0,
      time = performance.now()
    while (this.order.length) {
      let v = this.order.at(-1)
      if (!all && v.d > 142 && count > 0 && (count >= 5 || performance.now() - time > 2.72)) break
      this.order.pop()
      this.create(v.id)
      count++
    }
    if (count && this.order.length === 0 && p.y < 100) r.shx = Infinity
  }
}
