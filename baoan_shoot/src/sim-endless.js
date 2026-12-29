// Repeatable arena mode. The same hit tests, cover, enemy roles, movement,
// guns, skill cooldowns and patrols are used in all three modes.
import { aimAt, distance, TAU } from './space.js'
import { Operation } from './sim-mission.js'
import { sees } from './sim-ground.js'

const tactics = [
  { id: 'surge', name: '火力先手', desc: '下一波开战时，获得 12 秒极速火力' },
  { id: 'jam', name: '干扰信标', desc: '下一波敌方蓄力和攻击间隔延长 35%' },
  { id: 'guard', name: '装甲镀层', desc: '下一波受到的伤害降低 38%' },
  { id: 'cool', name: '双路充能', desc: '下一波脉冲和支援的冷却速度翻倍' },
  { id: 'supply', name: '空投补给', desc: '下一波补给增加到 6 份，立即回满生命' },
  { id: 'contract', name: '悬赏合约', desc: '下一波成功守住，额外获得 1200 分' },
]
const formations = [
  ['侦察编队', [0, 3, 0, 3]],
  ['空中压制', [0, 1, 0, 4, 0, 3, 1]],
  ['猎犬突击', [3, 3, 0, 4, 3, 1, 3]],
  ['重装护卫', [4, 3, 4, 1, 0, 4, 0]],
  ['交叉火力', [0, 4, 1, 3, 3, 1, 0]],
]
const reduced = (value, dt) => Math.max(0, value - dt)
const pick = (rng, deck, count) => {
  const pool = deck.slice(),
    out = []
  while (pool.length && out.length < count) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0])
  return out
}

export class Endless extends Operation {
  constructor(s, systems) {
    super(s)
    this.systems = systems
    this.base = s.settings
    this.rig = ''
    this.lastFormation = 0
    const [x, z, name] = this.campus ? [5, 145, '下园 · 学生广场'] : [0, 72, '滨海绿廊']
    s.arena = s.nav.place(x, z, 1.5, 4.3)
    s.target = { ...s.arena, y: 0, name, kind: 'target', radius: 26 }
    this.spawnPoint = s.nav.place(x - (this.campus ? 3 : 0), z + 7, 0.5, 1.8, s.arena)
    Object.assign(s.p, this.spawnPoint, { y: 0, yaw: aimAt(this.spawnPoint, s.arena), pitch: 0.095 })
    s.endless = {
      wave: 1,
      bestWave: 0,
      cleared: 0,
      countdown: 4,
      radius: s.target.radius,
      rapid: 0,
      returnTime: 0,
      boost: '',
      label: '',
      isBoss: false,
      spacing: 0.72,
    }
  }
  // Encounter size and concurrent enemies are both bounded. Increase pressure
  // with quicker locks and tougher armour instead of accumulating offscreen AI.
  prepare() {
    const s = this.sim,
      mode = s.endless,
      wave = mode.wave
    s.phase = 'play'
    s.wave = 0
    s.active = false
    s.tethered = false
    s.choices = []
    s.enemies.length = s.bullets.length = s.pickups.length = 0
    s.aimTarget = s.boss = null
    s.bonus = 0
    mode.countdown = wave === 1 ? 4 : 3
    mode.rapid = mode.returnTime = 0
    mode.isBoss = wave % 3 === 0
    const pressure = 1 - Math.exp((1 - wave) / 15)
    mode.spacing = 0.7 - 0.36 * pressure
    s.settings = {
      ...this.base,
      armor: this.base.armor * (1 + 1.55 * pressure),
      damage: this.base.damage * (1 + 1.05 * pressure) * (this.rig === 'guard' ? 0.62 : 1),
      speed: this.base.speed * (1 + 0.21 * pressure),
      recharge: this.base.recharge * (1 - 0.27 * pressure) * (this.rig === 'jam' ? 1.35 : 1),
    }
    this.waves = this.compose()
    s.total = s.remaining = this.waves.reduce((sum, group) => sum + group.length, 0)
    s.objective = {
      kind: 'endless',
      value: 0,
      goal: s.total,
      progress: 0,
      inside: true,
      text: '',
      done: false,
    }
    this.dropSupplies()
    this.navigation()
  }
  compose() {
    const s = this.sim,
      mode = s.endless,
      wave = mode.wave
    const set = Math.floor((wave - 1) / 3)
    let pattern = 0
    if (wave === 2) pattern = this.campus ? 2 : 1
    else if (wave > 2) {
      const pool = [1, 2, 3, 4].filter((x) => x !== this.lastFormation)
      pattern = pool[Math.floor(s.rng() * pool.length)]
    }
    this.lastFormation = pattern
    const [name, types] = formations[pattern]
    mode.label = name
    const total = mode.isBoss ? Math.min(13, 6 + set) : Math.min(15, 4 + set * 2 + ((wave - 1) % 3) * 2)
    const units = Array.from({ length: total }, (_, i) => types[i % types.length])
    if (mode.isBoss) {
      // Alternate air and ground commanders even on a single map.
      const mech = this.campus === (set % 2 === 0)
      mode.label = mech ? '装甲机甲' : '重型母机'
      units[0] = mech ? 5 : 2
      const first = Math.ceil((total - 1) / 3)
      const second = Math.ceil((total - first) / 2)
      return [units.splice(0, first), units.splice(0, second), units]
    }
    const batches = [units.splice(0, 4 + Math.min(2, set))]
    while (units.length) batches.push(units.splice(0, 4))
    return batches
  }
  dropSupplies() {
    const s = this.sim
    const count = this.rig === 'supply' ? 6 : 3
    const start = (s.endless.wave - 1) * 2.4 + 0.57
    for (let i = 0; i < count; i++) {
      const a = start + (TAU * i) / count,
        r = i % 2 ? 10.5 : 8.5
      const exclude = (q) =>
        distance(q, s.p) < 3.5 || distance(q, s.arena) > 19 || s.pickups.some((item) => distance(q, item) < 4)
      const pos = s.nav.place(
        s.arena.x + Math.sin(a) * r,
        s.arena.z - Math.cos(a) * r,
        0.88,
        1.8,
        s.arena,
        exclude
      )
      s.pickups.push({ ...pos, y: 0, kind: ['health', 'pulse', 'rapid'][i % 3] })
    }
  }
  collect() {
    const s = this.sim,
      p = s.p,
      mode = s.endless
    if (p.y > 1.45) return
    for (let i = s.pickups.length - 1; i >= 0; i--) {
      const item = s.pickups[i]
      if (distance(item, p) > 1.7 || !s.nav.clear(p, item, 0.15, 1)) continue
      let text
      if (item.kind === 'health') {
        if (p.hp >= p.maxHp) continue
        const gain = Math.min(45, p.maxHp - p.hp)
        p.hp += gain
        text = '急救补给 · 恢复 ' + Math.ceil(gain) + ' 生命'
      } else if (item.kind === 'pulse') {
        if (!p.support && !p.emp) continue
        p.support = p.emp = 0
        text = '技能充能 · 脉冲与支援已就绪'
      } else {
        mode.rapid += 8
        p.ammo = s.mags[p.gun] = p.mag
        p.reload = 0
        text = '极速火力 · 弹匣已补满，射击加速 8 秒'
      }
      s.pickups.splice(i, 1)
      s.events.push({ type: 'pickup', kind: item.kind, at: { x: item.x, y: item.y + 0.8, z: item.z } })
      s.tell(text)
    }
  }
  chooseMarker() {
    const s = this.sim,
      mode = s.endless,
      o = s.objective
    s.waypoint = s.tethered ? s.target : null
    o.inside = !s.tethered
    s.title = s.tethered ? '返回' + s.target.name : '第 ' + mode.wave + ' 波 · ' + mode.label
    if (s.tethered) o.text = '已离开战区 · ' + Math.ceil(mode.returnTime) + ' 秒后召回'
    else if (!s.active) o.text = Math.ceil(mode.countdown) + ' 秒后开战 · 靠近补给拾取'
    else {
      const phase = s.boss && !s.boss.dead ? '阶段 ' + s.boss.phase + ' / 3 · ' : ''
      o.text = phase + '剩余 ' + s.remaining + ' 台'
    }
  }
  // Circling a fixed radius can leave a pilot permanently behind the same
  // corner. When sight is lost for a while, try a clear lateral firing lane.
  // Cache successful and failed probes. Ordinary pursuit needs no extra rays.
  flank(e) {
    const s = this.sim
    if (s.tethered || e.blind < 1.35) return null
    if (e.flankCheck > s.time) return e.flank
    e.flankCheck = s.time + 1.4 + (e.id % 4) * 0.11
    e.flank = null
    const from = aimAt(s.p, e),
      player = s.playerTarget()
    for (let step = 0; step < 12; step++) {
      const a = from + (Math.ceil(step / 2) * (step % 2 ? 1 : -1) * TAU) / 12
      const radius = e.type === 3 ? 9 : e.type === 4 ? 12 : 15
      const site = { x: s.p.x + radius * Math.sin(a), y: e.y, z: s.p.z - radius * Math.cos(a) }
      if (distance(site, s.arena) > s.endless.radius + 1) continue
      if (e.ground) {
        if (!s.nav.clear(e, site, e.body, e.height)) continue
      } else if (
        !s.space.free(site.x, site.z, e.r * 0.8, null, e.y - e.r * 0.6) ||
        !sees(s.space, e, site, null, e.r * 0.68)
      )
        continue
      if (!sees(s.space, site, player, null, 0.11)) continue
      e.flank = site
      break
    }
    return e.flank
  }
  recall() {
    const s = this.sim,
      p = s.p
    const safe = s.nav.place(s.arena.x, s.arena.z, 0.52, 1.85, null, (point) =>
      s.enemies.some((e) => !e.dead && e.ground && distance(point, e) < 3.7)
    )
    Object.assign(p, safe, {
      y: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      grounded: true,
      speed: 0,
      moveX: 0,
      moveZ: 0,
      sprint: false,
      protection: 0.85,
    })
    s.trackX = s.trackZ = 0
    s.tethered = false
    s.endless.returnTime = 0
    s.tell('已召回 · ' + s.target.name)
  }
  beforeCombat(dt) {
    const s = this.sim,
      mode = s.endless
    if (distance(s.p, s.arena) > mode.radius) {
      if (!s.tethered) {
        s.tell('越过作战边界 · 沿金色路线返回')
        mode.returnTime = 6
        s.tethered = true
        s.aimTarget = null
      }
      mode.returnTime = reduced(mode.returnTime, dt)
      if (mode.returnTime <= 0.000001) this.recall()
      else {
        if (!s.active) this.navigation()
        return
      }
    } else {
      mode.returnTime = 0
      s.tethered = false
    }
    if (s.active) mode.rapid = reduced(mode.rapid, dt)
    if (this.rig === 'cool') {
      s.p.support = reduced(s.p.support, dt)
      s.p.emp = reduced(s.p.emp, dt)
    }
    this.collect()
    if (!s.active) {
      mode.countdown = reduced(mode.countdown, dt)
      if (mode.countdown <= 0.000001) {
        mode.countdown = 0
        mode.bestWave = Math.max(mode.bestWave, mode.wave)
        if (this.rig === 'surge') mode.rapid += 12
        s.active = true
        s.nextAttack = s.time + Math.max(0.9, this.base.grace - 0.28 * (mode.wave - 1))
        this.start = { damage: s.damageTaken, hits: s.hits, shots: s.shots }
        this.spawn()
      }
      this.navigation()
    }
  }
  spawn() {
    const s = this.sim,
      mode = s.endless,
      group = this.waves[s.wave++]
    const start = distance(s.p, s.arena) < 4 ? s.p.yaw : aimAt(s.p, s.arena)
    const front = start + (s.wave > 1 ? s.rng(-1.4, 1.4) : 0)
    const arc = mode.wave === 1 ? 2.15 : 3.75
    const positions = group.map((type, i) => {
      const boss = type === 2 || type === 5
      const a = front + (boss ? 0 : ((i - (group.length - 1) * 0.5) * arc) / group.length)
      const d = boss ? 14 : s.rng(11, 18)
      return [type, d * Math.sin(a), -d * Math.cos(a)]
    })
    this.deploy(positions)
    if (s.wave === 1 && s.boss) {
      s.boss.hp = s.boss.maxHp = Math.round(s.boss.maxHp * Math.min(1, 0.54 + 0.035 * mode.wave))
    }
    if (s.wave > 1) s.tell(mode.isBoss ? '首领切换火力 · 护卫抵达' : '增援接近 · 注意侧翼')
  }
  tick(dt, alive) {
    const s = this.sim,
      o = s.objective,
      boss = s.boss
    if (boss) {
      const part = boss.hp / boss.maxHp
      boss.phase = part <= 0.34 ? 3 : part <= 0.67 ? 2 : 1
    }
    const next = boss ? s.wave < boss.phase : alive <= 2
    const batch = this.waves[s.wave]
    if (next && !s.tethered && batch && alive + batch.length <= 8) this.spawn()
    o.value = s.total - s.remaining
    o.progress = o.value / s.total
    this.navigation()
    if (!s.remaining) this.finish()
  }
  finish() {
    const s = this.sim,
      mode = s.endless,
      start = this.start
    mode.cleared = mode.wave
    s.objective.done = true
    s.active = false
    s.phase = 'upgrade'
    s.title = '第 ' + mode.wave + ' 波已守住'
    s.aimTarget = null
    s.bullets.length = s.pickups.length = 0
    s.patrol.release()
    const accuracy = (s.hits - start.hits) / Math.max(1, s.shots - start.shots)
    s.bonus =
      250 +
      Math.min(30, mode.wave) * 50 +
      100 * s.difficulty +
      Math.round(accuracy * 15) * 10 +
      (start.damage === s.damageTaken ? 200 : 0) +
      (mode.isBoss ? 500 : 0) +
      (this.rig === 'contract' ? 1200 : 0)
    s.score += s.bonus
    // The opening three choices install the core build. Future boss clears
    // let players add missed modules. Other breaks offer one-wave tactics.
    const permanent =
      mode.wave <= 3
        ? this.systems.slice(3 * (mode.wave - 1), 3 * mode.wave)
        : mode.isBoss
          ? pick(
              s.rng,
              this.systems.filter((x) => !s.perks.includes(x.id)),
              3
            )
          : []
    const options = permanent.map((x) => ({ ...x, desc: '本局持续 · ' + x.desc }))
    s.choices = options.concat(
      pick(
        s.rng,
        tactics.filter((x) => x.id !== this.rig),
        3 - options.length
      )
    )
  }
  upgrade(choice) {
    const s = this.sim,
      p = s.p,
      mode = s.endless
    const permanent = this.systems.some((x) => x.id === choice.id)
    if (permanent) s.install(choice)
    this.rig = permanent ? '' : choice.id
    mode.boost = permanent ? '' : choice.name
    const full = mode.isBoss || this.rig === 'supply'
    p.hp = full ? p.maxHp : Math.min(p.maxHp, p.hp + 20 + (choice.id === 'armor' ? 45 : 0))
    if (mode.isBoss) p.emp = p.support = 0
    p.emp = Math.min(p.emp, p.empMax)
    p.support = Math.min(p.support, p.supportMax)
    for (let i = 0; i < s.mags.length; i++) s.mags[i] = s.capacity(i)
    p.ammo = p.mag = s.capacity(p.gun)
    p.reload = p.kick = s.gunDelay = s.swing = 0
    mode.wave++
    this.prepare()
    s.tell(choice.name + ' · ' + (full ? '生命已补满' : '生命恢复 20') + '，弹匣已补满')
    return true
  }
}
