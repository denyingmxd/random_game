const { check } = require('./browser.cjs')
check(async ({ p, click, delay, take, expect }) => {
  await click('#start')
  let views = ['1', '1~2', '2', '3', '4', '4~1', '1~0~0.72', '3~0~0.49', '2~2']
  for (const tag of views) {
    const err = await p.evaluate((tag) => {
      const { u, app, r, tours } = window.__whTest
      app.debugStop = true
      const [m, time = 0, turn = 0] = tag.split('~').map(Number)
      const t = tours[[0, 4, 0, 7, 8][m]]
      u.route(t, t.len * (m === 1 ? 0.31 : m === 2 ? 0.34 : 0.23))
      u.view = 1
      u.speed = t.speed
      u.rotate(turn, 0)
      r.period(time, true)
      app.modeChanged()
      app.hud(true)
      app.closeToast()
      app.draw(0.016, true)
      return r.renderer.getContext().getError()
    }, tag)
    expect.equal(err, 0)
    await delay(140)
    await take('cabin' + tag)
  }
})
