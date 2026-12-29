import {strict as assert}from 'node:assert'
import {loadWorld}from '../tools/world.mjs'
import {Geo,level}from '../src/geo.js'
import {fieldDistance,trackPoint}from '../src/field.js'
const g=new Geo(loadWorld())
const height=(x,z)=>{
  const X=Math.floor(x/8)*8,Z=Math.floor(z/8)*8,u=(x-X)/8,v=(z-Z)/8
  return (1-Math.max(u,v))*level(X,Z)+Math.min(u,v)*level(X+8,Z+8)
   +Math.max(0,u-v)*level(X+8,Z)+Math.max(0,v-u)*level(X,Z+8)
}
const issues=[]
let count=0,n=0,elev=0,lanes=0
for(let p of g.courts){
  if(!p.track&&g.collision(p.x,p.z,.44))continue
  count++
  if(p.y>3.805)elev++
  let err=0,where=[]
  for(let a=-6;a<=6;a++)for(let b=-9;b<=9;b++){
    const [x,z]=p.at(a*p.w/12,b*p.l/18)
    if(p.track&&fieldDistance(p,x,z)>.001)continue
    const d=Math.max(Math.abs(height(x,z)-p.y),Math.abs(level(x,z)-p.y))
    if(d>err){err=d;where=[x.toFixed(1),z.toFixed(1)]}
    n++
  }
  if(err>.09)issues.push([err,p.id,p.kind,where])
  if(p.track){
    for(let lane=0;lane<p.lanes;lane++){
      for(let s=-8;s<600;s+=7.5){
        const q=trackPoint(p,s,lane)
        assert(Math.abs(fieldDistance(p,q.x,q.z)+(p.lanes-lane-.5)*p.width)<1e-7)
        lanes++
      }
    }
  }
}
console.log({count,elev,n,lanes,issues:issues.length,worst:issues.sort((a,b)=>b[0]-a[0]).slice(0,6)})
assert.equal(issues.length,0)
