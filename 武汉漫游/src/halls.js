import {M,world}from './mesh.js'
import {roof}from './temples.js'
import {courtAngle}from './campus.js'
import {cos,sin,PI,max,hypot}from './geo.js'

const brick=M.LIMESTONE,stone=0xb6b0a2,cream=0xe7dcca,pale=0xf3e9d7,base=0x858984,
  crimson=0x6c2e20,framing=0x4a3d32,sash=0x336169,teal=0x16716d,jade=0x298270,
  blue=0x14737f,black=0x333a3b
const D=[-1,1]
// Each façade is in its own local frame. +z points out towards the visitor.
function label(b,sg,title,x,y,z,w,h,color='#d6c7a8',ink='#40261c'){
  b.box(x,y,z,w+.21,h+.132,.175,cream,brick)
  b.wall(x,y,z+.095,w,h,0xffffff,M.SIGN,0,sg.get(title,color,ink,'serif'))
}
function pane(b,x,y,z,w,h,vertical=1,frame=crimson){
  b.box(x,y,z,w+.213,h+.255,.165,pale,brick)
  b.box(x,y,z+.097,w,h,.09,frame)
  b.wall(x,y,z+.151,w-.164,h-.203,sash,M.PANE)
  b.box(x,y+h*.211,z+.16,w-.145,.072,.038,frame)
  for(let j=1;j<=vertical;j++)b.box(x+w*(j/(vertical+1)-.5),y,z+.16,.059,h-.18,.04,frame)
  b.box(x,y-h*.5-.116,z+.095,w+.474,.155,.428,stone,brick)
}
function sides(b,w,l,cb){
  const x=b.x,y=b.y,z=b.z,t=Math.atan2(b.sn,b.cs)
  for(let i=0;i<4;i++){
    b.origin(x,y,z,t+i*PI/2)
    cb(i,i%2?l:w,(i%2?w:l)*.5)
  }
  b.origin(x,y,z,t)
}
function surround(b,w,l,y,h,steps,scale=1,fill=0xc3bcad,doSides=true){
  b.box(0,y+h/2-5,0,w,h+10,l,fill,brick)
  b.box(0,y-1,0,w+.38,2.61,l+.38,base,brick)
  b.box(0,y+h-.14,0,w+.68,.47,l+.68,cream,brick)
  b.box(0,y+h-.64,0,w+.36,.24,l+.36,stone,brick)
  b.box(0,y+h-.398,0,w+.843,.099,l+.843,teal)
  const step=(h-.812)/steps
  sides(b,w,l,(i,W,Z)=>{
    if(!doSides&&i%2)return
    const n=max(2,Math.round((W-1.315)/(3.8*scale))),gap=(W-1.46)/n
    for(let j=0;j<n;j++)for(let k=0;k<steps;k++){
      pane(b,(j-(n-1)/2)*gap,y+(k+.56)*step,Z+.031,gap*.51,step*.616,1,framing)
    }
    for(let j=-1;j<=n;j+=n+1)b.box((W/2-.519)*(j<0?-1:1),y+h*.5,Z+.113,.674,h-.475,.39,cream,brick)
    for(let k=1;k<steps;k++)b.box(0,y+k*step+.193,Z+.107,W+.03,.184,.31,stone,brick)
  })
}
function entrance(b,sg,title,y,z,w,h){
  b.box(0,y+h*.52,z+.346,w+.61,h*1.07,.94,stone,brick)
  for(let i of [-1,0,1]){
    const x=i*w*.322
    b.box(x,y+h*.431,z+.865,w*.273,h*.843,.183,framing)
    for(let s of D){
      b.wall(x+s*w*.06,y+h*.493,z+.97,w*.104,h*.554,0x27515a,M.PANE)
      b.box(x+s*.114,y+h*.337,z+.989,.043,h*.19,.051,cream)
    }
  }
  for(let j of [-1.5,-.5,.5,1.5]){
    let x=j*w*.322
    b.cyl(x,y+h*.49,z+1.318,w*.023,h*.98,cream,10,brick)
    b.box(x,y+.442,z+1.318,w*.071,.884,w*.084,stone,brick)
    b.box(x,y+h-.482,z+1.318,w*.067,.262,w*.067,pale)
  }
  b.box(0,y+h+.063,z+.975,w+1.416,.44,2.491,pale,brick)
  b.box(0,y+h+.338,z+.957,w+1.661,.19,2.794,teal,M.TILE)
  label(b,sg,title,0,y+h-.28,z+1.881,w*.523,1.176)
}
function engineering(b,q,sg){
  const pos=world(6804.19,21.99,1133.1,courtAngle)
  const set=(x,z,t=0)=>b.origin(...pos(x,0,z),courtAngle+t)
  set(0,23.01)
  surround(b,83.64,13.763,6.332,9.712,2,1.117)
  roof(b,0,16.078,0,85.33,16.15,3.77,teal,.85,.107)
  for(let s of D){
    set(34.04*s,17.92)
    surround(b,15.164,22.621,5.94,10.72,2)
    roof(b,0,16.586,0,18.501,25.661,4.177,teal,.942,.027)
  }
  set(0,0,PI)
  surround(b,29.32,32.021,3.98,14.517,3,1.174,0xc3b9a6)
  b.box(0,1.827,0,29.723,4.364,32.423,stone,brick)
  b.box(0,4.167,0,30.165,.518,32.791,cream,brick)
  for(let s of D){
    for(let j of [8.53,12.297])pane(b,j*s,2.19,16.254,1.884,2.497)
    b.box(s*6.763,10.211,16.236,.76,16.041,.772,pale,brick)
  }
  entrance(b,sg,'行 政 楼',0,16.312,11.359,4.324)
  for(let i of [-1,0,1]){
    const x=3.796*i
    b.box(x,10.493,16.37,3.51,10.942,.669,stone,brick)
    pane(b,x,10.55,16.823,2.57,9.55,3)
    for(let j of D)b.box(x,10.55+j*1.508,17,2.55,.244,.158,framing)
  }
  sides(b,29.32,32.021,(i,W,Z)=>{
    for(let j=-5;j<=5;j++){
      const x=(W-3)*j/10
      b.box(x,17.943,Z+.44,.38,.74,1.497,teal)
      b.box(x,18.371,Z+.531,1.23,.201,1.717,0x808d87)
    }
  })
  roof(b,0,18.678,0,34.231,35.994,4.21,blue,1.593,.322)
  b.box(0,22.349,0,23.653,3.57,24.327,cream,brick)
  sides(b,23.65,24.32,(i,W,Z)=>{
    for(let j=-4;j<=4;j++){
      pane(b,j*2.486,23.281,Z+.041,1.721,1.295,1,0x346368)
    }
  })
  roof(b,0,24.256,0,27.986,28.47,6.22,0x9dbdb4,1.325,.009)
  // Translucent-looking upper lantern with ribs and four earthenware finials.
  for(let s of D)for(let a of D){
    for(let j=0;j<8;j++){
      const r=14-j*.574,h=24.256+6.22*(j/24*.41+(j/24)**2*.59)+1.334*(1-j/24)**1.68
      b.cyl(s*r,h+.21,a*r,.153,.392,0x48817f,6,21,.102)
    }
  }
  b.cyl(0,30.771,0,1.5,.517,base,8,brick,.866)
  for(let j=0;j<4;j++){
    const y=31.096+j*.611
    b.cyl(0,y,0,.936-j*.15,.688,0xbd532e,14,21,.632-j*.143)
    b.cyl(0,y-.238,0,1.006-j*.151,.113,0xe08841,14,21)
  }
  b.ball(0,33.501,0,.224,.328,.224,0xe8a33f,8,6,21)
  b.box(0,-2.54,17.387,30.398,5.119,2.7,stone,brick)
  b.box(0,-2.421,21.947,9.053,4.118,6.624,stone,brick)
  b.box(0,-.18,21.947,9.226,.35,6.725,cream,brick)
  label(b,sg,'武 汉 大 学',0,-2.119,25.346,6.906,1.393,'#b6ac98','#993524')
  for(let s of D){
    for(let i=1;i<=24;i++){
      const y=-4.47+i*.1871,z=26.92-(i-.5)*8.2/24
      b.box(s*6.77,y-.63,z,4.586,1.26,.345,0xbab6aa,brick)
      b.box(s*6.77,y-.047,z+.172,4.585,.09,.068,cream)
    }
    for(let k of [4.429,9.047]){
      b.beam([k*s,-4.21,26.97],[k*s,.18,18.7],.256,cream,6)
      for(let j=0;j<=6;j++)b.cyl(k*s,-4.109+j*.7395,26.867-j*1.36,.081,.73,base,6,21)
      b.beam([k*s,-3.769,26.888],[k*s,.779,18.647],.08,black,7)
    }
  }
}
function song(b,q,sg){
  b.origin(q.cx,q.base,q.cz,-.119)
  b.box(0,2.04,0,28.64,12.91,42.885,cream,brick)
  b.box(0,.21,0,29.12,.934,43.24,base,brick)
  for(let i of D){
    for(let j of D){
      const x=12.18*i,z=19.419*j
      b.box(x,2.77,z,11.795,13.12,10.646,0xd6cdbb,brick)
      b.box(x,.42,z,11.987,1.326,10.922,base,brick)
      b.box(x,8.781,z,12.48,.643,11.073,pale,brick)
      roof(b,x,9.249,z,13.647,12.415,2.264,jade,.71,.032)
    }
  }
  sides(b,28.64,42.885,(i,W,Z)=>{
    if(i%2){
      for(let j=-3;j<=3;j++){
        pane(b,j*3.954,4.477,Z+.062,2.378,5.545,2)
        b.box(j*3.954+1.94,4.37,Z+.141,.43,8.29,.536,stone,brick)
      }
      for(let s of D)for(let x of [16.697,21.63])pane(b,x*s,4.709,Z+3.858,2.091,5.478,2)
    }else{
      for(let s of D)for(let x of [9.041,12.37,15.661]){
        for(let j=0;j<2;j++)pane(b,x*s,2.748+j*3.773,Z+3.364,1.794,2.547)
      }
      entrance(b,sg,'宋 卿 体 育 馆',.31,Z,10.987,4.65)
      const f=(r,a,d)=>[r*cos(a),7.25+r*sin(a),Z+d]
      for(let j=0;j<30;j++){
        const a=j*PI/30,A=(j+1)*PI/30
        b.tri(f(0,0,.033),f(4.803,a,.033),f(4.803,A,.033),sash,M.PANE)
        b.face(f(4.792,a,.063),f(5.189,a,.063),f(5.189,A,.063),f(4.792,A,.063),cream,brick)
        b.beam(f(4.73,a,.116),f(4.73,A,.116),.151,framing,5)
        if(j%3===0)b.beam(f(0,0,.092),f(4.755,a,.11),.105,framing)
      }
      b.box(0,6.89,Z+.19,11.146,.736,.537,cream)
      b.box(0,7.266,Z+.24,9.967,.127,.228,framing)
    }
  })
  for(let s of D)for(let j=0;j<3;j++){
    const edge=[15.979,11.877,6.943,0],rise=[8.531,10.151,12.271,15.071]
    const y=rise[j],Y=rise[j+1],x=edge[j]*s,X=edge[j+1]*s*.928
    const p=(x,h,z)=>[x,h,z]
    const z=22.777-j*.18
    b.face(p(x,y,z),p(X,Y,z),p(X,Y,-z),p(x,y,-z),teal,M.TILE,6,45)
    for(let d of D){
      b.tri(p(x,y,21.426*d),p(X,Y,21.426*d),p(X,7.221,21.426*d),cream,brick)
      b.face(p(X,Y,21.429*d),p(X,7.221,21.429*d),p(0,7.221,21.429*d),p(0,Y,21.429*d),cream,brick)
      b.beam(p(x,y,z*d),p(X,Y,z*d),.271,teal,6)
    }
    b.box(x,y-.071,0,.245,.306,z*2,0x2a4146)
    if(j!==2)b.box(X,Y-.311,0,1.944,.613,43.182,stone,brick)
  }
}
function support(b,sg,q){
  const auxiliary=q.osm===2766839774||q.osm===2766839776,tablet=q.osm===2985366816||q.osm===2985366818
  if(tablet){
    b.origin(q.cx,q.base,q.cz,courtAngle)
    b.box(0,1.301,0,6.006,6.311,5.236,stone,brick)
    b.box(0,4.243,0,6.298,.527,5.49,pale,brick)
    b.box(0,4.543,0,6.693,.179,5.651,teal,M.TILE)
    for(let k of D)b.box(k*2.623,2.381,-2.528,.422,4.014,.671,pale,brick)
    b.box(0,2.566,-2.644,4.043,2.448,.076,0xa39a87,brick)
    return
  }
  if(auxiliary){
    b.origin(q.cx,q.base,q.cz,courtAngle)
    surround(b,14.572,23.063,-1.766,12.302,3)
    roof(b,0,10.588,0,17.741,25.721,4.091,teal,.81,.076)
    return
  }
  const east=q.osm===38465911,west=q.osm===38465913
  if(west||east){
    b.origin(q.cx+(west?.401:0),q.base,q.cz+(west?4.375:0),east?-.213:-.086)
    const w=east?31.938:34.266
    surround(b,w,39.34,0,12.641,3,1.188,0xbcb3a2)
    b.box(0,12.774,0,w+.762,.628,39.9,pale,brick)
    b.box(0,13.243,0,w+1.239,.421,40.521,teal,M.TILE)
    for(let s of D){
      b.box(s*(w/2-5.633),11.697,0,11.782,3.976,39.57,stone,brick)
      roof(b,s*(w/2-5.633),13.648,0,14.09,41.638,3.905,teal,.732,.064)
    }
    roof(b,0,13.398,0,w+1.926,15.168,4.819,jade,.922,.084)
    if(west){
      b.box(0,3.123,-24.268,12.195,16.617,9.318,stone,brick)
      roof(b,0,11.421,-24.268,14.276,12.271,3.77,teal,.616)
    }
    entrance(b,sg,q.label,.23,19.746,9.05,4.161)
  }else{
    const west=q.osm===2887695726,w=west?52.495:53.612,l=22.14,h=q.h-4.447
    b.origin(q.cx,q.base,q.cz,.052)
    surround(b,w,l,.71,h-.71,2,1.007,0xb2ad9d)
    roof(b,0,h,0,w+2.648,l+2.74,4.42,0x296961,.777,.055)
    entrance(b,sg,q.label,.681,l*.5,10.073,3.838)
  }
}
// Faceted suspended gallery. The eight edge positions below come from the
// mapped ring. The folds in the soffit and the panel seams are illustrative.
function museum(b,q,sg){
  b.origin(0,q.base,0)
  const ring=q.p.slice(2)
  const point=(i,h)=>[ring[i*2],h,ring[i*2+1]]
  const below=[2.11,2.577,3.012,5.318,17.737,13.848,7.891,3.459]
  const high=[23.425,25.121,26.168,26.921,28,26.74,24.118,23.291]
  const centre=[6487,27.466,1232.799],inside=[6486,6.635,1230.063]
  for(let i=0;i<8;i++){
    const j=(i+1)%8,a=point(i,below[i]),d=point(j,below[j]),c=point(j,high[j]),f=point(i,high[i])
    const w=hypot(a[0]-d[0],a[2]-d[2])
    b.face(a,d,c,f,0xb7bdc2,72,w,22)
    b.tri(c,f,centre,0x909a9d,21)
    b.tri(a,d,inside,0x52514f,72,w,46)
    b.beam(c,f,.16,0xeff4ef,4)
    b.beam(a,d,.213,0x838985,4)
    if(i===3||i===4||i===5){
      for(let k=1;k<12;k++){
        const t=k/12,r=.01
        const pt=(p,d,t)=>[p[0]+(d[0]-p[0])*t,p[1]+(d[1]-p[1])*t-.133,p[2]+(d[2]-p[2])*t]
        b.beam(pt(pt(a,d,r),inside,t),pt(pt(a,d,1-r),inside,t),.036,k%3===1?0xffe4aa:0x494b50,4,k%3===1?16:0)
      }
    }
  }
  for(let list of q.feet){
    for(let i=0,j=list.length-2;i<list.length;j=i,i+=2){
      const x=list[j],z=list[j+1],X=list[i],Z=list[i+1],w=hypot(X-x,Z-z),n=Math.ceil(w/1.473)
      b.face([x,-5,z],[X,-5,Z],[X,10.518,Z],[x,10.518,z],0x455760,M.PANE,w,15.518)
      for(let k=0;k<n;k++)b.box(x+(X-x)*k/n,4.121,z+(Z-z)*k/n,.117,10.144,.117,black)
      for(let y of [3.72,7.4])b.beam([x,y,z],[X,y,Z],.111,0x313433,5)
    }
  }
  b.origin(6480,0,1182.2)
  for(let i=1;i<=20;i++){
    const y=6.23+i*.151,z=.8*(i-.5)
    b.box(0,(y+4.21)/2,z,28.6,y-4.21,.806,0xb5b3ac,brick)
    b.box(0,y-.043,z-.39,28.6,.085,.054,pale)
  }
  b.box(0,6.864,35.7,28.598,4.772,39.4,0xb3afa6,brick)
  b.plane(0,9.258,35.675,28.582,39.331,0xbcb9b0,M.PAVE)
  for(let s of D){
    for(let j=0;j<=5;j++){
      b.box(s*13.576,6.812+j*.604,j*3.2,.076,1.072,.068,0x5a6262)
      b.box(s*14.223,5.992+j*.604,j*3.2+1.586,.164,1.159,3.22,0x999c99,brick)
    }
    b.beam([s*13.576,7.336,0],[s*13.576,10.39,16.063],.084,black,6)
  }
  b.origin(6485.6,9.25,1223.04,PI+.222)
  b.box(0,2.014,.573,8.631,4.063,.96,black)
  for(let x of [-2.959,-.97,.97,2.959]){
    b.wall(x,1.71,1.063,1.783,3.275,0x4f7377,M.PANE)
    b.box(x+(x<0?.821:-.821),1.305,1.112,.038,.801,.072,0xe1e0d5)
  }
  label(b,sg,'万 林 艺 术 博 物 馆',0,3.975,1.116,8.419,.934,'#363e41','#f4f1df')
  b.origin(6466.01,5.611,1178.712,-2.888)
  b.box(0,.762,0,7.352,1.623,.727,0x555757,brick)
  b.wall(0,.912,.378,6.891,.935,0xffffff,M.SIGN,0,sg.get('万林艺术博物馆','#545656','#ffffec','serif'))
}
export function campusHall(b,q,sg){
  if(q.osm===207505464)museum(b,q,sg)
  else if(q.osm===207507480)engineering(b,q,sg)
  else if(q.osm===207507468)song(b,q,sg)
  else support(b,sg,q)
}
