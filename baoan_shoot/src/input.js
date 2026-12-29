// Physical keys also work with a Chinese IME. Edges are consumed only by a simulation step.
import { V } from './kit.js'
import { clamp, smooth, delta, mix } from './space.js'
const doc = document
export class Controls {
  constructor(game, canvas) {
    this.g = game
    this.canvas = canvas
    this.down = new Set()
    this.edge = new Set()
    this.yaw = this.pitch = 0
    this.orbit = 0
    this.locked = false
    this.wheel = 0
    this.reset()
    const active = () => game.state === 'play'
    const lockFailed = () => {
      if (!active() || this.locked) return
      if (this.fallback) return
      this.fallback = true
      game.ui.hint('鼠标未锁定，按住鼠标拖动转向，或用方向键')
    }
    doc.addEventListener('pointerlockchange', () => {
      const had = this.locked
      this.locked = doc.pointerLockElement === canvas
      if (this.locked) this.fallback = false
      else if (had && active()) game.pause()
    })
    doc.addEventListener('pointerlockerror', lockFailed)
    this.lockFailed = lockFailed
    canvas.addEventListener('contextmenu', (e) => e.preventDefault())
    canvas.addEventListener('mousedown', (e) => {
      if (!active() || e.button > 2) return
      if (game.hud?.big) {
        e.preventDefault()
        game.hud.mapClick(e)
        return
      }
      if (!this.locked && !this.fallback) {
        this.lock()
        return
      }
      if (e.button === 0) {
        this.down.add('fire')
        this.edge.add('fire')
      }
      if (e.button === 2) this.down.add('aim')
      if (e.button === 1) this.edge.add('KeyQ')
      this.drag = true
      e.preventDefault()
    })
    window.addEventListener('mouseup', (e) => {
      if (!e.buttons) this.drag = false
      if (e.button === 0) this.down.delete('fire')
      if (e.button === 2) this.down.delete('aim')
    })
    window.addEventListener('mousemove', (e) => {
      if (!active()) return
      if (game.hud.big) {
        game.hud.mapPointer(e)
        return
      }
      if (!(this.locked || this.drag)) return
      if (!Number.isFinite(e.movementX + e.movementY)) return
      const rate = 0.00215 * game.settings.sens * this.multiplier()
      if (Math.abs(e.movementX) > 768 || Math.abs(e.movementY) > 650) return
      this.look(e.movementX * rate, -e.movementY * rate)
    })
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (!active() || game.hud.big) return
        e.preventDefault()
        if (game.sim.car) {
          game.camera.zoom = clamp(game.camera.zoom + Math.sign(e.deltaY) * 0.6, -1.25, 3)
          return
        }
        if (performance.now() - this.wheel > 110) {
          this.wheel = performance.now()
          this.switch(Math.sign(e.deltaY))
        }
      },
      { passive: false }
    )
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.altKey) return
      const k = e.code
      if (e.target.matches('input,select') && k !== 'Escape') return
      if (k === 'Escape') {
        e.preventDefault()
        if (!e.repeat) game.back()
        return
      }
      if (e.ctrlKey) return
      if (k === 'KeyF') {
        if (!e.repeat) game.fullscreen()
        e.preventDefault()
        return
      }
      if (!active()) {
        if (!e.repeat && game.hotkey(k, e.target)) e.preventDefault()
        return
      }
      if (/^(Arrow|Digit|Key|Space|Shift|Control|Tab)/.test(k)) e.preventDefault()
      if (e.repeat) return
      if (game.hotkey(k, e.target)) return
      this.down.add(k)
      this.edge.add(k)
    })
    window.addEventListener('keyup', (e) => this.down.delete(e.code))
    window.addEventListener('blur', () => {
      this.reset()
      if (active()) game.pause()
    })
    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden && active()) game.pause()
      game.sound.mix()
    })
  }
  reset() {
    this.down.clear()
    this.edge.clear()
    this.drag = false
    this.swap = -1
  }
  sync() {
    this.reset()
    const { car, p } = this.g.sim
    this.yaw = car ? car.yaw : p.yaw
    this.pitch = car ? -0.145 : p.pitch
    this.orbit = 0
  }
  multiplier() {
    const p = this.g.sim.p
    return mix(1, [0.59, 0.64, 0.365][p.gun], p.aim)
  }
  lock() {
    if (this.locked || this.g.state !== 'play') return
    this.fallback = false
    if (!this.g.settings.lockMouse) {
      this.fallback = true
      return
    }
    if (!this.canvas.requestPointerLock) {
      this.lockFailed()
      return
    }
    try {
      this.canvas.requestPointerLock()?.catch(() => this.lockFailed())
    } catch {
      this.lockFailed()
    }
  }
  release() {
    this.reset()
    if (doc.pointerLockElement === this.canvas) doc.exitPointerLock()
  }
  look(dx, dy) {
    this.yaw += dx
    this.pitch = clamp(this.pitch + dy, -1.36, 1.43)
    this.orbit = 1.6
  }
  switch(dir = 1) {
    this.swap = (this.g.sim.p.gun + dir + 3) % 3
  }
  sample(dt) {
    const { car } = this.g.sim
    const down = (k) => this.down.has(k),
      key = (k) => +down(k),
      tap = (k) => this.edge.has(k)
    const axis = key('ArrowRight') - key('ArrowLeft'),
      up = key('ArrowUp') - key('ArrowDown')
    const rapid = dt * (down('KeyZ') ? 0.64 : 1.94) * this.multiplier() * this.g.settings.sens
    if (axis || up) this.look(rapid * axis, rapid * up * 0.72)
    if (car && this.g.cabin) {
      this.yaw = car.yaw
      this.pitch = -0.048
      this.orbit = 0
    } else if (car) {
      this.orbit = Math.max(0, this.orbit - dt)
      if (this.orbit <= 0) {
        this.yaw += delta(car.yaw, this.yaw) * (1 - Math.exp(-dt * 5.3))
        this.pitch = smooth(this.pitch, -0.155, dt * 3.9)
      }
      this.pitch = clamp(this.pitch, -0.83, 0.29)
    }
    for (let i = 0; i < 3; i++) if (tap('Digit' + (i + 1))) this.swap = i
    const m = {
      forward: key('KeyW') - key('KeyS'),
      right: key('KeyD') - key('KeyA'),
      yaw: this.yaw,
      pitch: this.pitch,
      aim: down('aim') || down('KeyK'),
      fire: down('fire') || tap('fire') || down('KeyJ') || tap('KeyJ'),
      sprint: down('ShiftLeft') || down('ShiftRight'),
      crouch: down('KeyC'),
      swap: this.swap,
      jump: tap('Space') || (!!car && down('Space')),
      reload: tap('KeyR'),
      enter: tap('KeyE'),
      emp: tap('KeyQ'),
      support: tap('KeyX'),
    }
    this.swap = -1
    this.edge.clear()
    return m
  }
}

// Position the camera on a swept boom. A close obstruction smoothly shortens it.
// Use the actual centre ray for the shot, including the over-the-shoulder offset.
export class Camera {
  constructor(g) {
    this.g = g
    this.camera = g.r.camera
    this.dir = V()
    this.pivot = V()
    this.arm = V()
    this.zoom = 0
    this.reset()
  }
  reset() {
    this.bob = 0
    this.crouch = 0
    this.shake = 0
    this.length = 99
    this.roll = 0
    this.sprint = 0
    this.left = 1
    this.wasDriving = false
  }
  tick(dt) {
    const { car, p } = this.g.sim
    const { input } = this.g
    if (!!car !== this.wasDriving) {
      input.sync()
      this.length = 99
      this.wasDriving = !!car
      if (!car) input.pitch = 0.028
    }
    this.crouch = smooth(this.crouch, +p.crouch, dt * 15)
    this.sprint = smooth(this.sprint, +p.sprint, dt * 7)
    this.shake = Math.max(0, this.shake - dt * 1.8)
    if (p.speed > 0.15 && p.grounded && !car) this.bob += p.speed * dt * 2.21
    this.roll = smooth(this.roll, car ? car.steer * car.speed * 0.00091 : 0, dt * 5)
    this.place(dt)
  }
  place(dt, shot = false) {
    const { car, p } = this.g.sim
    const { settings, space, input, r } = this.g,
      cam = this.camera
    const yaw = input.yaw,
      aim = p.aim,
      first = settings.first && !car
    if (car && this.g.cabin) {
      input.yaw = car.yaw
      cam.position.set(car.x - 0.34 * Math.cos(car.yaw), 1.24, car.z - 0.34 * Math.sin(car.yaw))
      cam.rotation.set(-0.048, -car.yaw, this.roll * 0.62, 'YXZ')
      cam.fov = 65
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      return
    }
    const scale = settings.shake ? 1 : 0.15
    const bob = (p.grounded && !car ? Math.min(p.speed / 6, 1) : 0) * (1 - aim * 0.91) * scale
    let tilt = input.pitch
    let fov,
      automatic = false
    if (car) {
      fov = 62 + Math.abs(car.speed) * 0.325
      this.pivot.set(p.x, 1.24, p.z)
      this.arm.set(0, 0.78, 6.45 + this.zoom + 0.015 * Math.abs(car.speed))
    } else {
      tilt += p.kick * (p.gun === 2 ? 0.013 : 0.0042) * (1 - aim * 0.43) * scale
      fov = mix((first ? 69 : 63) + this.sprint * 6, [44, 47, 27][p.gun], aim)
      const y = p.y + 1.62 - 0.55 * this.crouch + 0.028 * bob * Math.sin(2 * this.bob)
      this.pivot.set(p.x, y, p.z)
      this.arm.set(this.left * mix(0.74, 0.555, aim), mix(0.215, 0.105, aim), mix(2.48, 1.23, aim))
    }
    if (first) {
      cam.position.copy(this.pivot)
    } else {
      const a = this.arm
      a.applyAxisAngle(X, tilt).applyAxisAngle(Y, -yaw)
      const target = a.length()
      a.normalize()
      const hit = space.ray(this.pivot, a, target + 0.06, 0.145, car)
      const want = Math.min(target, Math.max(0.01, hit - 0.064))
      const len = want < this.length || this.length > 30 ? want : smooth(this.length, want, dt * 22)
      if (!shot) this.length = len
      automatic = !car && len < 0.89
      cam.position.copy(this.pivot)
      if (!automatic) cam.position.addScaledVector(a, len)
      if (car) cam.position.y = Math.max(0.54, cam.position.y)
    }
    p.first = first || automatic
    const j = this.shake * this.shake * scale,
      t = this.g.t
    cam.rotation.set(
      tilt + j * 0.027 * Math.sin(t * 152),
      -yaw + j * 0.024 * Math.sin(t * 93),
      this.roll * scale + 0.0032 * bob * Math.sin(this.bob) + j * 0.02 * Math.cos(t * 87),
      'YXZ'
    )
    if (Math.abs(cam.fov - fov) > 0.001) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
    cam.updateMatrixWorld()
  }
  apply(data, dt) {
    if (this.g.sim.car) return
    this.place(dt, true)
    data.origin = this.camera.position
    data.dir = this.camera.getWorldDirection(this.dir)
  }
}
const X = V(1, 0, 0),
  Y = V(0, 1, 0)
