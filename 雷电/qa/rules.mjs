import assert from 'node:assert/strict'
import test from 'node:test'
import {
  W,
  H,
  STEP,
  MAX_P,
  MAX_B,
  STAGES,
  FIGHTERS,
  MODES,
  TYPES,
  initial,
  armor,
  validateRun,
  nextStage,
  offer,
  drillRun,
} from '../src/data.js'
import { Battle, coreRadius } from '../src/combat.js'
import { makeBoss, hurtBoss, bossContact, positionParts } from '../src/boss.js'
import { formation } from '../src/formations.js'
import { trial, fly } from './pilot.mjs'
const battle = (jet = 0, mode = 1) => new Battle(initial(jet, mode))
function run(g, time, keys = {}) {
  for (let i = 0; i < Math.round(time / STEP); i++) g.advance(STEP, keys)
}
const bullet = (x, y) => ({ x, y, r: 6, vx: 0, vy: 0, style: 0, grazed: false })
test('五条航线使用不同编队，事件按时间排序且在首领前结束', () => {
  const data = STAGES.map((s, i) => formation(i))
  assert.equal(data.length, 5)
  assert.equal(new Set(data.map((a) => a.length)).size, 5)
  for (let [i, line] of data.entries()) {
    assert(line.length >= 80)
    assert(line.at(-1).t < STAGES[i].time - 3)
    assert(line.every((e, j) => TYPES[e.type] && (!j || e.t >= line[j - 1].t)))
  }
})
test('难度、机体、等级与改装分支全部合法', () => {
  let cases = 0
  function check(r) {
    cases++
    assert(validateRun(r))
    assert(r.hp <= armor(r))
    assert(r.power >= 1 && r.power <= MAX_P)
    if (r.stage === 4) return
    const choices = offer(r.stage, r.mods)
    assert.equal(new Set(choices).size, 3)
    for (let m of choices) {
      assert(!r.mods.includes(m))
      check(nextStage(r, m))
    }
    assert.throws(() => nextStage(r, 'bogus'))
  }
  for (let jet of [0, 1, 2])
    for (let mode of [0, 1, 2]) {
      const r = initial(jet, mode)
      check(r)
      assert.equal(r.hp, armor(r))
      assert.equal(r.power, 1)
      assert.equal(r.stage, 0)
      for (let n = 0; n < 5; n++) {
        const d = drillRun(jet, mode, n, true)
        assert.equal(d.stage, n)
        assert.equal(d.power, 6)
        assert(validateRun(d))
      }
    }
  assert.equal(cases, 1089)
})
test('拒绝损坏和已结束的关卡存档', () => {
  for (const obj of [
    { stage: 5 },
    { jet: -1 },
    { mode: 3 },
    { seed: NaN },
    { score: 1.1 },
    { mods: ['wing'] },
    { power: 30 },
    { hp: 0 },
    { bombs: 55 },
    { charge: -1 },
    { seconds: Infinity },
    { medals: 73 },
    { stage: 3, mods: ['plate', 'plate', 'repair'] },
  ]) {
    assert.equal(validateRun({ ...initial(), ...obj }), false)
  }
  assert.equal(validateRun(undefined), false)
  assert.equal(validateRun(null), false)
})
test('低速、斜向限速、鼠标到达和边界', () => {
  const straight = battle(),
    diagonal = battle(),
    focused = battle()
  run(straight, 0.3, { x: 1 })
  run(diagonal, 0.3, { x: 1, y: -1 })
  run(focused, 0.3, { x: 1, focus: true })
  let dist = (a) => Math.hypot(a.p.x - W / 2, a.p.y - (H - 115))
  assert(Math.abs(dist(straight) - dist(diagonal)) < 1e-4)
  assert(Math.abs(dist(focused) / dist(straight) - 0.425) < 1e-4)
  run(diagonal, 1, { to: { x: 361, y: 430 } })
  assert.equal(diagonal.p.x, 361)
  assert.equal(diagonal.p.y, 430)
  run(diagonal, 1.5, { to: { x: -30, y: 1300 } })
  assert.equal(diagonal.p.y, H - 33)
})
test('三种主炮、贯穿不会重复伤害、导弹会转弯', () => {
  const a = battle(),
    b = battle(1),
    c = battle(2)
  a.fire(STEP)
  b.fire(STEP)
  c.fire(STEP)
  assert(a.shots.filter((s) => s.vx > 0).length >= 2)
  assert.equal(b.shots[0].kind, 1)
  assert.equal(c.shots.filter((s) => s.kind === 3).length, 2)
  let specs = { t: 0, type: 4, path: 'hold', x: 310, sign: 1, param: 0 }
  b.spawn(specs)
  b.spawn(specs)
  for (let e of b.foes) e.y = 150
  let beam = b.shot(312, 154, 0, 50, 10, 1, 4)
  b.fly(beam, STEP)
  b.fly(beam, STEP)
  assert.equal(beam.seen.size, 2)
  for (let e of b.foes) assert.equal(e.hp, e.hpMax - 10)
  c.spawn(specs)
  c.foes[0].y = 100
  c.foes[0].x = 180
  let missile = c.shots.find((s) => s.kind === 3 && s.vx > 0)
  for (let n = 0; n < 22; n++) c.home(missile, STEP)
  assert(missile.vx < 0)
})
test('命中判定只看机心，擦过同一颗弹只充能一次', () => {
  let g = battle(),
    p = g.p,
    h = g.run.hp
  p.inv = 0
  g.bullets.push(bullet(p.x + 16, p.y))
  run(g, 0.2)
  assert.equal(g.run.hp, h)
  assert.equal(g.run.graze, 1)
  assert.equal(g.run.charge, 3.7)
  g.bullets.push(bullet(p.x + coreRadius + 5, p.y))
  run(g, 0.1)
  assert.equal(g.run.hp, h - 1)
  assert.equal(g.bullets.length, 0)
  assert(p.inv > 1)
  g.struck()
  assert.equal(g.run.hp, h - 1)
})
test('雷暴清除敌弹与激光，冷却期间不重复扣库存', () => {
  let g = battle()
  run(g, 0.5)
  g.bullets.push(bullet(10, 70))
  g.line(310, 0)
  g.zone(320, 425, 35)
  assert(g.trigger())
  assert(!g.trigger())
  assert.equal(g.run.bombs, 1)
  assert.equal(g.hazards.length, 0)
  assert.equal(g.bullets.length, 0)
  assert(g.p.inv > 1.6)
  run(g, 1.7)
  assert(g.trigger())
  run(g, 1.7)
  assert(!g.trigger())
  assert.equal(g.run.bombs, 0)
})
test('护盾先吸收，休闲低血量优先用雷暴，战败后停止结算', () => {
  let g = battle(0, 0)
  run(g, 0.5)
  g.p.inv = 0
  g.run.hp = 2
  g.run.shield = true
  g.struck()
  assert.equal(g.run.hp, 2)
  assert(!g.run.shield)
  g.p.inv = 0
  g.struck()
  assert.equal(g.run.hp, 2)
  assert.equal(g.run.bombs, 2)
  let b = battle()
  b.p.inv = 0
  b.run.hp = 1
  b.struck()
  run(b, 2)
  assert.equal(b.status, 'lost')
  const zero = b.elapsed
  run(b, 4)
  assert.equal(zero, b.elapsed)
})
test('补给上限、金色运输艇和星章清场', () => {
  let g = battle()
  for (let k = 0; k < 13; k++) for (let id of ['p', 'h', 'b', 's']) g.supply({ x: 320, y: 300, id })
  assert.equal(g.run.power, MAX_P)
  assert.equal(g.run.hp, g.maxHp)
  assert.equal(g.run.bombs, MAX_B)
  g.elapsed = 17
  g.convoy(1)
  g.hitCargo(5000)
  assert(g.intercept)
  assert.equal(g.items.at(-1).id, 'star')
  g.bullets.push(bullet(12, 100))
  g.supply(g.items.at(-1))
  assert.equal(g.run.medals, 1)
  assert.equal(g.bullets.length, 0)
})
test('超载定时结束，闪电最多命中三架', () => {
  const g = battle()
  for (let x of [130, 210, 290, 390, 470]) {
    g.spawn({ t: 0, x, type: 2, path: 'hold', sign: 1 })
    g.foes.at(-1).y = 234
  }
  g.gain(101)
  assert.equal(g.over, 5)
  g.discharge(STEP)
  assert.equal(g.foes.filter((a) => a.hp < a.hpMax).length, 3)
  assert.equal(g.run.charge, 0)
  g.advance(STEP)
  assert.equal(g.foes.filter((a) => a.hp < a.hpMax).length, 3)
  let q = battle()
  q.run.mods.push('over')
  q = new Battle(q.run)
  q.gain(100)
  assert.equal(q.over, 8)
  q.p.inv = 30
  run(q, 8.01)
  assert.equal(q.over, 0)
})
test('预警期间不伤害，瞄准炮台可以提前解除激光', () => {
  const b = battle()
  b.p.inv = 0
  b.line(b.p.x, 0, 0.9, 0.4, 23, true)
  run(b, 0.38)
  assert.equal(b.run.hp, b.maxHp)
  b.fly(b.shot(b.p.x, 70, 0, 10, 222, 0), STEP)
  b.advance(STEP)
  assert.equal(b.hazards.length, 0)
  const f = battle()
  f.p.inv = 0
  f.zone(f.p.x, f.p.y, 30, 0.4)
  run(f, 0.35)
  assert.equal(f.run.hp, f.maxHp)
  run(f, 0.1)
  assert.equal(f.run.hp, f.maxHp - 1)
})
test('五架首领均可拆除副炮、触发半血阶段并进入结算', () => {
  for (let n = 0; n < 5; n++) {
    const g = new Battle(drillRun(0, 1, n, true)),
      b = (g.boss = makeBoss(g))
    g.warning = 2
    g.index = g.script.length
    g.elapsed = g.spec.time + 4
    b.y = 168
    positionParts(g, b)
    assert(bossContact(b, b.x, b.y, 0))
    hurtBoss(g, b, b, 999999)
    assert.equal(b.hp, b.hpMax)
    b.t = 2
    for (let p of b.parts) {
      assert.equal(bossContact(b, p.x, p.y, 0), p)
      hurtBoss(g, b, p, p.hpMax + 0.1)
      assert.equal(p.hp, 0)
    }
    assert.equal(g.run.parts, 2)
    g.bullets.push(bullet(30, 320))
    hurtBoss(g, b, b, b.hpMax * 0.32)
    assert.equal(b.phase, 2)
    assert.equal(g.bullets.length, 0)
    assert(b.charge > 0)
    hurtBoss(g, b, b, b.hpMax)
    assert.equal(g.status, 'burst')
    run(g, 2.7)
    assert.equal(g.status, 'clear')
    assert(validateRun(g.run))
  }
})
test('碰撞落点与时间步长稳定，所有关卡的属性均为有限数', () => {
  for (let i = 0; i < 5; i++) {
    const g = new Battle(drillRun(i % 3, 1, i))
    g.p.inv = 140
    for (let j = 0; j < 1250 && g.status === 'fight'; j++) {
      const input = fly(g, 'loop', 1)
      run(g, 0.1, input)
      for (let a of [...g.bullets, ...g.shots, ...g.foes, ...g.items, g.p]) {
        assert(Number.isFinite(a.x) && Number.isFinite(a.y))
      }
      assert(g.shots.length < 210 && g.bullets.length < 390 && g.foes.length < 40)
    }
    assert.notEqual(g.status, 'fight')
  }
})
test('三架战机均可用常规走位完成休闲难度，标准难度无法原地挂机', () => {
  for (let k = 0; k < 3; k++) {
    const easy = trial(0, k, 'loop')
    assert.equal(easy.length, 5)
    assert.equal(easy.at(-1).status, 'clear')
    assert.equal(trial(1, k, 'still').at(-1).status, 'lost')
  }
})
test('标准难度从零开始，三架战机都能通五关', () => {
  for (let k = 0; k < 3; k++) {
    let games = trial(1, k, 'ace')
    assert.equal(games.length, 5)
    for (let x of games) {
      assert.equal(x.status, 'clear')
      assert(x.hp >= 1)
      assert(x.t > 3)
    }
    assert(games.at(-1).score > 100000)
  }
})
test('首领出场保护期间不会误消耗雷暴', () => {
  const g = battle()
  g.elapsed = g.spec.time
  g.index = g.script.length
  run(g, 1)
  assert.equal(g.trigger(), false)
  run(g, 2)
  assert.equal(g.trigger(), false)
  assert.equal(g.run.bombs, 2)
  run(g, 1.35)
  assert(g.trigger())
  assert.equal(g.run.bombs, 1)
})
test('三架战机在王牌难度都有可通关的改装组合', () => {
  for (let [jet, seed] of [
    [0, 1],
    [1, 4],
    [2, 0],
  ]) {
    const result = trial(2, jet, 'ace', seed)
    assert.equal(result.at(-1).status, 'clear')
    assert.equal(result.length, 5)
  }
})
