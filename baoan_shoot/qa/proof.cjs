const test = require('./browser.cjs')
test(
  async (p, shot, wait, file) => {
    const step = async (name, fn, n = 1) => {
      let info = await p.evaluate(
        ({ fn, n }) => {
          let g = demo.g
          if (fn) eval('(' + fn + ')(g)')
          demo.advance(n)
          return [
            g.state,
            g.sim.p.x.toFixed(1),
            g.sim.p.z.toFixed(1),
            g.sim.enemies.length,
            g.sim.p.ammo,
            g.r.gl.info.render.calls,
          ]
        },
        { fn: fn?.toString(), n },
      )
      console.log(name, info.join(' '))
      await shot(name, 110)
    }
    await shot('home')
    await p.click('[data-action="settings"]')
    await shot('options')
    await p.click('[data-action="close"]')
    await p.click('[data-action="mission"]')
    await step('mission', (g) => g.ui.hint(''), 3)
    await step(
      'fire',
      (g) => {
        g.input.down.add('fire')
      },
      28,
    )
    await step(
      'emp',
      (g) => {
        g.input.reset()
        g.input.edge.add('KeyQ')
      },
      13,
    )
    await step(
      'hurt',
      (g) => {
        g.sim.damage({ x: 17, y: 0, z: 30 }, 19)
        g.sim.p.emp = 6
      },
      138,
    )
    await step('pause', (g) => g.pause())
    await step(
      'vehicle',
      (g) => {
        g.start(true)
        Object.assign(g.sim.p, { x: 3.6, z: 33.41 })
        g.input.edge.add('KeyE')
      },
      3,
    )
    await step(
      'race',
      (g) => {
        g.circuit.toggle()
        g.input.down.add('KeyW')
      },
      133,
    )
  },
  +process.argv[2] || 1280,
  +process.argv[3] || 720,
)
