// A closed-road police exercise. The target is a hologram with no physical
// collision. Cutting through a block does not earn a lock without line of sight.
import { loop, lanesFor } from './traffic-logic.js'
import { clamp, distance, delta, aimAt, smooth } from './space.js'
import { sees } from './sim-ground.js'

export class Pursuit {
  constructor(sim) {
    this.sim = sim
    this.campus = sim.space.mapId === 'campus'
    this.course = this.campus ? lanesFor('campus')[1] : loop(-75.12, 28.97, 79.04, 159.24, 10, true)
    this.gate = {
      x: 25,
      z: this.campus ? 114.61 : 28.97,
      y: 0,
      radius: 9.6,
      kind: 'checkpoint',
      name: this.campus ? '下园集结点' : '新湖路集结点',
    }
    this.limit = this.campus ? 80 : 72
    this.range = 30
    this.goal = 3
    this.launch = null
    this.reset()
  }
  reset() {
    if (this.running) this.sim.racing = false
    this.running = this.started = false
    this.displayTime = this.freeze = 0
    this.finished = this.won = false
    this.time = this.hits = this.link = this.turbo = this.cooldown = this.charge = this.mileage = 0
    this.way = this.visible = null
    this.ready = false
    this.vehicle = null
    this.preview = []
    this.hint = ''
    this.target = null
    this.speed = 10
  }
  toggle() {
    const s = this.sim
    if (!s.free) return false
    if (this.running) {
      this.reset()
      s.tell('已退出巡警追缉演练')
      return false
    }
    if (!s.car) {
      s.tell('靠近跑车按 E 上车，按 X 参加巡警追缉演练')
      return false
    }
    if (s.racing) {
      s.tell('请先退出计时赛')
      return false
    }
    this.reset()
    const path = this.course
    if (this.launch === null) {
      let best = Infinity
      for (let i = 0; i < path.span; i += 0.5) {
        const d = distance(path.sample(i), this.gate)
        if (d < best) {
          best = d
          this.launch = i
        }
      }
    }
    this.vehicle = s.car
    s.racing = this.running = true
    this.hint = '驾车穿过金色集结点'
    this.target = this.gate
    this.mileage = this.launch + 25
    this.updateCar()
    s.tell('巡警联训　·　追上模拟靶车，锁定后按 Q 命中三次')
    return true
  }
  updateCar() {
    const path = this.course
    const pose = path.sample(this.mileage)
    if (!this.projector) this.projector = { y: 1.2, kind: 'pursuit', name: '模拟靶车', radius: 2.8 }
    Object.assign(this.projector, pose)
    this.preview = []
    for (let i = 0; i <= 18; i++) this.preview.push(path.sample(this.mileage + 4.5 * i))
    this.visible = this.projector
  }
  finish(won) {
    this.won = won
    this.finished = true
    this.sim.racing = this.running = this.started = false
    this.target = null
    this.displayTime = 8
    this.visible = null
    this.preview = []
    this.sim.tell(won ? '巡警联训完成 · 三次脉冲全部命中' : '演练超时 · 上车按 X 再试一次')
    if (won) this.sim.events.push({ type: 'beacon', at: { x: this.projector.x, y: 1.8, z: this.projector.z } })
  }
  step(dt, fired = false) {
    const s = this.sim,
      c = s.car
    if (!this.running) {
      if (this.finished) {
        this.displayTime -= dt
        if (!c || this.displayTime <= 0) this.reset()
      }
      return
    }
    if (!c || c !== this.vehicle) {
      this.reset()
      s.tell('已下车，追缉演练结束')
      return
    }
    if (!this.started) {
      if (distance(c, this.gate) > this.gate.radius) return
      if (Math.abs(delta(c.yaw, Math.PI / 2)) > 1.66) {
        this.hint = '前往集结点，车头朝东'
        return
      }
      this.started = true
      s.tell('保持在靶车 30 米内　·　锁定后按 Q')
      s.events.push({ type: 'support', at: { x: this.gate.x, y: 0.63, z: this.gate.z } })
    }
    this.time += dt
    if (this.time >= this.limit) {
      this.finish(false)
      return
    }
    this.turbo = Math.max(0, this.turbo - dt)
    this.cooldown = Math.max(0, this.cooldown - dt)
    // Brake before a bend. Ease off while the player catches up. A successful
    // pulse sends the target into a brief sprint, opening up the next turn.
    const path = this.course
    const bend = [0, 7, 15].some((n) => path.sample(this.mileage + n).curve !== 0)
    const d = distance(this.projector, c)
    let cruise = 12.7 + this.hits * 1.35 + (this.turbo > 0 ? 5.15 : 0)
    if (d > 49) cruise = Math.max(7.1, cruise - (d - 49) * 0.16)
    if (bend) cruise = Math.min(cruise, 8.7)
    this.speed = smooth(this.speed, cruise, dt * 3.8)
    this.mileage += this.speed * dt
    this.updateCar()
    const goal = (this.target = this.projector)
    this.gap = distance(c, goal)
    const clear = this.gap <= this.range && sees(s.space, { x: c.x, y: 1.21, z: c.z }, goal, c)
    const atFront = this.gap < 5 || Math.abs(delta(aimAt(c, goal), c.yaw)) < 1.56
    this.link = clear && atFront
    const wasReady = this.ready
    this.charge = clamp(this.charge + (this.link ? dt / 1.35 : -dt * 0.99), 0, 1)
    this.ready = this.link && this.charge >= 1 && !this.cooldown
    if (this.ready && !wasReady) s.events.push({ type: 'lockOn' })
    this.hint = !clear
      ? this.gap > this.range
        ? '接近到 30 米内'
        : '建筑遮挡了信号'
      : !atFront
        ? '转向靶车方向'
        : this.cooldown
          ? '脉冲冷却　' + this.cooldown.toFixed(1) + ' s'
          : this.ready
            ? '已锁定　·　按 Q 发射脉冲'
            : '保持跟车　·　正在锁定'
    if (!fired) return
    if (!this.ready) {
      s.tell(this.hint)
      return
    }
    this.hits++
    this.turbo = 2.85
    this.link = this.ready = false
    this.charge = 0
    this.cooldown = 5.6
    this.hint = '脉冲命中　·　跟紧靶车'
    s.events.push({ type: 'emp', at: { x: c.x, y: 1, z: c.z }, radius: this.range })
    if (this.hits === this.goal) this.finish(true)
    else s.tell('命中 ' + this.hits + ' / ' + this.goal + '　·　靶车正在加速')
  }
}
