import {ASSETS,weekday,clamp} from './universe.mjs'

// A synchronized sample of old, centered returns carries observed co-movement
// into a new random world. No historical price level or sequence is replayed.
const calibrationByTape=new WeakMap()
const logMove=b=>clamp(Math.log(1+b.change),-.16,.16)
const mean=xs=>xs.reduce((s,x)=>s+x,0)/Math.max(1,xs.length)
const std=xs=>{
  const m=mean(xs)
  return Math.sqrt(mean(xs.map(q=>(q-m)**2)))
}
function sample(lookup,days,volatility){
  const values=days.map(t=>lookup.get(t))
  const observed=values.filter(v=>v!=null)
  const avg=mean(observed),sd=Math.max(.001,std(observed))
  // A missing session (e.g. recent listing) uses the independent innovation.
  const z=values.map(r=>r==null?null:clamp((r-avg)/sd,-4.5,4.5))
  return {z,scale:clamp(sd/volatility,.45,1.22)}
}

function assetModel(rows,s,sessions,weekends){
  const recent=rows.slice(-240)
  const sigma=std(recent.map(logMove))
  const risk=clamp(sigma,s.coin ? .014:s.fund ? .004:.007,s.coin ? .072:.055)
  const vols=recent.map(b=>b.v).sort((a,b)=>a-b)
  const gap=s.coin?0:clamp(std(recent.map(b=>Math.log(b.o/b.ref)))/risk,.12,.91)
  // Estimate only the distance outside the candle body. The open-to-close move
  // is already part of the range and must not be counted a second time.
  const extension=recent.map(b=>
    Math.log(b.h/Math.max(b.o,b.c))+Math.log(Math.min(b.o,b.c)/b.l))
  const wick=clamp(mean(extension)/(2*risk),.045,.8)
  const indexed=new Map(rows.slice(-760).map(b=>[b.t,logMove(b)]))
  const daily=sample(indexed,sessions,risk)
  const weekend=s.coin?sample(indexed,weekends,risk):null
  // Preserve the weekend-to-weekday risk ratio while targeting recent scale.
  const ratio=weekend?clamp(weekend.scale/daily.scale,.40,1.45):1
  const businessScale=1/Math.sqrt((5+2*ratio**2)/7)
  return {risk,vol:vols[Math.floor(vols.length/2)],gap,wick,weekendScale:businessScale*ratio,
    businessScale,daily:daily.z,weekend:weekend?.z}
}

export function calibrate(tape){
  if(calibrationByTape.has(tape))return calibrationByTape.get(tape)
  const sessions=[...tape.days.cn].filter(t=>tape.days.us.has(t)&&tape.days.coin.has(t))
    .sort((a,b)=>a-b).slice(-420)
  const weekends=[...tape.days.coin].filter(t=>[0,6].includes(weekday(t)))
    .sort((a,b)=>a-b).slice(-156)
  const params=Object.fromEntries(ASSETS.map(a=>[a.id,assetModel(tape.bars[a.id],a,sessions,weekends)]))
  const result={params,sessions:sessions.length,weekends:weekends.length}
  calibrationByTape.set(tape,result)
  return result
}
