import assert from 'node:assert/strict'
import { loadWorld } from '../tools/world.mjs'
import { Geo, distance } from '../src/geo.js'
import { Directory } from '../src/directory.js'
import { destinations } from '../src/journeys.js'
import { Pilot } from '../src/pilot.js'
import { Navigator } from '../src/navigation.js'
import { RailNetwork,railPoint } from '../src/rail.js'
import { MetroRide } from '../src/metro-ride.js'
const g=new Geo(loadWorld()), dir=new Directory(g,destinations(g)),nav=new Navigator(g),p=new Pilot(g)
const rail=new RailNetwork(g,dir,nav),site=name=>rail.stops.get(name)?.site||dir.search(name)[0]
assert.equal(rail.stops.size,210)
assert.equal(rail.lines.length,13)
assert.equal(rail.nodes.length,260)
assert.equal(rail.nodes.filter(v=>v.sky).length,28)
const seen=new Set([rail.nodes[0]])
for(let a of seen)for(let e of a.links)seen.add(e.to)
assert.equal(seen.size,rail.nodes.length)
let journeys=0,meters=0,stops=0,spans=0,exitCount=0,n=0,worst=0
const idle={forward:0,side:0,lx:0,ly:0}
for(const station of rail.stops.values()){
  for(const e of station.exits){
    exitCount++
    assert.ok(rail.identify(e)===station)
  }
  const gate=dir.resolve(station.site).dest
  assert.ok(!g.wet(gate.x,gate.z)&&!g.collision(gate.x,gate.z,.25,gate.y),station.name)
}
for(const l of rail.lines){
  for(const node of l.list){
    for(const e of node.links.filter(e=>!e.change)){
      assert.ok(e.len>335&&e.len<6000,[node.name,e.to.name,e.len])
      const reverse=e.to.links.find(r=>r.to===node)
      assert.ok(reverse&&e.dir===-reverse.dir&&Math.abs(e.len-reverse.len)<.05)
      spans++
    }
  }
  for(const sign of [1,-1]){
    const start=sign>0?l.list[0]:l.list.at(-1)
    const q=rail.service(start,sign)
    assert.ok(Math.abs(q.legs[0].path.len-q.metres)<.15,l.n+' length')
    if(l.ring){
      assert.equal(q.stops,37)
      assert.ok(q.metres>59000&&q.metres<60500)
      assert.equal(q.legs[0].from.id,q.legs[0].to.id)
      assert.equal(l.inner,-1)
    }
    const ride=new MetroRide(p,q)
    ride.rate=16
    let prev=ride.at,age=0
    while(!ride.last&&age++<60000){
      ride.tick(1/30,p,idle)
      const here=ride.at
      worst=Math.max(worst,distance(here,prev))
      assert.ok(distance(prev,here)<21.6,l.n+' continuity '+ride.index)
      assert.ok(Number.isFinite(here.y)&&g.inside(here.x,here.z))
      assert.ok([p.x,p.y,p.z,p.yaw,p.focus].every(Number.isFinite))
      prev=here
      n++
    }
    assert.equal(ride.index,q.stops)
    assert.ok(distance(p,q.legs[0].to)<2.2,l.n+' terminal')
    stops+=ride.index;journeys++;meters+=q.metres
  }
}
assert.equal(exitCount,268)
assert.equal(spans,stops)
for(const [a,b] of [['武汉大学牌坊','黄鹤楼'],['街道口','南湖'],['丹水池','钢都花园'],['武汉站西广场','王家湾'],['汉口火车站','汉钢'],['光谷广场','武汉站西广场'],['百步亭','新荣']]){
  if(!site(a))continue
  const q=rail.plan(site(a),site(b),true)
  assert.ok(q?.legs?.length,a+'-'+b)
  if(a==='武汉大学牌坊')assert.deepEqual(q.legs.map(e=>e.line.n),[2,5])
  if(a==='丹水池')assert.equal(q.stops,2)
  if(a==='汉口火车站')assert.ok(q.steps[0].outside)
  const u=new MetroRide(p,q)
  let progress=0
  while(!u.end&&progress++<60)u.goNext()
  assert.ok(u.end)
  console.log(a,b,q.steps.map(e=>e.change?(e.outside?'出站':'换'):[e.line.n,e.from.name,e.to.name].join('·')).join(' '))
}
console.log({journeys,meters,stops,spans,exitCount,n,worst})
