import {Batch,M,tint}from './mesh.js'
import {PI,TAU,cos,sin,abs,min,max,hypot,rnd,level}from './geo.js'
import {ridge as H,axes,rotation,ox,oz,lodges,stairs,stepY,schoolXY}from './college.js'
import {roof}from './temples.js'
const buff=0xc9bda9,gray=0x9b9c97,pale=0xe7ded0,marble=0xf6ead9,
      dark=0x323735,teal=0x166c60,jade=0x288676,copper=0x417976,
      framing=0x682c21,wood=0x733a29,glow=0xffbd67,glass=0x53716c
const stone=M.LIMESTONE
const atop=(b,sg,x,y,z,text,w=4.28)=>{
  b.box(x,y,z,w+.32,1.263,.148,pale)
  b.wall(x,y,z+.081,w,1.079,0xffffff,M.SIGN,0,sg.get(text,'#dfd3ba','#493729','serif'))
}
function pane(b,x,y,z,w,h,n=2,d=1){
  b.box(x,y,z,w+.247,h+.26,.16,pale,stone)
  b.box(x,y,z+.094*d,w,h,.106,framing)
  b.box(x,y,z+.155*d,w-.192,h-.19,.044,glass,M.PANE)
  if(n>1){
    for(let i=1;i<n;i++)b.box(x+w*(i/n-.5),y,z+.187*d,.049,h-.13,.055,wood)
    b.box(x,y+h*.187,z+.189*d,w-.083,.046,.067,wood)
  }
  b.box(x,y-h*.5-.069,z+.056*d,w+.429,.162,.392,gray,stone)
}
function railing(b,x,z,X,Z,y,solid=false){
  let l=hypot(X-x,Z-z),n=Math.ceil(l/3.17)
  const p=(k,h)=>[x+(X-x)*k,y+h,z+(Z-z)*k]
  const t=Math.atan2(Z-z,X-x)
  if(solid)b.box((x+X)/2,y+.383,(z+Z)/2,l,.766,.244,buff,stone,t)
  else for(let i=0;i<n*5;i++)b.beam(p(i/(n*5),.049),p(i/(n*5),.824),.029,carbon,5)
  for(let i=0;i<=n;i++){
    const [a,h,d]=p(i/n,.546)
    b.box(a,h,d,.389,1.062,.395,gray,stone,t)
    b.box(a,y+1.067,d,.477,.125,.47,pale,stone,t)
  }
  b.box((x+X)/2,y+.883,(z+Z)/2,l,.161,.319,solid?pale:gray,stone,t)
}
const carbon=0x434c51
function corridor(b,sg,u,i){
  const y=stepY(i,5),rad=i===2?3.218:2.66,R=rad+.537,start=y+4.55
  const point=(t,r,z)=>[u+cos(t)*r,start+sin(t)*r,z]
  for(let j=0;j<24;j++){
    const a=j*PI/24,t=a+PI/24
    b.face(point(a,rad,4.78),point(t,rad,4.78),point(t,rad,-4.66),point(a,rad,-4.66),0x988e7f,stone)
    for(let d of [-1,1]){
      const v=d>0?4.812:-4.71
      const p=point(a,rad,v),q=point(t,rad,v)
      b.face(p,q,[q[0],H+1.03,v],[p[0],H+1.03,v],buff,stone)
      b.face(point(a+.003,rad,v+.092*d),point(t-.003,rad,v+.092*d),
        point(t-.003,R,v+.092*d),point(a+.003,R,v+.092*d),j%2?0xd1c5ad:0xdccebb,M.WALL,.41,.427)
      b.beam(point(a,R+.061,v+.148*d),point(t,R+.061,v+.148*d),.072,pale,6)
      if(j%2===1)b.beam(point(a-.061,rad-.021,v-.092*d),point(t,rad-.021,v-.092*d),.032,0xffd08a,6,M.NEON)
    }
  }
  for(let d of [-1,1]){
    const k=u+(rad+(7.13-rad)/2)*d
    b.box(k,(y+H)/2-.354,0,7.14-rad,H-y+2.338,9.494,buff,stone)
    b.box(u+d*(rad+.237),y+2.056,4.792,.543,4.643,.282,pale,stone)
    b.box(k,start-.132,4.823,7.16-rad+.31,.218,.412,gray)
    b.box(k,y+.52,4.872,7.14-rad+.14,1.159,.396,0x908979,stone)
    b.box(k,y+1.168,4.918,7.14-rad+.26,.131,.5,pale)
    b.box(k,y+3.331,4.825,1.128,1.132,.251,pale)
    b.wall(k,y+3.37,4.957,1.014,.827,0xffffff,M.SIGN,0,sg.get(d<0?'樱 园':'珞 珈','#c8bda7','#574331','serif'))
    for(const v of [-2.546,2.182]){
      b.box(u+d*(rad-.072),y+2.06,v,.156,3.18,1.76,wood)
      b.box(u+d*(rad-.164),y+2.317,v,.028,1.978,1.397,0x3d4745,M.PANE)
      for(let k of [-.4,0,.4])b.box(u+d*(rad-.212),y+2.18,v+k,.071,2.264,.063,wood)
    }
  }
  for(let k of [-1,1])b.box(u,H+1.109,k*4.794,14.459,.226,.513,pale)
  // A low two-sided pavilion sits over each of the three through arches.
  b.box(u,H+.231,0,14.127,1.659,9.483,gray,stone)
  b.box(u,H+3.073,0,12.876,4.12,8.571,pale,stone)
  for(let d of [-1,1]){
    for(let j=-3;j<=3;j++)pane(b,u+j*1.625,H+3.14,d*4.317,1.234,2.517,3,d)
    b.box(u,H+4.958,d*4.478,13.439,.246,.784,framing)
    for(let j=-6;j<=6;j++){
      b.box(u+j*1.013,H+5.117,d*4.42,.298,.399,1.239,wood)
      b.box(u+j*1.013,H+5.373,d*4.73,.59,.193,1.051,copper)
    }
    b.box(u,H+5.632,d*4.616,14.34,.319,1.236,pale)
  }
  b.box(u,H+5.724,0,14.37,.313,10.549,dark)
  roof(b,u,H+5.823,0,16.962,12.353,2.94,teal,.723,.087)
  for(let k=-1;k<=1;k++){
    const v=4.892
    b.box(u+k*1.831,H-.401,v,1.51,1.639,.061,gray,stone)
    b.box(u+k*1.831,H-.433,v+.04,.866,1.108,.055,pale)
  }
  for(let k of [-1,1])b.cyl(u+k*.944,start+2.267,0,.09,.31,0xffecb4,9,M.BULB)
}
function dorm(b,A,B,i){
  const u=(A+B)*.5,w=B-A,p=i===0||i===3
  const low=p?28.653:27.052
  for(let d of [-1,1]){
    const x=u+d*(w*.5-3.591)
    b.box(x,(low+H)*.5-1,-13.21,7.141,H-low+1.908,35.73,buff,stone)
    for(let j=0;j<3;j++)pane(b,x,low+1.851+j*3.21,4.716,1.267,1.841,2)
    b.box(x,H-.17,4.7,7.139,.638,.45,pale)
    // Windows of the four entrances along the stairs, exposed above each landing.
    for(let j=0;j<=5;j++){
      const v=-6.635-j*4.085,y=low+1.255+.277*(-v)
      for(let h=y;h<H-.92;h+=2.89){
        b.box(x+d*3.576,h,v,.113,1.84,1.36,wood)
        b.box(x+d*3.631,h,v,.035,1.576,1.137,glass,M.PANE)
        b.box(x+d*3.666,h,v,.044,1.67,.059,wood)
        b.box(x+d*3.68,h-.916,v,.343,.093,1.556,pale)
      }
    }
  }
  b.box(u,(low+H)*.5-1,-.258,w-14.127,H-low+1.852,6.19,buff,stone)
  for(let i=0;i<4;i++){
    const y=low+1.562+i*(H-low-.412)/4
    for(let j=-5;j<=5;j++)pane(b,u+j*(w-16.454)/11,y,2.863,1.596,1.74,3)
    b.box(u,y-1.262,2.913,w-14.07,.187,.53,gray,stone)
  }
  for(let j=-5;j<=5;j++)b.box(u+(j+.5)*(w-16.454)/11,(low+H)/2,3.018,.228,H-low,.497,pale,stone)
  b.box(u,H-.117,2.951,w-13.45,.309,.531,pale)
  b.box(u,H-1.071,-13.688,w,1.749,7.041,0x9e9b92,stone)
  b.box(u,H-1.47,-27.721,w,2.693,7.002,0xc2b69d,stone)
  // Two open light wells. Paved strips across their roofs connect the upper
  // square. Only the strips are traversable. The visitor cannot enter a well.
  const cw=w-12.79,K=3.286
  let end=4.652
  for(const z of [-6.18,-20.15]){
    const t=z+K,v=z-K
    b.plane(u,H,(t+end)/2,w,end-t,0xc3bfb1,M.PAVE)
    for(let d of [-1,1]){
      b.plane(u+d*(w+cw)/4,H,z,(w-cw)/2,K*2,0xc3bfb1,M.PAVE)
      b.box(u+d*(cw/2+.052),H-2.196,z,.128,4.473,2*K,buff,stone)
      b.box(u,H-2.294,z+d*(K+.117),cw,4.583,.271,buff,stone)
      for(let i=-4;i<=4;i++){
        b.box(u+i*cw*.106,H-1.971,z+d*(K-.033),1.721,1.954,.048,0x263f41)
        b.box(u+i*cw*.106,H-1.971,z+d*(K-.07),.074,1.963,.057,framing)
      }
      railing(b,u-cw/2,z+K*d,u+cw/2,z+K*d,H)
      railing(b,u+cw*d/2,z-K,u+cw*d/2,z+K,H)
    }
    b.plane(u,H-4.338,z,cw,K*2,0x534d44,M.PAVE)
    end=v
  }
  b.plane(u,H,(end-31.18)/2,w,end+31.18,0xc3bfb1,M.PAVE)
  railing(b,A,4.56,B,4.56,H,true)
  for(const d of [-1,1])railing(b,u+w*.5*d,-31.16,u+w*.5*d,4.56,H,true)
}
function steps(b,u,k){
  const w=k===2?6.546:5.452
  for(const [front,back,low,high,n]of stairs(k)){
    const width=(front-back)/n
    for(let i=1;i<=n;i++){
      const y=low+(high-low)*i/n,z=front-width*(i-.5)
      b.box(u,y-.892,z,w,1.784,width+.009,i%5?0xcbbfad:0xc5b9a9,M.WALL)
      if(n>1)b.box(u,y-.047,z+width*.5,w,.093,.044,pale)
    }
    for(const d of [-1,1]){
      const p=(t,h=0)=>[u+d*(w*.5-.123),low+t*(high-low)+h,front+t*(back-front)]
      if(front>5||front<0){
        b.beam(p(0,.994),p(1,.994),.055,framing,8)
        b.beam(p(0,.912),p(1,.912),.023,glow,4,M.NEON)
        const m=Math.ceil((front-back)/2.31)
        for(let j=0;j<=m;j++)b.beam(p(j/m,-.086),p(j/m,1),.042,dark,6)
      }
      if(front>5)b.face(p(0,-1.31),p(1,-1.31),p(1,.504),p(0,.504),gray,stone)
      if(front<=-5.28&&n>4)for(const f of [.21,.675]){
        const [x,y,z]=p(f,.684)
        b.box(x,y,z,.173,.422,.291,dark)
        b.box(x-d*.082,y,z,.061,.271,.259,glow,M.BULB)
      }
    }
  }
}
function octagon(b,y,z){
  const point=(i,r,h,s=0)=>[cos((i+s)*PI/4+PI/8)*r,y+h,z+sin((i+s)*PI/4+PI/8)*r]
  b.cyl(0,y+2.3,z,8.91,4.6,pale,8,stone,8.91,PI/8)
  for(let i=0;i<8;i++){
    b.cyl(...point(i,8.96,2.24),.274,4.73,buff,9,stone)
    for(let j=0;j<2;j++){
      const x=point(i,9.02,.63,.12+j*.396),a=point(i,9.02,.63,.395+j*.396)
      const p=point(i,9.02,3.63,.12+j*.396),q=point(i,9.02,3.63,.395+j*.396)
      b.face(x,a,q,p,0x563925,M.WALL,2.13,2.99)
      b.face(point(i,9.06,.826,.14+j*.396),point(i,9.06,.826,.362+j*.396),point(i,9.06,3.419,.362+j*.396),point(i,9.06,3.419,.14+j*.396),glass,M.PANE)
    }
  }
  const tier=(h,R,H,r)=>{
    const p=(j,k,l)=>{
      const u=j/8,v=l/5
      const a=point(k,R+(r-R)*v,0),q=point(k+1,R+(r-R)*v,0)
      return [a[0]+(q[0]-a[0])*u,y+h+H*v*v*.611+H*v*.389+abs(u-.5)**3*8*1.41*(1-v)**1.9,a[2]+(q[2]-a[2])*u]
    }
    for(let k=0;k<8;k++)for(let j=0;j<8;j++){
      for(let l=0;l<5;l++)b.face(p(j,k,l),p(j+1,k,l),p(j+1,k,l+1),p(j,k,l+1),jade,M.TILE,1.14,1.303,j*1.14,l*1.303)
      b.beam(p(j,k,0),p(j+1,k,0),.214,teal,7)
      if(!j)for(let l=0;l<5;l++)b.beam(p(j,k,l),p(j,k,l+1),.167,copper,7)
    }
  }
  tier(4.395,11.7,2.892,6.8)
  b.cyl(0,y+7.64,z,7.16,1.879,buff,8,stone,7.16,PI/8)
  tier(8.021,9.28,4.512,.56)
  b.cyl(0,y+13.88,z,.389,2.75,0xc28433,10,M.METAL,.124)
  b.ball(0,y+15.08,z,.358,.315,.358,0xe0a446,10,6,M.METAL)
}
function library(b,sg,g){
  b.plane(0,H,-37.82,213.15,13.634,0xd0c5ad,M.PAVE)
  b.plane(0,H,-53.074,106.161,17.463,0xd0c5ad,M.PAVE)
  b.box(0,H-.344,-44.46,211.684,.706,.191,buff,stone)
  for(let x=-99;x<=99;x+=4.478)b.plane(x,H+.009,-37.8,.045,13.294,0x9b9085)
  for(let s of [-1,1]){
    for(let j=0;j<3;j++){
      const x=s*(15+j*10.6)
      b.cyl(x,H+.724,-58.61,.92,1.44,gray,10,stone,1.461)
      b.ball(x,H+2.052,-58.61,1.467,1.022,1.361,0x50713c,10,5,M.TREE)
    }
  }
  for(let j=1;j<=12;j++){
    const v=-53.33-(j-.5)*6.94/12
    b.box(0,H+.08274*j-.104,v,20.569,.1655*j+.208,.583,0xc0bbaa,stone)
    b.box(0,H+.1655*j-.04,v+.292,20.598,.084,.063,marble)
  }
  b.box(0,H+1.013,-61.842,20.676,1.937,3.27,pale,stone)
  for(let d of [-1,1]){
    b.beam([d*10.43,H+.399,-53.2],[d*10.43,H+2.39,-60.55],.398,gray,5)
    b.cyl(d*10.45,H+.476,-53.3,.616,1.047,pale,8,stone)
  }
  const ring=g.data.sightRings[207507474][0]
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const x=(ring[j]-ox)*cos(rotation)+(ring[j+1]-oz)*sin(rotation),z=(ring[j+1]-oz)*cos(rotation)-(ring[j]-ox)*sin(rotation)
    const X=(ring[i]-ox)*cos(rotation)+(ring[i+1]-oz)*sin(rotation),Z=(ring[i+1]-oz)*cos(rotation)-(ring[i]-ox)*sin(rotation)
    b.face([x,H-8,z],[X,H-8,Z],[X,H+11.24,Z],[x,H+11.24,z],buff,stone,hypot(x-X,z-Z),19.24)
  }
  for(let k of [-1,1]){
    b.box(k*17.87,H+10.523,-92.64,16.56,1.026,14.322,marble)
    roof(b,k*17.87,H+11.4,-92.64,20.68,17.94,4.364,teal,.716,.067)
    for(let i=0;i<3;i++)pane(b,k*(15.32+i*3.87),H+6.35,-85.32,1.93,5.293,3)
  }
  b.box(0,H+9.268,-84.51,26.71,7.731,21.57,buff,stone)
  b.box(0,H+5.868,-69.6,39.52,10.737,14.113,0xc7b594,stone)
  for(let i=-4;i<=4;i++){
    const u=i*4.128
    b.box(u,H+5.29,-62.138,2.8,6.85,.32,framing)
    b.box(u,H+5.66,-61.935,2.34,5.715,.111,0x2d4f51,M.PANE)
    for(let x=-1;x<=1;x++)b.box(u+x*.593,H+5.647,-61.84,.054,5.792,.063,wood)
    b.box(u,H+6.221,-61.76,2.47,.15,.14,wood)
  }
  for(let i=-3;i<3;i++){
    const x=(i+.5)*3.411
    b.cyl(x,H+6.233,-60.989,.472,8.495,pale,16,stone,.399)
    for(let j of [2.181,2.563,9.873,10.242])b.cyl(x,H+j,-60.989,.638,.322,marble,14,stone)
    b.box(x,H+10.551,-60.989,1.484,.592,1.414,pale,stone)
  }
  for(let k of [-1,1])for(let i=0;i<3;i++)b.box(k*(11.364+i*3.728),H+6.095,-61.534,.758,10.46,1.146,pale,stone)
  b.box(0,H+11.34,-69.59,40.494,.86,17.863,pale,stone)
  b.box(0,H+11.793,-69.593,41.464,.381,18.774,framing)
  b.box(0,H+12.173,-69.593,41.093,.431,18.944,pale)
  atop(b,sg,0,H+11.089,-60.125,'圖 書 館',6.476)
  roof(b,0,H+12.479,-69.16,44.326,20.952,4.348,teal,1.233,.055)
  octagon(b,H+13.961,-81.047)
}
export function firstCampus(r,g){
  if(!g.data.sightRings)return
  const b=new Batch().origin(ox,0,oz,rotation),sg=r.signs
  library(b,sg,g)
  for(let i=0;i<4;i++)dorm(b,...lodges[i],i)
  for(let k=0;k<3;k++){
    corridor(b,sg,axes[k],k)
    steps(b,axes[k],k)
  }
  const m=b.mesh(r.mat,r.scene,'武汉大学 · 老斋舍与老图书馆')
  if(m)r.limit(m,3260)
  const shade=new Batch(),random=rnd(47176)
  for(let i=0;i<33;i++){
    const a=-104.3+i*6.58
    if(axes.some(v=>abs(a-v)<4.276))continue
    const [x,z]=schoolXY(a,9.1+random()*.35)
    shade.tree(x,level(x,z)-.181,z,7.25+random()*3,2,random()*.8)
  }
  const row=shade.mesh(r.mat,r.scene,'樱园 · 染井吉野')
  if(row)r.limit(row,1230)
}
