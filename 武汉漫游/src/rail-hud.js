import { seatNames } from './bus-ride.js'
import { rideRates } from './metro-ride.js'
import { linePill } from './rail.js'
import { meters, distance, angle } from './geo.js'
import { icon } from './icons.js'
import { esc } from './panels.js'
const $=q=>document.querySelector(q)
const text=(el,t)=>{if(el.textContent!==t)el.textContent=t}
const pct=(n)=>Math.min(100,Math.max(0,n*100)).toFixed(1)+'%'

export function findTrain(app) {
  const p=app.u
  if(p.mode||p.lookout||p.tour||p.ride)return null
  const q=p.connect
  if(q){
    const gate=q.entry.site
    if(distance(p,gate.dest||gate)<52 || (q.entry.leg&&distance(p,q.entry.leg.finish)<17))return {ticket:q,name:q.bus?'上车 · '+q.legs[q.boardIndex||0].line.name:'进站 · '+q.legs[0].from.name}
    return null
  }
  let best=null, d=Infinity
  for(const v of app.map.dir.around(p.x,p.z,59)){
    if(v.kind!=='地铁站'&&v.kind!=='地铁口')continue
    const near=distance(v,p)
    if(near>d||near>(v.kind==='地铁站'?45:31))continue
    const stop=app.map.rail.identify(v)
    if(stop){
      best={site:v,name:'乘地铁 · '+stop.name}
      d=near
    }
  }
  const bus=app.map.buses.nearby(p,25)[0]
  if(bus&&bus.d<d)return {bus:true,site:bus.stop.site,name:'公交 · '+bus.stop.name}
  return best
}
export function walkIn(app,q){
  const p=app.u, e=q.entry
  if(!e.leg)return q.bus?app.beginBus(q):app.beginRail(q)
  const gate=e.site,v=e.leg.path.at(10)
  const a=q.from.dest||q.from
  p.reset(0,{...a,y:a.y??app.g.surface(a.x,a.z).y,yaw:angle(v.x-a.x,v.z-a.z)})
  p.view=0;p.connect=q
  app.map.a.plan=null
  app.map.a.setPin(gate,e.leg)
  app.play()
  app.toast('步行至 '+gate.name+'，到站后按 E 上车')
}
function disembark(app,mode=0){
  const p=app.u,r=p.ride,net=app.map.rail
  const end=r.end
  const next=app.map.dir.resolve(r.doorSite)
  const to=end?r.plan.to:null
  const where=r.current.name
  const exit=end&&r.transfer?.outside?r.plan.exit.site:null
  const entry=exit?app.map.dir.resolve(exit):next
  p.reset(0,entry.dest)
  p.view=0
  if(entry.aim!==undefined)p.aim=entry.aim
  app.map.a.setPin(null)
  if(mode)p.change(mode)
  if(!mode&&to&&!net.identify(to)&&distance(to.dest||to,p)>22){
    const leg=r.plan.exit.leg||app.map.nav.find(entry,to,true)
    app.map.a.setPin(to,leg)
    const a=leg?.path.at(8)||to.dest||to
    p.yaw=p.face=p.focus=angle(a.x-p.x,a.z-p.z)
  }
  app.modeChanged()
  app.toast((exit?'出站换乘 · '+exit.name:where+' · 已出站')+(app.map.a.waypoint?'，继续步行到'+to.name:''))
  app.save()
}
export function rideAction(app,key,arg){
  const p=app.u,r=p.ride
  if(!r)return false
  const seek=()=>{
    r.sync(p)
    app.map.a.last=null
    app.lastHud=-100
    app.dirty=true
    app.hud(true)
  }
  if(key==='travel'){
    if(!r.standing)r.goNext()
    disembark(app,+arg)
    return true
  }
  if(key==='view'){
    r.view=(r.view+1)%3
    r.center(p)
    app.toast(['前窗 · 拖动环看','侧窗 · 拖动环看','车厢 · 拖动环看'][r.view],1300)
  }else if(key==='park')r.paused=!r.paused
  else if(key==='pace')r.rate=rideRates[(rideRates.indexOf(r.rate)+1)%rideRates.length]
  else if(key==='railCollapse')r.fold=!r.fold
  else if(key==='departTrain')r.depart()
  else if(key==='reset'||key==='center')r.center(p)
  else if(key==='observe'||key==='stop'){
    if(r.standing){
      disembark(app)
      return true
    }
    r.holdExit=!r.holdExit
    app.toast(r.holdExit?'已预约在 '+r.next.name+' 停留，再按 E 出站':'已取消下站停留',1700)
  }else if(key==='nextStop'){
    const change=r.last&&r.nextLeg
    if(r.end){disembark(app);return true}
    if(r.goNext()){
      r.waited=1
      if(change)app.toast((r.plan.steps[r.plan.steps.indexOf(r.leg)-1]?.outside?'已出站换乘 · ':'已换乘 · ')+r.line.label)
    }
  }else if(key==='railSeek'){
    const i=Number(arg)
    if(Number.isInteger(i) && i>=0 && i<r.events.length){r.arrive(i);r.waited=1;r.holdExit=false}
  }else return false
  seek()
  return true
}
function btn(key,label,title,cls=''){
  return '<button class="'+cls+'" data-act="'+key+'" title="'+title+'" aria-label="'+title+'">'+label+'</button>'
}
export function rideHud(app,force){
  const p=app.u,r=p.ride||p.bus,h=$('#trainHud'),bus=!!p.bus
  if(!r||app.hide)return
  const next=r.next,current=r.current,arrived=r.last
  const stopName=r.standing?current.name:next.name
  const action=arrived?(r.end?'终点站':(r.transfer?.outside?'出站换乘':'换乘站')):(r.standing?'停靠':'下一站')
  const rate=bus?p.rate:r.rate
  text($('#district'),bus?r.line.name+' · '+Math.round(p.speed*3.6)+' km/h':r.line.label+' · '+(r.at.sky?'高架':'地下'))
  text($('#road'),(r.standing?current.name:'开往 '+next.name))
  app.map.a.updateMini(p,force)
  const key=[bus?'b'+r.line.id:r.line.n,r.legIndex,r.index,r.standing,r.paused,rate,r.holdExit,r.view,r.dir,r.leg.to.id,r.fold].join('/')
  if(force||key!==h.dataset.key){
    h.dataset.key=key
    h.classList.toggle("folded",!!r.fold)
    h.classList.toggle("cab",bus?r.view===1:r.view===0)
    const offer=r.last&&r.nextLeg?esc(r.nextLeg.line.label)+' 换乘':r.last?bus?'下车':'出站':'下一站'
    let tip=r.last&&r.nextLeg?(r.transfer?.outside?'出站至 ':'换乘 ')+r.nextLeg.from.name+' · '+r.nextLeg.head : r.end?('终点 · '+r.plan.to.name):r.leg.head
    if(r.holdExit)tip=r.standing?'已停靠，可下车或继续乘坐':'已预约在下一站停留'
    const n=r.events.length,start=Math.min(Math.max(0,r.index-1),Math.max(0,n-5)),stops=r.events.slice(start,start+5)
    h.style.setProperty('--line',r.line.color)
    h.innerHTML=`<div class="railStatus">${bus?'<b class="linepill">'+esc(r.line.name)+'</b>':linePill(r.line)}<span><small>${action}</small><strong>${esc(stopName)}</strong></span>
        <span class="railReadout"></span><span class="railDir">${esc(tip)}</span>
        ${r.last?'':btn('park',icon(r.paused?'play':'pause',17),r.paused?'继续 J':'暂停 J','togPlay')}
        ${btn('pace',rate+'×','切换倍速 X','railRate')}
        ${btn('railCollapse',icon(r.fold?'up':'down',16),r.fold?'展开乘车控制':'收起乘车控制','foldRail')}</div>
      <div class="railProgress"><i></i></div>
      <div class="rideStations">${stops.map((a,i)=>btn('railSeek:'+(start+i),esc(a.name),esc(a.name+'站'),i+start<r.index?'passed':i+start===r.index?'here':i+start===r.index+1?'next':'')).join('')}</div>
      <div class="railCommands">
        ${btn('view',icon('eye',16)+' '+(bus?seatNames:['前窗','侧窗','车厢'])[r.view]+' <kbd>V</kbd>','切换视角 V')}
        ${bus?btn('buses',icon('bus',15)+' 线路','公交线路 7','railDiagram'):btn('metro',icon('metro',15)+' 线路','线路图 6','railDiagram')}
        ${r.standing&&!arrived?btn('departTrain','发车','立即发车'):''}
        ${!r.end?btn('nextStop',offer+' <kbd>Y</kbd>',offer+' Y',arrived?'gold':''):''}
        ${btn('observe',(r.standing?'下车':r.holdExit?'取消停留':'下站停留')+' <kbd>E</kbd>','下车或在下站停留 E',r.end?'gold':'')}
      </div>`
  }
  text(h.querySelector('.railReadout'),r.standing?(r.last?'已抵达':r.paused?'暂停':'已开门'):
    r.paused?'暂停':bus&&p.braking&&p.speed<.1?'等红灯':meters(bus?r.next.at-p.progress:r.dNext))
  h.querySelector('.railProgress i').style.width=pct(bus?p.progress/r.trip.len:r.distance/r.leg.len)
}
