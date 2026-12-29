import { W, H, FIGHTERS, MODES, STAGES, TYPES, PICK, armor, MAX_P, MAX_B, clamp, TAU } from './data.js'
import { formation } from './formations.js'
import { makeBoss, tickBoss, hurtBoss, bossContact } from './boss.js'
const { hypot, min, max, abs, sin, cos, PI, atan2 } = Math
const clean = (a) => {
  let n = 0
  for (let i = 0; i < a.length; i++) {
    if (!a[i].dead) a[n++] = a[i]
  }
  a.length = n
}
export const coreRadius = 4.2
export class Battle {
  constructor(run, events = null) {
    this.run = { ...run, mods: run.mods.slice() }
    this.mode = MODES[run.mode]
    this.jet = FIGHTERS[run.jet]
    this.stage = run.stage
    this.spec = STAGES[this.stage]
    this.origin = { ...run }
    this.seed = run.seed + 113 * run.stage
    this.maxHp = armor(run)
    this.events = events
    this.elapsed = 0
    this.distance = 0
    this.script = formation(this.stage)
    this.index = 0
    this.serial = 0
    this.status = 'fight'
    this.finish = 0
    this.foes = []
    this.bullets = []
    this.shots = []
    this.items = []
    this.hazards = []
    this.boss = null
    this.chain = 0
    this.life = 0
    this.maxChain = 0
    this.pickCount = 0
    this.kills = 0
    this.warning = 0
    this.banner = ''
    this.bannerFor = 0
    this.grazeFlash = 0
    this.shake = 0
    this.hit = 0
    this.bomb = 0
    this.cool = 0
    this.over = 0
    this.overMax = this.has('over') ? 8 : 5
    this.cleared = 0
    this.used = 0
    this.raid = 8.5
    this.pass = 0
    this.p = {
      x: W / 2,
      y: H - 115,
      inv: 2,
      fire: 0,
      missile: 0,
      wing: 0,
      bank: 0,
      focus: false,
      seq: 0,
    }
    this.cargo = null
    this.cargoSent = false
    this.intercept = false
    this.arcDelay = 0
  }
  rng() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  has(k) {
    return this.run.mods.includes(k)
  }
  fx(...args) {
    this.events?.(...args)
  }
  sound(k) {
    if (this.events) this.events('sound', k)
  }
  score(n) {
    const value = Math.round(n * this.mode.score)
    this.run.score += value
    return value
  }
  aim(x, y) {
    return atan2(this.p.x - x, this.p.y - y)
  }
  red(x, y, ang, speed, style = 0) {
    if (
      this.cool > 0 ||
      y < 0 ||
      y > H - 10 ||
      x < -10 ||
      x > W + 10 ||
      hypot(this.p.x - x, this.p.y - y) < 62
    )
      return
    const sp = speed * this.mode.pace
    this.bullets.push({
      x,
      y,
      vx: sp * sin(ang),
      vy: sp * cos(ang),
      ang,
      style,
      r: [6.1, 6.5, 5.6][style],
      grazed: false,
    })
  }
  fan(x, y, theta, n, span, speed, k = 0) {
    for (let i = 0; i < n; i++)
      this.red(x, y, theta + ((i - (n - 1) / 2) * span) / max(n - 1, 1), speed, k)
  }
  line(x, y, warn = 0.86, hold = 0.4, r = 16, turret = false) {
    if (this.cool > 0) return
    const hp = turret ? 120 + this.stage * 47 : 0
    this.hazards.push({
      x,
      y: turret ? 64 : y,
      r,
      t: -warn,
      warn,
      hold,
      kind: 'line',
      turret,
      hp,
      hpMax: hp,
      fx: 0,
    })
    this.sound('beep')
  }
  zone(x, y, r, warn = 1) {
    if (this.cool > 0) return
    this.hazards.push({ x, y, r, t: -warn, warn, hold: 0.32, kind: 'zone' })
    this.sound('beep')
  }
  gain(n) {
    if (this.over > 0 || this.status !== 'fight') return
    let r = this.run
    r.charge += n * (this.has('charge') ? 1.55 : 1)
    if (r.charge >= 100) {
      r.charge = 0
      this.over = this.overMax
      this.arcDelay = 0
      this.sound('ult')
      this.fx('pulse', this.p.x, this.p.y, 138, '#ffc34f')
      this.fx('text', this.p.x, this.p.y - 55, '雷电超载', '#ffe87a')
    }
  }
  // 沿敌机编队跳跃，最多命中三架。首领战集中攻击核心，不依赖装配的机体。
  discharge(dt) {
    if (this.over <= 0 || this.status !== 'fight') return
    this.arcDelay -= dt
    if (this.arcDelay > 0) return
    let origin = this.p
    const jump = (e) => {
      this.fx('arc', origin.x, origin.y, e.x, e.y)
      this.fx('spark', e.x, e.y, '#b8fcff', 10)
      origin = e
    }
    const b = this.boss
    if (b && b.t > 1.75 && b.hp > 0) {
      jump(b)
      hurtBoss(this, b, b, 45 + this.stage * 5)
    } else {
      let struck = []
      while (struck.length < 3) {
        let nearest = null,
          best = struck.length ? 255 : 880
        for (let e of this.foes) {
          if (e.dead || e.y < 20 || e.y > H - 10 || e.x < 12 || e.x > W - 12 || struck.includes(e))
            continue
          let d = hypot(e.x - origin.x, e.y - origin.y)
          if (d < best) {
            nearest = e
            best = d
          }
        }
        if (!nearest) break
        jump(nearest)
        struck.push(nearest)
        this.hurt(nearest, 19 + this.stage * 3)
      }
    }
    if (origin !== this.p) {
      this.arcDelay = 1.23
      this.sound('graze')
    } else this.arcDelay = 0.08
  }
  drop(x, y, id) {
    this.items.push({
      x: clamp(x, 26, W - 26),
      y: max(30, y),
      id,
      t: 0,
      phase: this.rng() * TAU,
      seek: false,
    })
  }
  // 金色运输艇只提供奖励，漏掉不影响关卡。运输艇和勋章随本关重试一起重置。
  convoy(dt) {
    if (!this.cargoSent && this.elapsed > 15.2 + this.stage * 1.74 && !this.warning) {
      this.cargoSent = true
      const hp = 390 + this.stage * 106,
        dir = this.stage % 2 ? -1 : 1
      this.cargo = { id: ++this.serial, dir, age: 0, x: 320 - dir * 184, y: -55, hp, hpMax: hp, fx: 0 }
      this.banner = '金色运输艇 · 击破夺星'
      this.bannerFor = 1.52
      this.sound('coin')
    }
    const c = this.cargo
    if (!c) return
    let t = (c.age += dt)
    c.fx = max(0, c.fx - dt)
    c.x = 320 - c.dir * 186 * cos(t * 0.84)
    c.y = -55 + min(240, t * 136) + sin(t * 1.95) * 32 - max(0, t - 7.8) * 195
    if (t > 7.8 && c.y < -75) this.cargo = null
  }
  hitCargo(n) {
    const c = this.cargo
    if (!c || c.y < 8) return
    c.hp -= n
    c.fx = 0.05
    if (c.hp > 0) return
    this.intercept = true
    this.score(700)
    this.fx('blast', c.x, c.y, 60)
    this.sound('boom')
    this.drop(c.x, c.y, 'star')
    this.cargo = null
  }
  supply(d) {
    let r = this.run,
      txt = PICK[d.id].name + ' +1',
      bonus = false
    if (d.id === 'p') {
      if (r.power < MAX_P) r.power++
      else {
        this.gain(9)
        txt = (this.over > 0 ? '满级火力 +' : '能量补给 +') + this.score(500)
      }
    } else if (d.id === 'b') {
      if (r.bombs < MAX_B) r.bombs++
      else bonus = true
    } else if (d.id === 's') {
      if (!r.shield) r.shield = true
      else bonus = true
    } else if (d.id === 'h') {
      if (r.hp < this.maxHp) r.hp++
      else bonus = true
    } else if (d.id === 'star') {
      r.medals |= 1 << this.stage
      txt = '★ 星章 +' + this.score(3500)
      this.gain(36)
      this.dispel()
      this.fx('pulse', d.x, d.y, 570, '#ffd759')
    }
    if (bonus) {
      txt = '额外得分 +' + this.score(800)
      this.gain(12)
    }
    d.dead = true
    this.pickCount++
    this.sound('coin')
    this.fx('text', d.x, d.y - 17, txt, PICK[d.id].color)
    this.fx('pulse', d.x, d.y, 48, PICK[d.id].color)
  }
  dispel() {
    for (let i = 0; i < this.bullets.length; i += max(1, Math.ceil(this.bullets.length / 75))) {
      let a = this.bullets[i]
      this.fx('spark', a.x, a.y, '#a4ebff', 4)
    }
    this.bullets.length = 0
    this.hazards.length = 0
  }
  trigger() {
    if (this.status !== 'fight' || this.bomb > 0 || this.elapsed < 0.32) return false
    const r = this.run,
      p = this.p
    if (this.warning === 1 || (this.boss && this.boss.t < 1.7)) {
      this.fx('text', p.x, p.y - 37, '首领入场中', '#ffe19c')
      return false
    }
    if (r.bombs <= 0) {
      this.sound('beep')
      this.fx('text', p.x, p.y - 34, '雷暴已耗尽', '#ffe196')
      return false
    }
    r.bombs--
    this.used++
    this.cool = 1.1
    this.bomb = 1.6
    this.shake = 1
    p.inv = max(r.mode === 0 ? 2.55 : 1.85, p.inv)
    this.score(this.bullets.length * 12)
    this.dispel()
    this.fx('storm', p.x, p.y)
    this.sound('smash')
    if (this.cargo) this.hitCargo(260)
    for (const a of this.foes)
      if (!a.dead && a.y > -15) {
        this.fx('zap', p.x, p.y, a.x, a.y)
        this.hurt(a, 500)
      }
    if (this.boss && this.boss.t >= 1.7) {
      let b = this.boss
      this.fx('zap', p.x, p.y, b.x, b.y)
      hurtBoss(this, b, b, (230 + this.stage * 55) * (this.has('storm') ? 1.6 : 1))
    }
    return true
  }
  struck() {
    if (this.p.inv > 0 || this.status !== 'fight') return
    const r = this.run,
      p = this.p
    if (!r.shield && r.mode === 0 && r.hp <= 2 && r.bombs > 0 && this.trigger()) {
      this.fx('text', p.x, p.y - 46, '紧急雷暴', '#ffd776')
      return
    }
    p.inv = r.mode === 0 ? 2.36 : 1.7
    this.cool = 0.43
    this.shake = 0.74
    this.dispel()
    if (r.shield) {
      r.shield = false
      this.sound('pop')
      this.fx('text', p.x, p.y - 30, '护盾抵挡', '#b4caff')
      this.fx('pulse', p.x, p.y, 86, '#b6c6ff')
      return
    }
    r.hit++
    r.hp--
    this.hit = 0.63
    this.chain = 0
    this.life = 0
    this.fx('blast', p.x, p.y, 29)
    this.sound('pain')
    if (r.hp <= 0) {
      this.status = 'crash'
      this.finish = 1.1
      this.fx('blast', p.x, p.y, 72)
      this.sound('boom')
    }
  }
  spawn(e) {
    const a = TYPES[e.type],
      hp =
        a.hp *
        (1 + this.stage * 0.2 + 0.17 + (this.run.mode === 2 ? 0.16 : this.run.mode === 0 ? -0.16 : 0))
    this.foes.push({
      ...e,
      id: ++this.serial,
      x0: e.x,
      y: e.path === 'swoop' ? 66 : -a.h * 0.62,
      age: 0,
      w: a.w,
      h: a.h,
      hp,
      hpMax: hp,
      vy: a.vy,
      angle: 0,
      fx: 0,
      shot: 0.44 + this.rng() * 0.44 + (this.run.mode === 0 ? 0.23 : 0),
      count: 0,
      omega: this.rng() * TAU,
    })
  }
  hurt(a, n) {
    if (a.dead) return
    a.hp -= n
    a.fx = 0.049
    if (a.hp > 0) return
    a.dead = true
    let r = this.run
    this.chain++
    this.life = 2.2
    this.maxChain = max(this.maxChain, this.chain)
    r.combo = max(r.combo, this.chain)
    r.kills++
    this.kills++
    const pts = TYPES[a.type].score * (1 + min(2, Math.floor(this.chain / 6) * 0.25))
    this.score(pts)
    this.gain([2, 2.4, 5, 3.1, 7, 5.6][a.type])
    this.fx('blast', a.x, a.y, a.w * 0.46)
    this.sound(a.w >= 75 ? 'boom' : 'pop')
    if (a.supply) this.drop(a.x, a.y, a.supply)
    else if (this.kills % 27 === 0) this.drop(a.x, a.y, 'p')
    if (this.has('repair') && ++r.repair >= 25) {
      r.repair = 0
      if (r.hp < this.maxHp) {
        r.hp++
        this.fx('text', this.p.x, this.p.y - 46, '装甲自修复', '#6dffae')
        this.sound('coin')
      }
    }
    if (this.chain % 10 === 0) this.fx('text', a.x, a.y - 22, this.chain + ' 连击', '#ffda66')
  }
  enemy(a, dt) {
    const { path, sign: d, type: i, x0: x, vy, param } = a,
      t = (a.age += dt)
    let dx = a.x
    if (path === 'wave') {
      a.x = x + param * sin(t * 2.33) * d
      a.y += vy * dt
    } else if (path === 'ribbon') {
      a.x = x + d * param * sin(t * 1.59)
      a.y += vy * dt * 0.94
    } else if (path === 'swoop') {
      a.x = x + d * 204 * t
      a.y = 63 + t * 74 + sin(t * 1.85) * 56
    } else if (path === 'cruise') {
      a.x = x + sin(t * 1.45) * 75 * d
      a.y += vy * dt * (t > 4 ? 2.2 : 1)
    } else if (path === 'diver') {
      a.x = x + d * min(50, t * 23) * sin(t * 2.1)
      if (t > 2.36) {
        if (!a.dive) {
          a.dive = clamp((this.p.x - a.x) * 0.77, -184, 184)
          a.markX = a.x
        }
        a.x = a.markX + a.dive * (t - 2.36)
        a.y += 322 * dt
      } else a.y += dt * (t < 1.12 ? 208 : 33)
    } else if (path === 'hold') {
      a.x = x + d * 49 * sin(t * 1.31)
      a.y = t < 1.45 ? -44 + 144 * t : 165 + 33 * sin((t - 1.45) * 1.6) + max(0, t - 5.28) * 190
    } else a.y += vy * dt
    a.angle = clamp(((dx - a.x) / dt) * 0.0024, -0.48, 0.48)
    a.fx = max(0, a.fx - dt)
    a.shot -= dt * this.mode.rate
    if (a.y > H + 60 || a.x < -86 || a.x > W + 86 || a.age > 11) {
      a.dead = true
      return
    }
    if (a.shot <= 0 && a.y > 12 && a.y < this.p.y - 35 && a.x > 0 && a.x < W) {
      let theta = this.aim(a.x, a.y),
        v = 170 + this.stage * 8
      switch (i) {
        case 0:
          if (
            this.rng() < (this.stage === 0 ? 0.55 : 0.79) * (this.run.mode === 0 ? 0.55 : 1) ||
            this.run.mode === 2
          )
            this.red(a.x, a.y + 9, theta, v)
          a.shot = 20
          break
        case 1:
          this.red(a.x, a.y, theta, v + 24, 2)
          a.shot = this.stage < 2 ? 20 : 2.35
          break
        case 2:
          this.fan(a.x, a.y + 10, theta, 3, 0.85, v - 15, 1)
          a.shot = 1.74
          break
        case 3:
          this.fan(a.x, a.y + 6, theta, 2, 0.34, v + 40, 2)
          a.shot = 1.85
          break
        case 4:
          if (a.count % 3 === 2) this.line(a.x, a.y, 0.93, 0.42, 15)
          else this.fan(a.x, a.y + 16, theta, 5, 1.32, v, 1)
          a.shot = 1.33
          break
        case 5:
          for (let j = 0; j < 9; j++)
            this.red(a.x, a.y, a.count * 0.42 + (j * TAU) / 9, v - 23, a.count % 2)
          a.shot = 1.37
          break
      }
      a.count++
      a.fire = 0.11
    }
    if (a.fire > 0) a.fire -= dt
    if ((this.p.x - a.x) ** 2 / (a.w * 0.34) ** 2 + (this.p.y - a.y) ** 2 / (a.h * 0.34) ** 2 < 1) {
      if (this.p.inv <= 0) {
        this.struck()
        a.dead = true
      }
    }
  }
  shot(x, y, theta, speed, dmg, kind = 0, r = 5) {
    const b = {
      x,
      y,
      vx: sin(theta) * speed,
      vy: -cos(theta) * speed,
      dmg,
      kind,
      r,
      age: 0,
      seen: kind === 1 ? new Set() : null,
    }
    this.shots.push(b)
    return b
  }
  volley() {
    const p = this.p,
      r = this.run,
      k = r.jet,
      P = r.power,
      f = p.focus
    const bonus = (this.over > 0 ? 1.19 : 1) * this.mode.power * (f && this.has('focus') ? 1.38 : 1)
    const spread = f ? 0.49 : 1,
      vol = P - 1
    p.seq++
    if (k === 0) {
      for (const d of [-1, 1]) {
        this.shot(p.x + d * 9, p.y - 23, d * 0.011, 967, (9.7 + vol * 0.82) * bonus, 0, 5.5)
        this.shot(p.x + d * 17, p.y - 10, d * 0.16 * spread, 934, (4.6 + vol * 0.87) * bonus, 0, 4.4)
        if (P >= 3)
          this.shot(p.x + d * 22, p.y - 2, d * 0.302 * spread, 906, (3.1 + vol * 0.59) * bonus, 0, 4)
        if (P >= 5 || this.over > 0)
          this.shot(p.x + d * 25, p.y + 2, d * 0.46 * spread, 910, 5.6 * bonus, 0, 4)
      }
    } else if (k === 1) {
      for (const d of [-1, 1]) {
        this.shot(
          p.x + d * (f ? 6 : 11),
          p.y - 15,
          0,
          1220,
          (11.1 + vol * 1.22) * bonus,
          1,
          8 + vol * 0.92
        )
        if (P >= 2)
          this.shot(p.x + d * 23, p.y, d * 0.062 * spread, 1150, (3 + vol * 0.76) * bonus, 1, 5.6)
        if (P >= 5 || this.over > 0)
          this.shot(p.x + d * 23, p.y + 3, d * 0.155 * spread, 1160, 4.75 * bonus, 1, 5.4)
      }
    } else {
      for (let d of [-1, 1]) {
        this.shot(p.x + d * 10, p.y - 19, d * 0.006, 969, (7.4 + vol * 0.79) * bonus, 2, 6)
        if (P >= 4 || this.over > 0)
          this.shot(p.x + d * 19, p.y - 4, d * 0.117 * spread, 897, 5 * bonus, 2, 4.7)
      }
    }
    this.sound(k === 1 ? 'laser' : 'gun')
  }
  fire(dt) {
    const r = this.run,
      k = r.jet,
      P = r.power,
      p = this.p
    const rapid = (this.over > 0 ? 1.31 : 1) * (this.has('fast') ? 1.24 : 1)
    p.fire -= dt * rapid
    p.wing -= dt * rapid
    p.missile -= dt * rapid
    if (p.fire <= 0) {
      this.volley()
      p.fire += [0.141, 0.134, 0.155][k]
    }
    if (k === 2 && p.missile <= 0) {
      for (let d of [-1, 1]) {
        const a = this.shot(
          p.x + d * 26,
          p.y,
          d * 0.47,
          533,
          (23 + P * 3.32) *
            this.mode.power *
            (this.over > 0 ? 1.36 : 1) *
            (p.focus && this.has('focus') ? 1.38 : 1),
          3,
          8
        )
        a.dir = d
      }
      p.missile += 0.8 - 0.026 * P
    }
    if (this.has('wing') && p.wing <= 0) {
      for (let d of [-1, 1])
        this.shot(p.x + d * (p.focus ? 36 : 52), p.y + 15, -d * 0.012, 925, 7.6 * this.mode.power, 4, 5)
      p.wing += 0.178
    }
  }
  home(a, dt) {
    let target = a.target
    if (!target || target.dead || target.hp <= 0 || a.age < 0.065) {
      let best = Infinity
      target = null
      for (let e of this.foes) {
        if (e.dead || e.y < 0 || e.y > a.y + 29) continue
        const d = hypot(e.x - a.x - 47 * a.dir, (a.y - e.y) * 0.65)
        if (d < best) {
          best = d
          target = e
        }
      }
      if (!target && this.cargo && this.cargo.y > 10) target = this.cargo
      if (!target && this.boss && this.boss.t > 1.4) target = this.boss
      a.target = target
    }
    if (target) {
      let t = atan2(target.x - a.x, a.y - target.y),
        ang = atan2(a.vx, -a.vy),
        diff = atan2(sin(t - ang), cos(t - ang))
      ang += clamp(diff, -5.1 * dt, 5.1 * dt)
      let speed = min(833, 512 + a.age * 640)
      a.vx = sin(ang) * speed
      a.vy = -cos(ang) * speed
    }
  }
  fly(a, dt) {
    a.age += dt
    if (a.kind === 3 && a.age < 1.25) this.home(a, dt)
    a.x += a.vx * dt
    a.y += a.vy * dt
    if (a.y < -61 || a.y > H + 36 || a.x < -42 || a.x > W + 42 || a.age > 2.5) {
      a.dead = true
      return
    }
    for (const e of this.foes) {
      if (e.dead || e.y < 14 || abs(e.y - a.y) > e.h * 0.48 + a.r || abs(e.x - a.x) > e.w * 0.47 + a.r)
        continue
      if (
        (e.x - a.x) ** 2 / (e.w * 0.433 + a.r) ** 2 + (e.y - a.y) ** 2 / (e.h * 0.43 + a.r) ** 2 > 1 ||
        a.seen?.has(e.id)
      )
        continue
      this.hurt(e, a.dmg)
      this.fx('spark', a.x, a.y, this.jet.beam, a.kind === 3 ? 12 : 3)
      if (a.kind === 3) this.fx('blast', a.x, a.y, 17)
      if (!a.seen) {
        a.dead = true
        return
      }
      a.seen.add(e.id)
    }
    const c = this.cargo
    if (c && c.y > 8 && !a.seen?.has(c.id) && ((c.x - a.x) / 40) ** 2 + ((c.y - a.y) / 49) ** 2 < 1) {
      this.hitCargo(a.dmg)
      this.fx('spark', a.x, a.y, '#ffd567', 4)
      if (a.seen) a.seen.add(c.id)
      else {
        a.dead = true
        return
      }
    }
    for (let h of this.hazards) {
      if (!h.turret || h.dead || h.t > 0) continue
      if (abs(a.x - h.x) < 28 && abs(a.y - h.y) < 26) {
        a.dead = true
        h.hp -= a.dmg
        h.fx = 0.065
        if (h.hp <= 0) {
          h.dead = true
          this.score(270)
          this.fx('blast', h.x, h.y, 32)
          this.sound('pop')
        }
        return
      }
    }
    const b = this.boss
    if (b && b.t >= 1.7 && b.hp > 0) {
      let hit = bossContact(b, a.x, a.y, a.r)
      if (hit) {
        hurtBoss(this, b, hit, a.dmg)
        this.fx('spark', a.x, a.y, this.jet.beam, a.kind === 3 ? 10 : 3)
        a.dead = true
      }
    }
  }
  winBoss(b) {
    if (this.status !== 'fight') return
    this.status = 'burst'
    this.finish = 2.33
    this.shake = 1
    this.dispel()
    this.shots.length = 0
    this.foes.length = 0
    this.hit = 0
    this.bannerFor = 0
    this.run.kills++
    this.kills++
    for (const d of this.items) if (!d.dead) this.supply(d)
    this.items.length = 0
    this.score(
      5300 + this.stage * 2250 + this.run.hp * 220 + (this.run.hit === this.origin.hit ? 2800 : 0)
    )
    this.sound('smash')
    this.fx('blast', b.x, b.y, 94)
    this.fx('pulse', b.x, b.y, 320, '#ffb145')
  }
  finished(dt) {
    const was = this.finish
    this.finish -= dt
    if (this.status === 'burst') {
      let b = this.boss
      if (this.finish > 0.62 && Math.floor(was * 11) !== Math.floor(this.finish * 11)) {
        this.fx(
          'blast',
          b.x + (this.rng() - 0.5) * b.w * 0.83,
          b.y + (this.rng() - 0.5) * b.w * 0.45,
          25 + this.rng() * 24
        )
        this.sound('boom')
      }
      if (was > 0.7 && this.finish <= 0.7) {
        this.fx('blast', b.x, b.y, 134)
        this.sound('smash')
        this.shake = 0.83
      }
      this.p.y -= max(0, 0.98 - this.finish) * dt * 485
      if (this.finish <= 0) this.status = 'clear'
    } else if (this.status === 'crash' && this.finish <= 0) this.status = 'lost'
  }
  advance(dt, input = {}) {
    this.shake = max(0, this.shake - dt * 2.78)
    if (this.status !== 'fight') {
      if (this.finish > 0) this.finished(dt)
      return
    }
    const p = this.p,
      r = this.run
    this.elapsed += dt
    r.seconds += dt
    this.distance += dt * (this.boss ? 36 : 78 + this.stage * 4)
    this.cool = max(0, this.cool - dt)
    this.grazeFlash = max(0, this.grazeFlash - dt)
    this.hit = max(0, this.hit - dt)
    this.life = max(0, this.life - dt)
    if (!this.life) this.chain = 0
    this.over = max(0, this.over - dt)
    this.bomb = max(0, this.bomb - dt)
    p.inv = max(0, p.inv - dt)
    this.bannerFor = max(0, this.bannerFor - dt)
    let x = input.x || 0,
      y = input.y || 0
    p.focus = !!input.focus
    const move = this.jet.speed * dt * (p.focus ? 0.425 : 1)
    let factor = move / max(1, hypot(x, y))
    if (input.to) {
      x = input.to.x - p.x
      y = input.to.y - p.y
      factor = min(1, move / max(1, hypot(x, y)))
    }
    p.x = clamp(p.x + x * factor, 25, W - 25)
    p.y = clamp(p.y + y * factor, 50, H - 33)
    p.bank += ((x * factor) / move - p.bank) * min(1, dt * 13)
    if (input.bomb) this.trigger()
    if (this.status !== 'fight') return
    if (this.elapsed > 0.45) this.fire(dt)
    while (this.index < this.script.length && this.script[this.index].t <= this.elapsed)
      this.spawn(this.script[this.index++])
    if (this.elapsed < this.spec.time) this.convoy(dt)
    if (this.stage > 0 && this.elapsed > this.raid && this.elapsed < this.spec.time - 2) {
      this.pass++
      const v = this.p.x
      if (this.stage === 1) this.line(v, 0, 1.32, 0.46, 17, true)
      if (this.stage === 2) {
        const x = clamp(v, 110, W - 110)
        for (let d of [-1, 1])
          this.line(clamp(x + d * 69 + (this.pass % 2 ? 42 : -42), 34, W - 34), 0, 1.12, 0.55, 19, true)
      }
      if (this.stage >= 3) {
        if (this.stage === 4 && this.pass % 2 === 1) {
          this.line(v, 0, 1.09, 0.48, 22, true)
          this.line(v > W / 2 ? v - 201 : v + 201, 0, 1.09, 0.48, 22, true)
        } else {
          this.zone(v, this.p.y, 62, 1.12)
          for (let d of [-1, 1]) this.zone(v + d * 170, this.p.y - 80, 57, 1.14)
        }
      }
      this.raid += [0, 11, 9.7, 7.4, 6.9][this.stage] / this.mode.rate
    }
    if (this.elapsed >= this.spec.time) {
      if (!this.warning) {
        this.warning = 1
        this.sound('alert')
        this.dispel()
        this.cargo = null
        for (let e of this.foes) if (e.supply) this.drop(e.x, e.y, e.supply)
        this.foes.length = 0
        for (let d of this.items) d.seek = true
      }
      if (!this.boss && this.elapsed >= this.spec.time + 2.25) {
        this.boss = makeBoss(this)
        this.warning = 2
      }
    }
    if (this.boss) {
      tickBoss(this, dt)
      if (bossContact(this.boss, p.x, p.y, -6)) this.struck()
    }
    for (const e of this.foes) if (!e.dead) this.enemy(e, dt)
    clean(this.foes)
    if (this.status !== 'fight') return
    for (const a of this.shots) {
      this.fly(a, dt)
      if (this.status !== 'fight') return
    }
    this.discharge(dt)
    if (this.status !== 'fight') return
    clean(this.shots)
    clean(this.foes)
    for (const b of this.bullets) {
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.x < -18 || b.x > W + 18 || b.y < -20 || b.y > H + 24) {
        b.dead = true
        continue
      }
      let d = (b.x - p.x) ** 2 + (b.y - p.y) ** 2
      if (d <= (b.r + coreRadius) ** 2) {
        b.dead = true
        if (p.inv <= 0) {
          this.struck()
          break
        }
      } else if (!b.grazed && d <= (b.r + 23) ** 2 && p.inv <= 0) {
        b.grazed = true
        r.graze++
        this.grazeFlash = 0.19
        this.score(50)
        this.gain(3.7)
        this.fx('spark', b.x, b.y, '#ffe271', 7)
        this.sound('graze')
      }
    }
    clean(this.bullets)
    if (this.status !== 'fight') return
    for (const h of this.hazards) {
      if (h.dead) continue
      h.fx = max(0, h.fx - dt)
      h.t += dt
      if (h.t > h.hold) {
        h.dead = true
        continue
      }
      if (h.t >= 0) {
        if (h.t < dt) {
          this.sound('beam')
          if (h.kind === 'zone') this.fx('zap', h.x, 0, h.x, h.y)
        }
        if (
          p.inv <= 0 &&
          (h.kind === 'zone'
            ? hypot(h.x - p.x, h.y - p.y) < h.r + coreRadius
            : p.y >= h.y && abs(h.x - p.x) < h.r + coreRadius)
        ) {
          this.struck()
          break
        }
      }
    }
    clean(this.hazards)
    if (this.status !== 'fight') return
    for (const d of this.items) {
      d.t += dt
      let dx = p.x - d.x,
        dy = p.y - d.y,
        dist = hypot(dx, dy)
      if (dist < 35) {
        this.supply(d)
        continue
      }
      if (dist < 152 || p.y < 195 || (d.t > 5.6 && d.id === 'p')) d.seek = true
      if (d.seek) {
        d.x += (dx / dist) * 680 * dt
        d.y += (dy / dist) * 680 * dt
      } else {
        d.x = clamp(d.x + sin(d.t * 2 + d.phase) * 48 * dt, 23, W - 23)
        d.y += (99 - 240 * max(0, 1 - d.t * 3)) * dt
      }
      if (d.y > H + 25) d.dead = true
    }
    clean(this.items)
  }
}
