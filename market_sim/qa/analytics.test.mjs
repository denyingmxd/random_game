import test from 'node:test'
import assert from 'node:assert/strict'
import {dayOf as d,money} from '../src/universe.mjs'
import {history,future} from './context.mjs'
import {benchmarks,passiveCurve,relativeText} from '../src/compare.mjs'
test('benchmark eligibility freezes at the start, comparative returns include splits, FX and dividends',()=>{
  const e=history('2020-01-03','2024-12-31')
  e.advance(d('2024-12-12'))
  const list=benchmarks(e).map(x=>x.value)
  assert.ok(list.includes('SPY')&&list.includes('510300')&&list.includes('BTC'))
  assert.ok(!list.includes('COIN')&&!list.includes('SOL'))
  assert.throws(()=>passiveCurve(e,'COIN'),/尚无报价/)
  const snapshot=JSON.stringify(e.s)
  assert.deepEqual(passiveCurve(e,'basket'),e.s.curve)
  const last=passiveCurve(e,'NVDA').at(-1)
  const held=e.quote('NVDA').tr/e.m.quote('NVDA',e.cfg.start).tr
  assert.equal(last[2],money(e.cfg.initial*held*e.m.fx(e.day)/e.m.fx(e.cfg.start)))
  assert.ok(last[2]>last[1])
  assert.equal(relativeText(0),'基本持平')
  assert.ok(passiveCurve(e,'cash').every(day=>day[2]===e.cfg.initial))
  assert.equal(JSON.stringify(e.s),snapshot)
  const only=history('2024-01-01','2024-05-01',['cn'])
  assert.ok(!benchmarks(only).some(x=>x.value==='SPY'))
})
test('historical news uses public references, pauses only on eligible days, and never changes a price',()=>{
  const e=history('2024-01-02')
  e.advance(d('2024-08-31'),false,true)
  assert.equal(e.day,d('2024-01-10'))
  assert.match(e.m.news[e.day].url,/sec.gov/)
  assert.equal(e.quote('AAPL').c,e.tape.bars.AAPL.find(b=>b.t===e.day).c)
  e.advance(d('2024-08-31'),false,true)
  assert.equal(e.day,d('2024-02-20'))
  assert.match(e.m.news[e.day].detail,/LPR/)
  const f=history('2024-01-02',undefined,['us'])
  f.advance(d('2024-08-31'),false,true)
  assert.equal(f.day,d('2024-05-28'))
  const sim=future(842,365)
  sim.advance(sim.cfg.end)
  assert.ok(Object.values(sim.m.news).length>0)
  assert.ok(Object.values(sim.m.news).every(x=>!x.source&&!x.url))
})
