const { test, assert, delay } = require('./browser.cjs')
test(async ({ open }) => {
  const a = await open({ w: 1920, h: 1080, manual: false, motion: true })
  const { p, act, take } = a
  await delay(400)
  await act('jet', 0)
  await act('mode', 0)
  await act('practice')
  await delay(320)
  await act('drilltype', 1)
  await act('train', 4)
  await delay(6550)
  await take('perf')
  const capture = await p.evaluate(async () => {
    const samples = [],
      now = performance.now()
    let prev = now
    const bodies = document.querySelector('#world')
    await new Promise((resolve) =>
      requestAnimationFrame(function frame() {
        const stamp = performance.now()
        samples.push(stamp - prev)
        prev = stamp
        if (stamp - now > 5200) resolve()
        else requestAnimationFrame(frame)
      })
    )
    samples.sort((a, b) => a - b)
    return {
      size: [bodies.width, bodies.height],
      frames: samples.length,
      avgFPS: Math.round((samples.length * 1000) / (prev - now)),
      median: samples[Math.floor(samples.length * 0.5)].toFixed(1),
      p95: samples[Math.floor(samples.length * 0.95)].toFixed(1),
      slow: samples.filter((x) => x > 100).length,
      view: document.querySelector('#root').dataset.view,
    }
  })
  console.log('Final boss in real time, headless', capture)
  assert.equal(capture.view, 'fly')
  assert(capture.avgFPS > 15)
  await act('pause')
  const calls = await p.evaluate(async () => {
    const t = performance.now(),
      p = window.__flightQA
    let a = p.battle.elapsed
    await new Promise((r) => setTimeout(r, 440))
    return [p.battle.elapsed - a, Math.round(performance.now() - t)]
  })
  assert.equal(calls[0], 0)
  console.log('Paused duration', calls[1] + 'ms', 'sim change', calls[0])
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})
