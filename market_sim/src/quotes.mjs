import {AREAS,UNIVERSE,cnDate,isoDay,cnBand} from './universe.mjs'
import {atOrBefore} from './market.mjs'
import {$,$$,icon,ib,btn,n,px,compact,cny,pct,tone,empty,selectOn} from './ui.mjs'

export const assetLabel=a=>`<span class="asset-label"><strong>${a.name}</strong><small><i class="badge ${a.area}">${{cn:'A',us:'美',coin:'币'}[a.area]}</i>${a.id}</small></span>`
const tinyTicker=(prices,base)=>{
  if(prices.length<2)return ''
  let high=-Infinity,low=Infinity
  for(const p of prices){high=Math.max(high,p);low=Math.min(low,p)}
  const diff=high-low
  const path=prices.map((p,i)=>(i?'L':'M')+(i/(prices.length-1)*96).toFixed(1)+' '+(diff?3+(high-p)/diff*25:15).toFixed(1)).join('')
  const color=prices.at(-1)>base?'var(--pos)':prices.at(-1)<base?'var(--neg)':'var(--mute)'
  return `<svg class="spark" viewBox="0 0 96 32" preserveAspectRatio="none" aria-hidden="true"><path d="${path}L96 32H0Z" fill="${color}" opacity=".09"/><path d="${path}" stroke="${color}" stroke-width="1.55" vector-effect="non-scaling-stroke" stroke-linejoin="round" fill="none"/></svg>`
}
function priceSpark(e,id) {
  const rows=e.m.rows[id]
  const count=atOrBefore(rows,e.day)+1
  const prices=rows.slice(Math.max(0,count-22),count).map(b=>b.c*b.adj)
  return tinyTicker(prices,prices[0])
}
const sortButton=(name,text)=>btn('sort',text+icon('sort',12),'',`data-sort="${name}"`)
export const listHTML=e=>`<div class="watch-tabs">
  ${btn('watchtab','自选','','data-watch="stars"')}${e.cfg.areas.map(k=>btn('watchtab',AREAS[k].short,'',`data-watch="${k}"`)).join('')}
  </div>
  <label class="quick-search">${icon('search',16)}<input id="search" type="search" placeholder="搜索名称或代码" aria-label="搜索所有已选市场" autocomplete="off" spellcheck="false" maxlength="40"><kbd>/</kbd></label>
  <div class="watch-head">${sortButton('name','名称')}<span class="wl-mini">走势</span>${sortButton('price','最新价')}${sortButton('change','涨跌幅')}</div>
  <div id="watchlist"></div>
  <button class="market-pulse" data-do="overview" title="查看全部标的表现"></button>`

export class Watchlist {
  constructor(desk,view){
    this.desk=desk
    this.e=desk.e
    this.app=desk.app
    this.root=$('.watch')
    this.list=$('#watchlist')
    this.search=$('#search')
    this.tab=view?.watch==='stars'||this.e.cfg.areas.includes(view?.watch)?view.watch:'stars'
    if(this.tab==='stars'&&!this.activeStars.length)this.tab=this.e.cfg.areas[0]
    this.sort=''
    this.desc=false
    this.search.oninput=()=>{this.list.scrollTop=0;this.refresh()}
    this.search.onkeydown=e=>{
      if(e.key==='Enter'&&this.visible.length){e.preventDefault();this.desk.select(this.visible[0].id);this.search.blur()}
      if(e.key==='Escape'){this.search.value='';this.search.blur();this.refresh();e.stopPropagation()}
    }
  }
  get activeStars(){
    return this.app.vault.stars.map(id=>UNIVERSE[id]).filter(a=>a&&this.e.cfg.areas.includes(a.area)&&this.e.quote(a.id))
  }
  action(action,d) {
    if(action==='watchtab') {
      this.search.value=''
      this.tab=d.watch
      this.list.scrollTop=0
      this.refresh()
      if(this.visible.length&&!this.visible.includes(this.desk.asset))this.desk.select(this.visible[0].id,null,false)
      this.desk.saveSoon()
    }else if(action==='sort'){
      if(this.sort!==d.sort){this.sort=d.sort;this.desc=d.sort!=='name'}
      else if(this.desc===(d.sort!=='name'))this.desc=!this.desc
      else this.sort=''
      this.list.scrollTop=0;this.refresh()
    }else if(action==='star'){
      const a=this.desk.asset
      this.app.vault.toggleStar(a.id)
      const on=this.app.vault.stars.includes(a.id)
      this.app.toast(a.name+(on?' 已加入自选':' 已移出自选'))
      this.refresh();this.quoteTop()
    }else if(action==='select'){
      this.desk.select(d.code)
    }else return false
    return true
  }
  refresh(){
    const e=this.e,query=this.search.value.trim().toLowerCase(),all=e.m.active(e.day)
    selectOn(this.root,'[data-watch]','watch',query?'':this.tab)
    for(const b of $$('[data-sort]',this.root)){
      const active=this.sort===b.dataset.sort
      b.classList.toggle('on',active)
      b.querySelector('svg').outerHTML=icon(active?(this.desc?'down':'up'):'sort',12)
    }
    const items=query?all.filter(a=>query.split(/\s+/).every(k=>a.search.includes(k))):
      this.tab==='stars'?this.activeStars:all.filter(a=>a.area===this.tab)
    if(this.sort){
      const way=this.desc?-1:1
      const field=this.sort==='price'?'c':'change'
      items.sort((a,b)=>way*(this.sort==='name'?a.name.localeCompare(b.name,'zh-Hans-CN'):e.quote(a.id)[field]-e.quote(b.id)[field]))
    }
    this.visible=items
    this.list.innerHTML=items.map(a=>{
      const b=e.quote(a.id)
      const halted=b.t!==e.day
      const marker=halted?(this.e.day===this.e.cfg.start&&this.e.m.sim?'基准价':(e.m.open(a.area,e.day)?'暂无行情':'休市')):''
      const color=tone(b.change)
      const title=(marker?marker+'，':'')+cnDate(b.t)+' 收盘 · '+a.industry
      return `<button class="watch-row${a===this.desk.asset?' selected':''}" data-do="select" data-code="${a.id}" title="${title}" aria-pressed="${a===this.desk.asset}">
        ${assetLabel(a)}<span class="wl-mini">${priceSpark(e,a.id)}</span>
        <span class="last-px num">${px(a,b.c,false)}${marker?'<small>'+marker+'</small>':''}</span>
        <span class="day-pct num ${color}">${pct(b.change)}</span></button>`
    }).join('')||empty(query?'search':'star',query?'当前没有匹配的标的':'还没有自选，点星标即可加入',query?btn('watchtab','清除搜索','link-btn',`data-watch="${this.tab}"`):btn('watchtab','浏览市场','link-btn',`data-watch="${e.cfg.areas[0]}"`))
    const today=all.map(a=>e.quote(a.id)).filter(b=>b.t===e.day)
    const r=today.filter(b=>b.change>1e-7).length
    const f=today.filter(b=>b.change< -1e-7).length
    const k=today.length
    $('.market-pulse').innerHTML=`<div class="between">
        <span>市场概览 ${icon('right',13)}</span>
        ${k?`<span><b class="pos">${r} 涨</b> <b class="neg">${f} 跌</b></span>`:'<span>暂无新行情</span>'}
      </div>
      <div class="breadth"><i style="width:${k?r/k*100:0}%"></i><i style="width:${k?f/k*100:0}%"></i></div>`
  }
  emphasize(code,show=false){
    // Selections can come from a holding, an order, a heat-map tile or a save.
    if(show&&!this.visible.includes(UNIVERSE[code])){
      this.search.value=''
      this.tab=UNIVERSE[code].area
      this.refresh()
    }
    for(const row of $$('.watch-row',this.root)){
      const active=row.dataset.code===code
      row.classList.toggle('selected',active)
      row.setAttribute('aria-pressed',String(active))
      if(active&&show){
        const y=row.getBoundingClientRect().top-this.list.getBoundingClientRect().top
        if(y<0||y+row.offsetHeight>this.list.clientHeight)this.list.scrollTop+=y-this.list.clientHeight/2
      }
    }
  }
  quoteTop(){
    const a=this.desk.asset,e=this.e,b=e.quote(a.id)
    const saved=this.app.vault.stars.includes(a.id)
    const band=a.cn?cnBand(a,e.day):0
    const title=a.exchange+' · '+a.industry+(b.noBand?' · 上市前五日不限幅':a.cn?' · 参考涨跌幅 '+n(band*100,0)+'%':'')
    const state=b.t===e.day?'':e.m.sim&&e.day===e.cfg.start?'起始价':!e.m.open(a.area,e.day)?'休市':'无新行情'
    const last=state?state+' '+isoDay(b.t).slice(5):a.exchange
    const chg=b.c-b.ref
    const data=[['今开',b.o],['最高',b.h],['最低',b.l],[(a.coin?'成交额':'成交量'),null]]
    $('#quoteTop').innerHTML=`<div class="quote-name">
        <div class="row">${btn('details',a.name,'ticker-title',`title="查看 ${a.name} 详情"`)}
        ${btn('star',icon('star',17,saved),'icon-btn quiet'+(saved?' gold-star':''),`aria-label="${saved?'移出自选':'加入自选'}" title="${saved?'移出自选':'加入自选'}"`)}</div>
        <div class="ticker-sub" title="${title}">${a.id} · ${last}</div>
      </div>
      <div class="quote-price num ${tone(b.change)}">
        <strong>${px(a,b.c)}</strong><div>${chg>0?'+':''}${px(a,chg,false)}　${pct(b.change)}</div>
      </div>
      <div class="quote-fields">${data.map(([key,v])=>`<span>${key}<b class="num ${v?tone(v-b.ref):''}">${v?px(a,v,false):(a.coin?'$':'')+compact(b.v)}</b></span>`).join('')}</div>
      ${ib('details','info','行情详情','quote-more',16)}`
  }
}

export function accountHTML(e){
  const [day,total,benchmark]=e.latest
  const daily=total-e.previous[1],net=total-e.cfg.initial
  const ratio=total?Math.max(0,(total-e.cash-e.unsettled)/total):0
  const history=e.s.curve
  const data=history.filter((v,i)=>i%Math.ceil(history.length/85)===0||i===history.length-1).map(d=>d[1])
  if(data.length<2)data.push(total)
  const cols=(key,label,main,detail,cls='')=>{
    const content=`<span>${label}</span><strong class="num ${cls}">${main}</strong><small class="num">${detail}</small>`
    const css=`asset-stat ${key}${main.length>11?' oversize':''}`
    return key==='day-gain'?btn('calendar',content,css+' day-link','title="查看收益日历和每日盈亏贡献"'):`<div class="${css}">${content}</div>`
  }
  return `<button class="equity-head" data-do="report" title="查看账户曲线、盈亏和组合详情">
    ${cols('total-stat','总资产 <i>CNY</i>',cny(total),'',tone(0))}
    ${tinyTicker(data,e.cfg.initial)}${icon('right',15)}</button>
    ${cols('total-gain','累计盈亏',cny(net,true),pct(net/e.cfg.initial),tone(net))}
    ${cols('day-gain','当日盈亏'+icon('calendar',12),cny(daily,true),pct(daily/e.previous[1]),tone(daily))}
    ${cols('free-cash','可用资金',cny(e.free),e.reserved||e.unsettled?'冻结 '+n(e.reserved)+' · 待结 '+n(e.unsettled):'无冻结资金')}
    <div class="asset-stat position-stat"><span>仓位</span><strong class="num">${pct(ratio,false,1)}</strong><span class="exposure"><i style="width:${clampRatio(ratio)*100}%"></i></span></div>
    <div class="review-box">${btn('report',icon('pie',16)+'组合分析','secondary small')}
    <small>${e.cfg.areas.some(k=>k!=='cn')?'USD/CNY '+n(e.m.fx(day),4):'持有 '+e.owned.length+' 只'}</small></div>`
}
function clampRatio(v){return Math.max(0,Math.min(1,v))}
