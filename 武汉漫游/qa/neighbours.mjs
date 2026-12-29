// A deterministic, wider check than the 95 curated sights. This measures
// simulated access and graph coverage, not the accuracy of real entrances.
import assert from 'node:assert/strict'
import {loadWorld} from '../tools/world.mjs'
import {Geo,distance} from '../src/geo.js'
import {destinations} from '../src/journeys.js'
import {Directory} from '../src/directory.js'
import {Navigator} from '../src/navigation.js'
import {scenicWalk} from '../src/cycling.js'
import {roadTrip} from '../src/roadtrip.js'
const g=new Geo(loadWorld()),nav=new Navigator(g),sights=destinations(g),dir=new Directory(g,sights)
const start=['武汉大学牌坊','江汉关','晴川阁'].map(name=>sights.find(p=>p.name===name))
const categories=['社区','医疗','教育','公园','商业','餐饮','人文','地铁']
const report=[],issues=[]
for(const cat of categories){
  const group=dir.all.filter(p=>p.cat===cat&&p.osm&&!p.bridge).sort((a,b)=>a.z-b.z||a.x-b.x)
  assert.ok(group.length>=12)
  for(let i=0;i<12;i++){
    const p=start[i%3],q=dir.resolve(group[Math.floor(group.length*(i+.5)/12)])
    const drive=roadTrip(g,nav,p,q)
    const {route,ride}=scenicWalk(g,nav,p,q,true)
    const entry=Math.round(distance(q,q.dest))
    const fail=(mode,reason,at)=>issues.push([p.name,q.name,mode,reason,at])
    let gap=null
    if(ride){
      gap=distance(q.dest,ride.at(ride.len))
      let last=ride.at(0)
      const n=Math.ceil(ride.len/.76)
      for(let j=1;j<=n;j++){
        const v=ride.at(j*ride.len/n),s=g.surface(v.x,v.z,v.bridge,v.y,0)
        if(!Number.isFinite(v.x+v.y+v.z+v.yaw)||s.wet||Math.abs(s.y-v.y)>.79||
           Math.abs(last.y-v.y)>1.14||v.bridge<0&&g.collision(v.x,v.z,.31,v.y)){
          fail('walk','height or collision',[v.x,v.z]);break
        }
        last=v
      }
    }
    report.push({from:p.name,to:q.name,category:cat,car:!!drive,foot:!!route,auto:!!ride,close:gap!==null&&gap<=35,entry,gap})
  }
  console.log(cat,report.length)
}
const tally={count:report.length}
for(let k of ['car','foot','auto','close'])tally[k]=report.filter(r=>r[k]).length
console.log(JSON.stringify(tally))
console.log('Street rendezvous over 35 m from input mark',report.filter(r=>r.entry>35).length)
console.log('Needs manual guidance or a long approach',JSON.stringify(report.filter(r=>!r.car||!r.auto||!r.close).slice(0,12)))
console.log('Issues',JSON.stringify(issues.slice(0,8)))
assert.equal(issues.length,0)
