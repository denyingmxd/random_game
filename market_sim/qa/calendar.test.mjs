import test from 'node:test'
import assert from 'node:assert/strict'
import {history,order,future,reload} from './context.mjs'
import {months,contributions} from '../src/calendar.mjs'
import {money,dayOf as d} from '../src/universe.mjs'

function audit(e){
  const snapshot=JSON.stringify(e.s)
  const groups=months(e)
  assert.equal(money(groups.reduce((sum,g)=>sum+g.change,0)),e.summary().net)
  assert.equal(groups.reduce((sum,g)=>sum+g.trades,0),e.summary().trades)
  assert.equal(groups.reduce((sum,g)=>sum+g.days.length,0),e.day-e.cfg.start+1)
  let open=e.cfg.initial
  for(const g of groups){
    assert.equal(g.open,open)
    assert.equal(g.change,money(g.days.reduce((s,day)=>s+day.change,0)))
    for(const day of g.days){
      assert.ok(day.day>=e.cfg.start&&day.day<=e.day)
      const parts=contributions(e,day.day)
      assert.equal(money(parts.reduce((sum,x)=>sum+x.pnl,0)),day.change)
      assert.equal(money(open+day.change),day.close)
      open=day.close
    }
  }
  assert.deepEqual(contributions(e,e.cfg.start-1),[])
  assert.deepEqual(contributions(e,e.day+1),[])
  assert.equal(JSON.stringify(e.s),snapshot)
}

test('daily attribution and monthly P&L reconcile across holidays, dividends, a split and US settlements',()=>{
  const e=history('2024-01-29','2025-08-06',undefined,{initial:2500000})
  for(const [code,qty] of [['002594',300],['510300',1000],['600519',200],['AAPL',50],['NVDA',50],['BTC',.08]])
    e.place(order(code,qty))
  e.addPlan('ETH',2000,'week')
  e.advance(d('2024-02-01'))
  e.place(order('AAPL',50,{side:'sell'}))
  e.advance(d('2024-02-04'))
  const frozen=months(e)
  assert.equal(frozen.at(-1).days.length,4)
  assert.ok(e.unsettled>0)
  assert.ok(!contributions(e,e.day).some(x=>x.code==='AAPL'))
  e.advance(d('2024-07-29'))
  e.place(order('NVDA',200,{side:'sell'}))
  e.advance(e.cfg.end)
  assert.ok(e.s.logs.some(x=>x.type==='action'&&x.split>1))
  audit(e)
  assert.deepEqual(months(e)[1].days.slice(0,4),frozen[1].days)
  assert.deepEqual(months(e),months(reload(e)))
})

test('calendar on a simulated path and a partially played month never reads a later day',()=>{
  const e=future(122,366,{scene:'storm'})
  audit(e)
  for(const code of ['510300','BTC','MSFT','QQQ'])e.addPlan(code,2100,'month')
  e.advance(e.day+206)
  e.finish()
  assert.equal(months(e).at(-1).days.at(-1).day,e.day)
  audit(e)
})
