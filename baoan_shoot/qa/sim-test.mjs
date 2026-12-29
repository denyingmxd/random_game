// node qa/sim-test.mjs — pure game-state checks, no browser, GPU or input hooks.
import assert from 'node:assert/strict'
import { Space, distance, contact } from '../src/space.js'
import { Sim, weapons } from '../src/sim.js'
import { Circuit } from '../src/circuit.js'
import { campaign } from './sim-play.mjs'

function map() {
  const s = new Space()
  s.add(0, -57, 124, 64, 25, 0, 'mall')
  s.add(-49, 8, 13, 5, 3.8, 0, 'metro')
  s.add(5.5, -1, 9.35, 9.35, 0.71, 0, 'pool')
  s.add(5.5, -1, 9.45, 9.45, 0.71, Math.PI / 4, 'pool')
  s.add(5.5, -1, 4.73, 3.83, 5.7, 0, 'art')
  s.add(0, -22.98, 17.39, 4.6, 5, 0, 'cover', 4.45)
  for (const x of [-35, 35]) for (const z of [-8, 10, 51, 83]) s.add(x, z, 5, 3, 1.18, 0, 'box')
  for (const z of [-80, -40, 1, 69, 115]) {
    s.add(125, z, 48, 31, 30, 0, 'tower')
    s.add(-125, z, 48, 31, 30, 0, 'tower')
  }
  return s
}
function frames(sim, n, input = {}) {
  const events = []
  for (let i = 0; i < n; i++) {
    sim.step(1 / 60, typeof input === 'function' ? input(i) : input)
    events.push(...sim.events)
    sim.events.length = 0
  }
  return events
}
export function checkSafeStart(space, level) {
  const sim = new Sim(space, level)
  const radius = space.mapId === 'campus' ? 22.5 : 28
  assert.equal(sim.triggerRadius, radius)
  assert(!sim.active && !sim.enemies.length)
  assert.equal(sim.waypoint.kind, 'target')
  const events = frames(sim, 20 * 60)
  assert(Math.abs(sim.time - 20) < 1e-6)
  assert(!events.some((e) => e.type === 'enemyShot' || e.type === 'hurt'))
  assert(!sim.active && !sim.enemies.length && !sim.bullets.length)
  assert.equal(sim.p.hp, sim.p.maxHp)
  assert.equal(sim.damageTaken, 0)
  assert.equal(sim.kills, 0)
  // The starting car's doors are also outside the first activation radius.
  frames(sim, 61, { right: 1 })
  sim.step(1 / 60, { enter: true })
  assert(sim.car === sim.cars[0] && !sim.active)
  sim.step(1 / 60, { enter: true })
  assert(!sim.car && !sim.active)
  for (let n = 0; n < 180 && !sim.active; n++) {
    assert(distance(sim.p, sim.target) > radius)
    sim.step(1 / 60, { forward: 1, yaw: 0 })
  }
  assert(sim.active && sim.enemies.length > 0)
  assert(distance(sim.p, sim.target) <= radius)
  assert(sim.nextAttack > sim.time)
  assert.equal(sim.p.hp, sim.p.maxHp)
}
for (const id of ['baoan', 'campus']) checkSafeStart(new Space(id), 1)
console.log('Safe idle for 20 seconds, car access and approach trigger passed')
function check(sim) {
  const { p } = sim
  for (const obj of [p, ...sim.enemies, ...sim.bullets, ...sim.cars]) {
    for (const v of Object.values(obj)) if (typeof v === 'number') assert(Number.isFinite(v))
  }
  assert(p.ammo >= 0 && p.ammo <= p.mag)
  assert(p.reload >= 0 && p.reload <= 1)
  assert(p.hp >= 0 && p.hp <= p.maxHp)
  const { minX, maxX, minZ, maxZ } = sim.space.bounds
  assert(p.x >= minX && p.x <= maxX && p.z >= minZ && p.z <= maxZ)
  assert(sim.hits <= sim.shots)
  assert(sim.remaining >= 0 && sim.remaining <= sim.total)
}
function sight(sim, e, errorX = 0, errorY = 0, offset = 0) {
  const p = sim.p
  const origin = { x: p.x + offset, y: p.y + (p.crouch ? 1.02 : 1.47), z: p.z }
  const x = e.x + errorX - origin.x,
    z = e.z - origin.z,
    y = e.y + errorY - origin.y
  const size = Math.hypot(x, y, z)
  const dir = { x: x / size, y: y / size, z: z / size }
  return { origin, dir, yaw: Math.atan2(x, -z), pitch: Math.asin(y / size) }
}
// Exploration and vehicles: sustained movement, obstacle collision, reverse,
// egress, clearing a blocked doorway, and one press per substepped frame.
{
  const s = new Space()
  const gate = s.add(28, 31.6, 1, 24, 4, 0, 'barrier')
  const sim = new Sim(s, 1, true)
  const c = sim.cars[0]
  assert.equal(sim.active, false)
  assert.equal(sim.target, null)
  assert.equal(sim.nearCar, null)
  frames(sim, 61, { right: 1 })
  assert.equal(sim.nearCar, c)
  sim.step(0.09, { enter: true })
  assert.equal(sim.car, c)
  assert.equal(sim.p.driving, true)
  const events = frames(sim, 180, { forward: 1 })
  assert(events.some((e) => e.type === 'crash'))
  assert(c.x + 2.325 <= gate.x - gate.w / 2 + 0.001)
  assert(Math.abs(c.z - 31.6) < 0.1)
  frames(sim, 80, { forward: -1 })
  assert(c.speed < 0 && c.x < 22)
  sim.step(1 / 60, { enter: true })
  assert(sim.car)
  frames(sim, 55)
  sim.step(1 / 60, { enter: true })
  assert(!sim.car && sim.p.driving === false)
  assert(s.free(sim.p.x, sim.p.z, 0.3))
  assert(sim.enemies.length === 0)
  assert(sim.phase === 'play' && sim.p.hp === 100)
  console.log('vehicle and boundary checks passed')
}
{
  const s = new Space()
  const exit = s.add(3.6, 29.95, 4.8, 0.45, 2)
  const sim = new Sim(s, 0, true)
  const c = sim.cars[0]
  Object.assign(sim.p, { x: c.x, z: c.z + 2 })
  sim.step(1 / 60, { enter: true })
  assert.equal(sim.car, c)
  sim.step(1 / 60, { enter: true })
  assert.equal(sim.car, null)
  assert(sim.p.z > c.z)
  assert(!contact(sim.p.x, sim.p.z, 0.325, exit))
}
{
  const s = new Space()
  s.add(-3.3, 32.5, 3, 0.5, 1)
  const sim = new Sim(s, 1, true)
  frames(sim, 21, { forward: 1 })
  assert(sim.p.z >= 33.07)
  frames(sim, 25, (i) => ({ jump: i === 0, forward: 1 }))
  assert(sim.p.y >= 1 && !sim.p.grounded)
  frames(sim, 75, { forward: 1 })
  assert(sim.p.z < 31 && sim.p.y === 0 && sim.p.grounded)
  frames(sim, 3, { crouch: true, aim: true })
  assert(sim.p.crouch && sim.p.aim > 0.25)
  console.log('ledge, jump and crouch checks passed')
}

// Empty magazines, reload interruption, one trigger press, switching away
// from a partial magazine and back, and EMP edge handling.
{
  const sim = new Sim(map(), 1, true)
  const burst = frames(sim, 44, { fire: true })
  const shots = burst.filter((e) => e.type === 'shot').length
  assert(shots >= 7 && shots <= 8)
  assert.equal(sim.p.ammo, weapons[0].mag - shots)
  sim.step(1 / 60, { reload: true })
  assert(sim.p.reload > 0)
  sim.step(1 / 60, { swap: 1 })
  assert(sim.p.reload === 0 && sim.p.ammo === weapons[1].mag)
  sim.step(1 / 60, { swap: 0 })
  assert.equal(sim.p.ammo, weapons[0].mag - shots)
  const dry = frames(sim, 186, { fire: true })
  assert(dry.some((e) => e.type === 'reload') && sim.p.ammo === 0)
  frames(sim, 180)
  assert.equal(sim.p.ammo, sim.p.mag)
  sim.step(0.07, { emp: true })
  assert(sim.p.emp > 14.8 && sim.events.filter((e) => e.type === 'emp').length === 1)
  frames(sim, 30, { emp: true })
  assert(sim.p.emp > 14)
  sim.step(1 / 60, { swap: 2 })
  assert.equal(sim.p.mag, 10)
  check(sim)
  console.log('magazine, swap, reload and EMP checks passed')
}

// Camera can peek behind a nearby obstacle, but the muzzle cannot.
{
  const s = new Space()
  s.add(-3.3, 33.6, 0.45, 0.3, 3)
  const sim = new Sim(s)
  sim.activate()
  const e = sim.enemies[0]
  const aimed = sight(sim, e, 0, 0, 1.3)
  assert(sim.trace(aimed.origin, aimed.dir, 100).target === e)
  sim.step(1 / 60, { ...aimed, fire: true })
  const shot = sim.events.find((x) => x.type === 'shot')
  assert(shot && !shot.hit && shot.to.z > 33)
  assert(sim.hits === 0 && !sim.aimTarget && e.hp === e.maxHp)
  sim.p.x += 1.35
  frames(sim, 14, (i) => ({ ...sight(sim, e), fire: true, aim: true }))
  assert(sim.hits > 0)
  console.log('camera and muzzle occlusion checks passed')
}
{
  const sim = new Sim(new Space(), 1)
  Object.assign(sim.p, { x: -74, z: 18 })
  sim.beginStage(1)
  const guard = sim.enemies.find((e) => e.type === 4)
  Object.assign(guard, { x: -73.45, z: 19.7, yaw: 0 })
  const origin = { x: -73.45, y: 1.75, z: 20.52 },
    dir = { x: 0, y: 0, z: -1 }
  assert.equal(sim.trace(origin, dir, 180).target, guard)
  sim.step(1 / 60, { fire: true, yaw: 0, pitch: 0, origin, dir })
  assert.equal(guard.hp, guard.maxHp)
  assert(sim.events.find((e) => e.type === 'shot').to.z < sim.p.z)
  console.log('Third-person near-camera guard exclusion passed')
}
{
  const s = new Space()
  const sim = new Sim(s)
  sim.activate()
  const makeBullet = () => ({
    ...sim.p,
    y: 1,
    z: sim.p.z - 3,
    d: { x: 0, y: 0, z: 1 },
    origin: { x: sim.p.x, y: 1, z: sim.p.z - 3 },
    vx: 0,
    vy: 0,
    vz: 25,
    speed: 25,
    r: 0.15,
    life: 2,
    damage: 18,
  })
  const barrier = s.add(sim.p.x, sim.p.z - 1.8, 5, 0.2, 1.7)
  s.compile()
  sim.bullets.push(makeBullet())
  frames(sim, 18)
  assert.equal(sim.p.hp, 100)
  assert.equal(sim.bullets.length, 0)
  barrier.x += 8
  sim.bullets.push(makeBullet())
  frames(sim, 18)
  assert.equal(sim.p.hp, 82)
  sim.bullets.push(makeBullet())
  frames(sim, 1, { emp: true })
  assert.equal(sim.bullets.length, 0)
  console.log('projectile cover and interception checks passed')
}
{
  const sim = new Sim(new Space(), 1)
  sim.activate()
  const e = sim.enemies[0]
  for (const drone of sim.enemies.slice(1)) drone.delay = 100
  for (let n = 0; n < 300 && e.charge < 0.5; n++) frames(sim, 1)
  assert(e.charge >= 0.5 && e.lock)
  const locked = { ...e.lock }
  frames(sim, 18, { right: -1 })
  assert.deepEqual(e.lock, locked)
  const fired = frames(sim, 100, { right: -1 }).find((x) => x.type === 'enemyShot')
  assert.deepEqual(fired.to, locked)
  assert.equal(sim.p.hp, sim.p.maxHp)
  console.log('telegraph, fixed lock and dodging passed')
}
{
  const sim = new Sim(new Space(), 1, true)
  const race = new Circuit(sim)
  assert(!race.toggle())
  frames(sim, 61, { right: 1 })
  sim.step(1 / 60, { enter: true })
  assert(race.toggle())
  assert(!race.toggle())
  assert.equal(race.target, null)
  assert(race.toggle())
  sim.step(1 / 60, { enter: true })
  race.step(1 / 60)
  assert(!race.running && !race.target && !race.finished)
  const story = new Circuit(new Sim(new Space(), 1, false))
  assert(!story.toggle() && !story.running)
  // Neither endpoint is inside this gate. A swept test still catches entry.
  const start = race.points[0],
    offset = race.radius - 0.001
  sim.step(1 / 60, { enter: true })
  sim.car.x = start.x - 0.2
  sim.car.z = start.z + offset
  assert(race.toggle())
  assert(distance(sim.car, start) > race.radius)
  sim.car.x += 0.4
  assert(distance(sim.car, start) > race.radius)
  race.step(1 / 60)
  assert(race.started && race.index === 1 && race.time > 0 && race.time < 1 / 60)
  Object.assign(sim.car, { x: race.points[2].x, z: race.points[2].z })
  race.step(1 / 60)
  assert.equal(race.index, 1)
  assert.equal(race.target, race.points[1])
  race.reset()
  assert(!race.running && !race.target && !race.finished && race.time === 0)
  sim.car.x = start.x
  sim.car.z = start.z
  race.toggle()
  race.step(1 / 60)
  assert(!race.started && race.time === 0)
  sim.car.x += 0.05
  race.step(1 / 60)
  assert(race.started && race.time > 0)
  console.log('course cancellation, missed gates and swept timing passed')
}

// A marker may be approached by car, but boarding requires a separate E on
// foot. Both directions must preserve the loadout and reset the camera once.
for (const mapId of ['baoan', 'campus']) {
  const sim = new Sim(new Space(mapId), 1, true)
  const [a, b] = sim.stops
  Object.assign(sim.p, { x: a.x + 6, z: a.z })
  frames(sim, 1)
  assert.equal(sim.nearStop, a)
  assert.equal(sim.nextStop, b)
  sim.racing = true
  assert(!frames(sim, 1, { enter: true }).some((e) => e.type === 'travel'))
  sim.racing = false
  sim.step(0.11, { enter: true, yaw: 2, pitch: 0.2 })
  const events = sim.events.filter((e) => e.type === 'travel')
  assert.equal(events.length, 1)
  assert.equal(events[0].from, a)
  assert.equal(events[0].to, b)
  assert.equal(sim.p.yaw, b.yaw)
  assert.equal(sim.p.speed, 0)
  assert.equal(sim.nearStop, b)
  sim.step(1 / 60, { enter: true })
  assert.equal(sim.nearStop, a)
  assert(sim.space.free(sim.p.x, sim.p.z, 0.325))
  check(sim)
}
console.log('Both shuttles, race exclusion, and camera reset passed')
{
  const sim = new Sim(new Space(), 1)
  sim.activate()
  frames(sim, 61, { right: 1 })
  sim.step(0.08, { enter: true, support: true, emp: true })
  assert(sim.car && sim.p.driving)
  assert(sim.p.supportTime > 0 && sim.p.emp > 0)
  assert(sim.enemies.some((e) => e.stun > 0))
  for (const type of ['support', 'emp']) assert.equal(sim.events.filter((e) => e.type === type).length, 1)
  const victim = sim.enemies.find((e) => e.stun > 0)
  const before = sim.score
  sim.harm(victim, victim.hp)
  const event = sim.events.find((e) => e.type === 'blast')
  assert.equal(event.points, sim.score - before)
  assert(event.points > 0)
  sim.beginStage(1)
  for (let i = 0; i < 510 && !sim.active; i++) frames(sim, 1, { forward: -1 })
  assert(sim.active && sim.checkpoint.p.driving)
  sim.damage(sim.enemies[0], 999)
  assert.equal(sim.phase, 'lost')
  assert(sim.retry())
  assert.equal(sim.car, sim.cars[0])
  assert.equal(sim.car.speed, 0)
  sim.step(1 / 60, { enter: true })
  assert(!sim.car && sim.space.free(sim.p.x, sim.p.z, 0.31))
  console.log('In-car EMP, support, scoring and vehicle checkpoint passed')
}
{
  const sim = new Sim(new Space(), 0)
  sim.activate()
  sim.p.hp = 50
  const before = sim.allies.map((a) => ({ x: a.x, z: a.z }))
  const events = frames(sim, 70, (n) => ({ support: n < 2 }))
  assert.equal(events.filter((e) => e.type === 'support').length, 1)
  assert.equal(sim.allies.filter((a) => a.support).length, 2)
  assert(sim.allies.every((a) => a.type === 6 && a.ground && a.height > 1.75))
  assert(sim.p.hp >= 75 && sim.p.support > 20)
  assert(events.some((e) => e.type === 'allyShot'))
  frames(sim, 552)
  assert.equal(sim.p.supportTime, 0)
  assert.equal(sim.allies.length, before.length)
  assert(sim.allies.some((a, i) => distance(a, before[i]) > 0.2))
  check(sim)
}
{
  const sim = new Sim(new Space(), 1)
  sim.p.x = -74
  sim.p.z = 18
  sim.beginStage(1)
  const shield = sim.enemies.find((e) => e.type === 4)
  Object.assign(shield, { x: -74, z: 10, yaw: Math.PI })
  const shot = sight(sim, shield)
  assert(sim.trace(shot.origin, shot.dir, 20).shield)
  sim.step(1 / 60, { ...shot, aim: true, fire: true })
  assert(shield.shield < 1 && shield.shield > 0)
  assert(shield.maxHp - shield.hp < weapons[0].damage)
  sim.step(1 / 60, { emp: true })
  assert(!shield.shield && shield.stun > 0)
  const held = sim.objective.value
  assert(held > 0 && sim.objective.inside)
  sim.p.x += 11
  frames(sim, 30)
  assert.equal(sim.objective.value, held)
  assert(!sim.objective.inside)
  check(sim)
}
{
  // The pursuing hound must take a detour around cover, telegraph its lunge
  // and do damage only upon reaching its fixed point.
  const scene = new Space()
  scene.add(-3.3, 25, 7, 0.6, 1.7)
  const sim = new Sim(scene, 1)
  sim.activate()
  const dog = sim.enemies.find((e) => e.type === 3)
  Object.assign(dog, { x: -3.3, z: 18 })
  for (const other of sim.enemies) if (other !== dog) other.delay = 100
  let detour = false,
    charged = false,
    dashed = false
  for (let n = 0; n < 60 * 13 && sim.p.hp === 100; n++) {
    frames(sim, 1)
    detour ||= Math.abs(dog.x + 3.3) > 3.5
    charged ||= dog.charge > 0.6
    dashed ||= dog.dash > 0
  }
  assert(detour && charged && dashed)
  assert(sim.p.hp < 100)
}
console.log('Allied support, shield break, objective pause and hound detour passed')
for (const mapId of ['baoan', 'campus']) {
  for (let i = 0; i < 3; i++) {
    const scene = mapId === 'campus' ? new Space(mapId) : map()
    const stats = campaign(scene, i, { gun: i, view: i % 2, perks: [i, i, i], retryStage: 1 })
    console.log('Mission rules', JSON.stringify(stats))
  }
}
console.log('All four objectives, three upgrades, retries and both bosses passed')
