import { Grid, project, level, distance, abs, min, max, BASE, clamp, PI } from './geo.js'
const {cos,sin}=Math
export const phaseOffset = (q) => (abs(q.dx) > abs(q.dz) ? 12 : 0)
export function phase(time,offset){
  const t=(time+offset)%24
  return {state:t<10?'go':t<12?'amber':'red',seconds:Math.ceil(t<10?10-t:t<12?12-t:24-t),t}
}
function physical(g,p){
  return !g.nearbyBridge(p.x,p.z,8)&&!g.wet(p.x,p.z)&&level(p.x,p.z)<BASE+.65
}
function approach(g,p,r){
  const set=[]
  for(const u of g.rg.point(p.x,p.z)){
    if(u.r===r || u.r.k>5 || u.r.bridge||u.r.profile||u.r.rule&1||u.r.f&8)continue
    if(abs(u.dx*p.dz-u.dz*p.dx)<.57)continue
    const a=project(p.x,p.z,u.x,u.z,u.X,u.Z)
    if(a.d<=1.24)set.push(u.r)
  }
  return set.sort((a,b)=>a.k-b.k || b.w-a.w)[0]
}
export function buildCrossings(g){
  const grid=g.crossGrid=new Grid(74)
  const all=g.crossings=[]
  const tagged=g.data.streetMarkers||[]
  const covered=new Set()
  const drop=(r,s,dir,signal,stripe,osm,intersection=null)=>{
    const q=r.path.at(s),l=r.path.len
    if(s<1.7||s>l-1.7 || !physical(g,q))return false
    if(r.f&1){
      if(dir<0)return false
      dir=1
    }
    const gap=signal?21:10
    for(const h of grid.query(q.x,q.z,gap)){
      const d=distance(h,q)
      if(d>gap||abs(q.dx*h.dx+q.dz*h.dz)<.786)continue
      if(d<4 && h.r!==r && !osm)return false
      const off=abs(q.dz*(h.x-q.x)-q.dx*(h.z-q.z))
      if(off>max(3.62,r.w*.32))continue
      if(h.r!==r&&h.dir&&dir&&dir*h.dir*(h.dx*q.dx+h.dz*q.dz)<0)continue
      if(h.signal && !signal)return false
      if(h.signal===signal && (h.r===r || d<gap*.64)){
        if(h.r===r && h.dir!==dir)h.dir=0
        if(osm)covered.add(osm)
        return false
      }
    }
    const a={...q,r,s,dir,signal,stripe,osm,phase:phaseOffset(q),road:intersection?.name||''}
    all.push(a)
    if(osm)covered.add(osm)
    grid.put(q.x,q.z,q.x,q.z,a)
    if(signal)(r.signals??=[]).push(a)
    return true
  }
  // A mapped light is often the node shared by several centre lines,
  // rather than the point where a driver needs to stop. Place stripes and
  // the signal on the appropriate inbound side of each approach.
  for(const [id,x,z,kind,which,links] of tagged.slice().sort((a,b)=>(b[3]&1)-(a[3]&1))){
    for(const j of links){
      const r=g.routes[j]
      if(!r||r.tube||r.bridge||r.profile||r.k>5||r.rule&1)continue
      const pos=r.path.nearest(x*.1,z*.1)
      if(pos.d>3.48)continue
      const crossing=approach(g,r.path.at(pos.s),r)
      const signal=!!(kind&1),stripe=!!(kind&4)
      if(!crossing){
        const s=clamp(pos.s,2.21,r.path.len-2.21)
        if(!which && r.f&1 && s<2.4 && pos.s<.1 && links.length>1)continue
        drop(r,s,which,signal,stripe,id)
      }else{
        for(const dir of [1,-1]){
          if(which&&which!==dir)continue
          const s=pos.s-dir*(crossing.w*.5+4.1)
          drop(r,s,dir,signal,stripe,id,crossing)
        }
      }
    }
  }
  g.mappedCrossings=covered.size
  g.sourceCrossings=all.length
  // The G316 through lanes here are tagged trunk, but meet four ordinary
  // signal-controlled junctions. Stop positions are approximations upstream
  // of the kerb. The footbridges replace the zebra on the main carriageways.
  const arterial=new Map([
    [1583991162,['石牌岭路',13]], [1591300244,['石牌岭路',15]],
    [149554157,['宝通寺路',12]], [1591300241,['宝通寺路',13]],
    [149554144,['丁字桥路',15]], [149554158,['丁字桥路',14]],
    [1279820668,['中南路',16]], [1592528974,['中南路',15]],
    [1087625649,['武珞路',14]], [231522779,['武珞路',13]],
    [1528659673,['武珞路',34]], [103754328,['武珞路',15]],
  ])
  for(const r of g.routes){
    const spec=arterial.get(r.sid)
    if(!spec)continue
    const [name,d]=spec
    if(drop(r,r.path.len-d,1,true,false,null,{name}))all.at(-1).survey=true
  }
  // At untagged major junctions supplement sparse mapping. Never replace
  // a mapped uncontrolled zebra with a guessed traffic light.
  for(const r of g.routes){
    if(!r.name||r.profile||r.bridge||r.f&12||r.rule&129||r.k<1||r.k>4||r.path.len<41)continue
    const path=r.path
    let last=-80
    for(const s of path.ds){
      if(s-last<63)continue
      const p=path.at(s)
      const cross=approach(g,p,r)
      if(!cross?.name||r.name===cross.name||cross.k<1||cross.k>4||cross.f&4||cross.rule&128)continue
      if(min(r.k,cross.k)>2 || max(r.k,cross.k)===4&&min(r.k,cross.k)>1)continue
      if(grid.query(p.x,p.z,32).some(v=>v.osm&&distance(p,v)<29))continue
      const signal=r.k<=3&&cross.k<=3
      const k=cross.w*.5+4.4
      for(const dir of [1,-1])if(drop(r,s-dir*k,dir,signal,true,null,cross))last=s
    }
  }
  for(const r of g.routes)if(r.signals)r.signals.sort((a,b)=>a.s-b.s)
}
export const carDistance=(q,car)=>{
  const dx=q.x-car.x,dz=q.z-car.z
  return dx*Math.sin(car.yaw)-dz*Math.cos(car.yaw)
}
export function nextControl(t,s){
  if(!t?.lights?.length)return null
  const a=t.lights
  let lo=0,hi=a.length
  while(lo<hi){
    const k=(lo+hi)>>1
    if(a[k].at<s-.31)lo=k+1
    else hi=k
  }
  return a[lo]||null
}
export function driverLight(g,p){
  const trip=p.tour
  if(trip?.lights){
    const q=nextControl(trip,p.progress)
    return q&&q.at-p.progress<=135?{...q,distance:q.at-p.progress}:null
  }
  // Local reference for manual driving. Reject perpendicular roads,
  // parallel carriageways and other height levels.
  let best=null
  const f=sin(p.yaw),u=-cos(p.yaw)
  for(const mark of g.crossGrid.query(p.x,p.z,108)){
    if(!mark.signal)continue
    const ax=mark.x-p.x,az=mark.z-p.z
    const along=ax*f+az*u
    if(along<.21||along>105||best?.distance<along-5)continue
    const c=f*mark.dx+u*mark.dz
    if(abs(c)<.851||mark.dir*c<0||abs(ax*u-az*f)>mark.r.w*.55+along*.052+1)continue
    if(abs(level(mark.x,mark.z)-p.y)>3.24)continue
    best={mark,distance:max(0,along-5.3),at:along}
  }
  return best
}

// Match stop lines to the smoothed lane actually driven, including turns.
// Each direction is checked separately so leaving an intersection does
// not cause a second stop in front of the oncoming traffic lights.
export function routeLights(path,roads,coach=false){
  const candidates=new Map()
  for(let i=1;i<path.ds.length;i++){
    const r=roads[i]
    if(!r.signals)continue
    const j=i*2
    const x=path.p[j-2],z=path.p[j-1],X=path.p[j],Z=path.p[j+1]
    const l=path.ds[i]-path.ds[i-1]
    if(l<.001)continue
    for(const mark of r.signals){
      if(abs(mark.x-x)>26||abs(mark.z-z)>26)continue
      const dx=X-x,dz=Z-z
      const alignment=(mark.dx*dx+mark.dz*dz)/l
      if(abs(alignment)<.67||mark.dir*alignment<0)continue
      const a=project(mark.x,mark.z,x,z,X,Z)
      if(a.d>r.w/2+1.1)continue
      const off=abs((mark.x-a.x)*mark.dx+(mark.z-a.z)*mark.dz)
      if(off>1.7||candidates.get(mark)?.off<=off)continue
      const at=path.ds[i-1]+a.v*l-(coach?9.5:5.94)
      if(at<=1||at+6>path.len)continue
      candidates.set(mark,{mark,at,off})
    }
  }
  let lights=[],last=-64
  for(const q of [...candidates.values()].sort((a,b)=>a.at-b.at)){
    if(q.at-last<30)continue
    lights.push(q)
    last=q.at
  }
  return lights
}
export function stopDistance(p,t){
  if(!p.obeyLights||!t.lights?.length)return Infinity
  const next=nextControl(t,p.progress)
  if(!next||next.at-p.progress>113)return Infinity
  const s=phase(p.lightTime,next.mark.phase)
  const d=next.at-p.progress
  if(s.state==='go'||p.late===next){p.braking=null;return Infinity}
  // Commit if amber first appeared too late for a safe braking distance.
  if(s.state==='amber' && p.braking!==next && p.speed>4.9 && d < p.speed*p.speed/16+.84){
    p.late=next
    return Infinity
  }
  p.braking=next
  return max(0,d)
}
