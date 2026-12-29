const test = require('./browser.cjs')
test(
  async (p, shot, wait) => {
    const measures = await p.evaluate(() => {
      const { g } = demo
      g.settings.mute = true
      g.start(false)
      demo.advance(2)
      const out = [],
        s = g.r.scene
      s.traverseVisible((o) => {
        if (!o.geometry) return
        const n = (o.geometry.index?.count || o.geometry.attributes.position.count) / 3
        if (n > 2500) {
          o.geometry.computeBoundingBox()
          const m = o.geometry.boundingBox
          out.push([
            n,
            Math.round(m.max.x - m.min.x),
            Math.round(m.max.z - m.min.z),
            o.material.type,
            o.material.map?.image?.width,
          ])
        }
      })
      return [g.r.gl.info.memory, out.sort((a, b) => b[0] - a[0]).slice(0, 20)]
    })
    console.log(JSON.stringify(measures))
  },
  960,
  540,
)
