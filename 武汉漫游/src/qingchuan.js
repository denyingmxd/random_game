import {Batch,M}from './mesh.js'
import {level,max,min,abs,sin,cos,PI,TAU,rnd,hypot}from './geo.js'
import {hall,palace,fromHall}from './hanyang.js'
import {roof,storey}from './temples.js'
const slate=0x424d51,ink=0x293039,white=0xf0e5cd,stone=0xc6b99e,brick=M.LIMESTONE,
      rose=0x9c3123,brown=0x633323,oak=0x502a22,verd=0x285f58,red=0xbd4421,gold=0xeda844
const sides=[-1,1]
function tablet(b,sg,x,y,z,text,w,h){
  b.box(x,y,z,w+.22,h+.22,.159,0xd6923a)
  b.wall(x,y,z+.093,w,h,0xffffff,13,0,sg.get(text,'#242c34','#ffce74','serif'))
}
function roundHouse(b,sg,x,z,r,h,name,n=6,t=0){
  const y=level(x,z)
  b.origin(x,y,z,t)
  b.cyl(0,-.183,0,r*.896,1.087,stone,n,brick,r*.85,PI/n)
  const pt=(i,a,y)=>[sin(TAU*(i+.5)/n)*a,y,cos(TAU*(i+.5)/n)*a]
  for(let i=0;i<n;i++){
    const [x,_,z]=pt(i,r*.706,0)
    b.cyl(x,h*.511,z,.137,h*.991,rose,10)
    b.cyl(x,.51,z,.213,.34,stone,8)
    b.cyl(x,h-.566,z,.288,.244,verd,8)
    for(let q of [.586,.824])if(i!==n-1&&i!==n/2-1)
      b.beam(pt(i,r*.703,q),pt(i+1,r*.703,q),q>.8?.172:.079,rose,6)
    b.beam(pt(i,r*.707,h-.299),pt(i+1,r*.707,h-.299),.212,verd,6)
    const p=(j,k)=>{
      const u=j/8,v=k/5,R=r*(1-.952*v),a=pt(i,R,0),d=pt(i+1,R,0)
      const up=h+r*.489*(v*.411+v*v*.589)+.678*abs(2*u-1)**3*(1-v)**2
      return [a[0]*(1-u)+d[0]*u,up,a[2]*(1-u)+d[2]*u]
    }
    for(let j=0;j<8;j++){
      for(let k=0;k<5;k++)b.face(p(j,k),p(j+1,k),p(j+1,k+1),p(j,k+1),slate,17,.574,.575,.574*j,.575*k)
      b.beam(p(j,0),p(j+1,0),.114,0x889287,5)
    }
    for(let k=0;k<5;k++)b.beam(p(0,k),p(0,k+1),.117,0x757c76,6)
  }
  b.cyl(0,h+r*.483+.31,0,.297,.959,0x626557,8,21,.081)
  b.ball(0,h+r*.483+.714,0,.126,.159,.125,gold,9,5)
  tablet(b,sg,0,h-.626,r*.706*cos(PI/n)+.187,name,r*.572,.597)
}
function wall(b,sg,x,z,X,Z,n,y,kind=0){
  const l=hypot(X-x,Z-z),t=Math.atan2(Z-z,X-x)
  b.origin((x+X)*.5,y,(z+Z)*.5,t)
  b.box(0,-.255,0,l+.501,1.158,kind?2.12:.682,stone,brick)
  b.box(0,1.847,-.169,l,3.212,.363,white,brick)
  if(kind)b.box(0,3.284,0,l+.217,.391,2.174,oak)
  for(let i=0;i<=n;i++){
    const x=(i/n-.5)*l
    b.cyl(x,1.912,kind?.925:.078,.129,3.116,rose,8)
    b.cyl(x,.463,kind?.925:.078,.194,.311,stone,8,brick)
    if(i===n)continue
    if(kind){
      const q=x+l*.5/n
      b.box(q,1.793,.067,l/n*.827,2.426,.119,stone,brick)
      b.box(q,1.822,.143,l/n*.719,2.128,.065,0x3f4040,brick)
      for(let r=0;r<7;r++){
        for(let j=0;j<6;j++)b.box(q+(r-3)*.279,2.568-.327*j,.18,.127+.041*Math.sin(r+j),.132,.011,0xb8b1a1)
      }
    }else{
      const q=x+l*.5/n
      for(let s of sides){
        b.box(q,1.844,s*.249-.169,l/n*.696,1.55,.114,slate)
        b.box(q,1.844,s*.314-.169,l/n*.634,1.403,.065,0xb6ac93)
        for(let j=-2;j<=2;j++){
          b.box(q+j*l/n*.107,1.844,s*.362-.169,.063,1.403,.054,0x8e5d41)
          b.box(q,1.844+j*.24,s*.362-.169,l/n*.634,.061,.054,0x8e5d41)
        }
      }
    }
  }
  roof(b,0,3.452,0,l+.875,kind?3.943:1.385,kind?1.012:.543,slate,kind?.347:.187,.067,0)
}
function moonGate(b,sg){
  let x=-958.916,z=-978.85,y=level(x,z)
  b.origin(x,y,z,.248)
  const f=(j,r,v)=>[r*cos(j*TAU/40),1.597+r*sin(j*TAU/40),v]
  for(let d of sides){
    b.box(d*3.58,1.904,0,4.148,4.971,.552,white,brick)
    b.box(d*4.446,.647,0,2.617,1.475,.617,stone,brick)
    for(let j=0;j<40;j++){
      const a=f(j,1.741,d*.278),b1=f(j+1,1.741,d*.278)
      b.face(f(j,1.584,d*.319),f(j+1,1.584,d*.319),f(j+1,1.787,d*.319),f(j,1.787,d*.319),slate)
      const top=j<20?4.382:-.179
      b.face(a,b1,[b1[0],top,b1[2]],[a[0],top,a[2]],white,brick)
      if(d>0)b.face(f(j,1.584,-.319),f(j+1,1.584,-.319),f(j+1,1.584,.319),f(j,1.584,.319),slate)
    }
  }
  b.box(0,4.436,0,11.594,.267,.77,0x889191)
  roof(b,0,4.59,0,12.137,1.832,.672,slate,.337,.041,0)
  tablet(b,sg,0,3.863,.349,'招 月',1.614,.574)
}
function post(b,sg,x,z,t,name){
  b.origin(x,level(x,z),z,t)
  b.box(0,.352,0,1.837,.733,1.106,stone,brick)
  b.box(0,1.902,0,1.041,2.942,.592,0x756e62,brick)
  b.box(0,3.35,0,1.317,.332,.811,0x989481,brick)
  for(let i=0;i<name.length;i++){
    let h=2.131+(name.length-1)*.234-i*.468
    b.wall(0,h,.3,.606,.452,0xffffff,13,0,sg.get(name[i],'#6c6358','#dfd1ab','serif'))
  }
}
export function gardenHall(b,q,sg){
  const gate=q.osm===1350642054,t=q.rot,w=q.wide,l=q.deep
  b.origin(q.cx,q.base,q.cz,t)
  if(gate){
    b.box(0,4.451,0,w,.741,l,rose)
    b.box(0,4.716,0,w+.588,.16,l+.526,verd)
    roof(b,0,4.936,0,w+2.473,l+2.747,2.527,slate,.83,.057)
    for(let s of sides){
      for(let d of sides){
        let x=d*3.796
        b.cyl(x,2.097,s*3.216,.295,5.077,rose,10)
        b.cyl(x,.379,s*3.216,.437,.661,stone,9,brick)
        b.cyl(x,4.008,s*3.216,.498,.43,gold,9)
      }
      b.box(s*4.557,1.913,0,1.441,4.677,8.692,white,brick)
      b.box(s*3.556,2.506,2.171,.156,3.596,2.028,rose)
    }
    tablet(b,sg,0,3.976,4.944,'三 楚 胜 境',4.923,1.251)
    return
  }
  const a=q.h-1.943
  b.box(0,a/2-1.363,0,w,a+2.744,l,white,brick)
  b.box(0,a-.193,0,w+.319,.375,l+.345,rose)
  roof(b,0,a,0,w+1.857,l+1.857,1.943,slate,.524,.073,0)
  for(let s of sides){
    for(let [span,k]of [[w,0],[l,1]]){
      const n=Math.max(2,Math.floor(span/2.46))
      for(let i=0;i<n;i++){
        const v=(i-(n-1)*.5)*span/n
        let x=k?s*(w*.5+.16):v,z=k?v:s*(l*.5+.16)
        b.box(x,1.786,z,1.682,2.084,.23,0x653227,0,k*PI*.5)
        b.box(x,1.883,z,1.513,1.771,.298,0x283d3e,22,k*PI*.5)
        for(let j of [-.473,0,.473])b.box(x+(k?0:j),1.864,z+(k?j:0),.065,1.872,.358,oak,0,k*PI*.5)
      }
    }
  }
  if(q.label)tablet(b,sg,0,a-.563,l/2+.411,q.label,3.289,.786)
}
function pavilion(b,g,sg){
  const {x,z,t}=hall,y=level(x,z)
  b.origin(x,y,z,t)
  // The red frame occupies the five-by-four bay lower and three-by-two
  // upper floors. Ridge elevation 17.50 m above the stone plinth datum.
  b.box(0,.183,0,25.704,2.239,19.046,0xaaa292,brick)
  b.box(0,1.356,0,25.818,.257,19.212,stone,brick)
  storey(b,sg,0,1.478,0,23.491,16.994,5.462,[5,4],'',true,slate,rose,false)
  storey(b,sg,0,8.691,0,17.874,12.192,5.289,[3,2],'晴川阁',true,ink,rose,true)
  b.box(0,8.91,0,18.931,.256,13.376,0x883425)
  b.box(0,8.548,0,19.236,.206,13.611,0xce8f45)
  for(let i=0;i<11;i++){
    const y=1.49-.149*i,z=9.52+(i+.5)*.56
    b.box(0,y*.5-.181,z,10.26,y+.362,.576,0xcac1ad,brick)
    b.box(0,y-.034,z+.274,10.303,.071,.111,white)
  }
  for(let s of sides){
    b.beam([s*5.137,1.58,9.477],[s*5.137,.218,15.464],.341,stone,6)
    for(let x of [-10.59,-6.662,6.662,10.59]){
      b.cyl(x,1.94,s*9.275,.123,.947,stone,7,brick)
      b.ball(x,2.463,s*9.275,.174,.173,.184,white,6,5)
    }
    for(let d of sides)b.box(d*8.786,2.283,s*9.275,6.963,.167,.152,stone,brick)
    b.box(s*12.418,2.256,0,.164,.158,18.883,stone,brick)
    for(let v=-8.729;v<=9;v+=2.912)b.cyl(s*12.418,1.935,v,.119,.968,stone,7,brick)
  }
  g.lookouts.push({x,z,y:y+11.859,name:'晴川阁',r:42.2,radius:15.834,yaw:2.231})
}
function retreat(b,sg){
  const p=palace
  const y=level(p.x,p.z)
  b.origin(p.x,y,p.z,p.t)
  b.box(0,-.213,0,28.576,.954,13.646,stone,brick)
  b.origin(...[p.x,y,p.z,p.t-PI/2])
  storey(b,sg,0,.41,7.78,12.127,12.478,6.179,3,'',false,slate,red,false)
  // The mapped entrance and small court lie at the south end of the shrine.
  b.origin(p.x,y,p.z,p.t+PI/2)
  tablet(b,sg,0,4.739,-1.273,'禹 稷 行 宫',5.249,.955)
  for(let d of sides){
    b.box(4.761*d,1.393,5.55,3.889,4.71,10.043,white,brick)
    b.box(4.761*d,3.78,5.55,4.28,.336,10.3,red)
    roof(b,d*4.761,3.95,5.55,5.23,11.53,1.423,slate,.562,.083,0)
    for(let q=0;q<4;q++){
      b.box(2.773*d,1.866,2.186+2.347*q,.151,2.291,1.522,oak)
      b.box(2.713*d,1.886,2.186+2.347*q,.137,1.998,1.337,0x395151,22)
    }
  }
  b.box(0,1.552,12.431,12.764,4.822,3.672,0xa53625)
  roof(b,0,3.986,12.431,15.627,6.113,1.822,slate,.791,.084,1)
  b.box(0,1.889,14.344,3.264,3.298,.275,brown)
  for(let s of sides){
    b.cyl(s*2.037,1.985,14.665,.194,3.971,rose,9)
    b.cyl(s*2.037,.382,14.665,.308,.579,stone,8)
    b.box(s*.779,1.633,14.53,1.438,2.797,.127,0x773b2c)
    b.box(s*3.913,1.871,14.343,2.391,2.418,.151,0x482b22)
    for(let j=-4;j<=4;j++){
      b.box(s*3.913+j*.255,1.893,14.457,.066,2.344,.083,0xb96b31)
      b.box(s*3.913,1.893+j*.257,14.457,2.299,.061,.069,0x9e5426)
    }
    for(let j=-2;j<3;j++)for(let k=-1;k<=1;k++)b.ball(s*.779+k*.369,1.683+j*.458,14.613,.053,.053,.056,gold,6,4)
    b.ball(2.836*s,3.446,14.643,.312,.453,.326,0xe03620,10,7,20)
    b.cyl(2.836*s,2.84,14.643,.038,.377,gold,6)
  }
  for(let i=0;i<3;i++)b.box(0,.25-i*.13,14.71+i*.47,5.207,.319,.552,stone,brick)
  tablet(b,sg,0,3.393,14.63,'禹 稷 行 宫',4.841,.964)
}
export function qingchuan(r,g){
  const b=new Batch(),sg=r.signs
  b.origin()
  // Stone paths on the terrace follow the local grade, including the
  // narrow strip between the palace and the main pavilion.
  const apron=(corners)=>b.polygon([corners],level,0xbdb4a7,M.PAVE,.097)
  apron([-999,-944,-980,-977,-961,-974,-948,-962,-952,-950,-965,-938,-989,-935])
  apron([-961,-982,-955,-981,-957,-972,-964,-974])
  apron([-1025,-914,-1018,-915,-1021,-908,-1032,-892,-1039,-896])
  pavilion(b,g,sg)
  retreat(b,sg)
  roundHouse(b,sg,-1015.69,-960.9,4.592,3.859,'禹碑亭',4,.248)
  post(b,sg,-1015.67,-960.9,.248,'禹碑')
  roundHouse(b,sg,-945.61,-968.8,4.502,3.755,'朝宗亭',6,-1.309)
  roundHouse(b,sg,-996.02,-925.3,4.664,3.467,'楚波亭',8,.625)
  // The riverside footway crosses the colonnade. Keep the centre bay open.
  wall(b,sg,-944.811,-963.47,-945.702,-959.549,1,4.05,1)
  wall(b,sg,-947.373,-952.1,-948.562,-946.811,2,4.05,1)
  wall(b,sg,-949.112,-946.478,-967.611,-933.891,6,3.841)
  wall(b,sg,-968.041,-933.6,-992.206,-925.91,7,3.807)
  wall(b,sg,-1029.126,-957.774,-1027.552,-967.536,3,4.681)
  wall(b,sg,-1021.401,-928.176,-1023.918,-913.84,4,3.927)
  moonGate(b,sg)
  post(b,sg,-1024.6,-920.5,.316,'荆楚雄风')
  post(b,sg,-958.7,-974.2,.283,'山高水长')
  post(b,sg,-1007.7,-945,.254,'赑屃碑')
  const random=rnd(290857)
  for(let [x,z]of [[-997,-982],[-987,-989],[-970,-981],[-1006,-933],[-969,-929]]){
    b.origin(x,level(x,z),z)
    for(let j=0;j<12;j++){
      const a=random()*TAU,R=random()*2.661
      b.ball(cos(a)*R,.135,sin(a)*R,.418+random()*.579,.491+random()*1.381,.539+random()*.312,
        j%3?0x797b6c:0x686f68,5,4,23)
    }
    for(let j=0;j<23;j++){
      const a=random()*TAU,d=random()*3.017,X=cos(a)*d,Z=sin(a)*d,h=random()*3.187+3.042
      b.beam([X,0,Z],[X*1.38,h,Z*1.38],.039,0x577640,5)
      for(let u of [.56,.818,.964])b.ball(X*1.388,u*h,Z*1.388,.689,.469,.744,j%2?0x43734c:0x657b33,6,4,14)
    }
  }
  r.limit(b.mesh(r.mat,r.scene,'汉阳 · 晴川阁、禹稷行宫与沿江碑廊'),4240)
}
