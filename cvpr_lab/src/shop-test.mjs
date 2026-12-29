import assert from 'node:assert/strict'
import * as a from './engine.mjs'
import { inventory, buy, blocked, ledger, startMoney } from './shop.mjs'
const transaction = (s, id) => {
  const old = s.stats.cash,
    day = s.day
  assert(buy(s, id))
  assert.equal(s.day, day)
  assert.equal(s.stats.cash, old - inventory[id].price)
  assert(!buy(s, id))
  assert(a.valid(s))
}
const s = a.newRun(1)
transaction(s, 'lite')
assert.equal(a.predict(s, 0).change.idea, 6)
transaction(s, 'gpu')
transaction(s, 'cup')
assert(!buy(s, 'tin'))
assert(!buy(s, 'pro'))
assert(a.act(s, 1))
assert.equal(s.cards, 2)
assert.equal(s.stats.exp, 8)
assert.equal(s.ai.left, 11)
transaction(s, 'tin')
assert(a.act(s, 6))
assert(!a.act(s, 6))
assert.equal(s.stats.cash, 70)
const p = a.newRun(12)
transaction(p, 'pro')
assert.equal(p.stats.cash, 0)
assert(!buy(p, 'tin'))
assert.equal(a.predict(p, 0).change.idea, 7)
assert.equal(a.predict(p, 0).change.power, -11)
const busy = a.newRun(1)
busy.stats.cash = 0
busy.pending = 'dinner'
assert(!a.answerEvent(busy, 0))
assert(a.answerEvent(busy, 1))
assert(busy.stats.cash >= 0)
let normal = 0,
  locked = 0
for (let i = 0; i < 1000; i++) {
  let s = a.newRun(i * 38571 + 18)
  transaction(s, 'claude')
  assert.equal(a.predict(s, 0).change.idea, 8)
  if (!s.ai.lock) {
    normal++
    continue
  }
  locked++
  const stamp = s.ai.lock
  assert(stamp >= 4 && stamp <= 7)
  const copy = structuredClone(s)
  assert(buy(copy, 'lite'))
  assert(!copy.agenda[stamp])
  while (s.day < stamp) {
    if (s.pending) a.answerEvent(s, 0)
    assert(a.act(s, 5))
  }
  assert(a.valid(s))
  s = JSON.parse(JSON.stringify(s))
  assert.equal(s.pending, 'locked')
  assert(!s.ai)
  assert(!buy(s, 'claude'))
  assert(a.answerEvent(s, 0))
  assert.equal(blocked(s, 'claude'), '冻结 7 天')
  assert.equal(a.predict(s, 0).change.idea, s.stats.mood >= 80 ? 6 : 5)
}
console.log('3 AI plans, refunds, replacement, rental, job and stock ok. 1000 runs:', { normal, locked })
assert(locked > 430 && locked < 570)
for (const policy of ['none', 'lite', 'pro', 'claude', 'random', 'max', 'rush']) {
  let wins = 0,
    oral = 0,
    power = 0,
    quality = 0,
    perfect = 0,
    avgUsed = 0,
    blockedUsers = 0
  const runs = Number(process.env.RUNS) || 260
  for (let it = 0; it < runs; it++) {
    const seed = it * 53761 + 41
    let s = a.newRun(seed)
    let rng = seed
    const rand = (n) => {
      rng = (Math.imul(1664525, rng) + 1013904223) >>> 0
      return Math.floor((n * rng) / 4294967296)
    }
    for (let i = 1; i <= 50; i++) {
      assert.equal(s.day, i)
      if (s.pending) {
        if (s.pending === 'locked') blockedUsers++
        const pick = rand(2)
        assert(a.answerEvent(s, pick) || a.answerEvent(s, 1 - pick))
      }
      if (['lite', 'pro', 'claude'].includes(policy) && !s.ai) buy(s, policy)
      if (policy === 'max') {
        if (!s.ai && !buy(s, 'pro') && !buy(s, 'claude')) buy(s, 'lite')
        if (s.stats.power < 18) buy(s, 'cup')
        else if (s.stats.mood < 80) buy(s, 'tin')
        if (s.stats.exp < 92) buy(s, 'gpu')
      }
      if (policy === 'random') {
        const ids = Object.keys(inventory)
        for (let j = 0; j < rand(4); j++) buy(s, ids[rand(ids.length)])
      }
      const { power: P, mood: M, idea: N, exp: E, write: W } = s.stats
      let pick = P < 18 ? 5 : M < 68 ? 4 : N < 25 ? 0 : E < 25 ? 1 : a.paper.indexOf(a.weakest(s))
      if (policy === 'rush') pick = P < 18 ? 5 : rand(3)
      if (policy === 'random') pick = rand(7)
      if (!a.act(s, pick)) assert(a.act(s, 5))
      if (it % 13 === 0) {
        assert(a.valid(s))
        s = JSON.parse(JSON.stringify(s))
      }
      const { spent, earned } = ledger(s)
      assert.equal(startMoney + earned - spent, s.stats.cash)
      assert(s.stats.cash >= 0)
    }
    assert(a.valid(s))
    const diary = a.timeline(s)
    assert.equal(diary.length, 51)
    assert.deepEqual(diary.at(-1).stats, s.stats)
    assert.deepEqual(diary[0].stats, a.INITIAL)
    assert(!buy(s, 'tin'))
    assert.equal(a.counts(s).work + a.counts(s).rest + a.counts(s).gig, 50)
    assert(a.decide(s, a.weakest(s)))
    assert(a.valid(s))
    wins += s.result.accept
    oral += s.result.oral
    quality += a.average(s)
    perfect += a.average(s) === 100
    avgUsed += ledger(s).spent
    power += s.stats.power
  }
  console.log({
    policy,
    wins,
    oral,
    perfect,
    avg: Math.round(quality / runs),
    avgUsed: Math.round(avgUsed / runs),
    blockedUsers,
    runs,
  })
}
