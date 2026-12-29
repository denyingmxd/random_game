// Elevations are local artistic choices. The two rings in the pier and
// the curved waterline both come from the same OSM extract as the streets.
export const deckY=.86
export const lingWay=id=>id>=1485837535&&id<=1485837547
export const onQuay=(x,z)=>x>=7182.4&&x<=7369&&z>405&&z<538
export const stair=x=>Math.abs(x-7207)<3.64||Math.abs(x-7276)<3.64||Math.abs(x-7350)<3.64
export function shoreZ(g,x){
  const bank=g.data.lingbo
  for(let i=1;i<bank.length;i++){
    const [a,b]=bank[i-1],[A,B]=bank[i]
    if(x<=A)return b+(B-b)*(x-a)/(A-a)
  }
  return bank.at(-1)[1]
}
// At the east end the lakeside cycleway runs very close to the last terrace.
export const inset=x=>1.34*Math.max(0,Math.min(1,(x-7355)/13))
export function brick(g,x,u){
  const d=shoreZ(g,x),end=g.grade(x,d+7.8)+.156
  return deckY+(end-deckY)*u
}
export function beachEdge(g,e){
  if(!g.data.lingbo)return false
  const x=(e.x+e.X)*.5,z=(e.z+e.Z)*.5
  return onQuay(x,z)&&Math.abs(z-shoreZ(g,x))<4||x>7166&&x<7183&&z>438&&z<450&&e.X<7198
}
function inside(x,z,ring,r){
  let bit=false
  for(let k=ring.length-2,i=0;i<ring.length;k=i,i+=2){
    const a=ring[k],b=ring[k+1],A=ring[i],B=ring[i+1]
    if(b>z!==B>z && a+(z-b)*(A-a)/(B-b)>x)bit=!bit
    if(r>.001){
      const dx=A-a,dz=B-b,t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
      if((x-a-dx*t)**2+(z-b-dz*t)**2<=r*r)return 2
    }
  }
  return bit?1:0
}
export function terraceFloor(g,x,z,r=.02){
  if(x<7182.4-r||x>7369+r||z<409-r||z>533+r||!g.data.lingPier)return
  let d=z-shoreZ(g,x),y
  if(d>3.65)d+=inset(x)
  if(d>=-.84-r&&d<=8+r){
    if(d<=5.025)y=deckY
    else{
      const N=stair(x)?18:6
      const u=Math.min(N,Math.ceil((d-5.025)*N/2.725))/N
      y=brick(g,x,u)
    }
  }else if(d<0){
    const [a,b,c]=g.data.lingPier
    if(!inside(x,z,a,r+.075)||inside(x,z,b,r+.075)===1||inside(x,z,c,r+.075)===1)return
    y=deckY
  }else return
  return {y:y+.026,bridge:-1,port:true,ling:true,road:false,wet:false}
}
