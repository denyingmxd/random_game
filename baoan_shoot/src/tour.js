import { aimAt, delta, distance } from './space.js'

// Each postcard must be taken on location. Archive only small renders of
// the WebGL canvas, never browser pixels or an image from the user's device.
const descriptions = {
  campus: [
    '从倒影池旁看图书馆的弧形立面。',
    '把两条竖幅和行政楼一起放进镜头。',
    '站在跑道南端，拍下环形看台。',
    '沿环湖西路，隔着水面回望远山。',
    '穿过书院广场，给学勤牌楼留影。',
    '从场边拍下篮架和晚霞。',
  ],
  baoan: [
    '站在广场回望壹方城的灯幕。',
    '从商场一层对准中庭装置。',
    '走过绿廊，寻找滨海方向的拱廊。',
    '到港湾食集，拍下亮灯的摊位。',
    '在水秀广场拍下海边的摩天轮。',
    '沿亲海步道取景，回望西岸。',
  ],
}
const heights = { campus: [12, 12.2, 6, 7, 6.8, 5.9], baoan: [14, 5, 23, 3.4, 49, 4] }
const angles = { campus: [65, 56, 56, 56, 62, 56], baoan: [56, 56, 68, 56, 84, 61] }
const cam = '<svg><use href="#camera"/></svg>'
const check = '<svg><use href="#check"/></svg>'
export class Tour {
  constructor(g) {
    this.g = g
    const id = g.profile.id
    this.sights = g.profile.sights.map((item, i) => ({
      ...item,
      index: i,
      kind: 'sight',
      radius: 5.7,
      focus: { x: item.dx, y: heights[id][i], z: item.dz },
      width: angles[id][i],
      height: id === 'campus' && i === 2 ? 2.35 : 1.85,
      tip: descriptions[id][i],
      key: 'sz.baoan.afterrain.photo.1.' + id + '.' + i,
    }))
    this.cancel()
  }
  get count() {
    return this.sights.filter((s) => this.done(s)).length
  }
  done(s) {
    return Boolean(this.g.record.stamps & (1 << s.index))
  }
  get close() {
    const s = this.g.sim
    if (!s.free || s.car || s.racing || s.p.y > 2.2) return null
    return this.sights.find((a) => distance(s.p, a) <= a.radius) || null
  }
  cancel() {
    this.site = null
    this.route = []
    this.waypoint = null
    this.cool = 0
    this.last = null
  }
  pin(x, z) {
    const { sim: s, space, profile: m } = this.g
    const click = { x, z }
    const near = [...this.sights, m.activity, m.job, ...s.stops].sort(
      (a, b) => distance(a, click) - distance(b, click)
    )[0]
    if (near && distance(near, click) < 7.5) {
      this.select(near)
      return true
    }
    const pos = s.nav.place(x, z, 0.43, 1.76)
    if (!s.nav.free(pos.x, pos.z, 0.43, 1.76) || distance(click, pos) > 16) {
      this.g.ui.hint('这里无法落脚，请选附近的道路或空地')
      return false
    }
    this.select({
      ...pos,
      kind: 'pin',
      y: 0,
      name: '自定路标',
      radius: 3.65,
      tip: space.district(pos).name + '　·　' + (distance(click, pos) > 2 ? '已标在附近空地' : '已标记目的地'),
    })
    return true
  }
  select(index) {
    const { sim, circuit } = this.g
    if (!sim.free) return
    if (this.g.pursuit?.running || this.g.pursuit?.finished) this.g.pursuit.reset()
    if (circuit.running || circuit.finished) circuit.reset()
    this.cancel()
    const aim = typeof index === 'object' ? index : index === 6 ? this.g.profile.activity : this.sights[index]
    if (!aim) {
      this.g.ui.hint('已取消导航')
      return
    }
    this.site = aim
    this.g.hud.visible = true
    this.g.hud.c.hidden = false
    this.update(0)
    this.g.ui.hint(aim.tip || '到' + aim.name + '后按 E 快速接驳', 3100)
    this.g.sound.click(true)
  }
  next() {
    const sights = this.sights.filter((a) => !this.done(a))
    const items = sights.length ? sights : this.sights
    const i = items.indexOf(this.site) + 1
    this.select(i < items.length ? items[i].index : -1)
  }
  update(dt) {
    if (!this.site) return
    const { sim: s } = this.g,
      p = s.p
    if (s.racing) {
      this.cancel()
      return
    }
    let goal = this.site
    const d = distance(p, goal)
    if (goal.kind === 'stop' && s.events.some((e) => e.type === 'travel')) {
      this.cancel()
      return
    }
    if (goal.kind === 'pin' && d < goal.radius) {
      this.g.ui.hint('已到达标记地点')
      this.g.sound.click(true)
      this.cancel()
      return
    }
    if (!s.car && d > 85 && goal.kind !== 'stop') {
      for (const a of s.stops) {
        const b = s.stops.find((x) => x !== a)
        if (b && distance(p, a) + distance(b, goal) + 24 < d) {
          goal = a
          break
        }
      }
    }
    this.waypoint = goal
    if (s.car || (goal.kind === 'job' && this.g.jobNearby) || distance(p, goal) < goal.radius) {
      this.route = []
      this.last = null
      return
    }
    this.cool -= dt
    if (this.last !== goal || this.cool <= 0) {
      this.cool = 0.305
      this.last = goal
      this.route = s.nav.directions(p, goal)
    } else if (this.route.length) {
      this.route[0].x = p.x
      this.route[0].z = p.z
    }
  }
  orientation(camera, s) {
    const pos = camera.pos
    const yaw = aimAt(pos, s.focus)
    const pitch = Math.atan2(s.focus.y - pos.y, distance(pos, s.focus))
    const da = delta(yaw, camera.yaw)
    const dp = pitch - camera.pitch
    const h = Math.min(0.37, camera.fov * 0.00685)
    const w = Math.min(0.46, h * this.g.r.camera.aspect)
    const at = distance(pos, s) < 11.4 && pos.y <= 8.5
    const hint = !at
      ? '按 R 回到取景点'
      : Math.abs(da) > w
        ? da > 0
          ? '向右转 →'
          : '← 向左转'
        : Math.abs(dp) > h
          ? dp > 0
            ? '向上看 ↑'
            : '向下看 ↓'
          : ''
    return { yaw, pitch, hint }
  }
  align(camera, s) {
    camera.pos.set(s.x, s.height, s.z)
    const { yaw, pitch } = this.orientation(camera, s)
    Object.assign(camera, { yaw, pitch, fov: s.width, blur: 0, fx: 0.5, fy: 0.5 })
    camera.pane.querySelector('input').value = 0
    this.g.invalidate()
  }
  collect(camera) {
    const { g } = this,
      site = this.close
    if (!site || g.state !== 'photo') return false
    const { hint } = this.orientation(camera, site)
    if (hint) {
      g.ui.hint(hint + '　·　按 Z 自动构图')
      return false
    }
    camera.update(0)
    g.city.update(g.t, g.r.camera.position)
    g.r.draw(g.t)
    const canvas = document.createElement('canvas')
    const w = (canvas.width = 384),
      h = (canvas.height = 216)
    const view = g.r.gl.domElement
    const scale = Math.max(w / view.width, h / view.height)
    canvas
      .getContext('2d')
      .drawImage(
        view,
        (w - view.width * scale) / 2,
        (h - view.height * scale) / 2,
        view.width * scale,
        view.height * scale
      )
    const thumb = canvas.toDataURL('image/jpeg', 0.79)
    site.image = thumb
    const fresh = !this.done(site)
    g.record.stamps |= 1 << site.index
    g.ui.save()
    let temporary = false
    try {
      localStorage.setItem(site.key, thumb)
    } catch {
      temporary = true
    }
    if (this.site === site) this.cancel()
    g.sound.cue({ type: 'beacon' })
    const msg = temporary
      ? '本次游玩可查看缩略图'
      : fresh && this.count === 6
        ? g.profile.short + ' · 六景集齐！'
        : (fresh ? '已收录' : '已更新') + ' · ' + site.name + '　' + this.count + ' / 6'
    g.ui.hint(msg, 3000)
    g.invalidate()
    return true
  }
  album() {
    const count = this.count
    return (
      '<p class="album-summary">' +
      (count === 6
        ? '六景集齐 · ' + this.g.profile.short + '摄影师'
        : '已收录 ' + count + ' / 6　·　点选地标，在自由巡游里导航。') +
      '</p>' +
      '<div class="scrapbook">' +
      this.sights
        .map((s) => {
          let data = s.image || ''
          try {
            if (!data && this.done(s)) data = localStorage.getItem(s.key) || ''
          } catch {}
          const photo = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data)
          return (
            '<button class="postcard" data-sight="' +
            s.index +
            '" title="' +
            s.tip +
            '"><div>' +
            (photo ? '<img src="' + data + '" alt="">' : cam) +
            '<small>0' +
            (s.index + 1) +
            '</small>' +
            (this.done(s) ? '<i>' + check + '</i>' : '') +
            '</div><b>' +
            s.name +
            '</b><span>' +
            s.tip +
            '</span></button>'
          )
        })
        .join('') +
      '</div><p class="note">步行到相机标记处，按 G 摄影，Z 自动构图，回车收录。图鉴保存在本机，原图可在摄影时另存。</p>'
    )
  }
}
