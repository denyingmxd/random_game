import assert from 'node:assert/strict'
import {loadWorld} from '../tools/world.mjs'
import {Geo, distance} from '../src/geo.js'
import {Pilot,landing} from '../src/pilot.js'
import {redView, top, pavement} from '../src/redwall.js'
import {destinations} from '../src/journeys.js'
const g=new Geo(loadWorld()), p=new Pilot(g)
const move=(s,forward=1)=>{
  for(let i=0;i<60*s;i++)p.update(1/60,{forward,side:0,lx:0,ly:0,brake:false,shift:false,rise:0})
  return p
}
const up=()=>assert.ok(Math.abs(p.y-top)<.08,[p.x,p.y,p.z])
const low=()=>assert.ok(Math.abs(p.y-pavement)<.08,[p.x,p.y,p.z])
p.reset(0,destinations(g).find(v=>v.name==='胭脂浮岛').dest)
move(25);up()
assert.ok(p.z>93&&p.z<94.24,'central stair and south wall')
move(23,-1);low()
p.reset(0,landing(g,682,19.6,Math.PI))
move(20,0);up()
p.reset(0,landing(g,680,31.5,0))
move(20,0);low()
p.reset(0,landing(g,649.4,28,0))
move(6.78);up()
p.reset(0,destinations(g).find(v=>v.name==='黄鹤楼红墙').dest)
assert.ok(p.observe())
const [eye,tar,fov]=p.camera()
assert.ok(fov<=27&&Math.abs(eye.x-675.8)<.01)
const obstacles=new Set()
for(let i=9;i<196;i++){
  const d=i/40,x=eye.x+d*(tar.x-eye.x),z=eye.z+d*(tar.z-eye.z),y=eye.y+d*(tar.y-eye.y)
  const b=g.collision(x,z,.05,y)
  if(b)obstacles.add(b.id)
}
console.log('window through to tower',eye,tar,obstacles)
assert.ok(!obstacles.size)
p.observe()
assert.ok(!p.lookout)
up()
console.log('OK walked up and down, both escalators, curved stairs, photo framing')
