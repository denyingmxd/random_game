import test from 'node:test'
import assert from 'node:assert/strict'
import {history,future,tape,order} from './context.mjs'
import {months,contributions} from '../src/calendar.mjs'
import {money,dayOf as d} from '../src/universe.mjs'
import {basketPreview,placeBasket,distribute} from '../src/basket.mjs'
import {portable,readPortable,branchAt} from '../src/portable.mjs'

const legs=['510300','SPY','BTC'].map(code=>({code}))
test('a basket previews without mutations, handles holidays and keeps per-leg cash limits',()=>{
  const e=history('2024-01-05')
  const equal=distribute(legs,10000)
  assert.deepEqual(equal.map(x=>x.bp),[3334,3333,3333])
  const snapshot=JSON.stringify(e.s)
  const q=basketPreview(e,equal)
  assert.equal(q.error,'')
  assert.equal(q.locked,e.cash)
  assert.ok(q.estimate<=q.locked)
  assert.equal(snapshot,JSON.stringify(e.s))
  const placed=placeBasket(e,equal)
  assert.equal(e.free,0)
  e.step()
  assert.equal(e.avail('SPY'),0)
  assert.equal(e.s.orders.length,2)
  assert.ok(e.avail('BTC')>0)
  e.step();e.step()
  assert.equal(e.owned.length,3)
  for(const l of e.s.logs.filter(x=>x.type==='fill')){
    const orig=placed.find(x=>x.id===l.id)
    assert.ok(l.qty<=orig.qty&&l.net<=orig.budget)
  }
  assert.equal(money(e.free+e.s.logs.reduce((s,l)=>s+l.net,0)),e.cfg.initial)
})
test('invalid combinations are rejected as a unit, existing manual orders stay reserved',()=>{
  const e=history()
  const prior=e.place(order('MSFT',3))
  for(const rows of [[],distribute(legs,10500),distribute([legs[0],legs[0]],6000),
    [{code:'SPY',bp:1}],[{code:'BAD',bp:120}],[{code:'AAPL',bp:100.5}]]){
    assert.throws(()=>placeBasket(e,rows))
    assert.equal(e.s.seq,2)
    assert.equal(e.s.commands.length,1)
    assert.equal(e.reserved,prior.lock)
  }
  placeBasket(e,distribute(legs,10000))
  assert.ok(e.free>=0&&e.free<=.03)
  for(const o of e.s.orders.slice(1))e.cancel(o.id)
  assert.equal(e.reserved,prior.lock)
  assert.deepEqual(readPortable(tape,portable(e.s)).s,e.s)
})
test('portable saves rebuild from player decisions, including full, live and early settlements',()=>{
  for(const e of [history('2024-01-05','2024-08-31'),future(18,240,{scene:'storm'})]){
    placeBasket(e,distribute(legs,3400))
    e.addPlan('ETH',3000.02,'week')
    e.addAlert('BTC',e.quote('BTC').c*1.01)
    e.addAlert('AAPL',1000)
    e.removeSetting(e.s.alerts.at(-1).id)
    e.addPlan('NVDA',5000,'month')
    e.place(order('002594',100))
    while(e.day<e.cfg.start+10)e.step()
    const o=e.place(order('MSFT',1,{kind:'limit',price:12,tif:'gtc'}))
    e.cancel(o.id)
    e.place(order('AAPL',2,{kind:'stop',price:e.quote('AAPL').c*1.04,tif:'gtc'}))
    if(e.avail('SPY'))e.place(order('SPY',1,{side:'sell',kind:'guard',loss:e.quote('SPY').c*.8,take:e.quote('SPY').c*1.1}))
    const saved=readPortable(tape,portable(e.s))
    assert.deepEqual(saved.s,e.s)
    const early=readPortable(tape,portable(e.s))
    early.finish()
    assert.deepEqual(readPortable(tape,portable(early.s)).s,early.s)
    while(e.trading)e.step()
    while(saved.trading)saved.step()
    assert.deepEqual(e.s,saved.s)
    assert.deepEqual(readPortable(tape,portable(e.s)).s,e.s)
    assert.deepEqual(months(e),months(saved))
  }
})
test('branching retains fills at the chosen close, excluding fresh orders and preserving original progress',()=>{
  const e=history()
  e.place(order('AAPL',2))
  e.step()
  const then=e.day
  e.place(order('AAPL',1,{side:'sell'}))
  e.addPlan('AAPL',10000,'week')
  e.step()
  e.finish()
  const finished=JSON.stringify(e.s)
  const copy=branchAt(e,then)
  assert.equal(copy.avail('AAPL'),2)
  assert.equal(copy.s.plans.length,0)
  assert.equal(copy.s.orders.length,0)
  assert.equal(copy.s.done,false)
  assert.equal(copy.day,d('2024-01-03'))
  assert.deepEqual(contributions(copy,then),contributions(e,then))
  copy.step()
  assert.equal(copy.avail('AAPL'),2)
  assert.notEqual(copy.equity(),e.equity())
  assert.equal(JSON.stringify(e.s),finished)
  assert.throws(()=>branchAt(e,e.day+1))
})
test('reading a save does not trust imported cash, logs, identifiers, malformed events or future dates',()=>{
  const e=history()
  e.place(order('TSLA',1))
  const saved=portable(e.s)
  const corrupt=fn=>{
    const p=JSON.parse(saved)
    fn(p)
    assert.throws(()=>readPortable(tape,JSON.stringify(p)))
  }
  corrupt(p=>p.day++)
  corrupt(p=>p.totals[0]=1000000000)
  corrupt(p=>p.commands[0][2]='<script>')
  corrupt(p=>p.commands[0][1]='setCash')
  corrupt(p=>p.commands[0][2]=['TSLA'])
  corrupt(p=>p.commands[0][0]++)
  corrupt(p=>p.cfg.scene=['cycle'])
  corrupt(p=>p.version='old')
  assert.throws(()=>readPortable(tape,'<i>hello</i>'))
  const extra={...JSON.parse(saved),cash:1e15,logs:[{type:'fill'}]}
  assert.deepEqual(readPortable(tape,JSON.stringify(extra)).s,e.s)
})
