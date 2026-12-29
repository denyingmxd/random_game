const { check } = require('./browser.cjs')
check(async ({ p, take, delay }) => {
  for (let k of process.argv.slice(4).length
    ? process.argv.slice(4)
    : ['0', '1', '2', '3', '4', '18', '19', '31']) {
    const s = await p.evaluate((k) => {
      const { r, g, u, fleet, life, tours, sites, freeze, app } = window.__whTest
      if (freeze) freeze()
      const [v, t = '0', a = '0', b = '0'] = k.split('~'),
        n = +v
      r.period(+t, true)
      if (v[0] === 't') {
        const trip = tours[+v.slice(1)]
        u.route(trip, +a * trip.len)
      } else if (n === 0) u.reset(0, sites[0].dest)
      else if (n === 1) u.route(tours[4], 560)
      else if (n === 2) u.moveTo(2, -245, -1053, -2.41)
      else if (n === 3) u.moveTo(3, -1473, 301, 0.71, 138)
      else if (n === 4) u.moveTo(4, -1937, -3600, 2.43, 315)
      else if (n === 5) u.reset(0, sites[1].dest)
      else u.reset(sites[n].mode, sites[n].dest)
      if (v[0] !== 't' && a !== '0') u.rotate(+a, 0)
      if (+b) u.zoom = +b
      let dt = 0.017
      life.update(dt, u)
      r.look(...u.camera())
      fleet.update(dt, u)
      app.contact?.update(u, life, true)
      app.dressing?.update(u, true)
      r.render(dt, u, true)
      return [r.draws, r.triangles, life.busy.length, life.walkers.length, r.signs.dict.size]
    }, k)
    console.log(k, s.join(','))
    await delay(154)
    await take('pilot' + k)
  }
})
