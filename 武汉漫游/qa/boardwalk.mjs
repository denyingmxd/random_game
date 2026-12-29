import {strict as assert}from 'node:assert'
import {loadWorld}from '../tools/world.mjs'
import {Geo}from '../src/geo.js'
import {safeWater,Pilot}from '../src/pilot.js'
import {lingWay}from '../src/ling.js'
import {journeys,destinations}from '../src/journeys.js'
import {Navigator}from '../src/navigation.js'
import {Directory}from '../src/directory.js'
const g=new Geo(loadWorld()), trips=journeys(g),dest=destinations(g),nav=new Navigator(g),dir=new Directory(g,dest)
const route=trips.find(t=>t.name==='凌波门看日出')
const guest=new Pilot(g)
let metres=0,n=0,maxStep=0
for(const r of [...g.routes.filter(r=>lingWay(r.sid)),route]){
  let last
  for(let i=0;i<=Math.ceil(r.path.len*10);i++){
    const {x,z}=r.path.at(i*.1),f=g.surface(x,z,-1,last,0)
    assert.ok(!f.wet,'unexpected water '+[r.sid,x,z])
    assert.ok(!g.collision(x,z,.32,f.y),'path blocked '+[r.sid,x,z])
    if(f.y<1)assert.ok(!safeWater(g,x,z,.52),'boat on boardwalk')
    if(last!=null)maxStep=Math.max(maxStep,Math.abs(last-f.y))
    last=f.y;n++
  }
  metres+=r.path.len
}
assert.ok(maxStep<.335)
assert.ok(g.wet(7263,430)&&g.surface(7263,430).wet&&safeWater(g,7263,430,2.05))
assert.ok(g.wet(7316,449)&&g.surface(7316,449).wet&&safeWater(g,7316,449,2))
guest.reset(0,route.at(0))
for(let s=.1;s<route.len;s+=.1){
  const q=route.at(s)
  guest.slide(q.x-guest.x,q.z-guest.z)
  assert.ok(Math.hypot(guest.x-q.x,guest.z-q.z)<.04,'walk failed at '+s)
}
assert.ok(guest.y<1)
const campus=dir.resolve(dir.search('武大凌波门')[0]),stop=dir.resolve(dir.search('凌波门栈桥')[0])
const trail=nav.find(campus.dest,stop.dest,true)
console.log(n,'samples',Math.round(metres),'m, worst step',maxStep.toFixed(3),'m',trail?.len,trail?.path.p.slice(-10))
assert.ok(trail&&trail.len<400)
const air=dest.find(q=>q.name==='东湖彩旦')
guest.reset(0,air.dest)
assert.ok(guest.observe(air.tower))
let last=guest.y
for(let i=0;i<960;i++){
  guest.update(1/60,{forward:0,side:0,lx:0,ly:0,rise:0})
  assert.ok(guest.y>=last&&guest.y-last<.301)
  last=guest.y
}
assert.equal(guest.y,154.45)
assert.ok(guest.observe())
assert.equal(guest.x,air.dest.x)
assert.equal(guest.y,air.dest.y)
let samples=0
for(const q of g.mooring.parts){
  let y
  for(let j=0;j<q.l;j+=.15){
    const x=q.x+j*q.dx,z=q.z+j*q.dz,f=g.surface(x,z)
    assert.ok(!f.wet&&f.marina)
    assert.ok(!safeWater(g,x,z,3.5))
    assert.ok(!g.collision(x,z,.28,f.y),'obstructed '+[x,z])
    if(y!=null)assert.ok(Math.abs(y-f.y)<.31)
    y=f.y
    samples++
  }
}
console.log('Marina legs',g.mooring.parts.length,samples,'steps, static craft',g.mooring.craft.length)
