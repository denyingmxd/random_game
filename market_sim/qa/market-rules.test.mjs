import test from 'node:test'
import assert from 'node:assert/strict'
import {history,future,order,reload} from './context.mjs'
import {dayOf as d,isoDay,cnBand,tick,money,KEYS,UNIVERSE as U} from '../src/universe.mjs'
import {execution,quoteCost} from '../src/exchange.mjs'
import {seriesAt} from '../src/series.mjs'
import {Vault} from '../src/vault.mjs'

test('ADS cash omissions use issuer amounts on all three identified ex-dates',()=>{
  for(const [id,date,div] of [['TSM','2025-06-12',.780305],['TSM','2025-09-16',.821965],['BABA','2025-06-12',2]]){
    const e=history(isoDay(d(date)-6))
    e.place(order(id,10))
    e.advance(d(date))
    assert.equal(e.quote(id).div,div)
    assert.equal(e.s.dividends,money(10*div*e.m.fx(d(date)-1)))
  }
})
test('STAR orders: 200 minimum, 1 increment after that, special IPO band',()=>{
  const code='688256',a=U[code]
  const e=history('2020-07-17')
  assert.equal(e.quote(code),undefined)
  e.advance(d('2020-07-20'))
  assert.ok(e.quote(code).noBand)
  assert.equal(e.m.quote(code,d('2020-07-24')).noBand,true)
  assert.ok(!e.m.quote(code,d('2020-07-27')).noBand)
  assert.equal(cnBand(a,e.day),.2)
  assert.equal(e.estimate(code,3000),0)
  assert.throws(()=>e.place(order(code,199)),/200 股/)
  assert.throws(()=>e.place(order(code,50001)),/最多/)
  e.place(order(code,201));e.step()
  assert.equal(e.avail(code),201)
  e.place(order(code,200,{side:'sell'}));e.step()
  assert.equal(e.avail(code),1)
  e.place(order(code,1,{side:'sell'}));e.step()
  assert.equal(e.avail(code),0)
})
test('ETF precision and pricing are independent of stock / crypto rules',()=>{
  const a=U['510300'],day=d('2024-04-10')
  const e=history()
  assert.equal(e.m.universe.filter(x=>x.fund).length,10)
  assert.equal(tick(4.653321,a),4.653)
  const b={t:day,o:4.653,h:4.78,l:4.6,c:4.756,v:1000,ref:4.62}
  assert.equal(execution(a,b,order(a.id,100),false).px,4.653)
  assert.equal(execution(a,b,order(a.id,100)).px,4.654)
  const fee=quoteCost(a,'sell',10000,4.653,1,day)
  assert.equal(fee.transfer,0);assert.equal(fee.stamp,0)
  assert.equal(fee.broker,11.63)
  assert.equal(cnBand(U['588000'],day),.2)
  assert.equal(cnBand(U['159915'],day),.2)
  assert.equal(cnBand(U['510500'],day),.1)
  assert.throws(()=>e.place(order(a.id,51)),/100 份/)
  assert.equal(e.place(order(a.id,100,{kind:'limit',price:3.401})).price,3.401)
})
test('ETF share conversion changes units, pays stub and preserves economic value',()=>{
  const code='510500',e=history('2022-08-25')
  e.place(order(code,1000));e.advance(d('2022-08-26'))
  const prev=e.equity()
  e.advance(d('2022-08-29'))
  const a=e.s.logs.at(-1)
  assert.equal(a.type,'action');assert.equal(a.split,1.14539);assert.equal(e.avail(code),1145)
  assert.ok(a.stub>0&&a.stub<5)
  assert.ok(Math.abs(prev-e.equity())<15)
  const q=seriesAt(e.m,code,e.day)
  assert.ok(Math.abs(q.at(-2).c-q.at(-1).c)<.02)
  e.place(order(code,1145,{side:'sell'}));e.step()
  assert.equal(e.summary().net,e.summary().result[0].pnl)
})
test('all combinations of selectable markets return finite historical and projected baselines',()=>{
  for(let i=1;i<8;i++){
    const areas=KEYS.filter((k,j)=>i&(1<<j))
    const projected=future(i,82,{areas})
    const replay=history('2020-01-01','2020-03-02',areas)
    for(const e of [replay,projected]){
      assert.equal(e.latest[2],e.cfg.initial)
      for(const area of areas)assert.ok(e.m.active(e.day).some(a=>a.area===area))
      e.advance(e.cfg.end)
      assert.ok(e.s.done)
      assert.ok(e.s.curve.every(([t,v,b])=>v===e.cfg.initial&&Number.isFinite(b)&&b>0))
      assert.deepEqual(e.s,reload(e).s)
    }
  }
})
test('separate slots, conflict avoidance, fallback if local storage is unavailable',()=>{
  const data=new Map()
  const storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}
  const a=new Vault(storage),b=new Vault(storage)
  const e=history(),f=future()
  a.select(a.spare());assert.equal(a.save(e,{}),true)
  a.select(a.spare());assert.equal(a.save(f,{}),true)
  assert.equal(a.spare(),3)
  assert.equal(a.getSlot(2).state.cfg.mode,'future')
  a.select(1);b.select(1)
  e.step();assert.ok(a.save(e,{}))
  assert.equal(b.save(f,{}),false)
  assert.equal(b.conflict,true)
  assert.equal(a.getSlot(1).state.day,e.day)
  const x=new Vault(null)
  x.select(1)
  assert.equal(x.save(e,{}),false)
  assert.equal(x.last().state.day,e.day)
  assert.equal(x.unsaved,true)
})
