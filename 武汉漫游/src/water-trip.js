import {Path,distance,min,max}from './geo.js'
import {rideAlong,scenicWalk}from './cycling.js'
import {nearPort}from './ports.js'

// Use ONLY demonstrated sailings. Opposite services are separate journeys.
// At Hudao a transfer is possible between two lake tours at the same jetty.
export const samples=[
  ['黄鹤楼','江汉关'],['晴川阁','户部巷'],['东湖听涛','梅园码头'],
  ['楚风园码头','磨山码头'],['磨山码头','东湖彩旦'],['武汉关码头','中华路1号码头']
]
const loc=v=>v.dest||v
const span=(a,b)=>distance(loc(a),loc(b))
const lineName=t=>t.liner.lake?t.name:t.liner.from<=1?'武中线':'江汉揽胜'
const dockPoint=(port,k=port.L-1.1)=>port.point(0,k)
const quay=(port,place)=>({...place,x:port.x,z:port.z,name:port.name,dest:{...port.dest,y:4.01}})
export function waterways(g,tours,sites){
  const trips=tours.filter(v=>v.liner)
  const choices=[]
  const build=rows=>{
    const lines=rows.map(t=>{
      const a=g.ports[t.liner.from],b=g.ports[t.liner.to]
      const entry=quay(a,sites.find(v=>v.name===a.name))
      const exit=quay(b,sites.find(v=>v.name===b.name))
      return {trip:t,a,b,entry,exit,name:lineName(t)}
    })
    const first=lines[0],last=lines.at(-1)
    const len=rows.reduce((z,t)=>z+t.len,0)
    choices.push({id:choices.length,lines,entry:first.entry,exit:last.exit,
      a:first.a,b:last.b,len,lake:first.trip.liner.lake})
  }
  for(const t of trips)build([t])
  for(const t of trips)if(t.liner.lake)for(const other of trips)
    if(other.liner.from===t.liner.to&&other.liner.to!==t.liner.from)build([t,other])
  return choices
}
const jetty={sid:0,rule:129,f:2,k:7,name:'登船栈桥',w:4.1,cycle:4}
function stitch(base,port,enter){
  const points=[port.dest,dockPoint(port,0),dockPoint(port,port.L-6),dockPoint(port)]
  const steps=base.steps.map(v=>({...v}))
  if(!enter)steps[0].r=jetty
  for(const n of points){
    const last=enter?steps.at(-1):steps[0]
    if(distance(n,last.n)<.045)continue
    if(enter)steps.push({n,r:jetty})
    else steps.unshift({n,r:jetty})
  }
  const path=new Path(steps.flatMap(q=>[q.n.x,q.n.z]))
  return {steps,path,walk:true,len:path.len,start:steps[0].n,finish:steps.at(-1).n,
    fromGap:enter?base.fromGap:0,toGap:enter?0:base.toGap}
}
function walking(g,nav,v,port,site,enter){
  if(v.name===site.name||span(v,site)<12||distance(loc(v),dockPoint(port))<16)return null
  const q=scenicWalk(g,nav,enter?v:site,enter?site:v,true)
  if(!q.route)return {gap:span(v,site),len:span(v,site),route:null}
  let route=q.route,ride=q.ride
  let extended=false
  const gap=enter?route.toGap:route.fromGap
  if(gap<169){
    const longer=stitch(route,port,enter)
    const joined=rideAlong(g,longer,enter?site.name:v.name,'',true)
    if(joined){route=longer;ride=joined;extended=true}
  }
  return {route,ride,extended,gap:route.fromGap+route.toGap,len:route.len+route.fromGap+route.toGap}
}
export function planSail(g,nav,dir,choices,from,to,pick=-1){
  const a=dir.resolve(from),b=dir.resolve(to)
  if(span(a,b)<4)return {error:'请换一个终点。'}
  const options=[]
  for(const line of choices){
    const start=span(a,line.entry),end=span(b,line.exit)
    // A ferry should not suggest reversing course or crossing a second
    // river on foot. Bound the access walk and favour the matching bank.
    if(start>5900||end>5900||start+end>span(a,b)*1.36+570)continue
    if(start>span(a,line.exit)+22||end>span(b,line.entry)+22)continue
    const cost=start+end+line.len*.217+(line.lines.length-1)*148
    options.push({cost,line})
  }
  options.sort((u,v)=>u.cost-v.cost)
  const best=options[0]?.cost??0
  const viable=options.filter(v=>v.cost<best*1.75+260).slice(0,3)
  // Do not offer a crossing until both banks have a reachable access route.
  // Compare the measured walks, not just the distance to the quay as the crow flies.
  const valid=[]
  for(const {line} of viable){
    const before=walking(g,nav,a,line.a,line.entry,true)
    const after=walking(g,nav,b,line.b,line.exit,false)
    if([before,after].some(v=>v&&(!v.route||v.len>7600||v.gap>250||v.route.steps.some(e=>e.r.deck||e.r.bridge))))continue
    const walkLen=(before?.len||0)+(after?.len||0)
    const score=walkLen+line.len*.217+(line.lines.length-1)*148
    valid.push({line,before,after,walkLen,score})
  }
  if(valid.length){
    valid.sort((a,b)=>a.score-b.score)
    const {line,before,after,walkLen}=valid.find(a=>a.line.id===pick)||valid[0]
    const coords=[],along=[]
    const point=p=>coords.push(p.x,p.z)
    point(loc(a))
    if(before)coords.push(...before.route.path.p)
    for(const l of line.lines){
      const t=l.trip
      point(dockPoint(l.a))
      coords.push(...t.path.p)
      point(dockPoint(l.b))
      if(!along.length)along.push({v:l.entry})
      along.push({v:l.exit})
    }
    if(after)coords.push(...after.route.path.p)
    point(loc(b))
    const path=new Path(coords)
    return {sail:true,line,before,after,from:a,to:b,legs:[],along,walkLen,
      route:{path,len:path.len},alternatives:valid.map(v=>v.line)}
  }
  return {error:'附近没有合适的水上接驳。可以选一条示例航线，或改用地铁、公交。'}
}
function board(app,q,i){
  const u=app.u,l=q.line.lines[i]
  app.map.a.setPin(null)
  u.route(l.trip)
  u.sailPass={q,i}
  app.modeChanged()
  app.toast(l.name+' · 开往'+l.exit.name+(i+1<q.line.lines.length?' · 到岸按 E 换船':' · V 切换甲板'))
}
function startWalk(app,q,enter){
  const {u,map}=app,v=enter?q.line.entry:q.to
  const leg=enter?q.before:q.after
  const goal=enter&&leg?.extended?{...v,dest:{...dockPoint(q.line.a),y:1.796}}:v
  const start=leg?.route?.start
  if(!leg||!start)return false
  map.a.setPin(null)
  if(leg.ride&&(enter||leg.extended)){
    u.route({...leg.ride,name:v.name,guided:true,destination:goal})
  }else{
    if(enter)u.moveTo(0,start.x,start.z,leg.route.path.at(0).yaw)
    map.a.setPin(goal,leg.route)
  }
  if(enter)u.sailPass={q,i:-1}
  app.modeChanged()
  app.toast((enter?'前往':'下船 · 步行前往')+v.name+(enter?' · 到码头按 E 登船':''))
  return true
}
export function startSail(app,q,walk){
  if(!q?.sail)return
  app.map.a.plan=app.map.a.planPoint=null
  app.play()
  if(!walk||!startWalk(app,q,true))board(app,q,0)
}
export function ferryPrompt(u){
  const pass=u.sailPass
  if(!pass||u.tour)return ''
  const {q,i}=pass
  if(i<0){
    const near=nearPort(u.g,u.x,u.z,34)
    if(u.mode===0&&(near?.port===q.line.a||distance(u,q.line.entry.dest)<26))return '登船去'+q.line.lines[0].exit.name
    return ''
  }
  if(!u.liner||u.mode!==2)return ''
  if(i+1<q.line.lines.length)return '换船去'+q.line.lines[i+1].exit.name
  return q.after?'下船继续步行':'下船 · '+q.line.exit.name
}
export function ferryAction(app){
  const u=app.u
  if(!ferryPrompt(u))return false
  const {q,i}=u.sailPass
  if(i+1<q.line.lines.length)board(app,q,i+1)
  else{
    const b=q.line.b
    u.reset(0,{...dockPoint(b),y:b.height(b.L-1.1)+.043,yaw:b.yaw+Math.PI})
    if(!startWalk(app,q,false)){
      app.modeChanged()
      app.toast('已到岸 · '+b.name)
    }
  }
  return true
}
