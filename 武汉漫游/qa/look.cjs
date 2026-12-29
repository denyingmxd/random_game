const { check } = require('./browser.cjs')
const shots = {
  river: [-1819, 333, 604, 0, 15, -1000],
  tower: [480, 72, 247, 691, 74, 334],
  river2: [-720, 105, -838, -511, 48, 216],
  town: [-710, 144, -2830, 300, 37, -2916],
  hankou: [185, 9, -3124, 195, 17, -3180],
  cbd: [400, 153, -4015, 2800, 126, -4000],
  port: [-751, 4, -644, -540, 24, -100],
  alley: [200, 7, -3205, 85, 11, -3305],
  bridge: [-1093, 40, -492, -406, 37, -64],
  eagle: [-2316, 156, -263, 150, 6, 2032],
  lakes: [6555, 381, 1700, 7340, 3, -3310],
  day: [-1483, 235, 693, 30, 80, -1296],
  old: [-523, 121, -738, -262, 42, -2576],
  above: [-1309, 1410, 3192, 609, 40, -3189],
}
check(async ({ p, take, delay }) => {
  console.log(
    await p.evaluate(() => {
      let { states, r, g } = window.__whTest
      return [states, r.draws, r.triangles, r.renderer.info.memory, performance.memory.usedJSHeapSize]
    }),
  )
  const names = process.argv.slice(4)
  for (let full of names.length ? names : ['river', 'town', 'bridge', 'lakes']) {
    const [name, t] = full.split('~')
    let arg = shots[name] || name.split(',').map(Number)
    let s = await p.evaluate(
      ([a, tm]) => {
        const { r, view } = window.__whTest
        const [x, y, z, X, Y, Z, f = 60] = a
        view({ x, y, z }, { x: X, y: Y, z: Z }, tm, f)
        return [r.draws, r.triangles]
      },
      [arg, +t || 0],
    )
    console.log(full, ...s)
    await delay(145)
    await take(full)
  }
})
