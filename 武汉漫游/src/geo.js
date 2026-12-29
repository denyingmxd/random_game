import {parkingLayout}from './parking-layout.js'
import {opticClear,opticSolids} from './optics.js'
import {flights,eastFlight}from './gate-path.js'
import {inHanlin}from './square.js'
import {fitHalls,hallFloor}from './campus.js'
import {bundFootprint}from './hankou.js'
import {gardenHalls,protectGarden,qingFloor}from './hanyang.js'
import {setupFields,playLevel,inField}from './field.js'
import {around,meiLevel,meiFloor,fitMei} from './meiyuan.js'
import {installLinks,linkFloor} from './deck-links.js'
import {installCollege,isSchool,schoolFloor,schoolLevel}from './college.js'
import {lakePavilions,pontoons} from './island.js'
import {lingWay} from './ling.js'
import {buildCrossings} from './junctions.js'
import { superseded, installPlaza, courtyard } from './redwall.js'
import { fitLandmark, underArk } from './building-notes.js'
import { makePorts, onPier, shoreApproach } from './ports.js'
// East is +x. South is +z. Heights and path lengths are in metres.
export const PI = Math.PI,
  TAU = 2 * PI,
  { min, max, floor, round, abs, cos, sin, hypot, sqrt } = Math
export const clamp = (v, a, b) => min(b, max(a, v)),
  mix = (a, b, t) => a + (b - a) * t,
  lerp = mix
export const angle = (dx, dz) => Math.atan2(dx, -dz)
export const delta = (a, b) => Math.atan2(sin(b - a), cos(b - a))
export const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t))
export const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const rad = (d) => (d * PI) / 180
export const rnd =
  (seed = 1540) =>
  () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export const noise = (x, z) => {
  let n = Math.imul((x * 8) | 0, 135983) | 0
  n = Math.imul(n ^ ((z * 8) | 0), 0x27d4eb2d)
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296
}
export const meters = (d) => (d < 999 ? round(d) + ' m' : (d / 1000).toFixed(1) + ' km')
// Paint and simulated vehicles must agree on which part is a lane.
export const laneCount = (r) =>
  r.bridge
    ? clamp(2 * round((r.bridge.w * 0.5 - 2.65) / 3.46), 2, 6)
    : r.f & 1 || r.w < 5.35
      ? clamp(round(r.w / 3.56), 1, 6)
      : clamp(round(r.w / 7.12) * 2, 2, 6)
export const BASE = 3.8
// Local height above the simulated shoreline. A few small administrative
// quarter slopes and hilltop bridge landings keep hand-fitted approaches.
const legacy = [
  [-1655, -866, 624, 214, 42, 0.018],
  [-2150, -926, 327, 173, 27, 0.04],
  [908, 351, 601, 160, 34, 0.23],
  [1592, 490, 730, 192, 32, 0.135],
  [1249, -624, 475, 125, 15, 0.016],
  [-6024, -829, 514, 220, 24, -0.2],
  [8173, 4276, 543, 260, 17, 0.1],

  [2455, 339, 316, 98, 18, -0.8],
  [3017, 3201, 392, 140, 24, -0.22],
].map(([x, z, a, b, h, t]) => ({
  x,
  z,
  a,
  b,
  h,
  c: cos(t),
  s: sin(t),
  w: abs(cos(t)) * a + abs(sin(t)) * b,
  l: abs(sin(t)) * a + abs(cos(t)) * b,
}))
export const hills = legacy.slice()
let reliefIndex = new Map()
function terrainIndex(data) {
  hills.length = 0
  reliefIndex = new Map()
  const use = (h) => {
    hills.push(h)
    const x0 = floor((h.x - h.w) / 384),
      x1 = floor((h.x + h.w) / 384),
      z0 = floor((h.z - h.l) / 384),
      z1 = floor((h.z + h.l) / 384)
    for (let i = x0; i <= x1; i++)
      for (let j = z0; j <= z1; j++) {
        let key = i * 512 + j,
          list = reliefIndex.get(key)
        if (!list) reliefIndex.set(key, (list = []))
        list.push(h)
      }
  }
  for (const h of legacy) use(h)
  for (const [name, x0, z0, step, W, H, samples] of data.relief || []) {
    const w = ((W - 1) * step) / 2,
      l = ((H - 1) * step) / 2
    use({ x: x0 + w, z: z0 + l, x0, z0, step, w, l, W, H, name, grid: new Uint16Array(samples) })
  }
}
terrainIndex({})
const bridgeAprons = [
  [-1481, -744.5, 36.753684],
  [500, 301.5, 22.01155],
]
export function level(x, z) {
  let high = 0
  const list = reliefIndex.get(floor(x / 384) * 512 + floor(z / 384))
  if (!list) return BASE
  for (let i = 0; i < list.length; i++) {
    const h = list[i],
      dx = x - h.x,
      dz = z - h.z
    if (abs(dx) > h.w || abs(dz) > h.l) continue
    if (h.grid) {
      const u = (x - h.x0) / h.step,
        v = (z - h.z0) / h.step,
        k = min(h.W - 2, floor(u)),
        j = min(h.H - 2, floor(v))
      const t = j * h.W + k,
        p = h.grid
      let height = 0.25 * mix(mix(p[t], p[t + 1], u - k), mix(p[t + h.W], p[t + h.W + 1], u - k), v - j)
      if (h.name === '龟山' || h.name === '蛇山') {
        const cx = h.name === '龟山' ? -1431 : 676,
          cz = h.name === '龟山' ? -889 : 324
        // Preserve the level foundation of the tower, then join the radar profile.
        height = mix(
          high,
          height,
          0.73 *
            smooth((hypot(x - cx, z - cz) - 91) / 154) *
            smooth(min(h.w - abs(dx), h.l - abs(dz)) / 104),
        )
      }
      high = h.name === '龟山' || h.name === '蛇山' ? height : max(high, height)
      continue
    }
    const q = (dx * h.c + dz * h.s) ** 2 / (h.a * h.a) + (dz * h.c - dx * h.s) ** 2 / (h.b * h.b)
    if (q < 1) high = max(high, h.h * smooth((1 - q) * 1.14))
  }
  // Minzhu Road runs at the foot of the northern slope. The broad legacy
  // ellipse otherwise lifts the shop roofs onto the ridge. Reconcile it
  // with a narrower shoulder in front of the pagoda, not a new north gate.
  if (high>0 && x>506 && x<958 && z>80 && z<312){
    const street=197.8+.165*(x-675)
    const ramp=smooth((z-street-25)/73)
    const w=smooth((x-506)/117)*smooth((958-x)/148)*smooth((312-z)/24)
    high=mix(high,high*ramp,w)
  }
  // A short, level apron at each end of the hilltop bridge keeps the
  // carriageway and the adjoining ground continuous across the full width.
  if (high > 0) {
    for (let p of bridgeAprons) {
      if (abs(x - p[0]) > 63 || abs(z - p[1]) > 63) continue
      const d = hypot(x - p[0], z - p[1])
      if (d < 63) high = mix(p[2] - BASE, high, smooth((d - 18) / 45))
    }
  }
  // Grade the east parking apron below Snake Hill. The coarse terrain
  // grid otherwise places buses on a steep slope. Blend back at the edge.
  if(x>1148&&x<1284&&z>516&&z<644){
    const u=.91177*(x-1172)+.41071*(z-594.5)
    const v=.91177*(z-594.5)-.41071*(x-1172)
    const d=hypot(max(0,abs(u-36.5)-28.5),max(0,abs(v+33.4)-24))
    if(d<23)high=mix(4.03+.004*(u-14)-.022*(v+41),high,smooth(d/23))
  }
  if(x>6290&&x<6420&&z>973&&z<1120){
    // The Songqing Gymnasium occupies a level terrace above the lake.
    const u=(x-6351.75)*.9929-(z-1044.5)*.1187
    const v=(z-1044.5)*.9929+(x-6351.75)*.1187
    const d=hypot(max(0,abs(u)-22.84),max(0,abs(v-5.5)-38.26))
    if(d<29)high=mix(2.52,high,smooth(d/29))
  }
  const grade=isSchool(x,z)?schoolLevel(x,z,BASE+high):BASE+high
  const field=playLevel(x,z,grade)
  return around(x,z)?meiLevel(x,z,field):field
}
export function project(x, z, ax, az, bx, bz) {
  const dx = bx - ax,
    dz = bz - az,
    v = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1)
  const a = ax + v * dx,
    b = az + v * dz
  return { x: a, z: b, v, d: hypot(x - a, z - b) }
}
export function polyInside(x, z, p, start = 0) {
  let inside = false
  for (let j = p.length - 2, i = start; i < p.length; j = i, i += 2) {
    const a = p[i],
      b = p[i + 1],
      c = p[j],
      d = p[j + 1]
    if (b > z != d > z && x < ((c - a) * (z - b)) / (d - b) + a) inside = !inside
  }
  return inside
}
export function bbox(p, start = 0) {
  let x = Infinity,
    z = x,
    X = -x,
    Z = -z
  for (let k = start; k < p.length; k += 2) {
    x = min(x, p[k])
    z = min(z, p[k + 1])
    X = max(X, p[k])
    Z = max(Z, p[k + 1])
  }
  return { x, z, X, Z, cx: (x + X) * 0.5, cz: (z + Z) * 0.5 }
}
function halve(a, i = 0) {
  for (; i < a.length; i++) a[i] *= 0.5
  return a
}
export class Grid {
  constructor(cell = 120) {
    this.size = cell
    this.cells = new Map()
  }
  key(x, z) {
    return floor(x / this.size) * 2048 + floor(z / this.size)
  }
  put(x, z, X, Z, v) {
    const s = this.size,
      m = this.cells
    for (let i = floor(x / s); i <= floor(X / s); i++)
      for (let j = floor(z / s); j <= floor(Z / s); j++) {
        let k = i * 2048 + j,
          b = m.get(k)
        if (!b) m.set(k, (b = []))
        b.push(v)
      }
  }
  point(x, z) {
    return this.cells.get(this.key(x, z)) || []
  }
  query(x, z, r) {
    const s = this.size,
      out = new Set()
    for (let i = floor((x - r) / s); i <= floor((x + r) / s); i++)
      for (let j = floor((z - r) / s); j <= floor((z + r) / s); j++) {
        let b = this.cells.get(i * 2048 + j)
        if (b) for (let v of b) out.add(v)
      }
    return [...out]
  }
}
export class Path {
  constructor(points) {
    this.p = points
    this.ds = [0]
    let l = 0
    for (let i = 2; i < points.length; i += 2) {
      l += hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1])
      this.ds.push(l)
    }
    this.len = l
    this.box = bbox(points)
  }
  at(s, off = 0) {
    const d = this.ds,
      p = this.p
    s = clamp(s, 0, this.len)
    let i = 1
    if (d.length > 30) {
      let a = 1,
        b = d.length - 1
      while (a < b) {
        let k = (a + b) >> 1
        if (d[k] < s) a = k + 1
        else b = k
      }
      i = a
    } else while (i < d.length - 1 && s > d[i]) i++
    let j = i * 2,
      seg = d[i] - d[i - 1] || 1,
      u = p[j - 2],
      v = p[j - 1]
    let dx = (p[j] - u) / seg,
      dz = (p[j + 1] - v) / seg,
      x = u + (s - d[i - 1]) * dx - off * dz,
      z = v + (s - d[i - 1]) * dz + off * dx
    return { x, z, dx, dz, yaw: angle(dx, dz), s }
  }
  nearest(x, z) {
    let best = null,
      dist = Infinity
    const p = this.p
    for (let i = 2; i < p.length; i += 2) {
      const a = project(x, z, p[i - 2], p[i - 1], p[i], p[i + 1])
      if (a.d < dist) {
        let j = i / 2
        dist = a.d
        best = this.at(mix(this.ds[j - 1], this.ds[j], a.v))
        best.d = dist
        best.off = (z - a.z) * best.dx - (x - a.x) * best.dz
      }
    }
    return best
  }
}
export class Bridge extends Path {
  constructor(b, i) {
    super(halve(b.path))
    this.i = i
    this.name = b.name
    this.type = b.type
    this.h = b.h
    this.w = b.w
    this.a = b.a
    this.b = b.b
    this.first = min(b.r, max(60, b.a - 12))
    this.last = min(b.r, max(60, this.len - b.b - 9))
    if (i === 0) {
      this.first = 387
      this.last = 653
    }
    if (this.type === 'tianxing') this.last = 334
    // Allow the approach to start above the very edge of the river.
    // Particularly important for the short southeastern end of Erqi.
    if(i===7){this.last=302;this.first=310}
    if(i===2){this.first=this.last=330}
    if(i===11){this.first=this.last=318}
    if(i===1){this.first=248;this.last=249}
    this.focus = this.type === 'tianxing' ? 3639 : (this.a + this.b) / 2
    this.ends = [this.at(0), this.at(this.len)]
  }
  height(s) {
    // A bridge deck is tied to its abutments. Terrain falls away below;
    // following ground samples here produced an artificial dip over Guishan.
    const west=s/this.first, east=(this.len-s)/this.last
    if(west>=1&&east>=1)return this.h
    const f=clamp(min(east,west),0,1)
    const q=this.ends[west<=east?0:1]
    const base=level(q.x,q.z)+.16
    return mix(base,this.h,f*.78+smooth(f)*.22)
  }
  place(s, off = 0) {
    let p = this.at(s, off)
    p.y = this.height(s)
    p.bridge = this.i
    return p
  }
}
export class Geo {
  constructor(data) {
    this.data = data
    terrainIndex(data)
    this.grade=level
    this.lakeNames = new Map((data.lakes || []).map((u) => [u[0], u[1]]))
    this.bounds = data.bounds
    this.bridges = data.bridges.map((b, i) => new Bridge(b, i))
    this.rg = new Grid(108)
    this.bg = new Grid(66)
    this.wg = new Grid(180)
    this.sg = new Grid(112)
    this.objects = []
    this.build = []
    this.routes = []
    for (let s of data.land) for (let l of s) halve(l)
    for (let [k, s] of data.green) for (let l of s) halve(l)
    for (let [k, l] of data.sports) halve(l)
    // Scan-line buckets avoid testing a 20 km river polygon for every step.
    this.bands = new Map()
    this.edges = []
    for (let j = 0; j < data.water.length; j++) {
      const g = data.water[j],
        big = g[0]?.length > 150
      for (let ll of g) {
        let r = halve(ll)
        for (let i = 0, k = r.length - 2; i < r.length; k = i, i += 2) {
          let x = r[i],
            z = r[i + 1],
            X = r[k],
            Z = r[k + 1]
          if (z === Z && x === X) continue
          const s = { x, z, X, Z, j, big }
          this.edges.push(s)
          this.wg.put(min(x, X) - 12, min(z, Z) - 12, max(x, X) + 12, max(z, Z) + 12, s)
          if (z !== Z)
            for (let a = floor(min(z, Z) / 30); a <= floor(max(z, Z) / 30); a++) {
              let b = this.bands.get(a)
              if (!b) this.bands.set(a, (b = []))
              b.push(s)
            }
        }
      }
    }
    setupFields(this,level)
    let idx = 0
    // The OSM stair and sidewalk tracks at Simenkou overlap the side of
    // the modelled deck. Align the landing with its walkable outer edge.
    const b = this.bridges[0]
    if (b && !b.stair) {
      const s = (b.accessS = b.nearest(408, 275.5).s)
      b.stair = { top: b.at(s, 11.55), corner: b.at(s, 15.2), foot: b.at(s - 25, 15.2) }
    }
    for (let a of data.roads) {
      halve(a, 4)
      const [k, id, w, f] = a,
        m = f & 16 ? this.bridges[f >> 6] : null
      const sid = data.wayids?.[idx] || 0
      let points = shoreApproach(sid,a.slice(4)),
        stair = null
      if ([1216728240, 1216728242, 1568044481].includes(sid)) {
        const { foot, corner, top } = b.stair
        const H = b.height(b.accessS) + 0.13
        if (sid === 1216728240) points.splice(-2, 2, foot.x, foot.z)
        else {
          const [u, v] = sid === 1216728242 ? [foot, corner] : [corner, top]
          points = [u.x, u.z, v.x, v.z]
          stair = [
            0,
            sid === 1216728242 ? 0 : 10 * (H - level(u.x, u.z) - 0.121),
            10 * distance(u, v),
            10 * (H - level(v.x, v.z) - 0.121),
          ]
        }
      }
      if(sid===675321061)points=eastFlight
      const path = m || new Path(points)
      const r = { k, id, w: w * 0.1, f, idx: idx++, name: data.names[id], path, bridge: m }
      r.sid = data.wayids?.[r.idx] || 0
      // Narrow the untagged carriageway here to fit between the mapped
      // campus street and the separate cycleway just 4 m away.
      if (r.sid === 247043755 || r.sid === 853221430) r.w = 6.26
      r.rule = data.rules?.[r.idx] || 0
      // A short section of the mapped Nanhu shore path crosses a ~4 m inlet.
      // Give it a continuous footway bed. The crossing type is inferred.
      if(r.sid===1125567164){r.f|=2;r.rule|=128}
      if(sid===1033376828||sid===1033376829||sid===369319792)r.rule|=128
      r.cycle = data.cycles?.[r.sid] || 0
      r.maxspeed = data.limits?.[r.idx] || (r.rule&8192?60:0)
      // Four lanes of Qingchuan Avenue share a single central gateway.
      if(sid===1055558225||sid===1055558224||sid===455322023)r.w=7.3
      const h = stair || flights(r,level)|| data.profiles?.[r.idx]
      if (stair) {
        r.w = 2.92
        r.name = '武昌桥头 · 人行梯道'
      }
      if (h) {
        const bore = data.bores?.[r.idx]
        const approach=data.bayiRamps?.[r.idx]
        r.tube = !!(r.rule & 4)||!!approach
        if (r.tube) {
          r.portalIn = bore ? !!bore[0] : true
          r.portalOut = bore ? !!bore[1] : true
          r.tubeGroup = bore?.[2] ?? -1
          r.forks = (bore?.slice(3) || []).map((v) => v / 10)
          r.entrySpan=r.tubeGroup===7?(path.len-596)*.5:81
          r.openCut = (d) => (r.portalIn && d < r.entrySpan) || (r.portalOut && path.len - d < r.entrySpan)
          if(approach){
            r.portalIn=r.portalOut=false
            r.tubeGroup=7
            r.apron=approach
            r.openCut=()=>true
            r.rampEnd=approach[1]?path.len-approach[0]/10:approach[0]/10
          }
        }
        r.profile = h
        r.rise = (s) => {
          const d = s * 10
          let i = 2
          while (i < h.length - 2 && d > h[i]) i += 2
          return 0.1 * mix(h[i - 1], h[i + 1], clamp((d - h[i - 2]) / (h[i] - h[i - 2] || 1), 0, 1))
        }
        const lift = [0.25, 0.224, 0.201, 0.183, 0.168, 0.151, 0.139, 0.121][k]
        r.roadY = (s, x, z) => {
          const h = r.rise(s)
          // Continue under the hills by the water, without climbing to a summit.
          const bank = r.tube ? mix(BASE, level(x, z), smooth(1 + h / 6.5)) : level(x, z)
          return bank + h + lift + 0.024
        }
      }
      if (m) m.road = r
      this.routes.push(r)
      const p = path.p
      for (let i = 2; i < p.length; i += 2) {
        let x = p[i - 2],
          z = p[i - 1],
          X = p[i],
          Z = p[i + 1]
        const l = hypot(X - x, Z - z)
        if (l < 0.1) continue
        const seg = {
          x,
          z,
          X,
          Z,
          l,
          ix: i / 2 - 1,
          r,
          start: path.ds[i / 2 - 1],
          dx: (X - x) / l,
          dz: (Z - z) / l,
        }
        let pad = r.w / 2 + 6
        this.rg.put(min(x, X) - pad, min(z, Z) - pad, max(x, X) + pad, max(z, Z) + pad, seg)
      }
    }
    installLinks(this)
    this.towerParts=[]
    const shelters = new Set(data.canopies || [])
    let row = 0
    for (let a of data.fabric ? data.blocks.concat(data.fabric.blocks) : data.blocks) {
      const source = row++
      halve(a, 2)
      const b = bbox(a, 2)
      b.p = a
      b.base = level(b.cx, b.cz)
      const estimate = data.fabric?.match?.[source]
      b.sourceType = source < data.native ? 'osm' : 'cbmf'
      b.heightType =
        estimate || a[1] & 128 ? 'model' : a[1] & 32 ? 'height' : a[1] & 64 ? 'floors' : 'default'
      if(estimate)b.estimator=Number(data.fabric.method?.[source]||1)
      else if(a[1]&256)b.estimator=3
      b.h = (estimate || a[0]) / 10
      const { cx, cz } = b
      // Keep secondary records off the Hankou station forecourt, historic
      // water tower and riverside approaches without touching mapped outlines.
      if (source >= data.native) {
        const t = -0.32,
          u = (cx + 3919) * cos(t) + (cz + 7926) * sin(t),
          v = (cz + 7926) * cos(t) - (cx + 3919) * sin(t)
        if (abs(u) < 207 && v > 142 && v < 265) continue
        if (hypot(cx + 507, cz + 3497) < 49.5 || opticClear(cx,cz)) continue
        if (hypot(cx-6372.5,cz-1064.75)<2.6||hypot(cx+1037.25,cz+905.25)<2.34)continue
        if (hypot(cx + 152, cz + 126) < 22 || superseded(b)) continue
      }
      if (
        (cx > 300 && cx < 2100 && abs(cz - 326 - (cx - 672) * 0.197) < 224) ||
        (cx > -2230 && cx < -765 && cz > -1220 && cz < -556)
      ) {
        if (b.heightType === 'default' && source >= data.native && b.base > 8.5) continue
        if (b.heightType === 'default' && b.h > 23) {
          b.h = 9 + floor(noise(cx, cz) * 4) * 3.2
          a[1] = noise(cz, cx) < 0.57 ? 4 : 0
        }
      }
      if (b.heightType === 'default' && hypot(cx - 194, cz + 3170) < 275 && b.h > 41) {
        b.h = 19
        a[1] = 2
      }
      b.source = source
      b.osm = data.blockids?.[source] || 0
      b.canopy = shelters.has(b.osm) || b.osm === 1350642054 || b.osm === 1228706574
      if (b.canopy && b.osm !== 1228706574) b.h = clamp(b.h, 4.65, 13)
      fitLandmark(b)
      fitHalls(this,b)
      fitMei(this,b)
      bundFootprint(this,b)
      if(b.osm===2971642228)b.h=3.86
      // w733293309 overlaps three mapped walks between the quays. Keep
      // the terminal outline at roof level. Model a permeable arcade below.
      if(b.osm===1466586618){
        b.site='terminal'
        b.label='中华路候船厅'
        b.h=6.21
        b.heightType='default'
        b.skipTo=4.87
        b.kiosks=[[10.19,12.7,5.97,11.46],[8.03,-15.26,10.94,10.716]]
        for(const [u,v,w,d]of b.kiosks){
          const x=-51.5+u*cos(.674)-v*sin(.674),z=-340+u*sin(.674)+v*cos(.674)
          this.solidRect(x,z,w,d,b.base+4.96,.674)
        }
      }
      if(gardenHalls[b.osm]){
        ;[b.label,b.h,b.rot,b.wide,b.deep]=gardenHalls[b.osm]
        b.site='gardenHall';b.heightType='default'
      }
      if(lakePavilions[b.osm]){
        ;[b.h,b.label]=lakePavilions[b.osm]
        b.site="huxin";b.heightType="default"
      }
      if(b.osm===1350274830){
        b.site='tieMen'
        b.h=26;b.heightType='reference'
        b.label='铁门关'
      }else if(b.osm===2084226332){
        b.canopy=true;b.h=6.9;b.heightType='default'
      }else if(data.arcades?.[b.osm]){
        const quay=b.osm===2992605934||b.osm===2992605936
        b.site='arcade'
        b.label=quay?'汉街':b.osm===2630505302?'武昌万象城':'武昌站公交综合体'
        b.quay=quay
        b.feet=quay?[]:data.arcades[b.osm].map(v=>v.map(a=>a*.1))
        b.skipTo=quay?0:7.6
        b.h=quay?3.48:b.osm===2630505302?30.3:12.5
        if(quay)b.base=.28
        b.heightType='default'
        for(const p of b.feet)this.addSolid(p,b.base+7.7)
      }
      const details=data.blocks3d?.[b.osm]
      b.envelope=data.envelope?.[b.osm]
      if(details&&!b.site&&!b.canopy){
        const [base,flag,volumes]=details
        b.h=base*.1
        b.heightType=flag===32?'height':flag===64?'floors':'default'
        b.parts=[]
        for(const [id,foot,top,code,...coords] of volumes){
          const p=[top,code,...coords.map(x=>x*.25)],box=bbox(p,2)
          const v=Object.assign(box,{p,source,sourceType:'osm',id:-1,osm:id,part:true,
            base:b.base+foot*.1,top:b.base+top*.1,h:(top-foot)*.1,kind:code&15,
            heightType:code&32?'height':code&64?'floors':'default',start:2,lifted:true})
          if(!b.crown||v.top>b.crown.top)b.crown=v
          this.bg.put(v.x-12,v.z-12,v.X+12,v.Z+12,v)
          b.parts.push(v)
          this.towerParts.push(v)
        }
      }
      const stand=data.stands?.[b.osm]
      if(stand&&this.trackById.has(stand[0])){
        b.site='seating'
        b.stand=stand
        b.base=this.trackById.get(stand[0]).y
        b.h=stand[1]*.387+.603
        b.heightType='default'
      }
      const passage=data.through?.[b.osm]
      if(passage&&!b.canopy&&!b.site){
        const [h,feet]=passage
        let lowest=b.base,highest=b.base
        for(let i=2;i<b.p.length;i+=2){
          const y=level(b.p[i],b.p[i+1])
          lowest=min(lowest,y);highest=max(highest,y)
        }
        b.lowerBase=lowest-.42
        b.through=highest+.1*h
        b.skipTo=b.through-b.base
        b.h=max(b.h,b.skipTo+.558)
        b.feet=feet.map(a=>a.map(d=>d/10))
        for(const p of b.feet)this.addSolid(p,b.through)
      }
      b.top = b.base + b.h
      b.kind = a[1] & 15
      b.id = this.build.length
      b.start = 2
      this.build.push(b)
      this.bg.put(b.x - 12, b.z - 12, b.X + 12, b.Z + 12, b)
    }
    installPlaza(this)
    installCollege(this)
    protectGarden(this,level)
    this.protectRail()
    this.mooring=pontoons(data)
    makePorts(this)
    opticSolids(this,BASE)
    buildCrossings(this)
    parkingLayout(this)
  }
  protectRail(){
    // These spans are tagged viaduct/bridge. Several OSM buildings are
    // station canopies. Rendering a solid extrusion would fill the track.
    this.railGrid=new Grid(72)
    this.viaducts=[]
    for(const [n,color,names,parts] of this.data.subway){
      const rec=this.data.rail?.[n]
      if(!rec?.hi?.length)continue
      const {s,hi}=rec
      const line={n,color,path:new Path(parts[0]),hi,height:n===1?12.6:n===5?15.4:12.9}
      line.stations=s.flatMap((d,j)=>hi.some(([a,b])=>a<=d&&d<=b)?[{s:d,name:names[j],...line.path.at(d)}]:[])
      this.viaducts.push(line)
      for(let [a,b] of hi){
        for(let t=a;t<b;t+=2.5){
          const q=line.path.at(t)
          const h=level(q.x,q.z)+line.height
          const station=line.stations.find(v=>abs(v.s-t)<(n===1?53:74))
          const w=station?9.5:4.55
          if(round((t-a)/2.5)%4===0)this.railGrid.put(q.x-w-15,q.z-w-15,q.x+w+15,q.z+w+15,
            {x:q.x,z:q.z,w:w+10,y:h+(station?8.7:5.6)})
          for(let block of this.bg.point(q.x,q.z)){
            if(block.site||block.top<h-4.5||block.x>q.x+w||block.X<q.x-w||block.z>q.z+w||block.Z<q.z-w)continue
            let p=block.p,k=block.start, hit=polyInside(q.x,q.z,p,k)
            if(!hit)for(let i=k,j=p.length-2;i<p.length;j=i,i+=2){
              if(project(q.x,q.z,p[i],p[i+1],p[j],p[j+1]).d<w){hit=true;break}
            }
            if(!hit)continue
            if(station && (block.osm || hypot(block.cx-q.x,block.cz-q.z)<17)) {
              block.site='platform'
              block.canopy=true
              block.top=h+8;block.h=block.top-block.base
            }else if(!block.osm){
              // Uncertain secondary roofs under the elevated alignment.
              block.h=max(2.7,min(block.h,h-4.7-block.base))
              block.top=block.h+block.base
              block.heightType='default'
            }
          }
        }
      }
    }
  }
  addSolid(p, top, base = 0) {
    const b = bbox(p)
    Object.assign(b, { p, top, base, start: 0, id: -1, h: top - base })
    this.objects.push(b)
    this.bg.put(b.x - 12, b.z - 12, b.X + 12, b.Z + 12, b)
  }
  solidRect(x, z, w, l, h, t = 0, base = 0) {
    const c = cos(t),
      s = sin(t),
      p = []
    for (let [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      p.push(x + (u * c * w) / 2 - (v * s * l) / 2, z + (v * c * l) / 2 + (u * s * w) / 2)
    this.addSolid(p, h, base)
  }
  inside(x, z, pad = 15) {
    const [a, b, c, d] = this.bounds
    return x >= a + pad && z >= b + pad && x <= c - pad && z <= d - pad
  }
  wet(x, z) {
    let h = false,
      ls = this.bands.get(floor(z / 30))
    if (!ls) return false
    for (let i = 0; i < ls.length; i++) {
      const a = ls[i]
      if (a.z > z != a.Z > z && x < a.x + ((a.X - a.x) * (z - a.z)) / (a.Z - a.z)) h = !h
    }
    return h
  }
  waterName(x, z) {
    const crossings = this.bands.get(floor(z / 30)) || []
    let id = -1,
      d = Infinity,
      active = false
    for (const q of crossings) {
      if (q.z > z === q.Z > z) continue
      const dx = q.x + ((q.X - q.x) * (z - q.z)) / (q.Z - q.z) - x
      if (dx <= 0) continue
      if (dx < d) {
        d = dx
        id = q.j
      }
      active = !active
    }
    return active ? this.lakeNames.get(id) || '' : ''
  }
  shore(x, z, m = Infinity) {
    let d = m
    for (let e of this.wg.point(x, z)) d = min(d, project(x, z, e.x, e.z, e.X, e.Z).d)
    return d
  }
  dock(x, z, water, clear = 5, any = false) {
    let best = null,
      score = Infinity
    for (let rr of [160, 600, 1500, 3700, 8800, 22000]) {
      let edges = rr > 4000 ? this.edges : this.wg.query(x, z, rr)
      for (let e of edges) {
        if (!any && water && !e.big) continue
        let a = project(x, z, e.x, e.z, e.X, e.Z)
        if (a.d > score + 20) continue
        let dx = e.Z - e.z,
          dz = e.x - e.X,
          l = hypot(dx, dz) || 1
        for (let j of [-1, 1]) {
          let u = (dx * j) / l,
            v = (dz * j) / l
          for (let offset of [clear, clear + 9, clear + 19]) {
            let xx = a.x + u * offset,
              zz = a.z + v * offset
            if (
              !this.inside(xx, zz, 65) ||
              this.wet(xx, zz) !== water ||
              this.shore(xx, zz, clear) < clear * 0.55
            )
              continue
            if (!water && this.collision(xx, zz, 1)) continue
            let s = hypot(xx - x, zz - z) + (water && !this.wet(xx + u * 22, zz + v * 22) ? 140 : 0)
            if (s < score) {
              score = s
              best = { x: xx, z: zz, yaw: angle(u, v) }
            }
            break
          }
        }
      }
      if (best && score < rr) break
    }
    return best || { x: water ? -475 : 225, z: water ? -936 : -3150, yaw: 0 }
  }
  collision(x, z, r = 0, y = null) {
    if (y !== null && y < BASE - 2.7) {
      // The Bayi underpass goes below a mapped building. Surface outlines
      // should still stop the car back at street level.
      for (const a of this.rg.point(x, z)) {
        if (!a.r.tube) continue
        const q = project(x, z, a.x, a.z, a.X, a.Z)
        if (q.d <= a.r.w / 2 + 0.25 && abs(a.r.roadY(a.start + q.v * a.l, x, z) - y) < 1.26) return null
      }
    }
    y ??= 0
    for (const b of this.bg.point(x, z)) {
      if (
        (b.lifted && y < b.base) ||
        (b.canopy && y < b.top - 1.1) ||
        b.top < y + 0.12 ||
        x < b.x - r ||
        z < b.z - r ||
        x > b.X + r ||
        z > b.Z + r
      )
        continue
      if(b.skipTo && y<b.base+b.skipTo-.2)continue
      if(b.site==='tieMen'){
        const u=(x+1052.73)*.9930+(z+966)*.1182
        if(y<b.base+7.48 && abs(u)<7.65-r)continue
        const v=(z+966)*.9930-(x+1052.73)*.1182
        if(y>b.base+17.805&&(abs(u)>11.049+r||abs(v)>5.46+r))continue
        if(u<-16.53&&y>b.base+4.3)continue
        if(u<=-12.43&&u>=-16.56&&abs(v)<1.94&&y>b.base+12.76)continue
        if(y>b.base+16.694&&abs(v)<2.02-r)continue
        if(y<b.base+3.67 && abs(abs(u)-14.49)<2.14-r)continue
      }
      if (b.site === 'ark' && underArk(b, x, z, r, y)) continue
      let p = b.p,
        k = b.start
      if (polyInside(x, z, p, k)) return b
      if (r > 0)
        for (let i = k, j = p.length - 2; i < p.length; j = i, i += 2) {
          let dx = p[j] - p[i],
            dz = p[j + 1] - p[i + 1]
          let t = clamp(((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz || 1), 0, 1)
          if ((x - p[i] - t * dx) ** 2 + (z - p[i + 1] - t * dz) ** 2 < r * r) return b
        }
    }
    return null
  }
  nearbyBridge(x, z, r = 1) {
    let closest = null
    for (let b of this.bridges) {
      let f = b.box,
        k = b.w / 2 + r
      if (x < f.x - k || x > f.X + k || z < f.z - k || z > f.Z + k) continue
      let q = b.nearest(x, z)
      if (q.d < k && (!closest || q.d < closest.d)) closest = { ...q, b, y: b.height(q.s) }
    }
    return closest
  }
  nearest(x, z, opt = {}) {
    const { radius = 450, maxKind = 5, minKind = 0, named = false, valid = null, major = false } = opt
    let v = null,
      best = Infinity
    for (let rr of [38, 142, 550, 2350, 6400, 17000]) {
      const r = min(radius, rr)
      for (let a of this.rg.query(x, z, r)) {
        const way = a.r
        if (
          way.k > maxKind ||
          way.k < minKind ||
          way.f & 8 ||
          (named && !way.name) ||
          (valid && !valid(way))
        )
          continue
        let q = project(x, z, a.x, a.z, a.X, a.Z)
        if (q.d > radius) continue
        let score = q.d + (major ? max(0, way.k - 1) * 5 : 0)
        if (best <= score) continue
        best = score
        let s = a.start + q.v * a.l
        v = { ...q, s, dx: a.dx, dz: a.dz, yaw: angle(a.dx, a.dz), r: way, seg: a }
      }
      if ((v && best < rr) || rr >= radius) break
    }
    return v
  }
  surface(x, z, prev = -1, playerY = null, mode = null) {
    if(mode!==1&&inHanlin(x,z)&&(playerY==null||playerY>3.01))
      return {y:BASE+.221,bridge:-1,road:false,plaza:true,wet:false}
    if(x>6461&&x<6826&&z>1100&&z<1238){
      const ly=hallFloor(x,z)
      if(ly!=null)return {y:ly+.044,bridge:-1,road:false,wet:false}
    }
    if(x> -992&&x< -948&&z> -980&&z< -939){
      const y=qingFloor(x,z,level)
      if(y!=null)return {y:y+.041,bridge:-1,road:false,wet:false}
    }
    if(around(x,z)){
      const f=meiFloor(x,z)
      if(f)return f
    }
    if(isSchool(x,z)){
      const f=schoolFloor(x,z,playerY)
      if(f)return f
    }
    if (x>645&&x<709&&z>-20&&z<97){
      const floor=courtyard(x,z,playerY,mode)
      if(floor)return floor
    }
    const pier = onPier(this, x, z)
    if (pier && (playerY == null || playerY > 0.55)) return pier
    if(mode!==1&&this.feet){
      const f=linkFloor(this,x,z,playerY)
      if(f)return f
    }
    const q = this.nearbyBridge(x, z, 0.08)
    // A ground path may run directly alongside the first metres of a ramp.
    // Score it before entering the deck, otherwise a pedestrian below a
    // flyover can get locked onto its parapet (e.g. Qingchuan Street).
    const deck =
      q && q.d <= q.b.w / 2 + 0.1 && (prev === q.b.i || playerY == null || abs(playerY - q.y) < 1.2)
    const onFoot = mode === 0 && playerY != null
    const surfaceLane = onFoot && abs(playerY - level(x, z) - 0.175) < 0.53
    const stairExit = onFoot && deck && q.b.i === 0 && q.off > 12.1 && abs(q.s - q.b.accessS) < 1.55
    if (deck && !stairExit && !(surfaceLane && q.d > 4))
      return { y: q.y + 0.04, bridge: q.b.i, road: true, wet: false }
    let water = this.wet(x, z),
      road = false,
      h = level(x, z),
      raise = 0.08
    let grade = null,
      score = Infinity,
      flat = Infinity
    for (const a of this.rg.point(x, z)) {
      const way = a.r
      if (way.f & 16 || way.k >= 8 || lingWay(way.sid)) continue
      if (way.profile) {
        if (mode === 1 && way.k >= 6) continue
        const q = project(x, z, a.x, a.z, a.X, a.Z)
        const half = way.w * 0.5
        if (q.d > half + 0.14) continue
        const s = a.start + a.l * q.v
        const y = way.roadY(s, x, z),
          rise = way.rise(s)
        const ramp = way.tube && way.openCut(s)
        if (playerY == null && abs(rise) > 1.34 && !ramp) continue
        const dy = playerY == null ? 0 : abs(y - playerY)
        if (dy > 1.31) continue
        // When a ramp splits from a carriageway the two pavement meshes
        // touch. Prefer the lane that still has room for the whole vehicle.
        const edge = mode === 1 && q.d > half - 0.83 ? 8 : 0
        // At a low underpass lip an overpass can be closer in plan
        // even while the vehicle is following a different level.
        const vertical = mode === 1 && playerY!=null ? 5.6*max(0,dy-.28) : 0
        const rank = dy * 0.39 + q.d + edge + vertical
        if (rank < score) {
          score = rank
          grade = { y, bridge: -1, road: way.k < 6, wet: false, way, s, d: q.d, rise }
        }
        continue
      }
      if (water && !(way.f & 2)) continue
      const dist = project(x, z, a.x, a.z, a.X, a.Z).d
      if (dist > way.w / 2 + 0.4) continue
      if (surfaceLane && !(way.rule & 2)) flat = min(flat, dist)
      road = road || way.k < 6
      if(way.sid===853597185&&dist<1.2)raise=max(raise,.262)
      water = false
      raise = max(
        raise,
        [0.25, 0.224, 0.201, 0.183, 0.168, 0.151, 0.139, 0.121][way.k] + (way.f & 2 ? 0.05 : 0),
      )
    }
    if (deck && !stairExit && flat > 0.78) return { y: q.y + 0.04, bridge: q.b.i, road: true, wet: false }
    if (grade && !(surfaceLane && flat + 0.002 < grade.d && flat < 0.88)) return grade
    if (x > 564 && x < 702 && z > 267 && z < 354) {
      let a = (x - 676) * cos(1.917) + (z - 324) * sin(1.917),
        b = -(x - 676) * sin(1.917) + (z - 324) * cos(1.917)
      if (abs(a) < 12 && b > 10 && b < 103.2) raise = max(raise, 0.428)
      if (abs(a) < 4.8 && b >= 14 && b < 21.6) raise = max(raise, clamp((21.6 - b) * 0.457, 0, 2.61))
      if (abs(a) < 18.5 && b > 13 && b <= 18.5) raise = max(raise, clamp((18.7 - b) * 0.69 + 0.64, 0, 2.65))
    }
    if(!water&&!road&&raise<.139&&inField(this,x,z))raise=.147
    return { y: h + raise + 0.024, bridge: -1, road, wet: water }
  }
  region(x, z) {
    // The three town names describe the traditional banks. East of the
    // Yangtze is Wuchang. The Han divides the opposite bank.
    const graph = (arr, k) => {
      if (k < arr[0]) return arr[1]
      for (let i = 2; i < arr.length; i += 2)
        if (k <= arr[i]) return mix(arr[i - 1], arr[i + 1], (k - arr[i - 2]) / (arr[i] - arr[i - 2]))
      return arr.at(-1)
    }
    let a = graph(
      [
        -16200, 12800, -14900, 10940, -13200, 8890, -12300, 8100, -11100, 6400, -9000, 4570, -6100, 2790, -4650, 1820, -3140, 838, -1720, -190, -1040, -481, 100,
        -800, 1760, -1290, 3070, -2250, 4800, -3450, 7200, -5150, 9100, -5790,
      ],
      z,
    )
    if (x > a) return '武昌'
    return z <
      graph(
        [
          -11900, -5500, -10400, -3830, -9650, -3420, -8450, -3970, -7420, -3190, -6000, -2110, -4500,
          -1975, -2700, -1630, -1600, -1580, -920, -1760, -200, -1800,
        ],
        x,
      )
      ? '汉口'
      : '汉阳'
  }
  landmarkName(x, z) {
    const b = this.nearbyBridge(x, z, 4)
    if (b) return b.b.name
    if (this.wet(x, z)) {
      const waterLabel = this.waterName(x, z)
      if (waterLabel) return waterLabel
      if (x > 5350 && z < 3860 && z > -5580) return '东湖'
      if (x > 2200 && x < 5350 && z < -720 && z > -3250) return '沙湖'
      if (x < -2680 && x > -4700 && z < -700 && z > -1800) return '月湖'
      if (x < -4450 && z > -790 && z < 1800) return '墨水湖'
      if (x > 1400 && z > 3600) return '湖泊水域'
      if (z < -1310 && x < -489 && x < -1.35 * max(0, -z - 1900)) return '汉江'
      return '长江'
    }
    return this.nearest(x, z, { named: true, radius: 72, maxKind: 7, valid: (r) => !r.tube })?.r.name || this.region(x, z) + '街区'
  }
}
