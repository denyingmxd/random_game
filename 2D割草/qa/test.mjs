import assert from 'node:assert/strict'
import {
  FIELD,
  ID_LIST,
  ROLES,
  ITEMS,
  SKILLS,
  stats,
  CRESTS,
  ZONES,
  MAX_LEVEL,
  MAX_WAVE,
  WAVES,
  zoneOf,
} from '../src/data.js'
import {
  copy,
  createRun,
  learn,
  canBuy,
  reroll,
  meal,
  proceed,
  purchase,
  sell,
  sellValue,
  priceOf,
  rerollCost,
  validateRun,
  exchangePlan,
  exchange,
} from '../src/run.js'
import { STEP, Battle } from '../src/battle.js'
import { direction, shop } from './sim.mjs'

const runFor = (role, wave = 1, seed = 1315) => {
  const r = createRun(role, seed)
  r.level = r.wave = wave
  r.hp = stats(r).hp
  return r
}
const test = (name, cb) => {
  cb()
  console.log('PASS', name)
}
const step = (b, n) => {
  for (let i = 0; i < n; i++) b.step()
}
const atCamp = (wave = 1) => {
  const r = runFor('orb', wave),
    b = new Battle(r, { effects: false })
  b.end(true)
  return b.run
}
test('20 waves, four settings, role stats and safe checkpoints', () => {
  assert.equal(WAVES.length, MAX_WAVE)
  assert.equal(MAX_LEVEL, 20)
  assert.deepEqual(Object.keys(CRESTS), ['5', '10', '15', '20'])
  assert.equal(ZONES.length, 4)
  for (const role of ID_LIST) {
    const r = createRun(role)
    assert.deepEqual(r.gear, {})
    assert.deepEqual(r.skills, {})
    assert.equal(r.coins, 0)
    assert.equal(r.level, 1)
    assert.equal(r.hp, ROLES[role].hp)
    assert(validateRun(r))
    for (const bad of [
      { role: 'hidden' },
      { wave: 21 },
      { wave: 8 },
      { coins: -5 },
      { hp: 0 },
      { skills: { strong: 4 } },
      { gear: { thing: 2 } },
      { shop: {} },
    ])
      assert(!validateRun({ ...r, ...bad }))
  }
})
test('diagonal normalization, click movement, dash cooldown and walls', () => {
  let b = new Battle(createRun('blade', 4)),
    p = b.p
  b.command.x = b.command.y = 1
  step(b, 20)
  assert(Math.abs(Math.hypot(p.x - 640, p.y - 377) - b.S.speed / 3) < 0.0001)
  b.command.point = { x: 185, y: 100 }
  step(b, 1)
  assert.equal(b.command.point, null)
  b.command.x = b.command.y = 0
  b.command.point = { x: 699, y: 468 }
  step(b, 20)
  assert(Math.hypot(p.x - 699, p.y - 468) < 3)
  b.command.x = 1
  assert(b.dash())
  assert(!b.dash())
  const hp = p.hp
  b.pain(5000, 0, 0)
  assert.equal(hp, p.hp)
  step(b, 210)
  assert(p.x <= FIELD.right)
  assert(b.dash())
})
test('automatic attacks enforce range, all three special attacks and cooldown timers', () => {
  for (const id of ID_LIST) {
    let b = new Battle(runFor(id, 12))
    b.schedule = []
    b.ultCd = 0
    b.emerge({ kind: 'beetle', x: 1220, y: 370 })
    b.autoAttack(STEP)
    assert.equal(b.combo, 0)
    assert.equal(b.ult(), id !== 'blade')
    b.ultCd = 0
    b.mob[0].x = b.p.x + 77
    b.mob[0].y = b.p.y
    b.autoAttack(STEP)
    assert.equal(b.combo, 1)
    assert(b.ult())
    assert(!b.ult())
    step(b, 180)
    assert(b.ko === 1 || b.mob[0].hp < b.mob[0].maxhp)
  }
})
test('camp choices, stage-one discount, fusion, capacity, selling, healing and persistence', () => {
  const r = atCamp()
  assert(validateRun(r))
  assert(!proceed(r))
  assert(!purchase(r, 0))
  assert(!reroll(r))
  assert(!meal(r))
  assert(learn(r, r.shop.choices[0]))
  assert(!learn(r, r.shop.choices[1]))
  assert.equal(r.shop.stock[0], 'staff')
  const coins = r.coins,
    fee = priceOf(r, 'staff')
  assert.equal(fee, 24)
  assert(purchase(r, 0))
  assert.equal(r.coins, coins - fee)
  assert(!purchase(r, 0))
  assert(!reroll(r))
  assert(!meal(r))
  r.coins = 1000
  r.gear = { staff: 1, shoe: 1, leaf: 1, glove: 1, glass: 1, vest: 1 }
  r.shop.stock = ['staff', 'staff', 'staff', 'clock']
  assert(purchase(r, 0))
  assert(purchase(r, 1))
  assert.equal(r.gear.staff, 3)
  assert.equal(canBuy(r, 2), '已满星')
  assert.equal(canBuy(r, 3), '装备栏已满')
  const have = r.coins + sellValue(r, 'shoe')
  assert(sell(r, 'shoe'))
  assert(!sell(r, 'shoe'))
  assert.equal(r.coins, have)
  assert(purchase(r, 3))
  r.hp = 1
  assert(meal(r))
  assert(!meal(r))
  assert(r.hp > 1)
  assert.equal(rerollCost(r), 4)
  assert(reroll(r))
  assert.equal(rerollCost(r), 7)
  assert(validateRun(copy(r)))
  assert(proceed(r))
  assert(!proceed(r))
  assert.equal(r.wave, 2)
  assert.equal(r.level, 2)
  assert.equal(r.shop, null)
})
test('full inventory exchanges are atomic and show exact before/after balances', () => {
  const r = atCamp(8)
  learn(r, r.shop.choices[0])
  r.gear = { staff: 3, glove: 3, clock: 2, leaf: 2, fruit: 2, shoe: 1 }
  r.shop.stock = ['stone', 'clock', 'glass', 'mint']
  r.coins = 0
  const checkpoint = copy(r)
  assert(!exchangePlan(r, 0, 'shoe').after)
  assert(!exchange(r, 0, 'shoe'))
  assert.deepEqual(r, checkpoint)
  assert(!exchangePlan(r, 1, 'glove'))
  assert(!exchange(r, 1, 'glove'))
  const before = copy(r),
    plan = exchangePlan(r, 0, 'glove')
  assert(plan.after)
  assert.deepEqual(before, r)
  assert(exchange(r, 0, 'glove'))
  assert.deepEqual(r, plan.after)
  assert.equal(r.coins, Math.floor(29 * 3 * 0.6) - 40)
  assert.equal(r.gear.glove, undefined)
  assert.equal(r.gear.stone, 1)
  assert.equal(r.shop.stock[0], null)
  assert.equal(Object.keys(r.gear).length, 6)
  assert(validateRun(r))
  assert(!exchange(r, 0, 'glove'))
  assert(!validateRun({ ...r, shop: { ...r.shop, healed: 'invalid' } }))
})
test('all skill / equipment drops respect class and rank, no empty draft', () => {
  const itemSet = new Set(),
    skillSet = new Set()
  for (const role of ID_LIST)
    for (let seed = 1; seed <= 75; seed++) {
      const r = createRun(role, seed * 359)
      for (let w = 1; w < 20; w++) {
        const b = new Battle(r, { effects: false })
        b.end(true)
        const after = b.run
        const { choices, stock } = after.shop
        assert(validateRun(after))
        assert.equal(new Set(choices).size, 3)
        assert.equal(new Set(stock).size, 4)
        choices.forEach((id) => {
          skillSet.add(id)
          assert(!SKILLS[id][3] || SKILLS[id][3] === role)
          assert(!(r.skills[id] >= 3))
        })
        stock.forEach((id) => {
          itemSet.add(id)
          assert(!ITEMS[id][4] || ITEMS[id][4] === role)
          assert(!(r.gear[id] >= 3))
        })
        shop(after, seed % 2 === 0)
        assert(validateRun(after))
        Object.assign(r, copy(after))
      }
      assert.equal(r.level, 20)
      assert.equal(r.wave, 20)
    }
  assert.equal(itemSet.size, Object.keys(ITEMS).length)
  assert.equal(skillSet.size, Object.keys(SKILLS).length)
})
test('fixed-step combat is independent of frame grouping and rendered effects', () => {
  for (const id of ID_LIST) {
    const results = [1, 2, 3].map((speed) => {
      const b = new Battle(runFor(id, 7), { effects: speed === 2 })
      for (let i = 0; i < 600 / speed; i++) {
        b.command.x = i * speed < 300 ? 1 : -1
        for (let j = 0; j < speed; j++) b.step()
      }
      return [b.ko, b.t, b.p.hp, b.p.x, b.gold, b.mob.map((e) => [e.kind, e.hp, e.x, e.y])]
    })
    assert.deepEqual(results[0], results[1])
    assert.deepEqual(results[0], results[2])
  }
})
test('elite patterns, rage phase, lethal hits, no shop after final boss', () => {
  for (const [wave, kind] of Object.entries(CRESTS)) {
    const b = new Battle(runFor('orb', +wave))
    b.emerge({ kind, x: 390, y: 380, elite: true })
    let e = b.boss
    e.hp = Math.round(e.maxhp * 0.45)
    b.t = 3
    b.bossAI(e, 250, 0)
    assert.equal(e.phase, 1)
    if (kind === 'treant') {
      assert(b.bossTime >= 10)
      const old = e.hp
      b.hurt(e, 100, { plain: true })
      assert.equal(old - e.hp, 30)
      b.t += 2.41
      b.hurt(e, 100, { plain: true })
      assert.equal(old - e.hp, 130)
    }
    for (let j = 0; j < 3; j++) {
      e.cd = 0
      b.bossAI(e, 250, 0)
    }
    assert(b.danger.length > 0 || b.hazards.length > 0 || e.wind > 0)
    b.hurt(e, 100000)
    b.step()
    assert(b.eliteDown)
    if (+wave === 20) {
      assert.equal(b.state, 'victory')
      assert.equal(b.run.shop, null)
    } else assert.equal(b.state, 'fight')
  }
  const r = runFor('blade', 6),
    original = copy(r)
  const b = new Battle(r)
  b.pain(9999, 0, 0)
  b.step()
  assert.equal(b.state, 'defeat')
  assert.deepEqual(r, original)
  assert.equal(b.run.shop, null)
})
for (const id of ID_LIST)
  test('full unassisted progression · ' + id, () => {
    let r = createRun(id, 1315),
      reward = 0
    for (let w = 1; w <= 20; w++) {
      assert(validateRun(r))
      assert.equal(w, r.level)
      const old = copy(r),
        b = new Battle(r, { effects: false })
      const zone = zoneOf(w)
      assert(zone >= 0 && zone < 4)
      for (let i = 0; i < 60 * 140 && b.state === 'fight'; i++) {
        if (i % 9 === 0) direction(b, 'normal')
        b.step()
        if (i % 60 === 0) {
          assert(b.p.x >= FIELD.x && b.p.x <= FIELD.right)
          assert(b.p.y >= FIELD.y && b.p.y <= FIELD.bottom)
          assert(b.mob.every((e) => Number.isFinite(e.x + e.y + e.hp)))
        }
      }
      assert.equal(b.state, w < 20 ? 'camp' : 'victory', 'wave ' + w + ' hp ' + b.p.hp)
      assert.deepEqual(old, r, 'entering checkpoint should not be modified')
      r = b.run
      reward += b.reward
      assert.equal(reward, r.earned)
      assert.equal(b.gold, b.reward)
      assert.equal(r.elite, Math.floor(w / 5))
      if (w < 20) {
        assert.equal(b.ko, b.count)
        assert.equal(r.level, w + 1)
        assert(validateRun(r))
        assert.equal(
          Object.values(r.skills).reduce((a, v) => a + v, 0),
          w - 1
        )
        shop(r)
      } else {
        assert(b.eliteDown)
        assert.equal(r.level, 20)
        assert.equal(r.shop, null)
      }
    }
    console.log(
      ROLES[id].name,
      r.kills,
      'kills,',
      r.elite,
      'bosses,',
      Math.round(r.time),
      'seconds,',
      r.earned,
      'gold,',
      r.hp,
      'HP'
    )
  })
