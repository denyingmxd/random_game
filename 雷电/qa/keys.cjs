// 全程只用键盘走完休闲航线，同时检查交替使用 WASD 与方向键。
const { test, assert } = require('./browser.cjs')

test(async ({ open }) => {
  const { Battle } = await import('../src/combat.js')
  const { initial, STEP, offer, nextStage } = await import('../src/data.js')
  const a = await open({ w: 1366, h: 768 })
  const { p, state, key, save, opts } = a
  assert.equal(await p.evaluate(() => typeof window.__flightQA), 'undefined')

  async function choose(selector) {
    for (let i = 0; i < 24; i++) {
      if (await p.evaluate((s) => document.activeElement.matches(s), selector)) {
        await key('Enter')
        return
      }
      await key('Tab')
    }
    throw Error('Tab 无法到达 ' + selector)
  }
  const upgrades = [0, 1, 2, 1]
  for (const jet of [0, 1, 2]) {
    await key(String(jet + 1))
    await choose('button[data-act="mode"][data-id="0"]')
    await choose('button[data-act="start"]')
    assert.equal(await state(), 'fly')
    await key('h')
    assert.equal(await state(), 'help')
    await key('Escape')
    assert.equal(await state(), 'pause')
    await key('p')
    assert.equal(await state(), 'fly')

    let origin = initial(jet, 0)
    for (let n = 0; n < 5; n++) {
      assert.deepEqual((await save()).run, origin)
      const model = new Battle(origin)
      const commands = []
      for (let k = 0; k < 1400 && !['lost', 'clear'].includes(model.status); k++) {
        const x = Math.sign(320 + Math.sin(k * 0.15) * 182 - model.p.x)
        const y = Math.sign(705 + Math.sin(k * 0.091) * 48 - model.p.y)
        const fire = k === 510 + 40 * n || k === 630 + 40 * n
        commands.push([x, y, fire])
        if (fire) model.trigger()
        for (let i = 0; i < 12; i++) model.advance(STEP, { x, y })
      }
      assert.equal(model.status, 'clear')
      await p.evaluate((steps) => {
        const dispatch = (type, code) =>
          document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }))
        let keys = []
        tick(0)
        for (let j = 0; j < steps.length; j++) {
          const [x, y, fire] = steps[j]
          const [left, right, up, down] = Math.floor(j / 48) % 2
            ? ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
            : ['KeyA', 'KeyD', 'KeyW', 'KeyS']
          const next = [x < 0 ? left : x > 0 ? right : '', y < 0 ? up : y > 0 ? down : ''].filter(Boolean)
          for (const k of keys) if (!next.includes(k)) dispatch('keyup', k)
          for (const k of next) if (!keys.includes(k)) dispatch('keydown', k)
          keys = next
          if (fire) {
            dispatch('keydown', 'Space')
            dispatch('keyup', 'Space')
          }
          tick(100)
        }
        for (const k of keys) dispatch('keyup', k)
      }, commands)
      assert.equal(await state(), n < 4 ? 'upgrade' : 'win')
      assert.equal(Number(await a.read('#left .score')), model.run.score)
      if (n === 4) {
        assert.equal(await save(), null)
        assert.equal((await opts()).scores[0].wins, jet + 1)
        await key('Enter')
        assert.equal(await state(), 'home')
        console.log('PASS keyboard only', model.jet.name, model.run.score)
      } else {
        assert.deepEqual((await save()).run, model.run)
        await key(String(upgrades[n] + 1))
        assert.equal((await save()).choice, upgrades[n])
        await key('Enter')
        origin = nextStage(model.run, offer(n, model.run.mods)[upgrades[n]])
      }
    }
  }
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
