import {KIND_NAMES,SIDE_NAMES,tick,units,maxQty} from './universe.mjs'
import {affordable,quoteCost} from './exchange.mjs'
import {$,btn,ib,icon,pct,amount,priceInput,px,n,cny,selectOn,disabled} from './ui.mjs'

const field=(id,label,suffix,quantity=false)=>`<label class="ticket-input" for="${id}"><span>${label}</span>
  ${quantity?ib('reduce','minus','减少数量','quiet',14):''}
  <input id="${id}" autocomplete="off" inputmode="decimal" placeholder="可留空" spellcheck="false" maxlength="20">
  ${quantity?ib('increase','plus','增加数量','quiet',14):''}
  <span>${suffix}</span></label>`
const qtyFor=(a,price,rate)=>{
  if(!a.coin)return a.min
  return Math.max(.000001,10**Math.round(Math.log10(1100/(price*rate))))
}
const parse=str=>Number(str.trim().replace(/[，,\s]/g,''))
const legend=(label,value,tip='')=>`<div class="between"><span>${label}</span><b class="num" title="${tip}">${value}</b></div>`

export class Ticket {
  constructor(desk){
    this.desk=desk
    this.app=desk.app
    this.e=desk.e
    this.root=$('.ticket')
    this.side='buy'
    this.kind='market'
    this.tif='day'
    this.root.addEventListener('focusin',()=>desk.pause())
    this.root.addEventListener('input',()=>{this.portion=0;this.update()})
    this.root.addEventListener('keydown',ev=>{
      if(ev.key==='Enter'&&ev.target.tagName==='INPUT'&&!ev.isComposing){ev.preventDefault();this.submit()}
    })
  }
  get buy(){return this.side==='buy'}
  get ref(){return this.e.quote(this.a.id).c}
  get free(){return this.e.free}
  get available(){return this.e.avail(this.a.id)}
  get step(){return qtyFor(this.a,this.ref,this.e.rate(this.a.id))}
  get quantity(){return parse($('#quantity').value)}
  get price(){
    return this.kind==='market'||this.kind==='guard'?this.ref:tick(parse($('#orderPrice').value),this.a)
  }
  get limit(){return this.buy?this.e.estimate(this.a.id,this.price,this.kind):Math.min(maxQty(this.a,this.kind),this.available)}
  raw(){
    const guard=this.kind==='guard'
    return {code:this.a.id,side:this.side,qty:this.quantity,kind:this.kind,tif:this.tif,price:this.price,
      take:guard?parse($('#orderTake').value):0,loss:guard?parse($('#orderLoss').value):0}
  }
  reset(side='buy',kind='market',qty=null){
    this.a=this.desk.asset
    this.side=side
    this.kind=kind
    this.tif=kind==='guard'||kind==='stop'?'gtc':'day'
    this.portion=0
    this.render(qty)
  }
  render(qty=null){
    const {a,kind,e,ref}=this
    const currency=a.cn?'元':'美元'
    const conditional=['stop','limit'].includes(kind)
    const klass=this.buy?'buy':'sell'
    const code=a.id,disabledTrade=disabled(!e.trading)
    const tier=[1,2,3,4].map((v,i)=>btn('portion',['1/4','1/2','3/4','全仓'][i],'chip',`data-part="${v}"`)).join('')
    this.root.dataset.side=klass
    this.root.innerHTML=`<div class="ticket-content">
      <div class="ticket-heading between"><h3>交易</h3>
        ${btn('details',a.name+' · '+code+icon('right',13),'ticket-name','title="查看标的行情详情"')}</div>
      <div class="side-tabs segments">${['buy','sell'].map(k=>btn('side',SIDE_NAMES[k],'',`data-side="${k}"`)).join('')}</div>
      <div class="order-types">${(this.buy?['market','limit','stop']:['market','limit','stop','guard']).map(k=>btn('kind',k==='stop'?(this.buy?'突破买入':'触发卖出'):KIND_NAMES[k]+(k==='guard'?'':'单'),'',`data-kind="${k}"`)).join('')}</div>
      <section class="order-fields">
        ${kind==='market'?`<div class="ticket-input readonly"><span>参考价</span><b class="num" id="reference">${px(a,ref)}</b><span>${currency}</span></div>`:
          kind==='guard'?field('orderTake','止盈',currency)+field('orderLoss','止损',currency):
          field('orderPrice',kind==='stop'?'触发价':'限价',currency)}
        ${field('quantity',this.buy?'买入量':'卖出量',a.unit,true)}
        <div class="chips portions">${tier}</div>
        ${conditional?`<div class="tif-line"><span>有效期</span><div>${btn('tif','下一交易日','','data-tif="day"')+btn('tif','撤单前','','data-tif="gtc"')}</div></div>`:''}
      </section>
      <div id="estimate"></div>
      <div class="confirm-order">
        <div id="tradeMsg"></div>
        ${btn('submit','确认委托','submit-order',disabledTrade)}
        <div id="executionHint" class="execution-hint"></div>
      </div>
      <div class="ticket-extra">
        ${btn('basket',icon('pie',16)+'组合','outline small combine',disabledTrade+' title="按资金比例组合下单" aria-label="组合下单"')}
        ${btn('plan',icon('plan',16)+'定投','outline small',disabledTrade+' title="定投计划" aria-label="定投计划"')}
        ${btn('alert',icon('bell',16)+'提醒','outline small',disabledTrade+' title="价格提醒" aria-label="价格提醒"')}
      </div>
      <div class="this-position"></div>
    </div>`
    selectOn(this.root,'.side-tabs [data-side]','side',this.side)
    selectOn(this.root,'[data-kind]','kind',kind)
    if(conditional){
      $('#orderPrice').value=priceInput(a,kind==='limit'?ref:ref*(this.buy?1.03:.97))
      selectOn(this.root,'[data-tif]','tif',this.tif)
    }
    if(kind==='guard'){
      $('#orderTake').value=priceInput(a,ref*1.1)
      $('#orderLoss').value=priceInput(a,ref*.95)
    }
    const desired=qty??(this.buy?Math.min(this.step,this.limit)||this.step:this.limit)
    $('#quantity').value=desired?String(units(desired)):''
    $('#quantity').placeholder='0'
    this.update()
  }
  adjustQty(delta){
    const cur=this.quantity||0
    const a=this.a,step=a.star?(cur?1:200):this.step
    let qty=units(Math.max(0,cur+delta*step))
    if(!this.buy){
      qty=Math.min(this.available,qty)
      if(a.cn&&!a.star&&qty!==this.available)qty=delta<0?Math.ceil(qty/100)*100:Math.floor(qty/100)*100
    }
    this.portion=0
    $('#quantity').value=qty?String(qty):''
    this.update()
  }
  portionQty(part){
    const {a,e,price}=this
    if(this.buy)return Math.min(maxQty(a,this.kind),affordable(a,price,e.free*part/4,e.rate(a.id),e.day+1,e.cfg.friction))
    if(part===4)return this.limit
    const q=units(Math.floor((this.limit*part/4)/a.step+1e-8)*a.step)
    return q<a.min?0:q
  }
  update(){
    const {a,e,kind}=this,ref=this.ref
    if($('#reference'))$('#reference').textContent=px(a,ref)
    selectOn(this.root,'[data-part]','part',this.portion)
    const quantity=this.quantity,price=this.price,limit=this.limit
    const cap=this.buy?cny(this.free):amount(a,this.available,true)
    const rate=e.rate(a.id)
    const preview=quantity>0&&price>0&&quantity<=1e13&&price<=1e8?quoteCost(a,this.side,quantity,price,rate,e.day+1,e.cfg.friction):null
    const previewable=preview&&Number.isFinite(preview.net)
    const est=previewable?cny(preview.net):'—'
    const fee=previewable?cny(preview.fee):'—'
    const own=e.s.positions[a.id]
    const feeTip=previewable?`佣金或手续费 ${cny(preview.broker)} · 过户费 ${cny(preview.transfer)} · 印花税 ${cny(preview.stamp)} · 汇兑 ${cny(preview.fx)}`:''
    $('#estimate').innerHTML=legend(this.buy?'可用资金':'可卖数量',cap)+
      (this.buy?legend('预计可买',amount(a,limit,true)):legend('持仓均价',own?.qty?px(a,own.localCost/own.qty):'—'))+
      (a.cn?'':legend('美元兑人民币',n(rate,4)))+
      legend('预计费用 '+ib('cost','info','费用明细','quiet',14),fee,feeTip)+
      legend(this.buy?'预计支出':'预计到账',est)
    const message=$('#tradeMsg'),b=$('.submit-order')
    let error=''
    try{e.preview(this.raw())}catch(err){error=err.message}
    if(!this.buy&&!this.available)error=own?.qty?'持仓已挂卖单，可在委托中撤销':'还没有该标的的持仓'
    if(!e.trading)error=''
    b.disabled=!e.trading||!!error
    b.textContent=e.trading?(kind==='guard'?'设置止盈止损':SIDE_NAMES[this.side]+' '+a.name):'本局已结算'
    message.textContent=error
    message.hidden=!error
    const hint={
      market:'按下个交易日开盘价撮合。跳空超出预算时，自动减少买入数量。',
      limit:this.buy?'触及限价时按限价或更低价格买入。':'触及限价时按限价或更高价格卖出。',
      stop:this.buy?'价格涨到触发价时转为市价买入，实际成交价可能更高。':'价格跌到触发价时转为市价卖出，实际成交价可能更低。',
      guard:'可留空一项。任一边触发后另一边失效，同日均触及且顺序不明时按止损处理。'
    }
    $('#executionHint').textContent=!e.trading?'可在组合分析中查看本局成绩。':kind==='market'&&!this.buy?'按下个交易日开盘价撮合。'+(a.area==='us'?'卖出款结算后才可再用。':''):hint[kind]
    const pos=$('.this-position')
    if(e.trading&&own?.qty){
      const floating=e.value(a.id)-own.cost
      pos.innerHTML=`<div class="between"><span>${a.name}持仓</span><strong>${amount(a,own.qty,true)}</strong></div>
        <div class="between"><span>浮动盈亏</span><b class="num ${floating>0?'pos':floating<0?'neg':''}">${cny(floating,true)}</b></div>`
    }else if(e.trading){
      pos.innerHTML=`<div class="ticket-rule">${icon('info',15)}
        <span>${a.star?'科创板每笔至少 200 股，之后可按 1 股递增。':a.cnFund?'场内 ETF 每手 100 份，价格精确到 0.001 元。':a.cn?'A 股每手 100 股，零股可一次卖清。':a.coin?'现货交易，最小数量 0.000001 枚，单笔至少 ¥10。':'美股按 1 股交易，成交时自动换汇。'}</span></div>`
    }else pos.innerHTML=btn('report','查看本局报告','secondary full-width')
  }
  submit(){
    if(!this.e.trading)return
    this.desk.pause()
    try{
      const order=this.e.place(this.raw())
      this.portion=0
      this.app.sfx('accept')
      this.desk.ledger.tab='orders'
      this.desk.ticketChanged()
      this.app.toast(`${this.a.name} · ${SIDE_NAMES[order.side]} ${amount(this.a,order.qty,true)} 已挂单，点「下一天」推进撮合`)
      if(!this.buy)$('#quantity').value=this.available?String(this.limit):''
      this.update()
    }catch(err){this.app.toast(err.message,'warn')}
  }
  action(action,d){
    const a=this.a
    switch(action) {
      case 'side':if(d.side!==this.side)this.reset(d.side);break
      case 'kind':
        if(this.kind===d.kind)break
        this.reset(this.side,d.kind,this.quantity||null);break
      case 'portion':{
        const qty=this.portionQty(+d.part)
        if(!qty){
          this.app.toast(this.buy?'这部分资金不足最小买入量':'这部分持仓不足最小卖出量，可选择全仓','warn')
          break
        }
        $('#quantity').value=String(qty)
        this.portion=+d.part
        this.update();break
      }
      case 'reduce':this.adjustQty(-1);break
      case 'increase':this.adjustQty(1);break
      case 'tif':
        this.tif=d.tif
        selectOn(this.root,'[data-tif]','tif',this.tif)
        this.update();break
      case 'submit':this.submit();break
      case 'plan':case 'alert':this.setting(action);break
      case 'cost':this.app.help('cost');break
      default:return false
    }
    this.desk.pause()
    return true
  }
  setting(kind){
    const {app,desk,a,e}=this
    if(!e.trading)return
    const plan=kind==='plan',ref=this.ref
    const example=plan?Math.max(1000,Math.ceil(a.min*ref*e.rate(a.id)*1.03/1000)*1000):tick(ref*1.05,a)
    const body=`<div class="form-dialog">
      <div class="dialog-quote"><strong>${a.name} <small>${a.id}</small></strong><b class="num">${px(a,ref)}</b></div>
      <label>${plan?'每期金额':'提醒价格'}<div class="box-input">
        <input id="settingValue" inputmode="decimal" maxlength="20" value="${example}"><span>${plan||a.cn?'元':'美元'}</span></div></label>
      ${plan?`<div class="between">投入周期<select id="cycle" aria-label="投入周期"><option value="week">每周一次</option><option value="month">每月一次</option></select></div>`:
        `<div class="chips">${[-10,-5,5,10].map(x=>btn('level',pct(x/100,true,0),'chip',`data-delta="${x}"`)).join('')}</div>`}
      <p>${plan?'首期从明天起算，遇休市顺延。按开盘价在预算内尽量买入，不预先冻结资金。余额不足或不足最小交易量时跳过。':'向上或向下触碰目标价时暂停播放，提醒一次。可在委托栏取消。'}</p>
    </div>`
    app.modal({title:plan?'定投计划':'价格提醒',body,ok:plan?'建立定投':'设置提醒',
      action:(act,b)=>{
        if(act==='level')$('#settingValue').value=priceInput(a,ref*(1+Number(b.dataset.delta)/100))
        if(act==='ok'){
          const v=parse($('#settingValue').value)
          if(plan)e.addPlan(a.id,v,$('#cycle').value)
          else e.addAlert(a.id,v)
          app.close()
          desk.ledger.tab='orders'
          desk.ticketChanged()
          app.toast(plan?'定投计划已建立':'价格提醒已设置')
        }
      }
    })
  }
}
