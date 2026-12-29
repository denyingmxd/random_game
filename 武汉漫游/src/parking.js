import {ShapeUtils,Vector2} from 'three'
import {level,BASE} from './geo.js'
import {Tiles,M} from './mesh.js'
import {sedan,bus} from './vehicles.js'
const {sin,cos,abs,min,max,atan2,PI}=Math
const asphalt=0xe7e3dc,white=0xf7ecdb

// Only split the terrain triangles where relief matters. Paint just below
// the connecting service road. Keep holes such as planted centre islands.
function surface(b,lot){
  const a=lot.rings
  if(level(lot.cx,lot.cz)===BASE&&a[0].every((v,i,p)=>i%2||level(v,p[i+1])===BASE)){
    b.polygon(a,BASE+.084,asphalt,M.ROAD)
    return
  }
  const parts=a.map(p=>{
    const r=[]
    for(let i=0;i<p.length;i+=2)r.push(new Vector2(p[i],p[i+1]))
    return r
  })
  const vs=parts.flat()
  // Clip triangles to the very same 8 m cells and diagonals as the hill
  // mesh. Merely sampling the height field at polygon corners on a steep
  // slope lets strips of grass emerge between occupied parking spaces.
  const clip=(p,f)=>{
    if(!p.length)return p
    let out=[],u=p.at(-1),a=f(u)
    for(const v of p){
      const d=f(v)
      if((a<0)!==(d<0))out.push(u.clone().lerp(v,a/(a-d)))
      if(d>=0)out.push(v)
      u=v;a=d
    }
    return out
  }
  function emit(p,q,r){
    const poly=[p,q,r],x0=Math.floor(min(p.x,q.x,r.x)/8)*8,z0=Math.floor(min(p.y,q.y,r.y)/8)*8
    for(let x=x0;x<max(p.x,q.x,r.x);x+=8){
      const col=clip(clip(poly,v=>v.x-x),v=>x+8-v.x)
      if(col.length<3)continue
      for(let z=z0;z<max(p.y,q.y,r.y);z+=8){
        const box=clip(clip(col,v=>v.y-z),v=>z+8-v.y)
        if(box.length<3)continue
        const A=level(x,z),B=level(x+8,z),C=level(x+8,z+8),D=level(x,z+8)
        const at=v=>{
          const i=(v.x-x)/8,j=(v.y-z)/8
          return [v.x,.084+(i>j?A+(B-A)*i+(C-B)*j:A+(D-A)*j+(C-D)*i),v.y]
        }
        for(const side of [1,-1]){
          const pts=clip(box,v=>side*(v.x-x-v.y+z))
          for(let j=2;j<pts.length;j++){
            const [a,c,d]=[pts[0],pts[j-1],pts[j]]
            if(abs((c.x-a.x)*(d.y-a.y)-(c.y-a.y)*(d.x-a.x))>1e-5)b.tri(at(a),at(c),at(d),asphalt,M.ROAD)
          }
        }
      }
    }
  }
  for(let [i,j,k]of ShapeUtils.triangulateShape(parts[0],parts.slice(1)))emit(vs[i],vs[j],vs[k])
}
function space(b,sg,v,index){
  const {x,z,t,w,l,coach,parked}=v
  const c=cos(t),s=sin(t)
  const local=(u,a,h)=>{
    const X=x+u*c-a*s,Z=z+u*s+a*c
    return [X,level(X,Z)+h,Z]
  }
  const line=(u,a,W,L,col)=>{
    const p=(i,j)=>local(u+i*W*.5,a+j*L*.5,.113)
    b.face(p(-1,1),p(1,1),p(1,-1),p(-1,-1),col)
  }
  for(let e of [-1,1])line(e*(w*.5-.055),0,.11,l,white)
  line(0,l*.5-.08,w-.18,.131,white)
  if(!parked)return
  line(0,0,coach?2.47:1.727,coach?10.15:4.243,0x383b39)
  const carPaint=[0x344256,0xf0ede8,0xb54a42,0x6f8a94,0x525a57,0xeceae5]
  const coachPaint=[0x228d93,0x2875a2,0xca6935,0x336487,0x46865d]
  const model=coach?bus(sg,coachPaint[index%5],'旅 游 包 车'):sedan(sg,carPaint[index%6],false)
  // Follow the slope using the wheelbase rather than floating at the
  // height of the polygon centroid. Re-batch parked vehicles per block.
  const offset=b.pos.length/3,a=coach?3.65:1.4
  const slope=(local(0,a,0)[1]-local(0,-a,0)[1])/(2*a)
  const side=(local(1,0,0)[1]-local(-1,0,0)[1])*.5
  for(let i=0;i<model.pos.length;i+=3){
    const X=model.pos[i],Z=model.pos[i+2]
    b.pos.push(x+c*X-s*Z,v.y+model.pos[i+1]+Z*slope+X*side,z+s*X+c*Z)
  }
  for(const a of model.uv)b.uv.push(a)
  for(const a of model.rgba)b.rgba.push(a)
  for(const a of model.ind)b.ind.push(offset+a)
}
function sign(b,sg,x,z,t,name,sub){
  b.origin(x,level(x,z),z,t)
  for(let d of [-1,1]){
    b.box(1.34*d,1.884,0,.111,4.207,.109,0x50585c,M.METAL)
    b.box(1.34*d,.267,0,.287,.53,.284,0x818888)
  }
  b.box(0,3.339,0,4.567,1.649,.179,0xeee8d9)
  b.wall(0,3.549,.11,4.437,1.082,0xffffff,M.SIGN,0,sg.get(name,'#176295','#ffffff'))
  b.wall(0,2.801,.11,4.437,.414,0xffffff,M.SIGN,0,sg.get(sub,'#164567','#ffffff'))
  b.box(0,4.193,0,4.783,.126,.323,0x283d4c,M.METAL)
  b.box(0,4.135,.163,4.673,.048,.047,0xefe5cd,M.LIGHT)
  b.origin()
}
export function parking(r,g){
  const blocks=new Tiles(1100),near=new Tiles(400)
  for(const lot of g.parking)surface(blocks.get(lot.cx,lot.cz),lot)
  for(const [i,v]of g.bays.entries())space(near.get(v.x,v.z),r.signs,v,i)
  const t=atan2(30,66.6),c=cos(t),s=sin(t)
  const at=(u,v)=>[1172+u*c-v*s,594.5+u*s+v*c]
  const b=near.get(1200,560)
  sign(b,r.signs,...at(17.9,-36.05),t+PI*.5,'P  黄鹤楼停车场','武昌路  ·  请步行入园')
  sign(b,r.signs,...at(54.8,-34.69),t+PI*.5,'旅游大巴停靠区','请沿标线有序停放')
  for(let i=0;i<11;i++){
    const [x,z]=at(1.97+i*1.56,-37.9)
    b.origin(x,level(x,z),z,t)
    b.cyl(0,.462,0,.101,.875,0x404952,8,M.METAL)
    for(const h of [.65,.813])b.cyl(0,h,0,.105,.083,0xffc852,8)
  }
  b.origin()
  blocks.finish(r,4300,'地面停车场')
  near.finish(r,870,'停车场 · 标线与车辆')
}
