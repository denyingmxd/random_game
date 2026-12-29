import {MODE_NAMES,SCENES,UNIVERSE,cnDate,weekName,isoDay,dayOf} from './universe.mjs'
import {$,$$,btn,ib,icon,bind,selectOn,disabled,checked,selected,amount,px} from './ui.mjs'
import {PriceChart,chartHTML} from './chart.mjs'
import {Ticket} from './ticket.mjs'
import {Ledger,ledgerHTML,logText} from './ledger.mjs'
import {Watchlist,listHTML,accountHTML} from './quotes.mjs'
import {openReport,openOverview,openDetails} from './report.mjs'
import {openCalendar} from './calendar.mjs'
import {openBasket} from './basket.mjs'

export const speeds=[1,2,5,10,20]
const mobilePages={watch:['list','行情'],chart:['candles','图表'],trade:['exchange','交易'],book:['portfolio','账户']}
const nav=Object.entries(mobilePages).map(([id,[ico,text]])=>btn('page',icon(ico,20)+text,'',`data-page="${id}"`)).join('')

const titleHTML=(e,prefs)=>`<div class="desk-brand">
  ${btn('home',icon('back',17)+'<span>时光交易所</span>','home-btn','title="保存并返回开局设置" aria-label="保存并返回开局设置"')}
  <span class="mode-label ${e.cfg.mode}" title="${e.m.sim?SCENES[e.cfg.scene]+' · 生成行情，非真实预测':'按交易日收盘数据回放'}">${MODE_NAMES[e.cfg.mode]}</span>
</div>
<div class="transport">
  <button class="date-nav" data-do="jump" title="选择快进日期"><span class="clock-date"></span><div class="run-progress"><i></i></div></button>
  ${btn('play',icon('play',14,true)+'<span>播放</span>','play-btn','title="播放 / 暂停（空格）" aria-label="播放行情"')}
  <label class="rate"><select id="speed" aria-label="播放速度">${speeds.map(x=>`<option value="${x}"${selected(prefs.speed===x)}>${x}×</option>`).join('')}</select>${icon('down',12)}</label>
  ${btn('step',icon('next',16)+'下一天','step-btn','title="下一个有开市的日期（方向键右）"')}
  ${btn('week','+7 天','week-btn','title="推进 7 个自然日"')}
  ${btn('jump',icon('fast',16)+'<span>快进</span>','jump-btn','title="快进到指定日期" aria-label="快进到指定日期"')}
</div>
<div class="desk-tools">
  ${ib('saves','save','自动保存 · 存档列表','save-slot',17)}
  ${ib('help','help','玩法说明','help-btn')}
  ${ib('prefs','tune','设置','pref-btn')}
  ${ib('full','expand','全屏')}
  ${btn('finish',icon('end',16)+'结算','finish-btn')}
</div>`
export class Desk {
  constructor(app,e,view){
    this.app=app
    this.e=e
    this.prefs=app.vault.prefs
    this.root=document.createElement('div')
    this.root.className='desk'
    this.root.dataset.page='chart'
    this.root.innerHTML=`<header class="desk-header">${titleHTML(e,this.prefs)}</header>
      <section class="account" aria-label="资产概览"></section>
      <div class="workspace">
        <aside class="watch panel" aria-label="市场列表">${listHTML(e)}</aside>
        <section class="market-chart panel" aria-label="行情图表">${chartHTML()}</section>
        <aside class="ticket panel" aria-label="下单"></aside>
        <section class="ledger panel" aria-label="交易账本">${ledgerHTML()}</section>
      </div>
      <nav class="mobile-nav">${nav}</nav>`
    app.root.replaceChildren(this.root)
    this.timer=0
    this.pageQuery=window.matchMedia('(max-width:979px)')
    this.watch=new Watchlist(this,view)
    const all=e.m.active(e.day)
    this.asset=all.find(a=>a.id===view?.code)||this.watch.activeStars[0]||all[0]
    this.comparison=view?.comparison==='cash'||e.m.active(e.cfg.start).some(a=>a.id===view?.comparison)?view.comparison:'basket'
    this.chart=new PriceChart(this,view)
    this.ticket=new Ticket(this)
    this.ledger=new Ledger(this,view)
    this.ticket.reset()
    this.refresh()
    this.watch.emphasize(this.asset.id,true)
    bind(this.root,(action,b,ev)=>this.action(action,b,ev))
    $('#speed').onchange=ev=>{
      this.prefs.speed=+ev.target.value
      this.app.settings()
      if(this.timer){this.pause();this.play()}
      ev.target.blur()
    }

    this.root.addEventListener('focusin',ev=>{
      if(ev.target.matches('input'))this.pause()
    })
    this.root.addEventListener('pointerdown',ev=>{
      if(ev.target.closest('.ticket, .watch-row, #ohlc'))this.pause()
    })
  }
  get mobile(){return this.pageQuery.matches}
  get large(){return this.root.classList.contains('large-chart')||this.root.classList.contains('large-ledger')}
  get view(){return {code:this.asset.id,watch:this.watch.tab,period:this.chart.period,ledger:this.ledger.tab,comparison:this.comparison}}
  save(){
    clearTimeout(this.saveTimer);this.saveTimer=0
    const vault=this.app.vault
    const warned=vault.unsaved
    const ok=vault.save(this.e,this.view)
    const btn=$('.save-slot')
    btn.classList.toggle('not-saved',!ok)
    btn.title=ok?'已保存至存档 0'+vault.slot+' · 查看存档':vault.conflict?'同一存档在别处已更新，已停止覆盖':'只保留到页面关闭'
    if(!ok&&!warned){
      this.pause()
      this.app.toast(vault.conflict?'另一页面已更新本存档，当前页面停止自动保存':'浏览器本地空间不足或禁用了存储，刷新前请先导出成交记录','warn')
    }
  }
  saveSoon(){
    clearTimeout(this.saveTimer)
    this.saveTimer=setTimeout(()=>this.save(),360)
  }
  flush(){if(this.saveTimer)this.save()}
  destroy(){this.pause();this.flush();this.chart.destroy()}
  refresh(){
    this.header()
    $('.account').innerHTML=accountHTML(this.e)
    this.watch.refresh()
    this.watch.quoteTop()
    this.ticket.update()
    this.chart.refresh()
    this.ledger.update()
    selectOn(this.root,'.mobile-nav [data-page]','page',this.root.dataset.page)
  }
  header(){
    const e=this.e,cfg=e.cfg
    const pct=(e.day-cfg.start)/(cfg.end-cfg.start)*100
    $('.clock-date').innerHTML=`<b>${cnDate(e.day)}</b> <i>${weekName(e.day)}</i>${icon('down',13)}`
    $('.date-nav').title=`${cnDate(cfg.start)} 至 ${cnDate(cfg.end)} · 还剩 ${cfg.end-e.day} 天`
    $('.run-progress i').style.width=pct+'%'
    const done=!e.trading
    for(const el of $$('.transport button, .transport select'))el.disabled=done
    this.root.classList.toggle('settled',done)
    $('.finish-btn').innerHTML=icon(done?'trophy':'end',16)+(done?'报告':'结算')
    this.playLabel()
    document.title=cnDate(e.day)+' · '+MODE_NAMES[cfg.mode]+' · 时光交易所'
  }
  playLabel(){
    const b=$('.play-btn')
    const playing=!!this.timer
    b.classList.toggle('running',playing)
    b.innerHTML=icon(playing?'pause':'play',14,true)+'<span>'+(playing?'暂停':'播放')+'</span>'
    b.setAttribute('aria-label',playing?'暂停播放':'播放行情')
  }
  pause(){
    if(!this.timer)return
    clearInterval(this.timer);this.timer=0
    this.playLabel()
    this.flush()
  }
  play(){
    if(!this.e.trading||this.app.dialog.open)return
    if(this.timer){this.pause();return}
    this.timer=setInterval(()=>this.move(),1000/this.prefs.speed)
    this.playLabel()
  }
  move(target=null,stop=false){
    const e=this.e
    if(!e.trading)return
    const before=e.s.logs.length
    if(target!=null)e.advance(target,stop,this.prefs.newsPause)
    else e.step()
    const fresh=e.s.logs.slice(before)
    const alerts=fresh.filter(x=>x.type==='alert')
    const trades=fresh.filter(x=>x.type==='fill')
    const failed=fresh.filter(x=>x.type==='cancel'||x.type==='notice')
    const script=e.m.news[e.day]
    const change=trades.length||failed.length||fresh.some(x=>x.type==='action')
    if(alerts.length||(this.prefs.autoPause&&change)||!e.trading||(script&&this.prefs.newsPause))this.pause()
    if(this.ledger.tab==='orders'&&change&&!this.ledger.activities)this.ledger.tab=trades.length?(e.owned.length?'holds':'fills'):'logs'
    if(!e.trading){
      this.root.classList.remove('large-chart','large-ledger')
      this.save()
      this.refresh()
      this.report()
      return
    }
    if(trades.length){
      const f=trades.at(-1),a=UNIVERSE[f.code]
      this.app.sfx('fill')
      const msg=trades.length>1?trades.length+' 笔成交，可在成交栏查看':a.name+' '+(f.side==='buy'?'买入':'卖出')+amount(a,f.qty,true)+' × '+px(a,f.px)+(f.reason?' · '+f.reason:'')
      this.app.toast(msg)
    }
    if(failed.length){
      const f=failed.at(-1)
      this.app.toast(UNIVERSE[f.code].name+' · '+f.reason+(failed.length>1?' 等 '+failed.length+' 条记录':''),'warn')
    }
    if(script&&this.prefs.newsPause){this.ledger.tab='brief';this.ledger.body.scrollTop=0}
    if(script&&(!this.timer||this.prefs.speed<=2))this.app.toast((e.m.sim?'虚构快报':'历史快报')+' · '+script.title)
    if(alerts.length){
      const alert=alerts.at(-1)
      this.app.sfx('alert')
      this.app.toast(UNIVERSE[alert.code].name+' '+logText(alert)+'，已暂停','warn')
    }
    if(this.ticket.portion){
      const qty=this.ticket.portionQty(this.ticket.portion)
      $('#quantity').value=qty?String(qty):''
    }
    this.refresh()
    if(this.timer&&e.day%5&&fresh.length===0)this.saveSoon()
    else this.save()
  }
  select(code,side=null,navigate=true){
    const a=UNIVERSE[code]
    if(!a||!this.e.cfg.areas.includes(a.area)||!this.e.quote(code))return
    this.pause()
    const changed=this.asset!==a
    this.asset=a
    if(side||changed)this.ticket.reset(side||'buy')
    this.watch.emphasize(code,true)
    this.watch.quoteTop()
    if(navigate){
      if(this.root.classList.contains('large-ledger'))this.expandLedger()
      if(side&&this.root.classList.contains('large-chart'))this.expand()
      this.page(side?'trade':'chart')
    }
    this.chart.refresh()
    this.saveSoon()
  }
  ticketChanged(){
    this.ledger.update()
    this.ticket.update()
    this.chart.draw()
    $('.account').innerHTML=accountHTML(this.e)
    this.save()
  }
  page(id){
    this.root.dataset.page=id
    selectOn(this.root,'.mobile-nav [data-page]','page',id)
    if(id==='chart')this.chart.draw()
    if(id==='watch')this.watch.emphasize(this.asset.id,true)
  }
  expand(){
    this.root.classList.remove('large-ledger')
    this.root.classList.toggle('large-chart')
    this.chart.controls()
  }
  expandLedger(){
    this.root.classList.remove('large-chart')
    this.root.classList.toggle('large-ledger')
    this.ledger.update()
  }
  action(action,b,ev){
    const d=b.dataset,app=this.app,e=this.e
    if(app.common(action))return
    if(this.watch.action(action,d))return
    if(this.ticket.action(action,d))return
    if(this.ledger.action(action,b))return
    if(this.chart.action(action,d))return
    switch(action){
      case 'page':this.page(d.page);break
      case 'play':this.play();break
      case 'step':this.pause();this.move();break
      case 'week':this.pause();this.move(e.day+7,this.prefs.autoPause);break
      case 'jump':this.jump();break
      case 'finish':this.finish();break
      case 'report':this.report();break
      case 'calendar':openCalendar(this);break
      case 'basket':openBasket(this);break
      case 'overview':openOverview(this);break
      case 'details':openDetails(this);break
      case 'mobile-buy':this.select(this.asset.id,'buy');break
      case 'mobile-sell':this.select(this.asset.id,'sell');break
    }
  }
  key(event){
    if(event.isComposing||event.altKey||event.metaKey||event.ctrlKey||event.target.matches('input,select,textarea,[contenteditable]'))return
    const k=event.key.toLowerCase()
    if(event.repeat&&k!=='arrowright')return
    if(k===' '){event.preventDefault();this.play()}
    else if(k==='arrowright'){event.preventDefault();this.pause();this.move()}
    else if(k==='escape'){
      this.pause()
      if(this.root.classList.contains('large-chart'))this.expand()
      if(this.root.classList.contains('large-ledger'))this.expandLedger()
    }
    else if(k==='/'){
      event.preventDefault()
      if(this.root.classList.contains('large-ledger'))this.expandLedger()
      if(this.root.classList.contains('large-chart'))this.expand()
      this.page('watch')
      $('#search').focus();$('#search').select()
    }
    else if(k==='b'||k==='s'){this.select(this.asset.id,k==='b'?'buy':'sell');$('#quantity').select()}
    else if(k==='f')this.app.fullscreen()
    else if(k==='?')this.app.help()
  }
  jump(){
    const e=this.e,app=this.app
    if(!e.trading)return
    const opts=[[7,'一周'],[30,'30 天'],[90,'90 天'],[e.cfg.end-e.day,'到结束']]
    const body=`<div class="form-dialog">
      <p>当前 ${cnDate(e.day)} · 结束 ${cnDate(e.cfg.end)} · 剩余 ${e.cfg.end-e.day} 个自然日</p>
      <label>目标日期<div class="datebox">${icon('calendar',16)}
        <input id="targetDate" value="${isoDay(Math.min(e.day+30,e.cfg.end))}" type="date" required min="${isoDay(e.day+1)}" max="${isoDay(e.cfg.end)}">
      </div></label>
      <div class="chips">${opts.map(([days,t])=>btn('jumpSpan',t,'chip',`data-days="${days}"${disabled(days+e.day>e.cfg.end)}`)).join('')}</div>
      <div class="between"><label for="onActivity">遇到成交、撤单或除权息时暂停</label>
        <label class="toggle"><input id="onActivity" type="checkbox" checked><i></i></label>
      </div>
      <p>每天依次撮合并计入收益，触发价格提醒会优先暂停。快进不能撤销，到达结束日期将自动结算。</p>
    </div>`
    app.modal({title:'快进到指定日期',body,ok:'开始快进',back:'取消',action:(act,b)=>{
      if(act==='jumpSpan')$('#targetDate').value=isoDay(Math.min(e.cfg.end,e.day+(+b.dataset.days)))
      if(act==='ok'){
        const day=dayOf($('#targetDate').value)
        if(!Number.isFinite(day)||day<=e.day||day>e.cfg.end)throw Error('请选择有效的未来日期')
        const stop=$('#onActivity').checked
        app.close()
        this.move(day,stop)
      }
    }})
  }
  finish(){
    if(this.e.s.done){this.report();return}
    const e=this.e
    this.app.confirm('提前结算本局','将按 '+cnDate(e.day)+' 的最新市值结算，剩余委托会取消。之后可以复盘，不能继续交易。','确认结算',()=>{
      e.finish()
      this.refresh()
      this.save()
      this.report()
    })
  }
  report(){openReport(this)}
}
