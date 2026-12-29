import { V, P } from './kit.js'
import { TAU, clamp, mix, delta, aimAt, distance } from './space.js'
import { drawMap } from './cartography.js'
import { weapons } from './sim.js'
import { stamp, two } from './ui.js'

const white = '#f4f9ff',
  muted = '#cadbea',
  gold = '#ffc464',
  blue = '#72e6fc',
  red = '#ff6554'
const clear = '#06132000',
  dark = '#06101ecb'
const axis = V(),
  obj = V()
const font = '"Microsoft YaHei UI","Microsoft YaHei",sans-serif'
function path(points) {
  return new Path2D(points)
}
const carIcon = path(
  'M -7 -2 L -5 -6 H 5 L 7 -2 L 9 -1 L 9 4 H 7 V 6 H 4 V 4 H -4 V 6 H -7 V 4 H -9 V -1 Z M -5 -2 H 5 L 4 -4 H -4 Z M -7 0 H -4 V 2 H -7 Z M 7 0 H 4 V 2 H 7 Z'
)
const emp = path('M 2 -12 L -8 2 H -1 L -2 12 L 9 -3 H 2 Z')
const ret = path('M 0 -8 L 8 0 L 0 8 L -8 0 Z M 0 -4 L -4 0 L 0 4 L 4 0 Z')
const player = path('M 0 -9 L 6 6 L 0 3 L -6 6 Z')
const badge = path('M0 -11L10 -7V0Q9 7 0 12Q-9 7 -10 0V-7Z M-6 -3L0 -6L6 -3V1L0 -2L-6 1Z')
const star = path('M -6 -6 L 0 -3 L 6 -6 L 6 1 L 0 5 L -6 1 Z')
const weaponIcons = [
  path(
    'M0 6L15 5L19 3H24V0H34V3H40V5H68V7H82V10H68V12H48L51 22H43L40 12H33L29 14L27 20L20 19L23 11L16 10L2 16H0Z'
  ),
  path(
    'M4 7H20V5H24V3H33V5H42V3H44V6H61V8H72V11H61V13H51L55 20H50L46 13H38L35 23H28L31 13H25L19 20H13L17 12H13V10H7V16H4Z'
  ),
  path(
    'M-5 7H16L18 5H25V4H21V1H26V2H40V0H48V5H44V7H63V8H83V7H90V11H83V10H62V13H45L46 18H38L36 13H30L23 20H18L21 13H13L-5 19Z'
  ),
]
export class Hud {
  constructor(game) {
    this.g = game
    this.c = document.getElementById('hud')
    this.x = this.c.getContext('2d')
    this.numbers = []
    this.reset()
  }
  resize() {
    const w = innerWidth,
      h = innerHeight
    const scale = clamp(Math.min(w / 1220, h / 700), 0.62, 2.2)
    const dpr = Math.min(devicePixelRatio, 1.6, 2450 / w)
    this.c.width = Math.round(w * dpr)
    this.c.height = Math.round(h * dpr)
    this.w = w / scale
    this.h = h / scale
    this.x.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)
    this.x.textBaseline = 'middle'
    this.x.lineJoin = 'round'
    this.x.lineCap = 'round'
    this.drop()
  }
  reset() {
    this.big = false
    this.cursor = null
    this.plan = null
    this.arrival = null
    this.visible = true
    this.c.hidden = true
    this.hit = this.hurt = this.blast = this.pulse = 0
    this.numbers.length = 0
    this.count = 0
  }
  drop(value = true) {
    const c = this.x
    c.shadowBlur = value ? 5 : 0
    c.shadowOffsetY = value ? 1 : 0
    c.shadowColor = '#020810ef'
  }
  text(str, x, y, size = 14, fill = white, weight = 600, align = 'left', family = font) {
    const c = this.x
    c.font = weight + ' ' + size + 'px ' + family
    c.textAlign = align
    c.fillStyle = fill
    c.fillText(str, x, y)
  }
  fig(str, x, y, size = 14, fill = white, align = 'left', weight = 700) {
    this.text(str, x, y, size, fill, weight, align, 'Arial,sans-serif')
  }
  rect(x, y, w, h, color) {
    const c = this.x
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  line(x, y, xx, yy, color, w = 1) {
    const c = this.x
    c.strokeStyle = color
    c.lineWidth = w
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(xx, yy)
    c.stroke()
  }
  dot(x, y, r, fill, border, thick = 1) {
    const c = this.x
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    if (border) {
      c.strokeStyle = border
      c.lineWidth = thick
      c.stroke()
    }
  }
  ring(x, y, r, a, b, color, w = 2) {
    const c = this.x
    c.strokeStyle = color
    c.lineWidth = w
    c.beginPath()
    c.arc(x, y, r, a, b)
    c.stroke()
  }
  icon(p, x, y, color, scale = 1, rot = 0, outline = false) {
    const c = this.x
    c.save()
    c.translate(x, y)
    if (rot) c.rotate(rot)
    c.scale(scale, scale)
    if (outline) {
      c.lineWidth = 2.1
      c.strokeStyle = '#071223'
      c.stroke(p)
    }
    c.fillStyle = color
    c.fill(p, 'evenodd')
    c.restore()
  }
  gradient(x, y, w, h, from = dark, to = clear) {
    const f = this.x.createLinearGradient(x, 0, x + w, 0)
    f.addColorStop(0, from)
    f.addColorStop(1, to)
    this.rect(x, y, w, h, f)
  }
  key(str, x, y) {
    const w = Math.max(22, 9 * str.length + 10)
    this.rect(x - w / 2, y - 10, w, 20, '#081524ce')
    this.x.strokeStyle = '#e7f2ffac'
    this.x.lineWidth = 1
    this.x.strokeRect(x - w / 2, y - 10, w, 20)
    this.fig(str, x, y + 0.6, 12.5, white, 'center')
  }
  cue(ev) {
    if (ev.type === 'shot' && ev.hit) {
      this.hit = 0.14
      this.hpColor = ev.kill ? red : ev.crit ? gold : white
      const prev = this.numbers.find((n) => n.time > 0.28 && distance(n.pos, ev.to) < 3.2)
      if (prev) {
        prev.amount += ev.damage
        prev.time = 0.6
        prev.pos = ev.to
        prev.crit = prev.crit || ev.crit
      } else this.numbers.push({ pos: ev.to, amount: ev.damage, crit: ev.crit, time: 0.6, offset: 21 })
    }
    if (ev.type === 'hurt') {
      this.hurt = 0.89
      this.angle = aimAt(this.g.sim.p, ev.from)
    }
    if (ev.type === 'blast') {
      this.blast = 1.32
      this.value = ev.points || (ev.size > 2 ? 1200 : ev.size > 1 ? 220 : 100)
    }
    if (ev.type === 'emp') this.pulse = 0.69
    if (ev.type === 'travel') {
      this.arrival = { from: ev.from.name, to: ev.to.name, start: this.g.sim.time }
      this.numbers.length = 0
      this.hurt = this.hit = this.pulse = 0
    }
  }
  compass() {
    if (this.w < 840) return
    const { input, sim, circuit } = this.g
    const c = this.x,
      w = this.w / 2
    const head = (input.yaw * 180) / Math.PI
    c.save()
    c.translate(w, 32)
    const space = 3.6
    const guide = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
    for (let n = Math.floor(head / 5) - 10; n <= Math.ceil(head / 5) + 10; n++) {
      const x = (n * 5 - head) * space
      c.globalAlpha = clamp((180 - Math.abs(x)) / 61, 0, 0.95)
      const deg = ((n % 72) + 72) % 72
      this.line(x, -6, x, deg % 3 ? -3 : 0, '#ecf4ffb7', deg % 3 ? 1 : 1.4)
      if (deg % 9 === 0) this.fig(guide[deg / 9], x, 12, deg % 18 ? 11 : 13, deg === 0 ? gold : white, 'center')
    }
    c.globalAlpha = 1
    this.line(-4, -14, 0, -10, gold, 2)
    this.line(4, -14, 0, -10, gold, 2)
    const markers = [...sim.enemies]
    if (this.g.destination) markers.push(this.g.destination)
    for (const e of markers)
      if (!e.dead) {
        const d = (delta(aimAt(sim.p, e), input.yaw) * 180) / Math.PI
        if (Math.abs(d) > 50) continue
        if (e === this.g.destination) this.icon(ret, d * space, -6, gold, 0.75)
        else this.dot(d * space, -6, 2.5, e.stun ? blue : red, '#421416')
      }
    c.restore()
  }
  objective() {
    const { circuit: r, sim: s, profile: m, tour, record, space } = this.g
    const p = s.p,
      c = this.x
    const mission = s.active && !s.tethered
    let label = s.free ? '自由巡游　·　' + m.short : '行动  ' + two(s.stage + 1) + ' / ' + two(s.targets.length)
    let title = s.title,
      note = '',
      fill = null
    let accent = gold
    const chase = this.g.pursuit
    if (chase.running || chase.finished) {
      accent = chase.won || chase.ready ? '#78ffce' : chase.finished ? '#ff9188' : '#82cdff'
      label = '巡警联训　/　' + (m.id === 'campus' ? '环校追缉' : '滨海追缉')
      if (chase.finished) {
        title = chase.won ? '追缉完成' : '演练超时'
        note = chase.won
          ? stamp(chase.time, true) + '　最快 ' + stamp(record.pursuit, true)
          : '命中 ' + chase.hits + ' / 3　·　X 再试一次'
      } else if (chase.started) {
        title = '命中 ' + chase.hits + ' / 3　  ' + stamp(Math.ceil(chase.limit - chase.time))
        note = chase.cooldown ? '再次脉冲　' + chase.cooldown.toFixed(1) + ' s' : '保持靶车在前方 30 米内'
        fill = chase.hits / chase.goal
        if (chase.limit - chase.time < 10) accent = red
      } else {
        title = chase.gate.name
        note = chase.hint
      }
    } else if (s.incident) {
      label = m.job.title + '　/　第 ' + s.wave + ' 批 · 共 3 批'
      note = s.objective.text
      fill = s.objective.progress
    } else if (s.endless) {
      const mode = s.endless
      label = '极限增援　/　' + s.target.name
      if (mode.isBoss) accent = '#ff8675'
      note = s.objective.text
      fill = s.active ? s.objective.progress : null
      if (mode.rapid > 0) note += '　极速 ' + Math.ceil(mode.rapid) + ' s'
      if (mode.countdown > 0 && !s.tethered) {
        this.text('第 ' + mode.wave + ' 波', this.w / 2, 101, 19, white, 760, 'center')
        this.fig(Math.ceil(mode.countdown), this.w / 2, 147, 41, accent, 'center', 850)
        this.text(
          mode.boost || (mode.isBoss ? '首领来袭' : '守住青色光圈'),
          this.w / 2,
          184,
          14.3,
          white,
          600,
          'center'
        )
      }
    } else if (r.running || r.finished) {
      const course = m.id === 'campus' ? '环校计时' : '环城计时'
      label =
        course +
        (r.finished
          ? '　·　' + r.medal
          : r.started
            ? '　' + two(r.index) + ' / ' + (r.points.length - 1)
            : '　·　准备')
      title = r.target?.name || '挑战完成'
      note =
        stamp(r.time, true) +
        (r.finished
          ? '　最快 ' + stamp(record.race, true)
          : r.target
            ? '　' + Math.ceil(distance(p, r.target)) + ' m'
            : '')
      fill = r.finished ? 1 : r.index / r.points.length
    } else if (s.free) {
      title = space.district(p).name
      note = p.driving ? 'T  计时赛　 X  追缉演练' : 'L  支线　Y  体验　N  取景　M  地图'
      if (this.g.jobNearby || tour.site === m.job) {
        title = m.job.title
        label = '支线任务　/　' + m.job.name
        accent = '#76f4dd'
        note = this.g.jobNearby
          ? 'E　' + m.job.action
          : tour.waypoint?.kind === 'stop'
            ? '在' + tour.waypoint.name + '按 E 乘车'
            : Math.ceil(distance(p, m.job)) + ' m　·　' + (s.car ? '到达后下车按 E' : 'L  取消导航')
      } else if (tour.site === m.activity || this.g.outings?.nearby) {
        label = m.activity.area + '　·　特色体验'
        title = m.activity.name
        accent = '#ffcb88'
        note = this.g.outings?.nearby
          ? '按 E 开始　·　再按 E 离开'
          : tour.waypoint?.kind === 'stop'
            ? '在' + tour.waypoint.name + '按 E 乘车'
            : Math.ceil(distance(p, m.activity)) + ' m　' + (s.car ? '步行前往活动点' : 'Y  退出导航')
      } else if (tour.site?.kind === 'pin' || tour.site?.kind === 'stop') {
        title = tour.site.kind === 'pin' ? space.district(tour.site).name : tour.site.name
        label = tour.site.kind === 'pin' ? '自定路标　/　导航' : '快速接驳'
        note =
          tour.waypoint?.kind === 'stop'
            ? '在' + tour.waypoint.name + '按 E 乘车'
            : Math.ceil(distance(p, tour.site)) + ' m　·　M  更改导航'
      } else if (tour.site || tour.close) {
        const site = tour.site || tour.close
        accent = '#d5b6ff'
        label = '街景图鉴　' + tour.count + ' / ' + tour.sights.length
        title = site.name
        note =
          tour.close === site
            ? 'G  进入摄影　·　回车收录'
            : tour.waypoint?.kind === 'stop'
              ? '在' + tour.waypoint.name + '按 E 乘车'
              : Math.ceil(distance(p, site)) + ' m　' + (s.car ? '到达后下车拍照' : 'N  换取景点')
      }
    } else {
      const o = s.objective
      if (mission) {
        label += '　·　' + s.target.name
        note = o.text
        fill = o.kind === 'boss' || o.done || o.progress >= 1 ? 1 - s.remaining / s.total : o.progress
        if (o.inside) accent = '#69f8d7'
      } else {
        label += '　·　' + m.title
        note = Math.ceil(distance(p, s.waypoint || s.target)) + ' m　' + o.text
      }
    }
    if (s.car && this.g.gps.tip && !r.started && (!chase.started || chase.gap > 47)) note = this.g.gps.tip
    c.save()
    c.translate(30, 29)
    this.drop(false)
    this.gradient(-7, -8, 339, fill != null ? 99 : 82, '#03111fee')
    this.rect(-6, -7, 3, fill != null ? 92 : 80, accent)
    this.drop()
    this.text(label, 10, 5, 13.6, accent, 700)
    this.text(title, 9, 31, 21, white, 750)
    this.text(note, 10, 59, 13.8, muted, 570)
    if (fill != null) {
      this.drop(false)
      this.rect(10, 77, 202, 4, '#d6f2ff4f')
      this.rect(10, 77, 202 * clamp(fill, 0, 1), 4, accent)
    }
    c.restore()
    if (!s.free) {
      this.fig(String(s.score).padStart(5, '0'), this.w - 30, 44, 24, white, 'right', 'italic 800')
      this.text('得分', this.w - 115, 46, 12.5, gold, 600, 'right')
      if (this.blast > 0) {
        c.globalAlpha = Math.min(1, this.blast * 3)
        this.text('摧毁  +' + this.value, this.w - 30, 71, 14, gold, 700, 'right')
        c.globalAlpha = 1
      }
      const boss = s.boss
      if (boss && !boss.dead) {
        const w = Math.min(this.w * 0.32, 353)
        this.text(boss.name + '　·　阶段 ' + boss.phase, this.w / 2, 78, 14, white, 750, 'center')
        this.rect((this.w - w) / 2, 93, w, 6, '#0e1828e7')
        this.rect((this.w - w) / 2, 93, (w * boss.hp) / boss.maxHp, 6, red)
        for (let i = 1; i < 3; i++) this.rect((this.w - w) / 2 + (w * i) / 3, 92, 2, 8, '#192735')
      }
    }
  }
  map(big = false) {
    drawMap(this, big)
  }
  mapPointer(e) {
    if (!this.plan?.active) return
    const x = this.w / innerWidth,
      y = this.h / innerHeight
    if (this.g.input.locked) {
      if (!this.cursor) this.cursor = { x: this.plan.cx, y: this.plan.cy }
      if (!Number.isFinite(e.movementX + e.movementY)) return
      this.cursor.initial = false
      this.cursor.x = clamp(this.cursor.x + e.movementX * x, 3, this.w - 3)
      this.cursor.y = clamp(this.cursor.y + e.movementY * y, 3, this.h - 3)
    } else this.cursor = { x: e.clientX * x, y: e.clientY * y }
    this.g.invalidate()
  }
  mapClick(e) {
    const { g, plan: q } = this
    if (!this.big || !q?.active || !g.sim.free || g.sim.racing) return
    if (e.button === 2) {
      g.tour.select(-1)
      g.toggleMap()
      return
    }
    if (e.button !== 0) return
    if (!g.input.locked) this.mapPointer(e)
    const { x, y } = this.cursor || q
    const pad = q.rows.find((row) => x >= row.left && x <= row.right && Math.abs(y - row.y) < row.height * 0.5)
    if (pad?.express != null) {
      g.express(pad.express)
      return
    }
    if (pad) g.tour.select(pad.index)
    else if (Math.abs(x - q.cx) <= q.w * 0.5 && Math.abs(y - q.cy) <= q.d * 0.5) {
      if (!g.tour.pin(q.centre.x + (x - q.cx) / q.k, q.centre.z + (y - q.cy) / q.k)) return
    } else return
    g.toggleMap()
  }

  vitals() {
    const { sim: s } = this.g,
      p = s.p,
      c = this.x
    c.save()
    c.translate(this.w - 32, this.h - 31)
    this.drop(false)
    this.gradient(-257, -118, 283, 139, clear, '#05162853')
    this.gradient(-213, -20, 213, 27, clear, '#061322ab')
    this.drop()
    const hp = p.hp / p.maxHp
    const ready = hp < 0.28 ? red : white
    this.rect(-181, -11, 5, 15, ready)
    this.rect(-186, -6, 15, 5, ready)
    this.fig(Math.ceil(p.hp), -4, -3, 18.6, ready, 'right', 'italic 800')
    this.rect(-157, -7, 111, 7, '#0e172bd9')
    this.rect(-157, -7, 111 * hp, 7, hp < 0.28 ? red : '#b6f8dc')
    for (let i = 1; i < 5; i++) this.rect(-157 + (111 * i) / 5, -7, 1, 7, '#081626b8')
    if (p.driving && this.g.cabin) {
      if (s.free) {
        c.restore()
        return
      }
    } else if (p.driving) {
      const speed = Math.round(Math.abs(s.car.speed) * 3.6)
      this.fig(speed, -5, -69, 55, white, 'right', 'italic 800')
      this.fig(s.car.speed < -0.1 ? 'R' : 'D', -164, -70, 21, gold, 'center')
      this.fig('KM/H', -3, -30, 13, gold, 'right')
      for (let i = 0; i < 21; i++)
        this.rect(-181 + i * 6.4, -35, 4.4, 8, i / 21 < speed / 98 ? gold : '#d8e7ff67')
    } else {
      const w = weapons[p.gun],
        low = p.ammo < 0.23 * p.mag,
        f = p.reload
      this.icon(weaponIcons[p.gun], -181, -89, white, 0.97)
      this.fig(w.name, -182, -46, 18, white)
      this.fig(two(p.ammo), -48, -66, 47, low ? gold : white, 'right', 'italic 800')
      this.fig('/ ' + p.mag, -4, -56, 16, muted, 'right')
      this.drop(false)
      for (let i = 0; i < p.mag; i++)
        this.rect(
          -181 + (i * 178) / p.mag,
          -37,
          Math.max(1, 178 / p.mag - 1.5),
          8,
          i < p.ammo ? (low ? gold : white) : '#e4edf74f'
        )
      if (low || f) {
        this.drop()
        this.text(f ? '换弹中' : 'R  换弹', -3, -111, 14, gold, 700, 'right')
      }
    }
    this.drop()
    if (this.g.pursuit.running) {
      c.restore()
      return
    }
    if (p.driving && this.g.cabin) c.translate(215, -64)
    const color = p.emp ? muted : blue
    this.dot(-238, -57, 25, '#071523be', '#a8c9dd62', 2)
    this.ring(-238, -57, 25, -P, -P + TAU * (1 - p.emp / p.empMax), color, 2.6)
    if (!p.emp) this.icon(emp, -238, -57, blue, 1.1)
    else this.fig(Math.ceil(p.emp), -238, -56, 20, white, 'center')
    this.key('Q', -238, -17)
    if (!s.free) {
      const active = p.supportTime > 0
      const tint = active ? '#66ffcf' : p.support > 0 ? muted : '#8fbdff'
      this.dot(-302, -57, 25, '#071523d9', '#a8c9dd62', 2)
      this.ring(-302, -57, 25, -P, -P + TAU * (1 - p.support / p.supportMax), tint, 2.6)
      if (!p.support || active) this.icon(badge, -302, -57, tint, 1.09)
      else this.fig(Math.ceil(p.support), -302, -56, 20, white, 'center')
      this.key('X', -302, -17)
      this.text(
        active ? '支援 ' + Math.ceil(p.supportTime) + 's' : '巡警',
        -302,
        -97,
        12.5,
        tint,
        650,
        'center'
      )
      this.text('脉冲', -238, -97, 12.5, blue, 650, 'center')
    }
    c.restore()
  }
  projected(v, y = 0) {
    obj.set(v.x, v.y + y, v.z).project(this.g.r.camera)
    if (obj.z < 0 || obj.z > 1 || Math.abs(obj.x) > 1 || Math.abs(obj.y) > 1) return null
    return [((obj.x + 1) * this.w) / 2, ((1 - obj.y) * this.h) / 2]
  }
  characters() {
    const { sim: s, circuit, space, r, input } = this.g,
      p = s.p
    const cx = this.w / 2,
      cy = this.h / 2,
      c = this.x
    let closest = null,
      ds = Infinity,
      shown = 0
    const aim = s.aimTarget
    for (const e of s.enemies) {
      if (e.dead) continue
      const dist = distance(p, e)
      if (dist < ds) {
        ds = dist
        closest = e
      }
      const xy = this.projected(e, e.ground ? e.height + (e.feet || 0) - e.y + 0.087 : e.r * 0.7)
      if (!xy) continue
      const len = axis.subVectors(e, r.camera.position).length()
      if (space.ray(r.camera.position, axis.normalize(), len, 0.015, s.car) < len - e.r * 0.5) continue
      shown++
      let [x, y] = xy
      y -= 13
      if (y < 75) y = 76
      const color = e.stun > 0 ? blue : e.relay || aim === e ? gold : e.charge > 0.47 ? '#ff4738' : '#ff7565'
      this.icon(star, x, y, color, e === s.boss ? 1.17 : 0.87, 0, true)
      if (e.shield > 0) {
        this.rect(x - 24, y - 19, 48, 3, '#0b1c34da')
        this.rect(x - 24, y - 19, 48 * e.shield, 3, blue)
      }
      if (e.relay || (e.ground && (dist < 15 || e.charge > 0.32)) || aim === e) {
        if (!e.stun) {
          const text =
            e.type === 3 && e.charge > 0.27
              ? '即将扑击'
              : e.type === 4 && e.shield > 0.08
                ? '盾卫 · Q 破盾'
                : e.name
          this.text(text, x, y - (e.shield > 0 ? 31 : 25), 12.5, e.relay ? gold : white, 650, 'center')
        }
      }
      if (e.hp < e.maxHp || aim === e || e.charge > 0.26) {
        const w = e.type === 0 ? 36 : 54
        this.rect(x - w / 2 - 1, y - 14, w + 2, 4.5, dark)
        this.rect(x - w / 2, y - 13, (w * e.hp) / e.maxHp, 2.5, color)
      }
      if (e.charge > 0.12) {
        this.ring(x, y, 10, -P, -P + TAU * e.charge, red, 2)
      } else if (e.stun > 0.25) {
        const dog = e.type === 3 && !s.companion && !s.car
        const message = dog ? (s.linkable === e ? 'E  接管' : '靠近接管') : '干扰'
        this.text(message, x, y - 27, 12.5, dog ? '#74ffcb' : blue, 700, 'center')
      }
    }
    if (s.endless)
      for (const item of s.pickups) {
        const pos = this.projected(item, 2.04)
        if (!pos) continue
        const d = distance(item, p)
        if (d > 25 && s.active) continue
        const [x, y] = pos
        if (y < 125 || (Math.abs(x - cx) < 22 && Math.abs(y - cy) < 33)) continue
        const [label, tint] =
          item.kind === 'health' ? ['急救', '#72ffd7'] : item.kind === 'rapid' ? ['极速', gold] : ['充能', blue]
        this.rect(x - 26, y - 10, 52, 20, '#04152ec5')
        this.text(label, x, y, 13.4, tint, 640, 'center')
      }
    if (s.companion) {
      const dog = s.companion,
        green = '#72ffd6'
      const xy = this.projected(dog, 1.09)
      if (xy && xy[1] > 109) {
        const [x, y] = xy
        this.dot(x, y, 9, '#071a2cd9', green, 1)
        this.icon(badge, x, y, green, 0.62)
        this.text('友方机械犬', x, y - 20, 12, green, 650, 'center')
      }
      this.rect(this.w - 169, 93, 141, 31, '#031829c2')
      this.text('机械犬  ' + Math.ceil(dog.leash) + ' s', this.w - 99, 104, 13.35, green, 680, 'center')
      this.rect(this.w - 158, 117, (119 * dog.leash) / 24, 2.6, green)
    }
    if (!p.driving && !s.endless && !s.incident)
      for (const car of s.cars) {
        const d = distance(p, car)
        if (d > 56 || car === s.nearCar) continue
        const rest = { x: car.x - 0.8 * Math.sin(car.yaw), z: car.z + 0.8 * Math.cos(car.yaw), y: 1.91 }
        const len = axis.subVectors(rest, r.camera.position).length()
        if (space.ray(r.camera.position, axis.normalize(), len, 0, car) < len - 0.1) continue
        const xy = this.projected(rest)
        if (!xy) continue
        const [x, y] = xy
        this.dot(x, y, 12, '#071a2dd9', '#97deec9c')
        this.icon(carIcon, x, y, blue, 0.84)
      }
    for (const ally of s.allies) {
      if (ally.dead || distance(p, ally) > 38) continue
      const point = { x: ally.x, z: ally.z, y: (ally.feet || 0) + 2.12 }
      const xy = this.projected(point)
      if (!xy) continue
      const len = axis.subVectors(point, r.camera.position).length()
      if (space.ray(r.camera.position, axis.normalize(), len, 0.01, s.car) < len - 0.21) continue
      const [x, y] = xy,
        col = ally.support ? '#6effd7' : '#94cbff'
      this.icon(badge, x, y, col, 0.73, 0, true)
      if (ally.support || distance(p, ally) < 19) this.text('巡警', x, y - 18, 11.8, col, 700, 'center')
    }
    if (!s.endless && !s.incident)
      for (const stop of s.stops) {
        const d = distance(stop, p)
        if (d > 49 || stop === s.nearStop || stop === this.g.destination || s.racing) continue
        const xy = this.projected(stop, 4.8)
        if (!xy) continue
        const [x, y] = xy
        this.rect(x - 43, y - 11, 86, 22, '#051c2ac9')
        this.text('⇄ ' + stop.name, x, y, 12.7, '#74fee2', 650, 'center')
      }
    if (s.free && !s.racing && !this.g.outings?.nearby) {
      const job = this.g.profile.job
      if (!this.g.jobNearby && distance(p, job) < 48 && job !== this.g.destination) {
        const xy = this.projected(job, 2.28)
        if (xy) {
          this.rect(xy[0] - 69, xy[1] - 12, 138, 24, '#081f26df')
          this.text('!  ' + job.title, xy[0], xy[1], 13.6, '#76f4dd', 680, 'center')
        }
      }
      const point = this.g.profile.activity
      if (distance(p, point) < 46 && point !== this.g.destination) {
        const xy = this.projected(point, 2.6)
        if (xy) {
          this.rect(xy[0] - 57, xy[1] - 12, 114, 24, '#141a24db')
          this.text('★ ' + point.name, xy[0], xy[1], 13.8, gold, 650, 'center')
        }
      }
    }
    const point = this.g.gps.next
    const target = point
      ? { ...point, name: point === this.g.gps.parking ? '停车点' : point.road }
      : this.g.destination
    const dst =
      target &&
      !(
        s.objective?.inside ||
        this.g.outings?.nearby ||
        (target.kind === 'job' && this.g.jobNearby) ||
        (target.kind === 'sight' && this.g.tour.close === target)
      )
        ? target
        : null
    if (dst || (!shown && closest)) {
      const focus = dst || closest,
        d = distance(p, focus)
      const pos = this.projected({
        x: focus.x,
        z: focus.z,
        y: dst?.kind === 'pursuit' ? 3.55 : dst ? 2.9 : focus.y,
      })
      const chase = this.g.pursuit
      const color =
        dst?.kind === 'pursuit'
          ? chase.ready
            ? '#59ffcd'
            : '#ff8551'
          : dst
            ? dst.kind === 'stop'
              ? '#65ffe4'
              : dst.kind === 'sight'
                ? '#e4c2ff'
                : gold
            : red
      let x,
        y,
        rot = 0
      if (pos) {
        x = clamp(pos[0], 48, this.w - 48)
        y = clamp(pos[1] - 16, 111, this.h - 117)
      } else {
        const dir = delta(aimAt(p, focus), input.yaw)
        rot = dir > 0 ? P : -P
        x = dir > 0 ? this.w - 48 : 48
        y = cy
      }
      this.dot(x, y, 14, '#0a1427c2', color, 1.3)
      this.icon(pos ? ret : player, x, y, color, 1, rot)
      this.fig(Math.ceil(d) + ' m', x, y + 30, 14, color, 'center')
      if (dst?.kind === 'pursuit' && pos) {
        this.ring(x, y, 18.5, -P, -P + TAU * chase.charge, color, 2.2)
        if (chase.ready) {
          this.key('Q', x, y)
        }
      }
      if (dst?.name && !circuit.running && d > 8) {
        this.text(
          dst.kind === 'pursuit' && chase.ready ? '已锁定' : dst.name,
          clamp(x, 78, this.w - 78),
          y - 28,
          13,
          color,
          650,
          'center'
        )
      }
    }
    if (!p.driving && !p.atDesk) {
      c.save()
      c.translate(cx, cy)
      const gap = 7 + 16 * s.swing + 4 * p.kick + p.speed * 0.85
      if (p.aim < 0.86) {
        c.globalAlpha = 1 - p.aim
        for (let i = 0; i < 4; i++) {
          c.rotate(P)
          this.line(gap, 0, gap + 7, 0, '#030911ec', 4.2)
          this.line(gap + 0.34, 0, gap + 6.7, 0, white, 2.15)
        }
        c.globalAlpha = 1
      }
      this.dot(
        0,
        0,
        p.aim > 0.85 && p.first ? 1.45 : 2.4,
        aim ? red : p.first && p.aim > 0.8 ? '#ff6145' : white,
        '#111b24dc',
        1.15
      )
      if (this.hit > 0) {
        c.save()
        c.rotate(P / 2)
        for (let i = 0; i < 4; i++) {
          c.rotate(P)
          this.line(10, 0, 18, 0, this.hpColor, 2.25)
        }
        c.restore()
      }
      if (p.reload) this.ring(0, 0, 25, -P, -P + TAU * p.reload, gold, 2.3)
      c.restore()
    }
    if (this.hurt > 0) {
      const a = delta(this.angle, input.yaw) - P
      c.globalAlpha = this.hurt
      this.ring(cx, cy, 82, a - 0.19, a + 0.19, '#ff4029', 5.5)
      this.ring(cx, cy, 90, a - 0.088, a + 0.088, '#ff8667', 2)
      c.globalAlpha = 1
    }
    for (const n of this.numbers) {
      const v = this.projected(n.pos)
      if (!v) continue
      c.globalAlpha = clamp(n.time * 5, 0, 1)
      this.fig(
        n.amount,
        v[0] + n.offset,
        v[1] - 19 - (0.6 - n.time) * 47,
        n.crit ? 20 : 16,
        n.crit ? gold : white,
        'left',
        'italic 800'
      )
      c.globalAlpha = 1
    }
  }
  intercept() {
    const event = this.g.pursuit
    const enabled = event.ready,
      acquiring = event.link && !event.cooldown
    const hue = enabled ? '#68ffd0' : acquiring ? '#8ddfff' : white
    const x = this.w / 2,
      y = 104
    this.rect(x - 121, y - 21, 242, 53, '#081b2cc7')
    this.key('Q', x - 96, y + 1)
    this.text(
      enabled
        ? '释放脉冲'
        : event.cooldown
          ? '脉冲冷却'
          : event.gap > event.range
            ? '追上靶车'
            : acquiring
              ? '正在锁定'
              : '转向靶车',
      x - 72,
      y,
      16,
      hue,
      740
    )
    this.fig(Math.ceil(event.gap) + ' m', x + 102, y, 15, hue, 'right')
    const q = event.cooldown ? 1 - event.cooldown / 5.6 : event.charge
    this.rect(x - 103, y + 18, 206, 4, '#547389')
    this.rect(x - 103, y + 18, q * 206, 4, hue)
  }
  station(t) {
    const { from, to } = this.arrival
    const c = this.x,
      mint = '#75ffe1',
      x = this.w / 2,
      y = this.h * 0.735
    const walk = clamp(t * 2.15, 0, 1),
      v = 1 - (1 - walk) ** 3
    c.save()
    c.translate(x, y + 8 * (1 - v))
    c.globalAlpha = clamp((1.97 - t) * 3, 0, 1)
    this.drop(false)
    this.rect(-162, -22, 324, 44, '#051829e6')
    this.rect(-162, -22, 3, 44, mint)
    this.text(from, -144, 0, 14.6, muted, 620)
    this.line(-30, 0, 29, 0, '#3a686e', 1.8)
    this.line(-30, 0, -30 + 59 * v, 0, mint, 1.8)
    this.dot(-30, 0, 3, mint)
    this.dot(-30 + 59 * v, 0, 4.4, '#081824', mint, 1.8)
    this.text(to, 144, 0, 18.4, mint, 700, 'right')
    c.restore()
  }
  hints() {
    const { sim, ui } = this.g
    const dog = sim.linkable
    if (this.arrival) {
      const dt = sim.time - this.arrival.start
      if (dt < 1.97 && !dog && !sim.car && !sim.p.aim && !this.hurt) {
        this.station(dt)
        return
      }
      this.arrival = null
    }
    if (!ui.toast.hidden && !this.g.jobNearby && !dog && !sim.nearStop && !sim.nearCar && !this.g.tour.close)
      return
    const p = sim.p
    let items
    if (dog) items = [['E', '接管机械犬　' + Math.ceil(dog.stun) + ' 秒']]
    else if (this.g.jobNearby) items = [['E', this.g.profile.job.action]]
    else if (this.g.outings?.nearby) items = [['E', this.g.profile.activity.name]]
    else if (sim.nearStop) items = [['E', '接驳直达 ' + sim.nextStop.name]]
    else if (sim.nearCar) items = [['E', '驾驶跑车']]
    else if (this.g.tour.close) items = [['G', '拍摄 ' + this.g.tour.close.name]]
    else if (sim.car) {
      if (this.g.pursuit.running)
        items = [
          ['空格', '手刹'],
          ['X', '退出追缉'],
        ]
      else if (this.g.circuit.running)
        items = [
          ['空格', '手刹'],
          ['T', '退出计时赛'],
        ]
      else if (sim.car.speed < 4)
        items = [
          ['V', '视角'],
          ['空格', '手刹'],
          ['E', '下车'],
        ]
    } else if (sim.time < 13) {
      items = sim.free
        ? [
            ['WASD', '移动'],
            ['V', '视角'],
            ['L', '支线导航'],
            ['Esc', '暂停'],
          ]
        : [
            ['WASD', '移动'],
            ['Q', '脉冲'],
            ['X', '巡警支援'],
            ['Esc', '暂停'],
          ]
    }
    if (!items) return
    let w = 0
    for (const v of items) {
      v[2] = Math.max(23, v[0].length * 9 + 10)
      w += v[2] + v[1].length * 13 + 30
    }
    if (w > this.w - 455 && items.length > 1) return
    let x = (this.w - w) / 2 + 11,
      y =
        dog || this.g.jobNearby || sim.nearCar || sim.nearStop || this.g.tour.close || this.g.outings?.nearby
          ? this.h * 0.696
          : this.h - 36
    this.rect(x - 14, y - 17, w + 5, 34, '#07142296')
    for (const [key, k, kw] of items) {
      this.key(key, x + kw / 2, y)
      this.text(k, x + kw + 9, y, 13, white, 550)
      x += kw + k.length * 13 + 30
    }
  }
  update(dt) {
    for (const k of ['hit', 'hurt', 'blast', 'pulse']) this[k] = Math.max(0, this[k] - dt)
    for (let i = this.numbers.length - 1; i >= 0; i--)
      if ((this.numbers[i].time -= dt) <= 0) this.numbers.splice(i, 1)
    if (!this.visible) return
    this.x.clearRect(0, 0, this.w, this.h)
    if (this.g.outings?.active) {
      this.g.outings.paint(this)
      return
    }
    if (this.big) {
      this.map(true)
      return
    }
    this.characters()
    this.compass()
    this.objective()
    this.map()
    if (!this.g.sim.p.atDesk) this.vitals()
    if (this.g.pursuit.started) this.intercept()
    this.hints()
  }
}
