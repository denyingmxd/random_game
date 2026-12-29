const { script, assert } = require('./browser.cjs')
script(async ({ page, take }) => {
  const p = await page({ manual: false })
  const run = async (w, h, role) => {
    await p.setViewport({ width: w, height: h })
    const data = await p.evaluate(async (role) => {
      const t = window.__orchardTest
      const r = t.createRun(role, 312)
      r.wave = r.level = 19
      r.gear = { fruit: 2, stone: 2, vest: 2, charm: 2, bee: 2, leaf: 1 }
      r.skills = {
        friend: 1,
        orbit: 1,
        frost: 1,
        fast: 2,
        blaze: 1,
        heart: 2,
        storm: 2,
        rocket: 2,
        strong: 2,
        drain: 1,
        regen: 3,
      }
      r.hp = 320
      t.start(r)
      t.state.b.p.hp = t.state.b.S.hp
      t.action('speed', '3')
      t.skip(7)
      const b = t.state.b,
        ts = b.t
      const frameTimes = []
      let peakEnemies = 0,
        peakFX = 0,
        maxMatter = 0
      const t0 = performance.now()
      let prev = t0
      await new Promise((resolve) => {
        function next() {
          const now = performance.now()
          frameTimes.push(now - prev)
          prev = now
          peakEnemies = Math.max(peakEnemies, b.mob.length)
          peakFX = Math.max(peakFX, b.fx.length)
          maxMatter = Math.max(maxMatter, b.danger.length + b.shots.length)
          const a = b.t * 0.65
          b.command.point = { x: 640 + Math.cos(a) * 406, y: 364 + Math.sin(a) * 192 }
          if (now - t0 < 3550 && b.state === 'fight') requestAnimationFrame(next)
          else resolve()
        }
        requestAnimationFrame(next)
      })
      const wall = performance.now() - t0,
        sim = (b.t - ts) * 1000
      frameTimes.sort((a, b) => a - b)
      return {
        elapsed: Math.round(wall),
        fps: Math.round((frameTimes.length / wall) * 1000),
        p95: Math.round(frameTimes[Math.floor(frameTimes.length * 0.95)]),
        peakEnemies,
        peakFX,
        maxMatter,
        ratio: +(sim / wall).toFixed(2),
        ko: b.ko,
      }
    }, role)
    console.log('Measured', w, h, role, data)
    assert(data.elapsed > 0 && data.ko > 0 && data.peakEnemies > 0)
    await take(p, 'fps' + w)
  }
  await run(1280, 720, 'orb')
  await run(1920, 1080, 'bow')
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
