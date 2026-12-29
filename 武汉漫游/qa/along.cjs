const { check } = require('./browser.cjs')
check(async ({ p, key, click, expect, delay, take }) => {
  const act = (k) => click('[data-act="' + k + '"]')
  await click('#start')
  await key('m')
  await act('maptab:plan')
  await act('sample:0')
  await act('begin:auto')
  const count = await p.evaluate(() => window.__whTest.u.tour.stops.length)
  expect.ok(count >= 5)
  let prev = -1,
    names = []
  for (let i = 0; i < count; i++) {
    if (i === 0) await click('#alongStop')
    else await key('y')
    const state = await p.evaluate(() => {
      const { app, u } = window.__whTest
      app.closeToast()
      app.draw(0.015)
      return [u.tour?.atStop?.item?.v?.name, u.parked, u.progress, u.aim, u.focus]
    })
    expect.ok(
      state[0] && state[1] && state[2] > prev && state.slice(3).every(Number.isFinite),
      JSON.stringify(state),
    )
    prev = state[2]
    names.push(state[0])
    if ([0, 1, 3, 4, 8].includes(i)) await take('byway-' + i)
  }
  console.log('Along way', names.join(' / '))
  expect.ok(names.includes('武商梦时代') && names.includes('长春观'))
  await key('j')
  await delay(320)
  expect.ok(
    await p.evaluate((v) => {
      const p = window.__whTest.u
      return p.progress > v && !p.tour.atStop && !p.parked
    }, prev),
  )
  await key('m')
  await act('maptab:plan')
  await act('sample:0')
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 })
  await act('begin:auto')
  await delay(310)
  await take('byway-phone')
  await p.setViewport({ width: 844, height: 390, deviceScaleFactor: 1 })
  await delay(300)
  await take('byway-wide')
})
