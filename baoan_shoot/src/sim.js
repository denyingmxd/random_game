// Stand-alone deterministic simulation. All distances are metres, all times seconds.
// Rendering and input are deliberately outside the simulation. The player camera
// determines intent, but a second ray leaving the weapon always tests solid cover.
import {
  TAU,
  clamp,
  smooth,
  delta,
  distance,
  aimAt,
  XMAX,
  ZMAX,
  random,
  roadAt,
  makeBox,
  contact,
  rayBox,
  raySphere,
} from './space.js'
import { mapFor } from './maps.js'
import { Pavement } from './sim-navigation.js'
import {
  findHound,
  takeHound,
  Patrol,
  bodyHit,
  carImpact,
  muzzle,
  sees,
  startDash,
  walkEnemy,
} from './sim-ground.js'
import { Operation, travel } from './sim-mission.js'
import { Endless } from './sim-endless.js'

export const weapons = [
  {
    name: 'K-18',
    label: '突击步枪',
    mag: 30,
    damage: 24,
    interval: 0.103,
    reload: 1.74,
    spread: 0.0048,
    crit: 1.65,
    range: 170,
  },
  {
    name: 'V9',
    label: '冲锋枪',
    mag: 38,
    damage: 17,
    interval: 0.064,
    reload: 1.39,
    spread: 0.009,
    crit: 1.45,
    range: 105,
  },
  {
    name: 'M7',
    label: '精确射手步枪',
    mag: 10,
    damage: 77,
    interval: 0.378,
    reload: 2.08,
    spread: 0.0024,
    crit: 1.95,
    range: 235,
  },
]

const settings = [
  {
    armor: 0.84,
    damage: 0.56,
    recharge: 1.24,
    speed: 0.88,
    regen: 9,
    cap: 1,
    assist: 0.007,
    grace: 4.5,
    lead: 0,
  },
  { armor: 1, damage: 1, recharge: 1, speed: 1, regen: 6, cap: 0.65, assist: 0.003, grace: 2.85, lead: 0.4 },
  {
    armor: 1.22,
    damage: 1.28,
    recharge: 0.81,
    speed: 1.17,
    regen: 3,
    cap: 0.36,
    assist: 0,
    grace: 1.65,
    lead: 0.92,
  },
]
const systems = [
  { id: 'power', name: '高压电芯', desc: '三种武器的伤害提高 28%' },
  { id: 'armor', name: '复合护甲', desc: '生命上限增加 45 点' },
  { id: 'coil', name: '脉冲线圈', desc: '脉冲范围扩大至 36 米，冷却减至 10 秒' },
  { id: 'feed', name: '快速供弹', desc: '弹匣扩容 50%，换弹耗时减少 30%' },
  { id: 'repair', name: '回收装置', desc: '每摧毁一个敌方单位恢复 18 点生命' },
  { id: 'drive', name: '高速击发', desc: '射击间隔缩短 22%，后坐力降低' },
  { id: 'boost', name: '轻量外骨骼', desc: '步行、冲刺和瞄准移动速度提升 28%' },
  { id: 'overload', name: '穿甲弹芯', desc: '对地面单位和首领的伤害提升 35%，可穿透护盾' },
  { id: 'dispatch', name: '快速增援', desc: '支援冷却减至 16 秒，持续 15 秒，恢复 40 生命' },
]
const point = (x, y, z) => ({ x, y, z })
const delta3 = (from, to) => point(to.x - from.x, to.y - from.y, to.z - from.z)
const len = (d) => Math.hypot(d.x, d.y, d.z)
const unit = (v) => {
  const s = 1 / (len(v) || 1)
  return point(v.x * s, v.y * s, v.z * s)
}
const advance = (p, d, t) => point(p.x + d.x * t, p.y + d.y * t, p.z + d.z * t)
const head = (yaw, pitch) =>
  point(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
const timer = (t, dt) => Math.max(0, t - dt)
const RADIUS = 0.325
const PITCH_LIMIT = 1.49
const CHARGE = [1.04, 1.28, 1.56, 0.95, 1.2, 1.42]
const VELOCITY = [21, 25, 27, 15.5, 23, 27]
function boxPose(c, x, z, yaw) {
  c.x = x
  c.z = z
  c.yaw = yaw
  c.a = -yaw
  c.c = Math.cos(yaw)
  c.s = -Math.sin(yaw)
  return c
}
function automobile({ x, z, a }) {
  const box = makeBox(x, z, 1.96, 4.65, 1.42, -a, 'car')
  return boxPose(Object.assign(box, { speed: 0, steer: 0, brake: false, driving: false, drift: 0 }), x, z, a)
}
// A rotating car is a rectangle, not a disc centred on the driver. Projecting
// onto the four edge normals keeps the bumpers from clipping through corners.
function carContact(a, b, offsetX, offsetZ) {
  const x = a.x - b.x,
    z = a.z - b.z
  if (Math.abs(x) >= a.rad + b.rad || Math.abs(z) >= a.rad + b.rad) return null
  let best = Infinity,
    cx = 0,
    cz = 0
  for (let axis = 0; axis < 4; axis++) {
    const ob = axis < 2 ? a : b
    const u = axis % 2 ? ob.s : ob.c,
      v = axis % 2 ? ob.c : -ob.s
    const ra = (Math.abs(a.c * u - a.s * v) * a.w + Math.abs(a.s * u + a.c * v) * a.d) * 0.5
    const rb = (Math.abs(b.c * u - b.s * v) * b.w + Math.abs(b.s * u + b.c * v) * b.d) * 0.5
    const q = x * u + z * v,
      depth = ra + rb - Math.abs(q)
    if (depth <= 0) return null
    if (depth < best) {
      best = depth
      const sign = q < 0 ? -1 : 1
      cx = sign * u
      cz = sign * v
    }
  }
  return { nx: cx, nz: cz, depth: best, dot: Math.max(0, -cx * offsetX - cz * offsetZ) }
}
function tryMoveCar(space, c, dx, dz, angle) {
  const x = c.x,
    z = c.z,
    yaw = c.yaw
  boxPose(c, x + dx, z + dz, angle)
  const reachX = (Math.abs(c.c) * c.w + Math.abs(c.s) * c.d) * 0.5
  const reachZ = (Math.abs(c.s) * c.w + Math.abs(c.c) * c.d) * 0.5
  const { minX, maxX, minZ, maxZ } = space.bounds || { minX: -XMAX, maxX: XMAX, minZ: -ZMAX, maxZ: ZMAX }
  let hit = 0
  const speed = Math.hypot(dx, dz) || 0.001
  for (let pass = 0; pass < 4; pass++) {
    let overlap = false
    if (c.x - reachX < minX || c.x + reachX > maxX) {
      c.x = clamp(c.x, minX + reachX, maxX - reachX)
      hit = Math.max(hit, Math.abs(dx) / speed)
    }
    if (c.z - reachZ < minZ || c.z + reachZ > maxZ) {
      c.z = clamp(c.z, minZ + reachZ, maxZ - reachZ)
      hit = Math.max(hit, Math.abs(dz) / speed)
    }
    for (const b of space.world) {
      if (b === c || b.base >= c.h || b.h < 0.1) continue
      const v = carContact(c, b, dx, dz)
      if (!v) continue
      if (pass === 3) {
        boxPose(c, x, z, yaw)
        return 1
      }
      c.x += v.nx * (v.depth + 0.001)
      c.z += v.nz * (v.depth + 0.001)
      overlap = true
      hit = Math.max(hit, v.dot / speed)
    }
    if (!overlap) break
  }
  return hit
}
function findSpot(space, x, z, r, ignore = null, y = 0, exclude = null) {
  if (space.free(x, z, r, ignore, y) && !exclude?.({ x, z })) return { x, z }
  for (let n = 1; n <= 24; n++) {
    const radius = n * 0.72,
      count = 6 + n * 2
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count + n * 1.3,
        tx = x + radius * Math.sin(a),
        tz = z + radius * Math.cos(a)
      if (space.free(tx, tz, r, ignore, y) && !exclude?.({ x: tx, z: tz })) return { x: tx, z: tz }
    }
  }
  return { x, z }
}
function clearCar(space, placement) {
  const c = automobile(placement)
  const valid = () => !space.world.some((b) => b.base < c.h && b.h > 0.1 && carContact(c, b, 0, 0))
  if (valid()) return c
  // Placement in the final streets can differ from the empty-world test map.
  for (let d = 1; d <= 16; d++)
    for (const sign of [-1, 1]) {
      c.x = placement.x + sign * d * Math.sin(c.yaw)
      c.z = placement.z - sign * d * Math.cos(c.yaw)
      if (valid()) return c
    }
  const spot = findSpot(space, placement.x, placement.z, c.rad)
  return boxPose(c, spot.x, spot.z, c.yaw)
}

export class Sim {
  constructor(space, difficulty = 1, free = false, endless = false) {
    this.space = space
    this.profile = space.profile || mapFor(space.mapId)
    this.targets = this.profile.targets
    this.stops = this.profile.stops.map((stop) => ({ ...stop, kind: 'stop', y: 0, radius: 6.8 }))
    this.nearStop = this.nextStop = null
    this.racing = false
    this.difficulty = clamp(difficulty | 0, 0, 2)
    this.settings = settings[this.difficulty]
    this.free = Boolean(free)
    this.endless = null
    this.incident = null
    this.pickups = []
    this.rng = random(372911 + 97 * this.difficulty)
    this.events = []
    this.enemies = []
    this.bullets = []
    this.serial = 0
    this.time = 0
    this.hits = 0
    this.shots = 0
    this.kills = 0
    this.score = 0
    this.bonus = 0
    this.damageTaken = 0
    this.aimTarget = null
    this.car = null
    this.nearCar = null
    this.choices = []
    this.perks = []
    this.stage = 0
    this.phase = 'play'
    this.active = false
    this.target = null
    this.title = '自由巡游'
    this.triggerRadius = 25
    this.remaining = 0
    this.total = 0
    this.nextAttack = 0
    this.trackX = this.trackZ = 0
    this.tethered = false
    this.wave = 0
    this.boss = null
    this.crashCooldown = 0
    this.swing = 0
    this.mags = weapons.map((w) => w.mag)
    this.gunDelay = 0
    this.p = {
      y: 0,
      yaw: 0,
      pitch: 0.055,
      ...this.profile.home,
      moveX: 0,
      moveZ: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      speed: 0,
      sprint: false,
      crouch: false,
      grounded: true,
      aim: 0,
      gun: 0,
      reload: 0,
      kick: 0,
      driving: false,
      hp: 100,
      maxHp: 100,
      mag: weapons[0].mag,
      ammo: weapons[0].mag,
      emp: 0,
      empMax: 15,
      empRadius: 24,
      support: 0,
      supportMax: 24,
      supportTime: 0,
      lastHurt: -20,
      protection: 0,
    }
    space.cars = []
    space.compile()
    this.cars = this.profile.cars.map((loc) => clearCar(space, loc))
    space.cars = this.cars
    space.compile()
    Object.assign(this.p, findSpot(space, this.p.x, this.p.z, RADIUS))
    this.nav = new Pavement(space)
    this.patrol = new Patrol(this)
    if (endless && !free) {
      this.ops = new Endless(this, systems)
      this.ops.prepare()
      return
    }
    this.ops = new Operation(this)
    this.nearest()
    if (!free) this.beginStage(0)
  }
  findSpot(x, z, r, y = 0, exclude = null) {
    return findSpot(this.space, x, z, r, null, y, exclude)
  }
  tell(text) {
    this.events.push({ type: 'msg', text })
  }
  capacity(gun) {
    return Math.round(weapons[gun].mag * (this.perks.includes('feed') ? 1.5 : 1))
  }
  refill() {
    const p = this.p
    p.hp = p.maxHp
    p.reload = 0
    p.emp = p.support = 0
    this.patrol.release()
    p.kick = 0
    p.protection = 0
    p.lastHurt = -20
    for (let i = 0; i < weapons.length; i++) this.mags[i] = this.capacity(i)
    p.mag = this.capacity(p.gun)
    p.ammo = p.mag
    this.gunDelay = 0
    this.swing = 0
  }

  beginStage(stage) {
    this.phase = 'play'
    this.stage = stage
    this.target = this.targets[stage]
    this.active = this.tethered = false
    this.bullets.length = this.enemies.length = 0
    this.aimTarget = this.boss = null
    this.wave = 0
    this.choices = []
    this.ops.prepare(stage)
    if (distance(this.p, this.target) <= this.triggerRadius) this.activate()
  }
  activate() {
    if (this.free || this.endless || this.active || !this.target || this.phase !== 'play') return false
    this.active = true
    this.tethered = false
    this.nextAttack = this.time + (this.stage === 0 ? this.settings.grace : 1.9)
    this.trackX = this.trackZ = 0
    this.bonus = 0
    this.checkpoint = {
      p: { ...this.p },
      cars: this.cars.map((c) => ({ ...c })),
      time: this.time,
      score: this.score,
      kills: this.kills,
      shots: this.shots,
      hits: this.hits,
      damageTaken: this.damageTaken,
    }
    this.ops.spawn()
    this.ops.navigation()
    if (this.stage > 0) this.tell(this.car ? '减速后按 E 下车作战' : this.title)
    return true
  }
  retry() {
    if ((this.phase !== 'lost' && !(this.incident && this.phase === 'won')) || !this.checkpoint) return false
    const s = this.checkpoint
    Object.assign(this.p, s.p)
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i]
      Object.assign(c, s.cars[i])
      c.speed = 0
      c.brake = false
      c.steer = 0
      c.drift = 0
    }
    this.car = this.cars.find((c) => c.driving) || null
    for (const key of ['score', 'kills', 'shots', 'hits', 'damageTaken', 'time']) this[key] = s[key]
    const p = this.p
    p.yaw = aimAt(p, this.target)
    p.pitch = this.incident ? 0.182 : 0.095
    p.vx = p.vz = p.vy = p.speed = 0
    p.moveX = p.moveZ = p.aim = 0
    p.sprint = p.crouch = false
    if (!this.car) {
      p.y = this.space.floor(p.x, p.z, RADIUS, p.y)
      p.grounded = true
    }
    this.bullets.length = this.enemies.length = this.events.length = 0
    this.crashCooldown = 0
    this.phase = 'play'
    this.active = false
    this.wave = 0
    this.boss = null
    this.aimTarget = null
    this.remaining = this.total
    this.refill()
    this.patrol = new Patrol(this)
    this.ops.prepare(this.stage)
    this.nearest()
    this.activate()
    return true
  }
  complete() {
    this.active = false
    this.aimTarget = null
    this.bullets.length = 0
    const start = this.checkpoint
    const accuracy = (this.hits - start.hits) / Math.max(1, this.shots - start.shots)
    const flawless = this.damageTaken === start.damageTaken
    this.bonus = Math.round(accuracy * 25) * 10 + (flawless ? 200 : 0) + this.difficulty * 125
    this.score += 500 + this.stage * 250 + this.bonus
    this.patrol.release()
    this.waypoint = null
    this.route = []
    this.markers = []
    if (this.stage === this.targets.length - 1) {
      this.phase = 'won'
      this.title = this.incident ? '故障已排除' : '夜巡完成'
      return
    }
    this.phase = 'upgrade'
    this.title = '区域已清空'
    this.choices = systems.slice(this.stage * 3, this.stage * 3 + 3)
  }
  install(choice) {
    this.perks.push(choice.id)
    if (choice.id === 'dispatch') this.p.supportMax = 16
    if (choice.id === 'armor') this.p.maxHp += 45
    if (choice.id === 'coil') {
      this.p.empMax = 10
      this.p.empRadius = 36
    }
  }
  upgrade(i) {
    if (this.phase !== 'upgrade' || !Number.isInteger(i) || !this.choices[i]) return false
    const choice = this.choices[i]
    if (this.endless) return this.ops.upgrade(choice)
    this.install(choice)
    this.refill()
    this.beginStage(this.stage + 1)
    this.tell('已安装' + choice.name + '，生命和弹匣已补满')
    return true
  }

  nearest() {
    this.nearCar = this.nearStop = this.nextStop = null
    if (this.car || this.endless || this.incident) return
    if (!this.racing && this.stops.length === 2 && this.p.y < 1.7) {
      for (const stop of this.stops) {
        if (distance(this.p, stop) > stop.radius) continue
        this.nearStop = stop
        this.nextStop = this.stops.find((s) => s !== stop)
        break
      }
    }
    let nearest = Infinity
    for (const c of this.cars) {
      const d = distance(this.p, c)
      if (d > 4.25 || d >= nearest || Math.abs(this.p.y) > 1.6) continue
      if (!contact(this.p.x, this.p.z, 2.15, c)) continue
      const origin = point(this.p.x, this.p.y + 1.1, this.p.z)
      const ray = delta3(origin, point(c.x, 1, c.z))
      if (this.space.ray(origin, unit(ray), len(ray), 0, c) < len(ray) - 0.02) continue
      this.nearCar = c
      nearest = d
    }
    // A car can be parked at a stop. Both interactions must remain available
    // simply by walking closer to the shelter or to a door.
    if (this.nearCar && this.nearStop) {
      if (nearest - 0.85 < distance(this.p, this.nearStop)) this.nearStop = this.nextStop = null
      else this.nearCar = null
    }
  }
  get linkable() {
    return findHound(this)
  }
  interact() {
    const dog = this.linkable
    if (dog) {
      takeHound(this, dog)
      return
    }
    if (this.incident) {
      this.tell('试飞区内步行处置　·　黄色中继机是编队的弱点')
      return
    }
    if (this.endless) {
      this.tell('增援战区内步行作战 · 靠近补给即可拾取')
      return
    }
    const p = this.p
    if (!this.car) {
      this.nearest()
      if (this.nearStop) return travel(this)
      const car = this.nearCar
      if (!car) {
        this.tell('靠近车辆侧门或接驳站，再按 E')
        return
      }
      this.car = car
      this.nearCar = null
      car.driving = true
      p.driving = true
      p.crouch = p.sprint = false
      p.grounded = true
      p.x = car.x
      p.z = car.z
      p.y = 0
      p.vx = p.vz = p.vy = 0
      p.aim = p.reload = p.kick = p.speed = 0
      this.aimTarget = null
      this.events.push({ type: 'enter', car })
      return
    }
    const car = this.car
    if (Math.abs(car.speed) > 6.2) {
      car.drift = 0.85
      this.tell('车速过高，正在制动。停稳后按 E 下车')
      return
    }
    // Try the driver side first, then the passenger side, then either bumper.
    for (const [u, v] of [
      [-1.74, 0],
      [1.74, 0],
      [-1.75, 1.1],
      [1.75, 1.1],
      [-1.76, -1.1],
      [1.76, -1.1],
      [0, 3.16],
      [0, -3.16],
    ]) {
      const x = car.x + car.c * u + car.s * v,
        z = car.z - car.s * u + car.c * v
      if (!this.space.free(x, z, RADIUS + 0.05)) continue
      const origin = point(car.x, 0.9, car.z),
        ray = point(x - car.x, 0, z - car.z)
      if (this.space.ray(origin, unit(ray), len(ray), 0.14, car) < len(ray) - 0.02) continue
      this.car = null
      car.speed = car.steer = car.drift = 0
      car.driving = car.brake = false
      p.driving = false
      p.x = x
      p.z = z
      p.y = 0
      p.speed = p.moveX = p.moveZ = p.vy = p.vx = p.vz = 0
      p.protection = 0.5
      this.nearest()
      this.gunDelay = 0.18
      this.events.push({ type: 'exit', car })
      return
    }
    this.tell('两侧被挡住了，移动车辆后再下车')
  }
  drive(dt, input) {
    const c = this.car,
      p = this.p
    const turn = clamp(input.right || 0, -1, 1),
      pedal = clamp(input.forward || 0, -1, 1)
    const street = this.space.roadAt?.(c.x, c.z) ?? roadAt(c.x, c.z)
    if (input.jump) c.drift = 0.55
    c.drift = timer(c.drift, dt)
    c.steer = smooth(c.steer, turn, dt * 7)
    c.brake = c.drift > 0 || pedal * c.speed < -0.1
    const accel = street ? 10.4 : 7.6,
      limit = street ? 27 : 14.5
    if (c.drift > 0) c.speed = Math.sign(c.speed) * Math.max(0, Math.abs(c.speed) - dt * 26)
    else if (pedal && c.brake) c.speed = Math.sign(c.speed) * Math.max(0, Math.abs(c.speed) - dt * 22)
    else if (pedal > 0) c.speed += dt * accel * pedal * clamp(1 - (0.65 * c.speed) / limit, 0.16, 1)
    else if (pedal < 0) c.speed += dt * pedal * 7.8
    else c.speed = Math.sign(c.speed) * Math.max(0, Math.abs(c.speed) - dt * (2.4 + 0.09 * Math.abs(c.speed)))
    if (c.speed > limit) c.speed = Math.max(limit, c.speed - dt * 14)
    c.speed = clamp(c.speed, -9, 27)
    const vel = Math.abs(c.speed)
    const direction = Math.sign(c.speed)
    const rot = c.steer * direction * dt * Math.min(vel * 0.222, 2.16 - vel * 0.036) * (c.drift > 0 ? 1.32 : 1)
    const yaw = c.yaw + rot,
      dx = Math.sin(yaw) * dt * c.speed,
      dz = -Math.cos(yaw) * dt * c.speed
    const hit = tryMoveCar(this.space, c, dx, dz, yaw)
    if (hit > 0.01) {
      if (hit * vel > 3.5 && !this.crashCooldown) {
        this.crashCooldown = 0.55
        this.events.push({
          type: 'crash',
          speed: hit * vel,
          at: point(c.x + Math.sin(yaw) * 2.22 * direction, 0.7, c.z - Math.cos(yaw) * 2.22 * direction),
        })
      }
      c.speed *= Math.max(0, 1 - hit * 1.25)
    }
    p.speed = Math.abs(c.speed)
    p.x = c.x
    p.z = c.z
    p.y = 0
    p.moveX = Math.sin(c.yaw) * direction
    p.moveZ = -Math.cos(c.yaw) * direction
  }
  walk(dt, input) {
    const p = this.p
    const f = clamp(input.forward || 0, -1, 1),
      s = clamp(input.right || 0, -1, 1)
    const size = Math.max(1, Math.hypot(f, s))
    const wx = (Math.sin(p.yaw) * f + Math.cos(p.yaw) * s) / size
    const wz = (-Math.cos(p.yaw) * f + Math.sin(p.yaw) * s) / size
    const underRoof = this.space.world.some(
      (b) => b.base > p.y + 1.12 && b.base < p.y + 1.76 && contact(p.x, p.z, RADIUS, b)
    )
    p.crouch = Boolean((input.crouch && p.grounded) || underRoof)
    p.sprint = Boolean(input.sprint && f > 0.1 && !p.crouch && !input.fire && !input.aim && !p.reload)
    p.aim = smooth(p.aim, input.aim && !p.sprint && !p.reload ? 1 : 0, dt * 16)
    const pace =
      (p.sprint ? 8.7 : p.crouch ? 2.65 : 5.15) * (1 - 0.41 * p.aim) * (this.perks.includes('boost') ? 1.28 : 1)
    const rate = (p.grounded ? 18 : 4.8) * dt
    p.vx = smooth(p.vx, wx * pace, rate)
    p.vz = smooth(p.vz, wz * pace, rate)
    if (input.jump && p.grounded && !p.crouch) {
      p.vy = 6.58
      p.grounded = false
    }
    p.vy -= 17.4 * dt
    const lastY = p.y
    let y = p.y + p.vy * dt
    const height = p.crouch ? 1.15 : 1.76
    if (p.vy > 0) {
      for (const b of this.space.world) {
        if (b.base >= lastY + height && b.base < y + height && contact(p.x, p.z, RADIUS, b)) {
          y = b.base - height
          p.vy = 0
        }
      }
    }
    const x = p.x,
      z = p.z
    // While stepping off a roof the swept feet must not teleport to ground.
    this.space.move(p, p.vx * dt, p.vz * dt, RADIUS, Math.max(y, lastY), null, height)
    // Disabled robots still occupy space. A jump can clear a crouched hound.
    for (const e of this.enemies) {
      if (e.dead || !e.ground || Math.max(y, lastY) >= e.height - 0.035) continue
      const dx = p.x - e.x,
        dz = p.z - e.z,
        d = Math.hypot(dx, dz),
        r = RADIUS + e.body
      if (d >= r || d < 0.0001) continue
      this.space.move(p, (dx * (r - d)) / d, (dz * (r - d)) / d, RADIUS, Math.max(y, lastY), null, height)
    }
    const ground = this.space.floor(p.x, p.z, RADIUS, Math.max(y, lastY))
    if (y <= ground + 0.0001 && p.vy <= 0) {
      p.y = ground
      p.vy = 0
      p.grounded = true
    } else {
      p.y = Math.max(0, y)
      p.grounded = false
    }
    const vx = (p.x - x) / dt,
      vz = (p.z - z) / dt
    p.speed = Math.min(pace, Math.hypot(vx, vz))
    if (p.speed > 0.04) {
      const v = Math.max(0.00001, Math.hypot(vx, vz))
      p.moveX = vx / v
      p.moveZ = vz / v
    } else {
      p.moveX = p.moveZ = 0
      p.sprint = false
    }
    this.nearest()
  }
  load() {
    const p = this.p
    if (p.reload || p.ammo >= p.mag || p.driving) return
    p.reload = 0.0001
    p.sprint = false
    this.events.push({ type: 'reload', gun: p.gun })
  }
  swap(gun) {
    const p = this.p
    if (p.driving || !Number.isInteger(gun) || !weapons[gun] || p.gun === gun) return
    this.mags[p.gun] = p.ammo
    p.gun = gun
    p.ammo = this.mags[gun]
    p.mag = this.capacity(gun)
    p.reload = 0
    p.kick = 0
    this.swing = 0
    this.gunDelay = 0.21
    this.events.push({ type: 'swap', gun })
  }
  // Keep camera aim and cover testing independent. An over-the-shoulder
  // crosshair may look past a post while the actual barrel is still blocked.

  trace(origin, dir, range, assist = 0, shooter = null) {
    let end = this.space.ray(origin, dir, range)
    const ahead = (p) => (p.x - origin.x) * dir.x + (p.y - origin.y) * dir.y + (p.z - origin.z) * dir.z
    const near = shooter ? Math.max(0, ahead(shooter)) : 0
    let target = null,
      crit = false,
      shield = false
    for (const e of this.enemies) {
      // A nearby robot may step between a trailing camera and its player.
      // Preserve the sightline past it, so the gun cannot fire backwards.
      if (e.dead || end < near || (shooter && ahead(e) < near)) continue
      const pad = assist * clamp(distance(origin, e), 0, 45)
      if (e.ground) {
        const hit = bodyHit(e, origin, dir, end, pad)
        if (!hit) continue
        end = Math.max(near, hit.dist)
        target = e
        crit = hit.crit
        shield = hit.shield
      } else {
        const d = raySphere(origin, dir, e.x, e.y, e.z, e.r + pad)
        if (d >= end) continue
        end = Math.max(near, d)
        target = e
        shield = false
        crit = raySphere(origin, dir, e.x, e.y, e.z, e.r * 0.38) < Infinity
      }
    }
    return { target, crit, shield, point: advance(origin, dir, end), dist: end }
  }
  weapon(dt, input) {
    const p = this.p
    if (input.swap != null && input.swap >= 0) this.swap(input.swap)
    const w = weapons[p.gun]
    if (input.reload || (!p.ammo && this.gunDelay <= 0)) this.load()
    if (p.reload) {
      p.reload += dt / (w.reload * (this.perks.includes('feed') ? 0.7 : 1))
      if (p.reload >= 1) {
        p.reload = 0
        p.ammo = this.mags[p.gun] = p.mag
        this.gunDelay = 0.045
      }
    }
    const firing = Boolean(input.fire && this.gunDelay <= 0 && p.ammo && !p.reload)
    if (!firing && !this.active) {
      this.aimTarget = null
      return
    }
    const chest = point(p.x, p.y + (p.crouch ? 1.02 : 1.47), p.z)
    const origin = input.origin || chest
    let dir = input.dir ? unit(input.dir) : head(p.yaw, p.pitch)
    if (firing) {
      const instability = (1 + 0.9 * this.swing + 0.08 * p.speed) * (p.grounded ? 1 : 2.25)
      const precision = (p.crouch ? 0.66 : 1) * (1 - 0.79 * p.aim)
      const disp = w.spread * instability * precision
      const t = this.rng(0, TAU),
        u = Math.sqrt(this.rng()) * disp
      const vertical = u * Math.sin(t),
        horizontal = u * Math.cos(t)
      dir = unit(
        point(dir.x + Math.cos(p.yaw) * horizontal, dir.y + vertical, dir.z + Math.sin(p.yaw) * horizontal)
      )
    }
    const shot = this.trace(origin, dir, w.range, this.settings.assist, chest)
    const ray = delta3(chest, shot.point),
      range = len(ray)
    const barrelDir = unit(ray)
    const wall = this.space.ray(chest, barrelDir, range)
    const blocked = wall < range - 0.002
    this.aimTarget = blocked ? null : shot.target
    if (!firing) return
    const to = blocked ? advance(chest, barrelDir, wall) : shot.point
    const from = advance(chest, barrelDir, Math.min(0.56, wall))
    const e = this.aimTarget
    this.gunDelay +=
      w.interval * (this.perks.includes('drive') ? 0.78 : 1) * (this.endless?.rapid > 0 ? 0.65 : 1)
    p.kick = this.perks.includes('drive') ? 0.7 : 1
    this.swing = Math.min(1, this.swing + (this.perks.includes('drive') ? 0.12 : 0.28))
    p.ammo--
    this.mags[p.gun] = p.ammo
    this.shots++
    let damage = 0
    if (e) {
      this.hits++
      const drop = p.gun === 1 ? 1 - clamp((shot.dist - 17) / 95, 0, 0.48) : 1
      const base = w.damage * (this.perks.includes('power') ? 1.28 : 1)
      damage = Math.round(base * (shot.crit ? w.crit : 1) * drop)
      if (this.perks.includes('overload') && (e.ground || e === this.boss)) damage = Math.round(damage * 1.35)
      else if (shot.shield) {
        e.shield = Math.max(0, e.shield - damage / 95)
        damage = Math.max(1, Math.round(damage * 0.38))
        if (e.shield === 0) this.tell('盾卫护盾已破')
      }
      this.harm(e, damage)
    }
    this.events.push({
      type: 'shot',
      from,
      to,
      gun: p.gun,
      hit: !!e,
      kill: !!e?.dead,
      crit: !!e && shot.crit,
      shield: !!e && shot.shield && !this.perks.includes('overload'),
      damage,
    })
  }
  harm(e, damage, converted = false) {
    if (e.dead) return
    e.hp = Math.max(0, e.hp - damage)
    e.flash = 1
    if (e.hp > 0) return
    e.dead = true
    e.charge = 0
    e.lock = null
    if (this.aimTarget === e) this.aimTarget = null
    this.remaining = Math.max(0, this.remaining - 1)
    this.kills++
    const points = [100, 220, 1200, 135, 210, 1450][e.type]
    this.score += points
    if (converted) {
      this.score += 50
      return
    }
    if (this.perks.includes('repair')) this.p.hp = Math.min(this.p.maxHp, this.p.hp + 18)
    this.events.push({ type: 'blast', at: point(e.x, e.y, e.z), size: e.r, points })
  }
  pulse() {
    const p = this.p
    if (p.emp > 0) {
      this.tell('脉冲充能中 · ' + Math.ceil(p.emp) + ' 秒')
      return
    }
    p.emp = p.empMax
    const at = point(p.x, p.y + 1, p.z),
      radius = p.empRadius
    this.events.push({ type: 'emp', at, radius })
    for (const e of this.enemies) {
      if (!e.dead && distance(e, p) <= radius) {
        e.stun = e === this.boss ? 1.96 : 3.65
        e.shield = e.dash = 0
        e.charge = 0
        e.lock = null
        e.delay = 0.78
        this.harm(e, e === this.boss ? 67 : 41)
      }
    }
    this.bullets = this.bullets.filter((b) => distance(b, p) > radius)
  }

  damage(at, damage) {
    const p = this.p
    if (this.free || p.hp <= 0 || p.protection > 0) return
    const amount = Math.min(
      p.hp,
      Math.max(1, Math.round(damage * this.settings.damage * (p.driving ? 0.58 : 1)))
    )
    p.hp = Math.max(0, p.hp - amount)
    this.damageTaken += amount
    p.protection = 0.21
    p.lastHurt = this.time
    this.events.push({ type: 'hurt', from: point(at.x, at.y, at.z), damage: amount })
    if (p.hp <= 0) {
      this.phase = 'lost'
      this.aimTarget = null
      this.title = '行动中止'
      this.bullets.length = 0
      if (this.car) {
        this.car.speed = 0
        this.car.brake = true
      }
    }
  }
  playerTarget() {
    const p = this.p
    return point(p.x, p.y + (p.driving ? 0.83 : p.crouch ? 0.68 : 1.01), p.z)
  }
  // A heavy drone estimates the target's future position from observed movement.
  // Its targeting light then freezes well before the shot, so changing direction
  // or taking cover always works, even on the hardest setting.
  mark(e, center, d) {
    if (!e.type || e.type === 3 || !this.settings.lead) return { ...center }
    const flight = d / (VELOCITY[e.type] * this.settings.speed)
    const charge = CHARGE[e.type] * this.settings.recharge * 0.57
    const t = Math.min(1.95, flight + charge) * this.settings.lead
    const scale = Math.min(t, 7 / (Math.hypot(this.trackX, this.trackZ) || 1))
    return point(center.x + scale * this.trackX, center.y, center.z + scale * this.trackZ)
  }

  launch(e) {
    const aim = e.lock
    if (!aim) return
    if (e.type === 3) {
      startDash(e)
      return
    }
    const boss = e === this.boss
    const heavy = e.type > 0
    const speed = VELOCITY[e.type] * this.settings.speed
    const from = muzzle(e)
    const base = delta3(from, aim)
    const scatter = this.rng(-1, 1) * 0.13
    const angles = boss
      ? e.phase === 3
        ? [-0.21, -0.1, 0, 0.1, 0.21]
        : e.phase === 2
          ? [-0.27, -0.135, 0, 0.135, 0.27]
          : [-0.15, 0, 0.15]
      : [0]
    const blocked = e.ground && !sees(this.space, e, from, null, 0.085)
    for (const angle of angles) {
      const cos = Math.cos(angle),
        sin = Math.sin(angle)
      const d = unit(
        point(base.x * cos - base.z * sin + scatter, base.y + scatter * 0.4, base.x * sin + base.z * cos)
      )
      const origin = blocked ? point(e.x, e.y, e.z) : e.ground ? from : advance(from, d, e.r * 0.34)
      this.bullets.push({
        id: ++this.serial,
        ...origin,
        vx: d.x * speed,
        vy: d.y * speed,
        vz: d.z * speed,
        d,
        speed,
        r: boss ? 0.2 : heavy ? 0.167 : 0.105,
        heavy,
        origin,
        life: 4,
        damage: [10, 16, 20, 15, 13, 22][e.type],
      })
    }
    this.events.push({ type: 'enemyShot', from, to: { ...aim }, heavy })
    e.charge = 0
    e.lock = null
    e.kick = 1
    e.delay = (boss ? 2 - 0.3 * e.phase : this.rng(2.45, 3.8)) * this.settings.recharge
  }
  projectiles(dt) {
    if (!this.bullets.length) return
    const p = this.p
    const player =
      this.car || makeBox(p.x, p.z, 0.57, 0.54, p.y + (p.crouch ? 1.18 : 1.76), -p.yaw, 'player', p.y + 0.02)
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i]
      b.life -= dt
      const length = b.speed * dt
      const limit = this.space.ray(b, b.d, length, b.r, this.car)
      const hit = rayBox(b, b.d, player, length, b.r)
      if (hit <= limit || limit < length - 0.00001 || b.life <= 0) {
        this.bullets.splice(i, 1)
        if (b.life > 0) this.events.push({ type: 'impact', at: advance(b, b.d, Math.min(limit, hit)) })
        if (hit <= limit) {
          this.damage(b.origin, b.damage)
          if (this.phase === 'lost') return
        }
      } else {
        b.x += b.vx * dt
        b.y += b.vy * dt
        b.z += b.vz * dt
      }
    }
  }
  hover(e, dt, visible) {
    const player = this.p
    const d = distance(e, player)
    e.mode -= dt
    if (e.mode <= 0) {
      e.side = -e.side
      e.mode = this.rng(2.1, 4.4)
    }
    const anchor = distance(player, this.target) > 57 ? this.target : player
    let dx = anchor.x - e.x,
      dz = anchor.z - e.z
    if (Math.abs(dx) + Math.abs(dz) < 0.02) {
      dx = 0.02 * Math.cos(e.spin)
      dz = 0.02 * Math.sin(e.spin)
    }
    const len = Math.hypot(dx, dz)
    const goal =
      (anchor === player ? [14.5, 20.5, 24.5][e.type] : 8) + Math.cos(this.time * 0.73 + e.spin) * 2.6
    const converge = clamp((len - goal) * 0.15, -0.78, 1)
    const strafe = e.side * ((visible ? 0.4 : 0.64) + Math.sin(this.time * 1.26 + e.spin) * 0.155)
    // Back away when a sprint or a car takes the player directly underneath.
    const retreat = clamp((10 - d) * 0.17, 0, 1)
    const scale = [4.35, 3.65, 3.1][e.type] * this.settings.speed * ((e.charge > 0 ? 0.29 : 1) + retreat)
    const target = this.target,
      offX = target.x - e.x,
      offZ = target.z - e.z
    const tether = clamp((Math.hypot(offX, offZ) - 27) / 10, 0, 1)
    let vx = (dx * converge - dz * strafe) / len + (offX * tether) / 25
    let vz = (dz * converge + dx * strafe) / len + (offZ * tether) / 25
    const flank = this.endless && !visible && this.ops.flank(e)
    if (flank) {
      const length = Math.max(1, distance(e, flank))
      vx = (flank.x - e.x) / length
      vz = (flank.z - e.z) / length
    }
    for (const other of this.enemies) {
      if (other === e || other.dead || other.ground) continue
      const dist = distance(e, other)
      const avoid = (e.r + other.r) * 1.25 + 3.2
      if (dist < avoid && dist > 0.001) {
        const away = ((1 - dist / avoid) * 2.6) / dist
        vx += (e.x - other.x) * away
        vz += (e.z - other.z) * away
      }
    }
    const cap = Math.max(1, Math.hypot(vx, vz))
    e.vx = smooth(e.vx, (vx / cap) * scale, dt * 4.3)
    e.vz = smooth(e.vz, (vz / cap) * scale, dt * 4.3)
    const height =
      e.altitude + Math.sin(this.time * 1.85 + e.spin) * 0.49 + Math.cos(this.time * 0.73 - e.spin) * 0.39
    // Gain height to see around the sculpture or a bus shelter, but the
    // subsequent ray and each projectile still respect the actual obstruction.
    const want = height + clamp((e.blind - 0.65) * 2.1, 0, 5.4)
    const y = smooth(e.y, want, dt * 1.9)
    const feet = Math.min(y, e.y) - e.r * 0.58,
      top = Math.max(y, e.y) + e.r * 0.48
    if (!this.space.world.some((b) => b.h > feet && b.base < top && contact(e.x, e.z, e.r * 0.79, b))) e.y = y
    const prevX = e.x,
      prevZ = e.z
    const collided = this.space.move(e, e.vx * dt, e.vz * dt, e.r * 0.79, e.y - e.r * 0.58, null, e.r * 1.06)
    const moved = Math.hypot(e.x - prevX, e.z - prevZ)
    e.speed = moved / dt
    e.moveX = moved ? (e.x - prevX) / moved : 0
    e.moveZ = moved ? (e.z - prevZ) / moved : 0
    if (collided && e.mode > 0.37) {
      e.mode = 0.3
    }
    e.yaw += delta(aimAt(e, e.lock || player), e.yaw) * (1 - Math.exp(-dt * 7.2))
    if (d < 4 && e.y < 4.1) e.y = Math.min(4.1, e.y + 1.3 * dt)
  }

  combat(dt) {
    let alive = 0
    const center = this.playerTarget()
    for (const e of this.enemies) {
      if (e.dead) continue
      if (e.ground && this.car) {
        carImpact(this, e, dt)
        if (e.dead) continue
      }
      e.flash = timer(e.flash, dt * 7.9)
      e.kick = timer(e.kick, dt * 6.5)
      e.stun = timer(e.stun, dt)
      if (e.stun > 0) {
        e.speed = e.moveX = e.moveZ = e.vx = e.vz = 0
        alive++
        continue
      }
      const d = len(delta3(e, center))
      const visible = !this.tethered && d <= 54 && sees(this.space, e, center, this.car, 0.045)
      e.blind = visible ? Math.max(0, e.blind - dt * 0.67) : Math.min(4, e.blind + dt)
      if (e.ground) walkEnemy(this, e, dt, visible)
      else this.hover(e, dt, visible)
      if (this.phase === 'lost') return
      if (e.dead) continue
      alive++
      if (e.dash > 0) continue
      e.delay = timer(e.delay, dt)
      if (e.charge > 0) {
        const chargeTime = CHARGE[e.type] * this.settings.recharge * (1 - 0.09 * (e.phase - 1))
        e.charge = Math.min(1, e.charge + dt / chargeTime)
        if (e.charge < 0.43 && visible) e.lock = this.mark(e, center, d)
        if (e.charge >= 1) this.launch(e)
      } else if (visible && e.delay <= 0 && this.time >= this.nextAttack && (e.type !== 3 || d < 9.6)) {
        const spacing = this.endless?.spacing ?? (this.stage === 0 ? 0.72 : 0.54)
        this.nextAttack = this.time + spacing * this.settings.recharge
        if (e.type === 5) e.side *= -1
        e.charge = 0.001
        e.lock = this.mark(e, center, d)
      }
    }
    this.ops.tick(dt, alive)
    if (this.phase === 'play') this.projectiles(dt)
  }
  step(dt, input = {}) {
    if (this.phase !== 'play' || !Number.isFinite(dt) || dt <= 0) return
    // Preserve edges once if called with a display frame instead of a fixed step.
    if (dt > 1 / 60 + 0.000001) {
      const clipped = Math.min(dt, 0.15),
        steps = Math.ceil(clipped * 60)
      const held = {
        ...input,
        jump: false,
        enter: false,
        swap: -1,
        emp: false,
        support: false,
        reload: false,
      }
      for (let i = 0; i < steps; i++) if (this.step(clipped / steps, i ? held : input)) break
      return
    }
    this.time += dt
    const p = this.p
    if (Number.isFinite(input.yaw)) p.yaw = input.yaw
    if (Number.isFinite(input.pitch)) p.pitch = clamp(input.pitch, -PITCH_LIMIT, PITCH_LIMIT)
    this.crashCooldown = timer(this.crashCooldown, dt)
    this.gunDelay = Math.max(input.fire && this.gunDelay > 0 ? -dt : 0, this.gunDelay - dt)
    this.swing = timer(this.swing, dt * 1.25)
    p.kick = timer(p.kick, dt * (p.gun === 2 ? 4.5 : 8.25))
    p.protection = timer(p.protection, dt)
    p.emp = timer(p.emp, dt)
    p.support = timer(p.support, dt)
    if (input.enter && this.interact() === true) return true
    const beforeX = p.x,
      beforeZ = p.z
    if (this.car) this.drive(dt, input)
    else this.walk(dt, input)
    this.trackX = smooth(this.trackX, (p.x - beforeX) / dt, dt * 5)
    this.trackZ = smooth(this.trackZ, (p.z - beforeZ) / dt, dt * 5)
    if (this.endless) this.ops.beforeCombat(dt)
    else {
      if (!this.active && !this.free && distance(p, this.target) <= this.triggerRadius) this.activate()
      if (this.active) this.tethered = distance(p, this.target) > 62
      else if (!this.free) this.ops.navigation()
    }
    if (!this.endless || (this.active && !this.tethered)) {
      if (input.support) this.patrol.request()
      if (input.emp) this.pulse()
    }
    if (!this.car && !(this.endless && this.tethered)) this.weapon(dt, input)
    this.patrol.tick(dt)
    if (this.active) this.combat(dt)
    if (this.time - p.lastHurt > 5.5 && this.phase === 'play') {
      const cap = Math.ceil(p.maxHp * this.settings.cap)
      if (p.hp < cap) p.hp = Math.min(cap, p.hp + this.settings.regen * dt)
    }
  }
}
