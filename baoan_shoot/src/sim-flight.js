import { aimAt } from './space.js'
import { inJobArea } from './maps.js'
import { Patrol } from './sim-ground.js'
import { Operation } from './sim-mission.js'

// Local flight-test incident. Coordinates are relative to the test area.
// Each group's first scout is the faulty relay. It can be taken out early
// to interrupt the rest of that group, including its incoming fire.
const flights = [
  [
    [0, 0, 2],
    [0, -8, 5],
    [0, 8, 5],
  ],
  [
    [0, -7, 3],
    [1, 8, 6],
    [0, 2, -1],
  ],
  [
    [0, 8, 3],
    [0, -10, 3],
    [2, 0, 7],
  ],
]
const names = ['故障航拍机', '重载试验机', '失控母机']
export class FlightIncident extends Operation {
  prepare() {
    const s = this.sim
    this.waves = flights
    this.delay = 0
    this.breaks = 0
    this.relay = null
    this.waypoint = { ...s.target, kind: 'target', radius: 4.2, y: 0 }
    s.triggerRadius = 27
    s.arena = s.nav.place(s.target.x, s.target.z, 1, 1.9)
    s.total = s.remaining = flights.reduce((n, flight) => n + flight.length, 0)
    s.objective = { kind: 'flight', value: 0, goal: s.total, progress: 0, text: '', done: false }
    this.navigation()
  }
  spawn() {
    const s = this.sim,
      first = s.enemies.length
    this.deploy(flights[s.wave++])
    for (const drone of s.enemies.slice(first)) {
      drone.testFlight = true
      drone.name = names[drone.type]
      if (drone === s.boss) drone.hp = drone.maxHp = Math.round(drone.maxHp * 0.57)
    }
    this.relay = s.enemies[first]
    this.relay.relay = true
    this.relay.name = '中继机'
    s.p.emp = 0
    s.tell(
      [
        '航点指令陷入循环　·　优先摧毁黄色中继机',
        '第二批试飞失控　·　Q 脉冲已充能',
        '最后一批　·　打掉中继机可瘫痪母机',
      ][s.wave - 1]
    )
  }
  chooseMarker() {
    const s = this.sim
    if (!s.active || s.tethered) {
      s.title = '返回影石试飞区'
      s.waypoint = this.waypoint
      s.objective.text = '沿金色路标回到新湖路'
      return
    }
    s.waypoint = null
    s.title = this.delay ? '下一批即将起飞' : s.boss && !s.boss.dead ? '摧毁失控母机' : '摧毁故障无人机'
    s.objective.text =
      '已摧毁 ' +
      s.kills +
      ' / ' +
      s.total +
      (this.delay ? '　·　补给完成' : this.relay && !this.relay.dead ? '　·　优先中继机' : '　·　清除编队')
  }
  tick(dt, alive) {
    const s = this.sim,
      o = s.objective
    o.value = s.kills
    o.progress = o.value / o.goal
    if (s.boss) {
      const ratio = s.boss.hp / s.boss.maxHp
      s.boss.phase = ratio <= 0.34 ? 3 : ratio <= 0.67 ? 2 : 1
    }
    if (this.relay?.dead) {
      const origin = this.relay
      this.relay = null
      if (alive) {
        for (const e of s.enemies) {
          if (e.dead) continue
          e.stun = Math.max(e.stun, 3.2)
          e.charge = 0
          e.lock = null
          e.delay = 0.9
        }
        this.breaks++
        s.bullets.length = 0
        s.events.push({ type: 'emp', at: { x: origin.x, y: origin.y, z: origin.z }, radius: 15 })
        s.tell('中继断开　·　同组无人机已瘫痪 3 秒')
      }
    }
    if (!s.remaining) {
      o.done = true
      s.complete()
      return
    }
    if (!alive && !s.tethered && s.wave < flights.length) {
      if (!this.delay) {
        this.delay = 2.15
        s.bullets.length = 0
        s.p.hp = Math.min(s.p.hp + 20, s.p.maxHp)
        s.p.reload = 0
        s.p.ammo = s.mags[s.p.gun] = s.p.mag
        s.tell('一批已清除　·　恢复 20 生命，当前弹匣已补满')
      }
      this.delay = Math.max(0, this.delay - dt)
      if (!this.delay) this.spawn()
    }
    this.navigation()
  }
}

// Preserve the parked vehicles and weapon selection when converting a free
// roam to a dedicated mission. Only actions after this instant count.
export function beginFlight(s) {
  if (!s.free || s.profile.job?.id !== 'flight' || s.car || s.racing || !inJobArea(s.profile.job, s.p))
    return false
  s.free = false
  s.targets = [s.profile.job.arena]
  s.incident = s.ops = new FlightIncident(s)
  s.patrol = new Patrol(s)
  s.time = s.score = s.damageTaken = s.shots = s.hits = s.kills = 0
  s.events.length = 0
  s.refill()
  const p = s.p,
    job = s.profile.job
  // Deploy on the apron, clear of glass, parked cars and the canopy. A
  // player may have started at the back of the shop or from the road.
  Object.assign(p, s.findSpot(job.x, job.z, 0.54))
  Object.assign(p, {
    yaw: aimAt(p, s.targets[0]),
    pitch: 0.182,
    vx: 0,
    vy: 0,
    vz: 0,
    aim: 0,
    moveX: 0,
    moveZ: 0,
    speed: 0,
    y: s.space.floor(p.x, p.z, 0.325, p.y),
    grounded: true,
    sprint: false,
    crouch: false,
  })
  s.nearest()
  s.beginStage(0)
  return true
}
