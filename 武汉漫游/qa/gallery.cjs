const { check } = require('./browser.cjs')
check(async ({ p, delay, take, click, key, expect }) => {
  await key('i')
  await p.waitForSelector('#sitelist.album img', { visible: true, timeout: 5000 })
  await p.evaluate(() =>
    Promise.all(Array.from(document.querySelectorAll('#sitelist img'), (im) => im.decode())),
  )
  await delay(330)
  await take('album')
  await click('[data-act="album:校园"]')
  expect.ok(await p.$$eval('#sitelist.album img',v=>v.length>=6&&v.length<10))
  await click('[data-act="album:全部"]')
  let cards = await p.$$eval('#sitelist.album button[data-act^="viewpoint:"]', (list) => list.map((v) => v.dataset.act))
  expect.equal(cards.length, require('../src/views.js').views.length)
  for (let [i, c] of cards.entries()) {
    if (i !== 0) await key('i')
    await click('[data-act="' + c + '"]')
    const t = await p.evaluate((i) => {
      const { app, r, u, g } = window.__whTest,
        v = app.map.views[i]
      app.draw(0.016, true)
      return [
        app.state === 'playing',
        u.view === (v.lens?1:v.v || 0),
        !u.tour || u.parked,
        r.time === (v.t || 0),
        app.options.rain === !!v.rain,
        g.inside(u.x, u.z),
        r.renderer.getContext().getError() === 0,
      ]
    }, i)
    expect.ok(t.every(Boolean), 'arrival ' + c + ' ' + t.join())
    if ([0, 1, 3, 7, 10, 12, 15, 16, 17, 18].includes(i)) {
      await delay(240)
      await take('album' + i)
    }
    if (i === 3) {
      await key('j')
      await delay(120)
      expect.ok(await p.evaluate(() => !window.__whTest.u.parked))
    }
  }
  await key('m')
  await click('[data-act="maptab:view"]')
  await click('[data-act="maptab:poi"]')
  await click('#search')
  await p.keyboard.type('省博')
  await key('Enter')
  expect.equal(await p.$eval('#detail h3', (n) => n.textContent), '湖北省博物馆')
  await click('[data-act="jump"]')
  await key('2')
  await key('z')
  expect.equal(await p.evaluate(() => window.__whTest.u.assist), false)
  await key('h')
  await delay(380)
  await take('new-prefs')
  await click('[data-act="toggle:assist"]')
  await key('Escape')
  expect.equal(await p.evaluate(() => window.__whTest.u.assist), true)
  await key('m')
  await click('#search')
  await p.keyboard.type('一桥')
  await key('Enter')
  expect.equal(await p.$eval('#detail h3', (n) => n.textContent), '武汉长江大桥')
  await click('[data-act="pin"]')
  await delay(320)
  await take('waypoint')
  await key('m')
  await delay(320)
  await take('overview')
  await key('Escape')
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  await key('i')
  await delay(320)
  await take('phone-views')
  await click('[data-act="viewpoint:2"]')
  await key('h')
  await delay(520)
  await take('phone-prefs')
  console.log('All', cards.length, 'image previews, aliases, steering, portrait settings and pins checked')
})
