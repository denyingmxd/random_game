import assert from 'node:assert/strict'
import {loadWorld} from '../tools/world.mjs'
import {Geo} from '../src/geo.js'
import {Pilot} from '../src/pilot.js'
import {destinations} from '../src/journeys.js'
import {Navigator} from '../src/navigation.js'
import {roadTrip} from '../src/roadtrip.js'
import {driverLight,phase} from '../src/junctions.js'
const g=new Geo(loadWorld()),p=new Pilot(g),nav=new Navigator(g),sites=destinations(g)
const standby={forward:0,rise:0,side:0,brake:false,lx:0,ly:0,shift:false}
const t=roadTrip(g,nav,sites[11],sites[0])
const run=(s,dt,input=standby)=>{
  for(let i=0;i<Math.round(s/dt);i++)p.update(dt,input)
}
assert.ok(g.mappedCrossings>1400)
assert.equal(g.crossings.filter(x=>x.osm).length,g.sourceCrossings)
const names=t.lights.map(a=>a.mark.road)
console.log(g.mappedCrossings,g.sourceCrossings,g.crossings.length,g.crossings.filter(v=>v.signal).length,names)
for(const x of ['石牌岭路','宝通寺路','丁字桥路','中南路'])assert.ok(names.includes(x))
for(const l of t.lights){
  p.obeyLights=true
  for(const rate of [1,2,4,8]){
    p.route(t)
    p.rate=rate
    p.seek((l.at-29)/t.len)
    p.lightTime=36-l.mark.phase
    assert.equal(driverLight(g,p).mark,l.mark)
    run(7/rate,1/60)
    assert.ok(Math.abs(p.progress-l.at)<.022 && !p.speed,[l.mark.road,p.progress,l.at,rate,p.speed,p.lightTime])
    assert.equal(phase(p.lightTime,l.mark.phase).state,'red')
    run(6/rate,1/60)
    assert.ok(p.progress>l.at+1.5)
  }
  p.route(t)
  p.obeyLights=false
  p.lightTime=36-l.mark.phase
  p.seek((l.at-19)/t.len)
  run(5,1/40)
  assert.ok(p.progress>l.at)
}
p.route(t)
p.obeyLights=true
p.rate=4
run(420,1/50)
assert.equal(p.tour,null)
assert.ok(p.stopAt?.name==='黄鹤楼')
console.log('all controlled approaches stop and release. elevated junction clear.')
