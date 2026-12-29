// Independent lane followers for free exploration. Laps are specified in
// metres. Straight lines and quarter-circle bends meet with the same tangent.
import { TAU, clamp, makeBox, contact, distance, delta } from './space.js'

export function loop(left, top, right, bottom, radius, clockwise) {
  const r = radius
  const dx = right - left - 2 * r,
    dz = bottom - top - 2 * r,
    arc = r * Math.PI * 0.5
  const span = 2 * (dx + dz) + 4 * arc
  const direction = clockwise ? 1 : -1
  function sample(odom) {
    let s = (((odom * direction) % span) + span) % span
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI * 0.5
      const startX = [left + r, right, right - r, left][i]
      const startZ = [top, top + r, bottom, bottom - r][i]
      const run = i % 2 ? dz : dx
      if (s <= run)
        return {
          x: startX + s * Math.cos(angle),
          z: startZ + s * Math.sin(angle),
          yaw: angle + direction * Math.PI * 0.5,
          curve: 0,
        }
      s -= run
      if (s < arc || i === 3) {
        const t = angle + s / r
        return {
          x: (i === 0 || i === 1 ? right - r : left + r) + r * Math.sin(t),
          z: (i === 1 || i === 2 ? bottom - r : top + r) - r * Math.cos(t),
          yaw: t + direction * Math.PI * 0.5,
          curve: direction / r,
        }
      }
      s -= arc
    }
  }
  return { span, sample }
}
export const lanesFor = (id) =>
  id === 'campus'
    ? [loop(-60.46, -90.48, 60.46, 109.48, 7.27, true), loop(-65.6, -207.55, 65.6, 114.61, 9.1, false)]
    : [loop(-74.82, -104.79, 78.79, 158.79, 8.4, true), loop(-81.12, 22.85, 85.13, 113.15, 9.31, false)]

export function intersects(a, b, gap = 0) {
  const x = a.x - b.x,
    z = a.z - b.z
  if (x * x + z * z > (a.rad + b.rad + gap) ** 2) return false
  for (const box of [a, b])
    for (let i = 0; i < 2; i++) {
      const u = i ? box.s : box.c,
        v = i ? box.c : -box.s
      const r1 = Math.abs(a.c * u - a.s * v) * a.w + Math.abs(a.s * u + a.c * v) * a.d
      const r2 = Math.abs(b.c * u - b.s * v) * b.w + Math.abs(b.s * u + b.c * v) * b.d
      if (Math.abs(x * u + z * v) >= (r1 + r2) * 0.5 + gap) return false
    }
  return true
}
function pose(car, lane, s) {
  const p = lane.sample(s)
  car.x = p.x
  car.z = p.z
  car.a = -p.yaw
  car.c = Math.cos(car.a)
  car.s = Math.sin(car.a)
  car.turn = p.curve
  car.yaw = p.yaw
  return car
}
// Bao'an's shorter circuit turns across the outer circuit at four junctions.
// Enter one flow at a time: an approaching vehicle yields before the turn,
// leaving the entire swept path free for vehicles already in the junction.
function inJunction(a) {
  if (a.x < -87 || a.x > 91 || a.z < 12 || a.z > 124) return 0
  const east = a.x > 0,
    south = a.z > 58
  return (a.x - (east ? 78.79 : -74.82)) ** 2 + (a.z - (south ? 113.15 : 22.85)) ** 2 < 9.74 ** 2
    ? 1 + 2 * Number(east) + Number(south)
    : 0
}
function blocks(b, sim, fleet) {
  const p = sim.p
  if (!sim.car && p.y < 1.6 && contact(p.x, p.z, 0.52, b)) return true
  for (const other of sim.cars) if (intersects(b, other, 0.16)) return true
  const gate = sim.space.mapId === 'baoan' ? inJunction(b) : 0
  for (const other of fleet) {
    if (other.id === b.id) continue
    if (intersects(b, other, 0.23)) return true
    if (gate && Math.floor(other.id / 4) !== Math.floor(b.id / 4) && gate === inJunction(other)) return true
  }
  return false
}
function tag(car, i) {
  car.id = i
  car.trial.id = i
  return car
}
export class LaneTraffic {
  constructor(space) {
    this.space = space
    this.lanes = lanesFor(space.mapId)
    this.fleet = []
    this.base = space.mapId === 'campus' ? 6.22 : 9.6
    const seeds =
      space.mapId === 'campus'
        ? [
            [0.134, 0.413, 0.598, 0.859],
            [0.061, 0.346, 0.576, 0.772],
          ]
        : [
            [0.061, 0.348, 0.589, 0.853],
            [0.13, 0.307, 0.599, 0.844],
          ]
    for (const [i, pts] of seeds.entries()) {
      const lane = this.lanes[i]
      for (const seed of pts) {
        const box = makeBox(0, 0, 1.936, 4.72, 1.62, 0, 'traffic')
        Object.assign(box, {
          lane,
          trial: { ...box },
          initial: lane.span * seed,
          rate: this.base * (0.95 + 0.045 * (this.fleet.length % 3)),
        })
        this.fleet.push(tag(box, this.fleet.length))
      }
    }
    this.active = false
  }
  stop() {
    if (!this.active) return
    this.active = false
    this.space.traffic = []
    this.space.compile()
  }
  start(sim) {
    const cars = []
    for (const car of this.fleet) {
      car.s0 = car.initial
      car.speed = car.rate
      car.rotation = 0
      car.lights = false
      car.next = 0
      for (let tries = 0; tries < 70; tries++) {
        pose(car, car.lane, car.s0)
        if (!blocks(car, sim, cars) && distance(car, sim.p) > 12) break
        car.s0 = (car.s0 + 12.4) % car.lane.span
      }
      cars.push(car)
    }
    this.active = true
    this.space.traffic = cars
    this.space.compile()
  }
  update(sim, dt) {
    if (!sim.free || sim.racing) {
      this.stop()
      return
    }
    if (!this.active) this.start(sim)
    const n = Math.max(1, Math.ceil(dt / 0.035))
    for (let i = 0; i < n; i++) for (const car of this.fleet) this.drive(car, sim, dt / n)
  }
  drive(car, sim, dt) {
    const { lane, trial } = car
    // A swept look-ahead yields to the player, stationary cars and crossing
    // traffic. All vehicles also test the final pose before committing it.
    let target = car.turn ? car.rate * 0.65 : car.rate
    const horizon = 5 + car.speed * 1.4
    for (let step = 1; step < horizon; step += 1.1) {
      pose(trial, lane, car.s0 + step)
      if (trial.turn) target = Math.min(target, car.rate * 0.65 + step * 0.254)
      if (blocks(trial, sim, this.fleet)) {
        target = Math.min(target, Math.max(0, (step - 1.64) * 0.91))
        break
      }
    }
    let speed = car.speed + clamp(target - car.speed, -dt * 7.8, dt * 2.35)
    const s = (car.s0 + speed * dt) % lane.span
    if (blocks(pose(trial, lane, s), sim, this.fleet)) speed = 0
    else {
      pose(car, lane, s)
      car.s0 = s
      car.rotation = (car.rotation - (speed * dt) / 0.349) % TAU
    }
    car.lights = speed + 0.012 < car.speed || speed < 0.21
    car.speed = speed
    car.blink = delta(lane.sample(car.s0 + 11).yaw, car.yaw) || car.turn
    car.steer = Math.atan(2.71 * car.turn)
  }
}
