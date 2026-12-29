const test = require('./browser.cjs')
test(async (p, shot) => {
  await shot('home')
  const views = [
    ['gate', [-3, 2.2, -13], [-0.85, 3, -25], 64],
    ['hall', [-1.73, 1.68, -26.18], [-0.01, 2, -44], 69],
    ['atrium', [-3.9, 1.74, -42.6], [2.42, 8.2, -63], 67],
    ['lightwell', [4.36, 2, -64], [-3, 17, -55], 72],
    ['indoor', [-16.92, 1.7, -59.91], [-0.4, 2.89, -69], 63],
    ['exit', [2.27, 1.63, -82.6], [0, 1.36, -97], 63],
    ['far-gate', [1.1, 1.85, -103.5], [0, 4.6, -88], 62],
  ]
  for (const [name, pos, tar, f] of views) {
    const info = await p.evaluate(({ pos, tar, f }) => demo.render(pos, tar, f), { pos, tar, f })
    console.log(name, info.calls, info.triangles)
    await shot(name, 92)
  }
  const across = await p.evaluate(() => {
    const g = demo.g
    g.start(true)
    Object.assign(g.sim.p, { x: 5.145, z: -13.22 })
    g.input.down.add('KeyW')
    g.input.down.add('ShiftLeft')
    demo.advance(625)
    return [g.sim.p.x, g.sim.p.z]
  })
  if (across[1] > -94) throw Error('walk blocked ' + across)
  console.log('Crossed', across)
})
