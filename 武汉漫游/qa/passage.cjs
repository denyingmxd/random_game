const { check } = require('./browser.cjs')
check(async ({ p, key, take, delay, click, expect }) => {
  await click('#start')
  let door = await p.evaluate(() => {
    let { app, g, u, sites } = window.__whTest
    app.debugStop = true
    app.map.chosen = sites[5]
    app.map.place('jump')
    const k = { forward: 1, side: 0, brake: false, lx: 0, ly: 0, rise: 0, shift: true }
    let pts = []
    for (let i = 0; i < 560; i++) {
      u.update(1 / 75, k)
      if (i % 85 === 0) pts.push([u.x.toFixed(1), u.z.toFixed(1)])
    }
    let dz = u.z
    app.map.chosen = sites[20]
    app.map.place('jump')
    app.draw(0.04, true)
    return { dz, pts }
  })
  console.log('through gate', door)
  expect.ok(door.dz < 2416)
  for (let dir of [0, 1]) {
    if (dir === 1) await click('#event')
    else await key('e')
    expect.equal(await p.evaluate(() => window.__whTest.u.liner?.from), dir)
    for (let [shot, percent, type, time, rotation] of [
      ['outer', 0.28, 0, 0, 0.33],
      ['deck', 0.54, 1, 1, -0.85],
      ['bow', 0.6, 1, 0, 0],
      ['wake', 0.732, 1, 2, 2.3],
      ['arrival', 1, 1, 0, 0],
    ]) {
      const s = await p.evaluate(
        ([t, m, frame, rot]) => {
          const { app, u, r } = window.__whTest
          const k = { forward: 0, side: 0, rise: 0, brake: false, lx: 0, ly: 0, shift: false }
          u.seek(t)
          u.view = m
          u.reorient()
          u.rotate(rot, 0)
          if (t === 1) u.update(0.01, k)
          r.period(frame, true)
          app.closeToast()
          app.modeChanged()
          app.draw(0.033, true)
          return [
            u.liner?.to,
            u.tour?.name,
            document.querySelector('#event').textContent,
            r.renderer.getContext().getError(),
          ]
        },
        [percent, type, time, rotation],
      )
      expect.equal(s[0], 1 - dir)
      expect.equal(s[3], 0)
      if (percent === 1) {
        expect.match(s[2], /下船/)
        expect.ok(!s[1])
      }
      await delay(125)
      await take('passage' + dir + shot)
    }
    await click('#event')
    const docked = await p.evaluate(() => {
      const { app, g, u } = window.__whTest
      app.draw(0.016, true)
      return [u.mode, app.locationName(), document.querySelector('#event').textContent]
    })
    console.log('docked', docked)
    expect.equal(docked[0], 0)
    expect.match(docked[2], /搭轮渡/)
  }
  await key('e')
  await key('w')
  expect.equal(await p.evaluate(() => window.__whTest.u.liner), null)
  const checks = await p.evaluate(() => {
    const { app, u, g, sites } = window.__whTest
    return g.ports.map((port) => {
      const v = sites.find((q) => q.name === port.name)
      app.map.chosen = v
      app.map.place('jump')
      const action = document.querySelector('#event').dataset.act
      app.command(action)
      return [port.name, u.mode, !!u.liner]
    })
  })
  const scheduled=await p.evaluate(()=>__whTest.g.ports.map(t=>t.partner!=null))
  console.log('docks', checks)
  expect.ok(checks.every((q, i) => q[1] === 2 && q[2] === scheduled[i]))
})
