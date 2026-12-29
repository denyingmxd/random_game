const { check } = require('./browser.cjs')
check(async ({ p, key, click, take, expect, delay }) => {
  await click('#start')
  const out = await p.evaluate(() => {
    const { app, g, u, r, sites } = window.__whTest
    app.debugStop = true
    const ids = [105570461, 105570466, 243164211, 243164213, 455183539, 188662010]
    const err = [],
      cross = []
    let profiles = g.routes.filter((r) => r.profile)
    for (let road of profiles.filter((r) => ids.includes(r.sid) || r.k >= 6)) {
      const a = road.path.at(0)
      u.reset(road.k < 6 ? 1 : 0, { ...a, y: road.roadY(0, a.x, a.z), bridge: -1 })
      let bad = false,
        sw = false
      let hi = -100,
        lo = 100
      for (let t = 0.48; t < road.path.len; t += 0.48) {
        const q = road.path.at(t),
          y = road.roadY(t, q.x, q.z)
        hi = Math.max(y, hi)
        lo = Math.min(y, lo)
        const moved = u.slide(q.x - u.x, q.z - u.z)
        if (!moved || Math.abs(u.y - y) > 1.47) {
          err.push([
            road.sid,
            Math.round(t),
            Math.round(q.x),
            Math.round(q.z),
            u.y.toFixed(1),
            y.toFixed(1),
            moved,
          ])
          bad = true
          break
        }
        if (ids.includes(road.sid) && Math.floor(t * 100) % 6 === 0) {
          u.yaw = u.focus = q.yaw
          u.camY = u.y
          const c = u.camera()[0]
          if (!Number.isFinite(c.y) || (u.y < -2.9 && c.y > 2.8)) sw = true
        }
      }
      if (ids.includes(road.sid))
        cross.push([road.sid, road.path.len.toFixed(0), lo.toFixed(1), hi.toFixed(1), bad, sw])
    }
    return { cross, err, n: profiles.length }
  })
  console.log(JSON.stringify(out))
  const shots = [
    ['shou-1', 105570461, 17, 0],
    ['shou-2', 105570461, 116, 0],
    ['shou-3', 105570466, 195, 1],
    ['bayi-1', 243164211, 24, 0],
    ['bayi-2', 243164211, 210, 0],
    ['bayi-3', 243164213, 525, 1],
    ['dadong', 455183539, 165, 0],
    ['dadong2', 188662010, 247, 1],
    ['bayi-4', 243164211, 567, 0],
    ['tbridge', 612506844, 40, 0],
    ['baotong', 703324090, 21, 0],
  ]
  for (const [name, id, s, view] of shots) {
    if (process.argv.length > 4 && !process.argv.slice(4).includes(name)) continue
    await p.evaluate(
      ([id, s, view]) => {
        const { app, g, u, r } = window.__whTest
        const route = g.routes.find((v) => v.sid === id),
          q = route.path.at(s)
        u.reset(route.k >= 6 ? 0 : 1, { ...q, y: route.roadY(s, q.x, q.z), bridge: -1 })
        u.view = view
        app.modeChanged()
        app.draw(0.02, true)
        app.draw(0.04, true)
      },
      [id, s, view],
    )
    await delay(180)
    await take('grade-' + name)
  }
  expect.deepEqual(out.err, [])
  expect.ok(out.cross.every((r) => !r[4] && !r[5]))
})
