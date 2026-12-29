// Crossings sketched on the open paving between OSM path nodes. These
// connectors are only available to a pedestrian (including a pushed bike).
export const courtLinks=[
  [5968.5,1623,5984,1611.5,6005,1595,6016,1586,6034.5,1571,6040,1577],
  [5979,1605,5984,1611.5,5988.5,1617.5],
  [5965,1611.5,5968.5,1623],
  [5940.5,1638.5,5946,1641],
  [6030.5,1565,6034.5,1571]
]
export function inHanlin(x,z){
  if(x<5934||x>6056||z<1554||z>1656)return false
  let u=.63715*(x-6016)+.77074*(z-1586),v=.63715*(z-1586)-.77074*(x-6016)
  return Math.abs(u)<10.07 && v>-24 && v<85
}
export function inBayi(x,z){
  if(x<5815||x>6670||z<1520||z>1985)return false
  // Ground trees should not sprout through either cut.
  return x<5958&&x>5846&&Math.abs(z-1554-(x-5852)*.585)<14.4||
    x>6450&&x<6622&&Math.abs(z-1866-(x-6493)*.379)<15.81
}
