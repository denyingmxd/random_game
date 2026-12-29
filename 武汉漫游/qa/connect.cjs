const { check } = require('./browser.cjs')
check(async ({ p, click, expect }) => {
  await click('#start')
  const out = await p.evaluate((deep) => {
    const { app, g, sites, u } = window.__whTest
    app.debugStop = true
    const nav = app.map.nav,
      log = []
    const f = nav.find.bind(nav),
      c = g.collision.bind(g)
    let parts = [],
      hist,
      turns = [],
      missing = [],
      count = 0,
      errs = []
    nav.find = (a, b, w, skip = new Set()) => {
      let q = f(a, b, w, skip)
      if (parts.length < 7)
        parts.push([skip.size, q?.len.toFixed(0), [...skip].slice(-5).map((k) => k.idx)])
      return q
    }
    g.collision = (x, z, r, y) => {
      const a = c(x, z, r, y)
      if (a && a.id < 0 && r > 1.14 && r < 1.65) hist.add([Math.round(a.cx), Math.round(a.cz)].join('/'))
      return a
    }
    const ends = sites.map((q, i) => (q.bridge ? -1 : i)).filter((i) => i >= 0)
    const local=[['晴川阁','招月洞'],['武大老斋舍','樱顶'],['武大老斋舍','梅园小操场']]
      .flatMap(a=>[a,[...a].reverse()]).map(a=>a.map(s=>sites.findIndex(q=>q.name===s)))
    const pairs = deep
      ? ends.flatMap((i) => ends.map((j) => [i, j]))
      : [
          [10, 16],
          ...local,
          ...Array.from({ length: 120 }, (_, i) => [i % 40, (i * 8 + 3 + Math.floor(i / 40) * 7) % 40]),
        ]
    for (let [i, j] of pairs) {
      if (i === j) continue
      count++
      hist = new Set()
      parts = []
      u.reset(0, sites[i].dest)
      app.map.chosen = sites[j]
      app.map.place('taxi')
      const t = u.tour
      if (!t) missing.push([i, j, parts, [...hist]])
      if (local.some(([a,b])=>i===a&&j===b)&&t){
        const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
        if(t.mode!==0||gap(t.at(0),sites[i].dest)>2||gap(t.at(t.len),sites[j].dest)>2)
          errs.push([i,j,'not door to door',t.mode,t.len])
      }
      if (t && !deep) {
        let prev = t.at(0)
        for (let s = 1; s < t.len; s += 1.24) {
          let a = t.at(s)
          if (Math.cos(prev.yaw - a.yaw) < 0.42)
            turns.push([i, j, Math.round(s), Math.round(a.x), Math.round(a.z)])
          if (
            (g.wet(a.x, a.z) && g.surface(a.x, a.z, a.bridge, a.y).wet) ||
            (a.bridge === -1 && g.collision(a.x, a.z, t.mode === 0 ? 0.42 : 1.0, a.y))
          )
            errs.push([i, j, Math.round(s)])
          prev = a
        }
      }
    }
    return {
      count,
      n: missing.length,
      missing: missing.slice(0, 10),
      turns: turns.slice(0, 6),
      err: errs.slice(0, 5),
    }
  }, process.argv[4] === 'all')
  console.log(JSON.stringify(out))
  expect.equal(out.n, 0)
  expect.equal(out.err.length + out.turns.length, 0)
})
