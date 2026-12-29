import {strict as assert}from 'node:assert'
import {loadWorld}from '../tools/world.mjs'
import {Geo,distance,level}from '../src/geo.js'
import {destinations,journeys}from '../src/journeys.js'
import {nearPort,onPier}from '../src/ports.js'
import {Pilot,safeWater}from '../src/pilot.js'
const g=new Geo(loadWorld()),sites=destinations(g),tours=journeys(g).filter(t=>t.liner),p=new Pilot(g)
const bad=[]
let n=0,samples=0
for(let port of g.ports){
  const spot=sites.find(q=>q.name===port.name)
  assert(spot&&distance(spot.dest,port.dest)<2,port.name+' '+JSON.stringify(spot?.dest))
  assert.equal(nearPort(g,spot.dest.x,spot.dest.z,22)?.port,port)
  if(port.partner!=null)assert(tours.find(t=>t.liner.from===port.i&&t.liner.to===port.partner))
  let high=0,last=null,wet=0,collide=0
  for(let v=-15;v<port.L+5;v+=.24){
    let {x,z}=port.point(0,v)
    const h=g.surface(x,z,-1,last,0)
    if(last!=null)high=Math.max(high,Math.abs(h.y-last))
    last=h.y
    if(h.wet)wet++
    if(g.collision(x,z,.38,h.y))collide++
    samples++
  }
  if(high>.42||wet||collide)bad.push([port.name,'access',high,wet,collide])
  for(let u=-port.W+.1;u<port.W;u+=.51)for(let v=-4.8;v<=4.89;v+=1.206){
    const {x,z}=port.point(u,v+port.L)
    assert.equal(onPier(g,x,z)?.port,port,port.name+' platform')
    if(!g.wet(x,z))wet++
  }
  if(wet)bad.push([port.name,'grounded',wet])
}
for(let trip of tours){
  const a=g.ports[trip.liner.from],b=g.ports[trip.liner.to]
  assert.equal(trip.end,b.name)
  const back=tours.find(q=>q.liner.to===a.i&&q.liner.from===b.i)
  assert(back)
  let hit=0
  for(let s=0;s<=trip.len;s+=1.6){
    const q=trip.at(s),r=back.at(back.len-s)
    assert(distance(q,r)<.001)
    assert(g.wet(q.x,q.z)&&g.shore(q.x,q.z,15)>11)
    for(let u of [-4.93,0,4.93])for(let v of [-19,0,19]){
      const x=q.x+u*Math.cos(q.yaw)-v*Math.sin(q.yaw),z=q.z+u*Math.sin(q.yaw)+v*Math.cos(q.yaw)
      if(!g.wet(x,z)||onPier(g,x,z))hit++
    }
    n++
  }
  if(hit)bad.push([trip.name,'overlap',hit])
}
console.log({ports:g.ports.length,tours:tours.length,samples,n,bad})
assert.equal(bad.length,0)
