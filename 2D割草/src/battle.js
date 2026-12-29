import {
  FIELD as F,
  ROLES,
  MOB,
  SWARMS,
  zoneOf,
  CRESTS,
  SPECIES,
  ELITE_HP,
  WAVES,
  stats,
  rng,
  clamp,
} from './data.js'
import { copy, camp } from './run.js'

export const STEP = 1 / 60,
  TAU = Math.PI * 2
const { cos, sin, atan2, hypot, round, max, min, abs, pow } = Math
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
const usable = (target, x, y, r = 0) => {
  target.x = clamp(x, F.x + r, F.right - r)
  target.y = clamp(y, F.y + r, F.bottom - r)
}
const within = (e, x, y, r) => (e.x - x) ** 2 + (e.y - y) ** 2 <= (r + e.r) ** 2
const alive = (a) => a.life > 0
export function satellite(p, i, n, t, isBee = false) {
  const a = (i / n) * TAU + (isBee ? -1.65 : 3.65) * t,
    orbit = isBee ? 56 : 89
  return { x: p.x + orbit * cos(a), y: p.y + orbit * sin(a) * (isBee ? 0.66 : 1) - (isBee ? 21 : 0), a }
}
export function stageHealth(level) {
  const n = level - 1
  return round(17 + 2.5 * n + 0.29 * n * n)
}
export class Battle {
  constructor(source, { effects = true, sound = () => {} } = {}) {
    this.run = copy(source)
    this.wave = source.wave
    this.role = source.role
    this.base = ROLES[source.role]
    this.S = stats(source)
    this.k = this.run.skills
    this.g = this.run.gear
    this.random = rng((source.seed + this.wave * 509) >>> 0)
    this.fxRandom = rng(1258 + source.wave)
    this.sound = sound
    this.effects = effects
    this.t = 0
    this.id = 0
    this.state = 'fight'
    this.p = {
      x: 640,
      y: 377,
      r: 16,
      hp: source.hp,
      iv: 0,
      dash: 0,
      dx: 0,
      dy: 0,
      walk: 0,
      moving: false,
      face: 1,
      aim: 0,
      swing: 0,
      spin: 0,
    }
    this.mob = []
    this.shots = []
    this.danger = []
    this.fx = []
    this.hazards = []
    this.loot = []
    this.events = []
    this.portals = []
    this.attackCd = 0
    this.combo = 0
    this.dashCd = 0
    this.ultCd = 2.5
    this.beeCd = 0.3
    this.orbitCd = 0
    this.burnCd = 0.25
    this.regenCd = 5
    this.zapCd = 1.6
    this.frostCd = 3
    this.starCd = 2
    this.ko = 0
    this.gold = 0
    this.shake = 0
    this.red = 0
    this.comboTime = 0
    this.chain = 0
    this.peak = 0
    this.vamp = 0
    this.vampCapacity = 0
    this.rootCd = 5.1
    this.rootIdx = 0
    this.boss = null
    this.eliteDown = false
    this.command = { x: 0, y: 0, point: null, auto: true }
    const [n, seconds, pool] = WAVES[this.wave - 1]
    this.count = n + (CRESTS[this.wave] ? 1 : 0)
    this.reward = 26 + Math.floor(this.wave * 1.15) + (CRESTS[this.wave] ? 13 : 0) + (this.g.mint || 0) * 8
    this.schedule = []
    let batch = max(5, Math.ceil(n / 9)),
      group = Math.ceil(n / batch)
    for (let i = 0; i < n; i++) {
      const kind = SPECIES[pool[Math.floor(this.random() * pool.length)]]
      const waveIndex = Math.floor(i / batch)
      const time = 0.1 + (seconds * waveIndex) / (group - 1) + (i % batch) * 0.105
      this.schedule.push({ time, kind })
    }
    if (CRESTS[this.wave])
      this.schedule.push({
        time: this.wave === 20 ? seconds * 0.38 : seconds * 0.51,
        kind: CRESTS[this.wave],
        elite: true,
      })
    // 成群的果实怪从同一侧进入。总经验和金币按关卡结算，额外怪物不改变升级曲线。
    const times =
      this.wave < 2
        ? []
        : this.wave < 6
          ? [0.42]
          : this.wave < 12
            ? [0.26, 0.76]
            : this.wave < 16
              ? [0.21, 0.6, 0.88]
              : [0.18, 0.53, 0.82]
    const pack = 7 + Math.floor(this.wave * 0.7)
    for (const frac of times) {
      this.schedule.push({ time: seconds * frac, kind: SWARMS[zoneOf(this.wave)], pack })
      this.count += pack
    }
    this.schedule.sort((a, b) => a.time - b.time)
    this.bossTime = this.schedule.find((s) => s.elite)?.time ?? 0
    this.next = 0
  }

  visual(type, x, y, life, extra = {}) {
    if (this.effects && this.fx.length < 490) this.fx.push({ type, x, y, life, total: life, ...extra })
  }
  particles(x, y, color, n = 5, force = 108) {
    if (!this.effects) return
    for (let i = 0; i < n; i++) {
      const a = this.fxRandom() * TAU,
        v = (0.31 + this.fxRandom()) * force
      this.visual('spark', x, y, 0.18 + this.fxRandom() * 0.28, {
        vx: cos(a) * v,
        vy: sin(a) * v - 22,
        color,
        r: 2 + this.fxRandom() * 4,
      })
    }
  }
  txt(x, y, str, color = '#ffffff', size = 18) {
    if (!this.effects) return
    this.visual('number', x + (this.fxRandom() - 0.5) * 20, y, 0.58, {
      str,
      color,
      size,
      vy: -52 - this.fxRandom() * 26,
    })
  }
  damageText(e, damage, crit, plain) {
    if (!this.effects || (this.fx.length > 335 && !crit && !e.elite)) return
    // 同一敌人在极短时间内的多段伤害合并，箭雨和灼伤不会盖住角色。
    let v = e.label
    if (v && this.t - v.start < 0.215 && v.life > 0) {
      v.damage += damage
      v.crit = v.crit || crit
      v.life = min(v.total, v.life + 0.043)
    } else {
      if (plain && this.t - e.burnText < 0.48) return
      if (plain) e.burnText = this.t
      v = {
        type: 'number',
        damage,
        crit,
        x: e.x + (this.fxRandom() - 0.5) * 21,
        y: e.y - e.r - (e.elite ? 17 : 7),
        start: this.t,
        vy: -54 - this.fxRandom() * 28,
        life: 0.56,
        total: 0.56,
      }
      e.label = v
      this.fx.push(v)
    }
    v.color = v.crit ? '#ffeb48' : plain ? '#ffcc80' : '#ffffef'
    v.size = v.crit ? 23 : e.elite ? 19 : 16
    v.str = String(v.damage) + (v.crit ? '!' : '')
  }
  closest(x, y, r = Infinity, exclude) {
    let best = null,
      bestD = Infinity
    for (const e of this.mob) {
      if (e.hp <= 0 || exclude?.has(e.id)) continue
      const d = (x - e.x) ** 2 + (y - e.y) ** 2
      if (d < bestD && d <= (r + e.r) ** 2) {
        bestD = d
        best = e
      }
    }
    return best
  }
  later(delay, type, data = {}) {
    this.events.push({ time: this.t + delay, type, ...data })
  }
  doEvents() {
    for (let i = this.events.length - 1; i >= 0; i--) {
      const ev = this.events[i]
      if (ev.time > this.t) continue
      this.events.splice(i, 1)
      if (ev.type === 'wave') this.barrage(ev.angle)
      else if (ev.type === 'fall') this.meteor(ev.radius, ev.damage)
      else if (ev.type === 'spin' && this.p.spin > 0) this.swirl()
      else if (ev.type === 'nova') this.blast(ev.x, ev.y, ev.radius, ev.damage, ev.color, ev.chill)
    }
  }
  spawn(entry) {
    const { kind, elite, pack } = entry
    if (pack) {
      const vertical = this.random() < 0.5
      const start = vertical ? this.p.x > 640 : this.p.y > 363
      const x = vertical
        ? start
          ? F.x + 49
          : F.right - 49
        : F.x + 140 + this.random() * (F.right - F.x - 280)
      const y = vertical
        ? F.y + 114 + this.random() * (F.bottom - F.y - 228)
        : start
          ? F.y + 49
          : F.bottom - 49
      this.portals.push({ x, y, kind, pack, vertical, sign: start ? 1 : -1, r: 32, life: 1.1, total: 1.1 })
      return
    }
    const r = MOB[kind].r
    const start = this.random() * 4
    let x, y
    for (let i = 0; i < 14; i++) {
      const side = (Math.floor(start) + i) % 4,
        t = this.random()
      const pad = r + 5 + this.random() * 23
      if (side % 2 === 0) {
        x = F.x + pad + t * (F.right - F.x - 2 * pad)
        y = side === 0 ? F.y + pad : F.bottom - pad
      } else {
        y = F.y + pad + t * (F.bottom - F.y - 2 * pad)
        x = side === 1 ? F.right - pad : F.x + pad
      }
      if (
        hypot(x - this.p.x, y - this.p.y) > (elite ? 325 : 205) &&
        !this.portals.some((a) => (a.x - x) ** 2 + (a.y - y) ** 2 < (r + 33) ** 2)
      )
        break
    }
    const duration = elite ? 1.28 : 0.72
    this.portals.push({ x, y, kind, elite, r, life: duration, total: duration })
    if (elite) this.sound('alert')
  }
  emergePack(o) {
    const width = Math.ceil(o.pack / 3)
    for (let i = 0; i < o.pack; i++) {
      const col = i % width,
        row = Math.floor(i / width)
      const lateral = (col - (width - 1) * 0.5) * 27 + (row % 2) * 9
      const depth = o.sign * ((1 - row) * 25 + (width * 0.5 - abs(col - width * 0.5)) * 3)
      this.emerge({
        kind: o.kind,
        x: o.x + (o.vertical ? depth : lateral),
        y: o.y + (o.vertical ? lateral : depth),
      })
    }
  }
  emerge({ kind, elite, x, y }) {
    const a = MOB[kind],
      n = this.wave - 1
    const hp = elite
      ? ELITE_HP[this.wave]
      : round(stageHealth(this.wave) * a.hp * (0.93 + this.random() * 0.14))
    const e = {
      kind,
      elite,
      burnText: -1,
      id: ++this.id,
      x,
      y,
      r: a.r,
      hp,
      maxhp: hp,
      v: (72 + n * 4.16) * a.v * (0.92 + this.random() * 0.15),
      hit: round((11 + n * 1.13) * a.hit),
      born: this.t,
      seed: this.random() * 8,
      cd: kind === 'treant' ? 0.58 : (elite ? 0.62 : 0.75) + this.random() * 0.86,
      barkUntil: 0,
      flash: 0,
      slow: 0,
      ice: 0,
      fire: 0,
      burn: 0,
      attack: 0,
      charge: 0,
      wind: 0,
      vx: 0,
      vy: 0,
      special: 0,
      phase: 0,
      face: 1,
      orb: 0,
    }
    this.mob.push(e)
    if (elite) this.boss = e
    this.visual('pop', x, y, 0.32, { radius: a.r * 1.7, color: '#ffefaf' })
  }
  heal(amount, quiet = false) {
    const p = this.p,
      actual = min(this.S.hp - p.hp, amount)
    if (actual <= 0) return
    p.hp += actual
    if (!quiet) this.txt(p.x, p.y - 34, '+' + actual, '#84ff82', 21)
  }
  drop(e, n, food = false) {
    if (n > 0) this.loot.push({ x: e.x, y: e.y, life: 0, mag: 0, food, n })
  }
  kill(e) {
    this.ko++
    if (e.elite) this.eliteDown = true
    this.chain = this.comboTime > 0 ? this.chain + 1 : 1
    this.comboTime = 1.75
    this.peak = max(this.chain, this.peak)
    this.particles(e.x, e.y - 6, MOB[e.kind].color, e.elite ? 30 : 7, e.elite ? 260 : 115)
    if (e.elite) {
      this.visual('boom', e.x, e.y, 0.64, { color: '#ffd353', radius: 189 })
      this.particles(e.x, e.y, '#fff697', 24, 245)
      this.visual('laurels', e.x, e.y, 1.12, { color: '#ffd83b' })
    }
    const coins =
      Math.floor((this.reward * this.ko) / this.count) -
      Math.floor((this.reward * (this.ko - 1)) / this.count)
    this.drop(e, coins)
    if (this.ko % 39 === 0 && this.ko < this.count) this.drop(e, round(this.S.hp * 0.08), true)
    if (this.k.drain && this.ko % 8 === 0) this.heal(4 * this.k.drain)
    if (this.g.mine && this.ko % 5 === 0)
      this.later(0.12, 'nova', {
        x: e.x,
        y: e.y,
        radius: 98 + this.g.mine * 13,
        damage: this.S.potency * this.g.mine * 1.55,
        color: '#ffb142',
      })
    this.sound(e.elite ? 'smash' : 'pop')
  }
  hurt(e, raw, { a = 0, knock = 0, primary = false, cold = 0, plain = false } = {}) {
    if (!e || e.hp <= 0) return
    const crit = !plain && this.random() < this.S.crit
    let damage = max(1, round(raw * (crit ? 2 : 1) * (e.elite && !plain ? 1 + 0.28 * (this.k.fury || 0) : 1)))
    if (e.barkUntil > this.t) damage = max(1, round(damage * 0.3))
    this.run.damage += min(damage, e.hp)
    e.hp -= damage
    e.flash = e.elite ? 0.052 : 0.084
    if (knock && !e.elite && e.charge <= 0) {
      e.vx += cos(a) * knock
      e.vy += sin(a) * knock
    }
    if (cold) e.slow = max(e.slow, cold)
    if (primary && this.k.blaze) {
      e.burn += raw * this.k.blaze * 0.3
      e.fire = 1.01
    }
    this.damageText(e, damage, crit, plain)
    if (this.S.steal && !plain) {
      const amount = min(this.vampCapacity, min(damage, e.hp + damage) * this.S.steal)
      this.vampCapacity -= amount
      this.vamp += amount
      if (this.vamp >= 1) {
        this.heal(Math.floor(this.vamp), true)
        this.vamp %= 1
      }
    }
    if (e.hp <= 0) this.kill(e)
  }
  pain(raw, x, y) {
    const p = this.p
    if (p.iv > 0 || p.hp <= 0) return
    if (this.random() < this.S.dodge) {
      p.iv = 0.42
      this.txt(p.x, p.y - 32, '闪避', '#baffcf', 20)
      return
    }
    const hit = max(1, round(raw * (1 - this.S.resist) * (p.spin > 0 ? 0.3 : 1)))
    p.hp = max(0, p.hp - hit)
    p.iv = 0.63
    this.red = 0.28
    this.shake = 5.7
    this.txt(p.x, p.y - 37, '−' + hit, '#ff837e', 26)
    this.sound('pain')
    this.particles(p.x, p.y, '#fff2bf', 6, 140)
    if (this.k.cactus && p.hp > 0) this.blast(p.x, p.y, 155, this.S.potency * 1.15 * this.k.cactus, '#aee047')
  }
  dash() {
    const p = this.p,
      u = this.command
    if (this.state !== 'fight' || this.dashCd > 0 || p.hp <= 0) return false
    const a =
      u.x || u.y
        ? atan2(u.y, u.x)
        : u.point
          ? atan2(u.point.y - p.y, u.point.x - p.x)
          : u.cursor && d2(u.cursor, p) > 144
            ? atan2(u.cursor.y - p.y, u.cursor.x - p.x)
            : p.aim
    p.dash = 0.15
    p.iv = max(p.iv, 0.34)
    p.dx = cos(a)
    p.dy = sin(a)
    this.dashCd = this.S.dash
    if (this.k.trap)
      this.later(0.32, 'nova', {
        x: p.x,
        y: p.y,
        radius: 128,
        damage: this.S.potency * 2.1 * this.k.trap,
        color: '#ff985c',
      })
    this.sound('dash')
    return true
  }
  move(dt) {
    const p = this.p,
      u = this.command
    p.iv -= dt
    p.spin -= dt
    p.swing -= dt
    this.dashCd = max(0, this.dashCd - dt)
    this.ultCd = max(0, this.ultCd - dt)
    let dx = u.x,
      dy = u.y
    let v = this.S.speed
    if (dx || dy) u.point = null
    else if (u.point) {
      dx = u.point.x - p.x
      dy = u.point.y - p.y
      const dist = hypot(dx, dy)
      if (dist < 3) {
        dx = dy = 0
        u.point = null
      } else v = min(v, dist / dt)
    }
    if (p.dash > 0) {
      p.dash -= dt
      dx = p.dx
      dy = p.dy
      v = 850
      this.visual('ghost', p.x, p.y, 0.18, { face: p.face })
    }
    const mag = hypot(dx, dy) || 1
    p.moving = !!(dx || dy)
    if (p.moving) p.walk += dt * (p.dash > 0 ? 21 : 13)
    usable(p, p.x + (dx * v * dt) / mag, p.y + (dy * v * dt) / mag, 2)
    if (abs(dx) > 0.02) p.face = Math.sign(dx)
  }
  blast(x, y, radius, damage, color, cold = 0, primary = false) {
    this.visual('boom', x, y, 0.32, { radius, color })
    this.particles(x, y, color, 6, radius * 1.7)
    for (const e of this.mob) {
      if (e.hp > 0 && within(e, x, y, radius))
        this.hurt(e, damage, { primary, cold, a: atan2(e.y - y, e.x - x), knock: 66 })
    }
  }
  shoot(x, y, a, kind, speed, range, damage, pierce = 1, r = 5, group = null) {
    this.shots.push({
      x,
      y,
      a,
      kind,
      vx: cos(a) * speed,
      vy: sin(a) * speed,
      life: range / speed,
      damage,
      pierce,
      r,
      hit: new Set(),
      group,
    })
  }
  swipe(a, full) {
    const p = this.p,
      S = this.S
    const r = S.range * (full ? 1.13 : 1)
    const half = full ? Math.PI : 1.54
    this.visual('arc', p.x, p.y, 0.245, {
      a,
      half,
      radius: r,
      color: this.g.sword
        ? ['', '#ffc858', '#ff9335', '#ff6631'][this.g.sword]
        : full
          ? '#ffae27'
          : '#ffed9f',
      flip: this.combo % 2 === 0,
    })
    const ca = cos(a),
      sa = sin(a)
    for (const e of this.mob) {
      if (e.hp <= 0) continue
      const x = e.x - p.x,
        y = e.y - p.y,
        d = x * x + y * y
      if (d > (r + e.r) ** 2 || (!full && x * ca + y * sa < -e.r * 0.6)) continue
      this.hurt(e, S.dmg * (full ? 1.32 : 1), { primary: true, a: atan2(y, x), knock: full ? 260 : 148 })
    }
    const group = new Set()
    if (full && this.k.edge)
      for (let i = 0; i < 10; i++)
        this.shoot(p.x, p.y, a + (i * TAU) / 10, 'edge', 488, 370, S.dmg * 0.58 * this.k.edge, 6, 12, group)
    this.sound(full ? 'slice2' : 'slice')
  }
  autoAttack(dt) {
    // 保留不到一帧的余量，高攻速时仍按面板显示的平均频率攻击。
    this.attackCd -= dt
    if (this.attackCd > 1e-8) return
    const p = this.p,
      S = this.S
    const target = this.closest(p.x, p.y, S.range)
    if (!target) {
      this.attackCd = 0
      return
    }
    const a = atan2(target.y - p.y, target.x - p.x)
    p.aim = a
    p.swing = 0.205
    p.face = cos(a) < 0 ? -1 : 1
    this.combo++
    this.attackCd += S.cd
    if (this.role === 'blade') this.swipe(a, this.combo % 3 === 0)
    else if (this.role === 'bow') {
      const fire = (offset, factor) =>
        this.shoot(p.x, p.y, a + offset, 'arrow', 890, S.range + 48, S.dmg * factor, 1 + (this.k.pin || 0), 6)
      fire(0, 1)
      if (this.combo % 4 === 0) for (const off of [-0.38, -0.19, 0.19, 0.38]) fire(off, 0.78)
      for (let i = 0; i < (this.k.ranger || 0); i++)
        fire((i === 1 ? -0.098 : i === 2 ? 0.245 : 0.098) * (this.combo % 2 ? 1 : -1), 0.6)
      this.sound('arrow')
    } else {
      this.shoot(p.x, p.y, a, 'orb', 593, S.range + 20, S.dmg, 1, 12)
      this.sound('magic')
    }
  }
  swirl() {
    const p = this.p
    this.visual('arc', p.x, p.y, 0.26, {
      a: this.t * 13,
      half: Math.PI,
      radius: this.S.range * 1.24,
      color: '#ff8a1f',
    })
    for (const e of this.mob) if (within(e, p.x, p.y, this.S.range * 1.24)) this.hurt(e, this.S.dmg * 0.94)
  }
  barrage(offset) {
    const p = this.p,
      enemy = this.closest(p.x, p.y, 610)
    const a = enemy ? atan2(enemy.y - p.y, enemy.x - p.x) : offset
    const group = new Set()
    for (let i = 0; i < 22; i++)
      this.shoot(p.x, p.y, a + (i * TAU) / 22, 'rain', 695, 730, this.S.dmg * 1.55, 5, 8, group)
    this.sound('arrow')
  }
  meteor(radius, damage) {
    let target = this.boss?.hp > 0 ? this.boss : this.closest(this.p.x, this.p.y)
    if (!target) return
    const x = target.x,
      y = target.y
    this.visual('fall', x, y, 0.32, { radius, color: '#ffd55a' })
    this.later(0.32, 'nova', { x, y, radius, damage, color: '#ffae45', chill: 0.48 })
  }
  ult(manual = true) {
    if (this.state !== 'fight' || this.ultCd > 0 || this.p.hp <= 0) return false
    const p = this.p
    const reach = this.role === 'blade' ? this.S.range * 1.22 : 635
    if (!this.closest(p.x, p.y, reach)) return false
    if (
      !manual &&
      !this.mob.some((e) => e.elite && e.hp > 0 && within(e, p.x, p.y, reach)) &&
      this.mob.filter((e) => e.hp > 0 && within(e, p.x, p.y, reach)).length < 3 &&
      this.next < this.schedule.length
    )
      return false
    this.ultCd = this.S.ult
    this.sound('ult')
    this.visual('title', p.x, p.y - 48, 0.95, { str: this.base.move, color: this.base.color })
    this.visual('pop', p.x, p.y, 0.43, { radius: 133, color: '#ffef74' })
    if (this.role === 'blade') {
      p.spin = 2.26
      for (let i = 0; i < 10; i++) this.later(i * 0.235, 'spin')
    } else if (this.role === 'bow') {
      for (let i = 0; i < 3; i++) this.later(i * 0.22, 'wave', { angle: i * 0.08 })
    } else {
      for (let i = 0; i < 6; i++)
        this.later(i * 0.32, 'fall', { radius: max(125, this.S.blast * 1.23), damage: this.S.dmg * 1.68 })
    }
    return true
  }
  abilities(dt) {
    const p = this.p,
      k = this.k,
      S = this.S
    if (this.command.auto && this.ultCd <= 0) this.ult(false)
    if (S.regen && (this.regenCd -= dt) <= 0) {
      this.heal(round(S.hp * S.regen))
      this.regenCd += 5
    }
    if (S.bees && (this.beeCd -= dt) <= 0) {
      for (let i = 0; i < S.bees; i++) {
        const { x, y } = satellite(p, i, S.bees, this.t, true)
        const e = this.closest(x, y, 445)
        if (e) this.shoot(x, y, atan2(e.y - y, e.x - x), 'honey', 520, 485, S.potency * 0.58, 1, 7)
      }
      this.beeCd += 0.72
    }
    if (S.stars && (this.orbitCd -= dt) <= 0) {
      for (let i = 0; i < S.stars; i++) {
        const { x, y } = satellite(p, i, S.stars, this.t)
        for (const e of this.mob) {
          if (e.hp > 0 && e.orb <= 0 && within(e, x, y, 19)) {
            this.hurt(e, S.potency * 0.82, { knock: 55, a: atan2(e.y - p.y, e.x - p.x) })
            e.orb = 0.23
            this.particles(x, y, '#fff06d', 3, 70)
          }
        }
      }
      this.orbitCd += 0.05
    }
    if (k.frost && (this.frostCd -= dt) <= 0) {
      const radius = 145 + 38 * k.frost
      if (this.closest(p.x, p.y, radius)) {
        this.blast(p.x, p.y, radius, S.potency * 0.8 * k.frost, '#9afaff', 2)
        for (const e of this.mob) if (within(e, p.x, p.y, radius)) e.ice = e.elite ? 0.25 : 1.35
        this.frostCd += 6
      } else this.frostCd = 0.12
    }
    if (k.rocket && (this.starCd -= dt) <= 0) {
      if (this.mob.length) {
        for (let i = 0; i < k.rocket; i++)
          this.later(i * 0.29, 'fall', { radius: 113, damage: S.potency * 1.78 })
        this.starCd += 4
      } else this.starCd = 0.12
    }
    if (k.storm && (this.zapCd -= dt) <= 0) {
      let end = p
      const hit = new Set()
      for (let j = 0; j < 1 + 2 * k.storm; j++) {
        const e = this.closest(end.x, end.y, j === 0 ? 405 : 300, hit)
        if (!e) break
        hit.add(e.id)
        this.visual('bolt', end.x, end.y, 0.24, { ex: e.x, ey: e.y })
        this.hurt(e, S.potency * (0.75 + 0.45 * k.storm), { cold: 0.5 })
        end = e
      }
      this.zapCd = hit.size ? 3 : 0.12
    }
    if (k.blaze && (this.burnCd -= dt) <= 0) {
      this.burnCd += 0.25
      for (const e of this.mob)
        if (e.hp > 0 && e.fire > 0 && e.burn > 0) {
          const dot = Math.max(1, Math.round(e.burn / Math.ceil(e.fire * 4)))
          e.burn = max(0, e.burn - dot)
          this.hurt(e, dot, { plain: true })
        }
    }
  }
  orbHit(b) {
    this.blast(b.x, b.y, this.S.blast, b.damage, '#be8aff', 1.18, true)
    if (this.k.double)
      this.later(0.245, 'nova', {
        x: b.x,
        y: b.y,
        radius: this.S.blast * 0.97,
        damage: b.damage * 0.45 * this.k.double,
        color: '#81d7ff',
        chill: 1,
      })
    this.sound('boom')
  }
  bullets(dt) {
    for (const b of this.shots) {
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.life -= dt
      for (const e of this.mob) {
        if (e.hp <= 0 || b.hit.has(e.id) || !within(e, b.x, b.y, b.r)) continue
        b.hit.add(e.id)
        if (b.kind === 'orb') {
          this.orbHit(b)
          b.pierce = 0
        } else {
          const factor = b.group?.has(e.id) ? 0.12 : 1
          b.group?.add(e.id)
          this.hurt(e, b.damage * factor, {
            a: b.a,
            knock: b.kind === 'rain' ? 120 : 52,
            primary: b.kind === 'arrow',
          })
          this.particles(b.x, b.y, b.kind === 'rain' ? '#75ffe4' : '#fff4cc', 3, 67)
          b.pierce--
        }
        if (b.pierce <= 0) {
          b.life = 0
          break
        }
      }
      if (b.kind === 'orb' && b.pierce && b.life <= 0) this.orbHit(b)
      if (b.x < 0 || b.y < 30 || b.x > 1280 || b.y > 690) b.life = 0
    }
    this.shots = this.shots.filter(alive)
  }
  enemyBall(e, a, v, large = false) {
    const m = large ? 10 : 7
    this.danger.push({
      x: e.x + cos(a) * e.r * 0.7,
      y: e.y + sin(a) * e.r * 0.7,
      r: m,
      life: 6,
      vx: v * cos(a),
      vy: v * sin(a),
      hit: round(e.hit * (e.elite ? 0.78 : 0.88)),
      kind: e.kind,
    })
  }
  ring(e, num, offset, v) {
    for (let i = 0; i < num; i++) this.enemyBall(e, offset + (i * TAU) / num, v, true)
  }
  warning(x, y, r, e, delay, splash = 0) {
    this.hazards.push({
      x: clamp(x, F.x, F.right),
      y: clamp(y, F.y, F.bottom),
      r,
      hit: e.hit,
      delay,
      total: delay,
      life: delay + 0.18 + splash,
      splash,
      kind: e.kind,
    })
  }
  startDash(e, a, len, warning, duration) {
    e.ax = e.x
    e.ay = e.y
    const c = cos(a),
      s = sin(a)
    len = min(
      len,
      c > 0 ? (F.right - e.r - e.x) / c : c < 0 ? (F.x + e.r - e.x) / c : Infinity,
      s > 0 ? (F.bottom - e.r - e.y) / s : s < 0 ? (F.y + e.r - e.y) / s : Infinity
    )
    e.tx = e.x + len * c
    e.ty = e.y + len * s
    e.wind = warning
    e.duration = duration
    e.charge = 0
  }
  bossAI(e, d, a) {
    const p = this.p
    let stop = 0
    if (e.kind === 'queen') stop = 142
    if (e.kind === 'fungus') stop = 127
    if (e.kind === 'treant') stop = 98
    if (e.hp <= e.maxhp * 0.5 && e.phase === 0) {
      e.phase = 1
      e.cd = 0.9
      if (e.kind === 'treant') {
        // 半血时树皮短暂硬化。先反击一圈种子，地面留出红圈，再预告冲锋。
        e.barkUntil = this.t + 2.4
        e.cd = 1.58
        e.special = 2
        this.ring(e, 11, a + Math.PI / 11, 171)
        this.warning(p.x, p.y, 98, e, 1.28, 0.24)
      }
      this.visual('title', e.x, e.y - 82, 1, {
        str: e.kind === 'treant' ? '树皮硬化！' : '狂暴！',
        color: '#ff8149',
      })
      this.particles(e.x, e.y, '#ffd542', 18, 180)
      this.sound('alert')
    }
    if (e.cd <= 0 && this.t - e.born > 0.6) {
      const phase = e.phase
      const n = e.special++
      if (e.kind === 'scarab') {
        if (n % 3 === 2) this.ring(e, 8 + phase * 2, a, 154)
        else this.startDash(e, a, min(d + 170, 565), 0.94, 0.67)
        e.cd = 3.45 - 0.5 * phase
      } else if (e.kind === 'queen') {
        if (n % 2 === 0) this.ring(e, 11 + phase * 3, a + 0.08, 176)
        else for (let j = -2 - phase; j <= 2 + phase; j++) this.enemyBall(e, a + j * 0.235, 242, true)
        e.cd = 2.68 - 0.48 * phase
      } else if (e.kind === 'fungus') {
        for (let i = 0; i < 4 + phase * 2; i++) {
          const theta = a + i * 2.4,
            rad = i === 0 ? 0 : 130 + this.random() * 145
          this.warning(
            p.x + rad * cos(theta),
            p.y + rad * sin(theta),
            64 + 6 * phase,
            e,
            1.23 + i * 0.12,
            1.75
          )
        }
        if (n % 2 === 1) this.ring(e, 10, a, 178)
        e.cd = 3.83 - 0.49 * phase
      } else {
        // 树王的三段循环依次为种子、树根与冲撞。半血后预警时间不变。
        switch (n % 3) {
          case 0:
            this.ring(e, 13 + phase * 4, a, 180 + phase * 17)
            if (phase) for (let i = -1; i <= 1; i++) this.enemyBall(e, a + i * 0.3, 260, true)
            break
          case 1:
            for (let i = -2 - phase; i <= 2 + phase; i++) {
              this.warning(
                p.x + 121 * i * cos(a + 1.15),
                p.y + 121 * i * sin(a + 1.15),
                73,
                e,
                1.12 + abs(i) * 0.14,
                0.45
              )
            }
            this.warning(e.x, e.y, 160, e, 1.5)
            break
          case 2:
            this.startDash(e, a, min(630, d + 165), 0.99, 0.75)
            if (phase) this.ring(e, 10, a, 154)
        }
        e.cd = 2.95 - 0.55 * phase
      }
    }
    return stop
  }
  stepMonster(e, dt) {
    if (e.hp <= 0) return
    const p = this.p
    e.flash -= dt
    e.fire -= dt
    if (e.fire <= 0) e.burn = 0
    e.slow -= dt
    e.ice -= dt
    e.orb -= dt
    const dx = p.x - e.x,
      dy = p.y - e.y,
      d = hypot(dx, dy) || 0.01
    const a = atan2(dy, dx)
    e.face = dx > 0 ? 1 : -1
    if (e.ice > 0) return
    e.cd -= dt
    if (e.wind > 0) {
      e.wind -= dt
      if (e.wind <= 0) e.charge = e.duration
    } else if (e.charge > 0) {
      e.charge -= dt
      const q = clamp(1 - e.charge / e.duration, 0, 1)
      e.x = e.ax + (e.tx - e.ax) * q
      e.y = e.ay + (e.ty - e.ay) * q
      if (this.effects && this.fxRandom() < 0.5) this.particles(e.x, e.y, '#ffedb2', 1, 50)
    } else {
      let speed = e.v * (e.slow > 0 ? (e.elite ? 0.8 : 0.55) : 1),
        side = 0
      if (e.elite) {
        const stop = this.bossAI(e, d, a)
        if (d < stop) speed = 0
        if (e.phase) speed *= 1.3
        if (e.kind === 'queen' && d < 295) side = sin(this.t * 1.5) * 62
      } else if (e.kind === 'cap' || e.kind === 'moth') {
        const moth = e.kind === 'moth'
        if (d < 234) speed = 0
        if (moth) side = sin(e.seed + this.t * 2.12) * 61
        if (e.cd <= 0 && d < 501) {
          const n = moth ? 1 : 0
          for (let j = -n; j <= n; j++) this.enemyBall(e, a + j * 0.32, moth ? 205 : 177)
          e.cd = (moth ? 3.5 : 2.9) + this.random()
          e.attack = 0.28
        }
      } else if (e.kind === 'boar') {
        if (e.cd <= 0 && d < 420 && d > 102) {
          this.startDash(e, a, min(d + 72, 360), 0.76, 0.49)
          e.cd = 4 + this.random()
        }
      } else if (e.kind === 'bee') side = sin(e.seed + this.t * 5.3) * 55
      if (e.wind > 0) speed = 0
      // 远程怪在只剩少量敌人时靠近，近战可以直接收尾。
      if (speed === 0 && e.wind <= 0 && this.next === this.schedule.length && this.mob.length <= 4 && d > 103)
        speed = e.v * 0.7
      const drag = pow(0.015, dt * 2)
      e.vx *= drag
      e.vy *= drag
      usable(
        e,
        e.x + ((dx * speed - dy * side) / d + e.vx) * dt,
        e.y + ((dy * speed + dx * side) / d + e.vy) * dt,
        e.r * 0.6
      )
      e.attack -= dt
    }
    if (this.t - e.born > 0.28 && within(e, p.x, p.y, p.r - 2)) {
      this.pain(e.hit, p.x, p.y)
      if (!e.elite && e.charge <= 0 && e.wind <= 0) {
        e.vx = (-dx / d) * 127
        e.vy = (-dy / d) * 127
      }
    }
  }
  separate() {
    const items = this.mob
    for (let i = 0; i < items.length; i++) {
      const a = items[i]
      if (a.hp <= 0 || a.charge > 0 || a.wind > 0) continue
      for (let j = i + 1; j < items.length; j++) {
        const b = items[j]
        const x = b.x - a.x,
          y = b.y - a.y,
          limit = (a.r + b.r) * 0.89
        if (abs(x) >= limit || abs(y) >= limit || b.hp <= 0 || b.charge > 0 || b.wind > 0) continue
        const dd = x * x + y * y
        if (dd < limit * limit && dd > 1e-5) {
          const scale = (limit / Math.sqrt(dd) - 1) * 0.285
          const va = a.elite ? 0 : b.elite ? 1.82 : 1,
            vb = b.elite ? 0 : a.elite ? 1.82 : 1
          a.x -= x * scale * va
          a.y -= y * scale * va
          b.x += x * scale * vb
          b.y += y * scale * vb
        }
      }
      usable(a, a.x, a.y, a.r * 0.58)
    }
  }
  threats(dt) {
    const p = this.p
    // 荆棘从地底冒出，留出足够的红圈预警，3 倍速下也有躲避窗口。
    if (this.wave >= 4 && this.next < this.schedule.length && (this.rootCd -= dt) <= 0) {
      this.rootCd = 5.7 - this.wave * 0.117
      const thorns = { kind: 'roots', hit: round(10 + this.wave * 1.55) }
      const number = this.wave >= 16 ? 3 : this.wave >= 9 ? 2 : 1
      for (let i = 0; i < number; i++) {
        const theta = this.rootIdx * 2.04 + i * 2.81,
          offset = i === 0 ? 0 : 166
        this.warning(
          p.x + offset * cos(theta),
          p.y + offset * sin(theta),
          65 + this.wave * 0.9,
          thorns,
          1.48 + i * 0.18,
          this.wave < 6 ? 0.76 : 1.37
        )
      }
      this.rootIdx++
    }
    for (const b of this.danger) {
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.life -= dt
      if (b.x < 24 || b.y < 72 || b.x > 1256 || b.y > 660) b.life = 0
      if (within(b, p.x, p.y, p.r - 2)) {
        b.life = 0
        this.pain(b.hit, b.x, b.y)
      }
    }
    for (const h of this.hazards) {
      h.delay -= dt
      h.life -= dt
      if (h.delay <= 0) {
        if (h.delay > -dt) {
          this.visual('boom', h.x, h.y, 0.29, { radius: h.r, color: '#ff593a' })
          this.particles(h.x, h.y, '#ffda8d', 9, 124)
          this.sound('smash')
        }
        if (within(h, p.x, p.y, p.r - 4))
          this.pain(h.delay < -0.19 ? round(h.hit * (h.kind === 'roots' ? 0.54 : 0.42)) : h.hit, h.x, h.y)
      }
    }
    this.hazards = this.hazards.filter(alive)
    this.danger = this.danger.filter(alive)
  }
  collect(dt, sweep = false) {
    const p = this.p
    for (const b of this.loot) {
      b.life += dt
      const dx = p.x - b.x,
        dy = p.y - b.y,
        d = hypot(dx, dy)
      if (sweep || d < 29) {
        if (b.food) this.heal(b.n)
        else {
          this.run.coins += b.n
          this.gold += b.n
          this.sound('coin')
        }
        b.life = -1
      } else if (d < 174 || b.mag > 0 || (!b.food && b.life > 2.4)) {
        b.mag = min(1060, b.mag + 1230 * dt)
        b.x += (dx / d) * b.mag * dt
        b.y += (dy / d) * b.mag * dt
      }
    }
    this.loot = this.loot.filter(alive)
  }
  transient(dt) {
    this.shake = max(0, this.shake - dt * 30)
    this.red = max(0, this.red - dt)
    this.comboTime -= dt
    if (!this.effects) return
    for (const v of this.fx) {
      v.life -= dt
      if (v.vx) v.x += v.vx * dt
      if (v.vy) v.y += v.vy * dt
      if (v.type === 'spark') v.vy += 287 * dt
    }
    this.fx = this.fx.filter(alive)
  }
  end(win) {
    if (this.state !== 'fight') return
    const r = this.run
    if (win) {
      this.collect(0, true)
      r.coins += this.reward - this.gold
      this.gold = this.reward
      if (this.eliteDown) r.elite++
    }
    r.earned += this.gold
    r.kills += this.ko
    r.hp = this.p.hp
    r.time += this.t
    if (win) {
      // 结算由动画时钟驱动，停止生成敌人和伤害判定。
      if (this.wave === 20) {
        for (const enemy of this.mob) if (enemy.hp > 0) this.particles(enemy.x, enemy.y, '#ffeda1', 4)
        this.mob.length = 0
      }
      this.danger.length = this.portals.length = this.shots.length = this.hazards.length = 0
      this.red = 0
      this.shake = 0
      this.visual('pop', this.p.x, this.p.y, 0.52, { color: '#fff3ad', radius: 160 })
      this.particles(this.p.x, this.p.y, '#ffed5d', 22, 176)
    }
    this.state = !win ? 'defeat' : this.wave === 20 ? 'victory' : 'camp'
    if (this.state === 'camp') camp(r, this.gold)
    this.sound(this.state)
  }
  step(dt = STEP) {
    if (this.state !== 'fight') return
    this.t += dt
    this.transient(dt)
    if (this.g.fang) this.vampCapacity = min(this.g.fang * 2, this.vampCapacity + 2 * this.g.fang * dt)
    while (this.next < this.schedule.length && this.schedule[this.next].time <= this.t)
      this.spawn(this.schedule[this.next++])
    for (const a of this.portals) {
      a.life -= dt
      if (a.life <= 0) {
        if (a.pack) this.emergePack(a)
        else this.emerge(a)
      }
    }
    this.portals = this.portals.filter(alive)
    this.move(dt)
    this.doEvents()
    this.autoAttack(dt)
    this.abilities(dt)
    this.bullets(dt)
    if (this.wave === 20 && this.eliteDown) {
      this.end(true)
      return
    }
    for (const e of this.mob) this.stepMonster(e, dt)
    this.separate()
    this.threats(dt)
    this.mob = this.mob.filter((e) => e.hp > 0)
    if (this.p.hp <= 0) {
      this.end(false)
      return
    }
    this.collect(dt)
    if (!this.mob.length && this.next === this.schedule.length && !this.portals.length) this.end(true)
  }
}
