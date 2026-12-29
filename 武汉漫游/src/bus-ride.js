import {angle,delta,cos,sin,mix,clamp,min,max,abs} from './geo.js'
import {stopDistance} from './junctions.js'
import {pathSlice} from './bus-network.js'

export const roadRates=[1,2,4,8,16]
export const seatNames=['跟车','前窗','右窗','车厢']
// One connected way trace. The milestones refer to the actual lane driven,
// including offsets, corners and bridge approaches. Re-cut the lane only on
// boarding, so starting an intermediate trip cannot jump to the terminus.
export class BusRide{
  constructor(net,plan,leg=0){
    this.net=net
    this.plan=plan
    this.legIndex=leg
    this.leg=plan.legs[leg]
    const {line,from,to}=this.leg
    this.line=line
    const t=net.compile(line)
    if(!t)return
    const stops=t.berths.slice(from.i,to.i+1)
    if(stops.length<2)return
    const start=stops[0].at,end=stops.at(-1).at,len=end-start
    this.events=stops.map(({at,call})=>({...call,at:at-start}))
    this.trip={
      mode:1,coach:true,publicBus:true,name:line.name,end:to.name,len,
      lights:t.lights.filter(l=>l.at>start+6&&l.at<end-5).map(l=>({...l,at:l.at-start})),
      aim:.145,path:pathSlice(t.path,start,end),
      speed:line.campus?7:13.75,
      speedAt:s=>min(line.campus?7:13.75,.92*t.speedAt(s+start)),
      at:s=>t.at(start+clamp(s,0,len)),
      roadAt:s=>t.roadAt(start+clamp(s,0,len))
    }
    this.paused=false
    this.holdExit=false
    this.view=0
    this.fold=false
    this.doors=1
    this.travel=0
    this.index=0
    this.standing=true
  }
  get nextLeg(){return this.plan.legs[this.legIndex+1]}
  get last(){return this.index===this.events.length-1}
  get end(){return this.last&&!this.nextLeg}
  get current(){return this.events[this.index]}
  get next(){return this.events[this.index+1]}
  enter(p,rate=2,view=0){
    const q=this.trip.at(0)
    p.reset(1,q)
    p.tour=this.trip
    p.coach=true
    p.bus=this
    p.rate=rate
    this.view=view
    this.arrive(p,0)
    this.center(p)
  }
  center(p){
    p.view=this.view===0?0:1
    p.focus=p.yaw+(this.view===2?Math.PI*.5:0)
    p.aim=this.view?.031:.143
    p.zoom=1
  }
  arrive(p,index){
    if(index<0||index>=this.events.length)return
    this.index=index
    this.standing=true
    this.doors=1
    this.wait=index===0?4.8:3.64
    p.late=p.braking=null
    p.progress=this.current.at
    p.speed=0
    p.bank=0
    this.pose(p,0,true)
  }
  depart(){
    this.holdExit=false
    this.paused=false
    this.wait=min(.69,this.wait)
  }
  pose(p,dt,instant=false){
    const s=p.progress,t=this.trip,q=t.at(s)
    p.x=q.x;p.y=q.y;p.z=q.z;p.bridge=q.bridge
    const diff=delta(p.yaw,q.yaw)
    const turn=instant?diff:diff*(1-Math.exp(-dt*11))
    p.yaw+=turn
    p.face=p.yaw
    p.focus+=turn
    p.camY=q.y
    const a=max(0,s-3.9),b=min(s+3.9,t.len)
    const slope=Math.atan2(t.at(b).y-t.at(a).y,b-a)
    p.pitch=mix(p.pitch,clamp(slope,-.22,.22),instant?1:1-Math.exp(-dt*9))
    p.bank=instant?0:mix(p.bank,clamp(-turn*.17,-.018,.018),1-Math.exp(-dt*5))
  }
  tick(dt,p,input){
    const dx=(input.lx||0)+(input.side||0),dy=(input.ly||0)-(input.forward||0)*.76
    if(dx||dy)p.rotate(dx*dt*1.46,dy*dt*1.14)
    if(this.paused)return
    dt*=p.rate
    if(this.standing){
      if(this.holdExit||this.last){this.doors=1;return}
      this.wait-=dt
      this.doors=clamp(this.wait/.75,0,1)
      if(this.wait<=0)this.standing=false
      return
    }
    const s=p.progress,t=this.trip
    const dist=max(0,this.next.at-s),halt=min(dist,stopDistance(p,t))
    const aim=min(t.speedAt(s),Math.sqrt(halt*6.9))
    // Smooth approaches with a lower acceleration than the private car.
    p.speed=clamp(aim,p.speed-dt*5.45,p.speed+dt*2.42)
    p.progress+=min(halt,p.speed*dt)
    this.travel+=p.progress-s
    if(halt<.015)p.speed=0
    if(this.next.at-p.progress<.025)this.arrive(p,this.index+1)
    else this.pose(p,dt)
  }
  camera(p){
    // Interior eye and the body share the same height, rotation and pitch.
    p.visible=true
    const h=p.yaw,y=p.y,c=cos(h),s=sin(h),f=p.focus
    const [right,front,height]=this.view===1?[-.556,this.line.campus?2.35:4.03,2.04]:this.view===2?[.688,-1.42,1.91]:[.06,this.line.campus?-2.48:-3.87,2.09]
    const d=front*cos(p.pitch)-height*sin(p.pitch)
    const eye={x:p.x+d*s+right*c,z:p.z-d*c+right*s,y:y+height*cos(p.pitch)+front*sin(p.pitch)}
    const a=clamp(p.aim-cos(f-h)*p.pitch,-1.12,1.36)
    const tar={x:eye.x+sin(f)*cos(a)*40,z:eye.z-cos(f)*cos(a)*40,y:eye.y-sin(a)*40}
    return [eye,tar,clamp((this.view===3?74:66)*p.zoom,31,93)]
  }
}
