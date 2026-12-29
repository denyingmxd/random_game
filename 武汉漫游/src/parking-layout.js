// Surface polygons are from the map. Bay positions and occupied spaces are
// a game layout, so they must respect roads, walking paths and entrances.
import {Grid,bbox,level,project,polyInside,noise} from './geo.js'
const {cos,sin,hypot,abs,atan2,PI}=Math
const east=2557348906,west=2962004638
export function parkingLayout(g){
  const tiles=g.lots=new Grid(94)
  g.parking=[]
  g.bays=[]
  for(const [id,input]of g.data.lots||[]){
    const rings=input.map(a=>a.map(d=>d*.1))
    const p={...bbox(rings[0]),rings,id}
    tiles.put(p.x,p.z,p.X,p.Z,p)
    g.parking.push(p)
  }
  const available=(x,z,w,l,t)=>{
    const c=cos(t),s=sin(t),y=level(x,z)
    for(const u of [-w*.51,0,w*.51])for(let v=-l*.5;v<=l*.5+.001;v+=l/6){
      const px=x+c*u-s*v,pz=z+s*u+c*v
      if(g.wet(px,pz)||g.collision(px,pz,.51,y)||abs(level(px,pz)-y)>.28)return false
      for(const a of g.rg.point(px,pz)){
        if(a.r.tube||a.r.bridge||a.r.k===8)continue
        if(project(px,pz,a.x,a.z,a.X,a.Z).d<Math.max(1.12,a.r.w*.5)+.71)return false
      }
    }
    return true
  }
  const lot=(id,x,z,t)=>{
    const p=g.parking.find(a=>a.id===id)
    if(!p)return ()=>{}
    const c=cos(t),s=sin(t)
    return (u,v,coach=false,angle=0,free=false)=>{
      const X=x+u*c-v*s,Z=z+u*s+v*c
      const w=coach?3.58:2.74,l=coach?12.2:5.3,a=t+angle
      if(!available(X,Z,w,l,a))return
      for(let i of [-1,1])for(let j of [-1,1])
        if(!polyInside(X+cos(a)*i*w*.5-sin(a)*j*l*.5,Z+sin(a)*i*w*.5+cos(a)*j*l*.5,p.rings[0]))return
      const parked=!free&&noise(X,Z)>.28
      const h=level(X,Z)+.095
      const b={x:X,z:Z,w,l,t:a,y:h,parked,coach}
      g.bays.push(b)
      if(parked)g.solidRect(X,Z,coach?2.5:1.94,coach?10.75:4.58,h+(coach?3.19:1.56),a)
    }
  }
  const tower=lot(east,1172,594.5,atan2(30,66.6))
  // Large coach bays at the east side of the park, along the open apron.
  for(let u=4;u<=55;u+=3.69){
    tower(u,-27,true,PI,u>11&&u<19)
    tower(u,-8.64,true,0,u>30&&u<44)
  }
  for(let u=22;u<=54;u+=3.66)tower(u,-44,true,PI,u<30)
  // Leave a clear path from the street through the car park to Luojia Gate.
  const campus=lot(west,5885.5,1657.3,atan2(-25.4,34.7))
  for(let u=2;u<=40;u+=2.87)campus(u,3.48,false,0,u>23&&u<29)
}
export function inParking(g,x,z){
  const rows=g.lots?.cells.get(g.lots.key(x,z))
  if(!rows)return false
  for(const v of rows){
    if(x<v.x||x>v.X||z<v.z||z>v.Z||!polyInside(x,z,v.rings[0]))continue
    if(v.rings.length===1||!v.rings.some((r,i)=>i&&polyInside(x,z,r)))return true
  }
  return false
}
