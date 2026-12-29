import assert from 'node:assert/strict'
import {loadWorld} from '../tools/world.mjs'
import {Geo,distance,level}from '../src/geo.js'
import {Pilot}from '../src/pilot.js'
import {Navigator}from '../src/navigation.js'
import {bicycle,dismount,rideAlong}from '../src/cycling.js'
import {destinations,journeys}from '../src/journeys.js'
const g=new Geo(loadWorld()),p=new Pilot(g),nav=new Navigator(g),sites=destinations(g),tours=journeys(g)
const get=name=>sites.find(t=>t.name===name)
const idle={forward:0,side:0,brake:false,rise:0,shift:false,lx:0,ly:0}
const roads=Object.values(g.data.cycles)
assert.ok(roads.filter(c=>c&64).length>450)
assert.ok(dismount({cycle:4}))
assert.ok(!dismount({cycle:8,f:1},true))
assert.ok(dismount({f:1},true))
assert.ok(dismount({cycle:32},false))
const trips=tours.filter(t=>t.bike)
assert.equal(trips.length,4)
let samples=0,total=0
for(const t of trips){
  total+=t.len
  for(let s=0;s<t.len;s+=.38){
    const q=t.at(s),f=g.surface(q.x,q.z,q.bridge,q.y,0)
    assert.ok(!f.wet&&!g.collision(q.x,q.z,.39,q.y),t.name+' frame '+s)
    assert.ok(Math.abs(f.y-q.y)<.32,t.name+' height '+s)
    assert.ok(Math.abs(q.y-t.at(s+.38).y)<.34,t.name+' jump '+s)
    samples++
  }
  p.route(t)
  p.rate=4
  assert.ok(p.bike&&p.config===bicycle)
  let frames=0
  while(p.tour&&frames++<18000){
    p.update(1/21,idle)
    if(frames%42===0){
      const [eye,look]=p.camera()
      assert.ok([eye.x,eye.y,eye.z,look.x,look.y,look.z,p.bike.spin].every(Number.isFinite))
    }
  }
  assert.equal(p.tour,null)
  assert.ok(p.bike.distance>t.len-.45)
  assert.ok(distance(t.at(t.len),p)<.1)
}
assert.ok(total>13300)
p.route(trips[1],510)
p.update(.03,{...idle,forward:1})
assert.equal(p.tour,null)
const before={x:p.x,z:p.z}
for(let i=0;i<90;i++)p.update(1/60,{...idle,forward:1,shift:true})
assert.ok(distance(before,p)>2.8)
for(let i=0;i<72;i++)p.update(1/60,{...idle,brake:true})
assert.equal(p.speed,0)
p.change(0)
assert.equal(p.bike,null)
assert.equal(p.mode,0)
const logs=[]
for(const mode of ['bike',true]){
  for(const [a,b] of [['武汉大学牌坊','黄鹤楼'],['黄鹤楼','武汉大学牌坊'],['南湖湖畔','武汉大学牌坊'],['晴川阁','黄鹤楼']]){
    const from=get(a),to=get(b),r=nav.find(from,to,mode),trip=rideAlong(g,r,to.name,'',mode===true)
    assert.ok(r?.len>1000)
    logs.push([mode,a,b,Math.round(r.len),Math.round(r.push),!!trip])
    if(a==='武汉大学牌坊'&&b==='黄鹤楼'){
      assert.ok(r.fromGap<1&&trip)
      if(mode==='bike')assert.ok(r.push>=43)
    }
  }
}
assert.ok(tours.find(q=>q.name.includes('过铁门关')))
for(let id of [243164211,243164213]){
  const r=g.routes.find(v=>v.sid===id)
  assert.ok(Math.abs(r.path.len-r.entrySpan*2-596)<.1)
  const lengths=(id===243164211?[1572116352,243164215]:[243164212,243164210]).map(i=>g.routes.find(v=>v.sid===i).apron[0]/10)
  assert.ok(Math.abs(r.path.len+lengths[0]+lengths[1]-825)<.17)
}
console.log({samples,total,logs})
