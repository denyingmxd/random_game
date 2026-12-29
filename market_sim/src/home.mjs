import {ASSETS,AREAS,KEYS,SCENES,MODE_NAMES,shanghaiToday,cnDate,dayOf,isoDay} from './universe.mjs'
import {marketMin,makeConfig} from './exchange.mjs'
import {projectionSession} from './market.mjs'
import {chooseWindow,chooseSeed} from './episodes.mjs'
import {$,$$,btn,ib,icon,n,checked,bind,selectOn,setOn,markets} from './ui.mjs'

export function randomSeed(){
  const arr=new Uint32Array(1)
  crypto.getRandomValues(arr)
  return arr[0]
}
export function futureStart(tape){
  return Math.max(shanghaiToday(),tape.last)
}
export function horizon(start,token,last){
  if(token==='end')return last
  if(token==='90')return Math.min(start+90,last)
  const year=Number(isoDay(start).slice(0,4))+Number(token)
  const iso=year+isoDay(start).slice(4)
  const end=dayOf(iso)
  return Math.min(isoDay(end)===iso?end:end-1,last)
}
const dates=(id,text,min,max)=>`<label class="datebox" title="${text}">${icon('calendar',17)}<input type="date" id="${id}" aria-label="${text}" min="${isoDay(min)}" max="${isoDay(max)}" required></label>`
const chip=(a,key,val,label)=>btn(a,label,'chip',`data-${key}="${val}"`)

export class Home {
  constructor(shell,options){
    this.app=shell
    this.tape=shell.tape
    this.latest=this.tape.last
    this.mode=options?.mode||(location.hash==='#future'?'future':'history')
    this.scene=options?.scene||'cycle'
    this.seed=null
    this.areas=new Set(options?.areas||KEYS)
    this.capital=options?.initial||500000
    this.friction=options?.friction!==false
    this.start=this.mode==='history'&&options?options.start:dayOf('2024-01-02')
    this.end=this.mode==='history'&&options?options.end:horizon(this.start,'1',this.latest)
    this.span=options?.mode==='history'?null:'1'
    this.futureSpan=options?.mode==='future'&&options.end-options.start<150?'90':options?.mode==='future'&&options.end-options.start>400?'3':'1'
    this.render()
  }
  render(){
    const {app,latest}=this,save=app.vault.last()
    const last=save?.state
    const resume=save?btn('resume',icon(last.done?'trophy':'play',15,true)+
      `<span>${last.done?'上局复盘':'继续上局'}</span><small>${cnDate(last.day)}</small>${icon('right',15)}`,
      'resume-btn',`data-slot="${save.slot}"`):''
    const hosted=location.protocol==='https:'&&location.pathname.startsWith('/random_game/')
    app.root.innerHTML=`<section class="home">
      <div class="opening">
        <div class="cover">
          ${hosted?'<a class="to-hall" href="../">'+icon('back',16)+' 游戏厅</a>':''}
          <div class="cover-title">
            <div class="wordmark"><span></span> MARKET REPLAY <span></span></div>
            <h1>时光交易所</h1>
            ${resume||`<div class="cover-tag">${icon('candles',16)} 2020 — ${isoDay(latest).slice(0,4)} <b></b> ${ASSETS.length} 个交易标的</div>`}
          </div>
        </div>
        <section class="settings">
          <div class="setup-head"><h2>开局设置</h2>
            <div class="row tools">${btn('saves',icon('save',16)+'存档','subtle small')+ib('help','help','玩法与数据来源')+ib('full','expand','全屏')}</div>
          </div>
          <div class="mode-tabs segments">${Object.keys(MODE_NAMES).map(k=>btn('mode',icon(k,19)+MODE_NAMES[k],'',`data-mode="${k}"`)).join('')}</div>
          <section id="replayRange" class="setup-group">
            <div class="form-head"><b>回放区间</b><div class="range-actions">${btn('episodes',icon('book',15)+'精选时段','link-btn')}${btn('random',icon('shuffle',15)+'随机日期','link-btn')}</div></div>
            <div class="date-pair">${dates('since','开局日期',marketMin,latest-1)}<span>—</span>${dates('until','结束日期',marketMin+1,latest)}</div>
            <div class="chips">${[['90','90 天'],['1','1 年'],['3','3 年'],['end','到最新']].map(([v,k])=>chip('span','span',v,k)).join('')}</div>
          </section>
          <section id="futureRange" class="setup-group" hidden>
            <div class="form-head"><div class="row"><b>市场情景</b>${btn('seed','情景编号','link-btn','id="chooseSeed"')}</div><span class="muted small">${cnDate(futureStart(this.tape))} 起模拟</span></div>
            <div class="chips scenes">${Object.entries(SCENES).map(([v,t])=>chip('scene','scene',v,t)).join('')}</div>
            <div class="row same-size"><span class="minor">时长</span><div class="chips">${[['90','90 天'],['1','1 年'],['3','3 年']].map(([v,k])=>chip('years','years',v,k)).join('')}</div></div>
          </section>
          <section class="setup-group">
            <div class="form-head"><b>投资市场</b><span>可多选，共用本金</span></div>
            <div class="markets">${KEYS.map(k=>btn('area',icon(AREAS[k].icon,25)+'<span>'+AREAS[k].name+'</span><i>'+icon('check',11)+'</i>','market-pick',`data-area="${k}"`)).join('')}</div>
          </section>
          <section class="setup-group">
            <div class="form-head">
              <label for="capital">初始本金</label>
              <div class="chips capital-presets">${[10,50,100].map(v=>chip('capital','capital',v*10000,v+' 万')).join('')}</div>
            </div>
            <label class="capital-box"><span>¥</span><input id="capital" inputmode="numeric" autocomplete="off" maxlength="13" value="${n(this.capital,0)}" aria-label="初始本金（人民币）"><span>CNY</span></label>
          </section>
          <div class="cost-line">
            <div class="row"><label for="friction">模拟交易费用与滑点</label>${ib('cost','info','费用说明','quiet',15)}</div>
            <label class="toggle"><input id="friction" type="checkbox"${checked(this.friction)}><i></i></label>
          </div>
          <div class="start-area">${btn('start',icon('play',16,true)+'<span>开始回放</span>','primary large start-btn')}
            <div id="modeNote" class="mode-note"></div>
          </div>
        </section>
      </div>
    </section>`
    this.root=$('.home',app.root)
    this.since=$('#since')
    this.until=$('#until')
    this.input=$('#capital')
    this.input.oninput=()=>{
      const str=this.input.value.replace(/[,\s，]/g,'')
      this.capital=/^\d+$/.test(str)?+str:NaN
      this.highlightCapital()
    }
    this.input.onfocus=()=>{if(Number.isFinite(this.capital))this.input.value=String(this.capital);this.input.select()}
    this.input.onblur=()=>{if(Number.isFinite(this.capital))this.input.value=n(this.capital,0)}
    this.input.onkeydown=e=>{if(e.key==='Enter')this.begin()}
    this.since.onchange=()=>{
      const start=dayOf(this.since.value)
      if(!Number.isInteger(start)||start<marketMin||start>=latest)return
      const days=this.end-this.start
      this.start=start
      if(!this.span)this.end=Math.min(start+days,latest)
      else this.end=horizon(start,this.span,latest)
      this.updateDates()
    }
    this.until.onchange=()=>{
      const end=dayOf(this.until.value)
      if(!Number.isInteger(end)||end<=this.start||end>latest)return
      this.end=end
      this.span=null
      this.updateDates()
    }
    this.updateDates()
    this.refresh()
    bind(this.root,(action,b)=>this.action(action,b.dataset))
  }
  updateDates(){
    this.since.value=isoDay(this.start)
    this.until.min=isoDay(this.start+1)
    this.until.value=isoDay(this.end)
    const spans=['90','1','3']
    const active=this.end===this.latest?'end':spans.find(t=>horizon(this.start,t,this.latest)===this.end)
    if(!this.span&&active)this.span=active
    selectOn(this.root,'[data-span]','span',active)
    for (const b of $$('[data-span]')){
      const span=b.dataset.span
      b.disabled=span!=='end'&&horizon(this.start,span,Infinity)>this.latest
      b.title=b.disabled?'从当前日期开始历史数据不足，试试更早的开局日':''
    }
  }
  highlightCapital(){selectOn(this.root,'[data-capital]','capital',this.capital)}
  refresh(){
    const history=this.mode==='history'
    $('#replayRange').hidden=!history
    $('#futureRange').hidden=history
    $('#chooseSeed').innerHTML=icon('shuffle',14)+(this.seed==null?'随机编号':'#'+this.seed)
    $('#chooseSeed').title=this.seed==null?'设置情景编号，以便复现模拟行情':'使用固定编号 '+this.seed
    selectOn(this.root,'[data-mode]','mode',this.mode)
    selectOn(this.root,'[data-scene]','scene',this.scene)
    selectOn(this.root,'[data-years]','years',this.futureSpan)
    this.highlightCapital()
    for(const item of $$('[data-area]'))setOn(item,this.areas.has(item.dataset.area))
    $('.start-btn span').textContent=history?'开始回放':'开始模拟'
    $('#modeNote').textContent=history?'历史日线截至 '+cnDate(this.latest)+'  ·  仅供模拟体验'
      :'以 '+cnDate(this.latest)+' 收盘价为起点  ·  后续行情为虚构'
    this.app.fullButton()
  }
  action(action,d){
    switch(action) {
      case 'resume':this.app.resume(+d.slot);return
      case 'start':this.begin();return
      case 'seed':chooseSeed(this);return
      case 'episodes':chooseWindow(this);return
      case 'cost':this.app.help('cost');return
      case 'mode':this.mode=d.mode;break
      case 'span':this.span=d.span;this.end=horizon(this.start,this.span,this.latest);this.updateDates();break
      case 'random':{
        const span=this.span==='end'||!this.span?'1':this.span
        const max=this.latest-({'1':366,'90':90,'3':1096})[span]
        this.start=marketMin+Math.floor(Math.random()*(max-marketMin+1))
        this.span=span
        this.end=horizon(this.start,span,this.latest)
        this.updateDates();break
      }
      case 'years':this.futureSpan=d.years;break
      case 'scene':this.scene=d.scene;break
      case 'area':
        if(this.areas.has(d.area)){
          if(this.areas.size===1)return this.app.toast('请至少保留一个市场','warn')
          this.areas.delete(d.area)
        }else this.areas.add(d.area)
        break
      case 'capital':this.capital=+d.capital;this.input.value=n(this.capital,0);break
      default:this.app.common(action);return
    }
    this.refresh()
  }
  begin(){
    try{
      let start=dayOf(this.since.value),end=dayOf(this.until.value)
      const sim=this.mode==='future'
      if(sim){start=futureStart(this.tape);end=horizon(start,this.futureSpan,Infinity)}
      else if(!this.since.value||start<marketMin||start>=this.latest||!this.until.value||end>this.latest){
        throw Error('请在 '+cnDate(marketMin)+' 至 '+cnDate(this.latest)+' 之间选择日期')
      }
      const cfg=makeConfig(this.tape,{start,end,mode:this.mode,scene:this.scene,areas:[...this.areas],
        seed:sim&&this.seed!=null?this.seed:randomSeed(),initial:this.capital,friction:$('#friction').checked})
      let t=start+1
      while(t<=end&&!cfg.areas.some(k=>sim?projectionSession(k,t):this.tape.days[k].has(t)))t++
      if(t>end)throw Error('这段时间所选市场都休市，试试延长结束日期')
      this.app.start(cfg)
    }catch(err){this.app.toast(err.message,'warn')}
  }
}
