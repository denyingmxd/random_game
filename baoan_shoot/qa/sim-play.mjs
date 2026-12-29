// End-to-end controller for both the compact test maps and the full city kit.
// It generates ordinary inputs: no health changes, teleports, or forced kills.
import assert from 'node:assert/strict'
import { Sim } from '../src/sim.js'
import { aimAt, distance } from '../src/space.js'

export function sightline(sim, e, view = 0) {
  const p = sim.p,
    a = aimAt(p, e)
  const origin = {
    x: p.x + view * (0.53 * Math.cos(a) - 2.52 * Math.sin(a)),
    y: p.y + 1.57 + view * 0.5,
    z: p.z + view * (0.53 * Math.sin(a) + 2.52 * Math.cos(a)),
  }
  const x = e.x - origin.x,
    y = e.y - origin.y,
    z = e.z - origin.z
  const len = Math.hypot(x, y, z),
    dir = { x: x / len, y: y / len, z: z / len }
  const pitch = Math.asin(y / len)
  if (Math.abs(pitch) > 1.35) return null
  const shot = sim.trace(origin, dir, 220)
  if (shot.target !== e) return null
  const m = { x: p.x, y: p.y + 1.47, z: p.z }
  const mx = shot.point.x - m.x,
    my = shot.point.y - m.y,
    mz = shot.point.z - m.z
  const range = Math.hypot(mx, my, mz)
  if (sim.space.ray(m, { x: mx / range, y: my / range, z: mz / range }, range) < range - 0.002) return null
  return { yaw: Math.atan2(x, -z), pitch, origin, dir, aim: true, fire: true }
}

function steer(sim, walker, goal, dt) {
  const p = sim.p
  if (!goal || distance(p, goal) < 0.6) return {}
  walker.x = p.x
  walker.z = p.z
  walker.slow = p.speed < 0.32 ? walker.slow + dt : 0
  let waypoint
  if (goal === sim.waypoint) {
    assert(sim.route.length >= 2, 'No route to ' + goal.name)
    assert(distance(sim.route[0], p) < 0.05)
    assert(distance(sim.route.at(-1), goal) < goal.radius)
    waypoint = sim.route[1]
    if (distance(p, waypoint) < 0.7 && sim.route[2]) waypoint = sim.route[2]
  } else waypoint = sim.nav.guide(walker, goal, dt)
  return { forward: 1, sprint: true, jump: walker.slow > 0.35, yaw: aimAt(p, waypoint) }
}
export function campaign(space, difficulty, options = {}) {
  const { view = 0, gun = 0, perks = [0, 0, 1], retryStage = -1, dt = 1 / 60, verbose = false } = options
  const sim = new Sim(space, difficulty, false)
  const p = sim.p
  const walker = { id: 91, body: 0.342, height: 1.76, navTime: 0, path: [], slow: 0 }
  const events = {},
    types = new Set(),
    modes = new Set(),
    phases = new Set(),
    starts = []
  let previous = -1,
    tried = false,
    blind = 0,
    shotsUnblocked = 0
  const status = () =>
    JSON.stringify({
      map: space.mapId,
      difficulty,
      stage: sim.stage,
      phase: sim.phase,
      goal: sim.waypoint?.name,
      x: +p.x.toFixed(1),
      z: +p.z.toFixed(1),
      time: +sim.time.toFixed(1),
      hp: p.hp,
      title: sim.title,
      left: sim.remaining,
      live: sim.enemies.filter((e) => !e.dead).map((e) => [e.type, Math.round(e.x), Math.round(e.z), e.hp]),
    })
  for (let n = 0; n < 240 / dt; n++) {
    if (sim.phase === 'upgrade') {
      assert.equal(sim.remaining, 0)
      assert(sim.objective.done)
      assert.equal(sim.choices.length, 3)
      assert.equal(sim.waypoint, null)
      assert(!sim.upgrade(3))
      assert(sim.upgrade(perks[sim.stage]))
      assert(!sim.upgrade(0))
      assert.equal(p.hp, p.maxHp)
      assert.equal(p.ammo, p.mag)
      assert.equal(p.reload, 0)
      assert.equal(p.supportTime, 0)
      continue
    }
    if (sim.phase === 'lost') {
      assert(!tried && sim.stage === retryStage, status())
      tried = true
      const checkpoint = { ...sim.checkpoint }
      assert(sim.retry())
      assert(!sim.retry())
      assert.equal(sim.kills, checkpoint.kills)
      assert.equal(sim.score, checkpoint.score)
      assert.equal(sim.objective.progress, 0)
      assert.equal(sim.enemies.length, sim.ops.waves[0].length)
      assert.equal(sim.remaining, sim.total)
      assert.equal(sim.perks.length, retryStage)
      continue
    }
    if (sim.phase === 'won') break
    if (sim.stage !== previous) {
      previous = sim.stage
      starts.push([sim.stage, Math.round(sim.time)])
      modes.add(sim.objective.kind)
    }
    if (verbose && n % Math.round(3 / dt) === 0) console.log(status())
    if (sim.boss) phases.add(sim.boss.phase)
    for (const e of sim.enemies) types.add(e.type)
    let input = {}
    if (!sim.active || sim.tethered) {
      if (sim.waypoint?.kind === 'stop' && sim.waypoint === sim.nearStop) input.enter = true
      else input = steer(sim, walker, sim.waypoint, dt)
    } else if (sim.stage !== retryStage || tried) {
      const live = sim.enemies.filter((e) => !e.dead).sort((a, b) => a.hp - b.hp)
      const cmd = live.map((e) => sightline(sim, e, view)).find(Boolean)
      if (cmd) {
        input = cmd
        blind = 0
        shotsUnblocked++
      } else {
        blind += dt
        const marker = sim.waypoint
        if (!sim.objective.inside && marker) input = steer(sim, walker, marker, dt)
        else if (!marker && blind > 0.5 && live.length) input = steer(sim, walker, live[0], dt)
      }
      if (p.gun !== gun) input.swap = gun
      if (!p.support) input.support = true
      if (!p.emp && live.some((e) => distance(e, p) < p.empRadius)) input.emp = true
      if (!live.length && !p.reload && p.ammo < p.mag) input.reload = true
    }
    sim.step(dt, input)
    for (const e of sim.events) {
      if (e.type === 'blast') assert([100, 220, 1200, 135, 210, 1450].includes(e.points))
      events[e.type] = (events[e.type] || 0) + 1
    }
    sim.events.length = 0
    assert(sim.remaining >= 0 && sim.remaining <= sim.total)
    assert(p.hp >= 0 && p.hp <= p.maxHp)
    assert(p.ammo >= 0 && p.ammo <= p.mag)
    assert(sim.objective.progress >= 0 && sim.objective.progress <= 1)
    if (n % 60 === 0) {
      for (const obj of [p, ...sim.enemies, ...sim.allies, ...sim.bullets, ...sim.cars]) {
        for (const v of Object.values(obj)) if (typeof v === 'number') assert(Number.isFinite(v))
      }
    }
  }
  assert.equal(sim.phase, 'won', status())
  assert.equal(tried, retryStage >= 0)
  assert.equal(sim.kills, 33)
  assert(shotCountOK(sim, shotsUnblocked))
  assert.equal(sim.perks.length, 3)
  assert.equal(p.maxHp, perks[0] === 1 ? 145 : 100)
  assert.equal(p.empRadius, perks[0] === 2 ? 36 : 24)
  assert.equal(sim.capacity(0), perks[1] === 0 ? 45 : 30)
  assert.equal(p.supportMax, perks[2] === 2 ? 16 : 24)
  assert.equal(sim.cars.length, 3)
  assert.equal(sim.stage, 3)
  assert.equal(sim.boss.type, space.mapId === 'campus' ? 5 : 2)
  assert(sim.boss.dead)
  assert.deepEqual([...modes], ['clear', 'hold', 'collect', 'boss'])
  assert.deepEqual([...phases], [1, 2, 3])
  assert.deepEqual([...types].sort(), [0, 1, 3, 4, sim.boss.type].sort())
  for (const key of ['shot', 'allyShot', 'support', 'emp', 'blast', 'travel', 'beacon'])
    assert(events[key], key)
  if (retryStage >= 0) for (const key of ['enemyShot', 'hurt']) assert(events[key])
  const time = sim.time
  sim.step(1 / 60, { fire: true })
  assert.equal(time, sim.time)
  return {
    map: space.mapId,
    difficulty,
    gun,
    view,
    seconds: Math.round(time),
    kills: sim.kills,
    hits: sim.hits,
    shots: sim.shots,
    score: sim.score,
    starts,
    retry: tried,
    travel: events.travel,
  }
}
function shotCountOK(sim, frames) {
  return sim.hits > 0 && sim.hits <= sim.shots && frames >= sim.shots
}
