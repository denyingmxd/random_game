const test = require('./browser.cjs')
test(
  async (p, shot, wait) => {
    const assert = require('node:assert/strict')
    const key = (k) => p.keyboard.press(k)
    const canvas = async (info, frames = 1) => {
      const data = await p.evaluate((count) => {
        for (let i = 0; i < count; i++) demo.g.frame(0.039)
        const r = demo.r.gl,
          gl = r.getContext()
        return [
          gl.getError(),
          r.info.memory.textures,
          r.info.memory.geometries,
          demo.g.settings.map,
          demo.g.state,
        ]
      }, frames)
      console.log(info, ...data)
      return data
    }
    const frames = []
    await p.evaluate(() => {
      demo.g.settings.lockMouse = false
      demo.g.settings.mute = true
    })
    frames.push(await canvas('home'))
    for (const [i, map] of ['campus', 'baoan', 'campus', 'baoan', 'campus', 'baoan'].entries()) {
      const level = [0, 0, 1, 1, 2, 2][i]
      await p.evaluate((n) => {
        const g = demo.g
        g.settings.quality = n
        g.quality()
        g.frame(0.02)
      }, level)
      frames.push(await canvas('quality ' + level))
      await p.click('button[data-map=' + map + ']')
      await p.waitForFunction((id) => demo.space.mapId === id && !demo.g.loading, {}, map)
      frames.push(await canvas('map'))
      await p.click('[data-action=records]')
      const direct = i < 2 ? 'local' : i < 4 ? 'race' : 'pursuit'
      await p.click('[data-challenge=' + direct + ']')
      frames.push(await canvas(direct))
      await key('v')
      frames.push(await canvas('camera', 4))
      await key('g')
      frames.push(await canvas('photo'))
      await key('g')
      frames.push(await canvas('back', 3))
      await key('p')
      await p.click('[data-action=menu]')
      frames.push(await canvas('menu'))
    }
    assert.ok(
      frames.every((x) => x[0] === 0),
      'WebGL returned an error during a transition'
    )
    assert.equal(await p.evaluate(() => demo.g.worlds.size), 2)
    console.log('All three quality levels and both maps passed')
  },
  896,
  518
)
