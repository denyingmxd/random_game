import {Locals}from './riders.js'
import {trackPoint} from './field.js'
import {around,meiWay}from './meiyuan.js'
import {isSchool,hostelRoad}from './college.js'
import {inSand}from './island.js'
import {lingWay} from './ling.js'
import * as T from 'three'
import { Batch } from './mesh.js'
import { LocalService } from './metro-ride.js'
import { passenger } from './metro-scene.js'
import { railPoint } from './rail.js'
import { sedan, bus, train, highSpeed, metroCar, human, cruiser, umbrella } from './vehicles.js'
import { smoothPath, river, han, lake, ferry, smoothHeading } from './journeys.js'
import {
  PI,
  TAU,
  abs,
  min,
  max,
  sin,
  cos,
  angle,
  delta,
  hypot,
  project,
  level,
  clamp,
  floor,
  noise,
  mix,
  rnd,
  distance,
} from './geo.js'
import { lane } from './pilot.js'
import { Traffic } from './traffic.js'
import { channels, Wakes } from './shipping.js'
const carcolors = [0xe7ebed, 0xb53932, 0x0d567b, 0xe0d6c0, 0x304452, 0x087f67, 0x606675, 0xfaf9f6]
const shirts = [0x7f9ebb, 0x5c3439, 0xf4dfc2, 0xbdd1af, 0xffcd52, 0x403f46, 0xbc4c34, 0x478991]
const turn = (a, b) => Math.atan2(sin(b - a), cos(b - a))
const wrap = (s, l) => ((s % l) + l) % l
const matrix = new T.Matrix4(),
  object = new T.Object3D()
const upright = (x, y, z, yaw, scale = 1, pitch = 0, bank = 0) => {
  object.position.set(x, y, z)
  object.rotation.set(pitch, -yaw, bank, 'YXZ')
  object.scale.setScalar(scale)
  object.updateMatrix()
  return object.matrix
}
class Instances {
  constructor(r, b, max, tag, pedestrian) {
    this.obj = new T.InstancedMesh(b.geo(), r.mat, max)
    this.obj.name = tag
    // The same coverage factor is sent to each part of a pedestrian,
    // so the body, limbs and umbrella disappear together near the camera.
    if (pedestrian) {
      this.obj.instanceColor = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3)
      this.obj.instanceColor.setUsage(T.DynamicDrawUsage)
    }
    this.obj.frustumCulled = false
    this.obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.obj.count = 0
    this.max = max
    r.scene.add(this.obj)
    r.noShadow.push(this.obj)
  }
  start() {
    this.obj.count = 0
  }
  put(m, coverage = 1) {
    const o = this.obj
    if (o.count >= this.max) return
    if (o.instanceColor) o.instanceColor.setXYZ(o.count, coverage, coverage, coverage)
    o.setMatrixAt(o.count++, m)
  }
  finish() {
    const o = this.obj
    o.visible = !!o.count
    if (o.visible) {
      o.instanceMatrix.clearUpdateRanges()
      o.instanceMatrix.addUpdateRange(0, 16 * o.count)
      o.instanceMatrix.needsUpdate = true
      if (o.instanceColor) o.instanceColor.needsUpdate = true
    }
  }
}
function farCar(col) {
  const b = new Batch()
  b.box(0, 0.603, 0, 1.86, 0.85, 4.44, col)
  b.box(0, 1.158, 0.167, 1.53, 0.587, 2.27, 0x1d3744, 19, 0, col)
  for (let s of [-1, 1]) {
    b.box(0.667 * s, 0.707, 2.225, 0.399, 0.169, 0.071, 0xff3332, 25)
    b.box(0.667 * s, 0.707, -2.225, 0.399, 0.179, 0.071, 0xffedbb, 25)
  }
  return b
}
function farWalker(col, hair) {
  const b = new Batch()
  b.box(0, 1.146, 0, 0.442, 0.627, 0.322, col)
  b.box(0, 0.459, 0, 0.304, 0.819, 0.266, 0x374353)
  b.box(0, 1.594, 0, 0.227, 0.284, 0.23, 0xe7b591)
  b.box(0, 1.714, 0.029, 0.253, 0.166, 0.218, hair)
  return b
}
function nearLimb(b, c, x, y, z, t, u, coverage) {
  object.position.set(x, y, z)
  object.rotation.set(t, 0, u)
  object.scale.setScalar(1)
  object.updateMatrix()
  matrix.multiplyMatrices(c, object.matrix)
  b.put(matrix, coverage)
}
const heightLift = [0.25, 0.224, 0.201, 0.183, 0.168, 0.151, 0.139, 0.121, 0.111]
const plaza = [
  [954, -4295, 32, -1.08, 7],
  [-486, -1738, 24, -1.87, 5],
  [-467, -1745, 28, 1.16, 4],
  [603, 301, 44, 0.365, 12],
  [633, 313, 42, 0.365, 11],
  [-976, -936, 29, 0.19, 7],
  [-963, -978, 39, 1.78, 9],
  [-3423, 257, 26, 0.2, 5],
  [-3027, -804, 33, 0.0, 4],
  [235, -3143, 61, 0.406, 8],
  [555, -4187, 21, 0.12, 3],
  [1041, 633, 57, 0.02, 9],
  [6646, -1422, 152, 0.09, 9],
  [6698, -1419, 85, 0.09, 10],
  [6003, 1597, 34, 0.88, 9],
  [1998, 2011, 123, 2.16, 18],
  [-3849, -7706, 139, -0.34, 12],
  [-3404, -1398, 91, 0.17, 9],
  [2632, -3894, 113, 0.49, 11],
  [12165, -6551, 185, 1.29, 21],
]
export class StreetLife {
  constructor(r, g) {
    this.g = g
    this.all = []
    this.r = r
    this.flow = new Traffic(g)
    const set = (b, max, tag, pedestrian = false) => {
      let batch = new Instances(r, b, max, tag, pedestrian)
      this.all.push(batch)
      return batch
    }
    this.cyclists=new Locals(g,set)
    this.cars = carcolors.map((c, i) => set(sedan(r.signs, c, false, i === 5), 36, '市区车辆'))
    this.distant = carcolors.map((c) => set(farCar(c), 127, '远处车流'))
    this.coaches = [0x248c69, 0x1e83ab].map((c) => set(bus(r.signs, c), 16, '公交车'))
    this.seated=Array.from({length:4},(_,i)=>{
      const b=new Batch()
      passenger(b,0,0,0,0,7+i,true)
      return set(b,15,'候车乘客')
    })
    this.services=[]
    for(const line of g.viaducts.filter(v=>[1,4,5].includes(v.n))){
      const color=parseInt(line.color.slice(1),16)
      line.cars=[false,true].map(head=>set(metroCar(head,color),32,'轨道交通 · '+line.n+'号线'))
      for(const dir of [-1,1])this.services.push(new LocalService(line,dir))
    }
    this.trams = set(train(), 13, '列车')
    this.power = set(highSpeed(true), 4, '动车组 · 头车')
    this.emus = set(highSpeed(), 12, '动车组 · 车厢')
    this.ships = [set(cruiser(r.signs, false), 20, '江上游轮'), set(cruiser(r.signs, true), 21, '货船')]
    this.parasols = [0xbb4834, 0x1e5e85, 0x2d7771, 0xe3c999, 0x3d4758].map((c) =>
      set(umbrella(c), 65, '雨伞', true),
    )
    this.people = shirts.map((c, i) => {
      const { body, arm, leg } = human(c, i % 3 ? 0x31394d : 0x866a56, i % 2, false, i)
      return {
        body: set(body, 44, '行人', true),
        arm: set(arm, 88, '衣袖', true),
        leg: set(leg, 88, '步伐', true),
        far: set(farWalker(c, 0x282526), 90, '远处行人'),
      }
    })
    this.legs = new T.Matrix4()
    this.time = 0
    this.last = null
    this.busy = []
    this.walkers = []
    this.paths = [river, han, lake, ferry].map((a) => smoothPath(a))
    this.lanes = channels(this.paths)
    this.wakes = new Wakes(r)
    const random = rnd(70542)
    this.plaza = []
    for (let [x, z, len, t, n] of plaza) {
      for (let i = 0; i < n; i++) {
        let a = t + (random() - 0.5) * 0.5,
          v = (random() - 0.5) * 12
        this.plaza.push({
          x: x - v * sin(a),
          z: z + v * cos(a),
          len,
          yaw: a + PI / 2,
          s: random() * len * 2,
          v: 1.04 + random() * 0.54,
          key: floor(random() * 29033),
        })
      }
    }
  }
  fill(x, z) {
    this.cyclists.nearby(x,z)
    const g = this.g
    const radius = this.r.quality === 0 ? 678 : 981
    let roads = new Set(),
      peds = new Set()
    this.busy.length = 0
    this.walkers.length = 0
    for (let seg of g.rg.query(x, z, radius)) {
      const r = seg.r
      if (r.k > 7 || r.f & 8 || meiWay(r.sid)) continue
      const path = r.path,
        l = path.len
      if (l < 16) continue
      const near = project(x, z, seg.x, seg.z, seg.X, seg.Z).d
      if (near < radius && r.k < 6 && !(r.rule & 1) && !roads.has(r)) {
        roads.add(r)
        const n = r.bridge ? floor(l / 58) : floor(l / [59, 68, 73, 112, 164, 360][r.k] + noise(r.idx, 0))
        const d = !!(r.f & 1) || r.w < 5.1
        if (n > 0) {
          for (let u = 0; u < (d ? 1 : 2); u++) {
            let dir = u === 1 ? -1 : 1
            const random = rnd(r.idx * 11711 + u * 221 + 809)
            let start = random()
            const speed = (r.bridge ? 17 : [18.6, 15, 12.4, 9.6, 7.9, 5.1][r.k]) * (0.83 + random() * 0.31)
            for (let j = 0; j < n; j++) {
              const s = (l * (j + start + (random() - 0.5) * 0.39)) / n,
                k = floor(random() * 8)
              const coach = r.k < 3 && l > 180 && random() < 0.083
              this.busy.push({
                id: r.idx * 10000 + u * 5000 + j,
                r,
                s,
                v: speed * dir,
                dir,
                off: lane(r, dir, random()),
                k,
                coach,
              })
            }
          }
        }
      }
      if (
        near < 215 &&
        !(r.rule & 2) &&
        (!r.profile || r.k >= 6) &&
        !peds.has(r) &&
        (r.k > 0 || r.bridge) &&
        !(r.f & 4)
      ) {
        peds.add(r)
        const fav = /江汉路|汉街|昙华林|户部巷|黎黄陂|樱花大道|粮道街|江滩|武大|中山大道/.test(r.name)
        let random = rnd(r.idx * 2219 + 427),
          n = floor(
            l /
              (r.bridge
                ? 75
                : r.k === 6
                  ? fav
                    ? 4.8
                    : 10
                  : r.k === 7
                    ? 63
                    : fav
                      ? 16
                      : r.k === 5
                        ? 110
                        : 50) +
              random(),
          )
        for (let j = 0; j < n; j++) {
          let side = random() > 0.5 ? 1 : -1
          let off = r.bridge
            ? (r.bridge.w / 2 - 1.22) * side
            : r.k < 5
              ? (r.w / 2 + 0.67 + random() * 1.14) * side
              : (random() - 0.5) * max(1, r.w - 0.6)
          this.walkers.push({
            r,
            off,
            key: floor(random() * 43389),
            v: (random() > 0.5 ? -1 : 1) * (0.94 + random() * 0.78),
            s: random() * l * 2,
          })
        }
      }
    }
    this.last = { x, z }
  }
  drawCar(c, p, dt, radius, local = false) {
    const { r, dir, v, k, coach, off } = c
    const s = local ? c.s : wrap(c.s + v * this.time, r.path.len)
    const point = r.path.at(s, off),
      x = local ? c.x : point.x,
      z = local ? c.z : point.z
    const dist2 = (x - p.x) ** 2 + (z - p.z) ** 2
    if (!local && this.flow.capture(c, s, point, dist2, p)) return
    if (dist2 > radius * radius || (dist2 > 196000 && !r.bridge && r.k >= 3)) return
    let y,
      pitch = 0
    if (r.bridge) {
      y = r.bridge.height(s) + 0.045
      const v = clamp(s, 2, r.path.len - 2)
      pitch = dir * Math.atan((r.bridge.height(v + 1.9) - r.bridge.height(v - 1.9)) / 3.8)
    } else {
      y = r.tube ? r.roadY(s,x,z)+.02 : level(x, z) + (r.profile ? r.rise(s) : 0) + heightLift[r.k] + 0.047 + (r.f & 2 ? 0.05 : 0)
      if (dist2 < 35000) {
        if ((!r.tube && !(r.f & 2) && this.g.wet(x, z)) || (!r.tube && this.g.collision(x, z, 0.71, y))) return
        pitch =
          dir * Math.atan((level(x + point.dx, z + point.dz) - level(x - point.dx, z - point.dz)) * 0.5)
      }
    }
    if (r.profile) pitch = dir * Math.atan((r.rise(s + 1.6) - r.rise(s - 1.6)) / 3.2)
    let yaw = point.yaw + (dir < 0 ? PI : 0)
    if (dist2 < 6500 && r.path.len > 12) yaw = smoothHeading(r.path, s, 4) + (dir < 0 ? PI : 0)
    if (local) yaw = c.yaw
    let dx = 0,
      dz = 0
    if (dist2 < 215 && p.mode < 2 && abs(y - p.y) < 2.3) {
      const side = (p.x - x) * cos(yaw) + (p.z - z) * sin(yaw)
      const along = (p.x - x) * sin(yaw) - (p.z - z) * cos(yaw)
      const w = (coach ? 3.07 : 2.56) - (p.mode === 0 ? 0.68 : 0)
      if (abs(side) < w) {
        let avoid =
          clamp(1 - (abs(along) - (coach ? 6.9 : 4.5) - (p.coach ? 3.62 : 0)) / 6.3, 0, 1) *
          (side > 0 ? -1 : 1) *
          (w - abs(side))
        if (abs(side) < 0.38 && off !== 0) avoid = -dir * abs(avoid)
        if (local && c.velocity < 1.6 && along > (p.coach ? 9 : 5.6)) avoid *= max(0, c.velocity / 1.6)
        dx = cos(yaw) * avoid
        dz = sin(yaw) * avoid
      }
    }
    const m = upright(x + dx, y, z + dz, yaw, 1, pitch)
    if (coach && dist2 < 193000) this.coaches[k % 2].put(m)
    else if (dist2 < (this.r.quality === 0 ? 7600 : 20600)) this.cars[k].put(m)
    else this.distant[k].put(m)
  }
  pedestrian(x, y, z, yaw, key, v, dist2, p,roof=false) {
    const style = this.people[key % 8],
      size = 0.93 + (key % 15) * 0.009
    const phase = this.time * 4.52 * abs(v) + key * 3.22,
      walk = v===0?0:0.484 * sin(phase)
    if (dist2 > 3850) {
      style.far.put(upright(x, y, z, yaw, size))
      return
    }
    const shelter = !roof && this.r.u.rain.value > 0.01 && key % 6 !== 0
    let coverage = 1
    if (p.mode < 2 && !p.lookout && dist2 < 600 && abs(p.y - y) < 4) {
      // Deviate to the side of the pedestrian's own lane before reaching
      // the traveller. Taper the detour on both approach and departure.
      const space=p.bike?.ring>0?10:p.bike?6:3.2
      if (dist2 < (space+1)**2 && abs(p.y - y) < 1.7 && p.mode === 0) {
        const side = (x - p.x) * cos(yaw) + (z - p.z) * sin(yaw)
        const forward = (x - p.x) * sin(yaw) - (z - p.z) * cos(yaw)
        const t = clamp((space - abs(forward)) / (space-.5), 0, 1)
        const d = max(0, (p.bike?.ring>0?1.86:p.bike?1.45:shelter ? 1.23 : 0.98) - abs(side)) * t * t * (3 - 2 * t)
        const offset = side < 0 ? -d : d
        const a = x + cos(yaw) * offset,
          b = z + sin(yaw) * offset
        if (d && !this.g.collision(a, b, 0.26, y) && (p.bridge >= 0 || !this.g.wet(a, b))) {
          x = a
          z = b
        }
      }
      // Only soften bystanders between the camera and its subject. Keep
      // the crowd in front of the walker and people on other levels intact.
      const eye = this.r.camera.position
      const sight = project(x, z, eye.x, eye.z, p.x, p.z)
      const height = mix(eye.y, p.y + 1.24, sight.v) - y
      const top = (shelter ? 2.48 : 1.88) * size
      const gap = hypot(sight.d, max(0, -height, height - top))
      const radius = (shelter ? 0.88 : 0.5) + 0.21 * (1 - sight.v)
      const t = clamp((gap - radius) / 0.36, 0, 1)
      coverage = t * t * (3 - 2 * t)
      if (coverage < 0.015) return
    }
    const core = this.legs.copy(upright(x, y + 0.026 * abs(sin(phase)), z, yaw, size))
    style.body.put(core, coverage)
    if (shelter) this.parasols[key % this.parasols.length].put(core, coverage)
    for (let s of [-1, 1]) {
      nearLimb(
        style.arm,
        core,
        s * 0.206,
        1.34,
        0,
        shelter && s > 0 ? 1.04 : -walk * s * 0.78,
        s * 0.068,
        coverage,
      )
      nearLimb(style.leg, core, s * 0.097, 0.862, 0, walk * s, 0, coverage)
    }
  }
  crowds(p) {
    if (p.y > 219) return
    for (let w of this.walkers) {
      let { r, off, key, v } = w,
        l = r.path.len
      let a = wrap(w.s + this.time * v, 2 * l),
        s = min(a, 2 * l - a),
        q = r.path.at(s, lingWay(r.sid)||hostelRoad(r.sid)?off*.29:off)
      const dist2 = (p.x - q.x) ** 2 + (p.z - q.z) ** 2
      if (dist2 > 22700) continue
      // Give the walker room, particularly when meeting on narrow decks.
      if(p.mode===0&&dist2<2.096){
        const f=1-Math.min(1,Math.sqrt(dist2)/1.449)
        const d=(off<0?1:-1)*f*.91
        q.x-=q.dz*d
        q.z+=q.dx*d
        if((q.x-p.x)**2+(q.z-p.z)**2<.489)continue
      }
      const y = around(q.x,q.z)||lingWay(r.sid)||isSchool(q.x,q.z)?this.g.surface(q.x,q.z).y:r.bridge
        ? r.bridge.height(s) + 0.16
        : level(q.x, q.z) + (r.profile ? r.rise(s) : 0) + (r.k < 5 ? 0.135 : heightLift[r.k] + 0.028)
      if (!r.bridge && (this.g.collision(q.x, q.z, 0.14, y) || (!(r.f & 2) && this.g.wet(q.x, q.z))))
        continue
      this.pedestrian(q.x, y, q.z, q.yaw + (a > l === v > 0 ? PI : 0), key, v, dist2, p)
    }
    if(p.y<142)for(const oval of this.g.trackById.values()){
      const R=oval.r+223
      if(abs(p.x-oval.x)>R||abs(p.z-oval.z)>R)continue
      const n=min(24,Math.ceil(oval.l*.142))
      for(let i=0;i<n;i++){
        const v=1.88+i%6*.253,place=trackPoint(oval,i*73.464+this.time*v,i%oval.lanes)
        const d2=(place.x-p.x)**2+(place.z-p.z)**2
        if(d2>32140||this.g.collision(place.x,place.z,.28,place.y))continue
        this.pedestrian(place.x,place.y,place.z,place.yaw,1752+i,v,d2,p)
      }
    }
    if(this.g.isle&&p.x>9100&&p.x<10000&&p.z<-1740&&p.z>-2600){
      for(let j=0;j<39;j++){
        const v=.78+j%5*.116,q=wrap(58*j+this.time*v,512)
        const x=9293+min(q,512-q),z=(x<9439?-2252+(x-9293)*.511:-2177+(x-9439)*.344)+sin(j*2.21)*3.1
        if(inSand(this.g,x,z))
          this.pedestrian(x,4.038,z,(q>256?-1.15:2.02),774+j,v,(x-p.x)**2+(z-p.z)**2,p)
      }
      for(let j=0;j<11;j++){
        const x=9286+sin(j*3.63)*13.81,z=-2431.3+cos(j*3.63)*13.81
        this.pedestrian(x,3.924,z,-j*3.63,731+j,0,(x-p.x)**2+(z-p.z)**2,p)
      }
    }
    if(p.x>482&&p.x<860&&p.z>-158&&p.z<252){
      // Separate terrace visitors and ground floor promenaders.
      for(let i=0;i<29;i++){
        const deck=i>=14
        const len=deck?39:51,v=(1+i%5*.106)
        const d=wrap(this.time*v+i*11.32,len*2)
        const z=(deck?38:36)+min(d,len*2-d)
        const x=668+(deck?14:8)*sin(1.44*i)
        const h=deck?10.975:3.975
        this.pedestrian(x,h,z,d<len?PI:0,935+i,v,(x-p.x)**2+(z-p.z)**2,p,!deck)
      }
      for(let i=0;i<11;i++){
        const x=650.4+i*1.731+(i>8?17.6:0)
        if(x>685.75)continue
        const z=91.21+1.721*sin(i*4.75)
        this.pedestrian(x,10.975,z,i%4===0?0:PI+.21*cos(i),3120+i,0,(x-p.x)**2+(z-p.z)**2,p)
      }
    }
    for (let o of this.plaza) {
      if (hypot(p.x - o.x, p.z - o.z) > 195) continue
      let a = wrap(o.s + this.time * o.v, 2 * o.len),
        s = min(a, 2 * o.len - a) - o.len * 0.5
      let x = o.x + s * sin(o.yaw),
        z = o.z - s * cos(o.yaw)
      let d = (p.x - x) ** 2 + (p.z - z) ** 2
      if (this.g.collision(x, z, 0.25) || this.g.wet(x, z)) continue
      let foot = this.g.surface(x, z, -1, level(x, z))
      this.pedestrian(x, foot.y, z, o.yaw + (a > o.len ? PI : 0), o.key, o.v, d, p)
    }
  }
  water(p) {
    const [east, west, passenger, mid, lake, across, back] = this.lanes
    const draw = (path, s, off, sign, freight, scale) => {
      const q = path.at(s, off)
      if ((q.x - p.x) ** 2 + (q.z - p.z) ** 2 > 16000000) return
      if (!this.g.wet(q.x, q.z)) return
      const yaw = smoothHeading(path, s, 52) + (sign < 0 ? PI : 0)
      this.wakes.add(q.x, q.z, yaw, scale, freight)
      this.ships[freight ? 1 : 0].put(
        upright(
          q.x,
          0.083 * sin(this.time * 0.97 + off),
          q.z,
          yaw,
          scale,
          0,
          0.011 * sin(this.time * 0.95 + sign),
        ),
      )
    }
    for (let i = 0; i < 24; i++) {
      const j = i % 3,
        d = j === 1 ? -1 : 1,
        route = j === 0 ? east : j === 1 ? west : passenger
      const s = wrap(route.len * (i * 0.0416667 + 0.024) + this.time * d * (j < 2 ? 6.7 : 8.7), route.len)
      draw(route, s, 0, d, j !== 2, 1)
    }
    for (let i = 0; i < 8; i++)
      draw(mid, wrap((mid.len * (i + 0.37)) / 8 + 5.54 * this.time, mid.len), 0, 1, i % 3 === 0, 0.72)
    for (let i = 0; i < 4; i++)
      draw(lake, wrap(lake.len * (i + 0.17) * 0.25 + 5.43 * this.time, lake.len), 0, 1, false, 0.53)
    for (let i = 0; i < 3; i++) {
      const f = wrap(11 * this.time + across.len * (i * 0.672 + 0.04), across.len + back.len)
      if (f < across.len) draw(across, f, 0, 1, false, 0.84)
      else draw(back, across.len + back.len - f, 0, -1, false, 0.84)
    }
    if (p.liner && p.speed > 1) this.wakes.add(p.x, p.z, p.yaw, 0.874, false)
    const tx = this.g.bridges.find(v => v.type === 'tianxing')
    if (tx?.rail && distance(tx.at(tx.focus),p) < 2310) {
      const {a, b:end, y} = tx.rail, span=end-a
      for (let dir of [-1,1]) {
        const lead = wrap(this.time*(dir>0 ? 37.8 : 41.1) + span*(dir>0?.62:.38), span+658)
        for (let j=0; j<8; j++) {
          const t = lead-j*25
          if(t<0 || t>span) continue
          const v=tx.at(dir>0?a+t:end-t,dir*10.4)
          const model = j===0||j===7?this.power:this.emus
          model.put(upright(v.x,y,v.z,v.yaw+((j===7)===(dir>0)?Math.PI:0)))
        }
      }
    }
    const b = this.g.bridges[0]
    if (b.rail && distance(b.at(b.focus), p) < 2550) {
      const { a, b: c, y } = b.rail
      for (let j = 0; j < 10; j++) {
        const s = a - 41 + wrap(this.time * 25 + (c - a) * 0.611, c - a + 426) - j * 22.42
        if (s < a - 16 || s > c + 16) continue
        let q = b.at(s, 3)
        this.trams.put(upright(q.x, y, q.z, q.yaw))
      }
    }
  }
  platformCrowds(p){
    for(const line of this.g.viaducts){
      for(const station of line.stations){
        if(distance(p,station)>242)continue
        const k=line.n===1?52:74
        for(let i=0;i<8;i++)for(const j of [-1,1]){
          const seed=(Math.trunc(station.s)+i*37+j*51)
          let s=station.s-k+k*(i+.5)*.25
          if(seed%2===0 || i===3){
            const c=railPoint(line,s,1,j*8.42)
            this.seated[(i+(j===1?1:0))%4].put(upright(c.x,c.y+1.542,c.z,c.yaw-j*PI/2))
          }
          if(seed%5===0)continue
          for(let m=0;m<(seed%3===0?3:2);m++){
            const v=railPoint(line,s+(m-.4)*1.116+(seed%5)*.12,1,j*(4.79+.31*((seed*7+m*3)%4)))
            const d=distance(v,p)
            this.pedestrian(v.x,v.y+1.24,v.z,v.yaw-j*PI/2+(seed%7-3)*.113,seed+m,0,d*d,p,true)
          }
          const along=wrap(this.time*1.16+i*31.164+seed,k*3.2)
          if(i%2!==0)continue
          const vs=railPoint(line,station.s+min(along,k*3.2-along)-.8*k,1,j*7.125)
          this.pedestrian(vs.x,vs.y+1.224,vs.z,vs.yaw+(along>k*1.6?PI:0),seed+25,1.16,distance(vs,p)**2,p,true)
        }
      }
    }
  }
  trains(p){
    this.platformCrowds(p)
    for (const run of this.services){
      const {line,dir,lo,hi}=run
      if(p.ride&&line.n===p.ride.line.n&&dir===p.ride.dir)continue
      const count=line.n===1?4:6
      const scale=line.n===5?1.151:1
      for(let i=0;i<run.count;i++){
        const s=run.at(this.time,i)
        if(distance(p,line.path.at(clamp(s,lo,hi)))>1620)continue
        for(let j=0;j<count;j++){
          const d=s+((count-1)*.5-j)*dir*18.84*scale
          if(d<lo+9.4||d>hi-9.4)continue
          const q=railPoint(line,d,dir,2.05)
          if(q.y<6)continue
          const dy=railPoint(line,d+8*dir,dir).y-railPoint(line,d-8*dir,dir).y
          const tail=j===count-1
          const pose=upright(q.x,q.y+.08,q.z,q.yaw+(tail?Math.PI:0),1,(tail?-1:1)*Math.atan(dy/16))
          if(scale>1)pose.scale(this.stretch??=new T.Vector3(1,1,scale))
          line.cars[Number(j===0||tail)].put(pose)
        }
      }
    }
  }
  update(dt, p, active = true) {
    this.r.u.lightTime.value=p.lightTime??this.r.u.clock.value
    this.wakes.start()
    for (let set of this.all) set.start()
    if (active) {
      this.time += dt
      if (!this.last || distance(p, this.last) > 93) this.fill(p.x, p.z)
      const radius = this.r.quality === 0 ? 518 : 811
      this.flow.start(dt, p, p.lightTime??this.r.u.clock.value)
      if (p.y < 1020) for (let c of this.busy) this.drawCar(c, p, dt, radius)
      this.flow.update(p, dt, (c) => this.drawCar(c, p, dt, radius, true))
      this.crowds(p)
      this.cyclists.update(this.time,p)
      this.water(p)
      this.trains(p)
    }
    this.wakes.finish()
    for (let set of this.all) set.finish()
  }
}
