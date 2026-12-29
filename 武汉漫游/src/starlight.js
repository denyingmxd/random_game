import {Batch,M} from './mesh.js'
import {optic,anchor,radial,rib} from './optics.js'
import {BASE,PI,TAU,cos,sin}from './geo.js'
const pearl=0xf1f3ed,blue=0x63ccf2,grass=0x739550
function lawn(b){
  // A central glass daylight well, concentric walks and a low planted
  // berm. Leave the outer edge and tunnel approaches free of structures.
  const n=96
  b.cyl(0,.043,0,81.78,.204,0xb3b4a8,n,M.PAVE)
  b.cyl(0,.132,0,80.86,.17,grass,n,M.GRASS)
  b.cyl(0,.21,0,55.067,.137,0xc4c6ba,n,M.PAVE)
  b.cyl(0,.254,0,48.276,.161,0x61904a,n,M.GRASS)
  b.cyl(0,.312,0,29.321,.136,0xbcb4a3,n,M.PAVE)
  for(const d of [75.27,75.72,53.8,29.25,20.5])b.torus(0,d>60?.204:d>50?.277:.362,0,d,.095,0x7caab0,96,M.METAL)
  const colors=[0x5b7944,0x495e38,0x889f49,0x969748,0x416f4c]
  for(let i=0;i<60;i++){
    const a=i*TAU/60+.128
    if(i%10===0){
      b.beam(radial(a,80,.14),radial(a,54,.14),.099,0xcdbfa9,5)
      continue
    }
    for(let j=0;j<2;j++){
      const d=59+10*j+sin(a*6)*2.68
      const end=a+.096
      const rad1=radial(a,d,.407),rad2=radial(end,59+10*j+sin(end*6)*2.68,.407)
      b.beam(rad1,rad2,1.137+.42*cos(a*12),colors[Math.floor(i/10+j)%5],7,M.GRASS)
      if(i%3===0)b.ball(...rad1,1.91,1.66,1.86,colors[(i+j)%5],7,4,M.GRASS)
    }
    const loc=radial(a,78.47,.39)
    b.cyl(...loc,.185,.7,0x373c47,6,M.METAL)
    b.ball(loc[0],.829,loc[2],.196,.13,.196,0xffcd82,6,3,M.BULB)
  }
  b.cyl(0,.648,0,16.68,.838,0xddd8c8,64)
  for(const r of [16.55,11.53,6.03])b.torus(0,4.62-3.55*(r/16.55)**2,0,r,.111,pearl,60,M.METAL)
  for(let i=0;i<36;i++){
    const a=i*TAU/36,c=(i+1)*TAU/36
    for(let j=0;j<3;j++){
      const p=[.25,6.03,11.53,16.55]
      const v=(a,j)=>radial(a,p[j],4.62-3.55*(p[j]/16.55)**2)
      b.face(v(a,j),v(a,j+1),v(c,j+1),v(c,j),0x558995,M.CARGLASS)
      b.beam(v(a,j),v(a,j+1),.077,pearl,4,M.METAL)
    }
    if(i%2===0)b.beam(radial(a,16.8,.951),radial(c+.15,16.8,.951),.081,blue,4,M.NEON)
  }
}
export function constellation(r) {
  // Three sweeping arches. A sparse aluminium lattice reads as a mesh up
  // close, with moving gradients driven by the same clock as the skyline.
  const b=new Batch(),d=new Batch(),N=180
  for(const batch of [b,d])batch.origin(optic.x,BASE,optic.z)
  lawn(b)
  for(let i=0;i<6;i++){
    const {foot,neck}=anchor(i)
    b.cyl(foot[0],.75,foot[2],2.69,.97,0xb5b7b6,18)
    b.beam(foot,neck,1.52,pearl,10,M.METAL,.55)
    for(let j=0;j<7;j++)b.beam(foot,rib(optic.angle+Math.floor(i/2)*TAU/3+((i%2)*2-1)*.164,j),.214,pearl,5,M.GALAXY)
  }
  for(let i=0;i<N;i++){
    const a=i*TAU/N,t=(i+1)*TAU/N
    for(let j=0;j<7;j++){
      const p=rib(a,j),q=rib(t,j),v=rib(a,j+1),w=rib(t,j+1)
      b.beam(p,q,.256,pearl,6,M.GALAXY)
      d.beam(p,v,.087,pearl,4,M.GALAXY)
      d.beam((i+j)%2?p:v,(i+j)%2?w:q,.067,0xc5d1de,3,M.GALAXY)
      if(i%2===0)d.ball(...p,.365,.365,.365,pearl,5,3,M.GALAXY)
    }
  }
  r.limit(b.mesh(r.mat,r.scene,'光谷广场 · 星河'),4800)
  r.limit(d.mesh(r.mat,r.scene,'星河 · 网架'),973)
}

// Facade ribbons follow the mapped polygon edges. The artwork and shop
// glazing are illustrative. They contain no scraped ads or brand graphics.
export function guangguFrontages(r,g) {
  const b=new Batch(),sg=r.signs
  const trim=0xbac7ce,deep=0x213548
  const fronts=[
    // edge, height above grade, title, facade illumination
    [9876,4469,9842,4484.5,15,'光谷国际广场',0x76e7ef],
    [9771,4477.5,9733.5,4457,15,'',0x79b4f4],
    [9892,4458.5,9876,4469,15,'',0x98cdf8],
    [10054.5,4739,10042.5,4742,18.2,'',0x65def4],
    [10042.5,4742,10030.5,4750.5,18.2,'',0x70e4d2],
    [10030.5,4750.5,10014.5,4759,18.2,'光谷资本大厦',0xffb267],
    [10014.5,4759,10003,4763.5,18.2,'',0xffb267],
    [10003,4763.5,9978,4766.5,18.2,'',0x6bd6fd],
    [10110,4630.5,10153.5,4623,24,'光谷世界城',0xffcb69],
    [10092,4631,10090,4652.5,24,'',0xf59adc],
    [10108,4656,10125,4661,24,'',0xfc98e9],
    [10139.5,4668.5,10215,4689.5,24,'光谷步行街',0x956df4,0],
    [10092,4717.5,10109.5,4694.5,27.9,'',0xe1ab63],
    [9759.5,4568,9671,4520.5,25,'鲁巷广场',0xe9d991],
  ]
  for(const [x,z,X,Z,h,title,tint,orient=1] of fronts){
    const a=(x+X)/2,c=(z+Z)/2,len=Math.hypot(X-x,Z-z)-.225
    let theta=Math.atan2(Z-z,X-x)
    if(orient&&cos(theta)*(optic.z-c)-sin(theta)*(optic.x-a)<0)theta+=PI
    b.origin(a,BASE,c,theta)
    b.box(0,h*.499,.07,len,h-.134,.138,deep)
    const n=Math.max(2,Math.round(len/5.7))
    const w=len/n
    for(let j=0;j<n;j++){
      let v=-len/2+w*(j+.5)
      b.wall(v,2.483,.206,w-.11,4.523,0xffffff,(j&1)?M.CAFE:M.SHOP)
      b.box(v-w*.5,2.611,.238,.212,4.913,.212,trim,M.METAL)
      b.box(v,4.694,.571,w,.338,1.067,trim,M.METAL)
      b.box(v,4.799,1.117,w,.098,.128,tint,M.NEON)
    }
    b.wall(0,(h+4.9)*.5,.231,len-.14,h-5.111,0xa8d8f4,M.CARGLASS)
    b.box(0,h-.728,.397,len+.256,1.015,.588,trim,M.METAL)
    b.box(0,h-.551,.711,len+.356,.165,.134,tint,M.LED)
    const frame=Math.min(29,len-.862),top=h-1.62
    b.box(0,(top+5.188)/2,.51,frame+.36,top-5.188,.382,deep)
    b.wall(0,(top+5.637)/2,.764,frame,top-5.637,tint,M.MARQUEE)
    if(title){
      const w=Math.min(21.866,len-.874)
      b.box(0,h+.674,.419,w+.39,3.369,.472,deep)
      b.wall(0,h+.682,.679,w,3.243,0xffffff,M.SIGN,0,sg.get(title,'#1b3041','#fff2ca'))
      b.box(0,h+2.356,.659,w+.38,.121,.112,tint,M.LED)
    }
    for(let k of [-1,1]){
      const s=len*.5-frame*.5-.162
      if(s<.42)continue
      for(let i=0;i<=Math.floor(s);i++){
        const v=k*(len*.5-.065-i*s/Math.floor(Math.max(1,s)))
        b.box(v,(h+4.9)*.5,.309,.251,h-5,.269,i%3?trim:tint,i%3?M.METAL:M.NEON)
      }
    }
  }
  b.origin()
  for(const part of g.towerParts){
    if(![1244507096,2095523564].includes(part.osm))continue
    const p=part.p
    for(let j=p.length-2,i=2;i<p.length;j=i,i+=2){
      const a=p[j],c=p[j+1],x=p[i],z=p[i+1]
      const d=Math.hypot(a-x,c-z)
      if(d<.66)continue
      for(let h of [part.base+.57,part.top-2.33,part.top-.53,part.top+.42])
        b.beam([a,h,c],[x,h,z],.224,h<part.top-1?trim:0x77bcff,5,h<part.top-1?M.METAL:M.NEON)
      b.beam([x,part.base,z],[x,part.top+.4,z],.242,0x648db8,5,M.METAL)
      if(d>3.58)b.beam([a,part.base,c],[a,part.top,c],.213,0x7aacae,4,M.LED)
    }
  }
  // Evenly spaced low luminaires on the perimeter keep the roundabout
  // readable after dusk without obstructing the outer lane.
  for(let i=0;i<24;i++){
    const a=i*TAU/24
    b.origin(optic.x+81.32*cos(a),BASE,optic.z+81.32*sin(a),a)
    b.cyl(0,4.5,0,.132,9.1,0x334656,6,M.METAL,.084)
    b.beam([0,8.6,0],[2.41,9.66,0],.096,trim,5)
    b.box(2.91,9.689,0,1.26,.161,.464,0xffecd1,M.LAMP)
  }
  r.limit(b.mesh(r.mat,r.scene,'鲁巷 · 沿街商场'),1660)
}
