// Drive from the WHU archway and transfer on foot in the single-file version.
const { check } = require('./browser.cjs')
check(async ({ p, click, key, delay, take, expect }) => {
  const act = (name) => click('[data-act="' + name + '"]')
  const text = (sel) => p.$eval(sel, (q) => q.innerText.trim())
  const wait = (sel, word) => p.waitForFunction(
    (s, w) => {
      const q = document.querySelector(s)
      return q && q.getClientRects().length && q.innerText.includes(w)
    }, { timeout: 6000 }, sel, word,
  )
  await click('#start')
  await key('m')
  await act('maptab:plan')
  await act('sample:0')
  await act('begin:auto')
  await wait('#routeTitle', '黄鹤楼')
  await click('#alongStop')
  await wait('#guide', '珞珈山剧院')
  for (let i = 0; i < 4; i++) {
    await key('y')
    await delay(175)
  }
  await wait('#guide', '武商梦时代')
  console.log(await text('#guide'))
  await key('j')
  await delay(490)
  expect.ok(Number(await text('#speed')) > 0)
  const bar = await p.$eval('#progress', (v) => {
    const b = v.getBoundingClientRect()
    return [b.right - 1.5, b.top + b.height / 2]
  })
  await p.mouse.click(...bar)
  await wait('#event', '下车步行')
  console.log(await text('#event'))
  await take('released-arrival')
  await key('e')
  await wait('#travelmodes .active b', '步行')
  await wait('#routeTitle', '黄鹤楼')
  await delay(360)
  console.log(await text('#routeTitle'), await text('#guide'))
  await take('released-walk')
})
