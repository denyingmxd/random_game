// Local axes follow the middle passage and the four surveyed dormitories.
export const rotation=-.222,ox=6558.4,oz=908
const c=Math.cos(rotation),s=Math.sin(rotation)
const {abs,min,max,ceil,floor}=Math
export const ridge=40.68
export const lodges=[[-105.4,-56.34],[-51.03,-2.72],[2.72,51.37],[57.84,105.98]]
export const axes=[-53.67,.06,54.66]
export const schoolXY=(u,v)=>[ox+c*u-s*v,oz+s*u+c*v]
export function courtXY(x,z){
  return [c*(x-ox)+s*(z-oz),c*(z-oz)-s*(x-ox)]
}
const sat=n=>min(1,max(0,n))
const fade=n=>sat(n)**2*(3-2*sat(n))
const mix=(x,z,u)=>x+(z-x)*u
const slope=(u,v)=>mix(28.28,30.15,fade((abs(u)-4)/54))+.151*(4.7-v)
// The city relief is a resampled grid. Restore the flat assembly square and
// draw the retaining wall above the hillside without burying its doorways.
export function schoolLevel(x,z,orig){
  const [u,v]=courtXY(x,z)
  if(abs(u)>148||v<-134||v>24)return orig
  const w=fade((148-abs(u))/49)*fade((v+134)/58)*fade((24-v)/13)
  const plateau=mix(slope(u,v),ridge-.17,fade((-v-5)/29))
  const ramp=mix(slope(u,v),ridge-.413,sat((-v-4)/27.5))
  const H=v>0?slope(u,v):v<-31.13?max(plateau,ramp):min(plateau,ramp)
  const inset=1.12*fade((v+36)/7)*fade((8-v)/5)*fade((109-abs(u))/8)
  return mix(orig,H-inset,w)
}
export const isSchool=(x,z)=>x>6410&&x<6690&&z>765&&z<972
export const hostelRoad=id=>id>=1382747092&&id<=1382747101||
  id>=1444795211&&id<=1444795216||id===1444035482||id===1443586571||id===1443844085||
  id>=1443605723&&id<=1443605732||id===1443573672||id===1443573673||id===1443844080
const gateH=i=>i===1?28.667:30.38
export function stairs(i){
  const base=gateH(i),e=ridge-base
  const ya=base+.611,yb=base+e*.362,yc=base+e*.671
  return [[14.24,5.92,base-1.847,base,12],[5.92,2.82,base,base,1],
    [2.82,-2.28,base,ya,5],[-2.28,-5.28,ya,ya,1],
    [-5.28,-13.72,ya,yb,20],[-13.72,-15.18,yb,yb,1],
    [-15.18,-21.91,yb,yc,20],[-21.91,-23.31,yc,yc,1],
    [-23.31,-31.13,yc,ridge,21]]
}
const ramps=[stairs(0),stairs(1),stairs(2)]
export function stepY(i,v){
  for(const [from,to,low,high,count]of ramps[i])if(v>=to)
    return mix(low,high,ceil(sat((from-v)/(from-to))*count)/count)
  return ridge
}
export function schoolFloor(x,z,y){
  const [u,v]=courtXY(x,z)
  let h
  if(v>=-44.46&&v<=-31.13&&abs(u)<106.18)h=ridge
  else if(abs(u)<10.34&&v>=-61.68&&v<=-53.33){
    h=ridge+1.986*ceil(12*sat((-v-53.33)/6.94))/12
  }else if(v<-44.46&&v>=-61.75&&abs(u)<52.75)h=ridge
  else if(v>-31.13&&v<14.241){
    const k=axes.findIndex((a,j)=>abs(a-u)<=([2.81,2.78,3.34][j]))
    if(k>=0)h=stepY(k,v)
    else if(v<=4.7&&lodges.some(([a,b])=>u>a-.08&&u<b+.08)){
      h=ridge
    }
  }
  if(h!=null)return {y:h+.032,bridge:-1,wet:false,road:false,college:true}
}
export function clearCourt(x,z){
  if(!isSchool(x,z))return false
  const [a,d]=courtXY(x,z)
  return abs(a)<111.5&&d>-44.2&&d<9.58||abs(a)<32&&d>-113&&d<5||
    d>=6&&d<31&&axes.some(w=>abs(w-a)<3.9)
}
export function installCollege(g){
  if(!g.data.sightRings)return
  // Roof openings use the same centres as the paved walkable roof mesh.
  for(const [a,b] of lodges){
    for(const v of [-20.15,-6.18]){
      const [x,z]=schoolXY((a+b)/2,v)
      g.solidRect(x,z,b-a-12.43,6.85,ridge+1.09,rotation)
    }
    const [x,z]=schoolXY((a+b)/2,-13.23)
    g.solidRect(x,z,b-a,35.34,ridge-.21,rotation)
  }
  for(let i=0;i<axes.length;i++){
    const [x,z]=schoolXY(axes[i],0)
    const before=g.objects.length
    g.solidRect(x,z,13.534,9.463,ridge+8.63,rotation,gateH(i)+7.679)
    g.objects[before].lifted=true
  }
  const old=g.data.sightRings[207507474]
  if(old)g.addSolid(old[0],ridge+26.9)
}
