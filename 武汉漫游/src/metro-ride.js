import { cos, sin, delta, clamp, max, min, abs, smooth, PI, angle } from './geo.js'
import { railPoint } from './rail.js'

export function timing(edge) {
  const accel=1.04
  const peak=min(edge.line.n===19 ? 31.6 : edge.line.n===1 ? 19.1 : 22.2, Math.sqrt(edge.len*accel))
  const ramp=peak/accel, cruise=max(0,edge.len/peak-ramp)
  return {peak,accel,ramp,cruise,total:ramp*2+cruise}
}
export function progressAt(len,timing,seconds) {
  const {ramp,cruise,total,peak,accel}=timing
  const t=clamp(seconds,0,total),left=total-t
  const offset=t<ramp?.5*accel*t*t:t<ramp+cruise?peak*(t-ramp*.5):len-.5*accel*left*left
  return {offset,speed:min(peak,accel*min(t,left))}
}
// Ambient trains have an independent repeating timetable in game seconds.
// Use the same acceleration envelope as the cab view. They run off the end
// of the local model before reappearing at the other city limit.
export class LocalService {
  constructor(line,dir){
    this.line=line;this.dir=dir
    const [a,b]=line.hi[0]
    this.lo=a;this.hi=b
    const stops=line.stations.map(q=>q.s)
    if(dir<0)stops.reverse()
    const path=dir>0?[a-166,...stops,b+166]:[b+166,...stops,a-166]
    let t=0
    this.timetable=[]
    for(let i=1;i<path.length;i++){
      const s=path[i-1],len=abs(path[i]-s),profile=timing({line,len})
      this.timetable.push({s,len,profile,t,to:path[i]})
      t+=profile.total+(i===path.length-1?5:16+(i%4)*1.67)
    }
    this.duration=t
    this.count=Math.max(1,Math.round(t/188))
  }
  at(seconds,i=0) {
    const phase=this.dir>0?.113:.247
    const d=this.duration,t=(seconds+d*(phase+i/this.count))%d
    let j=0
    while(j+1<this.timetable.length&&this.timetable[j+1].t<=t)j++
    const v=this.timetable[j], step=progressAt(v.len,v.profile,t-v.t)
    return v.s+this.dir*step.offset
  }
}
export const rideRates=[1,4,8,16]
export class MetroRide {
  constructor(p,plan){
    this.plan=plan
    this.rate=4
    this.paused=false
    this.legacyView=p.view
    this.view=0
    this.look=0
    this.tilt=0
    this.holdExit=false
    this.travelled=0
    this.setLeg(0)
    p.reset(0,railPoint(this.line,this.leg.from.s,this.dir))
    p.view=0
    p.ride=this
    this.center(p)
    this.sync(p)
  }
  setLeg(j){
    this.leg=this.plan.legs[j]
    this.legIndex=j
    this.line=this.leg.line
    this.dir=this.leg.dir
    this.events=[this.leg.from,...this.leg.edges.map(e=>e.to)]
    this.stops=[0]
    for (const e of this.leg.edges)this.stops.push(this.stops.at(-1)+e.len)
    this.arrive(0,true)
  }
  get nextLeg(){return this.plan.legs[this.legIndex+1]}
  get transfer(){return this.plan.steps[this.plan.steps.indexOf(this.leg)+1]}
  get current(){return this.events[this.index]}
  get next(){return this.events[this.index+1]}
  get last(){return !this.next}
  get end(){return this.last && !this.nextLeg}
  get dNext(){return this.next?this.stops[this.index+1]-this.distance:0}
  get s(){return this.leg.from.s+this.dir*this.distance}
  get door(){return this.standing ? smooth(min(this.waited*1.65,(this.last||this.holdExit?1.2:this.wait-this.waited)*1.65)) : 0}
  get at(){return railPoint(this.line,this.s,this.dir,2.05)}
  arrive(index,initial=false){
    this.index=index
    this.distance=this.stops[index]
    this.speed=0
    this.standing=true
    this.wait=initial?4.9:this.rate>4?2.7:4.3
    this.waited=initial?1:0
    this.phase=0
    if(!this.last)this.timing=timing(this.leg.edges[index])
  }
  goNext(){
    if(this.last){
      if(!this.nextLeg)return false
      this.setLeg(this.legIndex+1)
    }else this.arrive(this.index+1)
    this.holdExit=false
    return true
  }
  depart(){
    if(!this.standing||this.last)return
    this.waited=max(this.waited,this.wait-.65)
    this.holdExit=false
    this.paused=false
  }
  center(p){
    // Front cab, side seats or looking back down the car.
    const angle=[0,1.29,2.89][this.view]
    this.look=angle;this.tilt=[.046,.054,.096][this.view]
    p.focus=p.yaw+angle;p.aim=this.tilt;p.zoom=1
  }
  sync(p){
    const q=this.at
    p.x=q.x;p.z=q.z;p.y=p.camY=q.y;p.speed=this.speed
    p.face=p.yaw=q.yaw;p.focus=p.yaw+this.look
    p.aim=this.tilt
    p.road=false;p.bridge=-1;p.grace=0
  }
  tick(dt,p,input){
    // The camera remains freely steerable at a stop and while paused.
    this.look=delta(p.yaw,p.focus)+dt*(input.lx+input.side)*1.83
    this.tilt=clamp(p.aim+dt*(input.ly-input.forward)*1.04,-1.13,1.21)
    if(!this.paused){
      if(this.standing){
        this.waited+=dt
        if(!this.last&&!this.holdExit&&this.waited>=this.wait)this.standing=false
      }else{
        this.phase+=dt*this.rate
        const len=this.leg.edges[this.index].len
        const {offset,speed}=progressAt(len,this.timing,this.phase)
        this.speed=speed
        this.distance=this.stops[this.index]+offset
        if(this.phase>=this.timing.total)this.arrive(this.index+1)
      }
    }
    this.sync(p)
  }
  // Distances in the carriage's forward direction, independent of ring wrap.
  point(d=0,offset=2.05){return railPoint(this.line,this.s+d*this.dir,this.dir,offset)}
  eye(p){
    const a=this.at
    const [x,h,d]=[[.073,2.744,-.253],[-.593,2.546,-4.34],[-.16,2.76,-3.1]][this.view]
    const sway=sin(this.distance*.079)*.018*min(this.speed/13,1)
    const X=a.x+x*cos(a.yaw)+d*sin(a.yaw), Z=a.z+x*sin(a.yaw)-d*cos(a.yaw)
    const pos={x:X,y:a.y+h+sway,z:Z}
    const pitch=clamp(this.tilt,-1.15,1.26)
    const dir={x:sin(p.focus)*cos(pitch),y:-sin(pitch),z:-cos(p.focus)*cos(pitch)}
    return [pos,{x:X+dir.x*9,y:pos.y+dir.y*9,z:Z+dir.z*9},clamp((this.view===1?71:67)*p.zoom,39,85)]
  }
  get doorSite(){
    if(this.end && !this.transfer)return this.plan.exit.site
    if(!this.index&&!this.legIndex&&this.plan.entry.stop===this.current.stop)return this.plan.entry.site
    const q=this.current.stop
    let best=q.site,score=Infinity
    for(const exit of q.exits){
      const d=Math.hypot(exit.x-this.current.x,exit.z-this.current.z)
      if(d<score){score=d;best=exit}
    }
    return best
  }
}
