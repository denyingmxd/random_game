const { check } = require('./browser.cjs')
check(async ({ p, click, expect }) => {
  await click('#start')
  const out = await p.evaluate(() => {
    const { app, r, freeze, life, u, g, sites } = window.__whTest
    freeze()
    let activity = [],
      errors = [],
      hops = [],
      traces = [],
      maxPersons = 0
    const { abs, max, min, hypot, cos, sin } = Math
    let flow = life.flow,
      t0 = performance.now()
    for (const idx of [18, 19, 4, 34, 1, 42, 40, 8, 0, 17, 31, 28]) {
      const site = sites[idx]
      u.reset(site.mode, site.dest)
      let count0 = 0,
        lowest = 999,
        t = 0,
        passing = 0,
        halted = 0,
        buses = 0
      for (let i = 0; i < 375; i++) {
        let dt = 0.11111
        r.u.clock.value += dt
        u.lightTime+=dt
        life.update(dt, u, true)
        let size = flow.active.size
        if (!i) count0 = size
        lowest = min(lowest, size)
        for (const c of flow.active.values()) {
          if (![c.x, c.z, c.velocity, c.y, c.s, c.yaw].every(Number.isFinite)) errors.push(c.id)
          if (c.coach) buses++
          if (c.s < -0.01 || c.s > c.r.path.len + 0.01) errors.push('bad station')
          if (c.velocity < 0.42) halted++
          if (c.velocity > 2) passing++
        }
        if (!i)
          maxPersons = max(
            maxPersons,
            life.people.reduce((a, s) => a + s.body.obj.count, 0),
          )
      }
      activity.push([
        idx,
        count0,
        lowest,
        Math.round(passing / 375),
        Math.round(halted / 375),
        Math.round(buses / 375),
      ])
    }
    const input = { forward: 1, side: 0, rise: -1, brake: false, lx: 0, ly: 0, shift: true }
    for (const b of g.bridges) {
      let ht = 0,
        center = 0
      for (let s = 0; s < b.len; s += 3.5) {
        let h = b.clearance?.(s) || 0
        if (h > ht) {
          ht = h
          center = s
        }
      }
      const q = b.at(center || b.focus)
      u.moveTo(3, q.x + 437 * q.dz, q.z - 437 * q.dx, q.yaw + Math.PI / 2, 88)
      let trace = []
      for (let i = 0; i < 640; i++) {
        let y = u.y
        u.update(1 / 75, input)
        if (abs(u.y - y) > 6)
          trace.push([i, Math.round(u.y), Math.round(u.y - y), Math.round(u.floorAt(u.x, u.z))])
      }
      if (trace.length) traces.push([b.i, ...trace.slice(0, 2)])
    }
    return {
      activity,
      maxPersons,
      stats: flow.stats,
      err: errors.slice(0, 6),
      ms: Math.round(performance.now() - t0),
      traces,
    }
  })
  console.log(JSON.stringify(out))
  expect.ok(out.maxPersons >= 3)
  expect.ok(out.stats.red > 5 && out.stats.joined > 8 && out.stats.board > 0)
  expect.deepEqual(out.err, [])
})
