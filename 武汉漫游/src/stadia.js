import {M,Tiles}from './mesh.js'
import {TAU,PI,sin,cos,min,max,hypot}from './geo.js'
const stripe=0xfff7d9,rubber=0xbd5f4b,lines=0xfafbfd,metal=0x31716a
const dims={
  soccer:[68,105,65,0x509457],
  tennis:[10.97,23.77,67,0x427f94],
  basketball:[15,28,66,0x396977],
  volleyball:[9,18,68,0x568a8d],
  badminton:[6.1,13.4,69,0x4a8468],
  pickleball:[6.1,13.4,69,0x6968aa],
}
function stadium(b,p){
  const L=p.straight*.5,R=p.w*.5,r=p.round,n=p.lanes
  const arc=p.l>120?38:23
  const strip=(pt,i,d)=>{
    const j=(k,u)=>pt(k,r+(R-r)*u)
    b.face(j(i,0),j(i+1,0),j(i+1,1),j(i,1),rubber,70,d,n)
  }
  b.plane(0,-.024,0,r*2,L*2,0x5a905b)
  for(let sign of [-1,1]){
    const pt=(i,radius)=>[sign*radius*cos(i*PI/arc),0,sign*(L+radius*sin(i*PI/arc))]
    strip((i,u)=>[u*sign,0,(i*2-1)*L],0,L*2)
    for(let i=0;i<arc;i++){
      strip(pt,i,PI*R/arc)
      const a=pt(i,r),c=pt(i+1,r)
      a[1]=c[1]=-.024
      b.tri([0,-.024,sign*L],a,c,0x5a905b)
    }
    for(let i=0;i<n;i++){
      const shift=(i+.5)*p.width
      b.plane((r+shift)*sign,.012,sign*(L*.63-shift*.58),p.width,.083,lines)
      b.plane((r+shift)*sign,.011,sign*L*.775,p.width,.098,lines)
    }
  }
}
function nets(b,p,w,l){
  if(p.kind==='soccer'&&w>11){
    const W=min(7.32,w*.168),h=W/3
    for(let s of [-1,1]){
      const f=l*.5*s
      b.box(0,h,f,W+.16,.096,.107,lines)
      for(let d of [-1,1]){
        const x=d*W/2
        b.box(x,h/2,f,.109,h,.107,lines)
        b.beam([x,h,f],[x,.063,f+1.42*s],.056,lines)
        b.beam([x,.063,f],[x,.063,f+1.42*s],.042,lines)
      }
      b.face([-W/2,.05,f+1.42*s],[W/2,.05,f+1.42*s],[W/2,h,f],[-W/2,h,f],lines,71,W,h)
    }
  }else if(p.kind==='basketball'&&w>8&&l>15){
    for(const s of [-1,1]){
      b.box(0,1.627,s*(l/2+.591),.165,3.21,.184,metal)
      b.box(0,3.294,s*(l/2-.219),.17,.175,1.712,metal)
      b.box(0,3.54,s*(l/2-1.09),1.796,1.022,.083,0xd2e0da)
      b.box(0,3.52,s*(l/2-1.146),.745,.593,.039,0xbc4631)
      b.box(0,3.52,s*(l/2-1.17),.596,.467,.029,0xebefe5)
      const z=s*(l/2-1.444)
      for(let j=0;j<8;j++){
        const p=i=>[cos(i*PI/4)*.25,3.05,z+sin(i*PI/4)*.25]
        const a=p(j),c=p(j+1)
        b.face([a[0],3.015,a[2]],[c[0],3.015,c[2]],c,a,0xc54327)
        if(!(j%2))b.beam(a,[a[0]*.68,2.695,z+(a[2]-z)*.68],.011,0xffffff,3)
      }
    }
  }else if(p.kind!=='soccer'){
    const h=p.kind==='tennis'||p.kind==='pickleball'?1.01:p.kind==='badminton'?1.553:2.262
    for(let d of [-1,1])b.box((w/2+.231)*d,h/2,0,.094,h+.157,.094,metal)
    b.box(0,h,0,w+.58,.051,.04,lines)
    b.face([-w/2-.247,max(.087,h-.837),0],[w/2+.247,max(.087,h-.837),0],[w/2+.247,h,0],[-w/2-.247,h,0],0x333f43,71,w,.84)
  }
}
export function fields(r,g){
  const paint=new Tiles(1000),gear=new Tiles(486)
  for(const p of g.courts){
    const {kind,x,z,w,l,t,y}=p
    if(!p.track&&g.collision(x,z,.44))continue
    const b=paint.get(x,z).origin(x,y+(p.track?.136:.187),z,t)
    if(p.track)stadium(b,p)
    else{
      const [W,L,m,color]=dims[kind],fit=kind==='tennis'?min(1,12.5/w):1
      const w1=w*fit,l1=l*fit
      const D=w1*.5,H=l1*.5
      b.plane(0,-.029,0,w+.25,l+.25,kind==='soccer'?0x416b39:0x50866a)
      b.face([-D,0,-H],[D,0,-H],[D,0,H],[-D,0,H],color,m,W,L,-W/2,-L/2)
      if(l1>5&&w1<101)nets(gear.get(x,z).origin(x,y+.193,z,t),p,w1,l1)
    }
  }
  paint.finish(r,2850,'学校与社区 · 球场跑道')
  gear.finish(r,532,'篮架与球网')
}
export function seating(b,q){
  const [sid,n,rings]=q.stand
  b.origin()
  for(let [i,...p] of rings){
    const h=q.base+.56+i*.387,base=q.base-2.73
    p=p.map(x=>x*.1)
    b.polygon([p],h,i%4?0xc7c1ad:0xb4b5aa,M.WALL)
    for(let j=p.length-2,k=0;k<p.length;j=k,k+=2){
      let x=p[j],z=p[j+1],X=p[k],Z=p[k+1],w=hypot(X-x,Z-z)
      b.face([x,base,z],[X,base,Z],[X,h,Z],[x,h,z],0x9e9c93,M.WALL,w,h-base)
      if(i===n&&w>.88)b.beam([x,h+.029,z],[X,h+.029,Z],.084,0xe1d8c5,4)
    }
  }
}
