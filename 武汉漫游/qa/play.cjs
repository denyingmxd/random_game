const { check } = require('./browser.cjs')
check(async ({ p, take, delay, click, key, expect }) => {
  const snap = async (n, ms = 290) => {
    await delay(ms)
    await take(n)
  }
  const state = async () =>
    p.evaluate(() => {
      let { app, u, r, g, life } = window.__whTest
      return [
        app.state,
        u.mode,
        Math.round(u.x),
        Math.round(u.z),
        Math.round(u.y),
        app.fpsStats.fps,
        r.draws,
        r.triangles,
        life.walkers.length,
      ]
    })
  await snap('home', 1450)
  console.log(await state())
  await click('#start')
  await snap('first', 800)
  console.log(await state())
  await p.keyboard.down('w')
  await delay(2300)
  await p.keyboard.up('w')
  console.log(await state())
  await snap('fly')
  await key('m')
  await snap('atlas')
  console.log(await state())
  await click('[data-act="area:汉口"]')
  await click('[data-act="choose:0"]')
  await snap('chart')
  await click('[data-act="jump"]')
  await snap('port-walk')
  await key('h')
  await snap('settings')
  await key('Escape')
  await key('g')
  await snap('tours')
  await click('[data-act="choose:4"]')
  await click('[data-act="depart"]')
  await snap('ride', 3300)
  console.log(await state())
  await key('v')
  await snap('eye')
  console.log(await state())
})
