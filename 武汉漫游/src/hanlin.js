import {Batch,M}from './mesh.js'
import {PI,cos,sin,mix,BASE,abs}from './geo.js'
const iron=0x43515a,tin=0x869591,cream=0xeadfcb,stone=0xc6c0ae,tile=0x1c5950
// A light-filtering canopy on top of the west portal. Footprint from
// the mapped roof. Purlins, canopy slope and grille are interpreted.
export function shade(b,q){
  const p=q.p
  const xy=(a,h,t)=>{
    const L=[mix(p[2],p[8],t),mix(p[3],p[9],t)]
    const R=[mix(p[4],p[6],t),mix(p[5],p[7],t)]
    return [mix(L[0],R[0],a),h+q.base,mix(L[1],R[1],a)]
  }
  const point=(u,v,z=0)=>xy(u,1.53+1.9*sin(PI*v)+.35*u+z,v)
  for(let i=0;i<=8;i++){
    const a=i/8
    for(let j=0;j<16;j++){
      const v=j/16,w=(j+1)/16
      const p=point(a,v),q=point(a,w),p1=point(a,v,-.32),q1=point(a,w,-.32)
      b.beam(p,q,.128,0xd7d9d3,6,M.METAL)
      b.beam(p1,q1,.073,tin,6)
      b.beam(j%2?q:p,j%2?p1:q1,.041,iron,5)
    }
    for(let m of [0,1]){
      const A=xy(a,.02,m),B=point(a,m)
      b.beam(A,B,.17,iron,8)
      b.beam(A,xy(a,.66,m),.27,0x90958f,8)
      b.beam(point(a,m,-.62),point(a,m?.94:.06,-.14),.074,tin,6)
    }
  }
  for(let i=0;i<46;i++){
    let v=i/46,w=(i+.71)/46
    b.face(point(0,v),point(1,v),point(1,w,-.135),point(0,w,-.135),i%3?0x627e82:0x486873,M.METAL,25,.41)
    b.beam(point(0,v),point(1,v),.052,tin,4)
    if(!(i%5))b.beam(point(0,v,-.19),point(1,v,-.19),.038,0xffd08c,5,M.NEON)
  }
}
function lantern(b,x,z){
  const S=0xe3ddc9
  b.box(x,.29,z,1.39,.28,1.39,stone,23)
  b.box(x,.528,z,1.15,.231,1.15,S,23)
  b.cyl(x,1.036,z,.593,.873,stone,8,23,.54,PI/8)
  b.cyl(x,1.487,z,.66,.147,S,8,0,.65,PI/8)
  b.cyl(x,3.175,z,.46,3.307,0xddd8c6,8,23,.369,PI/8)
  for(let i of [-1,1]){
    b.box(x+.416*i,2.09,z,.024,.684,.18,0xa59d8a)
    b.box(x,3.116,z+.379*i,.135,1.89,.024,stone)
  }
  for(let h of [1.617,4.675])b.cyl(x,h,z,.503,.106,stone,8,0,.51,PI/8)
  b.box(x,4.87,z,1.123,.171,1.123,S)
  b.box(x,5.384,z,.767,.91,.767,0xffdda0,M.LAMP)
  for(let k of [-1,1])for(let j of [-1,1])b.box(x+k*.39,5.4,z+j*.39,.083,1.04,.083,iron)
  b.box(x,5.859,z,1.17,.117,1.17,0xe4dbbf)
  b.cyl(x,6.062,z,.871,.32,stone,4,M.WALL,.202,PI/4)
  b.ball(x,6.331,z,.128,.166,.128,0xb09d78,9,5)
}
export function hanlin(r,g){
  const b=new Batch()
  b.origin(6016,BASE,1586,.88)
  const surface=.169
  for(let d=0;d<34;d++){
    const z=-24+3.16*d
    b.plane(0,surface,z,19.62,3.16,d%4?0xe0d7c6:0xcec6b8,M.PAVE)
    b.plane(0,surface+.009,z,8.38,3.16,0xe9e4d5,M.PAVE)
    for(let k of [-1,1]){
      b.plane(k*4.35,surface+.014,z,.22,3.16,0x928879,M.STONE)
      b.plane(k*9.63,surface+.015,z,.323,3.16,0x726b62,M.STONE)
    }
  }
  for(let k of [-1,1]){
    for(let z of [-19.41,-8.2,8.95,20.16,31.37,42.58]){
      const x=8.59*k
      lantern(b,x,z)
      const [X,,Z]=b.loc(x,0,z)
      g.solidRect(X,Z,1.11,1.11,BASE+6.43,.88)
    }
    for(let z of [14.6,25.81,37.02]){
      const x=k*9.07
      b.box(x,.363,z,.86,.377,5.11,0x9e998c,M.WALL)
      b.box(x,.582,z,.94,.097,5.22,cream)
      b.box(x,.765,z,.81,.32,4.95,0x396d3c,M.GRASS)
      for(let j=0;j<9;j++)b.ball(x,.962+.042*cos(j),z-2.2+j*.55,.35,.153,.393,j%2?0xf59382:0xe8b765,7,3)
    }
    b.box(6.659*k,.318,1.22,1.912,.31,.72,0x9d968a,M.WALL)
    b.box(6.659*k,.824,1.22,1.642,.83,.578,0xc1b89f,M.STONE)
    b.wall(6.659*k,.841,1.522,1.48,.521,0xffffff,M.SIGN,0,r.signs.get(k<0?'自强　弘毅':'求是　拓新','#c7bba3','#593e2b','old'))
  }
  // Inlaid central paving roundel and the two long granite bands.
  b.cyl(0,.183,18.5,3.782,.018,0x8d948c,40)
  b.cyl(0,.195,18.5,3.41,.022,0xb8c4b9,40)
  for(let i=0;i<16;i++){
    const a=i*PI/8
    b.plane(2.7*cos(a),.216,18.5+2.7*sin(a),.93,.091,tile,0,a)
  }
  for(let i of [1.63,2.211,3.294,3.6])b.torus(0,.224,18.5,i,.028,cream,36)
  for(let i=-2;i<=2;i++)b.plane(i*.371,.224,18.5,.262,1.89-abs(i)*.34,tile,0)
  b.plane(0,.225,17.46,1.32,.13,tile)
  const mesh=b.mesh(r.mat,r.scene,'汉林广场 · 石灯与铺装')
  r.limit(mesh,1170)
}
export function column(b,x,H,outer){
  const shaft=0xdcd6c8, trim=0xeae3cf
  b.box(x,.498,0,2.142,1.43,2.15,0xb5af9c,23)
  b.box(x,1.243,0,2.268,.203,2.273,trim,23)
  b.cyl(x,1.626,0,1.034,.664,stone,8,M.WALL,.855,PI/8)
  b.cyl(x,(H+1.95)*.5,0,.722,H-1.95,shaft,8,M.WALL,.672,PI/8)
  for(let h of [1.946,2.182,H-.582,H-.248,H])b.cyl(x,h,0,.849,.123,trim,8,0,.854,PI/8)
  b.box(x,H+.238,0,1.857,.46,1.835,stone)
  b.box(x,H+.576,0,1.68,.216,1.685,trim)
  b.cyl(x,H+.896,0,.918,.52,shaft,8,M.WALL,.613,PI/8)
  b.ball(x,H+1.179,0,.558,.36,.558,trim,10,5)
  for(let d of [-1,1]){
    for(let k of [-1,1]){
      b.torus(x+k*.44,H+.254,d*.908,.191,.048,0xa59c8c,12,0,1,0,PI*1.825)
      if(!outer)b.ball(x+k*.631,H-.916,.363*d,.235,.264,.238,trim,7,5)
    }
  }
}
