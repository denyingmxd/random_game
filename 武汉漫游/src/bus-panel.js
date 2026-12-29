import { clamp, min, max, meters, distance } from './geo.js'
import { esc } from './panels.js'
import { icon } from './icons.js'

const $=q=>document.querySelector(q)
const pill=l=>'<b class="linepill" style="--line:'+l.color+'">'+esc(l.name)+'</b>'
const btn=(key,label,on=false)=>'<button data-act="'+key+'" class="'+(on?'selected':'')+'" aria-pressed="'+on+'">'+label+'</button>'
const action=c=>'busPick:'+c.line.i+'-'+c.i
const short=l=>l.ref
const norm=s=>(s||'').normalize('NFKC').toLowerCase().replace(/[\s·-]+/g,'')
const badges=['413','703','542','653','1','武大1','华农2']

export class BusCatalog{
  constructor(panel){
    this.panel=panel
    this.net=panel.buses
    this.order=[...this.net.services].sort(([a],[b])=>a.localeCompare(b,'zh',{numeric:true}))
    this.node=null
  }
  nearby(p,r=110){
    return this.net.nearby(p,r)[0]
  }
  match(site,r=110){
    if(!site)return
    const list=this.net.nearby(site,r)
    return list.find(s=>s.stop.site===site||s.stop.site.osm===site.osm)||list[0]
  }
  from(site){
    const platform=this.match(site)?.stop
    if(!platform)return
    return platform.departures.find(c=>c.line===this.node?.line)||platform.departures[0]
  }
  enter(site=null){
    const p=this.panel,r=p.p.bus
    p.planner.input()
    p.tab='bus'
    let n=this.from(site)
    if(!n&&r){
      n=r.line.calls[r.current.i+1]?r.line.calls[r.current.i]:this.from(r.current.site)||r.line.calls[0]
    }
    this.node=n||this.node||this.net.services.get('413')[0].calls[0]
    this.refresh()
  }
  refresh(focus=true){
    const p=this.panel,a=p.a,n=this.node
    const plan=this.net.service(n.line,n.i)
    if(!plan){p.app.toast('请选首站或中途站上车');return}
    this.plan=plan
    p.clear()
    a.plan=plan
    a.busPreview=n.i?this.net.skeleton(n.line):null
    p.list()
    if(focus){
      const b=this.net.skeleton(n.line).box
      const k=min((a.width-85)/max(350,b.X-b.x),(a.height-130)/max(350,b.Z-b.z))
      a.focus(b.cx,b.cz,clamp(k/a.allFit,1,65))
    }
    p.redraw()
  }
  pick(v){
    const pos=this.node.line.calls.find(q=>q.site===v)
    if(pos&&pos===this.node.line.calls.at(-1)){
      this.panel.app.toast('此方向的末站，请选择反向或其他站点')
      return
    }
    const n=pos||this.from(v)
    if(!n){
      this.panel.app.toast('点地图上的站点圆标，或在站名表里选择起点')
      return
    }
    const same=n.line===this.node.line
    this.node=n
    this.refresh(!same)
  }
  matches(q){
    const out=[]
    for(const [ref,lines] of this.order){
      const l=lines[0]
      const k=norm(l.name)
      if(!q||k.includes(q)){
        out.push({c:l.calls[0],score:!q?5:q===norm(ref)||k===q?0:k.startsWith(q)?1:3})
        continue
      }
      for(const line of lines){
        const found=line.calls.slice(0,-1).find(c=>norm(c.name).includes(q)||norm(c.site.index?.py).includes(q)||norm(c.site.index?.ini).includes(q))
        if(found)out.push({c:found,score:norm(found.name)===q?2:4})
      }
    }
    return out.sort((a,b)=>a.score-b.score)
  }
  suggest(show=true){
    const wrap=$('#busResults'),input=$('#busSearch')
    const value=norm(input.value)
    if(!show){wrap.hidden=true;return}
    const results=this.matches(value)
    wrap.hidden=false
    wrap.innerHTML=results.map(({c})=>'<button data-act="'+action(c)+'">'+pill(c.line)+'<span>'+esc(c.name)+' → '+esc(c.line.last)+'</span></button>').join('')||'<div class="empty">未收录该线路或站名</div>'
    wrap.scrollTop=0
  }
  list(box){
    const p=this.panel,active=p.p.bus,n=this.node,l=n.line,net=this.net
    const more=net.services.get(l.ref)
    const near=this.nearby(p.p,2900)
    const others=n.platform.departures.filter(c=>c!==n&&c.line!==l)
    const chips=badges.map(id=>net.services.get(id)?.[0]).filter(Boolean)
    p.items=[]
    box.innerHTML=`<div class="railPicker busPicker">
      ${active?'<button class="backRide" data-act="back">'+icon('play',15)+' 返回公交 · '+esc(active.line.name)+' '+esc(active.current.name)+'</button>':''}
      <div class="busFind">${icon('search',15)}<input type="search" id="busSearch" autocomplete="off" aria-label="公交线路或站名" placeholder="线路号、站名、拼音"><button data-act="busAll">全部 ${net.services.size}</button></div>
      <div id="busResults" hidden></div>
      <div class="busChips">${chips.map(v=>btn(action(v.calls[0]),short(v),v.ref===l.ref)).join('')}</div>
      <div class="railCover" style="--line:${l.color}">
        <div class="departure">${pill(l)}<strong>${esc(n.name)}</strong></div>
        <small>${l.campus?'校园巴士':l.full?'公交线路':'图内区段'} · ${l.calls.length} 站 · 乘坐 ${meters(this.plan.len)}</small>
        ${more.length<2?'':'<div class="directions">'+more.map(m=>{
          const call=m.calls.slice(0,-1).find(c=>c.name===n.name)||m.calls[0]
          return btn(action(call),'往 '+esc(m.last),l===m)
        }).join('')+'</div>'}
        <button class="railGold" data-act="busRide">${icon('bus',17)} ${l.loop&&!n.i?'环行一圈':'乘到 '+esc(l.last)} <span>${this.plan.count} 站</span></button>
        <div class="railShort"><button data-act="busPlan">${icon('route',14)} 选目的地</button><button data-act="busJump">到站台</button></div>
        ${others.length?'<div class="changeAt">同站 '+others.map(c=>btn(action(c),esc(short(c.line)))).join('')+'</div>':''}
      </div>
      ${near?'<button class="railNearby" data-act="'+action(near.stop.departures[0])+'">'+icon('locate',15)+' 最近 · '+esc(near.stop.name)+'<span>'+meters(near.d)+'</span></button>':''}
      <div class="stationList" style="--line:${l.color}">
        ${l.calls.map((v,i)=>`<div class="stationRow ${i===n.i?'railCurrent':''} ${i<n.i?'pastStop':''}">
          <button data-act="${i===l.calls.length-1?'busFocus:'+i:action(v)}"><span class="stationDot"></span><span>${esc(v.name)}</span></button>
          ${i>n.i?'<button class="until" data-act="busUntil:'+i+'">坐到这</button>':i===n.i?'<span>起点</span>':''}
          </div>`).join('')}
      </div>
      </div>`
    $('.panelnote span').textContent='点站名改起点 · 部分线路仅收录图内区段'
    const input=$('#busSearch')
    input.oninput=()=>this.suggest(!!input.value)
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing&&input.value)$('#busResults button')?.click()
    }
  }
  handle(key,arg){
    const p=this.panel
    if(key==='busAt'){this.enter(p.chosen);return true}
    if(p.tab!=='bus')return false
    if(key==='busAll'){
      $('#busSearch').value=''
      this.suggest($('#busResults').hidden)
    }else if(key==='busPick'){
      const [l,n]=arg.split('-').map(Number)
      if(!this.net.lines[l]?.calls[n])return true
      this.node=this.net.lines[l].calls[n]
      this.refresh()
    }else if(key==='busFocus'){
      const v=this.node.line.calls[+arg]
      p.a.focus(v.x,v.z,clamp(.72/p.a.allFit,4,77));p.redraw()
    }else if(key==='busJump'){
      p.tab='poi';p.clear();p.select(this.node.site)
      p.place('jump')
    }else if(key==='busPlan'){
      p.planner.open(this.node.site,'from',false,true)
    }else if(key==='busRide'||key==='busUntil'){
      const q=key==='busRide'?this.plan:this.net.service(this.node.line,this.node.i,+arg)
      if(q)p.app.beginBus(q)
    }else return false
    return true
  }
}
export function busDetails(q,simple){
  const pref='<div class="directions">'+btn('railPref:best','推荐 · 最多换乘一次',!simple)+btn('railPref:few','仅直达',simple)+'</div>'
  if(!q||q.error)return pref+'<div class="empty">'+esc(simple?'附近未找到直达车，试试允许换乘。':q?.error||'选择起点和终点')+'</div>'
  const walk=(e,to)=>e.meters>20?`<div class="railLink">${icon('walk',15)}<span>步行至 ${esc(to.name)}<small>约 ${meters(e.meters)}</small></span></div>`:''
  const foot=(q.entry.meters||0)+(q.exit.meters||0)+(q.changeLeg?.meters||0)
  return `<div class="routebox railbox">
    <div class="routeheading"><strong>${q.count} 站</strong><small>车程 ${meters(q.len)} · 步行 ${meters(foot)}</small></div>
    ${pref}
    <div class="routeactions">
      <button data-act="begin:bus" class="gold">${icon('bus',16)} 直接乘车</button>
      ${q.entry.leg?'<button data-act="begin:access">走到车站</button>':''}
      <button data-act="showtrip" title="路线全览" aria-label="路线全览">${icon('map',15)}</button>
    </div>
    <p>从${esc(q.legs[0].from.name)}上车，${esc(q.legs.at(-1).to.name)}下车。班次、信号灯按游戏时间模拟。</p>
  </div><div class="railSteps">
    ${walk(q.entry,q.entry.site)}
    ${q.steps.map((v,i)=>v.change?
      `<div class="railLink handover">${icon('walk',15)}<span>${v.walk?.meters>20?'步行 '+meters(v.walk.meters)+' · ':'同站'}换乘 ${esc(v.to.line.name)}<small>${esc(v.to.name)}</small></span></div>`:
      `<button class="oneRide" data-act="railLeg:${i}" style="--line:${v.line.color}"><div>${pill(v.line)} <span>${esc(v.head)}</span></div>
        <strong>${esc(v.from.name)} → ${esc(v.to.name)}</strong>
        <small>${v.edges.length} 站 · ${meters(v.len)}</small>
        <small class="stopStrip">${v.edges.map(e=>esc(e.to.name)).join(' · ')}</small></button>`).join('')}
    ${walk(q.exit,q.to)}
  </div>`
}
