const { check } = require('./browser.cjs')
check(async ({ p, click, take, expect }) => {
  await click('#start')
  const data = await p.evaluate(() => {
    const { app, u, g, freeze, sites, life } = window.__whTest
    const { abs, min, max, hypot, PI, cos, sin } = Math
    app.debugStop = true
    let lifts = [],
      boats = [],
      ramp = []
    const bridge = g.bridges[0]
    const key = { forward: 1, side: 0, brake: false, shift: true, lx: 0, ly: 0, rise: 0 }
    for (let b of g.bridges) {
      for (let dir of [1, -1]) {
        const q = b.place(dir === 1 ? b.len - 35 : 35, (b.w - 5.31) * 0.25 * dir)
        if (dir < 0) q.yaw += PI
        u.reset(1, q)
        for (let i = 0; i < 323; i++) u.update(1 / 75, key)
        const f = b.nearest(u.x, u.z)
        if (f.d < 45 || u.bridge !== -1) ramp.push([b.name, dir, f.d, u.bridge])
      }
    }
    for (let e of bridge.lifts) {
      u.reset(0, e.bottom)
      const start = u.transfer(),
        y = u.y
      let ok = 0
      for (let n = 0; n < 12200; n++) {
        u.update(1 / 75, key)
        let f = u.lift()
        if (f && f.a.town !== e.town) {
          ok = f.a.town
          break
        }
      }
      let out = u.transfer()
      lifts.push([e.town, e.side, start, y.toFixed(1), ok, out, Math.round(u.y)])
    }
    if (life.lanes) {
      for (let line of life.lanes) {
        let shore = 80,
          gap = 200,
          bad = 0
        for (let s = 0; s < line.len; s += 2.75) {
          const q = line.at(s)
          if (!g.wet(q.x, q.z)) bad++
          shore = min(g.shore(q.x, q.z, shore), shore)
          for (let a of g.piers) gap = min(gap, hypot(q.x - a.x, q.z - a.z) - a.r)
        }
        boats.push([line.name, bad, Math.round(shore), Math.round(gap)])
      }
    } else {
      for (let [i, offs] of [
        [0, [114, -114, 200, -200, 286, -286]],
        [1, [27, -27]],
        [2, [0]],
        [3, [31, -31]],
      ]) {
        let v = life.paths[i]
        for (let offset of offs) {
          let wet = 0,
            shore = 60,
            closest = 500,
            point = 0,
            name = ''
          for (let s = 60; s < v.len - 60; s += 3.7) {
            const q = v.at(s, offset)
            if (!g.wet(q.x, q.z)) wet++
            shore = min(shore, g.shore(q.x, q.z, 60))
            for (let a of g.piers) {
              let d = hypot(q.x - a.x, q.z - a.z) - a.r
              if (d < closest) {
                closest = d
                point = s
                name = a.b?.name
              }
            }
          }
          boats.push([i, offset, wet, Math.round(shore), Math.round(closest), Math.round(point), name])
        }
      }
    }
    return { lifts, boats, ramp }
  })
  console.log(JSON.stringify(data))
  expect.ok(data.lifts.every((a) => a[2] && a[4] && a[5] && a[6] < 13))
  expect.deepEqual(data.ramp, [])
  if (data.boats[0].length === 4)
    expect.ok(
      data.boats.every((v) => v[1] === 0 && v[2] > 9 && v[3] > 9),
      'shipping lane reaches bank or pier',
    )
})
