// Check the camera corridor, including the extra volume of open umbrellas.
const { check } = require('./browser.cjs')
check(async ({ p, expect }) => {
  const counts = await p.evaluate(() => {
    const { app, sites, u, r, life } = window.__whTest
    app.start()
    app.debugStop = true
    const start = performance.now()
    const result = { sampled: 0, near: 0, softened: 0, clipped: 0, misaligned: 0 }
    for (const id of [0, 1, 3, 10, 18, 19, 22, 31, 56]) {
      let q = sites[id]
      u.reset(q.mode, q.dest)
      u.aim = q.aim || 0
      for (const rain of [0, 1]) {
        r.u.rain.value = rain
        for (let i = 0; i < 204; i++) {
          u.view = i < 144 ? 0 : 1
          r.look(...u.camera())
          const eye = r.camera.position
          const dx = u.x - eye.x,
            dz = u.z - eye.z
          life.update(0.176, u, true)
          for (const model of life.people) {
            const o = model.body.obj,
              m = o.instanceMatrix.array
            if (model.leg.obj.count !== o.count * 2 || model.arm.obj.count !== o.count * 2)
              result.misaligned++
            for (let k = 0; k < o.count; k++) {
              const c = o.instanceColor.array[k * 3]
              if (
                model.arm.obj.instanceColor.array[k * 6] !== c ||
                model.leg.obj.instanceColor.array[k * 6 + 3] !== c ||
                !(c >= 0 && c <= 1)
              )
                result.misaligned++
              result.sampled++
              if (c < 0.99) result.softened++
              const x = m[k * 16 + 12] - eye.x,
                z = m[k * 16 + 14] - eye.z,
                y = m[k * 16 + 13]
              const t = Math.max(0, Math.min(1, (dx * x + dz * z) / (dx * dx + dz * dz || 1)))
              const gap = Math.hypot(x - t * dx, z - t * dz)
              const h = eye.y + (u.y + 1.24 - eye.y) * t - y
              if (gap < 2) result.near++
              if (gap < 0.46 && h > 0.15 && h < 1.57) result.clipped++
            }
          }
        }
      }
    }
    result.ms = Math.round(performance.now() - start)
    return result
  })
  console.log(counts)
  expect.equal(counts.clipped + counts.misaligned, 0)
  expect.ok(counts.near > 200 && counts.softened > 5)
})
