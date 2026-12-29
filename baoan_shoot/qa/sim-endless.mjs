// Arena regressions use the same Space as the rest of the scene checks.
// defend() completes multiple boss fights using only public player inputs.
import assert from 'node:assert/strict'
import { Sim } from '../src/sim.js'
import { aimAt, distance } from '../src/space.js'
import { sightline } from './sim-play.mjs'

const dt = 1 / 60
function frames(s, n, input = {}) {
  for (let i = 0; i < n; i++) s.step(dt, input)
}
function walk(s, agent, goal) {
  Object.assign(agent, { x: s.p.x, z: s.p.z })
  const next = s.nav.guide(agent, goal, dt)
  return { yaw: aimAt(s.p, next), forward: 1, sprint: true }
}
const walker = () => ({ id: 94, body: 0.34, height: 1.76, navTime: 0 })

function checkSupplies(space) {
  for (const kind of ['health', 'pulse', 'rapid']) {
    const s = new Sim(space, 1, false, true),
      agent = walker(),
      p = s.p
    const item = s.pickups.find((q) => q.kind === kind)
    assert(item && s.pickups.length === 3)
    assert.deepEqual(Object.keys(item).sort(), ['kind', 'x', 'y', 'z'])
    if (kind === 'health') s.damage(p, 56)
    if (kind === 'pulse') {
      frames(s, 240)
      s.step(dt, { support: true, emp: true })
      assert(p.support > 0 && p.emp > 0)
    }
    if (kind === 'rapid') s.step(dt, { fire: true })
    for (let n = 0; n < 200 && s.pickups.includes(item); n++) s.step(dt, walk(s, agent, item))
    assert(!s.pickups.includes(item) && s.pickups.length === 2)
    const pickups = s.events.filter((ev) => ev.type === 'pickup')
    assert.equal(pickups.length, 1)
    assert.equal(pickups[0].kind, kind)
    assert(distance(pickups[0].at, item) < 1e-7)
    if (kind === 'health') assert.equal(p.hp, 89)
    if (kind === 'pulse') assert(p.emp === 0 && p.support === 0 && p.supportTime > 0)
    if (kind === 'rapid') {
      assert(p.ammo === p.mag && s.endless.rapid === 8)
      const initial = s.shots
      frames(s, 60, { fire: true })
      assert(s.shots - initial >= 14)
    }
  }
}
function checkBoundary(space) {
  for (const [automatic, running] of [
    [true, false],
    [false, false],
    [true, true],
    [false, true],
  ]) {
    const s = new Sim(space, 1, false, true)
    const mode = s.endless
    assert(!s.car && !s.nearStop && !s.nearCar)
    assert(s.target.radius === mode.radius && mode.radius === 26)
    if (running) frames(s, 240)
    for (let i = 0; i < 230 && !s.tethered; i++)
      s.step(dt, { forward: 1, yaw: Math.PI, sprint: true, enter: i === 0 })
    assert(s.active === running && s.tethered && mode.returnTime > 5.9)
    assert(s.waypoint === s.target && s.route.length >= 2 && !s.car)
    assert(distance(s.route.at(-1), s.target) < 0.5)
    const clock = mode.countdown
    frames(s, 65, { fire: true, emp: true, support: true })
    assert.equal(s.shots, 0)
    assert(s.p.support === 0 && s.p.emp === 0 && s.active === running)
    assert.equal(clock, mode.countdown)
    const agent = walker()
    for (let i = 0; i < 310 && s.tethered; i++) s.step(dt, automatic ? {} : walk(s, agent, s.target))
    assert(!s.tethered && !s.waypoint && s.route.length === 0)
    assert.equal(mode.returnTime, 0)
    assert(automatic ? distance(s.p, s.target) < 8 : distance(s.p, s.target) > 20)
    if (automatic) assert(s.p.protection > 0)
    assert.equal(s.active, running)
    assert(s.nav.free(s.p.x, s.p.z, 0.32, 1.75))
  }
}

// Standing just behind the academic building once left an orbiting drone
// and a shield guard hidden forever. The units now move to a firing lane.
function checkCorners(space) {
  for (const wave of [6, 17]) {
    const s = new Sim(space, 1, false, true)
    const angle = space.mapId === 'campus' ? (7 * Math.PI) / 8 : 0
    const site = s.nav.place(
      s.target.x + 24 * Math.cos(angle),
      s.target.z + 24 * Math.sin(angle),
      0.6,
      1.8,
      null,
      (q) => distance(q, s.target) > 24.8
    )
    Object.assign(s.p, site, { yaw: aimAt(site, s.target), protection: 30 })
    s.endless.wave = wave
    s.ops.prepare()
    s.ops.beforeCombat(s.endless.countdown)
    const blocked = new Set(s.enemies)
    for (let n = 0; n < 16 * 60 && blocked.size; n++) {
      if (n % 10 === 0) for (const e of blocked) if (sightline(s, e)) blocked.delete(e)
      s.step(dt)
    }
    assert.equal(blocked.size, 0, 'No line of sight around ' + s.target.name + ' wave ' + wave)
  }
}
function checkLoss(space) {
  const s = new Sim(space, 2, false, true),
    mode = s.endless
  assert(!s.activate() && mode.countdown === 4 && !s.active && !s.enemies.length)
  frames(s, 239)
  assert(!s.active && !mode.bestWave)
  s.step(dt)
  assert(s.active && mode.bestWave === 1 && mode.countdown === 0)
  frames(s, 3600)
  assert.equal(s.phase, 'lost')
  assert(!s.retry() && !s.upgrade(0))
  assert.equal(s.p.hp, 0)
  const fresh = new Sim(space, 2, false, true)
  assert.equal(fresh.p.hp, fresh.p.maxHp)
  assert.equal(fresh.score, 0)
  fresh.endless.bestWave = 12
  frames(fresh, 240)
  assert.equal(fresh.endless.bestWave, 12)
}

// Expedited wave lifecycle stress test. Only this structural check applies
// direct damage to units. It also tests a boss destroyed in one frame.
function checkRotation(space) {
  const campaign = new Sim(space, 1)
  const baseline = { ...campaign.settings }
  const s = new Sim(space, 1, false, true),
    mode = s.endless
  const tactical = new Set()
  let total = 0,
    points = 0
  for (let wave = 1; wave <= 39; wave++) {
    assert.equal(mode.wave, wave)
    assert.equal(mode.cleared, wave - 1)
    assert.equal(mode.isBoss, wave % 3 === 0)
    assert(!s.boss && !s.active && !s.enemies.length)
    assert(s.total <= 15 && s.remaining === s.total)
    for (const item of s.pickups) {
      assert(s.nav.free(item.x, item.z, 0.45, 1.8))
      assert(distance(item, s.target) < mode.radius)
      const path = s.nav.directions(s.p, item)
      assert(distance(path.at(-1), item) < 0.1)
    }
    total += s.total
    s.ops.beforeCombat(mode.countdown)
    assert(s.active && Boolean(s.boss) === mode.isBoss)
    for (let batch = 0; batch < 18 && s.phase === 'play'; batch++) {
      const live = s.enemies.filter((e) => !e.dead)
      assert(live.length > 0 && live.length <= 8)
      // Surge straight at the commander on later waves, leaving guards
      // alive. The arena must queue reinforcements until there is room.
      const hits = wave >= 24 && mode.isBoss ? live.slice(0, 1) : live
      for (const e of hits) {
        assert(Number.isFinite(e.hp) && e.hp > 0)
        if (e.ground) assert(s.nav.free(e.x, e.z, e.body, e.height))
        s.harm(e, e.hp)
      }
      s.ops.tick(dt, live.length - hits.length)
    }
    assert.equal(s.phase, 'upgrade')
    assert.equal(mode.cleared, wave)
    assert.equal(s.kills, total)
    assert.equal(s.remaining, 0)
    assert(s.objective.done && !s.bullets.length && !s.pickups.length)
    assert(s.score > points + s.bonus)
    points = s.score
    assert.equal(new Set(s.choices.map((c) => c.id)).size, 3)
    assert(!s.upgrade(-1) && !s.upgrade(3))
    const pick = s.choices.findIndex((c) => !tactical.has(c.id))
    const idx = pick < 0 ? 0 : pick
    const id = s.choices[idx].id
    assert(s.upgrade(idx) && !s.upgrade(idx))
    if (!s.perks.includes(id)) tactical.add(id)
    if (id === 'supply') assert.equal(s.pickups.length, 6)
    s.events.length = 0
  }
  assert.equal(s.perks.length, 9)
  assert.equal(new Set(s.perks).size, 9)
  assert.equal(tactical.size, 6)
  assert.equal(mode.bestWave, 39)
  assert.equal(mode.wave, 40)
  assert.deepEqual(new Sim(space, 1).settings, baseline)
  assert.equal(campaign.endless, null)
  assert.equal(new Sim(space, 1, true).endless, null)
}

function defend(space, level) {
  const s = new Sim(space, level, false, true),
    p = s.p,
    mode = s.endless,
    agent = walker()
  const types = new Set(),
    bosses = [],
    events = new Set()
  let hidden = 0
  const gun = [1, 0, 2][level],
    view = level === 1 ? 1 : 0
  for (let n = 0; n < 180 / dt; n++) {
    if (s.phase === 'upgrade') {
      assert.equal(mode.cleared, mode.wave)
      assert(!s.active && s.remaining === 0 && s.objective.done)
      if (mode.cleared === 7) break
      const preferred = ['power', 'repair', 'overload'][mode.wave - 1]
      const idx = s.choices.findIndex((c) => c.id === preferred)
      assert(s.upgrade(Math.max(0, idx)))
      assert.equal(mode.countdown, 3)
      assert(p.ammo === p.mag && !p.reload)
      continue
    }
    assert.equal(s.phase, 'play')
    let input = {}
    if (s.tethered) input = walk(s, agent, s.target)
    else if (!s.active) {
      const rapid = s.pickups.find((q) => q.kind === 'rapid')
      if (rapid && level === 2) input = walk(s, agent, rapid)
    } else {
      if (s.boss && !bosses.includes(s.boss.type)) bosses.push(s.boss.type)
      const live = s.enemies.filter((e) => !e.dead).sort((a, b) => a.hp - b.hp)
      for (const e of live) types.add(e.type)
      const shot = live.map((e) => sightline(s, e, view)).find(Boolean)
      if (shot) {
        hidden = 0
        input = shot
        if (level === 2) input.right = Math.cos(s.time * 1.83) > 0 ? 1 : -1
      } else {
        hidden += dt
        if (hidden > 0.45 && live.length) input = walk(s, agent, live[0])
      }
      if (p.gun !== gun) input.swap = gun
      if (!p.support) input.support = true
      if (!p.emp && live.some((e) => distance(e, p) < p.empRadius)) input.emp = true
    }
    s.step(dt, input)
    for (const ev of s.events) events.add(ev.type)
    s.events.length = 0
    assert(s.remaining >= 0 && s.remaining <= s.total)
    assert(p.hp > 0 && p.hp <= p.maxHp)
  }
  assert.equal(s.phase, 'upgrade')
  assert.equal(mode.cleared, 7)
  assert.equal(mode.bestWave, 7)
  assert.deepEqual([...types].sort(), [0, 1, 2, 3, 4, 5])
  assert.deepEqual(bosses, space.mapId === 'campus' ? [5, 2] : [2, 5])
  for (const key of ['shot', 'blast', 'support', 'allyShot', 'emp']) assert(events.has(key))
  if (level === 2) assert(events.has('pickup'))
  console.log(
    'Arena clear',
    space.mapId,
    level,
    mode.cleared + ' waves',
    s.kills + ' kills',
    s.score + ' points'
  )
}

export function checkEndless(space) {
  checkSupplies(space)
  checkBoundary(space)
  checkCorners(space)
  checkLoss(space)
  checkRotation(space)
  console.log('Arena supplies, recovery, loss and 39 rotations passed', space.mapId)
  for (const level of [0, 1, 2]) defend(space, level)
}
