// 为标准模式的三个机体录制输入，再通过离线独立 HTML 的键鼠接口逐帧回放。
// 仅读取发行文件显示的分数和本地存档作校验，不读取或改写游戏内部状态。
const { test, assert } = require('./browser.cjs')
test(async ({ open }) => {
  const { Battle } = await import('../src/combat.js')
  const { initial, STEP, offer, nextStage, validateRun } = await import('../src/data.js')
  const { fly } = await import('./pilot.mjs')
  function recording(origin, seed = 0) {
    let model = new Battle(origin),
      keys = []
    for (let i = 0; i < 3500 && !['lost', 'clear'].includes(model.status); i++) {
      const intent = fly(model, 'ace', seed),
        { x, y } = intent.to
      keys.push([x, y, Number(intent.bomb)])
      if (intent.bomb) model.trigger()
      for (let j = 0; j < 7; j++) model.advance(STEP, { to: intent.to })
    }
    return { model, keys }
  }
  const a = await open({ w: 1280, h: 840 }),
    { p, take, act, state, save, opts, run } = a
  assert.equal(await p.evaluate(() => typeof window.__flightQA), 'undefined')
  for (let k = 0; k < 3; k++) {
    await act('jet', k)
    await act('mode', 1)
    await act('start')
    let ref = initial(k, 1)
    for (let n = 0; n < 5; n++) {
      let initialSave = await save()
      assert.equal(initialSave.kind, 'stage')
      assert(validateRun(initialSave.run))
      assert.deepEqual(initialSave.run, ref)
      let { model, keys } = recording(ref),
        i = 0
      while (model.status !== 'clear' && i < 12) ({ model, keys } = recording(ref, ++i))
      assert.equal(model.status, 'clear')
      let [l, t, w, h] = await a.area()
      await p.mouse.move(l + w / 2, t + h - 100)
      await p.evaluate(() => {
        const el = document.querySelector('#world')
        el.addEventListener('pointerdown', (e) => (window.testId = e.pointerId), { once: true })
        tick(0)
      })
      await p.mouse.down()
      const ranges = [
        0,
        Math.floor((120 * 16.4) / 7),
        Math.floor((120 * (model.spec.time + 7.4)) / 7),
        keys.length,
      ]
      for (let r = 0; r < 3; r++) {
        await p.evaluate(
          (data) => {
            let el = document.querySelector('#world'),
              rect = el.getBoundingClientRect()
            for (let [x, y, trigger] of data) {
              el.dispatchEvent(
                new PointerEvent('pointermove', {
                  pointerId: window.testId,
                  clientX: rect.left + (x * rect.width) / 640,
                  clientY: rect.top + (y * rect.height) / 840,
                  buttons: 1,
                  bubbles: true,
                })
              )
              if (trigger)
                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }))
              tick(7000 / 120)
            }
          },
          keys.slice(ranges[r], ranges[r + 1])
        )
        if (r < 2 && k === n % 3) await take('combat' + n + '-' + r)
      }
      await p.mouse.up()
      const v = await state()
      if (v !== (n === 4 ? 'win' : 'upgrade')) {
        await take('stalled')
        console.log(
          'stage',
          k,
          n,
          v,
          model.run.score,
          await a.read('#left .score'),
          await a.read('#left .airframe')
        )
      }
      assert.equal(v, n === 4 ? 'win' : 'upgrade')
      assert.equal(+(await a.read('#left .score')), model.run.score)
      if (n === 4) {
        const final = await a.read('#modal article')
        assert(final.includes('胜利') && final.includes('5 / 5 关'))
        assert.equal(await save(), null)
        assert.equal((await opts()).wins, k + 1)
        assert.equal((await opts()).scores[1].wins, k + 1)
        assert((await opts()).scores[1].bestTime <= Math.floor(model.run.seconds))
        assert.equal((await opts()).scores[1].stars & model.run.medals, model.run.medals)
        assert((await opts()).best[1] >= model.run.score)
        await take('clear' + k)
        console.log(
          'PASS offline 1-5',
          model.jet.name,
          model.run.score,
          'kills',
          model.run.kills,
          'parts',
          model.run.parts,
          'medals',
          model.run.medals,
          'time',
          Math.round(model.run.seconds)
        )
        await act('home')
        if (k === 2) {
          await a.reload()
          await act('records')
          assert.equal(await state(), 'records')
          assert.equal(await a.read('.records .stat strong'), '3')
          assert.equal(await p.$$eval('.chosen .starCells .gold', (els) => els.length), 5)
          await take('records')
          await act('dismiss')
        }
        break
      }
      let good = await save()
      assert.equal(good.kind, 'upgrade')
      assert.deepEqual(good.run, model.run)
      assert(validateRun(good.run))
      if (n === 0) {
        await act('mod', 1)
        const cp = await save()
        assert.equal(cp.choice, 1)
        await a.reload()
        assert.equal(await state(), 'home')
        await act('continue')
        assert.equal(await state(), 'upgrade')
        assert.deepEqual(await save(), cp)
        assert.equal(await p.$eval('.mod.active', (el) => el.dataset.id), '1')
      }
      await act('mod', 0)
      if (n === 2 && k === 0) await take('upgradeLive')
      await act('next')
      ref = nextStage(model.run, offer(n, model.run.mods)[0])
    }
  }
}).catch((e) => {
  console.error(String(e).slice(0, 920), e.stack?.split('\n').at(-1))
  process.exitCode = 1
})
