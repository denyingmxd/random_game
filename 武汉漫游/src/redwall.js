// Approximate 2026 raised courtyard beside metro exit B. Metres and walking
// heights are shared between geometry, the map and player collision tests.
export const pavement=3.975, top=pavement+7, wall=94.3, aperture=675.8
export const spiral={x:653.9,z:25.5,r:4.5,width:1.41,span:Math.PI*1.5}
export const redView={
  name:'红墙花窗',x:aperture-.003,y:top,z:89.7,yaw:Math.PI-.00085,
  aim:-.1107,zoom:.386,radius:0,r:13.7,photo:true
}
export const stairs=[
  {x:667,z:16,width:7.6,steps:42},
  {x:681.3,z:18.7,width:4.3,steps:39,auto:true},
]
// Earlier secondary building models here pre-date the renewal. Preserve
// original OSM footprints, the street and all below-ground alignments.
export function superseded(b){
  if(b.X<640||b.x>718||b.Z<-27||b.z>137)return false
  if(b.x<690.5 && b.X>645.1 && b.z<99.5 && b.Z>-19.6)return true
  // This older, wide secondary outline would block the entire opening.
  // Use a low terrace and planted border at the back of the new square.
  if(b.z<112 && b.Z<130.5 && b.x<664 && b.X>683 && b.z>98)return true
  if(b.x<711 && b.X>683.5 && b.z<84 && b.Z>-6.5)return true
  return b.x<716 && b.X>674 && b.z<24 && b.Z>0
}
export function inPlaza(x,z){return x>645 && x<709 && z>-20 && z<97}
export function courtyard(x,z,y,mode){
  if(!inPlaza(x,z)||mode===1||y!=null&&y<1.7)return null
  let floor=pavement,place='街巷',belt=0,bend
  if(z>=32 && z<=95.55 && x>=646.29 && x<=689.71){
    if(y==null || y>top-1.6){floor=top;place='浮岛'}
  }else if(z<32){
    for(const s of stairs)if(z>=s.z && Math.abs(x-s.x)<s.width*.5-.17){
      const dy=(z-s.z)/(32-s.z)*7
      floor+=dy
      place=s.auto?'扶梯':'青石阶'
      if(s.auto)belt=x<s.x?-.94:.94
    }
    const dx=x-spiral.x,dz=z-spiral.z
    if(Math.abs(dx)<7.2 && Math.abs(dz)<7.1){
      let a=Math.atan2(dx,-dz)+Math.PI*.5
      if(a<0)a+=2*Math.PI
      const d=Math.hypot(dx,dz)
      if(a<spiral.span && Math.abs(d-spiral.r)<spiral.width-.21){
        floor=pavement+7*a/spiral.span;place='旋梯'
        bend={a,d}
      }else if(dz>2.94 && dx> -2.7 && dx<=0 && (y==null||y>top-1.55)){
        floor=top;place='旋梯口'
      }
    }
  }
  return {y:floor,bridge:-1,road:false,wet:false,plaza:place,belt,bend}
}
export function installPlaza(g){
  const obj=(x,z,w,l,h,base=0)=>{
    g.solidRect(x,z,w,l,h,0,base)
    if(base>0)g.objects.at(-1).lifted=true
  }
  // Upper deck railings do not seal off pedestrian access below.
  for(const x of [646,690])obj(x,64,.145,64,top+1.1,top-.34)
  for(const [a,b] of [[646,651.2],[654,663.3],[670.7,679.15],[683.45,690]])obj((a+b)/2,32,b-a,.145,top+1.1,top-.34)
  obj(668,wall,41.7,.41,top+3.72,top-.2)
  obj(668,64,44,64,top-.1,top-.69)
  for(const x of [651.6,684.4])for(let j=0;j<5;j++)obj(x,39+j*12.05,10.95,10.9,top-.88)
  for(const x of [659.6,676.4])for(let j=0;j<7;j++)obj(x,33.8+10*j,.73,.73,top-.3)
  obj(667.1,105.2,42.8,2.1,8.1)
  // Guide walkers onto the correct stair. Keep vehicles out of the square.
  for(const a of stairs){
    for(const j of [-1,1])obj(a.x+j*a.width*.5,(32+a.z)*.5,.12,32-a.z,top+1.03)
    if(a.auto)obj(a.x,(32+a.z)*.5,.11,32-a.z,top+.87)
  }
  obj(spiral.x,spiral.z,3.3,3.3,top)
  for(const x of [648.6,687.4])for(let j=0;j<4;j++)obj(x,41+j*12,2.67,6.66,top+.68,top-.16)
}
