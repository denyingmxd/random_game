import { V, TAU, PI, clamp, rand, damp } from './art.js'
import { arsenal } from './weapons.js'
import { drawMap } from './atlas.js'
import { skills, skillState, quickLoad, loadWindow, phases } from './match.js'
import { trialText, trials, bonusShield, bonusScore } from './expedition.js'
import { springs } from './layout.js'
import { springDelay } from './springPower.js'
import { stageNumbers, tenths, raceTime } from './campaigns.js'
const ink = '#132c53',
  deep = '#102957eb',
  yellow = '#ffdf28',
  cyan = '#4af4ff',
  coral = '#ff4360',
  white = '#fff',
  mint = '#53ffd9'
const font = 'Lilita,Candy,"Microsoft YaHei",sans-serif'
function bind(c) {
  function label(s, x, y, size, fill = white, outline = 0, align = 'center', color = ink) {
    c.textBaseline = 'middle'
    c.textAlign = align
    c.font = size + 'px ' + font
    if (outline) {
      c.lineJoin = 'round'
      c.lineWidth = outline * 2
      c.strokeStyle = color
      c.strokeText(s, x, y)
    }
    c.fillStyle = fill
    c.fillText(s, x, y)
  }
  function pill(x, y, w, h, r, fill, stroke = 0, border = ink) {
    c.beginPath()
    c.roundRect(x, y, Math.max(w, 0.01), h, r)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (stroke) {
      c.lineWidth = stroke
      c.strokeStyle = border
      c.stroke()
    }
  }
  function line(x, y, X, Y, color, width) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(X, Y)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  function circ(x, y, r, fill, stroke = 0, border = ink, start = 0, end = TAU) {
    c.beginPath()
    c.arc(x, y, r, start, end)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (stroke) {
      c.strokeStyle = border
      c.lineWidth = stroke
      c.stroke()
    }
  }
  function poly(pts, fill, stroke = 0, border = ink) {
    c.beginPath()
    for (let [x, y] of pts) c.lineTo(x, y)
    c.closePath()
    if (stroke) {
      c.lineWidth = stroke * 2
      c.strokeStyle = border
      c.stroke()
    }
    c.fillStyle = fill
    c.fill()
  }
  function badge(x, y, r, f = yellow) {
    const pts = []
    for (let i = 0; i < 10; i++)
      pts.push([
        x + Math.sin((i * PI) / 5) * r * (i % 2 ? 0.54 : 1),
        y - Math.cos((i * PI) / 5) * r * (i % 2 ? 0.54 : 1),
      ])
    poly(pts, f, r * 0.17)
  }
  function heart(x, y, s) {
    c.save()
    c.translate(x, y)
    c.scale(s, s)
    c.beginPath()
    c.moveTo(0, 1.04)
    c.bezierCurveTo(-0.13, 0.96, -1.34, 0.14, -0.986, -0.564)
    c.bezierCurveTo(-0.816, -1.071, -0.23, -1.072, 0, -0.638)
    c.bezierCurveTo(0.426, -1.21, 1.104, -0.91, 1.039, -0.3)
    c.bezierCurveTo(1.04, 0.289, 0.31, 0.83, 0, 1.04)
    c.lineWidth = 0.224
    c.strokeStyle = ink
    c.stroke()
    c.fillStyle = coral
    c.fill()
    line(-0.671, -0.386, -0.583, -0.56, '#ffe6ee', 0.18)
    c.restore()
  }
  return { pill, circ, poly, label, line, badge, heart }
}
export class Hud {
  constructor(ctx) {
    this.c = ctx
    this.g = bind(ctx)
    this.reset()
  }
  reset() {
    this.loadFlash = 0
    this.bonusTime = 0
    this.bigMap = false
    this.toggleTime = 0
    this.fail = { sprint: 0, rapid: 0 }
    this.flare = { sprint: 0, rapid: 0 }
    this.popups = []
    this.hit = 0
    this.kill = 0
    this.crit = 0
    this.spread = 0
    this.banner = null
    this.directions = []
    this.reward = 0
    this.burstText = []
    this.hasEnergy = false
    this.healed = 0
    this.ouch = 0
    this.streak = 0
    this.rush = 0
    this.landing = 0
  }
  switchView() {
    this.toggleTime = 1.38
  }
  waitSkill(id) {
    this.fail[id] = 0.27
  }
  handle(kind, e, game) {
    const set = (text, t = 2, color = white, extra = '') => (this.banner = { text, t, max: t, color, extra })
    switch (kind) {
      case 'precision':
        this.loadFlash = 0.816
        break
      case 'wave':
        this.loadFlash = 0
        set(
          e.boss ? e.campaign.enemies[3].name + '登场！' : '第 ' + e.n + ' 关',
          1.783,
          e.boss ? '#ffb645' : yellow,
          e.n === 1
            ? e.campaign.name + '  ·  击退第一波敌人'
            : e.boss
              ? e.campaign.hint
              : '可选 · ' + trials[e.n - 2].hint
        )
        break
      case 'gate':
        this.rush = 0.39
        break
      case 'bonus':
        this.healed = 0.483
        this.bonusTime = 2.67
        break
      case 'clear':
        set(game.finalWave ? '通关成功！' : '第 ' + e.wave + ' 关完成！', 1.22, mint)
        break
      case 'guardEnd':
        set(e.hit ? '护盾击破！' : '护盾消散', 0.879, mint)
        break
      case 'rage':
        if (e.link) {
          set('护卫出动！', 1.391, '#ebafff', '打掉紫色护卫，解除首领减伤')
          break
        }
        set(e.stage === 1 ? '小心增援！' : game.campaign.enemies[3].name + '发怒了！', 1.28, '#ffac50')
        break
      case 'shoot':
        this.spread = Math.max(this.spread, e.id === 0 ? 6 : 16)
        break
      case 'skill':
        this.flare[e.id] = 0.88
        if (e.id === 'sprint') this.rush = 0.318
        break
      case 'skillReady':
        this.flare[e.id] = 0.381
        break
      case 'dash':
        this.rush = 0.32
        break
      case 'land':
        this.landing = 0.14
        break
      case 'hurt':
        this.ouch = 0.474
        this.directions.push({ x: e.x, z: e.z, t: 0.94 })
        break
      case 'heal':
        this.healed = 0.42
        break
      case 'damage':
        this.hit = 0.145
        this.kill = e.kill ? 0.264 : this.kill
        this.crit = e.crit ? 0.17 : 0
        if (this.popups.length > 31) this.popups.shift()
        if (this.numbers !== false) {
          const id = e.e.id,
            last = this.popups.find((a) => a.id === id && a.t > 0.381)
          if (last) {
            last.value += e.hit
            if (e.crit) {
              last.color = yellow
              last.big = true
            }
          } else {
            const others = this.popups.filter((a) => a.id === id),
              lane = others.length ? (others[others.length - 1].lane + 1) % 3 : 0
            this.popups.push({
              id,
              lane,
              pos: new V(e.e.x, e.e.y + e.e.scale * 1.34, e.e.z),
              value: e.hit,
              t: 0.642,
              dx: [-11, 62, -80][lane],
              color: e.crit ? yellow : white,
              big: e.crit,
            })
          }
        }
        break
      case 'ultimate':
        set('泡泡风暴！', 1, mint, '无敌 · 无限水弹 · 自动追踪')
        break
      case 'defeat': {
        this.streak = 0.47
        this.reward = e.gain
        if (e.gain && this.numbers !== false) {
          this.burstText.push({
            pos: new V(e.point.x, e.point.y + e.e.scale * 0.77, e.point.z),
            t: 0.49,
            rotate: rand(-0.25, 0.07),
            color: e.e.type === 2 ? '#f392ff' : e.e.type === 1 ? '#ffe141' : '#83f7ff',
          })
          if (this.burstText.length > 5) this.burstText.shift()
        }
        break
      }
    }
  }
  update(dt) {
    this.toggleTime = Math.max(0, this.toggleTime - dt)
    for (const id of ['sprint', 'rapid']) {
      this.fail[id] = Math.max(0, this.fail[id] - dt)
      this.flare[id] = Math.max(0, this.flare[id] - dt)
    }
    for (let k of [
      'hit',
      'kill',
      'crit',
      'ouch',
      'rush',
      'landing',
      'healed',
      'streak',
      'bonusTime',
      'loadFlash',
    ])
      this[k] = Math.max(0, this[k] - dt)
    this.spread = damp(this.spread, 0, 12, dt)
    if (this.banner) {
      this.banner.t -= dt
      if (this.banner.t <= 0) this.banner = null
    }
    for (let a of this.directions) a.t -= dt
    this.directions = this.directions.filter((a) => a.t > 0)
    for (let a of this.popups) a.t -= dt
    this.popups = this.popups.filter((a) => a.t > 0)
    for (let a of this.burstText) a.t -= dt
    this.burstText = this.burstText.filter((a) => a.t > 0)
  }
  draw(game, cam, w, h, time, touch = false, locked = true, hit = game.target()) {
    const c = this.c,
      p = game.player,
      s = Math.min(h / 810, w / 1350),
      W = w / s,
      H = h / s,
      X = W * 0.5,
      Y = H * 0.5
    const { label, pill, circ, poly, line, badge, heart } = this.g
    const gun = arsenal[p.gun],
      f = game.waveTime
    this.numbers = game.settings.numbers
    c.save()
    c.scale(s, s)
    c.lineJoin = 'round'
    c.lineCap = 'round'
    // Screen-space damage, boost and dash feedback stay clear of the crosshair.
    if (this.ouch || p.hp < 26 || this.healed || p.boost || p.dash) {
      let grad = c.createRadialGradient(X, Y, H * 0.24, X, Y, Math.max(X, Y) * 1.09)
      let base =
        this.ouch || (p.hp < 26 && !this.healed) ? '255,26,45' : this.healed ? '64,250,105' : '12,229,255'
      let strength = this.ouch || this.healed || p.boost > 0 ? 0.47 : 0.276 + 0.08 * Math.sin(time * 6)
      grad.addColorStop(0, 'rgba(' + base + ',0)')
      grad.addColorStop(0.54, 'rgba(' + base + ',0.01)')
      grad.addColorStop(1, 'rgba(' + base + ',' + strength + ')')
      c.fillStyle = grad
      c.fillRect(0, 0, W, H)
    }
    if (this.rush > 0 || p.boost > 0 || (game.sprinting && Math.hypot(p.vx, p.vz) > 4)) {
      c.save()
      c.translate(X, Y)
      c.globalAlpha = this.rush ? this.rush * 1.5 : p.boost ? 0.21 : 0.15
      for (let i = 0; i < 33; i++) {
        let a = (i / 33) * TAU,
          l = 0.59 + 0.38 * Math.abs(Math.sin(a * 11 + time * 6))
        let dx = X * Math.cos(a),
          dy = Y * Math.sin(a)
        line(dx * l, dy * l, dx * 1.41, dy * 1.41, '#d5fffe', i % 3 ? 3 : 5)
      }
      c.restore()
    }
    const proj = new V()
    for (const e of game.mobs) {
      if (e.dead) continue
      proj.set(e.x, e.y + e.scale * e.top, e.z).project(cam)
      let x = X + proj.x * X,
        y = Y - proj.y * Y
      const d = Math.hypot(e.x - p.x, e.z - p.z)
      const on = proj.z < 1 && proj.z > 0 && x > 21 && x < W - 21 && y > 15 && y < H - 16
      if (on) {
        if (e.ice > 0) label('冰封', x, y - 17, 17.8, cyan, 2.24)
        else if (e.wind > 0 && (e.type !== 3 || y > 183)) {
          let pulse = 1 + 0.133 * Math.sin(time * 23)
          c.save()
          c.translate(x, y - 29)
          c.scale(pulse, pulse)
          poly(
            [
              [-17, 14],
              [0, -18],
              [17, 14],
            ],
            '#ff304f',
            3,
            white
          )
          label('!', 0, 3, 27, white)
          c.restore()
        }
        if (e.guard && !e.wait) {
          const y0 = y - (e.wind || e.ice > 0 ? 72 : 26)
          pill(x - 36, y0 - 13, 72, 26, 11, '#732acc', 1.8, '#eedaff')
          label('护 卫', x, y0, 18, white)
        }
        if (e.elite && !e.wind && !e.wait && !(e.ice > 0)) label(e.name, x, y - 37, 18, yellow, 2.4)
        if (e.type !== 3 && e.visible > 0 && (e.elite || e.guard || e.hp < e.maxHp) && e.hp > 0) {
          const l = clamp(807 / (d + 1), 46, 118)
          pill(x - l / 2, y, l, 9, 5, ink, 1.6, white)
          pill(
            x - l / 2 + 1.4,
            y + 1.3,
            ((l - 2.8) * e.hp) / e.maxHp,
            6.4,
            4,
            e.elite ? yellow : e.guard ? '#d976ff' : coral
          )
        }
      } else if (e.wait <= 0 && (e.guard || e.wind > 0 || e.charge > 0 || d < 6 || game.mobs.length === 1)) {
        const a = Math.atan2(e.x - p.x, p.z - e.z) + p.yaw
        c.save()
        c.translate(X, Y)
        c.rotate(a)
        let r = 0.309 * H
        c.globalAlpha = e.wind || d < 4 ? 0.97 : 0.73
        poly(
          [
            [0, -r - 15],
            [-11, -r + 4],
            [0, -r],
            [11, -r + 4],
          ],
          e.guard ? '#c174ff' : e.wind || d < 4 ? coral : yellow,
          2.45
        )
        c.restore()
      }
    }
    for (let e of this.directions) {
      const a = Math.atan2(e.x - p.x, p.z - e.z) + p.yaw - PI / 2
      c.save()
      c.globalAlpha = e.t
      circ(X, Y, 0.181 * H, null, 8, '#f41f4f', a - 0.32, a + 0.32)
      circ(X, Y, 0.181 * H + 5, null, 2, white, a - 0.32, a + 0.32)
      c.restore()
    }
    for (let n of this.popups) {
      proj.copy(n.pos).project(cam)
      if (proj.z > 1 || proj.z < 0) continue
      const k = 1 - n.t / 0.642
      let x = X + proj.x * X + n.dx * (0.91 + k * 0.24),
        y = Y - proj.y * Y - k * 58 - 9
      c.save()
      c.globalAlpha = clamp(n.t * 5, 0, 1)
      label(n.value, x, y, (n.big ? 32 : 24) * (1 + 0.26 * Math.sin(Math.min(PI, 12 * k))), n.color, 3.3)
      c.restore()
    }
    for (let n of this.burstText) {
      proj.copy(n.pos).project(cam)
      if (proj.z > 1 || proj.z < 0) continue
      const k = n.t / 0.49,
        size = 0.78 + 0.21 * Math.sin(k * PI)
      const x = X + proj.x * X,
        y = Y - proj.y * Y - 47 * (1 - k)
      c.save()
      c.globalAlpha = Math.min(1, k * 3.2)
      c.translate(x + (proj.x < 0 ? -1 : 1) * 51, y - 3)
      c.rotate(n.rotate)
      c.scale(size, size)
      const pts = []
      for (let i = 0; i < 22; i++) {
        const a = (i * PI) / 11,
          r = i % 2 ? 0.53 : 0.86 + 0.15 * Math.sin(i * 5.4)
        pts.push([Math.cos(a) * 64 * r, Math.sin(a) * 39 * r])
      }
      poly(pts, n.color, 2.1, white)
      label('POP!', 0, 3, 29, ink, 3.5)
      label('POP!', 0, -1, 29, white, 2.5)
      c.restore()
    }
    // The optional objective's arrow is compass-relative even if the
    // target is behind the camera. It always points to the nearest live goal.
    const trial = game.trial
    if (trial && (this.bonusTime || (!trial.done && (!trial.failed || game.waveTime < 25)))) {
      let target = trial.target || (trial.index === 1 ? trial : null)
      const dist = (a) => Math.hypot(a.x - p.x, a.z - p.z)
      if (trial.stars) target = trial.stars.filter((a) => !a.taken).sort((a, b) => dist(a) - dist(b))[0]
      const color =
        trial.done || trial.inside ? mint : trial.failed ? '#dbd5fb' : trial.index === 1 ? cyan : yellow
      const text = trial.done
        ? '支线完成  +' + bonusScore + ' 分  +' + bonusShield + ' 护盾'
        : trialText(trial)
      const x = touch ? 21 : 33,
        y = game.combo > 1 ? 154 : 97
      c.save()
      c.translate(x, y)
      if (touch) c.scale(0.82, 0.82)
      const len = trial.done ? 309 : trial.failed ? 268 : 305
      pill(0, 0, len, 48, 17, deep, 2.2, color)
      if (target && !trial.done && !trial.failed && !trial.inside) {
        c.save()
        c.translate(24, 24)
        c.rotate(Math.atan2(target.x - p.x, p.z - target.z) + p.yaw)
        poly(
          [
            [0, -13],
            [10, 10],
            [0, 6],
            [-10, 10],
          ],
          color,
          1.44,
          ink
        )
        c.restore()
        label(Math.ceil(dist(target)) + 'm', len - 11, 24, 18, color, 0, 'right')
      } else badge(24, 24, 14, color)
      label(text, 46, 24, 20, color, 0, 'left')
      if (trial.index === 1 && !trial.done) {
        pill(5, 45, len - 10, 5, 2, ink)
        if (trial.progress > 0) pill(5, 45, ((len - 10) * trial.progress) / 6, 5, 2, mint)
      }
      c.restore()
      if (
        target &&
        !trial.done &&
        !trial.failed &&
        !trial.inside &&
        trial.index !== 2 &&
        dist(target) > 3.6
      ) {
        proj.set(target.x, trial.index === 1 ? 2.11 : 2.922, target.z).project(cam)
        const tx = X + proj.x * X,
          ty = Y - proj.y * Y
        if (
          proj.z > 0 &&
          proj.z < 1 &&
          tx > 50 &&
          tx < W - 50 &&
          ty > 167 &&
          ty < H - 107 &&
          Math.hypot(tx - X, ty - Y) > 62
        ) {
          label(Math.ceil(dist(target)) + ' m', tx, ty - 16, 18, color, 2.21)
          poly(
            [
              [tx - 8, ty - 4],
              [tx + 8, ty - 4],
              [tx, ty + 6],
            ],
            color,
            1.88
          )
        }
      }
    }
    // The star counter and wave indicator.
    pill(39, 29, 197, 51, 27, deep, 3, white)
    badge(49, 53, 33)
    label(String(game.score).padStart(6, '0'), 84, 55, 32, white, 0, 'left')
    // A quiet race clock only appears on replaying the same map and difficulty.
    const bestTime = game.settings.records?.[game.map]?.times?.[game.settings.level]
    if (bestTime) {
      const elapsed = tenths(game)
      const tint = elapsed <= bestTime ? mint : white
      pill(348, 32, 158, 43, 19, deep, 2.4, tint)
      circ(370, 54, 11, null, 2.3, tint)
      line(370, 47, 370, 54, tint, 2.22)
      line(370, 54, 375, 57, tint, 2.22)
      line(367, 40, 373, 40, tint, 2.64)
      label(raceTime(elapsed), 443, 55, 23.2, tint)
    }
    if (this.streak && this.reward) {
      c.save()
      c.globalAlpha = clamp(this.streak * 4, 0, 1)
      label('+' + this.reward, 245, 32 + 39 * this.streak, 27, yellow, 3.1, 'left')
      c.restore()
    }
    if (game.combo > 1) {
      c.save()
      c.translate(58, 108)
      c.rotate(-0.087)
      label(game.combo + ' 连击', 0, 0, 27 + this.streak * 19, yellow, 4, 'left')
      pill(-14, 25, 145, 8, 4, ink)
      pill(-12, 27, (141 * game.comboLeft) / 3.07, 4, 3, yellow)
      c.restore()
    }
    pill(X - 145, 25, 290, 54, 28, deep, 3, white)
    label('第 ' + game.wave + ' 关', X - 77, 51, 23, white)
    line(X - 15, 39, X - 15, 65, '#6785ad', 2)
    const boss = game.boss
    if (game.finalWave) label('首领战', X + 58, 51, 23, yellow)
    else {
      pill(X + 6, 40, 31, 23, 8, '#ff5987', 1.3, '#ffbfd2')
      pill(X + 9, 43, 25, 14, 6, ink)
      line(X + 15, 48, X + 15, 52, mint, 3)
      line(X + 28, 48, X + 28, 52, mint, 3)
      label(Math.max(0, game.total - game.down) + ' / ' + game.total, X + 83, 53, 26, yellow)
    }
    // A five-stop route, with the boss on the last stop.
    const start = X - (stageNumbers.length - 1) * 24
    line(start, 92, 2 * X - start, 92, ink, 6)
    if (game.waveIndex > 0) line(start, 92, start + game.waveIndex * 48, 92, mint, 3)
    for (const [i, step] of stageNumbers.entries()) {
      const cx = start + i * 48,
        active = i === game.waveIndex,
        cleared = i < game.waveIndex
      pill(
        cx - 16,
        80,
        32,
        23,
        10,
        active ? yellow : cleared ? mint : deep,
        2.1,
        active || cleared ? ink : white
      )
      label(String(step), cx, 92, 17.4, active || cleared ? ink : white)
    }
    if (boss) {
      const span = this.bigMap ? Math.min(243, X - 493) : 243
      pill(X - span, 112, span * 2, 25, 15, ink, 2.6, white)
      pill(X - span + 4, 116, ((span * 2 - 8) * Math.max(0, boss.hp)) / boss.maxHp, 17, 9, coral)
      for (const [j, value] of phases.entries()) {
        const px = X - span + 4 + (2 * span - 8) * value
        line(px, 116, px, 133, j >= game.bossStage ? white : '#586889', 2.2)
      }
      label(boss.name, X, 124, 21, white, 2.2)
      if (game.guarding) {
        const remaining = Math.ceil(game.guard.guardLeft)
        const msg = '首领减伤 ' + Math.round(game.protection * 100) + '%　·　' + remaining + ' 秒'
        pill(X - 122, 143, 244, 32, 15, '#5824a9ee', 2.1, '#f1d7ff')
        label(msg, X, 159, 18.8, white)
      }
    }
    const mapLeft = drawMap(c, this.g, game, W, time, this.bigMap, touch)
    if (!touch && !this.bigMap) {
      const view = game.settings.view ? '第三人称' : '第一人称'
      const x = mapLeft - 15
      label('ESC  暂停', x, 41, 16.6, white, 2.6, 'right')
      label(
        'V  ' + (this.toggleTime > 0 ? view : '切换视角'),
        x,
        69,
        16.6,
        this.toggleTime > 0 ? yellow : white,
        2.6,
        'right'
      )
      label(document.fullscreenElement ? 'F  退出全屏' : 'F  全屏', x, 97, 16.6, white, 2.6, 'right')
    }
    // Near a pad the hint is contextual. During recharge, only retain
    // the short timer. No extra binding or permanent skill slot required.
    const spring = game.spring
    const padNear = springs.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < 4.21)
    const showTrick = spring.onLand || spring.active > 0 || padNear || spring.cd > springDelay - 2.03
    if (showTrick && game.lull < 0 && game.phase === 'battle') {
      let text,
        color = spring.spec.ink
      if (spring.onLand) text = '落地触发 · ' + spring.spec.name
      else if (spring.active > 0) text = spring.spec.name + '   ' + spring.active.toFixed(1) + ' 秒'
      else if (spring.cd > 0) {
        text = '跳板充能   ' + Math.ceil(spring.cd) + ' 秒'
        color = '#e1e9ff'
      } else text = '跳板 · ' + spring.spec.name
      const tx = touch ? 25 : 42,
        ty = touch ? 319 : H - 193
      pill(tx, ty, 244, 38, 15, deep, 1.68, color)
      label(text, tx + 122, ty + 19, 19.8, color)
    }
    // Health bar with segmented dash reserve.
    const y0 = touch ? 226 : H - 104,
      xb = touch ? 23 : 38
    c.save()
    c.translate(xb, y0)
    if (touch) c.scale(0.77, 0.77)
    pill(0, 2, 307, 51, 25, deep, 3, white)
    pill(43, 12, 251, 31, 17, '#0e1f40')
    let hp = Math.max(0.001, p.hp / p.maxHp)
    pill(45, 14, 247 * hp, 27, 14, p.hp < 26 ? '#f82d50' : '#24dba3')
    pill(52, 17, Math.max(1, 247 * hp - 15), 7, 4, '#ffffff66')
    label(p.hp + ' / ' + p.maxHp, 169, 29, 25, white, 2.55)
    heart(24, 27, 27)
    if (p.shield > 0) {
      pill(6, -34, 127, 32, 14, deep, 2, cyan)
      poly(
        [
          [16, -26],
          [37, -26],
          [36, -17],
          [33, -11],
          [26, -7],
          [19, -11],
          [16, -17],
        ],
        cyan,
        1.45
      )
      label('护盾 ' + p.shield, 44, -18, 18.6, cyan, 0, 'left')
    }
    const core = game.perks.arc
      ? '连锁电弧'
      : game.perks.frost
        ? '冰沙弹头'
        : game.perks.drone
          ? '飞鱼僚机'
          : ''
    if (core) {
      const x = p.shield ? 144 : 6
      pill(x, -34, 123, 32, 14, deep, 2, yellow)
      label(core, x + 61, -18, 18.3, yellow)
    }
    pill(2, 63, 80, 31, 10, deep, 2, white)
    label(touch ? '冲刺' : 'SHIFT', 42, 79, 20, white)
    for (let i = 0; i < 2; i++) {
      const x = 91 + i * 93,
        fill = clamp((p.charges === 2 ? 2 : p.charges + 1 - p.dashCD / game.dashTime) - i, 0, 1)
      pill(x, 69, 86, 18, 9, deep, 2, white)
      pill(x + 3, 72, 80 * fill, 12, 6, fill >= 1 ? cyan : '#188bcb')
    }
    c.restore()
    // Weapon strip
    c.save()
    c.translate(touch ? X - 117 : W - 324, touch ? H - 98 : H - 111)
    if (touch) c.scale(0.83, 0.83)
    pill(0, 5, 283, 79, 27, deep, 3, white)
    pill(18, -13, 157, 39, 16, gun.color, 3, ink)
    label(gun.name, 96, 6, 22, white, 1.9)
    if (p.goldAmmo[p.gun]) {
      pill(185, -9, 94, 31, 13, yellow, 2, ink)
      label('金弹 ×' + p.goldAmmo[p.gun], 232, 7, 18.6, ink)
    }
    label(
      p.reload > 0 ? '装填中' : String(p.ammo[p.gun]).padStart(2, '0'),
      78,
      55,
      p.reload > 0 ? 25 : 48,
      p.ammo[p.gun] < game.capacity[p.gun] * 0.21 ? yellow : white
    )
    label('/ ' + game.capacity[p.gun], 150, 60, 25, '#cbebff')
    line(193, 21, 193, 67, '#6c8ab2', 2)
    for (let i = 0; i < 3; i++) {
      const active = i === p.gun
      pill(207 + i * 21, 33, 17, 26, 6, active ? yellow : '#4172a1')
      label(String(i + 1), 215.5 + i * 21, 47, 17, active ? ink : white)
    }
    c.restore()
    if (!touch) {
      this.ability('sprint', p, X - 143, H - 60, time)
      this.ability('rapid', p, X + 143, H - 60, time)
      const k = p.energy * 0.01,
        active = p.boost > 0,
        ready = k >= 0.999
      const x = X,
        y = H - 66
      circ(x, y, 47, deep, 3, white)
      circ(x, y, 39, null, 6, '#355880')
      if (k > 0 || active)
        circ(
          x,
          y,
          39,
          null,
          6,
          ready ? yellow : mint,
          -PI / 2,
          TAU * (active ? p.boost / (4.2 + game.perks.blast) : k) - PI / 2
        )
      if (ready || active) {
        const j = 1 + 0.075 * Math.sin(time * 7)
        c.save()
        c.translate(x, y)
        c.scale(j, j)
        poly(
          [
            [5, -26],
            [-18, 3],
            [-3, 3],
            [-8, 24],
            [18, -6],
            [2, -6],
          ],
          yellow,
          2,
          white
        )
        c.restore()
        label(active ? '风暴 ' + p.boost.toFixed(1) + 's' : '泡泡风暴', X, y - 67, 22, yellow, 3)
      } else label(Math.floor(p.energy) + '%', x, y, 24, white)
      pill(x - 19, y + 29, 38, 28, 8, ready ? yellow : white, 2.5, ink)
      label('Q', x, y + 44, 22, ink)
    } else
      label(
        p.boost > 0 ? '无敌 ' + p.boost.toFixed(1) : Math.floor(p.energy) + '%',
        W * 0.79 - H * 0.055,
        H * 0.75 + 25,
        25,
        p.energy >= 100 ? yellow : white,
        3
      )
    if (this.banner) {
      let a = this.banner
      c.save()
      c.globalAlpha = Math.min(1, a.t * 3.4)
      c.translate(X, (boss ? (game.guarding ? 206 : 182) : 155) + 11 * clamp((a.max - a.t) * 5, 0, 1))
      let size = 0.88 + 0.12 * Math.min(1, (a.max - a.t) * 9)
      c.scale(size, size)
      label(a.text, 0, 4, 48, ink, 6.2)
      label(a.text, 0, 0, 48, a.color, 4.6)
      if (a.extra) label(a.extra, 0, 52, 23, white, 3.2)
      c.restore()
    }
    if (game.wave === 1 && f < 5.6 && !touch && game.phase === 'battle') {
      c.save()
      c.globalAlpha = clamp((5.6 - f) * 1.14, 0, 1)
      const right = !!game.settings.view
      const hintX = right ? W - 219 : X
      const hintY = right ? H - 164 : H - 175
      const half = right ? 186 : 309
      pill(hintX - half, hintY - 20, half * 2, 40, 20, '#103359dc')
      label(
        locked
          ? right
            ? 'WASD 移动  ·  左键开火  ·  右键瞄准'
            : 'WASD 移动    ·    左键开火    ·    右键瞄准    ·    1 / 2 / 3 切枪'
          : right
            ? '单击锁定鼠标，或用方向键瞄准'
            : '单击锁定鼠标    ·    方向键也能瞄准    ·    空格跳跃',
        hintX,
        hintY,
        18,
        white
      )
      c.restore()
    }
    const warnings = game.mobs.filter(
      (e) =>
        e.wind > 0 &&
        !e.dead &&
        (e.act === 'fissure' ||
          e.act === 'breath' ||
          e.act === 'rain' ||
          e.act === 'laser' ||
          (e.act === 'slam' &&
            (e.type === 3 || Math.hypot(p.x - e.x, p.z - e.z) < (e.style === 'drummer' ? 12 : 8.5))))
    )
    const threats = warnings.filter((e) => game.inDanger(e)).sort((a, b) => a.wind - b.wind)
    const danger = threats[0] || warnings.find((e) => e.act === 'slam') || warnings[0]
    if (danger && game.phase === 'battle' && !p.boost) {
      const slam = danger.act === 'slam'
      const covered = !slam && !threats.length
      const cue = slam
        ? touch
          ? '跳起躲避震荡波'
          : '按空格跳过震荡波'
        : danger.act === 'fissure'
          ? covered
            ? '已离开冰刺区'
            : '冰刺！避开条纹区'
          : danger.act === 'breath'
            ? covered
              ? '已避开龙息'
              : '龙息！侧移或跳跃'
            : danger.act === 'rain'
              ? covered
                ? '已离开落点'
                : '糖果雨！跑出粉色圆圈'
              : covered
                ? '已避开光束'
                : '激光锁定！横移躲避'
      const accent = covered ? mint : yellow
      const y = Y + Math.max(94, 0.133 * H)
      const half = covered ? 88 : 139
      pill(
        X - half,
        y - 21,
        2 * half,
        48,
        17,
        covered ? '#083f48ed' : '#601732e8',
        2.3,
        covered ? '#70ffdb' : '#ff8d99'
      )
      label(cue, X, y - 2, 22, accent)
      const progress = 1 - danger.wind / danger.windTime
      pill(X - half + 15, y + 14, 2 * half - 30, 5, 3, '#ffffff47')
      pill(X - half + 15, y + 14, (2 * half - 30) * progress, 5, 3, accent)
    }
    // Crosshair, hit tick and reload arc
    const over = hit.victim
    let gap = (p.zoom ? 4 : p.gun === 1 ? 17 : 9) + this.spread
    if (hit.blocked && !this.hit && !p.reload && !this.loadFlash) {
      const mark = proj.copy(hit.point).project(cam)
      const mx = X + mark.x * X,
        my = Y - mark.y * Y
      if (
        mark.z > 0 &&
        mark.z < 1 &&
        mx > 10 &&
        mx < W - 10 &&
        my > 10 &&
        my < H - 10 &&
        Math.hypot(mx - X, my - Y) > 18
      ) {
        for (const s of [-1, 1]) {
          line(mx - 5, my - 5 * s, mx + 5, my + 5 * s, ink, 6)
          line(mx - 5, my - 5 * s, mx + 5, my + 5 * s, '#ff9848', 3)
        }
      }
      label('掩体阻挡', X, Y + 54, 17.8, '#ffd66c', 2.6)
    }
    const col = over ? '#ffec3e' : hit.blocked ? '#ff9b44' : white
    c.save()
    c.translate(X, Y)
    for (let i = 0; i < 4; i++) {
      c.rotate(PI / 2)
      line(0, gap, 0, gap + 9, ink, 5.8)
      line(0, gap, 0, gap + 9, col, 2.8)
    }
    circ(0, 0, 2.36, col, 1.45, ink)
    if (this.hit || this.kill) {
      c.save()
      c.rotate(PI / 4)
      for (let i = 0; i < 4; i++) {
        c.rotate(PI / 2)
        line(0, 8, 0, 21, ink, 6.2)
        line(0, 8, 0, 21, this.kill ? coral : this.crit ? yellow : mint, 3.66)
      }
      c.restore()
    }
    if (p.reload > 0) {
      const { progress, available, ready } = loadWindow(p)
      const a = -PI / 2 + TAU * progress
      circ(0, 0, 34, null, 8, ink)
      if (available)
        circ(
          0,
          0,
          34,
          null,
          ready ? 9 : 6,
          yellow,
          TAU * quickLoad.from - PI / 2,
          TAU * quickLoad.to - PI / 2
        )
      circ(0, 0, 34, null, 2.6, cyan, -PI / 2, a)
      circ(34 * Math.cos(a), 34 * Math.sin(a), ready ? 7.1 : 5.3, ready ? yellow : white, 2.4, ink)
      label(
        ready
          ? touch
            ? '现在点装填！'
            : '现在按 R！'
          : available
            ? touch
              ? '黄区再点装填'
              : '黄区再按 R'
            : '装填中',
        0,
        60,
        ready ? 20.4 : 18.4,
        available ? yellow : white,
        2.54
      )
    } else if (this.loadFlash) {
      c.globalAlpha = clamp(this.loadFlash * 4, 0, 1)
      label('完美装填！ 伤害 +30%', 0, 56, 19.1, yellow, 2.7)
    }
    c.restore()
    c.restore()
  }
  ability(id, player, x, y, time) {
    const spec = skills[id],
      { left, active, ready, progress } = skillState(player, id)
    const { pill, circ, poly, line, label } = this.g
    const c = this.c
    const on = active > 0,
      ring = on || ready ? spec.color : '#81a5cd'
    const sprint = id === 'sprint',
      pulse = this.flare[id]
    c.save()
    c.translate(x + this.fail[id] * 18 * Math.sin(47 * time), y)
    if (pulse > 0) {
      c.save()
      c.globalAlpha = Math.min(0.95, pulse * 2)
      const extend = (1 - pulse / 0.88) * 11
      pill(-71 - extend, -34 - extend, 142 + extend * 2, 68 + extend * 2, 29 + extend, null, 3, ring)
      c.restore()
    }
    pill(-70, -29, 140, 61, 21, '#05204763')
    pill(-70, -32, 140, 60, 21, deep, 2.6, on ? ring : white)
    circ(-40, -2, 22.4, on ? ring : ready ? ring : '#36577e', 1.6, on ? white : ink)
    if (ready) {
      if (sprint) {
        for (const sx of [-0.5, 0.5]) {
          const xx = -40 + sx * 12
          poly(
            [
              [xx - 9, -13],
              [xx - 1, -13],
              [xx + 7, -2],
              [xx - 1, 9],
              [xx - 9, 9],
              [xx - 1, -2],
            ],
            ink
          )
        }
      } else {
        for (let j = -1; j <= 1; j++) {
          const a = -43 + j * 6.5
          line(a - 4, 5 + Math.abs(j) * 2, a + 5, -11 + Math.abs(j) * 3, ink, 4.9)
          line(a - 4, 5 + Math.abs(j) * 2, a - 2, 2 + Math.abs(j) * 2, white, 2.1)
        }
      }
    } else {
      circ(-40, -2, 20.6, null, 3, on ? white : spec.color, -PI / 2, -PI / 2 + TAU * progress)
      label(
        on ? Math.max(0.1, active).toFixed(1) : Math.ceil(left),
        -40,
        -2,
        on ? 19.7 : 22,
        on ? ink : white
      )
    }
    label(spec.short, 7, -9, 19.7, on ? ring : white)
    pill(32, -22, 26, 26, 7, this.fail[id] ? coral : ready || on ? white : '#7995b7')
    label(spec.key, 45, -8, 19.8, ink)
    pill(-11, 9, 69, 8, 4, '#071f43')
    pill(-10, 10, 67 * progress, 6, 3, ring)
    if (on) {
      const gain = (sprint ? '移速' : '射速') + ' +' + spec.percent + '%'
      label(gain, 0, -52, 18, ring, 2.8)
    }
    c.restore()
  }
}
