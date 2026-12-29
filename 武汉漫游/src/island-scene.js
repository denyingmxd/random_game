import {Batch,M,tint} from './mesh.js'
import {aerostat,inSand}from './island.js'
import {BASE,PI,TAU,rnd,hypot,cos,sin,clamp,min,max,abs,level} from './geo.js'
const ivory=0xfff2dd,canvas=0xf5eee1,rope=0x624326,red=0xe8462d,green=0x3d735b,carbon=0x304351,steel=0xacb6bd,glass=0x527b84
export function huxin(b,q,sg){
  const [x,z,X,Z,A,B]=q.p.slice(2),t=Math.atan2(Z-z,X-x),
    w=hypot(X-x,Z-z),l=hypot(A-X,B-Z),height=q.h
  b.origin(q.cx,q.base,q.cz,t)
  if(q.osm===2578180500){
    for(let k=0;k<2;k++){
      const y=k*5.08
      b.cyl(0,y+1.91,0,5.836-k*.94,4.01,0xcdb197,8,M.STONE)
      for(let j=0;j<8;j++){
        let u=j*PI/4
        b.cyl((6.64-k)*cos(u),y+1.92,(6.64-k)*sin(u),.214,4.21,0x882e24,8)
      }
      b.cyl(0,y+4.13,0,7.633-k,.351,0x302e2b,8,M.TILE)
      b.cyl(0,y+(k?5.79:4.78),0,7.191-k,k?3.03:1.26,0x525857,8,M.TILE,k?.32:4.33)
      b.cyl(0,y+4.01,0,7.582-k,.068,0xffbf6f,8,M.NEON)
    }
    b.cyl(0,12.79,0,.36,1.58,0xe2ac62,9,M.METAL,.07)
    b.origin()
    return
  }
  const hall=q.osm===2578180506,beach=q.osm===2667381954||q.osm===2667381956
  const levels=height>8?2:1
  for(let f=0;f<levels;f++){
    const h=(height-.72)/levels,y=h*f
    b.box(0,y+.29,0,w,.69,l,0xa89480,M.WALL)
    b.box(0,y+h*.5,0,w-.48,h-.11,l-.38,hall?0x818879:glass,hall?M.STONE:M.PANE)
    for(let sign of [-1,1]){
      for(let j=-w/2+.3;j<=w/2;j+=3.65)b.box(j,y+h*.553,sign*(l*.5-.15),.23,h*.93,.37,ivory)
      for(let j=-l/2+.29;j<=l/2;j+=3.68)b.box(sign*(w*.5-.166),y+h*.553,j,.415,h*.93,.216,beach?rope:0x787061)
      b.box(0,y+h-.228,sign*l*.5,w+.6,.079,.168,0xffd991,M.NEON)
    }
    b.box(0,y+h-.054,0,w+.93,.255,l+.84,ivory)
  }
  b.box(0,height-.45,0,w+1.18,.452,l+1.91,beach?green:carbon,M.ROOF)
  if(beach){
    b.plane(0,height-.181,0,w-.42,l-.12,0x7e9944,M.GRASS)
    for(let j=-w/2+.8;j<w/2;j+=1.67)b.box(j,height-.52,l*.5+.99,.171,.44,1.879,rope)
    for(let j=-w/2+1;j<w/2;j+=3.31)b.cyl(j,height*.454,l*.5+1.701,.118,height,rope,8)
  }
  for(let d of [-1,1]){
    const width=hall?14.8:min(w*.81,9.4),h=hall?2.33:1.367
    b.box(0,height-1.51,d*(l/2+.372),width,h,.378,rope)
    b.wall(0,height-1.51,d*(l/2+.58),width-.12,h-.092,0xffffff,M.SIGN,d===1?0:PI,sg.get(q.label,hall?'#375d4b':'#574334','#fcebc4'))
  }
  b.origin()
}
function canopy(b,r,g){
  const {x,z}=aerostat
  b.origin(x,4.11,z)
  b.cyl(0,-.123,0,12.371,.243,0xaeaa9e,52,M.WALL)
  for(let i=0;i<5;i++)b.torus(0,.009,0,4.7+i*1.468,.039,i%2?0xb2a38c:0xe7d7bd,54)
  for(let i=0;i<=40;i++){
    if(i>=4&&i<=7||i>=19&&i<=21)continue
    const u=TAU*i/41
    b.cyl(11.58*cos(u),.487,11.58*sin(u),.048,.989,carbon,6)
    if(i!==3&&i!==18){
      b.beam([11.58*cos(u),1.01,11.58*sin(u)],[11.58*cos(u+TAU/41),1.01,11.58*sin(u+TAU/41)],.041,carbon,5)
      b.beam([11.58*cos(u),.68,11.58*sin(u)],[11.58*cos(u+TAU/41),.68,11.58*sin(u+TAU/41)],.029,0xffc296,5,M.NEON)
    }
  }
  for(let d of [-1,1]){
    b.cyl(5+d*1.89,1.83,10,.124,3.73,carbon,9)
    b.box(5,3.286,10,4.497,1.117,.297,carbon)
    b.wall(5,3.286,10+d*.155,4.417,1.03,0xffffff,M.SIGN,d<0?PI:0,r.signs.get('东湖彩旦','#ad3528','#fff8ca','board'))
  }
  b.origin()
  // Local geometry moves as a single object. Tether extends only to the pad.
  const v=new Batch()
  const pt=(i,j)=>{
    const a=TAU*i/64,u=PI*(j/36-.5),radius=11.5*cos(u)
    return [radius*cos(a),18.52+11.5*sin(u),radius*sin(a)]
  }
  for(let j=0;j<36;j++)for(let i=0;i<64;i++){
    let cloth=j===15||j===21?0xfcbe5b:j>=16&&j<=20?ivory:j<9||j>26?0xe33f31:Math.floor(i/4)%2?ivory:0xeb5334
    v.face(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),tint(cloth,1-.066*cos(i*TAU/4+.62)),M.LIGHT)
    if(i%4===0&&j<22)v.beam(pt(i,j),pt(i,j+1),.025,0xf5d1b4,4)
  }
  v.torus(0,.672,0,3.54,.037,ivory,64)
  v.torus(0,1.189,0,3.55,.055,steel,64,M.METAL)
  v.cyl(0,-.169,0,3.68,.297,0xbe3527,56,M.METAL)
  v.cyl(0,-.033,0,3.66,.047,0xa19785,56,M.WALL)
  v.cyl(0,.22,0,3.576,.431,red,56,0,3.576,0,false)
  v.torus(0,-.26,0,3.647,.053,0xffb06b,48,M.NEON)
  v.cyl(0,.531,0,1.083,1.122,carbon,24)
  for(let i=0;i<32;i++){
    const point=(m,y)=>[m*cos(TAU*i/32),y,m*sin(TAU*i/32)]
    v.beam(point(3.552,0),point(3.552,1.21),.032,carbon,5)
    if(i%2===0){
      v.beam(point(3.552,1.18),point(3.901,3.18),.023,carbon,5)
      v.beam(point(3.901,3.18),pt(i*2,8),.025,0x695b55,5)
      v.beam(point(3.647,-.249),point(.093,-1.14),.035,carbon,5)
    }
  }
  v.torus(0,3.18,0,3.912,.063,red,40)
  const air=v.mesh(r.mat,r.scene,'东湖彩旦 · 球囊与吊篮')
  const cord=new Batch()
  cord.cyl(0,.5,0,.049,1,carbon,6)
  const cable=cord.mesh(r.mat,r.scene,'湖心岛 · 系留缆绳')
  cable.position.set(x,4.121,z)
  r.aerostat=(p)=>{
    const d=hypot(p.x-x,p.z-z)
    const visible=d<6200
    air.visible=visible
    if(!visible){cable.visible=false;return}
    const y=p.lookout?.balloon?p.y:4.45+150*clamp((d-130)/260,0,1)
    air.position.set(x,y,z)
    cable.visible=y>5.188
    cable.scale.y=max(.01,y-5.19)
  }
  g.lookouts.push(aerostat)
}
function marina(b,r,g){
  for(const q of g.mooring.parts){
    b.origin(q.x,q.y,q.z,q.t)
    const L=q.l,W=q.w*.5,H=q.Y-q.y,
      pt=(u,d,v)=>[u,H*u/L+d,v]
    for(let s of [-1,1]){
      b.face(pt(-.15,-.382,s*W),pt(L+.15,-.382,s*W),pt(L+.15,0,s*W),pt(-.15,0,s*W),0x533d38,M.WALL,L,.382)
      b.beam(pt(0,.006,s*W),pt(L,.006,s*W),.041,ivory,5)
      if(abs(H)>.2){
        b.beam(pt(0,.97,s*W),pt(L,.97,s*W),.053,steel,7,M.METAL)
        for(let x=0;x<L;x+=1.91)b.beam(pt(x,0,s*W),pt(x,.97,s*W),.043,steel,5)
      }
    }
    b.face(pt(-.127,0,-W),pt(L+.127,0,-W),pt(L+.127,0,W),pt(-.127,0,W),q.w>2?0xaf5039:0xd16a47,M.WALL,L,W*2)
    b.face(pt(L+.12,-.38,-W),pt(L+.12,-.38,W),pt(L+.12,0,W),pt(L+.12,0,-W),0x573833)
    for(let d=0;d<L;d+=3.480){
      b.cyl(d,-.942+H*d/L,0,.234,1.57,0x333c43,7)
      if(q.w>2){
        b.cyl(d,.176+H*d/L,W-.08,.064,.572,carbon,7)
        b.cyl(d,.49+H*d/L,W-.08,.079,.123,0xffdc9a,8,M.NEON)
      }
    }
  }
  for(const q of g.mooring.craft){
    b.origin(q.x,.12,q.z,q.t)
    const trim=[0xec3840,0x345ab9,0x41b6ad,0xffb24e,0x36789c,0x24706c][q.variant],t=q.variant%2?.77:-.97
    b.loft([[[-3,-.296,-.196],[1.79,-.296,-.636],[2.686,-.296,0],[1.79,-.296,.636],[-3,-.296,.196]],
      [[-3.98,.55,0],[-2.3,.595,-1.102],[3.22,.58,-.91],[3.22,.58,.91],[-2.3,.595,1.102]]],ivory)
    for(let s of [-1,1])b.beam([-2.26,.45,s*1.106],[3.2,.49,s*.91],.069,trim,5)
    b.box(.566,.607,0,3.53,.13,1.69,0x645644)
    b.box(1.96,.756,0,.732,.25,1.473,trim)
    b.cyl(-.991,4.584,0,.046,8.12,steel,6,M.METAL)
    if(q.variant===0||q.variant===3||q.variant===4){
      b.tri([-.991,8.55,0],[-.991,1.68,0],[2.44,1.68,t],0xfbf3df)
      b.tri([-.991,8.55,0],[-.99,6.12,.029],[.184,6.124,t*.351+.019],trim)
      b.tri([-1.141,7.1,0],[-3.34,1.37,0],[-1.141,1.672,0],0xffeedf)
      b.beam([-.991,1.65,0],[2.54,1.65,t],.051,steel,6)
    }else{
      b.beam([-1,1.26,0],[2.34,1.26,.123],.139,trim,6)
      b.beam([-1,8.56,0],[-3.43,.596,0],.017,steel,4)
      b.beam([-1,8.56,0],[3.22,.596,0],.017,steel,4)
    }
  }
  b.origin()
}
function camp(b,g){
  const rand=rnd(319052)
  b.polygon(g.data.sightRings[2061726244],4.011,0xf6dab0,M.SAND)
  const fit=(x,z)=>inSand(g,x,z)&&!g.wet(x,z)&&!g.collision(x,z,3.5)&&!(g.nearest(x,z,{radius:5,maxKind:7,valid:r=>!(r.f&4)})?.d<3.5)
  for(let i=0;i<20;i++){
    const x=9299+i*12.78,z=x<9439?-2265+(x-9299)*.549:-2197+(x-9439)*.31
    const V=x<9439?.473:.329
    if(fit(x,z)){
      b.origin(x,4.044,z,V)
      b.box(0,0,0,7.58,.193,6.98,0xad825e,M.WALL)
      for(let s of [-1,1]){
        b.face([3.156*s,0,-3],[3.156*s,0,3],[0,4.158,3],[0,4.158,-3],s===1?0xf0d9b3:0xfff5dc,M.WALL,4.86,6)
        b.beam([3.54*s,.12,3.206],[0,4.231,3.206],.073,rope,7)
        b.beam([3.46*s,.12,-3.064],[0,4.18,-3.064],.074,rope,6)
        b.beam([3.5*s,.14,3.15],[3.5*s,.14,-3.21],.054,rope,6)
        b.tri([s*3.14,0,3],[s*1.651,0,3],[0,4.131,3],0xeacf99)
        b.box(1.01*s,.332,1.13,1.43,.511,2.613,canvas)
        b.box(1.01*s,.611,.32,1.093,.239,.754,0xf1dec3)
        for(let u=.1;u<1;u+=.14)b.ball(3.39*s*u,4.12-3.93*u,3.27,.073,.086,.073,0xffbe68,5,3,M.BULB)
      }
      b.tri([-3.192,0,-3],[3.192,0,-3],[0,4.158,-3],0xcca67c)
      b.beam([0,4.191,3.41],[0,4.191,-3.41],.059,rope,6)
    }
  }
  for(let i=0;i<38;i++){
    const x=9292+i*7.04,z=(x<9439?-2242.5+(x-9292)*.481:-2171.6+(x-9439)*.318)+rand()*3
    if(!fit(x,z))continue
    b.origin(x,4.03,z,.36+.24*rand())
    b.cyl(0,1.29,0,.051,2.73,rope,7)
    for(let j=0;j<12;j++){
      const p=k=>[2.283*cos(TAU*k/12),2.26,2.283*sin(TAU*k/12)]
      b.tri(p(j),[0,3.339,0],p(j+1),j%2?canvas:i%4?0xd9b790:0xf88968)
    }
    for(const s of [-1,1]){
      b.box(s*.837,.247,.53,.733,.196,1.86,0xf9f0dc)
      b.beam([s*.837,.331,-.314],[s*.837,.78,-.852],.282,0xcaa578,4)
    }
  }
  b.origin()
}
export function islands(r,g){
  if(!g.data.sightRings)return
  const b=new Batch()
  canopy(b,r,g)
  camp(b,g)
  marina(b,r,g)
  const m=b.mesh(r.mat,r.scene,'东湖沙滩 · 帆船基地')
  g.isle=true
  if(m)r.limit(m,3820)
}
