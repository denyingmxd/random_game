import {M,tint} from './mesh.js'
import {eaves} from './temples.js'
import {PI,cos,sin,hypot,round} from './geo.js'

const granite=0xa26b52,band=0xc79774,roof=0x3e454a
function arch(b,x,w,h,crown,depth){
  const n=w<3?12:24,thick=w<3?.35:.67
  const pt=(s,d,off=0)=>[x+(w+off)*cos(s),h+(w+off)*sin(s),d]
  for(let j=0;j<n;j++){
    const a=j*PI/n,t=(j+1)*PI/n
    const p=pt(a,-depth),q=pt(t,-depth),r=pt(t,depth),s=pt(a,depth)
    b.face(p,q,r,s,0x774733,M.SANDSTONE,w*PI/n,2*depth)
    for(const d of [-1,1]){
      const a1=pt(a,d*depth),b1=pt(t,d*depth)
      b.face(a1,b1,[b1[0],crown,b1[2]],[a1[0],crown,a1[2]],granite,M.SANDSTONE,w*PI/n,crown-h)
      const z=d*(depth+.042)
      b.face(pt(a+.003,z),pt(t-.003,z),pt(t-.003,z,thick),pt(a+.003,z,thick),j%2?band:0xb98766,M.WALL,.86,thick)
      if(j%2===0)b.beam(pt(a,z+d*.07,thick*.6),pt(t,z+d*.07,thick*.6),.044,0xffbc72,4,M.NEON)
    }
  }
  for(let k of [-1,1])for(let d of [-1,1]){
    b.box(x+(w+thick*.5)*k,h/2,d*(depth+.018),thick,h,.13,band,M.WALL)
    b.box(x+(w+thick*.44)*k,h-.14,d*(depth+.12),thick*1.36,.24,.21,0xd5a382)
  }
}

// The rebuilt Iron Gate spans Qingchuan Avenue. The museum lists a 15 m
// central opening and 26 m overall height. Smaller arches and trim are modelled.
export function tieMen(b,q,sg){
  b.origin(-1052.73,q.base,-966,.11849)
  const d=6.05
  for(const [a,c] of [[-12.38,-7.55],[7.55,12.38],[16.6,20.7]]){
    b.box((a+c)/2,7.81,0,c-a,16.5,2*d,granite,M.SANDSTONE)
    b.box((a+c)/2,.676,0,c-a+.04,1.39,2*d+.11,0x6c5247,M.SANDSTONE)
  }
  arch(b,0,7.55,7.45,16.06,d)
  for(let k of [-1,1])arch(b,k*14.49,2.11,3.56,16.06,d)
  b.box(4.16,16.04,0,34.036,.37,12.64,band,M.SANDSTONE)
  b.box(4.04,16.57,0,33.87,.89,12.3,granite,M.SANDSTONE)
  for(let k of [-1,1]){
    b.box(-14.768,16.325,k*3.721,3.85,1.41,4.604,granite,M.SANDSTONE)
    b.box(-19.251,2.317,k*2.824,4.08,4.82,6.26,granite,M.SANDSTONE)
    b.box(-18.69,5.19,k*5.973,4.625,10.61,.21,granite,M.SANDSTONE)
  }
  for(let k of [-1,1]){
    for(let j=-11;j<=14;j++){
      b.box(j*1.458-.43,17.27,k*5.9,.896,.64,.61,granite,M.SANDSTONE)
      b.box(j*1.458-.43,17.615,k*5.9,.97,.085,.68,band)
    }
    for(let j of [-15.68,-10.1,10.1,18.6]){
      b.box(j,.83,6.4*k,.34,.41,.52,0x45362e)
      b.box(j,1.009,6.45*k,.216,.083,.359,0xffbc71,M.LAMP)
    }
  }
  const beam=0x305b53,verm=0x942817
  for(let floor=0;floor<2;floor++){
    const w=floor?15.84:20.72,l=floor?7.19:9.57,y=floor?20.49:16.97,h=floor?2.9:3.22
    if(floor)b.box(0,y+.38*h,0,w*.86,h*.795,l*.815,0x522f29)
    else{
      for(let d of [-1,1]){
        b.box(0,y+.38*h,d*2.762,w*.86,h*.795,2.275,0x522f29)
        b.box(0,y+.395*h,d*1.595,w*.86,h*.789,.087,0x842b21)
        for(let i=-4;i<=4;i++){
          b.box(i*1.945,y+1.28,d*1.546,.16,2.56,.16,0x642921)
          b.box(i*1.945+.76,y+1.477,d*1.51,.21,.38,.14,0xffce7e,M.LAMP)
        }
      }
      for(let i=-4;i<=4;i++)b.box(i*1.927,y+2.626,0,.154,.21,3.541,beam)
    }
    b.box(0,y+h-.43,0,w+.45,.62,l+.49,beam)
    b.box(0,y+h-.24,0,w+.58,.089,l+.56,0xffbc5c,M.NEON)
    b.box(0,y+h-.094,0,w+.75,.235,l+.73,verm)
    for(let k of [-1,1]){
      for(let j=-3;j<=3;j++){
        b.cyl(j*w/6,y+h*.43,k*l*.5,.17,h*.919,verm,9)
        for(let f of [0,1])b.box(j*w/6,y+h-.88+f*.113,k*(l*.5+.097),.51+f*.33,.16,.55,0x48968c)
        if(j===3)continue
        for(let n=1;n<=5;n++)b.box((j+n/6)*w/6*.852,y+h*.4,k*(l*.409),.06,h*.74,.094,0xcd6840)
        b.box((j+.5)*w/6,y+h*.48,k*(l*.41),w/6*.84,.071,.078,0xc68354)
        if(floor===0&&(j===-3||j===2)){
          b.ball((j+.5)*w/6,y+1.61,k*(l*.5+.2),.354,.488,.354,0xff4923,11,7,M.NEON)
          b.cyl((j+.5)*w/6,y+1.038,k*(l*.5+.2),.048,.25,0xffcc7a,6)
        }
      }
      const label=sg.get('铁 门 关','#282c2c','#ffd478','serif')
      if(!floor){
        b.box(0,y+1.43,k*(l*.5+.22),4.69,1.54,.22,0xd3a45f)
        b.wall(0,y+1.43,k*(l*.5+.351),4.51,1.373,0xffffff,M.SIGN,k<0?PI:0,label)
      }
    }
    eaves(b,0,y+h,0,w+4.12,l+2.87,floor?2.38:1.99,roof,1.25,.12,1)
  }
  b.origin()
}

function ring(b,p,low,top,color,kind,trim=false){
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const x=p[j],z=p[j+1],X=p[i],Z=p[i+1],dx=X-x,dz=Z-z
    const l=hypot(dx,dz)
    if(l<.01)continue
    b.face([x,low,z],[X,low,Z],[X,top,Z],[x,top,z],color,kind,l,top-low)
    if(!trim)continue
    b.beam([x,top,z],[X,top,Z],.165,0xe8e3d8,5)
    b.beam([x,low+.42,z],[X,low+.42,Z],.095,0xffda90,4,M.NEON)
    const n=Math.max(1,round(l/4))
    for(let k=0;k<n;k++){
      const f=k/n
      b.cyl(x+f*dx,(top+low)/2,z+f*dz,.197,top-low,0xbeb3a2,6,M.METAL)
    }
  }
}
export function terminal(b,q,sg){
  const p=q.p.slice(2),base=q.base,h=base+4.87
  b.origin()
  b.polygon([p],base+.195,0xded5c7,M.PAVE)
  b.polygon([p],h,0xe3e6df,M.WALL)
  ring(b,p,h,h+.562,0x296577,M.METAL)
  ring(b,p,h+.562,h+.847,0xf6f3dd,M.METAL)
  ring(b,p,h+.847,q.top,0x14405a,M.METAL)
  b.polygon([p],q.top,0x879ba5,M.ROOF)
  b.origin(-51.5,base,-340,.674)
  for(const [u,v,w,d]of q.kiosks){
    b.box(u,2.52,v,w,4.8,d,0x447687,M.PANE)
    b.box(u,.588,v,w+.14,.94,d+.15,0xc2c5c0,M.STONE)
    for(let side of [-1,1]){
      for(let j=-2;j<=2;j++){
        b.box(u+side*w*.504,2.374,v+d*j*.233,.123,4.786,.104,0xc2cac6,M.METAL)
        b.box(u+w*j*.233,2.489,v+side*d*.503,.127,4.771,.114,0xbbc7be,M.METAL)
      }
      b.box(u,3.73,v+side*d*.51,w+.476,.529,.374,0x135776,M.METAL)
      b.wall(u,3.752,v+side*(d*.51+.193),2.77,.479,0xffffff,M.SIGN,side<0?PI:0,sg.get('武 汉 轮 渡','#124d61','#fffad5','serif'))
    }
  }
  for(let i of [-17.58,-7.57,2.35,13.41]){
    const d=i<1?3.19:4.49
    for(let v of [d,-6.745]){
      b.cyl(i,2.51,v,.279,4.792,0xe8e4d2,10,M.METAL)
      b.cyl(i,.53,v,.341,.939,0x16506a,10)
      b.cyl(i,4.542,v,.544,.5,0x2e6b70,10,M.METAL)
    }
    b.box(i,4.764,-1.324,.372,.249,11.72,0x829597,M.METAL)
    b.box(i,4.626,-1.245,.108,.066,8.22,0xffebc5,M.NEON)
  }
  b.box(14.23,4.043,-.73,.216,1.125,8.31,0x23536a)
  b.wall(14.351,4.035,-.73,8.128,.994,0xffffff,M.SIGN,-PI/2,sg.get('中华路 · 轮渡码头','#124d61','#fffae3','serif'))
  b.origin()
}

export function arcade(b,q,sg){
  b.origin()
  const p=q.p.slice(2),lo=q.base+q.skipTo
  const mall=q.osm===2630505302
  if(q.quay){
    ring(b,p,q.base,q.top,0x995a3d,M.BRICK,true)
    b.polygon([p],q.top,0x999184,M.WALL)
    return
  }
  for(let f of q.feet)ring(b,f,q.base-.03,lo,0x4f7284,M.PANE,true)
  b.polygon([p],lo,0xada597,M.METAL)
  ring(b,p,lo,lo+.73,0xb6aaa2,M.METAL)
  ring(b,p,lo+.73,q.top,mall?0xe2cfba:0x8db5bd,mall?M.WHITE:M.GLASS,true)
  b.polygon([p],q.top,0xbfb7ad,M.ROOF)
  // Storey-height bands, support lighting and signs on the approach faces.
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
    const x=p[j],z=p[j+1],X=p[i],Z=p[i+1]
    const a=Math.atan2(Z-z,X-x),l=hypot(X-x,Z-z)
    if(l<9)continue
    b.origin((x+X)/2,0,(z+Z)/2,a)
    for(let h=lo+4.2;h<q.top-1;h+=4.65)b.box(0,h,0,l,.42,.86,0xa69175,M.METAL)
    if(l>28)for(let sign of [-1,1]){
      const w=Math.min(l*.69,mall?23:16),h=mall?3.3:1.77,z=sign*.56
      b.box(0,lo+h*.7+.87,z,w+.43,h+.3,.29,0x746650)
      b.wall(0,lo+h*.7+.87,z+sign*.168,w,h,0xffffff,M.SIGN,sign<0?PI:0,
        sg.get(q.label,mall?'#4c423b':'#166478','#fff0cc'))
    }
    b.origin()
  }
}
