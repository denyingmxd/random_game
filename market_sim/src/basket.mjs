import {UNIVERSE,AREAS,money,maxQty} from './universe.mjs'
import {affordable} from './exchange.mjs'
import {$,$$,btn,ib,icon,cny,amount,n,px,selectOn,esc} from './ui.mjs'

const MAX_LEGS=6
const examples={cn:'510300',us:'SPY',coin:'BTC'}

// Percentages are stored in basis points. Allocate whole CNY cents and never
// silently borrow from another leg to fill a market order after a gap.
export function distribute(rows,bp){
  return rows.map(({code},i)=>({code,bp:Math.floor(bp/rows.length)+(i<bp%rows.length?1:0)}))
}
export function basketPreview(e,rows){
  const used=new Set(),free=e.free
  const legs=rows.map(({code,bp})=>{
    try{
      const a=e.entry(code)
      if(used.has(code))throw Error('标的重复，请合并比例或换一个标的')
      used.add(code)
      if(!Number.isInteger(bp)||bp<1||bp>10000)throw Error('请输入 0.01 至 100 的百分比')
      const cents=Math.round(free*100)
      const budget=(Math.floor(cents/10000)*bp+Math.floor((cents%10000)*bp/10000))/100
      const rate=e.rate(code),ref=e.quote(code).c
      const qty=Math.min(maxQty(a,'market'),affordable(a,ref,budget,rate,e.day+1,e.cfg.friction))
      if(!qty)throw Error('预算不足 '+amount(a,a.min,true)+'，可增加比例或更换标的')
      const {order,cost}=e.preview({code,side:'buy',kind:'market',qty})
      if(cost.net>budget)throw Error('预算不足')
      return {order:{...order,lock:budget,budget},cost}
    }catch(error){return {error:error.message}}
  })
  const total=rows.reduce((s,x)=>s+(Number.isInteger(x.bp)?x.bp:0),0)
  const locked=money(legs.reduce((s,x)=>s+(x.order?.lock||0),0))
  const estimate=money(legs.reduce((s,x)=>s+(x.cost?.net||0),0))
  const fees=money(legs.reduce((s,x)=>s+(x.cost?.fee||0),0))
  const error=!rows.length||rows.length>MAX_LEGS?'组合包含 1 至 6 个标的':
    total>10000||locked>free?'合计比例超过 100%':legs.find(x=>x.error)?.error||''
  return {legs,total,locked,estimate,fees,error}
}

export function placeBasket(e,rows){
  const preview=basketPreview(e,rows)
  if(preview.error)throw Error(preview.error)
  // Do not mutate the order book until every row and the combined lock have passed.
  const orders=preview.legs.map(({order})=>({...order,id:e.s.seq++}))
  e.s.orders.push(...orders)
  e.record('basket',...rows.flatMap(r=>[r.code,r.bp]))
  return orders
}

export function openBasket(desk){
  const {e,app}=desk
  if(!e.trading)return
  const candidates=e.m.active(e.day)
  let rows=distribute(e.cfg.areas.map(area=>({code:e.cfg.areas.length===1?desk.asset.id:examples[area]})),6000)
  const options=e.cfg.areas.map(area=>
    `<optgroup label="${AREAS[area].name}">${candidates.filter(a=>a.area===area).map(a=>`<option value="${a.id}">${a.name} · ${a.id}</option>`).join('')}</optgroup>`
  ).join('')
  const body=`<div class="basket-balance">可用资金 <b class="num">${cny(e.free)}</b>
    <div class="chips">${[30,60,100].map(n=>btn('split',n+'% 均分','chip',`data-bp="${n*100}"`)).join('')}</div></div>
    <div id="basketRows"></div>
    <div class="between basket-actions">${btn('add',icon('plus',14)+'添加标的','link-btn')}<span id="allocationTotal" class="num"></span></div>
    <div class="basket-meter"></div><div class="basket-totals"></div>
    <p class="basket-note">按可用资金分配，最多 6 个标的。每行单独冻结预算，按下一交易日开盘价买入，数量只减不增，余额自动解冻。休市会顺延，可在委托里单独撤单。初始配置仅作操作示例。</p>`
  function refresh(){
    const q=basketPreview(e,rows)
    const equal=distribute(rows,q.total).every((r,i)=>r.bp===rows[i].bp)
    selectOn(app.dialog,'.basket-balance [data-bp]','bp',equal?q.total:0)
    $$('.basket-row',app.dialog).forEach((el,i)=>{
      const a=UNIVERSE[rows[i].code],leg=q.legs[i]
      $('.basket-hint',el).innerHTML=leg.error?`<span class="error">${esc(leg.error)}</span>`:
        `<span>${AREAS[a.area].short} · ${px(a,e.quote(a.id).c)}</span><span>${amount(a,leg.order.qty,true)}　预算 ${cny(leg.order.budget)}</span>`
    })
    const sum=$('#allocationTotal')
    sum.textContent='已分配 '+n(q.total/100,2,true)+'%'
    sum.classList.toggle('error',q.total>10000)
    $('.basket-meter').innerHTML=rows.map(({bp,code})=>`<i class="${UNIVERSE[code].area}" style="width:${Math.max(0,bp||0)/100}%"></i>`).join('')
    $('.basket-totals').innerHTML=q.error?`<span class="error">${esc(q.error)}</span>`:
      `<div><small>冻结预算</small><b>${cny(q.locked)}</b></div>
      <div><small>预计支出</small><b>${cny(q.estimate)}</b></div>
      <div><small>其中费用</small><b>${cny(q.fees)}</b></div>`
    const submit=$('#dialog [data-do=ok]')
    submit.disabled=!!q.error
    submit.textContent='提交 '+rows.length+' 笔买单'
    $('#dialog [data-do=add]').disabled=rows.length>=MAX_LEGS
  }
  function render(){
    $('#basketRows').innerHTML=rows.map((r,i)=>`<div class="basket-row">
      <select aria-label="标的 ${i+1}">${options}</select>
      <label class="basket-weight"><input aria-label="标的 ${i+1} 的资金百分比" inputmode="decimal" autocomplete="off" maxlength="6" value="${Number.isFinite(r.bp)?r.bp/100:''}">%</label>
      ${ib('remove','x','移除标的 '+(i+1),'',16,`data-index="${i}"${rows.length===1?' disabled':''}`)}
      <div class="basket-hint num"></div></div>`).join('')
    $$('.basket-row',app.dialog).forEach((el,i)=>{
      const select=$('select',el),input=$('input',el)
      select.value=rows[i].code
      select.onchange=()=>{rows[i].code=select.value;refresh()}
      input.onfocus=()=>input.select()
      input.oninput=()=>{
        const v=input.value.trim()
        rows[i].bp=/^(?:\d{1,3}(?:\.\d{0,2})?|\.\d{1,2})$/.test(v)?Math.round(+v*100):null
        refresh()
      }
    })
    refresh()
  }
  app.modal({title:icon('pie',21)+'组合下单',size:'medium',css:'basket',body,back:'取消',ok:'提交买单',action:(act,b)=>{
    if(act==='ok'){
      const orders=placeBasket(e,rows)
      app.close()
      desk.ticket.portion=0
      desk.ledger.tab='orders'
      desk.ticketChanged()
      if(desk.mobile)desk.page('book')
      app.sfx('accept')
      app.toast(orders.length+' 笔买单已挂出，点「下一天」撮合')
      return
    }
    if(act==='split')rows=distribute(rows,+b.dataset.bp)
    else if(act==='remove'&&rows.length>1)rows.splice(+b.dataset.index,1)
    else if(act==='add'&&rows.length<MAX_LEGS){
      const used=new Set(rows.map(x=>x.code))
      const a=[desk.asset,...desk.watch.activeStars,...candidates].find(x=>!used.has(x.id))
      if(!a)return
      const pct=10000-rows.reduce((s,x)=>s+(x.bp||0),0)
      rows.push({code:a.id,bp:pct>0?Math.min(1000,pct):null})
    }else return
    render()
    if(act==='add'){
      const last=$('.basket-row:last-child input')
      last.focus()
      last.scrollIntoView({block:'nearest'})
    }
  }})
  render()
}
