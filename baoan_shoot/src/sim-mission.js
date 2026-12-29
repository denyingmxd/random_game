// Four districts, each with a different objective. Spawn offsets are local to
// these districts, so art and level layouts can change without camera hacks.
import { aimAt, clamp, distance, TAU } from './space.js'
import { groundBody } from './sim-ground.js'

const squads = [
  [
    [
      [0, -5, 11.5],
      [0, 9, 11],
      [3, -15, 2],
      [0, 16, -5],
    ],
    [
      [1, -8, -10],
      [4, 13, 4],
      [3, -18, 6],
    ],
  ],
  [
    [
      [3, -10, -4],
      [4, -8, 12],
      [0, 7, -7],
    ],
    [
      [1, 4, -12],
      [3, 5, 15],
      [0, -13, 3],
    ],
    [
      [4, -5, -16],
      [3, 8, 11],
      [0, 14, -5],
    ],
  ],
  [
    [
      [0, 4, 0],
      [3, -13, 0],
      [4, 12, 1],
      [0, -4, 15],
    ],
    [
      [3, 18, 1],
      [1, -6, -12],
      [4, -19, -1],
      [3, 1, 15],
    ],
  ],
  [
    [
      [2, 0, 1],
      [3, -13, 9],
      [4, 14, -6],
      [0, -6, -14],
    ],
    [
      [1, -13, -8],
      [3, 12, 8],
    ],
    [
      [4, -8, 14],
      [0, 14, 10],
      [3, 0, -16],
    ],
  ],
]
// The campus approach swaps a heavy drone for a lighter scout. The track
// then has room for pairs of hounds to charge from different lanes, and the
// academy's two shield squads make the beacons worth flanking.
const campusSquads = [
  [
    [
      [0, -4, 9],
      [0, 8, 10],
      [3, -11, 3],
      [3, 13, -2],
    ],
    [
      [0, -5, -12],
      [4, 11, 1],
      [3, -13, 7],
    ],
  ],
  [
    [
      [3, 7, 12],
      [3, 14, -3],
      [0, -10, -9],
    ],
    [
      [4, -4, -12],
      [3, -14, 4],
      [3, 5, 16],
    ],
    [
      [1, 8, -13],
      [3, 12, 10],
      [4, -11, 7],
    ],
  ],
  [
    [
      [4, -11, 1],
      [4, 11, 1],
      [3, 2, -11],
      [0, -1, 14],
    ],
    [
      [1, -4, -12],
      [4, -18, -6],
      [3, 18, -2],
      [3, 0, 15],
    ],
  ],
]
const roles = ['clear', 'hold', 'collect', 'boss']
const vitality = [71, 164, 1015, 72, 131, 1210]
const radii = [0.82, 1.18, 2.43]
const heights = [
  [3.05, 4.7],
  [4.7, 5.8],
  [7.3, 7.4],
]
const label = ['侦察机', '重型机', '重型母机', '机械犬', '盾卫', '装甲机甲']
const site = (p, name, radius, kind) => ({ x: p.x, y: 0, z: p.z, name, radius, kind })
const spec = (value, goal) => ({ value, goal, progress: clamp(value / goal, 0, 1) })

export class Operation {
  constructor(sim) {
    this.sim = sim
    this.campus = sim.space.mapId === 'campus'
    sim.waypoint = null
    sim.markers = []
    sim.route = []
    sim.objective = null
  }
  prepare(stage) {
    const s = this.sim
    this.waves = (this.campus && campusSquads[stage]) || squads[stage]
    this.waypoint = site(s.target, s.target.name, 4.2, 'target')
    // Leave a safe area at both entrances for reading controls and finding
    // the parked car. Only approaching the first district starts combat.
    s.triggerRadius = [this.campus ? 22.5 : 28, 27, 27, 31][stage]
    s.total = s.remaining = this.waves.reduce((n, wave) => n + wave.length, 0)
    s.arena = s.nav.place(s.target.x, s.target.z, 1.1, 1.9)
    s.markers = []
    const goal = [s.total, [11, 13, 15][s.difficulty], 2, 100][stage]
    s.objective = { kind: roles[stage], ...spec(0, goal), inside: false, text: '', done: false }
    if (stage === 1) {
      s.markers = [site(s.arena, this.campus ? '守护运动场' : '守护站区', 7.5, 'hold')]
    } else if (stage === 2) {
      for (const side of [-1, 1]) {
        const spot = s.nav.place(s.target.x + 11 * side, s.target.z, 1.12, 1.9, s.arena)
        s.markers.push(site(spot, side < 0 ? '信标 A' : '信标 B', 3.4, 'beacon'))
      }
    }
    this.navigation()
  }
  navigation() {
    this.chooseMarker()
    this.directions()
  }
  directions() {
    const s = this.sim,
      p = s.p,
      goal = s.waypoint
    if (!goal || s.car || s.objective.inside) {
      s.route.length = 0
      this.lastGoal = null
      return
    }
    // Reuse the remaining corners while the player walks along a clear
    // segment. Replan after a detour, a change of marker, or a shuttle ride.
    if (this.lastGoal !== goal || !s.route.length) {
      this.lastGoal = goal
      this.routeCheck = s.time + 0.23
      s.route = s.nav.directions(p, goal)
      return
    }
    const line = s.route
    line[0].x = p.x
    line[0].z = p.z
    if (s.time < this.routeCheck) return
    this.routeCheck = s.time + 0.23
    const onBridge =
      s.nav.bridge &&
      p.y > 0.08 &&
      Math.abs(p.x - s.nav.bridge.x) < s.nav.bridge.r &&
      p.z > s.nav.bridge.low &&
      p.z < s.nav.bridge.high
    if (onBridge) {
      s.route = s.nav.directions(p, goal)
      return
    }
    while (line.length > 2 && s.nav.clear(p, line[2], 0.34, 1.76)) line.splice(1, 1)
    if (line.length < 2 || !s.nav.clear(p, line[1], 0.34, 1.76)) s.route = s.nav.directions(p, goal)
  }
  chooseMarker() {
    const s = this.sim
    if (s.free || !s.target) return
    const p = s.p
    if (!s.active || s.tethered) {
      s.title = (s.tethered ? '返回' : '前往') + s.target.name
      s.waypoint = this.waypoint
      const d = distance(p, s.target)
      if (!s.car && d > 85 && s.stops.length === 2) {
        for (const station of s.stops) {
          const dest = s.stops.find((x) => x !== station)
          if (distance(p, station) + distance(dest, s.target) + 26 < d) {
            s.waypoint = station
            break
          }
        }
      }
      s.objective.text = s.waypoint.kind === 'stop' ? '可在' + s.waypoint.name + '搭乘接驳车' : '跟随金色路标'
      return
    }
    s.waypoint = null
    const o = s.objective
    const left = '剩余 ' + s.remaining + ' 台'
    if (o.kind === 'hold' && o.progress < 1) {
      s.waypoint = s.markers[0]
      s.title = this.campus ? '守住田径场' : '守住接驳站'
      o.text =
        (s.car ? '下车进入光圈' : o.inside ? '守护中' : '走进光圈') +
        ' · ' +
        Math.floor(o.value) +
        ' / ' +
        o.goal +
        ' 秒'
    } else if (o.kind === 'collect' && s.markers.length) {
      s.waypoint = s.markers.reduce((a, b) => (distance(p, a) <= distance(p, b) ? a : b))
      s.title = '回收两枚信标'
      o.text = (s.car ? '下车接近' : '步行接近') + s.waypoint.name + ' · ' + o.value + ' / ' + o.goal
    } else if (o.kind === 'boss' && s.boss && !s.boss.dead) {
      s.title = '摧毁' + s.boss.name
      o.text = '阶段 ' + s.boss.phase + ' / 3 · ' + left
    } else {
      s.title =
        s.stage === 0
          ? this.campus
            ? '清理中轴草坪'
            : '清理壹方城广场'
          : s.stage === 3
            ? '清除剩余护卫'
            : '清除剩余威胁'
      o.text = left + (s.car ? ' · 下车作战' : '')
    }
  }
  spawn() {
    const s = this.sim
    const wave = this.waves[s.wave]
    if (!wave) return
    s.wave++
    this.deploy(wave)
    if (s.wave > 1) {
      if (s.stage === 3) s.tell('首领进入第 ' + s.wave + ' 阶段 · 护卫抵达')
      else if (s.stage === 1) s.tell('警戒波次 ' + s.wave + ' / 3 · 注意侧翼')
      else s.tell('第二批敌机抵达 · Q 脉冲可击破护盾')
    }
  }
  deploy(wave) {
    const s = this.sim
    for (const [baseType, ox, oz] of wave) {
      const type = this.campus && !s.endless && baseType === 2 ? 5 : baseType
      const ground = type >= 3
      const body = ground
        ? groundBody(type)
        : { r: radii[type], ground: false, feet: 0, shield: 0, dash: 0, speed: 0, moveX: 0, moveZ: 0 }
      const y = ground ? body.y : s.rng(...heights[type])
      const hp = Math.round(vitality[type] * s.settings.armor)
      let x = s.target.x + ox,
        z = s.target.z + oz
      const nearby = type === 5 ? 11 : ground ? 7.5 : 9
      if (Math.hypot(x - s.p.x, z - s.p.z) < nearby) {
        const a = aimAt(s.p, s.arena) + s.rng(-0.53, 0.53)
        x = s.p.x + Math.sin(a) * (nearby + 3)
        z = s.p.z - Math.cos(a) * (nearby + 3)
      }
      let pos
      if (ground) {
        const exclude = (q) =>
          distance(q, s.p) < nearby ||
          s.enemies.some((e) => !e.dead && e.ground && distance(e, q) < e.body + body.body + 1.4)
        pos = s.nav.place(x, z, body.body + 0.19, body.height, s.arena, exclude)
        if (!s.nav.free(pos.x, pos.z, body.body, body.height))
          pos = s.nav.place(s.arena.x, s.arena.z, body.body + 0.1, body.height)
      } else {
        const exclude = s.endless
          ? (q) =>
              distance(q, s.p) < nearby ||
              distance(q, s.arena) > s.endless.radius - 1 ||
              s.enemies.some((e) => !e.dead && !e.ground && distance(e, q) < e.r + body.r + 1.3)
          : null
        pos = s.findSpot(x, z, body.r, y - body.r * 0.61, exclude)
      }
      const e = {
        id: ++s.serial,
        type,
        name: label[type],
        ...body,
        ...pos,
        y,
        yaw: aimAt(pos, s.p),
        pitch: 0,
        hp,
        maxHp: hp,
        charge: 0,
        flash: 0,
        kick: 0,
        stun: 0,
        dead: false,
        phase: 1,
        lock: null,
        delay: s.rng(1.1, 2.9) + (s.wave === 1 ? 0 : 0.65),
        side: s.serial % 2 ? 1 : -1,
        spin: s.rng(0, TAU),
        altitude: y,
        blind: 0,
        vx: 0,
        vz: 0,
        mode: s.rng(1.4, 3.1),
      }
      if (type === 2 || type === 5) s.boss = e
      s.enemies.push(e)
    }
  }
  tick(dt, alive) {
    const s = this.sim,
      o = s.objective,
      p = s.p,
      boss = s.boss
    const playing = !s.tethered && !s.car && p.y < 1.7
    if (o.kind === 'clear') Object.assign(o, spec(s.total - s.remaining, s.total))
    if (o.kind === 'hold' && o.progress < 1) {
      const ring = s.markers[0]
      o.inside = playing && distance(p, ring) <= ring.radius
      if (o.inside) {
        const value = Math.min(o.goal, o.value + dt)
        Object.assign(o, spec(value, o.goal))
        if (o.progress >= 1) {
          o.inside = false
          s.markers = []
          this.beacon(ring, '守护完成')
        }
      }
    }
    if (o.kind === 'collect' && playing && s.markers.length) {
      for (let i = s.markers.length - 1; i >= 0; i--) {
        const item = s.markers[i]
        if (distance(p, item) > item.radius) continue
        s.markers.splice(i, 1)
        Object.assign(o, spec(2 - s.markers.length, 2))
        this.beacon(item, '已回收' + item.name + ' · ' + o.value + ' / 2')
      }
    }
    if (boss) {
      const frac = boss.hp / boss.maxHp
      boss.phase = frac <= 0.34 ? 3 : frac <= 0.67 ? 2 : 1
      Object.assign(o, spec((1 - frac) * 100, 100))
    }
    if (s.wave < this.waves.length) {
      const elapsed = s.time - s.checkpoint.time
      const next = boss
        ? s.wave < boss.phase
        : o.kind === 'hold'
          ? s.wave === 1
            ? o.progress > 0.17 || elapsed >= 10
            : o.progress > 0.58 || elapsed >= 19
          : alive <= 2
      if (next) this.spawn()
    }
    o.done = o.progress >= 1 && s.remaining === 0
    this.navigation()
    if (o.done) s.complete()
  }
  beacon(item, text) {
    const s = this.sim
    s.events.push({ type: 'beacon', at: { x: item.x, y: 0.83, z: item.z } })
    s.tell(text)
  }
}

export function travel(sim, express = null) {
  if (sim.racing || sim.car || sim.endless) return false
  if (express) {
    // Anywhere-to-station transfers are for free exploration only. Never
    // bypass a mission checkpoint, even if a map key is held across modes.
    if (!sim.free || !sim.stops.includes(express)) return false
  } else if (!sim.nearStop || !sim.nextStop) return false
  const p = sim.p,
    from = express ? { x: p.x, z: p.z, name: sim.space.district(p).name } : sim.nearStop,
    to = express || sim.nextStop
  const arrival = sim.nav.place(to.x, to.z, 0.52, 1.8)
  Object.assign(p, arrival, {
    y: 0,
    pitch: 0.035,
    yaw: to.yaw ?? 0,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    moveX: 0,
    moveZ: 0,
    aim: 0,
    kick: 0,
    grounded: true,
    sprint: false,
    crouch: false,
    protection: 1.8,
  })
  sim.gunDelay = 0.2
  sim.trackX = sim.trackZ = 0
  sim.aimTarget = null
  sim.bullets.length = 0
  sim.patrol.release()
  sim.nearest()
  sim.events.push({ type: 'travel', from, to, yaw: p.yaw, pitch: p.pitch })
  if (!sim.free) {
    if (!sim.active && distance(p, sim.target) <= sim.triggerRadius) sim.activate()
    sim.tethered = sim.active && distance(p, sim.target) > 62
    sim.ops.navigation()
  }
  return true
}
