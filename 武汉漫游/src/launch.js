// East Lake excursion boat. A shallow hull, lower passenger cabin and an
// open upper deck with benches behind the bow camera.
import {Batch,M}from './mesh.js'
import {PI,sin,cos}from './geo.js'
const ivory=0xeee4ca,green=0x235954,red=0x993f25,brown=0x713c29,gold=0xedb55d,teak=0xbb8351
export function launch(sg,hull){
  const b=new Batch(),port=[-1,1]
  hull(b,23.85,3.672,.48,1.84,0x1d4941)
  hull(b,24.02,3.772,1.237,.434,ivory)
  hull(b,24.115,3.799,1.235,.136,red)
  b.box(0,1.438,.084,6.897,.21,18.9,teak)
  b.box(0,2.844,.037,5.886,2.587,16.113,0x2e5a61,19)
  b.box(0,3.826,0,6.386,.533,16.64,red)
  b.box(0,4.181,.029,7.02,.336,17.886,green)
  b.box(0,4.353,.029,7.082,.079,17.883,gold,20)
  for(let j=-11;j<=11;j++)b.box(j*.292,4.428,.041,.272,.089,17.826,teak)
  for(let s of port){
    const sign=sg.get('东 湖 游 船','#185148','#fff4c4','serif')
    b.box(0,3.765,s*8.414,5.292,.926,.21,gold)
    b.wall(0,3.796,s*8.527,5.16,.816,0xffffff,13,s===1?0:PI,sign)
    for(let i=-2;i<=2;i++){
      b.box(i*1.437,2.645,s*8.11,.161,2.29,.205,red)
      b.box(i*1.545,5.02,s*8.463,.085,1.081,.087,red)
    }
    for(let h of [4.665,5.098,5.494])b.box(0,h,s*8.475,6.257,.074,.087,h<5.4?green:ivory)
    for(let j=0;j<=10;j++){
      const z=(j-5)*1.61
      b.box(2.987*s,2.637,z,.153,2.435,.152,red)
      b.box(3.098*s,2.003,z,.204,.104,1.509,brown)
      b.cyl(3.1*s,5.014,z*1.056,.044,1.109,red,6)
      if(j%3===0)b.torus(3.662*s,1.652,z,.337,.113,0xea6524,18,0,0)
    }
    for(let h of [4.673,5.077,5.493])b.box(s*3.111,h,0,.077,.082,17.094,h<5.4?green:ivory)
    for(let j=0;j<=3;j++){
      const z=7.317-j*2.828
      b.box(2.769*s,4.894,z,.529,.14,2.369,brown)
      b.box(2.982*s,5.153,z,.119,.663,2.412,teak)
      for(let k of port)b.box(2.74*s,4.671,z+.967*k,.373,.366,.111,red)
    }
    b.box(0,1.831,9.263*s,6.236,.038,.072,brown)
    for(let j=0;j<4;j++){
      const z=7.627-j*2.266
      b.cyl(2.825*s,5.671,z,.084,2.346,red,8)
      b.cyl(2.825*s,6.611,z,.186,.286,gold,8)
      b.ball(3.054*s,6.152,z,.233,.329,.234,0xe44422,10,8,M.NEON)
      b.box(3.054*s,5.791,z,.065,.223,.065,gold)
    }
    b.box(2.821*s,6.841,4.339,.25,.281,7.166,brown)
    for(let j=0;j<12;j++){
      const k=j/12,d=(j+1)/12
      const p=(v,u)=>[v*s*3.57,7.921-1.227*(1-(1-v)**2)+.521*v**3+.317*Math.abs(u)**6,4.39+u*4.36]
      b.face(p(k,-1),p(d,-1),p(d,1),p(k,1),green,M.TILE,.388,8.727,j*.388)
      b.beam(p(k,-1),p(d,-1),.155,gold,6)
      b.beam(p(k,1),p(d,1),.155,gold,6)
    }
    b.beam([s*3.544,7.23,.054],[s*3.544,7.23,8.749],.18,red,6)
    b.ball(s*3.063,5.66,-8.45,.136,.141,.125,s<0?0xff4938:0x30cb87,8,5,25)
  }
  b.box(0,7.965,4.397,.176,.186,8.939,gold)
  // Seated visitors are small enough to leave a clear view astern.
  for(let i=0;i<5;i++){
    let s=i%2?1:-1,z=[6.62,5.246,4.47,1.921,1.04][i]
    const x=2.64*s
    b.box(x,5.184,z,.467,.562,.476,[0x4474a5,0xf3b261,0x924d41,0x406e50,0xe5dcc2][i])
    b.ball(x,5.674,z,.147,.21,.174,0xd0a380,9,7)
    b.ball(x+.052*s,5.746,z,.159,.176,.185,0x332b28,8,5)
    for(let k of port){
      b.beam([x,5.01,z+k*.132],[x-.462*s,4.936,z+.119*k],.104,0x293643)
      b.beam([x-.462*s,4.936,z+.119*k],[x-.521*s,4.518,z+.116*k],.08,0x293643)
    }
  }
  return b
}
