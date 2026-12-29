import { distance, meters, min, max, clamp } from './geo.js'
import { icon } from './icons.js'
import { esc } from './panels.js'
import { serviceText, linePill } from './rail.js'
const $=q=>document.querySelector(q)
const number=l=>l.n===21?'阳逻':l.n
const chip=l=>`<span class="colorNum" style="--line:${l.color}">${number(l)}</span>`
function opt(label,action,selected){
  return `<button data-act="${action}" class="${selected?'selected':''}" aria-pressed="${!!selected}">${label}</button>`
}
export class RailCatalog {
  constructor(p){
    this.panel=p;this.net=p.rail
    this.dir=1
  }
  enter(site=null){
    const p=this.panel, active=p.p.ride
    p.planner.input()
    p.tab='rail'
    const stop=this.net.identify(site)
    if(stop){
      this.node=stop.platforms.find(a=>a.line===this.node?.line)||stop.platforms[0]
      this.dir=1
    }else if(active){
      this.node=active.current
      this.dir=active.dir
    }else if(!this.node){
      // A high-level view of Hankou makes a useful first ride.
      this.node=this.net.stops.get('循礼门').platforms.find(a=>a.line.n===1)
      this.dir=-1
    }
    this.refresh()
  }
  refresh(focus=true,reset=true){
    const p=this.panel,a=p.a,n=this.node
    if(!n)return
    if(!n.line.ring && !n.links.find(e=>e.dir===this.dir))this.dir=-this.dir
    p.clear()
    const trip=this.net.service(n,this.dir)
    if(!trip)return
    this.plan=trip
    a.plan=trip
    a.railFocus=n
    p.list(reset)
    if(focus){
      const l=n.line.path.box
      const k=min((a.width-52)/max(350,l.X-l.x),(a.height-75)/max(350,l.Z-l.z))
      a.focus(l.cx,l.cz,clamp(k/a.allFit,1,38))
    }
    p.redraw()
  }
  pick(v){
    const stop=this.net.identify(v)
    if(!stop){
      this.panel.app.toast('点选车站圆点，或在站名表中选择出发站')
      return
    }
    this.node=stop.platforms.find(a=>a.line===this.node?.line)||stop.platforms[0]
    this.refresh(false)
  }
  list(catalog){
    const p=this.panel,net=this.net,node=this.node,line=node.line, d=this.dir
    p.items=[]
    const active=p.p.ride
    const leg=this.plan.legs[0], nearest=net.nearby(p.p,1)[0]
    const name=line.ring?'绕行一圈':leg.to.name
    const links=node.links.filter(e=>e.change)
    const positions=[...line.list]
    if(d<0)positions.reverse()
    if(line.ring)positions.push(...positions.splice(0,positions.indexOf(node)))
    const order=positions.indexOf(node)
    catalog.innerHTML=`
    <div class="railPicker">
    ${active?'<button class="backRide" data-act="back">'+icon('play',15)+' 返回列车 · '+active.line.label+' '+esc(active.current.name)+'</button>':''}
    <div class="lineGrid" aria-label="选择地铁线路">
      ${net.lines.map(l=>opt(chip(l),'railLine:'+l.n,line===l)).join('')}
      <button data-act="railNear" title="离我最近的站" aria-label="离我最近的站">${icon('locate',17)}</button>
    </div>
    <div class="railCover" style="--line:${line.color}">
      <div>${linePill(line)} <strong>${esc(node.name)}</strong></div>
      <small>${line.n===1?'汉口高架线':line.n===12?'环线':line.hi.length?'含地面或高架区间':'地下线路'} · 漫游范围内 ${line.list.length} 站</small>
      <div class="directions">${[-1,1].map(dir=>line.ring||node.links.some(a=>a.dir===dir)?opt(serviceText(line,dir),'railWay:'+dir,d===dir):'').join('')}</div>
      <button class="railGold" data-act="railRide">${icon('metro',17)} 上车${line.ring?' · '+name:' · 至 '+esc(name)} <span>${leg.edges.length} 站</span></button>
      <div class="railShort"><button data-act="railPlan">${icon('route',14)} 选目的地</button><button data-act="railJump">到站外</button></div>
      ${links.length?'<div class="changeAt">换乘 '+links.map(e=>'<button data-act="railNode:'+e.to.id+'">'+chip(e.to.line)+(e.outside?'出站':'')+'</button>').join('')+'</div>':''}
    </div>
    <button data-act="railNear" class="railNearby">${icon('locate',14)} 最近 · ${esc(nearest.stop.name)} <span>${meters(nearest.d)}</span></button>
    <div class="stationList" style="--line:${line.color}">
      ${positions.map((v,i)=>`<div class="stationRow ${v===node?'railCurrent':''} ${i<order?'pastStop':''}">
        <button data-act="railNode:${v.id}"><span class="stationDot"></span><span>${esc(v.name)}</span>
        <span>${v.links.filter(e=>e.change).map(e=>chip(e.to.line)).join('')}</span></button>
        ${i>order?'<button class="until" data-act="railUntil:'+v.id+'">坐到这</button>':v===node?'<span>起点</span>':''}
      </div>`).join('')}
    </div>
    </div>`
    $('.panelnote span').textContent='点站名换起点 · 地图外的区段未收录'
  }
  handle(action,arg){
    if(!action.startsWith('rail'))return false
    const p=this.panel,a=p.a
    if(action==='railAt'){
      this.enter(p.chosen)
      return true
    }
    if(p.tab!=='rail'||!this.node)return false
    const v=this.net.nodes[+arg]
    if(action==='railLine'){
      const line=this.net.lines.find(l=>l.n===+arg)
      const other=this.node.links.find(e=>e.to.line===line&&e.change)
      this.node=other?.to||line.list[0]
      this.dir=1
    }else if(action==='railNear'){
      this.node=this.net.nearby(p.p,1)[0].stop.platforms[0]
    }else if(action==='railWay'){
      this.dir=+arg
      this.refresh(false,false)
      return true
    }else if(action==='railNode'){
      if(!v)return true
      const same=this.node.line===v.line
      this.node=v
      this.refresh(!same)
      if(same && a.zoom>3){
        a.focus(v.x,v.z,a.zoom);p.redraw()
      }
      return true
    }else if(action==='railJump'){
      p.tab='poi';p.list()
      p.select(this.node.stop.site)
      p.place('jump')
      return true
    }else if(action==='railPlan'){
      p.planner.open(this.node.stop.site,'from',true)
      return true
    }else if(action==='railRide'||action==='railUntil'){
      const plan=action==='railRide'?this.plan:this.net.service(this.node,this.dir,v)
      if(plan)p.app.beginRail(plan)
      return true
    }else return false
    this.refresh()
    return true
  }
}
export function details(q,simple){
  const walk=e=>e.d>19?`<div class="railLink">${icon('walk',15)}<span>${esc(e.site.name)}<small>${e.approx?'直线约 ':'步行约 '}${meters(e.d)}</small></span></div>`:''
  return `
  <div class="routebox railbox">
    <div class="routeheading"><strong>${q.stops} 站</strong><small>${meters(q.metres)} · ${q.legs.length>1?'换乘 '+(q.legs.length-1)+' 次':'直达'}</small></div>
    <div class="directions">${opt('综合推荐','railPref:best',!simple)}${opt('少换乘','railPref:few',simple)}</div>
    <div class="routeactions">
      <button data-act="begin:metro" class="gold">${icon('metro',15)} 直接乘车</button>
      ${q.entry.leg?'<button data-act="begin:access">步行进站</button>':''}
      <button data-act="showtrip" title="路线全览" aria-label="路线全览">${icon('map',15)}</button>
    </div>
    <p>从${esc(q.legs[0].from.name)}上车，${esc(q.legs.at(-1).to.name)}下车。列车按游戏时间运行。</p>
  </div>
  <div class="railSteps">
    ${walk(q.entry)}
    ${q.steps.map((v,i)=>v.change?
      `<div class="railLink handover">${icon('walk',15)}<span>${v.outside?'出站换乘':'站内换乘'}${v.from.name!==v.to.name?' · '+esc(v.to.name):''}<small>${esc(v.from.name)} → ${v.to.line.label}</small></span></div>`:
      `<button class="oneRide" data-act="railLeg:${i}" style="--line:${v.line.color}"><div>${linePill(v.line)} <span>${esc(v.head)}</span></div>
        <strong>${esc(v.from.name)} → ${esc(v.to.name)}</strong>
        <small>${v.edges.length} 站 · ${meters(v.len)}</small>
        <small class="stopStrip">${v.edges.map(e=>esc(e.to.name)).join(' · ')}</small></button>`).join('')}
    ${walk(q.exit)}
  </div>`
}
