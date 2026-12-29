const { check } = require('./browser.cjs')
check(async ({ p, take, key, delay, click, expect }) => {
  await click('#start')
  await delay(740)
  await key('h')
  await p.waitForSelector('#settings', { visible: true })
  const log = []
  for (const quality of [1, 0, 2, 0, 1, 2, 1]) {
    await click('[data-act="quality:' + quality + '"]')
    await delay(190)
    const status = await p.evaluate(() => {
      const { app, r } = window.__whTest
      app.draw(0, true)
      const a = r.renderer,
        gl = a.getContext()
      const check = (target) => {
        a.setRenderTarget(target)
        let ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
        a.setRenderTarget(null)
        return ok
      }
      return [
        r.quality,
        r.shRT.width,
        r.shRT.depthTexture.image.width,
        check(r.shRT),
        check(r.mirrorRT),
        gl.getError(),
        a.info.memory.textures,
        a.info.memory.geometries,
      ]
    })
    log.push(status)
    expect.deepEqual(status.slice(0, 6), [
      quality,
      [896, 1536, 2048][quality],
      [896, 1536, 2048][quality],
      true,
      true,
      0,
    ])
  }
  expect.ok(log.at(-1)[6] <= log[0][6] + 2, 'texture count grew')
  console.log(log)
  await key('Escape')
  await delay(320)
  await take('graphics')
})
