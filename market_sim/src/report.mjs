import {AREAS,SCENES,MODE_NAMES,UNIVERSE,cnDate,isoDay,weekName,cnBand,clamp,tick,money} from './universe.mjs'
import {$,btn,ib,icon,selectOn,n,px,pct,tone,cny,compact,exportCSV} from './ui.mjs'
import {tableHTML} from './ledger.mjs'
import {seriesAt,lastReturn} from './series.mjs'
import {benchmarks,passiveCurve,relativeText} from './compare.mjs'
import {openCalendar} from './calendar.mjs'
import {fit,line,label,poly,palettes} from './chart.mjs'
const gold='#f6c47a',blue='#7cacdf',muted='#94a7c1'
const ITEM=(title,value,cls='')=>`<div><span>${title}</span><strong class="num ${cls}">${value}</strong></div>`
const name=(a,op='look')=>btn(op,a.name+' <small>'+a.id+'</small>','detail-link',`data-code="${a.id}"`)
const shares=['d','d5','d20','d60','ytd','run']
const spans={d:'最新',d5:'5 日',d20:'20 日',d60:'60 日',ytd:'年内',run:'本局'}
const returns=(e,a,key)=>key==='d'?e.quote(a.id).change:lastReturn(e,a,key.startsWith('d')?+key.slice(1):key)

class NAV {
  constructor(e,canvas){
    this.e=e;this.canvas=canvas
    this.data=e.s.curve
    this.marker=null
    this.compare=true
    this.observer=new ResizeObserver(()=>this.draw())
    this.observer.observe(canvas)
    const inspect=ev=>{
      const {left}=canvas.getBoundingClientRect()
      this.marker=ev.clientX-left;this.draw()
    }
    canvas.onpointerdown=inspect
    canvas.onpointermove=inspect
    canvas.onpointerleave=()=>{this.marker=null;this.draw()}
    this.draw()
  }
  draw(){
    const fitSize=fit(this.canvas)
    if(!fitSize)return
    const {g,w,h}=fitSize,data=this.data,compare=this.compare
    const start=this.e.cfg.initial
    let low=start,high=start
    for(const [,eq,base]of data){
      high=Math.max(high,eq,compare?base:0)
      low=Math.min(low,eq,compare?base:Infinity)
    }
    const range=high-low||start*.05
    high+=range*.12;low-=range*.12
    const tiny=w<500
    const top=17,base=h-25,right=w-9,left=tiny?56:66,len=data.length
    const x=i=>left+(right-left)*i/Math.max(1,len-1)
    const y=val=>base-(val-low)/(high-low)*(base-top)
    for(let i=0;i<=4;i++){
      const v=high-(high-low)*i/4
      const yy=y(v)
      line(g,left,yy,right,yy,'#22334a')
      label(g,pct(v/start-1,false,Math.abs(high/start-1)>2?0:1),left-8,yy,muted,'right',11)
    }
    const ticks=Math.max(1,Math.min(len-1,Math.floor((right-left)/(tiny?85:100))))
    for(let i=0;i<=ticks;i++){
      if(len===1&&i===1)break
      const j=Math.floor(i*(len-1)/ticks)
      const text=isoDay(data[j][0])
      label(g,text,clamp(x(j),38,w-36),h-10,muted,'center',10.5)
    }
    line(g,left,y(start),right,y(start),'#7389a774',[4,4])
    const gradient=g.createLinearGradient(0,top,0,base)
    gradient.addColorStop(0,'#ffcf7c38');gradient.addColorStop(1,'#ffcf7c00')
    if(compare)poly(g,data,x,y,p=>p[2],blue,1.65,undefined,[5,3])
    poly(g,data,x,y,p=>p[1],gold,2,{color:gradient,end:base})
    const j=this.marker==null?len-1:clamp(Math.round((this.marker-left)/(right-left)*(len-1)),0,len-1)
    const xx=x(j),[day,eq,bench]=data[j]
    if(this.marker!=null)line(g,xx,top,xx,base,'#aebfd4b9',[3,3])
    for(const [v,c]of [[bench,blue],[eq,gold]]){
      if(!compare&&c===blue)continue
      g.fillStyle=c;g.beginPath();g.arc(xx,y(v),3,0,Math.PI*2);g.fill()
    }
    const readout=$('.nav-readout')
    if(readout)readout.innerHTML=`<time>${cnDate(day)}</time><span>账户 <b>${pct(eq/start-1)}</b></span><span>基准 <b>${pct(bench/start-1)}</b></span>`
  }
  destroy(){this.observer.disconnect()}
}
function snapshot(e,s){
  return `<div class="score-grid">
    ${ITEM('总资产',cny(s.equity))}
    ${ITEM('累计盈亏',cny(s.net,true),tone(s.net))}
    ${ITEM('基准收益',pct(s.benchmarkGain),'sky')}
    ${ITEM('最大回撤',pct(s.drawdown,false))}
    ${ITEM('成交笔数',n(s.trades,0))}
    ${ITEM('卖出胜率',s.win==null?'—':pct(s.win,false,1))}
    ${ITEM('交易费用',cny(s.fees))}
    ${ITEM('现金分红',cny(s.dividends))}
  </div>`
}
function holdingsReport(e,s){
  const moneyRows=[['可用资金',e.free,'#a8bfd7'],['委托冻结',e.reserved,'#af92ec'],['待结算',e.unsettled,'#cc9bae']]
  const assets=e.cfg.areas.map(k=>{
    const sum=e.owned.filter(a=>a.area===k).reduce((x,a)=>x+e.value(a.id),0)
    return [AREAS[k].name,sum,({cn:'#f6c47a',us:'#7daaf5',coin:'#5fcabd'})[k]]
  })
  const parts=assets.concat(moneyRows).filter(x=>x[1]>.001)
  const weight=`<h3 class="report-head">当前资产分布${btn('calendar',icon('calendar',14)+'收益日历','link-btn')}</h3>
    <div class="allocation">${parts.map(([title,v,color])=>`<div title="${title} ${cny(v)}" style="background:${color};width:${v/s.equity*100}%"></div>`).join('')}</div>
    <div class="allocation-list">${parts.map(([title,v,color])=>`<span><i style="background:${color}"></i>${title} ${pct(v/s.equity,false,1)}</span>`).join('')}</div>`
  const detail=s.result.map(({id,pnl})=>{
    const p=e.s.positions[id]
    const floating=money(e.value(id)-p.cost)
    return `<tr><td>${name(UNIVERSE[id])}</td>
      <td>${cny(e.value(id))}</td>
      <td class="${tone(floating)}">${cny(floating,true)}</td>
      <td class="${tone(p.realized)}">${cny(p.realized,true)}</td>
      <td>${cny(p.dividend)}</td>
      <td class="${tone(pnl)}">${cny(pnl,true)}</td></tr>`
  })
  return weight+(detail.length?`<h3 class="report-head">逐项盈亏 <small>含已清仓标的 · 人民币</small></h3>
    <div class="report-table">${tableHTML(['标的','持仓市值','浮动','已实现','分红','总盈亏'],detail)}</div>`:'')
}

export function openReport(desk){
  const {e,app}=desk,s=e.summary(),cfg=e.cfg,done=e.s.done
  const list=benchmarks(e)
  const lookup=()=>list.find(x=>x.value===desk.comparison)
  const compareOptions=list.map(o=>`<option value="${o.value}">${o.label}</option>`).join('')
  const outcome=!s.trades?'全程持有现金':s.gain>.0000001?'盈利收官':s.gain<-.0000001?'亏损收官':'保本收官'
  const verdict=done?outcome:'当前收益'
  const head=`<div class="report-summary">
    <div><div class="round-meta">${MODE_NAMES[cfg.mode]}${e.m.sim?' · '+SCENES[cfg.scene]:''} · ${cnDate(cfg.start)} — ${cnDate(e.day)}${e.s.early?' · 提前结算':''}</div>
    <div class="final-score">${verdict} <b class="num ${tone(s.gain)}">${pct(s.gain)}</b></div></div>
    <div class="benchmark-result"><label>对照基准 <select id="compareTo" aria-label="持有至今的对照基准">${compareOptions}</select></label><strong></strong></div>
  </div>`
  const body=head+`<div class="nav-frame">
    <div class="nav-labels"><div class="nav-readout num"></div>${btn('baseline','隐藏基准','link-btn')}</div>
    <canvas class="nav-plot" aria-label="账户收益和基准收益曲线"></canvas></div>`+
    snapshot(e,s)+holdingsReport(e,s)+`<div class="report-notes">
      <p class="benchmark-note"></p>
      <p>本金 ${cny(cfg.initial,false,0)} · ${cfg.friction?'已计费用与滑点':'已关闭费用与滑点'} · 按最新市值计价${done?'，未强制平仓':''}。卖出胜率按盈利的卖出笔数计算。</p>
      ${e.m.sim?`<p>情景编号 ${cfg.seed} · 虚构模拟，不代表未来走势。</p>`:''}
    </div>`
  let nav
  const buttons=`<div class="foot-tools">${ib('exportNav','download','导出每日净值')+ib('exportFills','list','导出成交明细')}</div>`+
    (done?btn('rematch','同局重玩','outline')+btn('new','新一局','primary')+btn('close','看盘复盘','secondary'):btn('close','返回交易','primary'))
  app.modal({title:icon(done?'trophy':'pie',21)+(done?'本局结算':'组合分析'),body,footer:buttons,size:'wide',css:'report',
    after:()=>nav?.destroy(),
    action:(act,b)=>{
      if(act==='baseline'){
        nav.compare=!nav.compare
        b.textContent=nav.compare?'隐藏基准':'显示基准'
        nav.draw()
      }
      if(act==='look'){app.close();desk.select(b.dataset.code)}
      if(act==='calendar')openCalendar(desk)
      if(act==='rematch')app.start(cfg)
      if(act==='new')app.home(cfg)
      if(act==='exportFills')desk.ledger.export()
      if(act==='exportNav'){
        const rows=[['日期','账户市值（元）',lookup().label+'（元）','账户收益率','基准收益率'],...nav.data.map(([t,v,base])=>[isoDay(t),v,base,pct(v/cfg.initial-1,false,4),pct(base/cfg.initial-1,false,4)])]
        exportCSV('时光交易所-每日净值-'+isoDay(e.day),rows)
        app.toast('每日净值已导出')
      }
    }
  })
  nav=new NAV(e,$('.nav-plot'))
  const select=$('#compareTo')
  select.value=desk.comparison
  function refreshComparison(){
    const key=desk.comparison
    nav.data=passiveCurve(e,key)
    const baseReturn=nav.data.at(-1)[2]/cfg.initial-1
    $('.benchmark-result strong').textContent=relativeText(s.gain-baseReturn)
    $('.score-grid .sky').textContent=pct(baseReturn)
    $('.benchmark-note').textContent=(key==='basket'?
      '市场等权基准把开局资金均分到所选市场，再均分给当时已有报价的标的。':
      key==='cash'?'现金基准将全部本金以人民币保留，不计利息。':
      '对照组合假设开局以当时的收盘价全部买入 '+lookup().label+'，一直持有到当前。')+
      (key==='cash'?'':'股息再投，按人民币计价，不计交易费用与整手限制。')
    nav.draw()
  }
  select.onchange=()=>{
    desk.comparison=select.value
    desk.saveSoon()
    refreshComparison()
  }
  refreshComparison()
}
export function openOverview(desk){
  const {e,app}=desk
  const all=e.m.active(e.day)
  const body=`<div class="overview-head"><div class="chips">
    ${[['all','全部'],...e.cfg.areas.map(k=>[k,AREAS[k].short])].map(([v,t])=>btn('area',t,'chip',`data-area="${v}"`)).join('')}
    </div>
    <select id="scope" aria-label="涨跌幅周期">${shares.map(k=>`<option value="${k}">${spans[k]}涨跌</option>`).join('')}</select>
    </div>
    <div class="heat-sub"></div><div class="heatmap"></div>
    <p class="modal-caption">点击方块进入该标的。按各自报价货币计算，色深反映涨跌幅。休市时沿用最近一次收盘，数据不足显示横线。</p>`
  let area='all'
  const paint=()=>{
    const scope=$('#scope').value
    selectOn(app.dialog,'.overview-head [data-area]','area',area)
    const list=all.filter(a=>area==='all'||a.area===area)
      .map(a=>({a,r:returns(e,a,scope)})).sort((x,y)=>(y.r??-Infinity)-(x.r??-Infinity))
    const red=list.filter(x=>x.r>1e-7).length,green=list.filter(x=>x.r< -1e-7).length
    $('.heat-sub').innerHTML=`<b>${cnDate(e.day)}</b><span>${list.length} 个标的</span><span class="pos">${red} 涨</span><span class="neg">${green} 跌</span>`
    const colors=palettes()
    $('.heatmap').innerHTML=list.map(({a,r})=>{
      const tint=r===null||Math.abs(r)<1e-7?'#1c2b3f':(r>0?colors.up:colors.down)+Math.round(clamp(37+Math.sqrt(Math.abs(r))*(scope==='d'?335:160),38,166)).toString(16).padStart(2,'0')
      return btn('pick',`<span>${a.name}</span><b class="num">${pct(r)}</b><small>${a.id}${e.quote(a.id).t<e.day?' · 休':''}</small>`,'heat-item',`style="background-color:${tint}" data-code="${a.id}" title="${a.industry} · ${px(a,e.quote(a.id).c)}"`)
    }).join('')
  }
  app.modal({title:icon('chart',20)+'市场全览',body,size:'wide',back:'',action:(act,b)=>{
    if(act==='area'){area=b.dataset.area;paint()}
    if(act==='pick'){app.close();desk.select(b.dataset.code)}
  }})
  $('#scope').onchange=paint
  paint()
}
export function openDetails(desk){
  const {e,app,asset:a}=desk,quote=e.quote(a.id)
  const series=seriesAt(e.m,a.id,e.day)
  const year=series.filter(b=>b.t>e.day-365)
  const upper=year.length?px(a,Math.max(...year.map(b=>b.h))):'—'
  const lower=year.length?px(a,Math.min(...year.map(b=>b.l))):'—'
  const actions=series.flatMap(b=>b.actions).slice(-5).reverse()
  const extra=a.cn?
    ITEM('当日参考上限',quote.noBand?'不限':px(a,tick(quote.ref*(1+cnBand(a,quote.t)),a)))+ITEM('当日参考下限',quote.noBand?'不限':px(a,tick(quote.ref*(1-cnBand(a,quote.t)),a))):
    ITEM('美元兑人民币',n(e.rate(a.id),4))+ITEM('人民币折价',cny(quote.c*e.rate(a.id)))
  const body=`<div class="info-quote">
      <div><b>${a.name} · ${a.id}</b><small>${a.exchange} · ${a.industry}</small></div>
      <div class="${tone(quote.change)}"><b class="num">${px(a,quote.c)}</b><small>${pct(quote.change)}</small></div>
    </div>
    <p class="asof">截至 ${cnDate(quote.t)} ${weekName(quote.t)} · ${quote.t>e.tape.last?'模拟价格':'历史收盘价'}</p>
    <div class="score-grid quote-summary">
      ${ITEM('开盘',px(a,quote.o))}${ITEM('昨收参考',px(a,quote.ref))}
      ${ITEM('最高',px(a,quote.h))}${ITEM('最低',px(a,quote.l))}
      ${ITEM(a.coin?'成交额':'成交量',a.coin?'$'+compact(quote.v):compact(quote.v)+' '+a.unit)}
      ${ITEM('振幅',pct((quote.h-quote.l)/quote.ref,false))}
      ${ITEM('近一年最高',upper)}${ITEM('近一年最低',lower)}${extra}
    </div>
    <h3 class="report-head">阶段涨跌 <small>含分红再投资，按原币计</small></h3>
    <div class="period-perf">${shares.slice(1).map(key=>{
      const r=returns(e,a,key)
      return ITEM(spans[key],pct(r),tone(r))
    }).join('')}</div>
    ${actions.length?`<h3 class="report-head">近期除权息</h3>${actions.map(b=>`<div class="action-row"><time>${cnDate(b.t)}</time><span>${b.rights?'配股价 '+px(a,b.subscription):''}${b.split!==1?'份额 ×'+n(b.split,4,true)+'　':''}${b.div?'每'+a.unit+'派 '+a.sign+n(b.div,5,true):''}</span></div>`).join('')}`:''}
    <p class="modal-caption">近一年高低使用截至当前的复权数据，上市或收录不足一年时按可用区间计算。阶段涨跌只统计已有完整区间的行情。</p>`
  app.modal({title:icon('candles',19)+'行情详情',body,size:'medium',footer:btn('close','返回','outline')+
    (e.trading?btn('alert',icon('bell',15)+'价格提醒','secondary')+btn('buy','买入','primary'):''),
    action:act=>{
      if(act==='alert'){app.close();desk.ticket.setting('alert')}
      if(act==='buy'){app.close();desk.select(a.id,'buy')}
    }
  })
}
