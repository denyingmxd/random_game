// Historic Hankou • keep each OSM exterior rather than replacing the
// triangle and its neighbours with regular boxes. Interior offsets are
// modelled and are NOT access information for the actual hotel.
export const lodges={
  1535944382:['小巴公',3,21.657,0x99452e],
  2628647756:['大巴公',3,20.634,0x97452e],
  2192287420:['八七会议会址纪念馆',3,13.77,0x99482d],
  2192287422:['惠罗公司旧址',3,13.56,0xb89878],
  2190384736:['俄国巡捕房旧址',2,11.453,0x943f29],
  2192287406:['美国海军青年会旧址',3,15.413,0xba9571],
  2192287408:['信义大楼',4,18.95,0x9b6043],
  1535944384:['詹天佑故居',2,11.32,0x916449],
  2185631502:['英商电灯公司旧址',2,11.69,0x9e6347],
  2628647766:['高氏老宅',2,10.68,0x9a4935],
  2190384800:['',3,14.43,0xb89d78],
  2190384798:['',3,14.988,0x94452f],
  2192287418:['',3,12.91,0x90412d],
  1579872348:['史沫特莱旧居',2,10.642,0x9c4632],
  2185631504:['景明大楼旧址',7,27.96,0xc7b497],
}
export const gateT=Math.atan2(25.5,28.5), C=Math.cos(gateT),S=Math.sin(gateT)
export const courtGate=(u,v)=>[393.25+C*u-S*v,-4243.75+S*u+C*v]
export const openHalf=2.366
export const lightCourt=[416.07,-4285.06,432.85,-4277.62,446.37,-4307.78]
export const courtyard=[388.2,-4260.61,409.93,-4241.17,416.09,-4242.81,425.02,-4260.97,399.06,-4272.47,388.2,-4264.75]
export function bundFootprint(g,q){
  const row=lodges[q.osm]
  if(!row)return
  ;[q.label,q.nFloors,q.h,q.coat]=row
  q.site='bundHouse'
  q.heightType='default'
  if(q.osm!==2628647756)return
  q.skipTo=4.71
  const a=q.p.slice(2),b=courtyard
  const P=(p,i)=>p.slice(2*i,2*i+2)
  for(let i=1;i<6;i++){
    const j=(i+1)%6
    g.addSolid([...P(a,i),...P(a,j),...P(b,j),...P(b,i)],q.base+14)
  }
  for(let v of [0,1]){
    const d=v?openHalf:-openHalf
    g.addSolid([...P(a,v),...courtGate(d,0),...courtGate(d,-9.2),...P(b,v)],q.base+14)
  }
}
export function bundClear(x,z){
  return x>362&&x<542&&z> -4431&&z< -4214&&(
    (x>415&&x<500&&z< -4267&&z> -4369&&Math.abs(1.19*(x-460)+(z+4326))<18.41)||
    Math.hypot(x-393.25,z+4243.75)<13.56||Math.hypot(x-405.55,z+4257.08)<21.211)
}
