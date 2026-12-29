const { test, assert } = require('./browser.cjs')
test(async ({ open }) => {
  const t = await open({ w: 390, h: 844, dpr: 2, touch: true }),
    p = t.p
  await t.act('records')
  assert.equal(await t.state(), 'records')
  await t.take('touchRecords')
  await t.act('dismiss')
  await t.act('practice')
  await t.take('touchPractice')
  await t.act('dismiss')
  await t.act('start')
  await t.run(1100)
  let [x, y] = await t.area(),
    tab = p.touchscreen
  const drag = await tab.touchStart(x + 190, y + 375)
  await drag.move(x + 102, y + 323)
  await t.run(630)
  const focus = await tab.touchStart(...(await t.ptr('focus')))
  await t.run(50)
  await focus.end()
  await t.run(120)
  assert(await p.evaluate(() => __flightQA.battle.p.focus))
  let left = await p.evaluate(() => __flightQA.battle.p.x)
  assert(left < 180)
  await drag.move(x + 257, y + 328)
  await t.run(410)
  const bomb = await tab.touchStart(...(await t.ptr('bomb')))
  await t.run(50)
  await bomb.end()
  await t.run(80)
  assert.equal(await t.read('#compactFloor [data-hud="stocks"]'), '×1')
  await drag.move(x + 305, y + 360)
  await t.run(414)
  let right = await p.evaluate(() => __flightQA.battle.p.x)
  assert(right > left + 89, 'Touch drag interrupted')
  await drag.end()
  await t.take('touch')
  await t.act('pause')
  assert.equal(await t.state(), 'pause')
  await t.act('resume')
  await p.evaluate(() => {
    const q = __flightQA,
      b = q.battle
    b.p.inv = 300
    tick(200)
    for (let i = 0; i < 1300 && q.ui.state === 'fly'; i++) tick(100)
  })
  assert.equal(await t.state(), 'upgrade')
  await t.take('touchGear')
  await t.act('mod', 2)
  await t.act('next')
  assert.equal(await t.state(), 'fly')
  assert.equal((await t.save()).run.mods[0], 'charge')
  console.log('PASS simultaneous touches, portrait gestures and upgrade')
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
