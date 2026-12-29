const { check } = require('./browser.cjs')
check(async ({ p }) => {
  let results = await p.evaluate(() => {
    let { g, sites, app } = window.__whTest
    app.debugStop = true
    let { sin, cos, hypot, atan2, abs, round } = Math
    let res = []
    for (let v of sites) {
      if (v.bridge) continue
      const { x, z, dest: u, name } = v
      let a = atan2(u.z - z, u.x - x),
        R = hypot(u.x - x, u.z - z)
      function sight(q, r) {
        let n = x + r * cos(q),
          m = z + r * sin(q)
        let pos = g.surface(n, m)
        if (pos.wet || pos.bridge >= 0 || g.collision(n, m, 0.5, pos.y)) return null
        let hits = []
        for (let k = r + 5; k > R * 0.13; k -= 1.4) {
          let l = g.collision(x + k * cos(q), z + k * sin(q), 1, pos.y + 2)
          if (l && !hits.includes(l)) hits.push(l)
        }
        const trees = []
        for (let h of g.forests.values()) {
          if (Math.abs(h.x - x) > 512 + r || Math.abs(h.z - z) > 512 + r) continue
          const w = h.a
          for (let k = 0; k < w.length; k += 4) {
            let dx = w[k] - x,
              dz = w[k + 2] - z
            let t = dx * cos(q) + dz * sin(q)
            if (t < 5 || t > r + 6) continue
            const side = abs(dx * sin(q) - dz * cos(q))
            if (side < (w[k + 3] % 24) * 0.36) trees.push(t)
          }
        }
        return {
          n: round(n),
          m: round(m),
          q: q.toFixed(2),
          hits: hits.filter((b) => b.id >= 0).map((h) => h.h),
          road: pos.road,
          trees: trees.length,
        }
      }
      let cur = sight(a, R),
        opts = []
      if (!cur || cur.hits.length || cur.trees || cur.road) {
        for (let i = 0; i < 24; i++)
          for (let k of [1, 0.82, 1.3, 0.64]) {
            let q = a + (i * Math.PI) / 12,
              option = sight(q, k * R)
            if (!option) continue
            option.cost =
              10 * Math.min(i, 24 - i) +
              Math.abs(k - 1) * 30 +
              option.hits.length * 159 +
              option.road * 19 +
              option.trees * 6
            opts.push(option)
          }
        opts.sort((a, b) => a.cost - b.cost)
      }
      res.push(
        name +
          ' ' +
          (cur ? cur.hits + ' t' + cur.trees + (cur.road ? ' road' : '') : 'blocked') +
          ' ' +
          opts
            .slice(0, 3)
            .map((v) => v.n + ',' + v.m + '(' + v.hits.length + ':' + v.trees + ')')
            .join(' '),
      )
    }
    return res
  })
  console.log(results.join('\n'))
})
