import {cnDate,isoDay,weekday,weekName,units,UNIVERSE,money} from './universe.mjs'
import {$,$$,btn,ib,icon,tone,pct,cny,esc} from './ui.mjs'
import {logText} from './ledger.mjs'

// Use every calendar close in the account, even when the player skipped ahead.
// A US sale is part of equity at execution. Its later settlement is a transfer.
export function months(e){
  const byDay=new Map()
  for(const log of e.s.logs){
    if(!byDay.has(log.day))byDay.set(log.day,[])
    byDay.get(log.day).push(log)
  }
  const result=[]
  let previous=e.cfg.initial
  for(const [day,close] of e.s.curve){
    const key=isoDay(day).slice(0,7)
    if(result.at(-1)?.key!==key)result.push({key,open:previous,days:[],trades:0})
    const month=result.at(-1),logs=byDay.get(day)||[]
    const trades=logs.filter(x=>x.type==='fill').length
    month.days.push({day,close,change:money(close-previous),ratio:previous?close/previous-1:0,trades,logs})
    month.change=money(close-month.open)
    month.ratio=month.open?close/month.open-1:0
    month.trades+=trades
    previous=close
  }
  return result
}

// Reconstruct positions only up to this day. Mark the difference between
// adjacent closes in CNY, adding net cash flow (sales, buys, dividends, stubs).
export function contributions(e,day){
  if(!Number.isInteger(day)||day<e.cfg.start||day>e.day)return []
  const book=new Map()
  for(const item of e.s.logs){
    if(item.day>day)break
    const {type,code,qty}=item
    if(type!=='action'&&type!=='fill')continue
    if(!book.has(code))book.set(code,{code,prior:0,after:0,flow:0,active:false})
    const p=book.get(code)
    const buy=type==='fill'&&item.side==='buy'
    if(type==='fill')p.after=units(p.after+(buy?qty:-qty))
    else p.after=qty
    if(item.day<day)p.prior=p.after
    else{
      p.active=true
      p.flow+=type==='action'?item.cash+item.stub:buy?-item.net:item.net
    }
  }
  const prices=(code,qty,t)=>qty?money(e.m.quote(code,t).c*qty*e.m.rate(UNIVERSE[code],t)):0
  return [...book.values()].filter(p=>p.prior||p.after||p.active).map(p=>{
    const from=prices(p.code,p.prior,day-1)
    const to=prices(p.code,p.after,day)
    return {code:p.code,pnl:money(to-from+p.flow),value:to,qty:p.after}
  }).sort((a,b)=>Math.abs(b.pnl)-Math.abs(a.pnl))
}

const signed=v=>`<b class="num ${tone(v)}">${cny(v,true)}</b>`
const percent=v=>`<b class="num ${tone(v)}">${pct(v)}</b>`
const label=key=>key.slice(0,4)+' 年 '+Number(key.slice(-2))+' 月'
const short=v=>!v?'—':pct(v,true,Math.abs(v)>=.1?1:2)
function details(e,record){
  const {day,close,change,ratio,logs}=record
  const parts=contributions(e,day)
  const story=e.m.news[day]
  const event=story?`<p class="cal-story">${icon('news',15)}${e.m.sim?'虚构事件':'历史事件'} · ${esc(story.title)}</p>`:''
  const data=parts.map(p=>`<div class="cal-entry"><span>${UNIVERSE[p.code].name} <small>${p.code}</small></span>
    <span>${signed(p.pnl)}</span></div>`).join('')
  return `<div class="cal-statement"><div class="between"><time>${cnDate(day)}　${weekName(day)}</time>
    <span>${signed(change)}　${percent(ratio)}</span></div>
    <p class="cal-summary">收盘总资产 <span class="num">${cny(close)}</span>　${day===e.cfg.start?'开局日':record.trades+' 笔成交'}</p>
    ${event}
    ${data?'<h3>当日盈亏贡献</h3>'+data:'<p class="cal-idle">当天没有持仓或成交</p>'}
    ${logs.length?'<h3>当日流水</h3>'+logs.map(x=>`<p class="cal-log"><span>${UNIVERSE[x.code].name}</span> ${esc(logText(x))}</p>`).join(''):''}
    ${day<e.cfg.end&&e.s.commands?btn('branch',icon('restore',14)+'从这天另开一局','link-btn cal-retry'):''}
    <p class="cal-footnote">盈亏按人民币计算，已计入汇率、成交费用和现金分红。查看往日记录不会改变交易日期。</p>
  </div>`
}

export function openCalendar(desk){
  const {app,e}=desk
  const groups=months(e)
  let index=groups.length-1,selected=e.day
  const body=`<div class="cal-controls">
    <div class="row">${ib('older','left','上个月')}
      <select id="monthKey" aria-label="选择月份">${groups.map((g,i)=>`<option value="${i}">${label(g.key)}</option>`).join('')}</select>
      ${ib('newer','right','下个月')}</div>
    <div id="monthScore"></div></div>
    <div id="pnlDays"></div><div id="daySummary"></div>`
  function readDay(t){
    const record=groups[index].days.find(x=>x.day===t)
    if(!record)return
    selected=t
    for(const day of $$('[data-do=statement]',app.dialog))day.setAttribute('aria-pressed',String(+day.dataset.day===selected))
    $('#daySummary').innerHTML=details(e,record)
  }
  function paint(i){
    if(!groups[i])return
    index=i
    const g=groups[i]
    $('#monthKey').value=String(i)
    $('[data-do=older]').disabled=!i
    $('[data-do=newer]').disabled=i===groups.length-1
    $('#monthScore').innerHTML=`<small>当月盈亏 · ${g.trades} 笔成交</small><div>${signed(g.change)}　${percent(g.ratio)}</div>`
    const f=g.days[0].day
    const offset=(weekday(f)+7-Number(isoDay(f).slice(-2))%7)%7
    const lastDay=new Date(Date.UTC(+g.key.slice(0,4),+g.key.slice(5),0)).getUTCDate()
    const first=Number(isoDay(f).slice(-2))
    // Empty cells preserve weekday alignment without assigning returns outside this run.
    const outside=Array.from({length:lastDay},(_,i)=>i+1).filter(day=>day<first||day>=first+g.days.length)
      .map(d=>`<span aria-hidden="true" class="cal-inactive" style="grid-column:${1+(offset+d-1)%7};grid-row:${2+Math.floor((offset+d-1)/7)}">${d}</span>`)
    const cells=g.days.map(({day,change,ratio,trades})=>{
      const date=Number(isoDay(day).slice(-2))
      const col=(weekday(day)+6)%7
      const caption=cnDate(day)+' 盈亏 '+cny(change,true)+'，'+pct(ratio)+'，'+trades+' 笔成交'
      const attrs=`data-day="${day}" style="grid-column:${col+1};grid-row:${2+Math.floor((offset+date-1)/7)}" aria-label="${caption}" title="${caption}"`
      return btn('statement',`<span>${date}${trades?'<i></i>':''}</span><b class="num">${day===e.cfg.start?'开局':short(ratio)}</b>`,tone(change),attrs)
    })
    $('#pnlDays').innerHTML=[...'一二三四五六日'].map(x=>'<small>'+x+'</small>').join('')+outside.join('')+cells.join('')
    readDay(g.days.some(x=>x.day===selected)?selected:g.days.at(-1).day)
  }
  app.modal({title:icon('calendar',21)+'收益日历',body,css:'calendar',size:'medium',
    footer:`<small class="cal-key"><i></i>有成交</small>`+btn('summary',icon('pie',15)+(e.s.done?'本局结算':'组合分析'),'outline')+btn('close','返回','primary'),
    action:(act,b)=>{
      if(act==='summary')desk.report()
      if(act==='branch')app.retryFrom(selected)
      if(act==='older')paint(index-1)
      if(act==='newer')paint(index+1)
      if(act==='statement')readDay(+b.dataset.day)
    }})
  $('#monthKey').onchange=ev=>paint(+ev.target.value)
  paint(index)
}
