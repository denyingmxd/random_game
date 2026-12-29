const { check } = require('./browser.cjs')
check(async ({ p, click, key, take, delay, expect }) => {
  await click('#start')
  await key('b')
  await delay(360)
  await take('wet-air')
  await key('h')
  expect.equal(await p.$eval('[data-act="toggle:rain"]', (e) => e.ariaPressed), 'true')
  await take('wet-prefs')
  await key('Escape')
  for (let shot of ['58', '19', '1', '1~2', '18~1', '56', 't4~0', 't4~2', 't0~1', '0', '2', '10']) {
    const [id, t = '0'] = shot.split('~')
    let v = await p.evaluate(
      ([id, t]) => {
        const { u, r, app, sites, tours, freeze } = window.__whTest
        freeze()
        if (id.startsWith('t')) {
          let route = tours[+id.slice(1)]
          u.route(route, route.len * 0.31)
          u.view = 1
          u.speed = route.speed
        } else {
          u.view = 0
          app.map.chosen = sites[+id]
          app.map.place('jump')
        }
        app.modeChanged()
        r.period(+t, true)
        app.dressing.update(u, true)
        app.draw(0.033, true)
        return [
          r.u.rain.value,
          r.u.roadMirror.value,
          r.atmo.gulls.geometry.attributes.position.count,
          r.renderer.getContext().getError(),
        ]
      },
      [id, t],
    )
    console.log(shot, v.join(','))
    expect.equal(v[0], 1)
    expect.equal(v[3], 0)
    await delay(100)
    await take('wet-' + shot)
  }
  await key('b')
  expect.equal(await p.evaluate(() => window.__whTest.r.u.rain.value), 0)
})
