import test from 'node:test'
import assert from 'node:assert/strict'
import {history, future, tape, order, reload} from './context.mjs'
import {quoteCost,trigger,execution,affordable} from '../src/exchange.mjs'
import {projectionSession} from '../src/market.mjs'
import {ASSETS, UNIVERSE as U, KEYS, dayOf as D, isoDay, cnBand, tick, money, units} from '../src/universe.mjs'

const BYD='002594',MT='600519', ICBC='601398'
const eq=assert.equal
test('all 130 independent histories have consistent bars, FX and ex-rights data',()=>{
  let count=0
  eq(ASSETS.length,130)
  eq(isoDay(tape.last),'2026-12-28')
  for(const a of ASSETS){
    const rows=tape.bars[a.id]
    eq(rows.at(-1).t,tape.last)
    for(let i=0;i<rows.length;i++){
      const b=rows[i]
      count++
      if(i>0){
        assert.ok(rows[i-1].t<b.t)
        if(a.coin)eq(b.t,rows[i-1].t+1)
      }
      assert.ok(b.v>0 && b.l>0 && b.l<=b.o && b.l<=b.c && b.h>=b.o && b.h>=b.c)
      assert.ok(b.ref>0 && b.adj>0 && b.tr>0 && Number.isFinite(b.change))
    }
  }
  eq(count,263948)
  eq(tape.fx.length,2046)
  assert.ok(tape.fx.every((v,i,all)=>v.c>4 && v.c<11 && (!i||v.t>all[i-1].t)))
})
test('historical price information respects the replay day and the selected markets',()=>{
  const e=history('2020-01-01','2024-01-01',['cn','us'])
  eq(e.quote('COIN'),undefined)
  eq(e.m.active(e.day).find(s=>s.id==='BTC'),undefined)
  assert.throws(()=>e.place(order('BTC',.5)),/不可交易/)
  assert.throws(()=>e.place(order('COIN',1)),/不可交易/)
  eq(isoDay(e.quote('AAPL').t),'2019-12-31')
  for(let i=0;i<60;i++){for(const a of e.m.active(e.day))assert.ok(e.quote(a.id).t<=e.day);e.step()}
  e.advance(D('2021-04-13'))
  eq(e.quote('COIN'),undefined)
  e.step()
  eq(e.quote('COIN').t,D('2021-04-14'))
})
test('config and damaged-save validation',()=>{
  assert.throws(()=>history('2022-01-01','2021-08-15'))
  assert.throws(()=>history('2022-01-01','2027-01-01'))
  assert.throws(()=>history('2020-01-01','2023-01-01',[]))
  assert.throws(()=>future(1,1098))
  const e=future()
  e.s.day=999999999
  assert.throws(()=>reload(e),/不完整/)
})
test('buying in three markets uses one wallet and the next session open',()=>{
  const e=history('2024-01-02','2024-02-05',KEYS,{friction:false})
  const fx=e.m.fx(e.day)
  const a=e.place(order(BYD,100))
  e.place(order('AAPL',10));e.place(order('BTC',.04))
  eq(e.owned.length,0)
  eq(e.free,money(500000-e.reserved));eq(a.lock,19260)
  e.step()
  eq(e.owned.length,3)
  eq(e.reserved,0)
  eq(e.s.logs[0].px,192.5)
  eq(e.s.logs[1].px,184.22)
  eq(e.s.logs[1].rate,fx)
  eq(e.s.logs[2].px,e.quote('BTC').o)
  eq(e.cash,money(500000-e.s.logs.reduce((t,f)=>t+f.net,0)))
  e.place(order(BYD,100,{side:'sell'}))
  eq(e.avail(BYD),0)
  eq(e.s.positions[BYD].qty,100)
  e.step();eq(e.s.positions[BYD].qty,0)
  eq(e.s.fees,0)
})
test('one-price limits, stop gap, adverse same-bar conflict, slip bounds',()=>{
  const at=D('2024-03-11')
  const b={t:at,o:100,h:115,l:85,c:102,ref:100,v:1000}
  const pair={kind:'guard',side:'sell',take:110,loss:90}
  eq(execution(U.AAPL,b,pair,false).px,90)
  eq(execution(U.AAPL,{...b,o:113},pair,false).reason,'止盈')
  eq(trigger({...pair,kind:'stop',price:95},{...b,o:89}).base,89)
  eq(execution(U.AAPL,b,order('AAPL',1,{kind:'limit',price:92})).px,92)
  eq(execution(U.AAPL,b,order('AAPL',1,{kind:'limit',price:80})),null)
  const flat=price=>({...b,o:price,c:price,l:price,h:price})
  eq(execution(U[BYD],flat(110),order(BYD,100)),null)
  eq(execution(U[BYD],flat(90),order(BYD,100,{side:'sell'})),null)
  eq(execution(U[BYD],flat(110),order(BYD,100,{side:'sell'})).px,110)
  eq(execution(U['300750'],flat(110),order('300750',100)).px,110)
  eq(cnBand(U['300750'],D('2020-08-21')),.1)
})
test('orders lock funds or shares, forbid overselling and expire only on quoted dates',()=>{
  const e=history('2024-06-07')
  const a=e.place(order(BYD,100,{kind:'limit',price:5}))
  const b=e.place(order('AAPL',1,{kind:'limit',price:1,tif:'gtc'}))
  const c=e.place(order('BTC',.05))
  eq(e.reserved,money(a.lock+b.lock+c.lock))
  assert.throws(()=>e.place(order(BYD,101)),/100 股/)
  assert.throws(()=>e.place(order('BTC',.0000001)),/数量/)
  assert.throws(()=>e.place(order('AAPL',1.0000001)),/整数/)
  assert.throws(()=>e.place(order(MT,300)),/不足/)
  e.step();eq(e.s.orders.length,2)
  e.advance(D('2024-06-10'));eq(e.s.orders.length,2)
  e.step();eq(e.s.orders.length,1)
  eq(e.reserved,b.lock);e.cancel(b.id);eq(e.reserved,0)
  const sell=e.place(order('BTC',.02,{side:'sell'}))
  eq(e.avail('BTC'),.03)
  assert.throws(()=>e.place(order('BTC',.04,{side:'sell'})),/可卖/)
  e.cancel(sell.id);eq(e.avail('BTC'),.05)
})
test('historical fee transitions and discrete all-in affordability',()=>{
  const cost=(day,side='sell')=>quoteCost(U[BYD],side,100,100,1,D(day))
  eq(cost('2022-04-28').transfer,.2)
  eq(cost('2022-04-29').transfer,.1)
  eq(cost('2023-08-25').stamp,10)
  eq(cost('2023-08-28').stamp,5)
  eq(cost('2024-05-01','buy').stamp,0)
  eq(cost('2024-05-01','buy').broker,5)
  for (const id of [BYD,'AAPL','BTC','DOGE']){
    const a=U[id],e=history(),p=e.quote(id).c,r=e.rate(id),d=e.day
    const q=affordable(a,p,500000,r,d)
    assert.ok(quoteCost(a,'buy',q,p,r,d).net<=500000)
    assert.ok(quoteCost(a,'buy',units(q+a.step),p,r,d).net>500000)
  }
})
test('US sales settle after 2 sessions before the change and 1 afterwards, including holiday',()=>{
  for(const [start,settled] of [['2024-05-22','2024-05-29'],['2024-05-23','2024-05-29']]){
    const e=history(start,'2024-06-03',['us'])
    e.place(order('AAPL',3));e.step()
    e.place(order('AAPL',3,{side:'sell'}));e.step()
    const value=e.equity()
    assert.ok(e.unsettled>0);eq(e.free,money(value-e.unsettled))
    e.advance(D(settled)-1);assert.ok(e.unsettled>0)
    e.step();eq(e.cash,value);eq(e.unsettled,0)
  }
})
test('corporate actions adjust real shares, cash and stale orders without a false crash',()=>{
  for(const [code,start,ex,split,div] of [
    ['AAPL','2020-08-27','2020-08-31',4,0],
    ['NVDA','2024-06-06','2024-06-10',10,0],
    [BYD,'2025-07-25','2025-07-29',3,3.974],
    [MT,'2024-06-17','2024-06-19',1,30.876]
  ]){
    const e=history(start,undefined,KEYS,{initial:1000000})
    e.place(order(code,100));e.advance(D(ex)-1)
    const cost=e.s.positions[code].cost
    e.place(order(code,100,{side:'sell',kind:'limit',price:10000,tif:'gtc'}))
    e.addAlert(code,10000)
    e.advance(D(ex))
    eq(e.avail(code),100*split);eq(e.s.positions[code].cost,cost)
    eq(e.s.orders.length,0);eq(e.s.alerts.length,0);eq(e.s.dividends,money(div*100))
    assert.ok(Math.abs(e.quote(code).change)<.15)
  }
})
test('alert triggers only once and plans use original calendar even over holidays',()=>{
  const e=history('2024-01-30')
  e.addPlan(ICBC,3200,'month')
  e.addAlert('BTC',e.quote('BTC').c*1.001)
  const price=e.s.alerts[0].price
  e.advance(D('2024-06-01'))
  assert.ok(e.day<D('2024-06-01'))
  eq(e.s.logs.at(-1).type,'alert')
  e.advance(D('2024-06-01'))
  assert.deepEqual(e.s.logs.filter(x=>x.type==='fill').map(x=>isoDay(x.day)),['2024-01-31','2024-02-29','2024-04-01','2024-04-30','2024-05-31'])
  eq(e.s.alerts.length,0)
  const alerts=e.s.logs.filter(x=>x.type==='alert')
  eq(alerts.length,1);eq(alerts[0].price,price)
})
test('future paths are seeded, restorable, bounded & distinct; historical data is immutable',()=>{
  const initial=tape.bars.AAPL.length
  const e=future(710,200,{scene:'storm'})
  e.addPlan('BTC',1200,'week');e.place(order('AAPL',5))
  e.advance(e.day+54)
  const saved=reload(e),other=future(711,200,{scene:'storm'})
  for(const s of [saved,e,other])s.advance(s.cfg.end)
  assert.deepEqual(saved.s,e.s)
  assert.deepEqual(saved.m.news,e.m.news)
  assert.notEqual(other.quote('AAPL').c,e.quote('AAPL').c)
  eq(tape.bars.AAPL.length,initial)
  for(const a of ASSETS){
    for(const b of e.m.rows[a.id].slice(tape.bars[a.id].length)){
      assert.ok(b.v>0 && b.l>0 && b.l<=b.o && b.l<=b.c && b.h>=b.o && b.h>=b.c)
      assert.ok(projectionSession(a.area,b.t))
      if(a.cn)assert.ok(b.h<=tick(b.ref*(1+cnBand(a,b.t)),a)&&b.l>=tick(b.ref*(1-cnBand(a,b.t)),a))
    }
  }
  eq(projectionSession('us',D('2027-07-05')),false)
  eq(projectionSession('cn',D('2027-02-10')),false)
})
test('cash, unsettled proceeds and per-asset P&L reconcile after thousands of sessions',()=>{
  const e=history('2020-01-01')
  for(const code of [BYD,ICBC,'AAPL','NVDA','BTC','ETH']) e.addPlan(code,code===BYD?35000:3500,'month')
  let i=0
  while(e.trading) {
    for(const a of e.owned)if((i+a.id.charCodeAt(0))%83===0)e.place(order(a.id,e.avail(a.id),{side:'sell'}))
    e.step();i++
    assert.ok(e.cash>=0 && e.free>=0 && e.unsettled>=0 && Number.isFinite(e.equity()))
    if(i%60===0||!e.trading){
      const s=e.summary()
      eq(s.net,money(s.result.reduce((n,x)=>n+x.pnl,0)))
      eq(s.fees,money(e.s.logs.filter(x=>x.type==='fill').reduce((n,x)=>n+x.fee,0)))
    }
  }
  eq(e.s.day,tape.last)
  eq(e.s.plans.length,0)
  eq(e.s.curve.length,e.day-e.cfg.start+1)
  assert.throws(()=>e.place(order('AAPL',1)),/结算/)
  assert.deepEqual(reload(e).summary(),e.summary())
})
test('finish is idempotent, marks to the close, releases locks and blocks edits',()=>{
  const e=history()
  e.place(order('NVDA',3));e.step()
  e.place(order(BYD,100));e.addAlert(BYD,350)
  const nav=e.equity()
  e.finish();e.finish();e.step()
  eq(e.s.early,true);eq(e.s.alerts.length,0);eq(e.free,e.cash)
  eq(e.equity(),nav);eq(e.owned.length,1)
  eq(e.s.logs.filter(x=>x.type==='cancel').length,1)
  assert.throws(()=>e.addPlan('BTC',50,'week'))
})
