import {strict as assert}from 'node:assert'
import {loadWorld}from '../tools/world.mjs'
import {Geo,level}from '../src/geo.js'
import {schoolXY,axes}from '../src/college.js'
import {Navigator}from '../src/navigation.js'
import {Pilot,landing}from '../src/pilot.js'
import {Directory}from '../src/directory.js'
import {destinations}from '../src/journeys.js'
import {trackPoint}from '../src/field.js'
const g=new Geo(loadWorld()),sites=destinations(g),nav=new Navigator(g),dir=new Directory(g,sites),p=new Pilot(g)
let n=0,k=0,overlap=0
for(const r of g.routes)if(r.rule&16384){
  n++
  for(let i=0;i<=Math.ceil(r.path.len*4);i++){
    const q=r.path.at(i*.25)
    // The passage at Tiemenguan crosses the motor lanes one storey up.
    // Query the floor the pedestrian actually occupies on this segment.
    const y=r.gate?r.roadY(i*.25,q.x,q.z):null
    const s=g.surface(q.x,q.z,-1,y,0)
    if(r.gate)assert.ok(Math.abs(s.y-y)<.38,'missing gate floor '+r.sid)
    assert.ok(!s.wet)
    const hit=g.collision(q.x,q.z,r.k>=6?.32:1.05,s.y)
    assert.ok(!hit,'passage '+[r.sid,r.name,q.x,q.z,hit?.osm])
    k++
  }
}
assert.ok(n>=114)
for(const a of axes)for(const dir of [1,-1]){
  let v=dir===1?-54:24
  p.reset(0,landing(g,...schoolXY(a,v)))
  for(let i=0;i<780;i++){
    v+=dir*.1
    let [x,z]=schoolXY(a,v)
    const y=p.y
    p.slide(x-p.x,z-p.z)
    assert.ok(Math.abs(p.y-y)<.284,'abrupt step at '+[a,v])
    assert.ok(Math.hypot(p.x-x,p.z-z)<.001,'walk through portals '+[a,v])
  }
}
const start=sites.find(s=>s.name==='武大老斋舍'),end=sites.find(s=>s.name==='武大老图书馆')
const trail=nav.find(start.dest,end.dest,true)
assert.ok(trail.len<71&&trail.steps.some(q=>q.r.sid===1382747095))
for(const id of [20364267,16252941]){
  const t=g.trackById.get(id)
  assert.equal(t.lanes,8)
  for(let i=0;i<=830;i++){
    let q=trackPoint(t,i*.5,1)
    assert.ok(Math.abs(q.y-g.surface(q.x,q.z).y)<.244)
    if(g.collision(q.x,q.z,.32,q.y))overlap++
  }
}
console.log(n,'passages',k,'samples.',axes.length,'arches both directions, central route',trail.len,'m. Two inner tracks, blockers',overlap,'of 1662.')
assert.equal(overlap,0)
