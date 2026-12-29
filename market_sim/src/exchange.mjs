import {KEYS,UNIVERSE,SCENES,MODE_NAMES,cnBand,tick,units,money,dayOf,DAY,maxQty} from './universe.mjs'
import {Market} from './market.mjs'

const stampDate=dayOf('2023-08-28'),transferDate=dayOf('2022-04-29'),settleDate=dayOf('2024-05-28')
const finite=Number.isFinite
const sum=(list,f)=>list.reduce((total,x)=>total+f(x),0)
const emptyPosition=()=>({qty:0,cost:0,localCost:0,realized:0,dividend:0,charges:0})
export const marketMin=dayOf('2020-01-01')
export const MAX_CAPITAL=1e8
export const TAPE_EDITION='2026.12.28-1'

export function makeConfig(tape,options) {
  const {start,end,mode,initial,scene='cycle',seed=1}=options
  const areas=KEYS.filter(k=>options.areas?.includes(k))
  if (!areas.length) throw Error('至少选择一个市场')
  if (!Object.hasOwn(MODE_NAMES,mode)) throw Error('请选择模拟模式')
  if (!Number.isInteger(start)||!Number.isInteger(end)||end<=start) throw Error('结束日应晚于开局日')
  if (mode==='history' && (start<marketMin || end>tape.last)) throw Error('请在历史行情范围内选择日期')
  if (mode==='future' && (start<tape.last||start>dayOf('2099-12-31')||end-start>1097)) throw Error('模拟期限最多三年')
  if (!Number.isInteger(initial)||initial<1000||initial>MAX_CAPITAL) throw Error('初始本金可设置为 1,000 元至 1 亿元之间的整数')
  if (!Number.isInteger(seed)||seed<0||seed>4294967295||!Object.hasOwn(SCENES,scene)) throw Error('请检查剧本与种子')
  return {mode,areas,start,end,initial,scene,seed,friction:options.friction!==false}
}

export function quoteCost(a, side, qty, price, rate, day, friction=true) {
  const value=qty*price
  const gross=money(value*rate)
  let broker=0, transfer=0, stamp=0, fx=0
  if(friction){
    if (a.cn) {
      broker=money(Math.max(5,value*.00025))
      if(!a.fund)transfer=money(value*(day<transferDate ? .00002 : .00001))
      if (!a.fund && side==='sell') stamp=money(value*(day<stampDate ? .001 : .0005))
    } else {
      broker=money((a.coin ? value*.001 : Math.max(.99,.005*qty))*rate)
      fx=money(gross*.0005)
    }
  }
  const fee=money(broker+transfer+stamp+fx)
  return {gross,broker,transfer,stamp,fx,fee,net:money(gross+(side==='buy'?fee:-fee))}
}

export function affordable(a,price,cash,rate,day,friction=true) {
  if(!(price>0&&cash>0&&rate>0&&finite(cash)&&finite(price))) return 0
  let lo=0
  let hi=Math.min(Math.floor(cash/(price*a.step*rate)+1e-6),Number.MAX_SAFE_INTEGER-2)
  // Monotone even around minimum commissions and the exchange's odd-lot boundary.
  while(lo<hi) {
    const n=lo+Math.ceil((hi-lo)/2)
    if(quoteCost(a,'buy',units(n*a.step),price,rate,day,friction).net<=cash)lo=n
    else hi=n-1
  }
  return units(lo*a.step)>=a.min?units(lo*a.step):0
}

export function trigger(order,b) {
  const {kind,side,price,loss,take}=order
  const buy=side==='buy'
  if(kind==='limit'){
    if(buy && b.l<=price) return {base:Math.min(b.o,price),ceiling:price}
    if(!buy && b.h>=price) return {base:Math.max(b.o,price),floor:price}
    return null
  }
  if(kind==='stop'){
    if(buy && b.h>=price)return {base:Math.max(b.o,price)}
    if(!buy && b.l<=price)return {base:Math.min(b.o,price)}
    return null
  }
  if(kind==='guard'){
    // The open is known to happen first; otherwise daily bars cannot tell which
    // boundary was crossed first. In an ambiguous session, assume the adverse fill.
    if(loss && b.o<=loss) return {base:b.o,reason:'止损'}
    if(take && b.o>=take) return {base:b.o,floor:take,reason:'止盈'}
    if(loss && b.l<=loss) return {base:loss,reason:'止损'}
    if(take && b.h>=take) return {base:take,floor:take,reason:'止盈'}
    return null
  }
  return {base:b.o}
}

export function execution(a,b,order,friction=true) {
  const match=trigger(order,b)
  if(!match || !b.v) return null
  const direction=order.side==='buy'?1:-1
  if(a.cn && !b.noBand && b.h===b.l) {
    const limit=tick(b.ref*(1+direction*cnBand(a,b.t)),a)
    if((b.c-limit)*direction>=-.00001) return null
  }
  const slippage=friction ? (a.coin ? .0005 : .0002)*direction : 0
  const low=Math.max(b.l,match.floor||0)
  const high=Math.min(b.h,match.ceiling||Infinity)
  return {px:tick(Math.max(low,Math.min(high,match.base*(1+slippage))),a),reason:match.reason||''}
}

function bumpMonth(day,wanted) {
  const date=new Date(day*DAY),y=date.getUTCFullYear(),m=date.getUTCMonth()+1
  const last=new Date(Date.UTC(y,m+1,0)).getUTCDate()
  return Math.round(Date.UTC(y,m,Math.min(last,wanted))/DAY)
}
function baseState(cfg){
  return {version:TAPE_EDITION,cfg,day:cfg.start,seq:1,done:false,early:false,
    cash:cfg.initial,fees:0,dividends:0,commands:[],positions:{},receivables:[],orders:[],plans:[],alerts:[],logs:[],
    curve:[[cfg.start,cfg.initial,cfg.initial]],peak:cfg.initial,drawdown:0}
}

export class Exchange {
  constructor(tape,options,restored=null){
    this.cfg=makeConfig(tape,options)
    this.tape=tape
    this.s=restored||baseState(this.cfg)
    if (this.s.version!==TAPE_EDITION) throw Error('存档对应的行情版本不同')
    if(restored && (!Number.isInteger(restored.day) || restored.day<this.cfg.start || restored.day>this.cfg.end ||
      restored.day-this.cfg.start+1!==restored.curve?.length || !finite(restored.cash) || restored.cash<0 ||
      !['orders','plans','alerts','receivables','logs'].every(k=>Array.isArray(restored[k])))) throw Error('存档数据不完整，请选择其他存档')
    this.m=new Market(tape,this.cfg)
    this.m.to(this.s.day)
    this.base=this.cfg.areas.map(area=>this.m.universe.filter(a=>a.area===area).map(a=>{
      const b=this.m.quote(a.id,this.cfg.start)
      return b?{a,base:b.tr*this.m.rate(a,this.cfg.start)}:null
    }).filter(Boolean)).filter(group=>group.length)
  }
  get day(){return this.s.day}
  get cash(){return this.s.cash}
  get reserved(){return money(sum(this.s.orders,o=>o.lock))}
  get free(){return money(this.cash-this.reserved)}
  get unsettled(){return money(sum(this.s.receivables,x=>x.cash))}
  get latest(){return this.s.curve.at(-1)}
  get previous(){return this.s.curve.at(-2)||this.latest}
  get owned(){return this.m.universe.filter(a=>this.s.positions[a.id]?.qty>0)}
  get trading(){return !this.s.done && this.day<this.cfg.end}
  avail(id) {
    return Math.max(0,units((this.s.positions[id]?.qty||0)-sum(this.s.orders,o=>o.code===id&&o.side==='sell'?o.qty:0)))
  }
  quote(id){return this.m.quote(id,this.day)}
  rate(id){return this.m.rate(UNIVERSE[id],this.day)}
  value(id){
    const qty=this.s.positions[id]?.qty
    return qty?money(this.quote(id).c*qty*this.rate(id)):0
  }
  equity(){return money(this.cash+this.unsettled+sum(this.owned,a=>this.value(a.id)))}
  baseline(){
    // The same money in each enabled market, split equally between its opening
    // constituents. No rebalancing; deterministic total-return reinvestment.
    const rel=sum(this.base,group=>sum(group,x=>this.quote(x.a.id).tr*this.rate(x.a.id)/x.base)/group.length)
    return money(this.cfg.initial*rel/this.base.length)
  }
  entry(code) {
    const a=Object.hasOwn(UNIVERSE,code)?UNIVERSE[code]:null
    if(!this.trading) throw Error('本局已结算')
    if(!a||!this.cfg.areas.includes(a.area)||!this.quote(code)) throw Error('这个标的暂时不可交易')
    return a
  }
  estimate(code,price,kind='market') {
    const a=UNIVERSE[code]
    return Math.min(maxQty(a,kind),affordable(a,price,this.free,this.rate(code),this.day+1,this.cfg.friction))
  }
  log(row){this.s.logs.push({day:this.day,...row})}
  // Only player decisions are portable. Prices and balances are recomputed.
  record(...args){this.s.commands?.push([this.day,...args])}
  preview(raw){
    const {code,side,kind='market'}=raw
    const a=this.entry(code)
    if(!['buy','sell'].includes(side)||!['market','limit','stop','guard'].includes(kind))throw Error('不支持这个委托')
    const buy=side==='buy', ref=this.quote(code).c
    const price=kind==='market'||kind==='guard'?ref:tick(Number(raw.price),a)
    const qty=units(Number(raw.qty))
    if(!(price>0&&finite(price)&&price<=1e8))throw Error('请输入有效价格')
    if(!(qty>0&&finite(qty)&&qty<=1e13)) throw Error('请输入有效数量')
    if(!a.coin && !Number.isInteger(Number(raw.qty)))throw Error('股票数量必须为整数')
    if(a.coin&&Math.abs(Number(raw.qty)-qty)>1e-9)throw Error('数量最多保留六位小数')
    if(!buy && qty>this.avail(code)) throw Error('可卖数量不足，请检查持仓或已有卖单')
    if(a.star && qty<200 && (buy||qty!==this.avail(code)))throw Error('科创板至少 200 股，余股不足 200 股可一次卖清')
    if(a.star && qty>maxQty(a,kind))throw Error('科创板此类委托每笔最多 '+maxQty(a,kind)+' 股')
    if(a.cn && !a.star && qty%100 && (buy||qty!==this.avail(code)))throw Error('每手 100 '+a.unit+'，零股可一次卖清')
    if(kind==='stop' && (buy ? price<=ref : price>=ref)) throw Error(buy?'突破买入价应高于最新价':'触发卖出价应低于最新价')
    const loss=kind==='guard'?tick(Number(raw.loss||0),a):0
    const take=kind==='guard'?tick(Number(raw.take||0),a):0
    if(kind==='guard') {
      if((+raw.loss>0&&!loss)||(+raw.take>0&&!take)) throw Error('请检查价格精度')
      if(buy||(!loss&&!take)) throw Error('请设置止盈价或止损价')
      if(!finite(loss)||loss<0||loss>=ref) throw Error('止损价应低于最新价')
      if(!finite(take)||take<0||take>1e8||(take&&take<=ref)) throw Error('止盈价应高于最新价')
    }
    const cost=quoteCost(a,side,qty,price,this.rate(code),this.day+1,this.cfg.friction)
    if(a.coin && cost.gross<10 && (buy||qty<this.avail(code)))throw Error('加密货币单笔至少 10 元，可一次清仓')
    if(buy&&cost.net>this.free) throw Error('可用资金不足，请减少数量或撤销买单')
    if(!buy&&cost.net<=0) throw Error('卖出金额不足以支付费用')
    const tif=kind==='guard'||(kind!=='market'&&raw.tif==='gtc')?'gtc':'day'
    return {order:{code,side,kind,price,qty,tif,loss,take,lock:buy?cost.net:0,placed:this.day},cost}
  }
  place(raw){
    const {order}=this.preview(raw)
    order.id=this.s.seq++
    this.s.orders.push(order)
    this.record('order',order.code,order.side,order.kind,order.qty,order.price,order.tif,order.loss,order.take)
    return order
  }
  cancel(id,reason='主动撤单'){
    const i=this.s.orders.findIndex(o=>o.id===id)
    if(i<0)return false
    const [o]=this.s.orders.splice(i,1)
    if(reason==='主动撤单')this.record('cancel',id)
    this.log({...o,type:'cancel',reason})
    return true
  }
  addPlan(code,budget,cycle){
    this.entry(code)
    if(!finite(budget)||budget<10||budget>MAX_CAPITAL||!['week','month'].includes(cycle))throw Error('请设置有效的每期金额（至少 10 元）')
    if(this.s.plans.some(p=>p.code===code))throw Error('该标的已有定投计划，可在委托栏取消')
    const first=this.day+1
    this.record('plan',code,money(budget),cycle)
    this.s.plans.push({code,id:this.s.seq++,budget:money(budget),cycle,next:first,wanted:new Date(first*DAY).getUTCDate()})
  }
  addAlert(code,target){
    const a=this.entry(code)
    const price=tick(target,a)
    if(!finite(price)||price<=0||price>1e8||price===this.quote(code).c)throw Error('提醒价格需大于零，且不能等于最新价')
    if(this.s.alerts.some(x=>x.code===code&&x.price===price)) throw Error('这个提醒已经设置过了')
    this.record('alert',code,price)
    this.s.alerts.push({id:this.s.seq++,code,price,above:price>this.quote(code).c})
  }
  removeSetting(id){
    if(this.s.plans.some(p=>p.id===id)||this.s.alerts.some(x=>x.id===id))this.record('remove',id)
    this.s.plans=this.s.plans.filter(x=>x.id!==id)
    this.s.alerts=this.s.alerts.filter(x=>x.id!==id)
  }
  settle(){
    if(!this.m.open('us',this.day))return
    this.s.receivables=this.s.receivables.filter(item=>{
      if(--item.left>0)return true
      this.s.cash=money(this.cash+item.cash)
      this.log({type:'settle',code:item.code,cash:item.cash})
      return false
    })
  }
  corporate(a,b) {
    if(!b.div && b.split===1)return
    // A corporate action happens before the day's open. Old resting prices are stale.
    for(const o of this.s.orders.slice())if(o.code===a.id)this.cancel(o.id,'除权除息，旧委托失效')
    const prior=this.s.alerts.length
    this.s.alerts=this.s.alerts.filter(x=>x.code!==a.id)
    if(prior!==this.s.alerts.length)this.log({type:'notice',code:a.id,reason:'除权除息，已移除旧价格提醒'})
    const pos=this.s.positions[a.id]
    if(!pos?.qty)return
    const dividends=money(pos.qty*b.div*this.m.rate(a,this.day-1))
    const shares=units(pos.qty*b.split)
    const before=pos.qty
    // Cash out fractional stock entitlements at the ex-rights reference.
    pos.qty=Math.floor(shares+1e-7)
    const stub=money((shares-pos.qty)*b.ref*this.m.rate(a,this.day-1))
    if(stub>0){
      const removed=money(pos.cost*(shares-pos.qty)/shares)
      pos.localCost*=pos.qty/shares
      pos.cost=money(pos.cost-removed)
      pos.realized=money(pos.realized+stub-removed)
    }
    pos.dividend=money(pos.dividend+dividends)
    this.s.cash=money(this.cash+dividends+stub)
    this.s.dividends=money(this.s.dividends+dividends)
    this.log({type:'action',code:a.id,before,qty:pos.qty,split:b.split,cash:dividends,stub})
  }
  fill(order,b,executionPrice,reason=''){
    const {code,side,kind}=order, a=UNIVERSE[code],buy=side==='buy'
    // Use the last known FX fix, not today's later fix, for opening executions.
    const rate=this.m.rate(a,this.day-1),px=executionPrice
    let qty=order.qty
    if(buy){
      const budget=Math.min(order.budget??Infinity,this.free)
      qty=Math.min(qty,maxQty(a,kind),affordable(a,px,budget,rate,this.day,this.cfg.friction))
      if(qty<=0)return '开盘后资金不足'
    }else if(qty>this.avail(code)) return '持仓不足'
    const cost=quoteCost(a,side,qty,px,rate,this.day,this.cfg.friction)
    if(a.coin&&cost.gross<10&&(buy||qty<this.avail(code)))return '成交额低于 10 元'
    if(cost.net<=0||!finite(cost.net))return '金额不足以支付费用'
    const pos=this.s.positions[code]??(this.s.positions[code]=emptyPosition())
    let profit=0
    if(buy){
      this.s.cash=money(this.cash-cost.net)
      pos.qty=units(pos.qty+qty)
      pos.cost=money(pos.cost+cost.net)
      pos.localCost+=qty*px
    }else{
      const basis=qty===pos.qty?pos.cost:money(pos.cost*qty/pos.qty)
      pos.localCost*=1-qty/pos.qty
      pos.qty=units(pos.qty-qty)
      pos.cost=money(pos.cost-basis)
      profit=money(cost.net-basis)
      pos.realized=money(pos.realized+profit)
      if(a.area==='us') this.s.receivables.push({cash:cost.net,code,left:this.day<settleDate?2:1})
      else this.s.cash=money(this.cash+cost.net)
    }
    pos.charges=money(pos.charges+cost.fee)
    this.s.fees=money(this.s.fees+cost.fee)
    this.log({type:'fill',id:order.id,code,side,kind,qty,px,rate,fee:cost.fee,net:cost.net,profit,
      reason:qty<order.qty&&kind!=='plan'?(order.budget?'按组合预算缩量成交':'资金不足，缩量成交'):reason||(order.budget&&kind==='market'?'组合买入':'')})
    return ''
  }
  match(){
    // Process accepted orders in placement order. Unfilled orders keep their locks.
    for(const o of this.s.orders.slice()) {
      const a=UNIVERSE[o.code],bar=this.quote(o.code)
      if(!bar || bar.t!==this.day)continue
      const hit=execution(a,bar,o,this.cfg.friction)
      if(!hit){
        if(o.tif==='day')this.cancel(o.id,'当日未成交')
        continue
      }
      this.s.orders.splice(this.s.orders.indexOf(o),1)
      const error=this.fill(o,bar,hit.px,hit.reason)
      if(error)this.log({...o,type:'cancel',reason:error})
    }
    for(const p of this.s.plans) {
      if(this.day<p.next)continue
      const a=UNIVERSE[p.code],b=this.quote(p.code)
      if(b.t!==this.day)continue
      const order={id:p.id,kind:'plan',side:'buy',code:p.code,budget:p.budget,qty:Infinity}
      const hit=execution(a,b,order,this.cfg.friction)
      const reason=hit?this.fill(order,b,hit.px,'定投买入'):'当日无法成交'
      if(reason)this.log({type:'notice',code:p.code,reason:'本期定投跳过 · '+reason})
      do {p.next=p.cycle==='week'?p.next+7:bumpMonth(p.next,p.wanted)}while(p.next<=this.day)
    }
    this.s.alerts=this.s.alerts.filter(x=>{
      const b=this.quote(x.code)
      if (b.t!==this.day || (x.above?b.h<x.price:b.l>x.price))return true
      this.log({...x,type:'alert'})
      return false
    })
  }
  one(){
    if(!this.trading)return
    this.s.day++
    this.m.to(this.day)
    this.settle()
    for (const a of this.m.universe){
      const b=this.quote(a.id)
      if(b?.t===this.day)this.corporate(a,b)
    }
    this.match()
    const total=this.equity()
    this.s.peak=Math.max(this.s.peak,total)
    this.s.drawdown=Math.max(this.s.drawdown,1-total/this.s.peak)
    this.s.curve.push([this.day,total,this.baseline()])
    if(this.day>=this.cfg.end)this.finish()
  }
  step(){
    if(!this.trading)return
    do{this.one()}while(this.trading&&!this.m.session(this.day))
  }
  advance(target,stopAtActivity=false,stopAtNews=false){
    const last=Math.min(this.cfg.end,target)
    while(this.trading && this.day<last) {
      const start=this.s.logs.length
      this.one()
      if(stopAtNews&&this.m.news[this.day])break
      if(this.s.logs.slice(start).some(x=>x.type==='alert'||(stopAtActivity&&['fill','cancel','action'].includes(x.type))))break
    }
  }
  finish(){
    if(this.s.done)return
    this.s.early=this.day<this.cfg.end
    this.s.done=true
    for(const o of this.s.orders.slice())this.cancel(o.id,'本局结束')
    this.s.alerts=[]
    this.s.plans=[]
  }
  summary(){
    const s=this.s, [day,equity,benchmark]=this.latest
    const trades=s.logs.filter(x=>x.type==='fill'), sales=trades.filter(x=>x.side==='sell')
    const result=Object.entries(s.positions).map(([id,p])=>({id,pnl:money(p.realized+p.dividend+this.value(id)-p.cost)})).sort((a,b)=>b.pnl-a.pnl)
    return {day,equity,benchmark,net:money(equity-this.cfg.initial),gain:equity/this.cfg.initial-1,
      benchmarkGain:benchmark/this.cfg.initial-1,drawdown:s.drawdown,fees:s.fees,dividends:s.dividends,
      trades:trades.length,win:sales.length?sales.filter(x=>x.profit>0).length/sales.length:null,result}
  }
}
