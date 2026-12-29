import {Batch,M} from './mesh.js'
import {PI,abs,max,min,level,mix,cos,sin} from './geo.js'
// Draw only the approaches not already on the shared sidewalk. Underslung
// cycling paths at Yangsigang follow the lower two carriageways.
function landing(b,q,k,side){
  const {a,c,l,dx,dz,r,step}=q
  const width=r.w*.5
  const slope=c.y-a.y
  const count=step?Math.ceil(abs(slope)/.162):1
  const orientation=Math.atan2(dz,dx)
  const point=(s,h=0,w=0)=>[a.x+s*dx-w*dz,a.y+h+s*q.slope,a.z+s*dz+w*dx]
  const color=k===1?0xab442c:k===6?0xc18226:k===10?0x96c3d4:0x637d7d
  const raised=max(a.y-level(a.x,a.z),c.y-level(c.x,c.z))>.789
  const paint=r.cycle&1
  if(step){
    for(let j=0;j<count;j++){
      const coord=point((j+.5)*l/count)
      b.box(coord[0],coord[1]-.124,coord[2],l/count+.014,.224,r.w,0xd8cfbf,M.PAVE,orientation)
      const s=point((j+.5)*l/count-.43*l/count*Math.sign(slope))
      b.box(s[0],coord[1]-.006,s[2],.043,.018,r.w-.11,0xf2dfb5,M.WALL,orientation)
    }
  }
  const band=(h,w0,w1,t,m=0)=>{
    b.face(point(0,h,w0),point(l,h,w0),point(l,h,w1),point(0,h,w1),t,m,l,w1-w0)
  }
  if(paint){
    band(.017,-width,width,0x708f87,M.PAVE)
    for(let d of [-1,1])band(.029,(width-.229)*d,(width-.161)*d,0xf0ead5)
    for(let u=0;u<l-1.5;u+=6.3){
      b.face(point(u,.03,-.034),point(u+1.45,.03,-.034),point(u+1.45,.03,.034),point(u,.03,.034),0xf8dc8c,M.WALL)
    }
  }else band(step?-.144:-.014,-width,width,0xd6d2c9,M.PAVE)
  const h=step?-.39:-.283
  band(h,width,-width,0x766e62)
  for(const d of [-1,1]){
    const p=(s,H)=>point(s,H,width*d)
    b.face(p(0,h),p(l,h),p(l,step?-.134:.006),p(0,step?-.134:.006),color)
    if(raised){
      for(let H of [1.147,.64,.38])b.beam(p(0,H),p(l,H),H>1?.061:.029,H>1?color:0xafb3ad,5)
      const N=Math.ceil(l/2.28)
      for(let j=0;j<N;j++)b.beam(p(l*j/N,-.148),p(l*j/N,1.167),.049,color,5)
      b.beam(p(0,.128),p(l,.128),.075,color,5)
    }
  }
  if(raised&&!a.below&&!c.below&&l>4){
    const n=Math.ceil(l/23)
    for(let i=0;i<n;i++){
      const s=l*(i+.51)/n,v=point(s,h),H=v[1]-level(v[0],v[2])
      if(H>1.23){
        b.cyl(v[0],v[1]-H/2-.159,v[2],.365,H+.635,0xb1ada4,8)
        b.box(v[0],v[1]-.17,v[2],.799,.453,r.w-.102,0x978e82,M.WALL,orientation)
      }
    }
  }
}
export function promenade(r,g){
  for(const way of g.slowBridges){
    const b=new Batch()
    for(const span of way.spans)if(!span.shared)landing(b,span,way.deck.i,way.side)
    const m=b.mesh(r.mat,r.scene,way.name+' · 桥头与梯道')
    if(m)r.limit(m,2270)
  }
}
