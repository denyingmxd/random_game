const { check } = require('./browser.cjs')
check(async ({ p, expect }) => {
  const report = await p.evaluate(() => {
    const { app, g, u, sites, tours, r, freeze } = window.__whTest
    freeze()
    const { abs, min, max, hypot, PI, cos, sin } = Math
    let answer = {
      bridges: [],
      boat: [],
      air: [],
      onFoot: [],
      places: [],
      blocked: [],
      walk: [],
      board: [],
      moving: [],
      gl: r.renderer.getContext().getParameter(7937),
    }
    u.say = () => {}
    const K = { forward: 1, side: 0, rise: 0, lx: 0, ly: 0, shift: true, brake: false }
    for (let b of g.bridges) {
      for (let d of [1, -1]) {
        const s = d > 0 ? 18 : b.len - 18
        const q = b.place(s, d * (b.w - 5.3) * 0.25)
        if (d < 0) q.yaw += Math.PI
        u.reset(1, q)
        let left = b.len,
          maxOff = 0
        for (let i = 0; i < 11200; i++) {
          u.update(1 / 75, K)
          const loc = b.nearest(u.x, u.z)
          maxOff = max(maxOff, loc.d)
          left = d === 1 ? b.len - loc.s : loc.s
          if (left < 1 || (i > 80 && u.speed < 0.001)) break
        }
        if (left > 1) answer.blocked.push([b.i, d, Math.round(left), u.bridge, u.y])
        else answer.bridges.push([b.i, d, Math.round(maxOff)])
      }
    }
    for (let t of tours) {
      let hits = new Set(),
        minPier = Infinity,
        minCoast = Infinity
      if (t.mode === 0) {
        for (let s = 0; s < t.len; s += 0.56) {
          const q = t.at(s)
          if (g.collision(q.x, q.z, 0.35, q.y) || g.surface(q.x, q.z, q.bridge, q.y).wet)
            hits.add(Math.floor(s))
        }
        answer.onFoot.push([t.name, [...hits].slice(0, 24)])
      }
      if (t.mode === 2) {
        for (let i = 0; i <= t.len; i += 1.5) {
          let q = t.at(i)
          if (!g.wet(q.x, q.z)) hits.add('岸')
          const shore = g.shore(q.x, q.z, 60)
          minCoast = min(minCoast, shore)
          for (let a of g.piers) {
            let d = hypot(q.x - a.x, q.z - a.z) - a.r
            if (d < minPier) minPier = d
            if (d < 7.46) hits.add((a.b?.name || '船') + '@' + Math.round(a.s))
          }
        }
        answer.boat.push([t.name, Math.round(minPier), Math.round(minCoast), [...hits]])
      }
      if (t.mode >= 3) {
        for (let i = 0; i < t.len; i += 3) {
          let q = t.at(i)
          let a = g.collision(q.x, q.z, 9, q.y - 6)
          if (a) hits.add([Math.round(a.cx), Math.round(a.cz), Math.round(a.top)].join())
        }
        answer.air.push([t.name, [...hits]])
      }
      u.route(t)
      let n = 0
      for (; n < 65000 && u.tour; n++) u.update(1 / 24, { ...K, forward: 0 })
      answer.moving.push([t.name, u.tour ? 0 : 1, Math.round(n / 24)])
    }
    for (let v of sites) {
      u.reset(v.mode, v.dest)
      if (v.aim != null) u.aim = v.aim
      const c = u.camera()[0]
      if (g.collision(c.x, c.z, 0.3, c.y) || !u.visible || hypot(c.x - u.x, c.z - u.z) < 2.3)
        answer.places.push([v.name, 'cam', u.visible])
      if (g.surface(u.x, u.z, u.bridge, u.y).wet) answer.places.push([v.name, 'wet'])
      if (v.tower) {
        u.observe(v.tower)
        let n = 0
        for (let j = 0; j < 32; j++) {
          u.rotate(PI / 16, 0)
          const eye = u.camera()[0]
          if (g.collision(eye.x, eye.z, 0.3, eye.y)) n++
        }
        if (n) answer.places.push([v.name, 'lookout', n])
        u.observe()
      }
      if (!v.bridge) {
        u.reset(v.mode, v.dest)
        for (let i = 0; i < 150; i++) u.update(1 / 75, K)
        if (hypot(u.x - v.dest.x, u.z - v.dest.z) < 2) answer.walk.push([v.name, 'cannot walk'])
      }
      for (let mode of [1, 2, 0, 3, 4, 0]) {
        u.change(mode)
        const c = u.camera()[0]
        if (![u.x, u.y, u.z, c.x, c.y, c.z].every(Number.isFinite))
          answer.places.push([v.name, mode, 'invalid'])
        if (!g.inside(u.x, u.z)) answer.places.push([v.name, mode, 'outside'])
        if (mode === 2 && !g.wet(u.x, u.z)) answer.places.push([v.name, 'boat spawn'])
      }
    }
    for (let t of g.ports) {
      u.moveTo(0, t.dest.x, t.dest.z, t.yaw)
      for (let i=0;i<Math.ceil((t.L+19)*75/8.3)+44;i++)u.update(1/75,K)
      let x = t.local(u.x, u.z).v
      u.change(2)
      let b = t.local(u.x, u.z).v
      u.change(0)
      let c = t.local(u.x, u.z).v
      if (x < t.L - 2 || b < t.L + 10 || abs(c - t.L) > 1) answer.board.push([t.name, x, b, c])
    }
    answer.counts = {
      routes: g.routes.length,
      roads: g.data.names.length,
      footprints: g.build.length,
      trees: g.treeCount,
      shops: g.shops,
      ports: g.ports.length,
      tours: tours.length,
      sites: sites.length,
      lookouts: g.lookouts.length,
      signs: r.signs.dict.size,
    }
    return answer
  })
  console.log(JSON.stringify(report))
  expect.equal(report.bridges.length, 26)
  expect.deepEqual(report.places, [])
  expect.equal(report.blocked.length + report.board.length + report.walk.length, 0)
  expect.equal(report.onFoot.flatMap((q) => q[1]).length, 0)
  expect.equal(report.air.flatMap((q) => q[1]).length + report.boat.flatMap((q) => q[3]).length, 0)
  expect.equal(report.moving.filter((v) => !v[1]).length, 0)
})
