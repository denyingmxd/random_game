import { angle, distance } from './geo.js'
import { BusRide, roadRates, seatNames } from './bus-ride.js'

export function boardBus(app,plan,index=0){
  if(!plan?.legs?.[index])return
  const r=new BusRide(app.map.buses,plan,index)
  if(!r.trip){app.toast('这段公交无法连通，换一班车试试');return}
  const p=app.u
  const onBus=p.bus
  app.map.a.setPin(null)
  app.map.a.plan=null
  r.enter(p,onBus?p.rate:2,onBus?.view??0)
  app.play()
  if(index)app.toast('已换乘 · '+r.line.name+' 往 '+r.line.last)
}
function alight(app,mode=0){
  const p=app.u,r=p.bus,dir=app.map.dir
  const place=dir.resolve(r.current.site)
  const transfer=r.last&&r.nextLeg
  const to=transfer?r.nextLeg.from.site:r.end?r.plan.to:null
  const walk=transfer?r.plan.changeLeg:r.end?r.plan.exit:null
  p.reset(0,place.dest)
  p.view=0
  app.map.a.setPin(null)
  let msg=r.current.name+' · 已下车'
  if(mode)p.change(mode)
  else if(to){
    if(transfer){
      p.connect={...r.plan,entry:{...walk,site:to},boardIndex:r.legIndex+1}
      msg='换乘 '+transfer.line.name+' · 到 '+to.name+' 按 E 上车'
    }
    if(distance(to.dest||to,p)>26){
      const leg=walk?.leg||app.map.nav.find(place,to,true)
      app.map.a.setPin(to,leg)
      const a=leg?.path.at(8)||to.dest||to
      p.yaw=p.face=p.focus=angle(a.x-p.x,a.z-p.z)
      if(!transfer)msg+='，步行至'+to.name
    }
  }
  app.modeChanged()
  app.toast(msg)
  app.save()
}

export function busAction(app,key,arg){
  const p=app.u,r=p.bus
  if(key==='travel'){
    if(!r.standing)r.arrive(p,r.index+1)
    alight(app,+arg)
    return true
  }
  if(key==='view'){
    r.view=(r.view+1)%seatNames.length
    r.center(p)
    app.toast(seatNames[r.view]+' · 拖动环看',1500)
    app.modeChanged()
    return true
  }else if(key==='park')r.paused=!r.paused
  else if(key==='pace')p.rate=roadRates[(roadRates.indexOf(p.rate)+1)%roadRates.length]
  else if(key==='railCollapse')r.fold=!r.fold
  else if(key==='departTrain')r.depart()
  else if(key==='reset'||key==='center')r.center(p)
  else if(key==='observe'||key==='stop'){
    if(r.standing){
      alight(app)
      return true
    }
    r.holdExit=!r.holdExit
    app.toast(r.holdExit?'将在 '+r.next.name+' 等候下车':'已取消下站停留',1750)
  }else if(key==='nextStop'){
    if(r.last){
      if(r.end)alight(app)
      else app.beginBus(r.plan,r.legIndex+1)
      return true
    }
    r.arrive(p,r.index+1)
    r.wait=6
  }else if(key==='railSeek'){
    const i=Number(arg)
    if(Number.isInteger(i)&&i>=0&&i<r.events.length){
      r.arrive(p,i)
      r.holdExit=false
      r.wait=6
    }
  }else return false
  app.map.a.last=null
  app.lastHud=-100
  app.dirty=true
  app.hud(true)
  return true
}
