import {AREAS,UNIVERSE,KIND_NAMES,SIDE_NAMES,cnDate,isoDay,weekName,money} from './universe.mjs'
import {$,btn,ib,icon,tone,pct,px,n,amount,cny,selectOn,empty,exportCSV} from './ui.mjs'
import {assetLabel} from './quotes.mjs'

const tabs={holds:'持仓',orders:'委托',fills:'成交',logs:'流水',brief:'市场快报'}
export const tableHTML=(heads,rows,css='')=>`<table class="data-grid ${css}"><thead><tr>${heads.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
const cell=(main,second='',cls='')=>`<td class="${cls}"><span>${main}</span>${second!==''?'<small>'+second+'</small>':''}</td>`
const named=a=>'<td>'+btn('locate',assetLabel(a),'locate',`data-code="${a.id}"`)+'</td>'
const tag=(side,name)=>`<i class="tag ${side}">${name}</i>`
const labels={action:'除权息',alert:'提醒',notice:'通知',cancel:'撤单',settle:'结算',fill:'成交'}

export function logText(x){
  const a=UNIVERSE[x.code]
  switch(x.type) {
    case 'fill':return `${KIND_NAMES[x.kind]}${SIDE_NAMES[x.side]} ${amount(a,x.qty,true)} × ${px(a,x.px)}，${x.side==='buy'?'支出':'收入'} ${cny(x.net)}${x.reason?' · '+x.reason:''}`
    case 'cancel':return `${KIND_NAMES[x.kind]}${SIDE_NAMES[x.side]} ${amount(a,x.qty,true)} · ${x.reason}`
    case 'action':return [x.before!==x.qty?'份额 '+n(x.before,0)+' → '+n(x.qty,0):'',x.cash?'现金分红 '+cny(x.cash):'',x.stub?'零股折现 '+cny(x.stub):''].filter(Boolean).join(' · ')||'除权参考价已更新'
    case 'alert':return (x.above?'向上':'向下')+'触及 '+px(a,x.price)
    case 'settle':return '美股卖出款 '+cny(x.cash)+' 已可用'
    default:return x.reason||''
  }
}
export function ledgerHTML(){
  return `<div class="ledger-header"><div id="ledger-tabs"></div><div class="ledger-tools">
      ${ib('export','download','导出全部成交记录','',16)}
      ${ib('ledgerSize','expand','展开账本','',16)}</div></div>
    <div id="ledger-body"></div>`
}
const count=(num)=>num?`<i>${num}</i>`:''
function storyHTML(story,day){
  const source=story.url?`<a class="source-link" href="${story.url}" target="_blank" rel="noopener noreferrer">${story.source} ${icon('external',12)}</a>`:''
  return `<div class="story"><div><span class="stamp">${story.url?'历史事件':'虚构事件'}</span>${isoDay(day)}</div><p><strong>${story.title}</strong>　${story.detail} ${source}</p></div>`
}
function actionBrief(b,a){
  return [b.split!==1?'份额变为 '+n(b.split,4,true)+' 倍':'',b.div?'每'+a.unit+'派 '+a.sign+n(b.div,6,true):''].filter(Boolean).join(' · ')
}

export class Ledger {
  constructor(desk,view){
    this.desk=desk
    this.app=desk.app
    this.e=desk.e
    this.root=$('.ledger')
    this.body=$('#ledger-body')
    this.tab=Object.hasOwn(tabs,view?.ledger)?view.ledger:'holds'
    this.count=100
  }
  get activities(){
    const s=this.e.s
    return s.orders.length+s.plans.length+s.alerts.length
  }
  action(action,b){
    const d=b.dataset,e=this.e
    switch(action) {
      case 'ledgerTab':
        this.tab=d.tab
        this.desk.saveSoon()
        this.update();break
      case 'locate':this.desk.select(d.code);break
      case 'liquidate':this.desk.select(d.code,'sell');break
      case 'cancel':
        this.desk.pause()
        if(!e.cancel(+d.id))e.removeSetting(+d.id)
        this.desk.ticketChanged()
        this.app.toast(d.plan?'已取消'+(d.plan==='plan'?'定投计划':'价格提醒'):'已撤单，冻结的资金或持仓已释放')
        break
      case 'moreLogs':this.count+=200;this.update();break
      case 'newsHistory':this.newsHistory();break
      case 'export':this.export();break
      case 'ledgerSize':this.desk.expandLedger();break
      default:return false
    }
    return true
  }
  update(){
    const e=this.e
    const tab=this.tab,change=this.lastTab!==tab
    if(change)this.count=100
    const top=change?0:this.body.scrollTop,left=change?0:this.body.scrollLeft
    const counts={holds:e.owned.length,orders:this.activities}
    $('#ledger-tabs').innerHTML=Object.entries(tabs).map(([id,name])=>btn('ledgerTab',name+count(counts[id])+(id==='brief'&&e.m.news[e.day]?'<em class="dot"></em>':''),'',`data-tab="${id}"`)).join('')
    selectOn(this.root,'[data-tab]','tab',tab)
    const big=this.desk.root.classList.contains('large-ledger')
    const expand=$('[data-do=ledgerSize]')
    expand.innerHTML=icon(big?'contract':'expand',16)
    expand.title=big?'收起账本':'展开账本'
    expand.setAttribute('aria-label',expand.title)
    this.body.innerHTML=this[tab]()
    this.body.scrollLeft=left;this.body.scrollTop=top
    this.lastTab=tab
  }
  holds(){
    const e=this.e
    const sorted=e.owned.sort((a,b)=>e.value(b.id)-e.value(a.id))
    if(!sorted.length)return empty('portfolio',e.trading?'暂无持仓':'结算时没有持仓',
      e.trading?e.s.orders.length?btn('ledgerTab','查看待成交委托','link-btn','data-tab="orders"'):btn('basket',icon('pie',14)+'组合下单','link-btn try-basket')+'<small>下单后点「下一天」等待成交</small>':btn('report','查看本局报告','link-btn'))
    return tableHTML(['标的','持仓 / 可卖','均价 / 现价','市值 / 仓位','浮动盈亏','操作'],sorted.map(a=>{
      const q=e.quote(a.id),p=e.s.positions[a.id],v=e.value(a.id),profit=money(v-p.cost)
      const tail=e.trading?(e.avail(a.id)>0?btn('liquidate','卖出','order-link sell',`data-code="${a.id}"`):btn('ledgerTab','已挂单','link-btn','data-tab="orders"')):btn('locate','查看','link-btn',`data-code="${a.id}"`)
      return '<tr>'+named(a)+cell(amount(a,p.qty),amount(a,e.avail(a.id)))+
        cell(px(a,p.localCost/p.qty),px(a,q.c))+cell(cny(v),pct(v/e.equity(),false,1))+
        cell(cny(profit,true),pct(profit/p.cost),tone(profit))+cell(tail)+'</tr>'
    }),'holdings')
  }
  orders(){
    const e=this.e,s=e.s
    const items=[...s.orders,...s.plans.map(p=>({...p,kind:'plan'})),...s.alerts.map(x=>({...x,kind:'alert'}))].sort((a,b)=>b.id-a.id)
    if(!items.length)return empty('list','没有待执行的委托、定投或提醒',s.logs.length?btn('ledgerTab','查看历史流水','link-btn','data-tab="logs"'):'')
    return tableHTML(['标的','类型','价格 / 金额','数量 / 周期','有效期','操作'],items.map(o=>{
      const a=UNIVERSE[o.code],plan=o.kind==='plan',alert=o.kind==='alert'
      const label=plan?'定投':alert?'提醒':o.budget?'组合买入':KIND_NAMES[o.kind]+(o.kind==='guard'?'':SIDE_NAMES[o.side])
      const cancel=btn('cancel',plan||alert?'取消':'撤单','order-link',`data-id="${o.id}" data-plan="${plan||alert?o.kind:''}"`)
      const price=o.kind==='guard'?[o.take?'盈 '+px(a,o.take):'',o.loss?'损 '+px(a,o.loss):''].filter(Boolean):[o.kind==='market'?'开盘价':plan?cny(o.budget):px(a,o.price)]
      const when=plan?'下期 '+isoDay(o.next).slice(5):alert?'触发一次':o.tif==='gtc'?'撤单前':'下一交易日'
      const sub=o.lock?'冻结 '+cny(o.lock):o.placed?isoDay(o.placed):''
      return '<tr>'+named(a)+cell(tag(o.side||o.kind,label))+cell(...price)+
        cell(plan?(o.cycle==='month'?'每月':'每周'):alert?(o.above?'向上':'向下'):amount(a,o.qty,true))+
        cell(when,sub)+cell(cancel)+'</tr>'
    }),'orders-table')
  }
  fills(){
    const fills=this.e.s.logs.filter(x=>x.type==='fill').reverse()
    if(!fills.length)return empty('exchange','还没有成交记录')
    return tableHTML(['标的','日期 / 方向','成交价 / 数量','收付 / 费用','已实现盈亏'],fills.slice(0,this.count).map(x=>{
      const a=UNIVERSE[x.code]
      return '<tr>'+named(a)+cell(cnDate(x.day),tag(x.side,KIND_NAMES[x.kind]+SIDE_NAMES[x.side]))+
        cell(px(a,x.px),amount(a,x.qty,true))+cell(cny(x.net),cny(x.fee))+
        (x.side==='sell'?cell(cny(x.profit,true),x.reason,tone(x.profit)):cell('—',x.reason))+'</tr>'
    }),'fills-table')+this.more(fills.length)
  }
  logs(){
    const logs=this.e.s.logs
    const unsettled=this.e.unsettled
    const heading=unsettled?`<div class="pending-note">${icon('time',14)} 美股待结算 ${cny(unsettled)} · 已计入总资产</div>`:''
    if(!logs.length)return empty('history','本局还没有交易流水')
    return heading+'<div class="log-list">'+logs.slice(-this.count).reverse().map(x=>`<div class="log-row"><time>${cnDate(x.day)}</time>
      ${tag(x.side||x.type,labels[x.type])}${btn('locate',UNIVERSE[x.code].name,'log-name',`data-code="${x.code}"`)}
      <span>${logText(x)}</span></div>`).join('')+this.more(logs.length)+'</div>'
  }
  more(length){
    return length>this.count?btn('moreLogs','加载更多 · 还剩 '+(length-this.count)+' 条','link-btn more-logs'):''
  }
  newsHistory(){
    const e=this.e
    const items=Object.keys(e.m.news).map(Number).filter(d=>d<=e.day&&(!e.m.sim||d>=e.cfg.start)).sort((a,b)=>b-a)
    const heading=e.m.sim?'以下故事由本局情景生成，内容为虚构。':'只展示当前日期前已发生的部分事件。利率按生效或报价日期记录，原始资料需联网查看。'
    const body='<p class="minor">'+heading+'</p><div class="news-archive">'+(items.length?
      items.map(t=>storyHTML(e.m.news[t],t)).join(''):empty('news','截至当前还没有事件快报'))+'</div>'
    this.app.modal({title:icon('news',19)+(e.m.sim?'情景事件':'历史事件'),body,size:'medium'})
  }
  brief(){
    const e=this.e,day=e.day
    let html=''
    const snapshot=e.m.sim&&day===e.cfg.start
    const asOf=snapshot?e.tape.last:day
    const today=e.m.active(day).filter(a=>e.quote(a.id).t===asOf)
    const stories=[]
    for(let d=day;d>=Math.max(e.m.sim?e.cfg.start:e.tape.first,day-120)&&stories.length<5;d--){
      const story=e.m.news[d]
      if(story)stories.push(storyHTML(story,d))
    }
    const head=`<div class="brief-head">${icon('news',15)}${cnDate(asOf)} ${weekName(asOf)} · ${snapshot?'基准收盘数据':e.m.sim?'模拟收盘':'历史收盘'}${btn('newsHistory','事件轴','link-btn')}${btn('overview','市场全览 '+icon('right',13),'link-btn')}</div>`
    const ticker=(a)=>btn('locate',a.name+' '+pct(e.quote(a.id).change),'brief-px '+tone(e.quote(a.id).change),`data-code="${a.id}"`)
    for(const k of e.cfg.areas){
      const all=today.filter(a=>a.area===k).sort((a,b)=>e.quote(b.id).change-e.quote(a.id).change)
      const up=all.filter(a=>e.quote(a.id).change>1e-7).length
      const down=all.filter(a=>e.quote(a.id).change< -1e-7).length
      html+=`<div class="brief-line"><b>${AREAS[k].name}</b>${all.length?`<span>${up} 涨　${down} 跌</span><div>${ticker(all[0])} ${ticker(all.at(-1))}</div>`:'<span>休市</span>'}</div>`
    }
    for(const a of today){
      const b=e.quote(a.id)
      if(b.split!==1||b.div)html+=`<div class="action-note">${btn('locate',a.name,'link-btn',`data-code="${a.id}"`)} · ${actionBrief(b,a)}</div>`
    }
    return '<div class="brief-list">'+head+(e.m.news[day]?stories.shift():'')+html+stories.join('')+'</div>'
  }
  export(){
    this.desk.pause()
    const e=this.e
    const trades=e.s.logs.filter(f=>f.type==='fill')
    if(!trades.length){this.app.toast('还没有成交可导出','warn');return}
    const rows=[['日期','市场','名称','代码','订单','方向','成交价','计价币','数量','兑人民币','费用（元）','收付金额（元）','已实现盈亏（元）','说明']]
    for(const f of trades){
      const a=UNIVERSE[f.code]
      rows.push([isoDay(f.day),AREAS[a.area].name,a.name,a.id,KIND_NAMES[f.kind],SIDE_NAMES[f.side],f.px,AREAS[a.area].currency,f.qty,f.rate,f.fee,f.side==='buy'?-f.net:f.net,f.side==='sell'?f.profit:'',f.reason])
    }
    exportCSV('时光交易所-成交-'+isoDay(e.day),rows)
    this.app.toast('已导出 '+trades.length+' 笔成交')
  }
}
