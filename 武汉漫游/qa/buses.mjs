import assert from 'node:assert/strict'
import { loadWorld } from '../tools/world.mjs'
import { Geo, distance } from '../src/geo.js'
import { Directory } from '../src/directory.js'
import { destinations } from '../src/journeys.js'
import { Pilot } from '../src/pilot.js'
import { Navigator } from '../src/navigation.js'
import { BusNetwork } from '../src/bus-network.js'
import { BusRide } from '../src/bus-ride.js'
const g=new Geo(loadWorld()), dir=new Directory(g,destinations(g)),nav=new Navigator(g),p=new Pilot(g)
const net=new BusNetwork(g,dir,nav),site=name=>dir.all.find(v=>v.name===name)
assert.equal(net.services.size,89)
assert.equal(net.lines.length,174)
const idle={forward:0,side:0,lx:0,ly:0}
let trips=0,dist=0,worst=0,highest=0,largest=0,lights=0,stops=0,frames=0
for(const [f,t,refs] of [['武汉大学牌坊','黄鹤楼','413'],['江汉关','武汉大学牌坊','503,413'],['黄鹤楼','武汉大学牌坊','413']]){
 const trip=net.plan(site(f),site(t))
 assert.equal(trip.legs.map(l=>l.line.ref).join(','),refs)
 assert.ok(trip.entry.leg&&trip.exit.leg)
}
for(const l of net.lines){
 const trip=net.service(l)
 const r=new BusRide(net,trip)
 assert.ok(r.trip)
 r.enter(p,16)
 p.obeyLights=true
 const len=r.trip.len
 const cap=(len/2+420)*3
 let time=0,last=-1,px=0,py=0,pz=0
 let held=0
 while(!r.end&&time++<cap){
   if(r.index!==last){
     assert.ok(r.standing&&p.speed===0&&r.doors===1)
     assert.equal(r.index,last+1)
     last=r.index;stops++
     largest=Math.max(largest,distance(p,r.current))
     const cam=r.camera(p)
     assert.ok([cam[0].x,cam[0].y,cam[1].x,cam[1].z].every(Number.isFinite))
   }
   px=p.x;py=p.y;pz=p.z
   if(p.braking&&p.speed===0&&!r.standing){
     if(!held)lights++
     held++
     assert.ok(held<275,'red too long '+l.id+' '+p.progress)
   }else held=0
   p.update(1/24,idle)
   worst=Math.max(worst,Math.hypot(p.x-px,p.z-pz))
   highest=Math.max(highest,Math.abs(p.y-py))
   assert.ok([p.x,p.y,p.z,p.yaw,p.progress,p.speed].every(Number.isFinite))
   assert.ok(p.progress<=len+.1&&p.speed<14)
   frames++
 }
 assert.equal(r.index,trip.count,'terminal '+l.name+' '+p.progress)
 assert.equal(r.current.name,l.last)
 assert.ok(p.speed===0&&r.doors===1)
 assert.ok(Math.abs(len-p.progress)<.01)
 dist+=len
 if(++trips%40===0)console.log(trips,frames)
}
console.log({trips,stops:stops+trips,frames,dist,worst,highest,largest,lights})
assert.ok(lights>140)
assert.ok(worst<9.35)
assert.ok(largest<46)
