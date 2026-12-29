const { check } = require('./browser.cjs')
check(async ({ p, key, take, delay, click, expect }) => {
  await click('#start')
  const data = await p.evaluate(() => {
    const { app, r, tours, g, u } = window.__whTest
    app.debugStop = true
    return tours
      .filter((t) => t.coach)
      .map((t) => {
        let path = new Set(),
          problems = [],
          samples = 0
        u.route(t)
        for (let i = 0; i < t.len; i += 1.64) {
          let q = t.at(i)
          if (q.bridge >= 0) path.add(g.bridges[q.bridge].name)
          for (let end of [-4.45, 0, 4.45]) {
            let x = q.x + Math.sin(q.yaw) * end,
              z = q.z - Math.cos(q.yaw) * end
            let b = g.collision(x, z, 1.123, q.y)
            if (b && q.bridge < 0) problems.push([Math.round(i), Math.round(x), Math.round(z), b.id])
            samples++
          }
        }
        return {
          name: t.name,
          m: Math.round(t.len),
          path: [...path],
          samples,
          n: problems.length,
          problems: problems.slice(0, 4),
        }
      })
  })
  console.log(JSON.stringify(data))
  expect.equal(data.length, 3)
  expect.ok(data.every((t) => !t.n))
  for (let [id, point, time, view, dir] of [
    [17, 0.522, 0, 0, -0.64],
    [17, 0.366, 0, 1, 0.4],
    [17, 0.622, 1, 1, 2.6],
    [18, 0.311, 1, 0, 0.76],
    [18, 0.694, 0, 1, 0],
    [18, 0.213, 0, 1, 1.1],
    [19, 0.644, 0, 0, 0],
    [19, 0.721, 0, 1, 0],
  ]) {
    await p.evaluate(
      ([id, a, time, v, d]) => {
        const { u, app, g, r, tours } = window.__whTest
        app.map.preview = tours[id]
        app.map.place('depart')
        u.seek(a)
        u.view = v
        u.reorient()
        u.rotate(d, 0)
        app.modeChanged()
        r.period(time, true)
        app.dressing.update(u, true)
        app.closeToast()
        app.draw(0.033, true)
      },
      [id, point, time, view, dir],
    )
    await delay(120)
    await take('bus' + id + '-' + Math.round(point * 1000))
  }
  await key('w')
  expect.ok(await p.evaluate(() => !window.__whTest.u.coach && !window.__whTest.u.tour))
  const dest = await p.evaluate(() => {
    const { u, app, g, r, tours } = window.__whTest
    u.route(tours[18])
    u.seek(1)
    u.update(0.01, { forward: 0, side: 0, rise: 0, brake: false, lx: 0, ly: 0, shift: false })
    app.modeChanged()
    app.command('observe')
    return [u.mode, u.coach, app.locationName()]
  })
  expect.deepEqual(dest, [0, false, '黄鹤楼'])
})
