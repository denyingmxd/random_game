// Modelled profiles in metres. Outlines and siting from Wuhan campus OSM
// ways. Eave and entrance heights are scene estimates, not survey heights.
const halls={
  207505464:['万林艺术博物馆',28],
  207507480:['武大行政楼',33.84],
  2766839774:['老工学院东配楼',14.67],2766839776:['老工学院西配楼',14.67],
  2985366816:['行政楼门台',5.24],2985366818:['行政楼门台',5.24],
  207507468:['宋卿体育馆',15.1],
  38465913:['老外文楼',17.88],38465911:['老文学院',17.88],
  2887695722:['老学生俱乐部',13.8],2887695726:['樱园老食堂',12.92],
}
export const courtAngle=-.107
const c=Math.cos(courtAngle),s=Math.sin(courtAngle)
export const front=(u,v)=>[6804.19+c*u-s*v,1133.1+c*v+s*u]
export function fitHalls(g,b){
  const p=halls[b.osm]
  if(!p)return
  b.site='campusHall'
  b.label=p[0]
  if(Math.abs(b.h-p[1])>.01)b.heightType='default'
  b.h=p[1]
  if(b.osm===207507480)b.base=21.99
  if(b.osm===2985366816||b.osm===2985366818)b.base=18.3
  if(b.osm===207505464){
    b.skipTo=9.8
    // The gallery projects over a walkable entrance rather than filling
    // the whole site. Each solid uses the same perimeter as the glazing.
    b.feet=[[6467.9,1226.2,6474,1220.6,6497.5,1225.9,6510,1241.9,6506.1,1260,6494.5,1274.3,
      6460.8,1262.9,6461,1250.9,6467,1242.6]]
    for(let p of b.feet)g.addSolid(p,b.base+12)
  }
}
const abs=Math.abs
export function clearHalls(x,z){
  return x>6315&&x<6880&&z>976&&z<1285&&(
    (z<1121&&z>1080&&abs(x-6800-(z-1095)*.107)<19)||
    (z>1120&&z<1252&&x>6442&&x<6491+(z-1174)*.433)||
    (x>6330&&x<6378&&z>1052&&z<1114)||
    (x>6330&&x<6366&&z>996&&z<1034))
}
export function hallFloor(x,z){
  if(x>6782&&x<6824&&z>1101&&z<1121){
    const u=abs((x-6804.19)*c+(z-1133.1)*s),v=(z-1133.1)*c-(x-6804.19)*s
    if(v>=-26.92&&v<=-15.8&&u<15.19){
      if(v>=-18.72)return 22.01
      if(u>4.51&&u<9.03)return 17.52+Math.ceil((v+26.92)*24/8.2)*.1871
    }
  }else if(x>6462&&x<6500&&z>1182.2&&z<1237.6){
    if(abs(x-6480)<14.3){
      if(z<1198.2)return 6.23+Math.ceil((z-1182.2)*1.25)*.151
      return 9.25
    }
  }
}
