// Benchmark independently selected neighbourhood links in both modes.
// A route without auto-play is reported separately from a blocked route.
import assert from 'node:assert/strict'
import {loadWorld} from '../tools/world.mjs'
import {Geo,distance} from '../src/geo.js'
import {Navigator} from '../src/navigation.js'
import {scenicWalk} from '../src/cycling.js'
import {destinations} from '../src/journeys.js'
const g=new Geo(loadWorld()),nav=new Navigator(g),list=destinations(g).filter(t=>!t.mode&&t.dest)
const rank=Number(process.argv[2]||3)
const tally={count:0,links:0,automatic:0,manual:0,samples:0,metres:0,largest:0}
let faults=[],manual=[]
for(const a of list){
  const b=list.filter(v=>v!==a).sort((p,q)=>distance(a,p)-distance(a,q))[rank-1]
  for(let mode of [true,'bike']){
    tally.count++
    const {route,ride}=scenicWalk(g,nav,a,b,mode)
    if(route)tally.links++
    const pair=[a.name,b.name,mode]
    if(!ride){
      manual.push(pair)
      tally.manual++;continue
    }
    tally.automatic++
    tally.metres+=Math.round(ride.len)
    let last=ride.at(0)
    const n=Math.ceil(ride.len/.277)
    for(let j=1;j<=n;j++){
      const s=j*ride.len/n,q=ride.at(s)
      const f=g.surface(q.x,q.z,q.bridge,q.y,0)
      const b=q.bridge<0&&g.collision(q.x,q.z,mode===true?.32:.422,q.y)
      const step=Math.abs(last.y-q.y)
      if(!Number.isFinite(q.yaw+q.y)||f.wet||step>.841||b||distance(last,q)>.528||Math.abs(f.y-q.y)>.72){
        faults.push([...pair,Math.round(s),q.x,q.z,q.y,f.y,step,b?.osm,b?.cx,f.wet])
        break
      }
      tally.largest=Math.max(tally.largest,step)
      tally.samples++;last=q
    }
  }
}
console.log('Neighbour rank',rank,tally,'manual examples',JSON.stringify(manual.slice(0,8)),'issues',JSON.stringify(faults.slice(0,11)))
assert.equal(faults.length,0)
assert.ok(tally.automatic>=.88*tally.count)
