const { check } = require('./browser.cjs')
check(async ({ p, expect, click }) => {
  await click('#start')
  const a = await p.evaluate(() => {
    const { app, g, sites, u } = window.__whTest
    app.debugStop = true
    let errors = [],
      maxgap = 0,
      hits = 0,
      miles = 0
    for (let [i, j] of [
      [20, 2],
      [1, 31],
      [54, 0],
      [39, 8],
      [59, 3],
      [26, 9],
      [55, 28],
      [4, 22],
      [31, 15],
      [18, 10],
      [16, 2],
      [25, 38],
      [53, 39],
      [61, 60],
      [5, 4],
      [24, 25],
      [2, 18],
      [32, 12],
    ]) {
      u.reset(0, sites[i].dest)
      app.map.chosen = sites[j]
      app.map.place('taxi')
      const trip = u.tour
      if (!trip) {
        errors.push(['no', i, j])
        continue
      }
      miles += trip.len
      let last = -99
      const D = trip.path.ds
      for (let k = 1; k < D.length; k++) {
        const gap = D[k] - D[k - 1]
        maxgap = Math.max(maxgap, gap)
        const n = Math.ceil(gap / 0.48)
        for (let m = 1; m <= n; m++) {
          const s = D[k - 1] + (m * gap) / n
          const q = trip.at(s),
            c = g.collision(q.x, q.z, 1.05, q.y)
          if (q.bridge < 0 && c) {
            hits++
            if (s - last < 5) continue
            last = s
            const v = [
              i,
              j,
              Math.round(s),
              q.x.toFixed(1),
              q.z.toFixed(1),
              q.y.toFixed(1),
              gap.toFixed(1),
              c.id,
              c.x,
              c.z,
              c.X,
              c.Z,
            ]
            errors.push(v)
          }
        }
      }
    }
    return [hits, errors.slice(0, 16), miles, maxgap]
  })
  console.log('clearance', JSON.stringify(a))
  expect.equal(a[0], 0)
})
