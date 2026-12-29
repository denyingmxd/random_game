const { check } = require('./browser.cjs')
check(async ({ p, click, expect }) => {
  await click('#start')
  const result = await p.evaluate(() => {
    const { g, u, freeze, tours } = window.__whTest
    freeze()
    u.say = () => {}
    const { hypot, cos, sin, max, min, abs } = Math
    const intent = { forward: 1, side: 0, lx: 0, ly: 0, rise: -1, shift: true, brake: false }
    let clipped = [],
      over = [],
      sight = [],
      airwaves = []
    for (const bridge of g.bridges) {
      let ht = 0,
        center = 0
      for (let s = 0; s < bridge.len; s += 3.5) {
        let q = bridge.at(s),
          height = bridge.clearance?.(s) || 0
        if (height > ht) {
          ht = height
          center = s
        }
      }
      const q = bridge.at(center || bridge.focus)
      for (const m of [3, 4]) {
        u.moveTo(m, q.x + 437 * q.dz, q.z - 437 * q.dx, q.yaw + Math.PI / 2, 88)
        let h = 0,
          peak = 0,
          d = 1e8
        for (let j = 0; j < 660; j++) {
          let last = u.y
          u.update(1 / 75, intent)
          if (!Number.isFinite(u.y) || u.y + 1e-4 < u.floorAt(u.x, u.z))
            clipped.push([bridge.i, m, Math.round(u.y)])
          let dist = hypot(u.x - q.x, u.z - q.z)
          if (dist < d) {
            d = dist
            h = u.y
          }
          peak = max(peak, u.y - last)
        }
        if (ht && h < ht) clipped.push([bridge.i, m, Math.round(h), Math.round(ht)])
        if (m === 3) over.push([bridge.i, Math.round(ht), Math.round(h), peak.toFixed(1)])
      }
    }
    for (let t of tours.filter((t) => t.mode > 2)) {
      let bad = 0,
        minGap = 1e9
      for (let s = 0; s < t.len; s += 6) {
        let q = t.at(s),
          h = u.floorAt(q.x, q.z)
        minGap = min(minGap, q.y - h)
        if (q.y < h + 5) bad++
      }
      airwaves.push([t.name, bad, minGap.toFixed(1)])
    }
    for (let v of window.__whTest.sites) {
      if (v.bridge) continue
      let { app } = window.__whTest
      app.map.chosen = v
      app.map.place('aerial')
      if (!g.inside(u.x, u.z) || u.floorAt(u.x, u.z) > u.y) sight.push(v.name)
    }
    return { over, airwaves, sight, issues: clipped.length, clipped: clipped.slice(0, 6) }
  })
  console.log(JSON.stringify(result))
  expect.equal(result.issues + result.sight.length, 0)
  expect.ok(result.airwaves.every((v) => !v[1]))
})
