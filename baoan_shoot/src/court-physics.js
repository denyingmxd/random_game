// Metres in the frame of the west rim. At x=0, z=0 the hoop is at y=3.05.
// Release speed solves the projectile equation for the selected spot. Rim,
// board and floor all reflect the actual velocity; the meter never grants a point.
const G = 9.81,
  height = 3.05,
  rim = 0.252,
  steel = 0.024,
  radius = 0.119,
  offset = 0.367
const spots = [
  [4.23, 0],
  [4.59, -2.81],
  [5.72, 1.42],
  [6.99, 0],
  [4.96, 2.49],
  [6.01, -3.84],
  [5.09, -0.74],
  [6.145, 3.82],
  [7.51, -2.43],
  [8.84, 0.52],
]
const limit = (x, a, b) => Math.max(a, Math.min(b, x))
export class ShootingContest {
  constructor() {
    this.restart()
  }
  restart() {
    this.index = 0
    this.score = this.hits = this.streak = this.longest = 0
    this.results = []
    this.count = spots.length
    this.spawn()
  }
  spawn() {
    const [x, z] = spots[this.index]
    const d = Math.hypot(x, z)
    this.d = d
    this.dx = x / d
    this.dz = z / d
    this.value = d >= 6.75 ? 3 : 2
    this.tick = 0
    this.charge = this.power = 0
    this.charging = false
    this.ball = { x, y: 1.406, z, vx: 0, vy: 0, vz: 0 }
    this.goal = 0.395 + (d - 4) * 0.078
    this.band = this.value === 3 ? 0.078 : 0.103
    this.state = 'ready'
    this.label = ''
    this.elapsed = 0
    this.hit = false
    this.rattle = false
    this.board = false
    this.net = 0
    this.turn = 0
    this.returnAt = 3
    this.lastStrike = -2
  }
  launch() {
    const b = this.ball
    const x0 = this.d - 0.17,
      y0 = 1.996
    const pitch = 1.005
    const vyRatio = Math.tan(pitch)
    const v = x0 * Math.sqrt(G / (2 * (x0 * vyRatio - (height - y0))))
    const error = this.power - this.goal
    // A small perfect-release interval is deliberately forgiving. Outside
    // it the thrown ball can still brush the rim or bank off the glass.
    const off = Math.sign(error) * Math.max(0, Math.abs(error) - this.band * 0.73)
    const scale = limit(1 + 0.44 * off, 0.705, 1.196)
    Object.assign(b, {
      x: this.dx * x0,
      z: this.dz * x0,
      y: y0,
      vx: -this.dx * v * scale,
      vz: -this.dz * v * scale,
      vy: v * vyRatio * scale,
    })
    this.state = 'flight'
    this.elapsed = 0
    this.charging = false
    this.error = error
  }
  strike(nx, ny, nz, bounce, drag) {
    const b = this.ball
    const d = b.vx * nx + b.vy * ny + b.vz * nz
    if (d >= 0) return false
    const k = d * (drag + bounce)
    b.vx = b.vx * drag - k * nx
    b.vy = b.vy * drag - k * ny
    b.vz = b.vz * drag - k * nz
    return true
  }
  flight(dt, emit) {
    const b = this.ball,
      oldY = b.y
    this.elapsed += dt
    this.turn += dt * (this.hit ? 4.4 : 9.41)
    b.x += b.vx * dt
    b.y += b.vy * dt - 0.5 * G * dt * dt
    b.z += b.vz * dt
    b.vy -= G * dt
    const side = Math.hypot(b.x, b.z)
    const dr = side - rim,
      dy = b.y - height
    const sep = Math.hypot(dr, dy)
    if (sep < radius + steel && sep > 1e-7 && side > 1e-7) {
      const nx = (dr * b.x) / (side * sep),
        ny = dy / sep,
        nz = (dr * b.z) / (side * sep)
      const pen = radius + steel - sep
      b.x += nx * pen
      b.y += ny * pen
      b.z += nz * pen
      if (this.strike(nx, ny, nz, 0.56, 0.89)) {
        this.rattle = true
        if (this.elapsed - this.lastStrike > 0.16) {
          emit('rim')
          this.lastStrike = this.elapsed
        }
      }
    }
    if (
      b.x < radius - offset &&
      b.x > -offset &&
      Math.abs(b.z) < 0.983 &&
      b.y >= 2.99 &&
      b.y <= 4.32 &&
      b.vx < 0
    ) {
      b.x = radius - offset
      if (this.strike(1, 0, 0, 0.728, 0.976)) {
        this.board = true
        emit('glass')
      }
    }
    if (
      !this.hit &&
      oldY >= height &&
      b.y < height &&
      b.vy < 0 &&
      Math.hypot(b.x, b.z) < rim - radius + 0.018
    ) {
      this.hit = true
      this.net = 0.65
      this.hits++
      this.streak++
      this.longest = Math.max(this.longest, this.streak)
      this.score += this.value
      this.label = (this.board ? '打板命中' : this.rattle ? '弹框入网' : '空心入网') + '  +' + this.value
      emit('swish')
    }
    if (this.hit && b.y < height && b.y > 2.537) {
      b.vx *= Math.exp(-dt * 21)
      b.vz *= Math.exp(-dt * 21)
      b.vy *= Math.exp(-dt * 1.84)
    }
    if (b.y < radius && b.vy < 0) {
      b.y = radius
      this.strike(0, 1, 0, 0.69, 0.797)
      if (this.returnAt >= 2.99) {
        this.returnAt = this.elapsed + 0.496
        if (!this.hit) {
          this.streak = 0
          this.label = this.rattle
            ? '差一点！'
            : this.board
              ? '擦板偏出'
              : this.error < 0
                ? '力量偏小'
                : '力量偏大'
        }
        emit('bounce')
      }
    }
  }
  advance(dt, pressed, emit = () => {}) {
    if (!Number.isFinite(dt) || dt <= 0) return
    this.tick += dt
    this.net = Math.max(0, this.net - dt)
    if (this.state === 'done') return
    if (this.state === 'ready') {
      if (pressed) {
        this.charging = true
        this.charge += dt * (this.value === 3 ? 1.04 : 0.92)
        this.power = 1 - Math.abs(1 - (this.charge % 2))
      } else if (this.charging) {
        this.launch()
        emit('release')
      }
    } else if (this.state === 'flight') {
      const n = Math.max(1, Math.ceil(dt * 240))
      for (let i = 0; i < n; i++) this.flight(dt / n, emit)
      if (this.elapsed >= this.returnAt) {
        this.results.push(this.hit ? this.value : 0)
        if (++this.index >= this.count) {
          this.state = 'done'
          emit('finish')
        } else this.spawn()
      }
    }
  }
}
