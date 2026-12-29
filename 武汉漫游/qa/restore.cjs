const { check } = require('./browser.cjs')
check(async ({ p, key, delay, take, click, expect }) => {
  await click('#start')
  await key('2')
  await key('b')
  await key('v')
  await delay(540)
  const before = await p.evaluate(() => {
    const { r, app, u } = window.__whTest
    const gl = r.renderer.getContext(),
      ext = gl.getExtension('WEBGL_lose_context')
    if (!ext) return false
    window.testRestore = ext
    ext.loseContext()
    return [u.x, u.y, u.z]
  })
  if (!before) {
    console.log('testing extension unavailable')
    return
  }
  await p.waitForFunction(() => window.__whTest.app.gpuLost, { timeout: 4000 })
  await delay(500)
  await p.evaluate(() => window.testRestore.restoreContext())
  await p.waitForFunction(() => !window.__whTest.app.gpuLost && document.querySelector('#load').hidden, {
    timeout: 35000,
  })
  await delay(1150)
  const after = await p.evaluate(() => {
    const { u, r } = window.__whTest
    return [u.x, u.y, u.z, r.renderer.getContext().getError(), r.draws]
  })
  expect.deepEqual(after.slice(0, 3), before)
  expect.ok(after[3] === 0 && after[4] > 10)
  await take('restore')
  console.log('Recovered at previous location', after)
})
