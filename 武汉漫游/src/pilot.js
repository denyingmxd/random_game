import {cinema,inAudience} from './meiyuan.js'
import {bicycle,pedal,newBike,spin}from './cycling.js'
import { stopDistance } from './junctions.js'
import { courtyard, inPlaza, spiral, redView, top as redLevel } from './redwall.js'
import { steer } from './steering.js'
import { onPier, nearPort } from './ports.js'
import {
  PI,
  TAU,
  abs,
  min,
  max,
  mix,
  clamp,
  sin,
  cos,
  hypot,
  level,
  angle,
  delta,
  distance,
  BASE,
  laneCount,
} from './geo.js'
export const modes = [
  {
    name: '步行',
    icon: 'walk',
    cruise: 3.4,
    fast: 8.4,
    back: 3.2,
    cam: [4.3, 1.32, 0.155, 1.63, 63],
    hint: 'WASD 行走 · Shift 奔跑 · 空格 跳跃',
  },
  {
    name: '驾车',
    icon: 'car',
    cruise: 25,
    fast: 46,
    back: 8,
    cam: [8.2, 1.27, 0.235, 1.27, 66],
    hint: 'W / S 油门和倒车 · A / D 转向 · 空格 刹车',
  },
  {
    name: '游船',
    icon: 'ship',
    cruise: 17,
    fast: 34,
    back: 7,
    cam: [16.5, 1.75, 0.196, 2.42, 62],
    hint: 'W / S 前进和倒船 · A / D 转舵 · 空格 停船',
  },
  {
    name: '直升机',
    icon: 'heli',
    cruise: 51,
    fast: 105,
    back: 22,
    cam: [23, 1.4, 0.37, 1.98, 66],
    hint: 'W / S 前后 · A / D 转向 · E 升 Q 降 · 空格 悬停',
  },
  {
    name: '飞机',
    icon: 'plane',
    cruise: 80,
    fast: 146,
    back: 42,
    cam: [32, 1.2, 0.34, 1.85, 67],
    hint: 'W / S 调速 · A / D 转向 · E 升 Q 降 · 空格 定点观景',
  },
]
const ease = (dt, rate) => 1 - Math.exp(-rate * dt)
const approach = (a, b, v) => a + clamp(b - a, -v, v)
export function lane(r, dir = 1, choice = null) {
  const n = laneCount(r),
    w = (r.bridge ? r.bridge.w - 5.3 : r.w) / n
  if (n === 1) return 0
  if (r.f & 1) return ((choice == null ? Math.floor(n / 2) : Math.floor(choice * n)) + 0.5 - n * 0.5) * w
  const l = choice == null ? Math.floor((n - 1) * 0.25) : Math.floor(choice * n * 0.5)
  return dir * (l + 0.5) * w
}
export function safeWater(g, x, z, r = 2.4) {
  return (
    g.inside(x, z, 18) &&
    g.wet(x, z) &&
    !onPier(g, x, z, r) &&
    g.shore(x, z, r) >= r &&
    !(g.piers || []).some((p) => abs(p.x - x) < r + p.r + 5 && hypot(p.x - x, p.z - z) < p.r + r + 3.1)
  )
}
// Resolve a drop on a rooftop, hill or river into a usable point on the same bank.
export function landing(g, x, z, yaw = 0) {
  const open = (a, b) => {
    if (!g.inside(a, b, 18)) return
    const f = g.surface(a, b)
    if (!f.wet && (!g.collision(a, b, 0.42, f.y) || f.bridge >= 0))
      return { x: a, z: b, y: f.y, bridge: f.bridge, yaw }
  }
  let q = open(x, z)
  if (q) return q
  if (g.wet(x, z)) {
    const a = g.dock(x, z, false, 5, true)
    return open(a.x, a.z) || { ...a, y: level(a.x, a.z) + 0.15, bridge: -1 }
  }
  for (let d = 2; d < 170; d += d > 26 ? 7 : 2)
    for (let a = 0; a < TAU; a += 0.26) {
      q = open(x - sin(a + yaw) * d, z + cos(a + yaw) * d)
      if (q) return q
    }
  const n = g.nearest(x, z, { radius: 4000, maxKind: 7 })
  return n ? open(n.x, n.z) || landing(g, 610, 300, 1.85) : landing(g, 610, 300, 1.85)
}
export function onRoad(g, x, z, yaw = null) {
  let rejected = new Set()
  for (let times = 0; times < 8; times++) {
    let n = g.nearest(x, z, {
      radius: 17500,
      major: times > 2,
      valid: (r) => !(r.rule & 1) && !r.tube && !rejected.has(r) && r.path.len > 8,
    })
    if (!n) break
    let r = n.r,
      way = r.path,
      dir = !(r.f & 1) && yaw != null && abs(delta(n.yaw, yaw)) > 1.57 ? -1 : 1
    for (let a of [0, 10, -10, 32, -32]) {
      let s = clamp(n.s + a, 1, way.len - 1)
      for (let off of [lane(r, dir), 0]) {
        const p = way.at(s, off),
          f = r.profile
            ? { y: r.roadY(s, p.x, p.z), bridge: -1, wet: false }
            : g.surface(p.x, p.z, r.bridge?.i ?? -1, r.bridge ? null : level(p.x, p.z) + 0.2, 1)
        if (f.wet || (f.bridge < 0 && g.collision(p.x, p.z, 1.24, f.y))) continue
        return { x: p.x, z: p.z, y: f.y, yaw: p.yaw + (dir < 0 ? PI : 0), bridge: f.bridge }
      }
    }
    rejected.add(n.r)
  }
  return landing(g, x, z, yaw ?? 0)
}
function boatStart(g, x, z, yaw) {
  const near = nearPort(g, x, z, 40)
  if (near && safeWater(g, near.port.boat.x, near.port.boat.z, 5))
    return { ...near.port.boat, y: 0.04, bridge: -1 }
  let q = safeWater(g, x, z, 4) ? { x, z, yaw: yaw ?? 0.52 } : g.dock(x, z, true, 21)
  if (!safeWater(g, q.x, q.z, 3)) {
    for (let d = 7; d < 85; d += 7)
      for (let a = 0; a < TAU; a += 0.45) {
        let u = q.x + d * sin(a),
          v = q.z - d * cos(a)
        if (safeWater(g, u, v, 6)) return { x: u, z: v, yaw: a, y: 0.03, bridge: -1 }
      }
    q = { x: -401, z: -813, yaw: 0.55 }
  }
  return { ...q, y: 0.03, bridge: -1 }
}
export class Pilot {
  constructor(g, toast = () => {}) {
    this.g = g
    this.lightTime=0
    this.say = toast
    this.view = 0
    this.zoom = 1
    this.lookout = null
    this.tour = null
    this.idle = 0
    this.reset(3, { x: -1238, z: 525, y: 193, yaw: 0.54 })
  }
  reset(mode, q) {
    if(this.lens)this.view=this.lens.view
    this.lens=this.arrival=null
    this.mode = mode
    this.config = modes[mode]
    this.bike=null
    this.sailPass=null
    this.ride = this.bus = this.connect = this.late = this.braking = null
    this.laneRef = null
    this.sampleDelay = this.manualDelay = 0
    this.x = q.x
    this.z = q.z
    this.y = q.y
    this.yaw = q.yaw ?? 0
    this.face = this.yaw
    this.bridge = q.bridge ?? -1
    this.speed = this.vy = this.tilt = this.turn = this.bank = this.pitch = this.steps = this.jump = 0
    this.cruise = 0
    this.liner = null
    this.coach = false
    this.rate = 1
    this.parked = false
    this.scrubbing = false
    this.autobrake = false
    this.lookout = null
    this.tour = null
    this.stopAt = null
    this.stopLeg = null
    this.camY = this.y
    this.focus = this.yaw
    this.aim = this.config.cam[2]
    this.zoom = 1
    this.idle = 0
    this.grace = 0
    this.road = false
    this.block = 0
    this.under = 0
  }
  moveTo(mode, x = this.x, z = this.z, yaw = null, y = null) {
    let g = this.g,
      q
    let [a, b, c, d] = g.bounds
    x = clamp(x, a + 25, c - 25)
    z = clamp(z, b + 25, d - 25)
    if (mode === 0) q = landing(g, x, z, yaw ?? this.focus)
    if (mode === 1) q = onRoad(g, x, z, yaw)
    if (mode === 2) q = boatStart(g, x, z, yaw)
    if (mode > 2) {
      let h = y ?? (this.mode >= 3 ? this.y : mode === 3 ? 87 : 278)
      q = {
        x,
        z,
        yaw: yaw ?? this.focus,
        y: clamp(max(h, mode === 4 ? 133 : 17, this.floorAt(x, z) + 11), 15, 1280),
      }
    }
    this.reset(mode, q)
  }
  mount(on=!this.bike,quiet=false){
    if(this.lookout||this.mode!==0)this.change(0)
    else if(!quiet)this.reset(0,{x:this.x,y:this.y,z:this.z,yaw:this.focus,bridge:this.bridge})
    this.connect=null
    this.bike=on?newBike(this):null
    this.config=on?bicycle:modes[0]
    this.aim=this.config.cam[2]
    if(!quiet)this.say(this.config.name+' · '+this.config.hint)
  }
  change(n) {
    if(n===0&&this.bike)return this.mount(false)
    const prev = this.mode
    if (n === prev && !this.tour && !this.lookout) return
    const before = { x: this.x, z: this.z }
    let q = this.lookout?.return || this
    const port = prev === 2 && n === 0 && nearPort(this.g, q.x, q.z, 67)?.port
    if (port) {
      this.reset(0, { ...port.point(0, port.L), y: port.height(port.L) + 0.05, yaw: port.yaw + PI })
    } else if (n === 0 && prev === 1) {
      // Try to step out beside the car without jumping to an overpass overhead.
      const z = q.z - sin(q.yaw) * 1.68,
        x = q.x - cos(q.yaw) * 1.68
      const a = landing(this.g, x, z, q.yaw)
      if (abs(a.y - q.y) < 1.8 && distance(a, q) < 5) this.reset(0, a)
      else this.moveTo(n, q.x, q.z, q.yaw)
    } else this.moveTo(n, q.x, q.z, this.focus, prev >= 3 ? this.y : null)
    const far = distance(before, this) > 52
    this.say(
      far && n < 3
        ? ['已在岸边落脚', '已驶入附近道路', '已在附近水域登船'][n]
        : this.config.name + ' · ' + this.config.hint,
    )
  }
  lift() {
    if (this.mode !== 0 || this.lookout) return null
    for (const a of this.g.bridges[0].lifts || []) {
      const top = this.bridge === 0
      const v = top ? a.top : a.bottom
      if (abs(v.y - this.y) < 2.4 && distance(v, this) < (top ? 8.55 : 11.55)) return { a, top }
    }
  }
  transfer() {
    const target = this.lift()
    if (!target) return false
    const { a, top } = target
    const q = top ? { ...a.bottom, yaw: a.outward } : a.top
    this.reset(0, q)
    this.aim = 0.085
    this.say(top ? '已下桥 · ' + a.town + '岸' : '已上桥 · 沿人行道欣赏两岸风景')
    return true
  }
  viewpoint() {
    if(this.mode===0&&inAudience(this.x,this.z))return cinema
    if(this.mode===0&&distance(this,redView)<redView.r&&abs(this.y-redLevel)<.8)return redView
    return this.mode === 0 && (this.g.lookouts || []).find((v) => distance(v, this) < v.r)
  }
  observe(v = this.viewpoint()) {
    if (this.lookout) {
      const q = this.lookout.return
      this.reset(0, q)
      this.view=q.view??this.view
      this.aim=q.aim??this.aim
      this.say(q.cinema?'离开座位 · 回到梅操':q.photo?'已退出花窗取景':'已回到地面')
      return true
    }
    if (!v) return false
    const q = { x: this.x, z: this.z, y: this.y, bridge: this.bridge, yaw: this.focus }
    if(v.photo||v.balloon||v.cinema)Object.assign(q,{cinema:!!v.cinema,photo:!!v.photo,view:this.view,aim:this.aim})
    this.reset(0, { x: v.x, z: v.z, y: v.y, yaw: v.yaw })
    this.lookout = { ...v, return: q }
    if(v.cinema){
      this.lookout.seconds=0
      this.aim=v.aim
      this.zoom=v.zoom
      this.say('梅操 · 江城留影　J 暂停　Y 下一张　E 离座')
      return true
    }
    if(v.balloon){
      this.lookout.seconds=0
      this.y=this.camY=4.45
      this.aim=.265
      this.say('已登上观光氦气球 · 旋转视角看东湖 · E 返回')
      return true
    }
    if(v.photo){
      this.aim=v.aim;this.zoom=v.zoom
      this.say('花窗映鹤楼 · K 拍照 · E 返回')
      return true
    }
    this.aim = 0.21
    this.say(v.name + ' · 拖动环看，按 E 返回地面')
    return true
  }
  floorAt(x, z) {
    let q = level(x, z),
      b = this.g.nearbyBridge(x, z, 13)
    if (b) q = max(q, b.y + 10.1, b.b.clearance?.(b.s) ?? 0)
    for (const a of this.g.railGrid.point(x,z)) if(hypot(x-a.x,z-a.z)<a.w)q=max(q,a.y)
    // Use the highest surface in the rotor footprint, including overlapping
    // courtyards, podiums, antennae and the tops of bridge towers.
    for (let v of this.g.bg.point(x, z)) {
      let h = v.top + (v.h > 62 ? 10.5 : 2)
      if (h <= q || x < v.x - 9 || x > v.X + 9 || z < v.z - 9 || z > v.Z + 9) continue
      q = h
    }
    return q
  }
  route(trip, s = 0) {
    let v = trip.at(s)
    this.reset(trip.mode, v)
    if(trip.bike)this.mount(true,true)
    this.tour = trip
    this.progress = s
    this.liner = trip.liner || null
    this.coach = !!trip.coach
    this.camY = v.y
    this.aim = trip.aim ?? this.aim
    this.say(
      this.coach
        ? trip.name + ' · 按 V 切换上层前排视角'
        : this.liner
          ? (trip.liner.lake?'游船':'轮渡')+'出发 · 开往' + trip.end + ' · 按 V 切换甲板视角'
          : (trip.taxi ? '开往' : '') + trip.name + ' · 拖动环看，按 WASD 接管',
    )
  }
  seek(amount) {
    if (!this.tour) return
    const t = this.tour
    this.late=this.braking=null
    this.progress = clamp(amount, 0, 1) * t.len
    const q = t.at(this.progress),
      relative = this.grace > 0 ? delta(this.yaw, this.focus) : 0
    this.x = q.x
    this.y = this.camY = q.y
    this.z = q.z
    this.bridge = q.bridge ?? -1
    this.yaw = this.face = q.yaw
    this.focus = q.yaw + relative
    this.bank = this.turn = 0
    if(this.bike){this.bike.push=q.push;this.pitch=q.slope||0}
    this.speed = this.parked ? 0 : t.speedAt ? t.speedAt(this.progress) : t.speed
  }
  cancel(quiet = false) {
    if (!this.tour) return false
    if(this.mode===2)this.sailPass=null
    this.tour = null
    this.coach = false
    this.liner = null
    this.grace = 0.45
    this.cruise = 0
    if (!quiet) this.say('已切换为自由操控')
    return true
  }
  // A vehicle-free first-person camera for photography. Keep the original
  // zoom and view so leaving the camera restores the framing immediately.
  toggleLens(){
    if(this.lens){
      const prior=this.lens
      this.lens=null
      this.view=prior.view
      this.zoom=prior.zoom
      this.aim=prior.aim
    }else{
      this.lens={view:this.view,zoom:this.zoom,aim:this.aim}
      this.view=1
      this.zoom=1
      this.grace=60
    }
  }
  frameArrival(t){
    const place=t.destination
    if(!t.guided||this.mode!==0||!place?.dest||!Number.isFinite(place.aim)||this.grace>0)return
    if(distance(this,place.dest)>35)return
    // A path may approach the tower from behind. Turn in place toward
    // the landmark, without moving the player or overriding manual aim.
    const front=distance(place,place.dest)>13?angle(place.x-this.x,place.z-this.z):place.dest.yaw
    if(!Number.isFinite(front))return
    const span=delta(this.focus,front)
    this.arrival={yaw:this.focus,span,aim:this.aim,pitch:place.aim,elapsed:0,duration:.46+.218*abs(span)}
    this.grace=1.5
  }
  reorient() {
    this.arrival=null
    this.focus = this.yaw
    this.aim = this.lookout?.aim??(this.lookout ? 0.21 : this.config.cam[2])
    this.zoom = this.lookout?.zoom||1
    this.grace = 0
  }
  rotate(dx, dy) {
    this.arrival=null
    this.focus += dx
    this.aim = clamp(this.aim + dy, -1.18, this.lens?1.816:1.43)
    this.grace = this.tour ? 60 : 2.8
  }
  wheel(k) {
    this.zoom = clamp(
      this.zoom * Math.exp(k * 0.0014),
      (this.lens||this.lookout?.photo||this.lookout?.cinema) ? .22 : this.view === 1 ? 0.29 : 0.42,
      this.view === 1 ? 1.48 : 3.8,
    )
  }
  update(dt, input) {
    // Keep the same braking distance and steering when the frame rate
    // drops or the rider advances the clock at several times normal speed.
    if(this.tour && !this.parked && !this.scrubbing && dt*this.rate>.04){
      const steps=Math.ceil(dt*this.rate/.036)
      for(let i=0;i<steps;i++)this.update(dt/steps,input)
      return
    }
    this.lightTime+=dt*(this.tour&&!this.parked?this.rate:1)
    if(this.ride)return this.ride.tick(dt,this,input)
    if(this.bus)return this.bus.tick(dt,this,input)
    this.block -= dt
    if(this.bike)this.bike.ring=max(0,this.bike.ring-dt)
    this.grace -= dt
    const { forward: f, side: a, rise, shift, brake, lx, ly } = input
    this.idle += abs(f) + abs(a) + abs(rise) > 0 || brake ? -this.idle : dt
    if(this.arrival){
      const q=this.arrival
      if(f||a||brake||lx||ly)this.arrival=null
      else{
        const s=clamp((q.elapsed+=dt)/q.duration,0,1),k=s*s*(3-2*s)
        this.focus=q.yaw+q.span*k
        if(!this.bike)this.face=this.yaw=this.focus
        this.aim=mix(q.aim,q.pitch,k)
        if(s>=1)this.arrival=null
      }
    }
    if (lx || ly) this.rotate(lx * dt * 1.74, ly * dt * 1.39)
    if (this.lookout) {
      if(this.lookout.cinema&&!this.lookout.paused)this.lookout.seconds+=dt
      if(this.lookout.balloon){
        const q=this.lookout
        q.seconds+=dt
        const s=clamp(q.seconds/14,0,1)
        this.camY=this.y=4.45+150*s*s*(3-2*s)
      }
      if (f || a) this.rotate(a * dt * 1.28, -f * dt * 0.84)
      return
    }
    if (this.stopAt && (a || f)) {
      this.stopAt = null
      this.stopLeg = null
      this.coach = false
    }
    if (this.liner && !this.tour && (a || f || brake)) this.liner = this.sailPass = null
    if (this.tour && (a || f || brake || (rise && this.mode > 2))) this.cancel()
    if (this.tour) {
      if (this.parked || this.scrubbing) {
        this.speed = 0
        return
      }
      dt *= this.rate
      let t = this.tour
      const pace = t.speedAt ? t.speedAt(this.progress) : t.speed
      const halt=stopDistance(this,t)
      this.speed = approach(
        this.speed,
        min(pace * (shift ? 1.7 : 1), Math.sqrt(halt * 10.6)),
        dt * (t.taxi ? (shift ? 19 : 8) : max(12, t.speed * 0.91)),
      )
      this.progress = min(t.len, this.progress + min(halt,this.speed * dt))
      if(halt<=.01)this.speed=0
      let q = t.at(this.progress)
      const turn = delta(this.yaw, q.yaw)
      if (this.mode === 1 && this.speed > 0.5) {
        const slope = Math.atan((q.y - this.y) / (this.speed * dt))
        this.pitch = mix(this.pitch, clamp(slope, -0.23, 0.23), ease(dt, 4.8))
      }
      this.x = q.x
      this.y = q.y
      this.z = q.z
      this.bridge = q.bridge ?? -1
      const change = turn * ease(dt, this.coach ? 13 : 8)
      this.yaw += change
      this.face = this.yaw
      if (this.grace > 0 && (this.mode > 0||this.bike)) this.focus += change
      const bank = this.mode === 1 ? 0.042 : 0.38
      this.bank = mix(this.bank, clamp(-turn * 0.44, -bank, bank), ease(dt, 3))
      if (this.mode >= 3)
        this.aim = mix(this.aim, this.grace > 0 ? this.aim : (t.aim ?? 0.32), ease(dt, 0.9))
      if (this.mode === 0) {
        if(this.bike){
          this.bike.push=q.push
          this.pitch=this.bike.slope=q.slope||0
          this.bank=mix(this.bank,clamp(turn*.48,-.24,.24),ease(dt,10))
          this.turn=clamp(turn*3,-1,1)
          spin(this,dt)
        }else this.steps += this.speed * dt * 1.93
        if (this.grace <= 0&&!this.bike) this.focus += delta(this.focus, this.yaw) * ease(dt, 5.4)
      }
      if (this.progress >= t.len - 0.01) {
        this.speed = 0
        this.tour = null
        this.stopAt = this.mode===0?null:t.destination || null
        this.stopLeg = t.guided ? t.walkLeg : null
        this.frameArrival(t)
        this.say(
          '已抵达 · ' +
            (t.end || t.name) +
            (this.stopLeg
              ? ' · 按 E 下车步行'
              : this.stopAt
                ? ' · 按 E 下车游览'
                : this.liner
                  ? ' · 按 E 下船'
                  : ''),
        )
      }
    } else if(this.bike)pedal(this,dt,input)
    else if (this.mode === 0) this.walk(dt, input)
    else this.drive(dt, input)
    if ((this.mode !== 0||this.bike) && this.grace <= 0 && (abs(this.speed) > 0.05||this.bike&&!this.tour)) {
      let k = this.view === 1 ? 45 : this.mode === 1 ? 6.8 : 4.7
      this.focus += delta(this.focus, this.yaw) * ease(dt, k)
      this.aim = mix(this.aim, this.tour?.aim ?? this.config.cam[2], ease(dt, 1.16))
    }
    if (this.mode === 0 && !this.tour && !this.bike) this.yaw = this.focus
    this.camY = mix(this.camY, this.y, ease(dt, this.mode === 0 ? 22 : 14))
  }
  walk(dt, { forward: f, side: a, shift, brake }) {
    // Assist only a forward walk that is already aligned to a bridge path.
    // Looking around, sidestepping or reversing gives full control back.
    if (f > 0 && !a && this.bridge >= 0 && this.grace <= 0) {
      const b = this.g.bridges[this.bridge],
        near = b.nearest(this.x, this.z)
      const d = cos(this.focus - near.yaw) > 0 ? 1 : -1
      let heading = near.yaw + (d < 0 ? PI : 0)
      if (near.d > b.w * 0.5 - 2.89 && abs(delta(this.focus, heading)) < 0.24) {
        const goal = b.at(near.s + d * 5.66, Math.sign(near.off) * (b.w * 0.5 - 1.38))
        if (distance(goal, this) > 2.7) heading = angle(goal.x - this.x, goal.z - this.z)
        this.focus += delta(this.focus, heading) * ease(dt, 8.6)
      }
    }
    const path=inPlaza(this.x,this.z)?courtyard(this.x,this.z,this.y,0):null
    if(path?.belt&&this.speed<2.9&&!a&&!f)this.slide(0,dt*path.belt)
    if(path?.bend && f>0 && !a && this.grace<=0){
      const {a:arc,d}=path.bend
      let h=arc+(cos(this.focus-arc)<0?PI:0)
      if(abs(delta(this.focus,h))<.74){
        const sign=cos(this.focus-arc)<0?-1:1
        const next=arc+sign*.21
        const x=spiral.x-sin(PI*.5-next)*spiral.r,z=spiral.z-sin(next)*spiral.r
        h=angle(x-this.x,z-this.z)
        this.focus+=delta(this.focus,h)*ease(dt,17)
      }
    }
    const dir = this.focus
    this.speed = approach(this.speed, (shift ? 8.4 : 3.6) * min(1, hypot(f, a)), dt * 29)
    if (brake && this.jump <= 0 && this.vy === 0) {
      this.vy = 5.5
      this.jump = 0.01
    }
    this.vy -= 13 * dt
    this.jump += this.vy * dt
    if (this.jump <= 0) this.jump = this.vy = 0
    if (f || a) {
      const heading = dir + Math.atan2(a, f)
      this.face += delta(this.face, heading) * ease(dt, 13)
      let dx = sin(heading) * this.speed * dt,
        dz = -cos(heading) * this.speed * dt
      if (this.slide(dx, dz)) this.steps += dt * this.speed * 1.93
      else this.speed *= 0.53
    }
  }
  alert(s) {
    if (this.block > 0) return
    this.block = 4
    this.say(s)
  }
  slide(dx, dz) {
    const g = this.g,
      m = this.mode,
      r = m ? 1.05 : this.bike?.428:0.32
    const probe = (x, z) => {
      if (!g.inside(x, z, 18)) {
        this.alert('已到漫游边缘，请转向市区')
        return false
      }
      const f = g.surface(x, z, this.bridge, this.y, m)
      if (f.way && abs(f.rise) > 0.8 && f.d > f.way.w / 2 - (m ? 0.83 : 0.22)) return
      if (f.college && m === 1){
        this.alert('樱园步行区 · 按 1 下车')
        return false
      }
      if (f.port && m === 1) {
        this.alert(f.ling?'亲水区 · 按 1 步行进入':'前方是码头 · 按 3 登船')
        return false
      }
      if (f.wet) {
        this.alert('前方是水面 · 按 3 登船')
        return false
      }
      if (abs(this.y - f.y) > 1.6) return false
      if (f.bridge >= 0) {
        const b = g.bridges[f.bridge],
          q = b.nearest(x, z)
        const onSpan = q.s > 1.2 && q.s < b.len - 1.2
        if (onSpan && q.d > b.w / 2 - (m ? 3.63 : 0.51)) return false
        if (!m && q.d > b.w / 2 - 2.65) f.y += 0.13
      } else if (!f.way?.tube && g.collision(x, z, r, f.y)) return false
      this.x = x
      this.z = z
      this.y = f.y
      this.bridge = f.bridge
      this.road = f.road
      return true
    }
    if (probe(this.x + dx, this.z + dz)) return true
    if (this.bridge >= 0) {
      let b = g.bridges[this.bridge],
        q = b.nearest(this.x, this.z)
      if (q.s > 0 && q.s < b.len) {
        let v = q.dx * dx + q.dz * dz
        if (abs(v) > 0.0001 && probe(this.x + v * q.dx, this.z + v * q.dz)) {
          if (m) this.yaw += delta(this.yaw, q.yaw + (cos(q.yaw - this.yaw) < 0 ? PI : 0)) * 0.28
          return true
        }
      }
    }
    if (!m) {
      if (abs(dx) > 0.00001 && probe(this.x + dx, this.z)) return true
      if (abs(dz) > 0.00001 && probe(this.x, this.z + dz)) return true
    }
    return false
  }
  drive(dt, { forward: f, side: a, shift, brake, rise }) {
    const m = this.mode,
      o = this.config
    const air = m > 2,
      boat = m === 2,
      car = m === 1,
      top = shift ? o.fast : o.cruise
    let want = f >= 0 ? top * f : o.back * f,
      acc = air ? 32 : boat ? 8.5 : 10.6
    if (m === 4) {
      if (f || brake) this.cruise = brake ? 0 : f > 0 ? o.cruise : o.back
      want = brake ? 0 : shift ? top : this.cruise
    }
    if (brake) want = 0
    const slow = brake
      ? 6
      : want * this.speed < 0
        ? 2.35
        : !want
          ? m === 3
            ? 1.65
            : boat
              ? 0.68
              : 0.48
          : 1
    this.speed = approach(this.speed, want, dt * acc * slow)
    this.turn = mix(this.turn, a, ease(dt, air ? 3.2 : car ? 9 : 4.2))
    const rate = car
      ? clamp(abs(this.speed) / 3, 0.23, 1) * clamp(2.42 - abs(this.speed) * 0.05, 0.7, 2.25)
      : boat
        ? 1.01
        : m === 3
          ? 1.31
          : 0.68
    this.yaw += rate * this.turn * dt * (this.speed < -0.15 && !air ? -1 : 1)
    if (car) steer(this, dt, { side: a, brake })
    if (car && this.bridge >= 0 && !a && abs(this.turn) < 0.14 && abs(this.speed) > 4) {
      const b = this.g.bridges[this.bridge],
        q = b.nearest(this.x, this.z)
      const dir = cos(this.yaw - q.yaw) < 0 ? -1 : 1,
        sg = this.speed > 0 ? 1 : -1
      const offset = clamp(q.off, 3.9 - b.w / 2, b.w / 2 - 3.9)
      const v = b.at(q.s + dir * sg * clamp(abs(this.speed) * 0.46, 6, 24), offset)
      const ideal =
        distance(v, q) > 3 && distance(v, this) > 3
          ? angle((v.x - this.x) * sg, (v.z - this.z) * sg)
          : q.yaw + (dir < 0 ? PI : 0)
      const d = delta(this.yaw, ideal)
      if (abs(d) < 0.84) this.yaw += d * ease(dt, 8)
    }
    if (!a && abs(this.turn) < 0.015) this.turn = 0
    this.face = this.yaw
    this.bank = mix(
      this.bank,
      -this.turn * (air ? (m === 4 ? 0.64 : 0.29) : boat ? 0.14 : 0.068) * clamp(abs(this.speed) / 9, 0, 1),
      ease(dt, 4),
    )
    const step = this.speed * dt,
      dx = sin(this.yaw) * step,
      dz = -cos(this.yaw) * step
    let x = this.x + dx,
      z = this.z + dz,
      g = this.g
    if (air) {
      this.vy = approach(this.vy, rise * (shift ? 73 : 32), dt * 75)
      this.pitch = mix(
        this.pitch,
        clamp(this.vy * 0.0056 - (m === 3 ? 0.0019 : 0) * this.speed, -0.25, 0.26),
        ease(dt, 3.9),
      )
      const minAlt = m === 4 ? 78 : 4.5
      const h = this.floorAt(x, z) + minAlt
      const preview = clamp(12 + abs(this.speed) * 2.32, 15, 342),
        count = Math.ceil(preview / 12)
      let safe = h
      const dir = this.speed < 0 ? -1 : 1
      for (let i = 1; i <= count; i++) {
        const v = (dir * preview * i) / count
        const n = this.floorAt(x + v * sin(this.yaw), z - v * cos(this.yaw))
        safe = max(safe, n + minAlt * (1 - (0.19 * i) / count))
      }
      // A held descent command may not build up a downward velocity into
      // the avoidance zone. Stop the descent first, then climb ahead of it.
      if (this.vy < 0 && this.y + this.vy * dt <= (abs(this.speed) > 0.3 ? safe : h)) this.vy = 0
      let y = this.y + this.vy * dt
      if (y < safe && abs(this.speed) > 0.3) y = approach(y, safe, dt * clamp((safe - y) * 3.5, 19, 324))
      if (y > 1280 && this.vy > 0) this.vy = 0
      this.y = clamp(max(h, y), h, 1280)
      if (g.inside(x, z, 20)) {
        this.x = x
        this.z = z
      } else {
        this.speed = this.cruise = 0
        this.alert('已到漫游边缘，请转向市区')
      }
    } else if (boat) {
      if (safeWater(g, x, z, 4.32)) {
        this.x = x
        this.z = z
      } else if (abs(step) > 0.001) {
        this.speed = 0
        this.alert(g.inside(x, z, 21) ? '靠近岸边或桥墩 · 倒船转向，按 1 上岸' : '已到漫游边缘，请调头')
      }
    } else if (abs(step) > 0.00001) {
      const y0 = this.y
      if (!this.slide(dx, dz)) {
        this.speed = 0
        this.alert('请倒车转向 · 按 R 回到路上')
      }
      const slope = abs(step) > 0.005 ? Math.atan((this.y - y0) / step) : 0
      this.pitch = mix(this.pitch, clamp(slope, -0.24, 0.24), ease(dt, 5))
    }
  }
  camera() {
    if(this.bus?.view)return this.bus.camera(this)
    const m = this.mode,
      cam = this.config.cam,
      h = this.focus,
      a = this.aim
    const eye = this.view === 1 || !!this.lookout,
      top = this.view === 2 && !this.lookout
    let y =
      this.camY +
      (this.liner?.lake ? (eye?6.116:4.601) : this.liner ? (eye ? 12.35 : 7.14) : this.coach ? (eye ? 4.035 : 2.42) : eye ? cam[3] : cam[1]) +
      this.jump
    const sightseeing = this.tour?.atStop && this.parked && m === 1 && !eye && !top
    if (sightseeing) y += 3.14
    let pitch = clamp(top ? 1.06 + (a - cam[2]) * 0.55 : a - (eye ? 0.11 : 0), -1.14, 1.46)
    if(this.bike&&eye)pitch=clamp(a+.089-this.pitch*.68,-1.14,1.36)
    if (eye && m > 0)
      pitch = clamp(a - (m === 1 ? 0.185 : m === 2 ? 0.143 : m === 3 ? 0.255 : 0.238), -1.14, this.lens?1.564:1.36)
    let len =
      (this.liner?.lake ? 31 : this.liner ? 49 : this.coach ? 17.5 : cam[0]) *
      this.zoom *
      (top ? 3.9 : 1) *
      (1 + abs(this.speed) * 0.0028)
    const lowPier = m===0&&(this.y<3.28&&onPier(this.g,this.x,this.z)||this.x>=7181&&this.x<7370&&this.z>=410&&this.z<535||this.x>9720&&this.x<9910&&this.z<-1920&&this.z>-2130)
    const under = (m === 0 || m === 1) && this.y < 3.2 && !this.lookout && !lowPier
    if (under && !eye) {
      len = min(len, this.coach ? 7.6 : 6.3)
      pitch = clamp(pitch, -0.21, 0.215)
      y = min(y, this.y + 3.48)
    }
    // Pull the chase camera above the boat when the bank is behind it.
    // Keep the ferry's high deck camera and the player's orbit angle intact.
    if (m === 2 && !eye && !top && !this.liner && pitch > -0.15) {
      const dx = -sin(h) * cos(pitch),
        dz = cos(h) * cos(pitch)
      for (let d = 2; d <= len + 3.3; d += 1.5) {
        if (this.g.wet(this.x + d * dx, this.z + d * dz)) continue
        let lo = d - 1.5,
          hi = d
        for (let j = 0; j < 6; j++) {
          const mid = (lo + hi) / 2
          if (this.g.wet(this.x + mid * dx, this.z + mid * dz)) lo = mid
          else hi = mid
        }
        const arm = min(len, max(6.5, lo - 1.8))
        pitch = min(1.36, pitch + clamp(1 - arm / len, 0, 1) * 0.63)
        len = arm
        break
      }
    }
    const s = sin(h),
      c = cos(h),
      v = cos(pitch)
    let vx = s * v,
      vy = -sin(pitch),
      vz = -c * v
    const back = eye ? (this.lookout ? -(this.lookout.radius || 8) : 0) : len
    let pos = { x: this.x - vx * back, y: y - vy * back, z: this.z - vz * back }
    if (this.lookout) {
      pos.x = this.x + s * this.lookout.radius
      pos.y = y
      pos.z = this.z - c * this.lookout.radius
    }
    if (!eye && m !== 2) {
      const n = min(45, max(3, Math.ceil(len / 1.8)))
      for (let i = 1; i <= n; i++) {
        const l = (len * i) / n,
          x = this.x - vx * l,
          z = this.z - vz * l
        if (!under && this.g.collision(x, z, 0.35, y - vy * l) && !(this.bridge >= 0 && l < 2.1)) {
          const hit = max(0.22, l - len / n - 0.21)
          pos = { x: this.x - vx * hit, z: this.z - vz * hit, y: y - vy * hit }
          break
        }
      }
      if (under) {
        let arm = len
        const a = this.g.surface(this.x, this.z, -1, this.y, m),
          r = a.way
        if (r?.tube) {
          while (arm > 0.84 && r.path.nearest(this.x - vx * arm, this.z - vz * arm).d > r.w * 0.5 - 0.48)
            arm -= 0.28
          pos.x = this.x - vx * arm
          pos.z = this.z - vz * arm
          const z = r.path.nearest(pos.x, pos.z)
          const road = r.roadY(z.s, pos.x, pos.z)
          pos.y = clamp(y - vy * arm, road + 0.46, road + 4.66)
        }
      } else if(lowPier){
        const foot=this.g.surface(pos.x,pos.z)
        pos.y=max(pos.y,foot.wet?1.15:foot.y+.71)
      } else pos.y = max(pos.y, level(pos.x, pos.z) + 0.65, this.bridge >= 0 ? this.y + 0.5 : 0.8)
    } else if (!eye) pos.y = max(pos.y, 1.5)
    if (this.liner && eye) {
      const bow=this.liner.lake?3.94:5.143
      pos.x += sin(this.yaw)*bow
      pos.z -= cos(this.yaw)*bow
    }
    if(this.bike&&eye){
      pos.x+=-sin(this.yaw)*.185+cos(this.yaw)*this.bank*.72
      pos.z-= -cos(this.yaw)*.185-sin(this.yaw)*this.bank*.72
      pos.y+=sin(this.bike.crank*2)*.007
    }
    if (this.coach && eye) {
      const s = sin(this.yaw),
        c = cos(this.yaw),
        t = this.pitch
      pos.x += s * 3.226 * cos(t) + c * 0.324
      pos.z -= c * 3.226 * cos(t) - s * 0.324
      pos.y += 3.226 * sin(t)
    }
    const diff = distance(this, pos)
    this.visible =
      this.coach || !!this.liner || (!eye && hypot(diff, y - pos.y) > (m === 0 ? 0.91 : m === 1 ? 2.42 : 4))
    let head = eye && m === 0 && !this.lens && !this.bike ? sin(this.steps * 2) * 0.025 * min(this.speed / 3, 1) : 0
    pos.y += head
    let adjust = eye || top ? 0 : 0.049
    let tar = { x: pos.x + vx * 40, y: pos.y + (vy + adjust) * 40, z: pos.z + vz * 40 }
    return [
      pos,
      tar,
      eye
        ? clamp(69 * this.zoom, 15, 89)
        : sightseeing
          ? 50
          : top
            ? 53
            : cam[4] + min(5, abs(this.speed) * 0.063),
    ]
  }
}
