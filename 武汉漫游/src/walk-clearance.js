// Half-metre quantisation can push a guide line right against a building
// corner. Keep the graph and the map intact. For short, shallow conflicts
// only, choose a free strip within the street and ease back to the line.
// Return null rather than jumping a wall, stair, bridge edge or channel.
import {abs, max, min, clamp, mix, sin, cos, PI} from './geo.js'
export function walkway(g,path,n,ds,heights,bridge,blocked,onFoot){
  const dx=new Float32Array(n+1),dz=new Float32Array(n+1)
  const radius=onFoot?.389:.466
  const clear=(i,x,z)=>{
    if(bridge[i]>=0)return false
    const y=heights[i]
    const f=g.surface(x,z,-1,y,0)
    return !(f.wet||f.bridge>=0||f.way?.tube||abs(f.y-y)>.54||g.collision(x,z,radius,f.y))
  }
  // Group contacts into runs. A constant world-space displacement stays
  // continuous on either side of a bend, unlike a normal per segment.
  let last=-1
  for(let k=0;k<blocked.length;){
    const first=blocked[k].i
    let limit=min(1.8,max(.48,blocked[k].w*.5-.17))
    while(k<blocked.length&&(last<first||blocked[k].i<=last+3)){
      last=blocked[k++].i
    }
    const base=path.at((first+last)*.5*ds)
    const point=i=>path.at(i*ds)
    let found=false
    outer:for(let d=.224;d<limit+.205;d+=.221){
      const dist=min(d,limit)
      for(const turn of [0,1,.25,-.25,.75,-.75,.5,-.5]){
        const tx=dist*cos(base.yaw+turn*PI),tz=dist*sin(base.yaw+turn*PI)
        const pad=Math.ceil((1.11+3.44*dist)/ds)
        const left=max(0,first-pad),right=min(n,last+pad)
        const at=i=>{
          const t=clamp((min(i-first,last-i)+pad)/pad,0,1)
          return t*t*(3-2*t)
        }
        let ok=true
        for(let i=left;i<=right;i++){
          const a=at(i),p=point(i)
          if(!clear(i,p.x+dx[i]+tx*a,p.z+dz[i]+tz*a)){ok=false;break}
        }
        if(!ok)continue
        for(let i=left;i<=right;i++){
          const a=at(i)
          dx[i]+=tx*a;dz[i]+=tz*a
        }
        found=true
        break outer
      }
    }
    if(!found)return null
  }
  const aligned=s=>{
    const p=path.at(s),f=clamp(s/ds,0,n),i=Math.floor(f),j=min(i+1,n)
    p.x+=mix(dx[i],dx[j],f-i)
    p.z+=mix(dz[i],dz[j],f-i)
    return p
  }
  for(let i=0;i<=n;i++){
    if(!(dx[i]||dz[i]))continue
    for(let k=0;k<4;k++){
      const p=aligned((i+k*.25)*ds)
      if(!clear(i,p.x,p.z))return null
      if(!k)heights[i]=g.surface(p.x,p.z,-1,heights[i],0).y
    }
  }
  return aligned
}
