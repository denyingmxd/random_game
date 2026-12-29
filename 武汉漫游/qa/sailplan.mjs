import { strict as assert } from 'node:assert'
import { loadWorld } from '../tools/world.mjs'
import { Geo, distance } from '../src/geo.js'
import { Navigator } from '../src/navigation.js'
import { Directory } from '../src/directory.js'
import { destinations, journeys } from '../src/journeys.js'
import { samples, waterways, planSail } from '../src/water-trip.js'
const g = new Geo(loadWorld()), sites = destinations(g)
const nav = new Navigator(g), dir = new Directory(g,sites), choices = waterways(g,journeys(g),sites)
const byName = name => sites.find(v=>v.name===name)
const plan = (a,b,pick) => planSail(g,nav,dir,choices,a,b,pick)
assert.equal(choices.length,12)
assert.equal(choices.filter(v=>v.lines.length===2).length,2)
for(const c of choices){
  const q=plan(c.entry,c.exit,c.id)
  assert.equal(q.line?.id,c.id)
  assert.ok(!q.before&&!q.after)
  for(let i=1;i<c.lines.length;i++)assert.equal(c.lines[i-1].b,c.lines[i].a)
}
let count=0,steps=0
for(const pair of samples){
  for(const [a,b] of [pair,[...pair].reverse()]){
    const q=plan(byName(a),byName(b))
    assert.ok(q.sail,a+' → '+b)
    for(const [leg,port,incoming] of [[q.before,q.line.a,true],[q.after,q.line.b,false]]){
      if(!leg)continue
      count++
      assert.ok(leg.extended&&leg.ride)
      const at=d=>leg.ride.at(incoming?leg.ride.len-d:d)
      assert.ok(distance(at(0),port.point(0,port.L-1.1))<.1)
      for(let d=0;d<port.L;d+=.25){
        const p=at(d),s=g.surface(p.x,p.z,-1,p.y,0)
        assert.ok(!s.wet&&Math.abs(s.y-p.y)<.23,port.name+' height '+d)
        assert.ok(!g.collision(p.x,p.z,.32,s.y),port.name+' access '+d)
        steps++
      }
    }
    for(const v of q.alternatives)assert.equal(plan(byName(a),byName(b),v.id).line?.id,v.id)
  }
}
assert.ok(plan(byName('武汉大学牌坊'),byName('黄鹤楼')).error)
assert.ok(plan(byName('武汉关码头'),byName('武汉关码头')).error)
console.log(choices.length,'itineraries;',2*samples.length,'samples including reverse;',count,'approaches;',steps,'jetty positions checked')
