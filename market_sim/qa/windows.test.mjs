import test from 'node:test'
import assert from 'node:assert/strict'
import {history,future,tape} from './context.mjs'
import {WINDOWS} from '../src/episodes.mjs'
import {marketMin} from '../src/exchange.mjs'
import {isoDay,dayOf as d,KEYS} from '../src/universe.mjs'
import {seriesAt} from '../src/series.mjs'

test('the warm-up preserves all playable dates and prices without an artificial rights gap',()=>{
  const e=history('2020-01-01','2020-06-30')
  assert.equal(isoDay(tape.first),'2019-01-02')
  const all=Object.values(tape.bars).flat()
  assert.equal(all.filter(x=>x.t>=marketMin).length,234932)
  assert.equal(all.filter(x=>x.t>=marketMin&&(x.div||x.split!==1)).length,1318)
  assert.equal(all.filter(x=>x.rights).length,2)
  for(const id of ['002466','601012']){
    const series=tape.bars[id],i=series.findIndex(x=>x.rights),o=series[i]
    assert.ok(o.t<marketMin)
    assert.equal(o.ref,(series[i-1].c+o.rights*o.subscription)/(1+o.rights))
    assert.ok(Math.abs(o.change)<.101)
    assert.equal(seriesAt(e.m,id,e.day).flatMap(b=>b.actions).find(b=>b.t===o.t).rights,o.rights)
  }
  for(const id of ['002594','601012','AAPL','QQQ','ETH']){
    const visible=seriesAt(e.m,id,e.day)
    assert.ok(visible.length>200)
    assert.ok(visible.at(-1).ma.every(v=>v>0))
    assert.ok(visible.every(x=>x.t<=e.day))
  }
  assert.equal(e.quote('COIN'),undefined)
  assert.equal(e.quote('SOL'),undefined)
  assert.throws(()=>history('2019-12-31'))
})
test('each curated span supports independent play in every market',()=>{
  assert.equal(WINDOWS.length,8)
  for(const w of WINDOWS){
    assert.ok(w.start>=marketMin&&w.end<=tape.last&&w.start<w.end)
    for(const k of KEYS){
      const e=history(isoDay(w.start),isoDay(w.end),[k])
      e.step()
      assert.ok(e.day>w.start&&e.day<w.end)
      assert.ok(e.m.active(e.day).length>5)
      assert.equal(e.latest[1],e.cfg.initial)
    }
  }
  assert.equal(tape.bars['002594'].find(x=>x.t===d('2025-07-29')).split,3)
})
test('a fixed simulated path is independent of market selection, player trades and step size',()=>{
  const play=future(0,160,{scene:'storm'})
  play.addPlan('AAPL',4400,'week')
  play.advance(play.cfg.end)
  assert.ok(play.owned.length)
  for(const k of KEYS){
    const other=future(0,160,{scene:'storm',areas:[k]})
    while(other.trading)other.step()
    assert.deepEqual(other.m.rates,play.m.rates)
    for(const a of other.m.universe)
      assert.deepEqual(other.m.rows[a.id].slice(-160),play.m.rows[a.id].slice(-160))
    for(const [day,event]of Object.entries(other.m.news)){
      assert.ok(other.m.open(k,+day))
      assert.deepEqual(event,play.m.news[day])
    }
  }
})
