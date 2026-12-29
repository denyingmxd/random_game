import { group } from './kit.js'
import { roadCar } from './machines.js'
import { LaneTraffic } from './traffic-logic.js'

const palette = [
  [0xe5e3ea, 0],
  [0x375376, 1],
  [0x8397a8, 0],
  [0x286a69, 2],
  [0xb74d3e, 0],
  [0x2f7895, 2],
  [0xb7af96, 1],
  [0x37728a, 0],
]
export class Traffic {
  constructor(scene) {
    this.root = group(scene)
    this.root.userData.noProbe = true
    this.root.visible = false
    this.views = []
    this.logic = null
  }
  stop() {
    this.logic?.stop()
    this.logic = null
    this.root.visible = false
  }
  update(g, dt) {
    const { sim: s } = g
    if (!s.free || !g.settings.traffic || s.racing || g.state === 'menu') {
      if (this.logic) this.stop()
      return
    }
    if (!this.logic) {
      this.logic = new LaneTraffic(g.space)
      this.root.visible = true
      if (!this.views.length)
        for (const [color, style] of palette) this.views.push(roadCar(this.root, color, style))
    }
    this.logic.update(s, dt)
  }
  display(g) {
    if (!this.logic) return
    const eye = g.r.camera.position
    for (const car of this.logic.fleet) {
      const { root, pivots, brake, indicators, chooseDetail } = this.views[car.id]
      const r2 = (car.x - eye.x) ** 2 + (car.z - eye.z) ** 2
      root.visible = r2 < 272 * 272 || !!g.r.onWheel
      if (!root.visible) continue
      root.position.set(car.x, 0, car.z)
      root.rotation.y = -car.yaw
      if (!chooseDetail(eye)) continue
      brake.visible = car.lights
      const flash = Math.abs(car.blink) > 0.041 && Math.sin(g.t * 9.35 + car.id) > 0
      indicators[0].visible = flash && car.blink < 0
      indicators[1].visible = flash && car.blink > 0
      for (const [i, s] of pivots.entries()) {
        s.visible = r2 < 184 * 184 || g.r.onWheel
        if (s.visible) s.rotation.set(car.rotation, i % 2 ? 0 : -car.steer, 0, 'YXZ')
      }
    }
  }
}
