const { check } = require('./browser.cjs')
check(async ({ p, take, delay, expect }) => {
  let names = await p.evaluate(() => window.__whTest.sites.filter((v) => !v.bridge).map((q) => q.name))
  for (let id of process.argv.slice(4).length ? process.argv.slice(4) : names.map((_, i) => String(i))) {
    const [k, t = '0', cmd = 'jump'] = id.split('~')
    const label = await p.evaluate(
      ([k, t, cmd]) => {
        const { r, u, g, app, freeze, sites } = window.__whTest
        freeze()
        app.map.chosen = sites[+k]
        app.map.place(cmd)
        r.period(+t, true)
        app.dressing.update(u, true)
        app.draw(0.017, true)
        const pos = r.camera.position
        return [
          sites[+k].name,
          Math.round(u.x),
          Math.round(u.z),
          Math.round(u.y),
          g.collision(pos.x, pos.z, 0, pos.y)?.h || 0,
          u.view,
          u.aim,
        ]
      },
      [k, t, cmd],
    )
    console.log(id, label.join(','))
    await delay(62)
    await take('place' + id)
  }
})
