const test = require('./browser.cjs')
test(
  async (p, shot, wait, file) => {
    await p.evaluate(() => {
      demo.g.start(false)
      demo.advance(1)
    })
    const poses = [
      ['back', 0, false, 0],
      ['side', 0, false, 0],
      ['ads', 0, false, 1],
      ['fp', 0, true, 0],
      ['fpscope', 0, true, 1],
      ['fpdmr', 2, true, 1],
      ['fp9', 1, true, 0],
      ['drone', 0, false, 0],
    ]
    for (let [name, gun, first, aim] of poses) {
      if (process.argv[2] && !process.argv.slice(2).includes(name)) continue
      const info = await p.evaluate(
        ({ name, gun, first, aim }) => {
          const { agent, sim, render, r } = demo
          const q = (demo.pose = {
            ...sim.p,
            x: -3.3,
            y: 0,
            z: 34.5,
            grounded: true,
            first,
            gun,
            aim,
            yaw: 0,
            pitch: 0.046,
            kick: 0,
            reload: 0,
          })
          r.camera.position.set(
            first ? q.x : q.x + (aim ? 0.56 : 0.74),
            first ? 1.62 : aim ? 1.69 : 1.78,
            first ? q.z : q.z + (aim ? 1.17 : 2.43),
          )
          r.camera.rotation.set(q.pitch, 0, 0, 'YXZ')
          if (name === 'side') {
            r.camera.position.set(-1.8, 1.56, 32.84)
            r.camera.lookAt(-3.3, 1.42, 34.5)
          }
          if (name === 'drone') {
            const e = sim.enemies[0]
            r.camera.position.set(e.x + 0.52, e.y + 0.04, e.z + 2.74)
            r.camera.lookAt(e.x, e.y, e.z)
          }
          r.camera.fov = aim ? (gun === 2 ? 27 : 44) : 63
          r.camera.updateProjectionMatrix()
          r.camera.updateMatrixWorld()
          for (let i = 0; i < 24; i++) agent.update(q, 0.035, 24)
          return render()
        },
        { name, gun, first, aim },
      )
      console.log(name, info.calls, info.triangles)
      await shot('pose-' + name, 180)
    }
  },
  1280,
  720,
)
