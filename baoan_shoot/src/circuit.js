import { distance } from './space.js'

// Two linked loops. The first runs counterclockwise around the mall, the
// second clockwise around the park. Both use Xinhu Road in the same direction.
// Offset the racing line from the kerb to clear the parked cars.
const gates = [
  [25, 30, '新湖路 · 起点', 'start'],
  [82, 26, '左转 · 兴华一路', 'left'],
  [85.4, -40, '兴华一路 · 直行', 'straight'],
  [82, -108, '左转 · 海秀路', 'left'],
  [3, -111.2, '海秀路 · 直行', 'straight'],
  [-78, -108, '左转 · 创业一路', 'left'],
  [-81.4, -40, '创业一路 · 直行', 'straight'],
  [-78, 26, '左转 · 新湖路', 'left'],
  [-7, 30, '壹方城 · 直行', 'straight'],
  [81, 27, '右转 · 兴华一路', 'right'],
  [81, 109, '右转 · 滨海绿廊', 'right'],
  [3, 106.8, '滨海绿廊 · 直行', 'straight'],
  [-77, 109, '右转 · 创业一路', 'right'],
  [-77, 27, '右转 · 新湖路', 'right'],
  [25, 30, '新湖路 · 终点', 'finish'],
].map(([x, z, name, turn]) => Object.freeze({ x, z, name, turn }))

// Find the first point of entry within this frame. A high-speed crossing at
// the edge of a checkpoint counts even when both frame endpoints lie outside.
function entryFraction(x, z, car, gate, radius) {
  const dx = car.x - x
  const dz = car.z - z
  const u = x - gate.x
  const v = z - gate.z
  const d = u * u + v * v - radius * radius
  if (d <= 0) return 0
  const a = dx * dx + dz * dz
  const b = u * dx + v * dz
  const h = b * b - a * d
  if (a === 0 || b >= 0 || h < 0) return Infinity
  return (-b - Math.sqrt(h)) / a
}

export class Circuit {
  constructor(sim) {
    this.sim = sim
    const profile = sim.space?.profile
    const route = profile?.race
    this.points = Object.freeze(
      route?.length >= 2 ? route.map(([x, z, name, turn]) => Object.freeze({ x, z, name, turn })) : gates
    )
    this.campus = sim.space?.mapId === 'campus'
    this.radius = this.campus ? 8.2 : 9.4
    this.length = this.points.slice(1).reduce((n, gate, i) => n + distance(this.points[i], gate), 0)
    this.times = this.campus ? [68, 88, 116] : [57, 74, 98]
    this.reset()
  }
  reset() {
    this.sim.racing = this.running = this.started = this.finished = false
    this.vehicle = this.target = null
    this.x = this.z = this.time = this.index = 0
    this.splits = []
    this.medal = ''
  }
  toggle() {
    const sim = this.sim
    if (!sim.free) return false
    if (this.running) {
      this.reset()
      sim.tell('已退出计时挑战')
      return false
    }
    this.reset()
    if (!sim.car) {
      sim.tell('请先上车，再按 T 开始计时挑战')
      return false
    }
    sim.racing = this.running = true
    this.target = this.points[0]
    this.vehicle = sim.car
    this.x = sim.car.x
    this.z = sim.car.z
    sim.tell('前往' + this.target.name.split(' · ')[0] + '，穿过起点开始计时')
    return true
  }
  step(dt) {
    if (!this.running && !this.finished) return
    const sim = this.sim
    if (!sim.free || !sim.car || sim.car !== this.vehicle) {
      if (this.running) sim.tell('已下车，计时挑战取消')
      this.reset()
      return
    }
    if (!this.running || !Number.isFinite(dt) || dt <= 0) return
    if (!this.started && sim.car.x === this.x && sim.car.z === this.z) return
    const fraction = entryFraction(this.x, this.z, sim.car, this.target, this.radius)
    this.x = sim.car.x
    this.z = sim.car.z
    if (fraction > 1) {
      if (this.started) this.time += dt
      return
    }
    if (!this.started) {
      this.started = true
      this.time = dt * (1 - fraction)
      this.splits.push(0)
      sim.tell('计时开始，前方路口左转')
    } else {
      this.splits.push(this.time + dt * fraction)
      if (this.index === this.points.length - 1) {
        this.time = this.splits[this.index]
        sim.racing = this.running = this.started = false
        this.finished = true
        this.target = null
        const [gold, silver, bronze] = this.times
        this.medal =
          this.time <= gold ? '金牌' : this.time <= silver ? '银牌' : this.time <= bronze ? '铜牌' : '完赛'
        sim.tell(`${this.campus ? '环校' : '环城'}挑战 · ${this.medal} · ${this.time.toFixed(2)} 秒`)
        return
      }
      this.time += dt
      if (!this.campus && this.index === 8) sim.tell('进入绿廊赛段，前方路口右转')
      if (this.campus && this.index === 8) sim.tell('进入返程赛段，前方路口右转')
    }
    this.target = this.points[++this.index]
  }
}
