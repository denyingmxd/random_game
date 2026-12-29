import { Batch, M, tint } from './mesh.js'
import { max, min, abs, sin, cos, PI, distance, level, project } from './geo.js'
import { railPoint } from './rail.js'

const steel=0x818e94, stone=0xc2beb2, navy=0x16486d, light=0xfff4d8
function send(r,b,name,range){
  const m=b.mesh(r.mat,r.scene,name)
  if(m)r.limit(m,range)
}
function frame(b,q){b.origin(q.x,q.y,q.z,q.yaw)}
function pier(g,b,l,s){
  let q=railPoint(l,s)
  const h=q.y-level(q.x,q.z)
  if(h<3.94)return
  // Allow small deviations along the line so a pier is not planted on a
  // lane centre, a crosswalk or an elevated slip road.
  for(const off of [0,-4,4,-9,9]){
    const v=railPoint(l,s+off)
    if(v.y<8)continue
    let clear=true
    for(const seg of g.rg.point(v.x,v.z)){
      if(seg.r.tube||seg.r.k>6)continue
      const p=project(v.x,v.z,seg.x,seg.z,seg.X,seg.Z)
      if(p.d<seg.r.w*.5+1.37){clear=false;break}
    }
    if(!clear)continue
    const base=g.wet(v.x,v.z)?-1:level(v.x,v.z)-.04, height=v.y-base
    frame(b,v)
    b.box(0,-(height+2.05)*.5,0,2.05,height-1.96,2.36,0xbab9b0)
    b.box(0,-height+.284,0,2.42,.65,2.62,0x939895)
    b.box(0,-1.926,0,8.82,1.13,2.57,stone)
    b.box(0,-1.365,0,9.08,.27,2.72,0xdbd9ce)
    for(const j of [-1,1]) b.beam([j*.84,-3.92,0],[j*3.64,-1.94,0],.76,0xa2a29d,6,M.WALL,.52)
    b.origin()
    if(base>0)g.solidRect(v.x,v.z,2.18,2.44,v.y,v.yaw,base)
    return
  }
  // When a road runs directly underneath the alignment, carry the deck on
  // a portal frame. Leave each side clear of both lanes and building faces.
  if(h<8.3)return
  for(const ahead of [0,-6,6]){
    const v=railPoint(l,s+ahead)
    if(v.y<8)continue
    const side=j=>{
      for(let off=4.5;off<18;off+=.8){
        const x=v.x+cos(v.yaw)*off*j,z=v.z+sin(v.yaw)*off*j
        if(g.collision(x,z,1.37)||g.wet(x,z)) continue
        let free=true
        for(const seg of g.rg.point(x,z)){
          if(seg.r.tube||seg.r.k>6)continue
          if(project(x,z,seg.x,seg.z,seg.X,seg.Z).d<seg.r.w*.5+1.34){free=false;break}
        }
        const base=level(x,z)-.08
        if(free&&v.y-base>7.1)return {x,z,off:off*j,base,height:v.y-base}
      }
    }
    const left=side(-1),right=side(1)
    if(!left||!right)continue
    const width=right.off-left.off,half=(right.off+left.off)*.5
    frame(b,v)
    b.box(half,-2.055,0,width+1.94,1.46,1.89,0xa1a6a5)
    b.box(half,-1.352,0,width+2.01,.31,2.1,stone)
    for(const q of [left,right]){
      b.box(q.off,-(q.height+2.16)*.5,0,1.64,q.height-2.11,1.81,0xb9b9ae)
      b.box(q.off,-q.height+.31,0,1.86,.665,2.13,0x80878a)
      b.beam([q.off,-4.09,0],[q.off*.74,-2.2,0],.56,0xa4a6a1,6,0,.47)
      g.solidRect(q.x,q.z,1.88,2.14,v.y,v.yaw,q.base)
    }
    b.origin()
    return
  }
}
function curve(line,s){
  const a=railPoint(line,s)
  const u=cos(a.yaw),v=sin(a.yaw)
  return (off,h)=>[a.x+u*off,a.y+h,a.z+v*off]
}
function viaduct(r,g,line,lo,hi){
  const body=new Batch(),rail=new Batch(),fine=new Batch()
  const step=(hi-lo)/Math.ceil((hi-lo)/10),name='高架 · '+line.n+' 号线'
  const ends=[lo,...line.path.ds.filter(s=>s>lo+.15&&s<hi-.15),hi]
  for(let s=lo+step;s<hi-.1;s+=step)ends.push(s)
  ends.sort((a,b)=>a-b)
  let a=curve(line,lo),start=lo
  for(const s of ends.slice(1)){
    const b=curve(line,s),d=s-start
    if(d<.05)continue
    const strip=(m,t,y,u,h,c,k=M.WALL)=>m.face(a(t,y),b(t,y),b(u,h),a(u,h),c,k,d,Math.hypot(u-t,h-y),start)
    strip(body,-4.23,-.158,4.23,-.158,0x707672)
    strip(body,-3.67,-1.46,3.67,-1.46,0xa8a79d)
    const on=line.stations.some(v=>abs(v.s-(s+start)/2)<(line.n===1?51:73))
    for(const j of [-1,1]){
      strip(body,3.67*j,-1.46,4.43*j,-.42,0xb0b1a8)
      strip(body,4.43*j,-.42,4.43*j,on?.94:.73,stone)
      strip(body,4.43*j,on?.94:.73,4.16*j,on?.94:.73,0xe2dfd1)
      strip(body,4.16*j,.76,4.16*j,-.18,0xc9c9bc)
      strip(body,4.46*j,-.03,4.46*j,.173,0xc2cfcf,M.METAL)
      strip(rail,j*1.018,-.05,j*3.08,-.05,0x8c8b83)
      for (let h of [1.332,2.768]){
        const off=j*h
        strip(rail,off-.06,.116,off+.06,.116,0xb8bfc0,M.METAL)
        strip(rail,off-.055,.11,off-.055,-.035,0x443e39)
        strip(rail,off+.055,.11,off+.055,-.035,0x625951)
      }
      strip(rail,j*3.36,.267,j*3.51,.267,0xf2b039,M.METAL)
      strip(rail,j*3.44,-.07,j*3.44,.265,0x453d30)
      if(!on) {
        strip(rail,4.32*j,.77,4.32*j,1.36,0x7f959c,M.PANE)
        strip(rail,4.32*j,1.33,4.32*j,1.42,0xeff3e9)
        strip(rail,4.32*j,1.06,4.32*j,1.12,0xa3b4bb)
      }
    }
    a=b;start=s
  }
  for(let s=lo+1.1;s<hi;s+=2.14){
    const v=railPoint(line,s)
    frame(fine,v)
    for(const j of [-1,1]){
      fine.plane(j*2.05,-.033,0,2.26,.27,0x565650)
      fine.plane(j*2.05,-.033,.94,2.26,.27,0x565650)
      if(!line.stations.some(u=>abs(u.s-s)<74))fine.box(j*4.32,1.04,0,.09,.77,.103,0x415c66)
    }
    fine.origin()
  }
  for(let s=lo+14;s<hi-2;s+=28)pier(g,body,line,s)
  send(r,body,name,2900)
  send(r,rail,name+' · 导轨',590)
  send(r,fine,name+' · 轨枕',157)
}
function stop(r,g,l,v){
  const q=railPoint(l,v.s),b=new Batch(),d=new Batch()
  const k=l.n===1?52:74,paint=parseInt(l.color.substring(1),16)
  const sign=r.signs.plate(v.name+'站',0,l.n===1?'#155889':'#384750')
  const col=l.n===1?0x17629c:paint
  const section=s=>curve(l,v.s+s)
  const roo=(a,x)=>a(x,6.1+2.71*Math.sqrt(max(0,1-(x/11.7)**2)))
  // Four bays follow the OSM path even at stations on a gentle curve.
  for(let i=0;i<4;i++){
    const u=-k+2*k*i/4,U=u+k/2
    const a=section(u),z=section(U)
    const strip=(x,h,X,H,c,m=M.WALL)=>b.face(a(x,h),z(x,h),z(X,H),a(X,H),c,m,k/2,Math.hypot(X-x,H-h))
    for(let j of [-1,1]){
      strip(j*3.7,1.22,j*10.6,1.22,0xded9c8,M.PAVE)
      strip(j*3.7,1.22,j*3.7,-.17,0x7d8382)
      strip(j*4.1,1.239,j*4.42,1.239,0xfbd557,M.WHITE)
      strip(j*10.6,-1.64,j*10.6,1.22,0xd3d5d2)
      strip(j*4.3,-1.64,j*10.6,-1.64,0xb0b6b2)
      strip(j*10.66,-.57,j*10.66,.09,paint,M.METAL)
      strip(j*10.58,1.21,j*10.58,2.31,0xd9ddda)
      strip(j*10.58,2.32,j*10.58,5.57,0x779baa,M.PANE)
      strip(j*10.58,5.58,j*10.58,7.18,col)
      strip(j*11.21,6.84,j*11.21,7.28,col)
      strip(j*10.65,6.78,j*10.65,6.84,0xfff1c7,M.NEON)
      for(let m of [1,6.24,9.2]){
        const h=m===1?7.27:m===6.24?6.15:5.88
        strip(j*m,h,j*m+.11,h,light,M.BULB)
      }
    }
    for(let j=0;j<16;j++){
      let x=(j-8)*1.42,X=x+1.42
      b.face(roo(a,x),roo(z,x),roo(z,X),roo(a,X),j%7===0?0x8ea7b1:0xd1d6d8,M.METAL)
    }
    for(let e=0;e<2;e++){
      const s=u+e*k/4,p=section(s)
      for(let j of [-1,1]){
        b.beam(p(j*8.73,-1.63),p(j*8.73,7.64),.283,0xc4d2d9,6)
        b.beam(p(j*8.73,4.6),p(j*6.02,7.9),.176,0x678c9a,6)
        b.beam(p(j*8.73,4.6),p(j*10.56,6.81),.155,0x598192,6)
        b.beam(p(j*8.73,1.43),p(j*8.73,2.2),.329,col,6)
        b.beam(p(j*10.61,1.71),p(j*10.61,6.94),.137,0xeff4f5,5)
      }
      for(let j=-6;j<6;j++)b.beam(roo(p,j*1.881),roo(p,(j+1)*1.881),.17,j%2?col:0x376c91,5)
      const h=railPoint(l,v.s+s+k/8)
      frame(d,h)
      for(let j of [-1,1]){
        for(let xi of [-1,1]) d.box(j*6.74,5.04,xi*1.62,.063,2.57,.072,0x526876)
        d.box(j*6.74,3.76,0,.183,1.02,4.55,0x132b3e)
        if(sign) d.wall(j*6.642,3.76,0,4.46,.97,0xffffff,M.SIGN,j*PI/2,sign)
        if(sign)d.wall(j*10.763,5.92,0,5.74,1.05,0xffffff,M.SIGN,-j*PI/2,sign)
        d.box(j*8.56,1.91,0,.78,.31,4.49,0x547488)
        d.box(j*8.82,2.29,0,.17,.69,4.49,0x53758b)
        for(let j2 of [-1,1])d.box(j*8.54,1.48,j2*1.77,.56,.54,.18,steel,M.METAL)
      }
      d.origin()
    }
  }
  for (const t of [-k,k]){
    let p=section(t)
    b.beam(p(-10.65,5.68),p(10.65,5.68),.247,col,6)
    for(let i=-8;i<8;i++){
      const x=i*1.4,X=x+1.4
      b.face(p(x,5.68),p(X,5.68),roo(p,X),roo(p,x),i===-8||i===7?col:0x6995ad,M.PANE)
      b.beam(p(x,5.68),roo(p,x),.085,0xe2f0f1,5)
      b.beam(roo(p,x),roo(p,X),.234,col,5)
    }
  }
  send(r,b,'高架站 · '+v.name,2030)
  send(r,d,'站台 · '+v.name,477)
}
export function elevated(r,g) {
  for(const line of g.viaducts){
    for(let [a,b] of line.hi){
      for(let s=a;s<b;s+=616)viaduct(r,g,line,s,min(b,s+616))
    }
    for(const v of line.stations) stop(r,g,line,v)
  }
}
