import test from 'node:test'
import assert from 'node:assert/strict'
import {history,tape,order} from './context.mjs'
import {seriesAt,lastReturn} from '../src/series.mjs'
import {dayOf as d,UNIVERSE} from '../src/universe.mjs'

test('partial weekly/monthly candles and all indicators ignore information beyond the cursor',()=>{
  const e=history('2024-01-03'),id='002594'
  const pre={rows:{[id]:tape.bars[id].filter(b=>b.t<=e.day)}}
  for(const freq of ['d','w','m']){
    const x=seriesAt(e.m,id,e.day,freq), y=seriesAt(pre,id,e.day,freq)
    assert.deepEqual(x,y)
    const b=x.at(-1)
    assert.equal(b.t,e.day)
    assert.ok(Math.abs(b.c-e.quote(id).c)<1e-8)
    if(freq!=='d'){
      assert.equal(b.from,d('2024-01-02'))
      assert.equal(b.v,e.quote(id).v+e.m.quote(id,e.day-1).v)
    }
  }
})
test('only a visible split changes prior nominal chart prices, never stored fills or raw history',()=>{
  const e=history('2024-06-06')
  e.place(order('NVDA',5));e.step()
  const before=seriesAt(e.m,'NVDA',e.day,'d',true,e.s.logs)
  const close=before.at(-1).c
  assert.ok(close>1100)
  assert.equal(before.at(-1).fills.length,1)
  e.advance(d('2024-06-10'))
  const after=seriesAt(e.m,'NVDA',e.day,'d',true,e.s.logs)
  const raw=seriesAt(e.m,'NVDA',e.day,'d',false,e.s.logs)
  assert.ok(Math.abs(after.at(-2).c*10-close)<1e-8)
  assert.equal(raw.at(-2).c,close)
  assert.equal(after.at(-1).actions[0].split,10)
  assert.equal(raw.at(-2).fills[0].px,before.at(-1).fills[0].px)
  assert.ok(Math.abs(lastReturn(e,UNIVERSE.NVDA,1))<.2)
})
test('monthly/weekly chart and technical studies stay finite through new listings',()=>{
  const e=history('2021-04-14')
  const ticker='COIN'
  assert.equal(seriesAt(e.m,ticker,e.day-1,'d').length,0)
  const first=seriesAt(e.m,ticker,e.day,'m')
  assert.equal(first.length,1)
  assert.equal(first[0].rsi,null)
  for(const tf of ['d','w','m']) {
    const arr=seriesAt(e.m,ticker,tape.last,tf)
    assert.ok(arr.slice(20).every(b=>b.rsi>=0&&b.rsi<=100&&b.ma.every(x=>x>0)&&Number.isFinite(b.hist)))
  }
})
