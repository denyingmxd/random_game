// The axes are fitted to the OSM stage, playground and stepped seating.
// Heights, bench spacing and the screening position are artistic choices.
export const t=-.47092,c=Math.cos(t),s=Math.sin(t),x0=6639.59,z0=1004.95
export const floor=14.82, first=49.36, pitch=1.45, rise=.363, rows=25
export const xy=(u,v)=>[x0+c*u-s*v,z0+s*u+c*v]
export const uv=(x,z)=>[c*(x-x0)+s*(z-z0),c*(z-z0)-s*(x-x0)]
export const around=(x,z)=>x>=6570&&x<=6758&&z>=952&&z<=1133
const {min,max,abs,ceil,floor:int}=Math
const sat=f=>max(0,min(1,f)),fade=q=>sat(q)**2*(3-2*sat(q))
export const meiWay=sid=>sid===1443347842||sid===1443353415
export function lawn(x,z){
  if(!around(x,z))return false
  const [u,v]=uv(x,z)
  return u>=-22.65&&u<34.5&&v>=-11.54&&v<49.8||u>=-36.9&&u<35.9&&v>=49.8&&v<87
}
export function meiLevel(x,z,orig){
  const [u,v]=uv(x,z)
  const slope=sat((v-first)/(pitch*rows))
  const level=floor+rise*rows*slope
  const east=v>48?min(35.6,32.7+(v-48)*.175):32.7
  const west=-20.5-15.9*fade((v-21)/28)
  const w=fade((v+35)/24)*fade((101-v)/14)*fade((u-west+14)/14)*fade((east+13.6-u)/13.6)
  const carve=.36*fade((v-first)/3)*fade((85.48-v)/2.72)*fade((u+36.2)/3.72)*fade((35.1-u)/3)
  return orig+w*(level-carve-orig)
}
export function meiFloor(x,z){
  const [u,v]=uv(x,z)
  if(v>=first-.05&&v<first+rows*pitch+.13&&u>=-36.37&&u<=35.41){
    const y=floor+.168+max(0,ceil((v-first)/pitch*2))*rise*.5
    return {y,bridge:-1,wet:false,road:false,college:true}
  }
  if(v>=-10.8&&v<13.81&&abs(u)<19.54){
    const y=floor+.167+min(9,ceil((13.81-v)/.367))*.157
    return {y,bridge:-1,wet:false,road:false,college:true}
  }
}
export function fitMei(g,b){
  if(b.osm===207507476){
    b.base=floor
    b.h=16.536;b.site='meiStage';b.label='梅园舞台';b.heightType='default'
    b.skipTo=17
    // The rear service rooms are solid. The proscenium itself is open.
    for(const [u,v,w,d] of [[0,-7.1,39.1,7.3],[0,-2.41,26.55,1.54],[-17.55,1.46,3.67,11.26],[17.55,1.46,3.67,11.26]]){
      const [x,z]=xy(u,v)
      g.solidRect(x,z,w,d,floor+15.902,t)
    }
  }
  if(b.osm===2886695726){
    b.site='projectionRoom';b.label='梅操放映室';b.heightType='default'
    b.base=floor+2.1;b.h=5.131
  }
  if(b.osm===2886695686){
    b.site='meiSeats';b.label='梅操看台';b.heightType='default'
    b.base=floor;b.h=rows*rise+1.26
    b.skipTo=b.h+1
  }
}
export const screenZ=-1.57,screenY=8.203,screenW=23.148
export const centre=xy(.042,first+pitch*4.48)
export const cinema={
  name:'梅操露天放映',cinema:true,x:centre[0],z:centre[1],yaw:t,radius:.001,r:41,
  y:floor+rise*4.5-.223,aim:.11-Math.atan2(screenY-rise*4.5-1.43,first+pitch*4.48-screenZ),zoom:.267
}
export function inAudience(x,z){
  if(!around(x,z))return false
  const [u,v]=uv(x,z)
  return abs(u)<34.3&&v>15&&v<86.96
}
export function meiPlace(landing,g){
  const [x,z]=xy(.11,40.84)
  return {name:'梅园小操场',kind:'露天剧场',area:'武昌',x,z,mode:0,tower:cinema,
    dest:landing(g,x,z,t),aim:-.026,desc:'武大人说的「梅操」。走上木椅间的阶梯，按 E 入座，看一场用漫游实景拍的武汉风景影展。'}
}
