// Uses the actual scene-space obstacles registered by the renderer.
import assert from 'node:assert/strict'
import { Sim } from '../src/sim.js'
import { distance } from '../src/space.js'
import { LaneTraffic, intersects } from '../src/traffic-logic.js'
import { streetPath } from '../src/gps.js'
import { Pursuit } from '../src/pursuit.js'

function roads(space) {
  const map = space.profile
  for (const from of map.cars) {
    for (const to of [...map.targets, ...map.sights, ...map.stops, map.activity, map.job]) {
      const path = streetPath(map, from, to)
      assert(path.length, 'Missing road for ' + to.name)
      for (const [i, p] of path.entries()) {
        const q = path[i + 1] || p
        const length = distance(p, q)
        assert(Number.isFinite(length))
        assert(Math.abs(p.x - q.x) < 0.001 || Math.abs(p.z - q.z) < 0.001)
        for (let n = 0; n <= length; n += 1.75) {
          const t = n / (length || 1)
          assert(space.roadAt(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t), 'Route left street for ' + to.name)
        }
      }
    }
  }
}
function passing(space) {
  const sim = new Sim(space, 1, true)
  const traffic = new LaneTraffic(space)
  const travel = traffic.fleet.map(() => 0)
  Object.assign(sim.p, { x: 6, z: space.mapId === 'campus' ? 96 : 7 })
  for (let k = 0; k < 2000; k++) {
    traffic.update(sim, 0.05)
    for (const [j, car] of traffic.fleet.entries()) {
      travel[j] += car.speed * 0.05
      assert(space.roadAt(car.x, car.z), 'Lane left street')
      for (let i = 0; i < j; i++) assert(!intersects(car, traffic.fleet[i]), 'Vehicles overlap')
      for (const other of sim.cars) assert(!intersects(car, other), 'Moving traffic hit parked vehicle')
    }
  }
  assert.equal(space.traffic.length, 8)
  assert(
    travel.every((x) => x > 100),
    'Traffic appears to have stopped'
  )
  const p = traffic.lanes[0].sample(0)
  Object.assign(sim.p, { x: p.x, z: p.z })
  let stopped = false
  for (let k = 0; k < 3000; k++) {
    traffic.update(sim, 0.05)
    for (const car of traffic.fleet) {
      const gap = distance(car, p)
      assert(gap > 2.27)
      if (gap < 7 && car.speed < 0.1) stopped = true
    }
  }
  assert(stopped, 'No car yielded')
  sim.racing = true
  traffic.update(sim, 0.05)
  assert.equal(space.traffic.length, 0)
  assert(!traffic.active)
}
function pursuit(space) {
  const s = new Sim(space, 1, true)
  const chase = new Pursuit(s)
  assert(!chase.toggle(), 'Starting outside a car')
  const c = (s.car = s.cars[0])
  c.driving = true
  assert(chase.toggle() && s.racing)
  Object.assign(c, { x: chase.gate.x, z: chase.gate.z, yaw: -Math.PI / 2 })
  chase.step(0.025, true)
  assert(!chase.started && !chase.hits)
  c.yaw = Math.PI / 2
  for (let i = 0; i < 60 * 32 && !chase.finished; i++) {
    if (chase.started) {
      const q = chase.course.sample(chase.mileage - 15)
      Object.assign(c, { x: q.x, z: q.z, yaw: q.yaw })
    }
    chase.step(1 / 60, true)
    if (i < 70) assert.equal(chase.hits, 0)
  }
  assert(chase.won && chase.hits === 3 && !s.racing)
  assert(chase.time >= 1.35 + 2 * 5.6)
  assert(chase.toggle())
  Object.assign(c, { x: chase.gate.x, z: chase.gate.z, yaw: Math.PI / 2 })
  for (let i = 0; i < 60 * 82 && chase.running; i++) chase.step(1 / 60, false)
  assert(chase.finished && !chase.won && !s.racing)
  assert(chase.toggle())
  s.car = null
  chase.step(1 / 60)
  assert(!chase.running && !s.racing && !chase.target)
}
export function checkStreets(space) {
  roads(space)
  passing(space)
  pursuit(space)
  console.log('Passed street navigation, traffic yielding, lock-on, pursuit, timeout and exit', space.mapId)
}
