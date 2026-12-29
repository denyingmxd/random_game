const { test, assert } = require('./browser.cjs')
test(async ({ open }) => {
  const a = await open(),
    { p, take, act, key, run } = a
  await take('home')
  await act('help')
  await take('guide')
  await act('dismiss')
  await act('start')
  await run(890)
  await take('launch')
  await p.keyboard.down('d')
  await run(485)
  await p.keyboard.up('d')
  await run(4010)
  await take('wave')
  await key('Space')
  await run(140)
  await take('zap')
  await key('Escape')
  await take('pause')
  await act('resume')
  await run(125)
  await p.evaluate(() => {
    let q = __flightQA,
      g = q.battle
    g.run.hp = 999
    g.p.inv = 99
    for (let i = 0; i < 390; i++) tick(100)
    g.run.hp = 4
    g.p.inv = 0
    g.run.shield = true
    tick(100)
  })
  await take('boss')
  await p.evaluate(() => {
    let q = __flightQA,
      g = q.battle
    g.p.inv = 999
    for (let i = 0; i < 550 && q.ui.state === 'fly'; i++) tick(100)
  })
  await take('upgrade')
  if ((await a.state()) === 'upgrade') {
    await act('next')
    await run(5310)
    await take('port')
  }
  await p.evaluate(() => {
    let q = __flightQA
    q.launch(q.initial(1, 1))
    q.battle.run.hp = 1
    tick(200)
    q.battle.p.inv = 0
    q.battle.struck()
    tick(1800)
  })
  assert.equal(await a.state(), 'lose')
  await take('lost')
  for (let n of [2, 3, 4]) {
    await p.evaluate((n) => {
      let q = __flightQA
      q.launch({
        ...q.initial(n % 3, 1),
        stage: n,
        mods: ['wing', 'fast', 'guard', 'plate'].slice(0, n),
        power: 4,
      })
      let g = q.battle
      g.p.inv = 100
      tick(7300)
      g.p.inv = 0
      tick(210)
    }, n)
    await take('landscape' + n)
    await p.evaluate(() => {
      let q = __flightQA,
        g = q.battle
      g.p.inv = 99
      tick((g.spec.time - g.elapsed + 6.49) * 1000)
      g.p.inv = 0
      tick(150)
    })
    await take('boss' + n)
  }
  await p.evaluate(() => {
    let q = __flightQA,
      g = q.battle
    g.p.inv = 80
    for (let i = 0; i < 950 && q.ui.state === 'fly'; i++) tick(100)
  })
  console.log('end', await a.state())
  await take('win')
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
