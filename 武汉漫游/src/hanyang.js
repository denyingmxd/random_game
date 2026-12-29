// Qingchuan: w675321040 and r18020883, reprojected to local metres.
export const hall={x:-970.29,z:-959.85,t:-1.3375}
export const palace={x:-988.64,z:-961.49,t:-1.342}
export const gardenHalls={
  1350642054:['三楚胜境',8.23,.512,10.437,9.669],
  1350642056:['',5.071,.154,7.276,9.69],
  1350642060:['',6.738,.124,7.192,32.1],
  1350642076:['',5.84,.142,12.762,6.721],
  1350642110:['',6.31,.211,22.29,7.35],
  1350642112:['',5.957,.168,9.191,17.754],
  1350642116:['',5.86,.163,8.211,12.232],
  1350642118:['',5.792,-.222,16.39,7.364],
  2628328274:['禹柏轩',5.894,.15,5.982,9.936],
}
const {sin,cos,abs}=Math
export const fromHall=(p,u,v)=>[p.x+cos(p.t)*u-sin(p.t)*v,p.z+sin(p.t)*u+cos(p.t)*v]
export function protectGarden(g,level){
  const y=level(hall.x,hall.z)
  g.solidRect(hall.x,hall.z,23.97,17.53,y+17.5,hall.t)
  // Tangential courtyard and narrow galleries on either side.
  for(let [u,v,w,l]of [[7.71,0,13.61,13.371],[-12.49,0,3.641,13.357],[-4.884,-4.743,11.93,3.814],[-4.884,4.741,11.93,3.814]]){
    const [x,z]=fromHall(palace,u,v)
    g.solidRect(x,z,w,l,level(x,z)+10.66,palace.t)
  }
  g.solidRect(-1015.665,-960.922,1.364,1.149,8.89,.166)
  for(let d of [-1,1]){
    const [x,z]=fromHall({x:-958.916,z:-978.85,t:.248},d*3.562,0)
    g.solidRect(x,z,4.174,.553,10.019,.248)
  }
}
export function qingFloor(x,z,level){
  const u=(x-hall.x)*cos(hall.t)+(z-hall.z)*sin(hall.t)
  const v=(z-hall.z)*cos(hall.t)-(x-hall.x)*sin(hall.t)
  const y=level(hall.x,hall.z)
  if(abs(u)<=12.844&&abs(v)<=9.52)return y+1.491
  if(v>9.52&&v<15.68&&abs(u)<5.13)return y+1.49-.149*Math.floor((v-9.52)/.56)
  return null
}
export function gardenClear(x,z){
  if(x< -1044||x> -919||z< -1001||z> -895)return false
  if(x> -996&&z< -925&&z> -985)return true
  if(x< -1006&&z> -949&&z< -909)return true
  return Math.hypot(x+996,z+925)<8.84||Math.hypot(x+1016,z+961)<9.4
}
