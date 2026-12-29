const { check } = require('./browser.cjs')
const pairs = [
  [0, 18],
  [18, 31],
  [31, 0],
  [0, 10],
  [10, 16],
  [16, 30],
  [30, 17],
  [11, 22],
  [2, 3],
  [3, 7],
  [6, 0],
  [36, 22],
  [7, 24],
  [20, 2],
  [8, 9],
  [19, 25],
  [28, 27],
  [33, 32],
  [1, 18],
  [25, 24],
  [12, 15],
  [0, 32],
  [23, 5],
  [39, 27],
  [0, 1],
  [2, 31],
]
check(async ({ p, click, take, delay, key, expect }) => {
  await click('#start')
  await key('m')
  await click('[data-act="choose:0"]')
  await delay(480)
  await take('maptaxi')
  await click('[data-act="jump"]')
  await key('m')
  await click('[data-act="area:汉口"]')
  await click('[data-act="choose:0"]')
  await delay(340)
  await click('[data-act="taxi"]')
  await delay(1280)
  await take('taxi0')
  expect.equal(await p.evaluate(() => window.__whTest.u.tour?.name), '江汉关')
  await key('w')
  await delay(120)
  expect.ok(await p.evaluate(() => !window.__whTest.u.tour))
  const report = await p.evaluate((pairs) => {
    const { app, g, sites, u } = window.__whTest
    app.debugStop = true
    const { hypot, max, min, abs } = Math
    let missing = [],
      invalid = [],
      stuck = [],
      t0 = performance.now(),
      km = 0
    let idle = { forward: 0, side: 0, lx: 0, ly: 0, rise: 0, brake: false, shift: true }
    for (let [a, b] of pairs) {
      try {
        u.reset(0, sites[a].dest)
        app.map.chosen = sites[b]
        app.map.place('taxi')
      } catch (e) {
        console.log('Error in', a, b, e.stack.slice(0, 880))
        return { a, b, err: e.stack.slice(0, 880) }
      }
      const t = u.tour
      if (!t) {
        missing.push([a, b])
        continue
      }
      km += t.len / 1000
      let hits = 0,
        wet = 0,
        bumpy = 0,
        steep = 0,
        gaps = 0
      for (let s = 0, last = t.at(0); s < t.len; s += 1.6) {
        const q = t.at(s),
          f = g.surface(q.x, q.z, q.bridge, q.y)
        if (f.wet) wet++
        if (!g.inside(q.x, q.z) || (q.bridge < 0 && g.collision(q.x, q.z, 1.01, q.y))) hits++
        if (abs(last.y - q.y) > 1.15) bumpy++
        if (abs(f.y - q.y) > 1.5) gaps++
        if (hypot(Math.sin(last.yaw) - Math.sin(q.yaw), Math.cos(last.yaw) - Math.cos(q.yaw)) > 1.35)
          steep++
        last = q
      }
      if (wet + hits + bumpy + steep + gaps) invalid.push([a, b, wet, hits, bumpy, steep, gaps])
      for (let i = 0; i < 60000 && u.tour; i++) u.update(1 / 24, idle)
      if (u.tour || u.stopAt !== sites[b]) stuck.push([a, b, 'stuck'])
      app.command('observe')
      if (u.mode !== 0 || hypot(u.x - sites[b].dest.x, u.z - sites[b].dest.z) > 3)
        stuck.push([a, b, 'exit'])
    }
    u.reset(0, sites[0].dest)
    app.map.chosen = sites[18]
    app.map.place('taxi')
    return { km, missing, stuck, invalid, elapsed: performance.now() - t0 }
  }, pairs)
  console.log('trips', JSON.stringify(report))
  expect.ok(!report.err)
  for (let i of [49, 91, 155, 555, 2186, 2378, 2440, 3540, 5800, 8546]) {
    await p.evaluate((i) => {
      const { app, u } = window.__whTest
      const t = u.tour
      u.route(t, Math.min(i, t.len - 1))
      u.speed = 18
      app.hud(true)
      app.draw(0.016, true)
      app.closeToast()
    }, i)
    await delay(130)
    await take('taxi' + i)
  }
  expect.deepEqual(report.missing, [])
  expect.deepEqual(report.stuck, [])
  expect.deepEqual(report.invalid, [])
})
