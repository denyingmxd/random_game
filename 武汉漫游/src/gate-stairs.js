import {M}from './mesh.js'
import {abs,cos,sin,PI,mix,min,max,hypot}from './geo.js'
// Build stone steps with level treads, splayed landings and two handrails.
// At the top the mapped way runs straight through the first floor.
export function stairs(b,r){
  const t=r.path,w=r.w*.5
  const y=s=>{const q=t.at(s);return r.roadY(s,q.x,q.z)-.036}
  const red=0x813927,iron=0x653c34,stone=0xab9f8e,face=0x9b6450
  const nearGate=r.sid===1055705213
  for(let j=1;j<t.ds.length;j++){
    const a=t.ds[j-1],d=t.ds[j],len=d-a
    const p=t.at((a+d)*.5)
    const yaw=p.yaw-PI*.5,hw=w+.094
    const A=y(a),B=y(d),h=B-A,step=Math.ceil(abs(h)/.169)
    const count=max(1,step)
    const xyz=(s,k=0,v=0)=>[p.x+p.dx*(s-len*.5)-p.dz*k,mix(A,B,s/len)+v,p.z+p.dz*(s-len*.5)+p.dx*k]
    for(let i=0;i<count;i++){
      const pos=(i+.5)*len/count,x=xyz(pos)
      const height=max(.132,abs(h)/count+.084)
      b.box(x[0],x[1]-height/2,x[2],len/count+.028,height,2*hw,i%4===3?0xb9ad98:0xc6b69f,M.PAVE,yaw)
      if(count>1){
        const e=xyz(pos-len/count*.465*Math.sign(h))
        b.box(e[0],x[1]+.005,e[2],.039,.019,2*hw,0xe9d9bc,M.WALL,yaw)
      }
    }
    if(nearGate)continue
    for(let side of [-1,1]){
      const fixed=abs(h)<.24 && min(A,B)<5
      if(fixed)continue
      const bot=s=>{const q=xyz(s,side*w,-.1);q[1]=r.sid===675321061?max(3.57,q[1]-1.26):3.56;return q}
      b.face(bot(0),bot(len),xyz(len,side*w,-.077),xyz(0,side*w,-.077),face,M.SANDSTONE,len,max(A,B)-3.57)
      b.beam(xyz(0,side*w,-.1),xyz(len,side*w,-.1),.124,stone,5,M.WALL)
      const end0=j===1?.41:.055,end1=len-(j===t.ds.length-1?.41:.055)
      const total=max(1,Math.ceil((end1-end0)/1.076))
      if(r.sid===675321072&&j===1||r.sid===675321061||r.sid===1055705214||
        (r.sid===675321068&&j===1)){
        for(let u of [.17,.49,.987]){
          b.beam(xyz(end0,side*w,u),xyz(end1,side*w,u),u>.9?.081:.045,u>.9?red:iron,6,M.METAL)
        }
        for(let i=0;i<=total;i++){
          const s=mix(end0,end1,i/total)
          b.beam(xyz(s,side*w),xyz(s,side*w,1.13),.079,red,7)
          b.ball(...xyz(s,w*side,1.116),.083,.104,.083,0xffcd84,7,4,M.LAMP)
        }
      }
      if(r.sid===675321061&&min(A,B)>6){
        const q=xyz(0,side*(w-.31),-.74)
        b.box(q[0],(q[1]+3.9)/2,q[2],.75,q[1]-3.9,.74,0xae6e56,M.SANDSTONE,yaw)
        b.box(q[0],q[1]-.31,q[2],1.02,.45,1.02,stone,M.WALL,yaw)
      }
    }
    if(r.sid===675321061)b.face(xyz(0,-w,-.984),xyz(len,-w,-.984),xyz(len,w,-.984),xyz(0,w,-.984),face,M.WALL,len,r.w)
    if(j<t.ds.length-1){
      const q=xyz(len)
      b.cyl(q[0],q[1]-.27,q[2],w+.09,.46,stone,12,M.WALL)
    }
  }
}
