import {walkway} from './walk-clearance.js'
import { Path, abs, sin, cos, min, max, clamp, mix, angle, delta, level, project } from './geo.js'

export const bicycle={
  name:'骑行',icon:'bike',cruise:6.4,fast:11,back:1.74,
  cam:[4.18,1.225,.184,1.647,67],
  hint:'W 蹬车 · A / D 转向 · Shift 加速 · 空格 刹车 · 1 下车'
}

// A bicycle can be pushed where pedestrians have access. A signed cycle
// contraflow lane takes precedence over the one-way flag for motor traffic.
export function dismount(r,rev=false){
  const c=r.cycle||0
  if(c&4 || r.rule&32 || r.deck&&!(c&1) || r.sid>=1444795211&&r.sid<=1444795216)return true
  if(c&32)return !rev
  if(c&8)return false
  return !!(rev && (c&16 || r.f&1))
}
export function bikeCost(r,rev){
  if(dismount(r,rev))return r.rule&32?5.32:3.14
  if(r.cycle&1)return 1
  if(r.cycle&2)return 1.09
  return [3,2.08,1.83,1.65,1.4,1.31,1.19,1.4][r.k]||2.1
}

export function terrain(u){
  const {x,z,y,g}=u
  const f=g.surface(x,z,u.bridge,y,0)
  if(f.port||f.college||f.plaza)return {push:true}
  if(f.promenade)return {lane:f.promenade,push:f.ramp||dismount(f.promenade)}
  if(f.bridge===0)return {lane:g.bridges[0].road,push:false}
  let best=Infinity, lane=null, rev=false
  for(const a of g.rg.point(x,z)){
    const r=a.r
    if(r.k>7||r.tube)continue
    const q=project(x,z,a.x,a.z,a.X,a.Z)
    if(q.d>r.w*.5+.62)continue
    const h=r.bridge?r.path.at(a.start+q.v*a.l).y:r.profile?r.roadY(a.start+a.l*q.v,x,z):level(x,z)+.16
    if(abs(h-y)>1)continue
    const score=q.d+.47*abs(h-y)-(r.cycle&1 ? .53 : 0)
    if(score<best){best=score;lane=r;rev=a.dx*sin(u.yaw)-a.dz*cos(u.yaw)<-.22}
  }
  return {lane,push:lane?dismount(lane,rev):false}
}

export function newBike(u){
  const k=terrain(u)
  return {...k,spin:0,crank:0,slope:0,probe:0,ring:0,distance:0}
}
export function spin(u,dt,pedal=true){
  const b=u.bike, d=u.speed*dt
  b.spin+=d/.347
  if(pedal&&!b.push)b.crank+=d*.963
  b.distance+=abs(d)
  u.steps+=abs(d)*2.02
}
export function pedal(u,dt,{forward:f,side:a,brake,shift}){
  const b=u.bike
  if((b.probe-=dt)<=0){
    const old=b.push
    Object.assign(b,terrain(u))
    b.probe=.107
    if(old!==b.push&&b.push&&u.speed>2)u.alert('步行路段 · 已下车推行')
  }
  const rate=shift?bicycle.fast:bicycle.cruise
  const target=brake?0:f>0?f*(b.push?2.13:max(3,rate-b.slope*13)):bicycle.back*f
  const effort=brake?10.4:b.push?7.5:f*u.speed<0?6.6:f?(shift?3.96:2.93):max(.19,.84+b.slope*7.1)
  u.speed+=clamp(target-u.speed,-effort*dt,effort*dt)
  const speed=abs(u.speed)
  const yawRate=(u.speed<-.08?-1:1)*a*(speed<3?2.02:1.09+1.38/(1+speed*.28))
  u.turn=mix(u.turn,a,1-Math.exp(-dt*14))
  const dh=yawRate*dt
  u.yaw+=dh
  u.face=u.yaw
  if(u.grace<=0&&speed<.12)u.focus+=dh
  const lean=b.push?0:clamp(yawRate*speed*.027,-.346,.346)
  u.bank=mix(u.bank,lean,1-Math.exp(-dt*7.2))
  let y=u.y, d=u.speed*dt
  if(speed>.001&&!u.slide(sin(u.yaw)*d,-cos(u.yaw)*d))u.speed=0
  if(speed>.55)b.slope=mix(b.slope,clamp((u.y-y)/d,-.23,.23),1-Math.exp(-dt*6))
  u.pitch=b.slope
  spin(u,dt,f>0&&!brake)
}

// Cache the ground profile of a proposed ride. Reject auto-play if the
// graph's centreline goes through a wall, water or an unconnected deck.
// Manual guidance remains available for these routes.
export function rideAlong(g,route,name,desc='',onFoot=false,blocking=null){
  const {path,steps}=route,n=Math.ceil(path.len/(onFoot?.484:.628))
  if(!n||n>54000)return null
  const ds=path.len/n,Y=new Float32Array(n+1),bridge=new Int16Array(n+1),flags=new Uint8Array(n+1)
  const blocked=[]
  let j=1,prev=-1,y
  for(let i=0;i<=n;i++){
    const s=i*ds,q=path.at(s)
    while(j+1<steps.length&&path.ds[j]<s)j++
    const way=steps[j].r
    if(i===0)y=way.deck?(way.link?way.spans[0].a.y:way.deck.height(way.deck.nearest(q.x,q.z).s)):way.profile&&way.k>=6?way.roadY(way.path.nearest(q.x,q.z).s,q.x,q.z):level(q.x,q.z)+.16
    const f=g.surface(q.x,q.z,prev,y,0)
    // When starting on a low pier the correct level is below the bank.
    const step=f.ling?.95:f.bridge!==prev?1.23:.64
    if(f.wet||f.way?.tube||i&&abs(f.y-y)>step||!g.inside(q.x,q.z,18)){
      blocking?.add(way)
      return null
    }
    if(f.bridge<0&&g.collision(q.x,q.z,onFoot?.465:.539,f.y))
      blocked.push({i,w:way.w||3,way})
    y=Y[i]=f.y+(f.bridge>=0?.133:0)
    prev=bridge[i]=f.bridge
    flags[i]=steps[j].push||f.ramp||f.port||f.college||f.plaza||way.gate||way.rule&32?1:0
  }
  const sample=blocked.length?walkway(g,path,n,ds,Y,bridge,blocked,onFoot):s=>path.at(s)
  if(!sample){
    for(const b of blocked)blocking?.add(b.way)
    return null
  }
  const clampIndex=s=>clamp(Math.round(s/ds),0,n)
  const height=s=>{
    const f=clamp(s/ds,0,n),i=Math.floor(f)
    return mix(Y[i],Y[min(i+1,n)],f-i)
  }
  const yaw=s=>{
    const a=sample(s-1.33),b=sample(s+2.13)
    return angle(b.x-a.x,b.z-a.z)
  }
  return {
    name,desc,path,mode:0,bike:!onFoot,onFoot,aim:onFoot?.101:.154,len:path.len,speed:onFoot?3.2:6.7,itinerary:route,
    speedAt(s){
      if(onFoot)return flags[clampIndex(s)]?1.86:3.188
      if(flags[clampIndex(s)])return 2.063
      const turn=abs(delta(yaw(s-1),yaw(s+5.6)))
      return min(6.7,max(2.4,7.57-3.78*turn),max(2.06,Math.sqrt((path.len-s)*4.8)))
    },
    at(s){
      const i=clampIndex(s),q=sample(s)
      q.y=height(s);q.yaw=yaw(s)
      q.bridge=bridge[i];q.push=!!flags[i]
      q.slope=clamp((height(s+1)-height(s-1))*.5,-.21,.21)
      return q
    }
  }
}

// Re-route a short distance around a blocked link. Keep manual guidance
// when the alternatives are disconnected or require a long detour.
// Close small gaps on a forecourt or pavement, only after checking the
// complete link at walking height. Never claim this as a mapped road.
const apron={sid:0,name:'步行接驳',k:7,w:1.6,rule:128,cycle:4,f:0}
// At a gate the straight final metres from an OSM footpath may hit the
// wall beside the opening. Try the surveyed doorway and short doglegs,
// validating the whole connector against the same ground as the player.
function apronLink(g,p,place,d,bike){
  const q=place.dest
  if(!q||d<.2||d>86||p.bridge>=0||q.bridge>=0||abs(p.y-(q.y??p.y))>2.3)return null
  const radius=bike?.62:.51
  const clear=(a,b)=>{
    const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.22))
    let y=a.y
    for(let i=0;i<=n;i++){
      const x=mix(a.x,b.x,i/n),z=mix(a.z,b.z,i/n)
      const s=g.surface(x,z,-1,y,0)
      // A longer open forecourt is passable on foot. Don't invent a
      // crossing over another carriageway in the middle of it.
      if(d>32&&s.road&&Math.hypot(x-p.x,z-p.z)>7)return false
      if(s.wet||s.bridge>=0||s.way?.tube||abs(s.y-y)>.263||g.collision(x,z,radius,s.y))
        return false
      y=s.y
    }
    if(b.y!=null&&abs(b.y-y)>.39)return false
    return {...b,y}
  }
  if(clear(p,q))return [q]
  const bend=point=>{
    const k=clear(p,point)
    if(k&&clear(k,q))return [k,q]
  }
  // 招月洞 has a round, slanted gate. Use the landing in front of
  // its opening even for a user pin or a departure from "my position".
  const gate={x:-959.294,z:-977.36}
  if(Math.hypot(gate.x-p.x,gate.z-p.z)+Math.hypot(gate.x-q.x,gate.z-q.z)<d+5){
    const via=bend(gate)
    if(via)return via
  }
  // A narrow local search suffices for corners and offset openings.
  // Never extend through water, a building, a bridge or a steep drop.
  if(d<1.5||d>58||g.collision(q.x,q.z,radius,q.y))return null
  const dx=(q.x-p.x)/d,dz=(q.z-p.z)/d
  for(const r of [1.15,2.48,4.31,6.6,9.1]){
    if(r>d*.73+1.2)break
    for(const t of [.5,.24,.76])for(const j of [-r,r]){
      const via=bend({x:mix(p.x,q.x,t)-j*dz,z:mix(p.z,q.z,t)+j*dx})
      if(via)return via
    }
  }
  return null
}
function closeGaps(g,route,ride,a,b){
  const steps=route.steps.slice()
  const head=apronLink(g,ride.at(0),a,route.fromGap,route.bike)
  const tail=apronLink(g,ride.at(ride.len),b,route.toGap,route.bike)
  if(!head&&!tail)return
  const link=n=>({n,r:apron,push:route.bike})
  if(head){
    steps[0]=link(steps[0].n)
    steps.unshift(...head.reverse().map(link))
  }
  if(tail)steps.push(...tail.map(link))
  const path=new Path(steps.flatMap(v=>[v.n.x,v.n.z]))
  const joined={...route,path,steps,len:path.len,connector:path.len-route.len,start:steps[0].n,finish:steps.at(-1).n,
    fromGap:head?0:route.fromGap,toGap:tail?0:route.toGap,push:route.push+(route.bike?path.len-route.len:0)}
  const next=rideAlong(g,joined,b.name,'',!route.bike)
  if(next)return {route:joined,ride:next}
}
export function scenicWalk(g,nav,a,b,walk){
  const blocked=new Set()
  let first=null
  for(let i=0;i<4;i++){
    const route=nav.find(a,b,walk,blocked)
    if(!route||first&&(route.len>first.len*1.28+173||
      route.fromGap>first.fromGap+27||route.toGap>first.toGap+27))break
    first??=route
    const size=blocked.size
    const ride=rideAlong(g,route,b.name,'',walk===true,blocked)
    if(ride)return closeGaps(g,route,ride,a,b)||{route,ride}
    if(size===blocked.size)break
  }
  return {route:first,ride:null}
}

export function greenways(g){
  const trails=[
    ['东湖 · 书香道','穿过树荫，沿东湖南岸骑行，经过武大凌波门。',455186802],
    ['江滩追风','沿汉口江滩绿道向北，骑过二桥下方，看长江从右侧流过。',1056630009,1525361124,1057244227,533413540,533423338,1525361126,1525361023],
    ['南湖慢骑','从南湖东南岸出发，沿曲折的湖畔绿道往北。',853597185],
    ['骑过湖心','沿东湖绿道湖中道，骑过水杉和长堤，远望磨山。',122750321]
  ]
  return trails.flatMap(([name,desc,...ids])=>{
    const points=[],steps=[]
    for(const id of ids){
      const r=g.routes.find(r=>r.sid===id)
      if(!r)return []
      const p=r.path.p
      for(let i=0;i<p.length;i+=2){
        if(p[i]===points.at(-2)&&p[i+1]===points.at(-1))continue
        points.push(p[i],p[i+1])
        steps.push({n:{x:p[i],z:p[i+1]},r,push:dismount(r)})
      }
    }
    const path=new Path(points),route={path,steps,len:path.len,walk:true,bike:true}
    const trip=rideAlong(g,route,name,desc)
    return trip?[trip]:[]
  })
}
