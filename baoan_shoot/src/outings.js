import { clamp, delta, distance } from './space.js'

// Local activities share the same scene, clock and pointer ownership as the
// main game. On exit the original walking position and camera are restored.
export class Outings {
  constructor(game) {
    this.g = game
    this.active = false
  }
  get venue() {
    return this.g.world?.court || this.g.city.harbor?.ride
  }
  get point() {
    return this.g.profile.activity
  }
  get nearby() {
    const s = this.g.sim
    return !this.active && s.free && !s.car && !s.racing && this.venue?.near(s.p)
  }
  start() {
    const { g, venue } = this
    if (!this.nearby || !venue.begin(g.t)) return false
    this.active = true
    this.riding = this.point.kind === 'wheel'
    this.follow = true
    this.venueRef = venue
    this.startTime = g.t
    this.keepHUD = g.hud.visible
    this.closeEvents()
    g.r.onWheel = this.riding
    if (this.riding) {
      // Menu shortcuts enter between simulation frames. Match the guide
      // before testing for user mouse movement on that very first frame.
      g.input.yaw = venue.yaw
      g.input.pitch = venue.pitch
    }
    g.tour.cancel()
    g.circuit.reset()
    g.sim.bullets.length = 0
    g.sim.events.length = 0
    g.fx.clear()
    g.fx.agent.update({ hidden: true }, 0, g.t)
    g.fx.feet.visible = g.fx.body.visible = false
    g.fx.root.visible = false
    g.fx.signals.root.visible = false
    g.hud.visible = true
    g.hud.c.hidden = false
    g.ui.hint('')
    g.sound.click(true)
    return true
  }
  closeEvents() {
    const g = this.g
    g.input.sync()
    g.camera.reset()
    g.hud.big = false
  }
  stop(reset = false) {
    if (!this.active) return
    const g = this.g
    this.venueRef.end(g.t)
    this.active = false
    this.riding = false
    g.r.onWheel = false
    g.fx.root.visible = true
    g.fx.signals.root.visible = true
    this.closeEvents()
    g.hud.visible = this.keepHUD
    g.hud.c.hidden = !g.hud.visible
    if (!reset) {
      g.camera.tick(0.016)
      g.fx.dolls(0.016, g.t)
      g.sound.click()
      g.ui.hint('已回到' + g.space.district(g.sim.p).name, 1300)
    }
  }
  cameraAuto() {
    if (!this.active || !this.riding) return
    this.follow = !this.follow
    this.g.ui.hint(this.follow ? '自动观景' : '自由环视 · 移动鼠标或按方向键', 1260)
  }
  advance(dt, cmd) {
    const { g } = this
    const was = this.active
    if (was && cmd.enter) {
      this.stop()
      return true
    }
    if (!was && (!cmd.enter || !this.start())) return false
    const { sim, input, r } = g
    // Continue ambient patrols. Movement, gunfire and car interactions are suspended.
    sim.time += dt
    sim.patrol.tick(dt)
    g.fx.patrol.update(sim, dt, g.t, false)
    const v = this.venueRef
    if (this.riding) {
      if (
        was &&
        this.follow &&
        (Math.abs(delta(input.yaw, v.yaw)) > 0.001 || Math.abs(input.pitch - v.pitch) > 0.001)
      )
        this.follow = false
      if (this.follow) v.camera(r.camera, g.t)
      else v.camera(r.camera, g.t, input.yaw, clamp(input.pitch, -1.31, 1.11))
      input.yaw = v.yaw
      input.pitch = v.pitch
      if (v.done) {
        g.record.rides++
        g.ui.save()
        this.stop()
      }
    } else v.advance(g, dt, was ? cmd : {})
    return true
  }
  paint(h) {
    const v = this.venueRef
    if (!this.riding) return v.hud(h)
    const white = '#f4faff',
      gold = '#ffce8b',
      ice = '#c5e3ed'
    h.gradient(22, 20, 300, 98, '#031126de')
    h.rect(22, 21, 3, 92, gold)
    h.text('欢乐港湾　·　湾区之光', 37, 42, 15, gold)
    h.text(
      '观景舱 ' + String(v.number).padStart(2, '0') + '　 /　' + Math.round(v.height) + ' m',
      37,
      72,
      20,
      white
    )
    h.rect(38, 97, 186, 4, '#75859391')
    h.rect(38, 97, v.progress * 186, 4, gold)
    const line =
      (this.follow ? '自动观景' : '自由环视') + '　　V  切换视角　　G  摄影　　H  隐藏界面　　E  下舱'
    h.rect(h.w * 0.5 - 261, h.h - 60, 522, 37, '#061422bd')
    h.text(line, h.w * 0.5, h.h - 41, 14, ice, 610, 'center')
  }
}
