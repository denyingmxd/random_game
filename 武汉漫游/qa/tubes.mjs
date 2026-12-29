import assert from 'node:assert/strict'
import { loadWorld } from '../tools/world.mjs'
import { Geo, level } from '../src/geo.js'
const g = new Geo(loadWorld())
import {Pilot} from '../src/pilot.js'
import {laneCount,distance} from '../src/geo.js'
import {journeys} from '../src/journeys.js'
let u=new Pilot(g), lanes=0, sweeps=0, samples=0, trouble=[], driving=[], jump=[]
const tubes=g.routes.filter(r=>r.tube)
for (let r of tubes) {
 const n=laneCount(r)
 for (let j=0; j<n; j++) {
  const off=((j+.5)/n-.5)*r.w
  let a=r.path.at(0,off)
  u.reset(1,{...a,y:r.roadY(0,a.x,a.z)})
  lanes++
  for(let s=.61;s<r.path.len;s+=.61) {
    let q=r.path.at(s,off), y=r.roadY(s,q.x,q.z)
    samples++
    if(!u.slide(q.x-u.x,q.z-u.z)||distance(q,u)>.02||Math.abs(y-u.y)>1.2) {
      trouble.push([r.sid,j,Math.round(s),+y.toFixed(2),+u.y.toFixed(2)])
      break
    }
  }
 }
}
const input={forward:1,side:0,rise:0,brake:false,shift:false,lx:0,ly:0}
for (const t of journeys(g).filter(t=>t.tubeTrip)){
 const q=t.at(0)
 u.reset(1,q);u.assist=true
 let last=0, maxDrift=0, speed=0
 for(let i=0;i<36000;i++){
   u.update(1/60,input)
   if(i%5)continue
   let p=t.path.nearest(u.x,u.z)
   maxDrift=Math.max(maxDrift,p.d)
   last=p.s
   if(p.d>7||last>t.len-6||u.speed<1&&i>100)break
   speed=Math.max(speed,u.speed)
 }
 driving.push([t.name,Math.round(last),Math.round(t.len),+maxDrift.toFixed(2),+speed.toFixed(1)])
 for(let s=.36;s<t.len;s+=.36){
   const q=t.at(s),a=t.at(s-.36)
   if(distance(q,a)>1||Math.abs(q.y-a.y)>.44){jump.push([t.name,+s.toFixed(1),+distance(a,q).toFixed(2),+(q.y-a.y).toFixed(2)]);break}
   sweeps++
 }
}
console.log(JSON.stringify({sweeps,samples,lanes,trouble,driving,jump}))

assert.ok(tubes.length>=104)
assert.equal(driving.length,4)
assert.ok(driving.every(([,progress,length])=>length-progress<8))
assert.deepEqual(jump,[])
assert.deepEqual(trouble,[])
assert.ok(lanes>=164 && samples>240000)
// An approach shared by an OSM surface way and a tunnel can have its
// grade break at the joint. Require an actual adjoining lane at its height.
const joined=(r,a,s)=>r.tubeGroup===7&&tubes.some(v=>v!==r&&v.tubeGroup===7&&
  [0,v.path.len].some(d=>distance(v.path.at(d),a)<.01&&Math.abs(r.rise(s)-v.rise(d))<.15))
let errs=[],controls=[],portals=[],wet=[],total=0;for(const r of g.routes.filter(r=>r.tube)){let q=r.path.at(0);u.reset(1,{...q,y:r.roadY(0,q.x,q.z)});let max=0,m=0,check;for(let s=.54;s<r.path.len;s+=.54){let a=r.path.at(s),y=r.roadY(s,a.x,a.z);let f=g.surface(a.x,a.z,-1,y,1);if((Math.abs(f.y-y)>.45||!f.way?.tube)&&y<2.6)m++;let step=u.slide(a.x-u.x,a.z-u.z);if(!step||Math.hypot(a.x-u.x,a.z-u.z)>.22||Math.abs(y-u.y)>1.4){errs.push([r.sid,Math.round(s),Math.round(a.x),Math.round(a.z),+y.toFixed(1),+u.y.toFixed(1),f.way?.sid,step]);break} if(g.wet(a.x,a.z)&&y>-5.65&&!wet.includes(r.sid))wet.push(r.sid);max=Math.max(max,Math.abs(r.roadY(s+.4,a.x,a.z)-r.roadY(s,a.x,a.z))/.4);total++;}
if(m)controls.push([r.sid,m]);for(let s of [0,r.path.len])if(r.openCut(s)){let a=r.path.at(s);if(Math.abs(r.roadY(s,a.x,a.z)-level(a.x,a.z))>.31&&!joined(r,a,s))portals.push([r.sid,s,a.x,a.z,r.roadY(s,a.x,a.z)])}}
console.log(JSON.stringify({total,errs,controls,portals,wet}))

assert.deepEqual(errs,[])
assert.deepEqual(controls,[])
assert.deepEqual(portals,[])
assert.deepEqual(wet,[])
const lower=tubes.find(t=>t.sid===978034078), upper=tubes.find(t=>t.sid===978034079)
for(let s=0;s<lower.path.len;s+=1.4){
 const v=lower.path.at(s)
 const q=upper.path.nearest(v.x,v.z)
 if(q.d<(lower.w+upper.w)/2)assert.ok(upper.rise(q.s)-lower.rise(s)>5.52,'stacked clearance at '+s)
}
