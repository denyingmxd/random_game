const test = require('./browser.cjs'),
  assert = require('node:assert/strict')
test(
  async (p, shot, wait) => {
    for (const [width, height] of [
      [1920, 1080],
      [1366, 768],
      [1000, 600],
      [856, 480],
      [768, 768],
      [800, 400],
      [390, 844],
      [1280, 720],
    ]) {
      await p.setViewport({ width, height, deviceScaleFactor: 1 })
      await p.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())))
      const metrics = await p.evaluate(() => {
        const get = (s) => document.querySelector(s).getBoundingClientRect()
        const a = get('.brand'),
          b = get('.home-copy'),
          f = get('.foot'),
          n = get('nav')
        return {
          ok:
            a.right < n.left &&
            a.bottom < b.top &&
            b.bottom < f.top &&
            f.bottom <= innerHeight &&
            get('.bar.main').right <= innerWidth,
        }
      })
      console.log(width, height, metrics.ok ? 'OK' : 'layout collision')
      assert(metrics.ok)
    }
    await p.click('[data-action="mission"]')
    await p.evaluate(() => demo.advance(5))
    await p.waitForFunction(() => Object.values(demo.g.sound.stem).filter((item) => item?.gain).length === 4)
    const audio = await p.evaluate(async () => {
      const s = demo.g.sound
      let seconds = []
      for (let key of ['rain', 'night', 'grove', 'shore']) {
        const raw = Uint8Array.from(atob(s.media[key].split(',')[1]), (x) => x.charCodeAt(0))
        const b = await s.ctx.decodeAudioData(raw.buffer)
        seconds.push(Math.round(b.duration))
      }
      return [s.ctx.state, ...seconds, s.main.gain.value > 0]
    })
    console.log('Web Audio context, decoded seconds and gain', audio)
    assert(
      audio[0] === 'running' && audio[1] >= 18 && audio[2] >= 45 && audio[3] >= 14 && audio[4] >= 14 && audio[5]
    )
    const mainCam = await p.evaluate(() => {
      const g = demo.g
      g.input.edge.add('KeyQ')
      g.input.down.add('fire')
      g.input.down.add('aim')
      g.input.edge.add('Digit3')
      g.input.down.add('KeyC')
      demo.advance(31)
      return [g.sim.shots, g.sim.p.gun, g.sim.p.crouch, g.sim.p.aim]
    })
    assert(mainCam[0] > 0 && mainCam[1] === 2 && mainCam[2] && mainCam[3] > 0.9)
    await p.keyboard.press('Escape')
    await p.click('[data-action="settings"]')
    await p.click('[data-opt="music"]')
    assert(await p.evaluate(() => demo.g.settings.music === false))
    console.log('Layouts, audio, weapon and pause menu OK')
  },
  1280,
  720
)
