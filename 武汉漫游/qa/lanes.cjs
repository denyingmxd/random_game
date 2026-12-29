const { check } = require('./browser.cjs')
check(async ({ p }) => {
  const out = await p.evaluate(() => {
    const { app, g, life, freeze } = window.__whTest
    freeze()
    const { abs, min, max, hypot } = Math
    const out = []
    for (let [i, m] of [
      [0, 325],
      [1, 47],
      [3, 55],
    ]) {
      const path = life.paths[i]
      const pts = []
      for (let s = 42; s < path.len - 42; s += 4) {
        let a = path.at(s),
          b = path.at(s - 72),
          c = path.at(s + 72),
          dx = c.x - b.x,
          dz = c.z - b.z,
          l = hypot(dx, dz)
        let ps = g.piers.filter((p) => abs(p.x - a.x) < m + 96 && abs(p.z - a.z) < m + 96)
        pts.push([a.x, a.z, -dz / l, dx / l, ps])
      }
      const list = []
      for (let d = -m; d <= m; d += i === 0 ? 2 : 1) {
        let gap = 70,
          shore = 60,
          name = '',
          station
        for (let j = 0; j < pts.length; j++) {
          let [x, z, u, v, ps] = pts[j]
          x += u * d
          z += v * d
          if (!g.wet(x, z)) {
            shore = 0
            break
          }
          shore = min(shore, g.shore(x, z, shore))
          for (const p of ps) {
            const a = hypot(x - p.x, z - p.z) - p.r
            if (a < gap) {
              gap = a
              name = p.b?.name
              station = Math.round(j * 4 + 42)
            }
          }
        }
        list.push([d, Math.round(min(shore, gap)), Math.round(shore), Math.round(gap), station, name])
      }
      out.push(list.filter((v, k, a) => k % 2 === 0 && v[1] >= (i ? 8 : 12)))
    }
    return out
  })
  console.log(JSON.stringify(out))
})
