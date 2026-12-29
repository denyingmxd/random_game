// 驱动离线发行包本身。不暴露测试接口，不写存档，使用游戏公开操作过关。
const { script, assert } = require('./browser.cjs')
const jobs = process.argv[4]?.split(',') || ['blade', 'bow', 'orb']
script(async ({ page, player, take }) => {
  const p = await page()
  const play = player(p)
  assert.equal(await p.evaluate(() => typeof window.__orchardTest), 'undefined')
  await play.act('sound')
  for (const role of jobs) {
    const waves = []
    await play.act('select', role)
    await play.act('start')
    if (await play.exists('.question')) await play.act('new')
    await play.press('3')
    let s = await play.saved()
    assert.equal(s.role, role)
    assert.equal(s.wave, 1)
    let tries = 0
    for (let w = 1; w <= 20; w++) {
      const before = await play.saved()
      assert.equal(before.wave, w)
      assert.equal(before.level, w)
      const segment = async (seconds) =>
        p.evaluate(
          ({ seconds, role, tries, w }) => {
            const fire = (k, v) =>
              window.dispatchEvent(
                new KeyboardEvent(v ? 'keydown' : 'keyup', { bubbles: true, code: 'Key' + k })
              )
            const keys = new Set()
            const key = (k, v) => {
              if (!v === !keys.has(k)) return
              if (v) keys.add(k)
              else keys.delete(k)
              fire(k, v)
            }
            const start = performance.now(),
              battle = document.querySelector('.hudWrap')
            const speed = Number(document.querySelector('.speed.on').dataset.id)
            const route = [['D', 'S'], ['D'], ['W', 'D'], ['W'], ['W', 'A'], ['A'], ['S', 'A'], ['S']]
            let remain = 0
            for (let i = 0; i < Math.ceil((seconds * 10) / speed) && battle.isConnected; i++) {
              const t = i * speed * 0.1
              const move = route[(Math.floor(t / 0.9) + (tries % 5)) % route.length]
              const direction = tries % 2 === 0 ? 1 : -1
              key('S', move.includes('S'))
              key('W', move.includes('W'))
              key('A', move.includes(direction > 0 ? 'A' : 'D'))
              key('D', move.includes(direction > 0 ? 'D' : 'A'))
              if (tries > 0 && i % 11 === 0)
                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
              playMs(100)
              remain = i
            }
            for (const k of keys) key(k, false)
            return [document.getElementById('game').className, remain, Math.round(performance.now() - start)]
          },
          { seconds, role, tries, w }
        )
      const result = await segment(122)
      if (result[0] === 'defeat') {
        console.log(role, 'died at', w, 'retrying')
        tries++
        assert(tries < 5, role + ' needs tuning, wave ' + w)
        assert.deepEqual(await play.saved(), before)
        await play.act('retry')
        w--
        continue
      }
      waves.push(result[1])
      if (w < 20) {
        assert.equal(result[0], 'camp', JSON.stringify([role, w, result]))
        const camp = await play.saved()
        assert.equal(camp.level, w + 1)
        assert.equal(camp.elite, Math.floor(w / 5))
        assert(camp.earned > before.earned)
        await p.evaluate(() => {
          const click = (name, id) =>
            document
              .querySelector('[data-act="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
              .click()
          const state = () => JSON.parse(localStorage.getItem('orchard.guardians.run.v1'))
          let r = state()
          const favorites = [
            'ranger',
            'edge',
            'double',
            'pin',
            'fury',
            'nova',
            'fast',
            'strong',
            'orbit',
            'friend',
            'drain',
            'regen',
            'storm',
            'crit',
            'heart',
          ]
          const choice = favorites.find((id) => r.shop.choices.includes(id)) || r.shop.choices[0]
          click('learn', choice)
          const [now, max] = document
            .querySelector('.equipInfo span:last-child')
            .textContent.trim()
            .split('/')
            .map(Number)
          if (now < 0.78 * max) click('meal')
          for (let j = 0; j < 3; j++) {
            let bought = false
            for (const id of [
              'sword',
              'staff',
              'bow',
              'fang',
              'glove',
              'stone',
              'leaf',
              'charm',
              'bee',
              'vest',
              'fruit',
              'glass',
              'mine',
              'clock',
            ]) {
              const index = state().shop.stock.indexOf(id)
              if (index < 0) continue
              const btn = document.querySelector('[data-act="buy"][data-id="' + index + '"]')
              // Full slots expose a separate swap dialog. This route keeps its six purchases and upgrades in place.
              if (!btn.matches('.locked, .exchange')) {
                btn.click()
                bought = true
              }
            }
            if (!bought && state().coins >= 44 && j < 2) {
              click('reroll')
              continue
            }
            if (!bought) break
          }
          if (document.querySelector('#popup:not([hidden])')) throw Error('Unexpected dialog in camp')
          click('next')
        })
        assert.equal(await play.view(), 'fight', 'Unable to advance after wave ' + w)
      } else {
        assert.equal(result[0], 'victory', JSON.stringify([role, w, result]))
        assert.equal(await play.saved(), null)
        assert.equal(await play.query('.outcome h1'), '守卫成功！')
        assert((await play.query('.numbers')).includes('4 / 4'))
        assert((await play.options()).wins > 0)
        console.log(
          'PASS full game',
          role,
          'real decisions only',
          JSON.stringify(waves),
          JSON.stringify(await play.query('.numbers')),
          'retries',
          tries
        )
        await p.mouse.move(15, 420)
        await take(p, 'real-win-' + role)
        await play.act('home')
      }
    }
  }
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
