// OSM: w675321068/69 split into parallel flights. w1055705213 crosses
// above the carriageways. Heights and the slight diversion round the
// pavilion are modelled, not architectural measurements.
const high=20.985
export const eastFlight=[-1032,-963.5,-1028,-962.8,-1023,-960,-1019,-957.27,-1017,-956.44,
  -1013.5,-955.82,-1008,-956.44,-1005,-957.21,-1001,-958,-1004,-944.5]
const steps={
  675321072:[2.63,9.707,null],
  675321070:[1.66,12.88,9.707],
  675321071:[1.66,12.88,9.707],
  675321068:[1.59,high,17.13,13.39,12.88],
  675321069:[1.59,17.13,13.39,12.88],
  1055705213:[2.574,high,high],
  1055705214:[2.692,high,high],
  675321061:[2.553,high,18.88,15.76,13.28,12.36,10.54,8.51,6.87,null,null],
}
export function flights(r,level){
  if(!steps[r.sid])return
  const p=r.path.p,ds=r.path.ds
  const [w,...y]=steps[r.sid]
  r.gate=true
  r.w=w
  if(r.sid===675321061)r.rule|=128
  if(![1055705213,1055705214].includes(r.sid))r.rule|=32
  r.cycle|=4
  const profile=[]
  for(let i=0;i<ds.length;i++){
    const h=level(p[2*i],p[2*i+1])+.145
    profile.push(ds[i]*10,10*((y[i]??h)-h))
  }
  return profile
}
