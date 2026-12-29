import {clamp,isoDay,cnDate,weekName} from './universe.mjs'
import {$,btn,ib,icon,n,px,pct,tone,compact,amount,decimal,setOn,selectOn} from './ui.mjs'
import {PERIODS,seriesAt,averageColors,averageSpans} from './series.mjs'

const MUTE='#8ea1b9',HAIR='#1c2b40',GOLD='#f6c47a',WHITE='#e1ecf9',MINT='#4cd5c9',BLUE='#84bafb'
const font=(size,bold=false)=>(bold?'600 ':'')+size+'px "Segoe UI",Arial,"Microsoft YaHei",sans-serif'
export function line(ctx,x1,y1,x2,y2,stroke,dash=[],w=1){
  ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=stroke;ctx.lineWidth=w
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([])
}
export function box(ctx,x,y,w,h,color,r=3){
  ctx.fillStyle=color
  ctx.beginPath()
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,r)
  else ctx.rect(x,y,w,h)
  ctx.fill()
}
export function label(g,text,x,y,color,align='left',size=11,bold=false) {
  g.font=font(size,bold)
  g.textBaseline='middle';g.textAlign=align;g.fillStyle=color
  g.fillText(text,x,y)
}
export function fit(canvas) {
  const {width,height}=canvas.getBoundingClientRect()
  const w=Math.round(width),h=Math.round(height)
  if(w<5||h<5)return null
  const ratio=clamp(window.devicePixelRatio||1,1,3)
  const newW=Math.floor(w*ratio),newH=Math.floor(h*ratio)
  if(canvas.width!==newW||canvas.height!==newH){
    canvas.width=newW;canvas.height=newH
  }
  const g=canvas.getContext('2d')
  g.setTransform(newW/w,0,0,newH/h,0,0)
  g.clearRect(0,0,w,h)
  return {w,h,g}
}
export function poly(g,data,x,y,field,color,weight=1.3,fill='',dash=[]){
  let drawing=false,start,last
  g.beginPath();g.strokeStyle=color;g.lineJoin='round';g.lineWidth=weight;g.setLineDash(dash)
  for(let i=0;i<data.length;i++){
    const v=field(data[i],i)
    if(v==null||!Number.isFinite(v))continue
    if(!drawing) {g.moveTo(x(i),y(v));start=i;drawing=true}
    else g.lineTo(x(i),y(v))
    last=i
  }
  if(!drawing){g.setLineDash([]);return}
  g.stroke();g.setLineDash([])
  if(fill) {
    g.lineTo(x(last),fill.end);g.lineTo(x(start),fill.end)
    g.fillStyle=fill.color;g.closePath();g.fill()
  }
}
const shortDate=(t,period)=>period==='m'?isoDay(t).slice(0,7):isoDay(t).slice(5)
const dateStr=b=>b.t===b.from?cnDate(b.t)+' '+weekName(b.t):cnDate(b.from)+' — '+cnDate(b.t)
const colorOf=(p,v)=>v>0?p.up:v<0?p.down:MUTE
export function palettes(){
  const css=getComputedStyle(document.documentElement)
  return {up:css.getPropertyValue('--pos').trim(),down:css.getPropertyValue('--neg').trim()}
}
export function chartHTML(){
  return `<div class="quote-top" id="quoteTop"></div>
  <div class="chart-toolbar">
    <div class="plot-controls">${Object.entries(PERIODS).map(([k,v])=>btn('period',v,'',`data-period="${k}"`)).join('')}${ib('line','trend','切换收盘折线 / K 线','line-btn',17)}</div>
    <div class="chart-options">
      ${btn('adjust','前复权','adjust-btn','title="调整历史价格以消除已发生的分红、拆股断点"')}
      ${btn('ma','MA','ma-btn','title="5、10、20 周期均线"')}
      <label class="select-small"><select id="indicator" aria-label="副图指标"><option value="volume">成交量</option><option value="macd">MACD</option><option value="rsi">RSI</option></select>${icon('down',12)}</label>
      ${ib('expand','expand','放大图表','',17)}
    </div>
  </div>
  <div class="plot-area">
    <canvas id="ohlc" aria-label="历史价格与成交量图，可滑动查看过去、滚轮缩放"></canvas>
    <div class="plot-float" hidden></div>
    <div class="plot-zoom">${ib('out','minus','缩小时间轴','',15)+ib('in','plus','放大时间轴','',15)+ib('latest','target','回到最新','',15)}</div>
    <button data-do="latest" class="plot-back" hidden>最新 ${icon('right',12)}</button>
  </div>
  <div class="phone-trade">${btn('mobile-buy','买入','trade-buy')+btn('mobile-sell','卖出','trade-sell')}</div>`
}

export class PriceChart {
  constructor(desk,view) {
    this.desk=desk
    this.app=desk.app
    this.e=desk.e
    this.prefs=this.app.vault.prefs
    this.canvas=$('#ohlc')
    this.popup=$('.plot-float')
    this.canvas.parentElement.addEventListener('dblclick',e=>{if(e.target===this.canvas)this.reset()})
    this.pointers=new Map()
    this.period=Object.hasOwn(PERIODS,view?.period)?view.period:'d'
    this.count=0
    this.offset=0
    this.hover=null
    this.observer=new ResizeObserver(()=>this.draw())
    this.observer.observe(this.canvas)
    this.canvas.addEventListener('pointermove',e=>this.pointerMove(e))
    this.canvas.addEventListener('pointerdown',e=>this.pointerDown(e))
    this.canvas.addEventListener('pointerleave',()=>{if(!this.pointers.size)this.inspect(null)})
    this.canvas.addEventListener('pointerup',e=>this.pointerUp(e))
    this.canvas.addEventListener('pointercancel',e=>this.pointerUp(e))
    this.canvas.addEventListener('wheel',e=>{
      e.preventDefault()
      if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){
        this.offset=clamp(this.offset-Math.sign(e.deltaX)*Math.ceil(Math.abs(e.deltaX)/12),0,this.maxOffset)
        this.inspect(null);return
      }
      this.zoom(e.deltaY<0 ? .8 : 1.25,this.point(e).x)
    },{passive:false})
    $('#indicator').onchange=ev=>{
      this.prefs.lower=ev.target.value
      this.app.settings()
      this.draw()
    }
  }
  get maxOffset(){return Math.max(0,this.rows.length-this.seen)}
  get seen(){return Math.min(this.rows.length,this.level)}
  get level(){return this.count||clamp(Math.round(this.canvas.clientWidth/(this.period==='d'?8.4:10.5)),30,135)}
  get maximum(){return Math.max(14,Math.min(this.rows.length,520))}
  point(e){
    const box=this.canvas.getBoundingClientRect()
    return {x:e.clientX-box.left,y:e.clientY-box.top}
  }
  pointerDown(e){
    if(!this.geo||e.button!==0)return
    const point=this.point(e)
    this.canvas.setPointerCapture(e.pointerId)
    this.pointers.set(e.pointerId,point)
    this.drag={point,origin:this.offset,locked:false}
    if(this.pointers.size===2){
      const [a,b]=[...this.pointers.values()]
      this.pinch={span:Math.max(15,Math.hypot(a.x-b.x,a.y-b.y)),start:this.level}
    }
    this.inspect(point)
  }
  pointerMove(e){
    if(!this.geo)return
    const p=this.point(e)
    if(!this.pointers.has(e.pointerId)){if(e.pointerType==='mouse')this.inspect(p);return}
    this.pointers.set(e.pointerId,p)
    if(this.pinch){
      const [a,b]=[...this.pointers.values()]
      if(!b)return
      const span=Math.max(15,Math.hypot(a.x-b.x,a.y-b.y))
      this.count=clamp(Math.round(this.pinch.start*this.pinch.span/span),12,this.maximum)
      this.inspect(null);return
    }
    if(!this.drag)return
    const dx=p.x-this.drag.point.x
    if(!this.drag.locked&&Math.abs(dx)>6&&this.maxOffset>0)this.drag.locked=true
    if(this.drag.locked){
      this.offset=clamp(this.drag.origin+Math.round(dx/this.geo.step),0,this.maxOffset)
      this.inspect(null)
    }else this.inspect(p)
  }
  pointerUp(e){
    this.pointers.delete(e.pointerId)
    if(this.pointers.size)return
    if(e.type==='pointercancel'||this.pinch||this.drag?.locked)this.inspect(null)
    this.pinch=this.drag=null
    if(e.pointerType==='touch'){
      clearTimeout(this.forget)
      this.forget=setTimeout(()=>this.inspect(null),3400)
    }
  }
  inspect(p){
    this.hover=p
    if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw()})
  }
  zoom(factor,x){
    if(!this.geo)return
    const old=this.seen
    const pivot=x===undefined?1:clamp((x-this.geo.left)/this.geo.width,0,1)
    this.count=clamp(Math.round(old*factor),12,this.maximum)
    this.offset=clamp(this.offset+Math.round((old-this.seen)*(1-pivot)),0,this.maxOffset)
    this.hover=null
    this.draw()
  }
  reset(){this.offset=this.count=0;this.hover=null;this.draw()}
  action(action,data){
    switch(action){
      case 'out':this.zoom(1.25);break
      case 'in':this.zoom(.8);break
      case 'latest':this.reset();break
      case 'period':
        this.period=data.period
        this.offset=this.count=0
        this.refresh(true);this.desk.saveSoon();break
      case 'line':this.prefs.chart=this.prefs.chart==='candle'?'line':'candle';break
      case 'ma':this.prefs.ma=!this.prefs.ma;break
      case 'adjust':this.prefs.adjust=!this.prefs.adjust;this.refresh(true);break
      case 'expand':this.desk.expand();this.hover=null;break
      default:return false
    }
    this.app.settings()
    this.controls()
    this.draw()
    return true
  }
  controls(){
    selectOn(this.desk.root,'[data-period]','period',this.period)
    const p=this.prefs
    setOn($('.line-btn'),p.chart==='line')
    setOn($('.ma-btn'),p.ma)
    setOn($('.adjust-btn'),p.adjust)
    $('.adjust-btn').textContent=p.adjust?'前复权':'原始价'
    $('#indicator').value=p.lower
    const large=this.desk.root.classList.contains('large-chart')
    const b=$('[data-do=expand]')
    b.title=large?'还原图表':'放大图表'
    b.setAttribute('aria-label',b.title)
    b.innerHTML=icon(large?'contract':'expand',17)
  }
  refresh(force=false){
    const a=this.desk.asset
    const key=a.id+'|'+this.e.day+'|'+this.period+'|'+this.prefs.adjust
    if(key!==this.key||force){
      let old=this.rows?.length||0
      if(a.id!==this.a?.id){this.offset=this.count=0;old=0}
      this.key=key;this.a=a;this.hover=null
      this.rows=seriesAt(this.e.m,a.id,this.e.day,this.period,this.prefs.adjust,this.e.s.logs)
      if(this.offset&&this.rows.length>old&&!force)this.offset+=this.rows.length-old
      this.controls()
    }
    this.draw()
  }
  destroy(){
    cancelAnimationFrame(this.frame)
    clearTimeout(this.forget)
    this.observer.disconnect()
  }
  draw(){
    if(!this.rows?.length)return
    const dims=fit(this.canvas)
    if(!dims)return
    const {w,h,g}=dims,theme=palettes()
    const tiny=w<490
    const a=this.a, p=this.prefs,rows=this.rows
    this.offset=clamp(this.offset,0,this.maxOffset)
    const lastIndex=rows.length-this.offset
    const startIndex=Math.max(0,lastIndex-this.seen)
    const view=rows.slice(startIndex,lastIndex)
    const latest=view.at(-1)
    const top=28,bottom=h-24
    const lowerH=clamp(Math.round(h*.19),36,h>430?135:90)
    const base=bottom-lowerH-19
    const subY=base+19
    const dp=decimal(a,latest.c)
    g.font=font(11)
    const right=w-Math.max(57,Math.ceil(g.measureText(n(latest.c,dp)).width)+22)
    const left=tiny?8:13
    const width=right-left
    const count=Math.max(view.length,12),step=width/count
    const startPad=count-view.length
    const x=i=>left+step*(i+.5+startPad)
    this.geo={step,width,left}
    let high=-Infinity,low=Infinity,ihi=0,ilo=0,ymax=-Infinity,ymin=Infinity
    let maxVol=0,maxMacd=.00000005
    for(let i=0;i<view.length;i++){
      const b=view[i]
      if(b.h>high){high=b.h;ihi=i}
      if(b.l<low){low=b.l;ilo=i}
      if(p.ma)for(const v of b.ma)if(v!==null){ymax=Math.max(ymax,v);ymin=Math.min(ymin,v)}
      maxVol=Math.max(maxVol,b.v)
      maxMacd=Math.max(maxMacd,Math.abs(b.dif),Math.abs(b.dea),Math.abs(b.hist))
    }
    ymax=Math.max(high,ymax);ymin=Math.min(low,ymin)
    const margin=Math.max(ymax-ymin,ymax*.004,10**-dp*4)
    const max=ymax+margin*.105
    const min=Math.max(0,ymin-margin*.105)
    const y=v=>base-(v-min)/(max-min)*(base-top)
    const indexFor=x=>clamp(Math.floor((x-left)/step)-startPad,0,view.length-1)
    const active=this.hover&&this.hover.x>=left&&this.hover.x<=right&&this.hover.y>=0&&this.hover.y<bottom
    const idx=active?indexFor(this.hover.x):view.length-1
    const current=view[idx]
    const lastY=y(latest.c)
    const ticks=clamp(Math.round((base-top)/48),2,8)
    const textRight=w-7
    const sw=clamp(step*.66,.85,17)
    const axis=clamp(Math.floor(width/(this.period==='m'?86:77)),2,12)
    for(let i=0;i<=ticks;i++) {
      const val=max-(max-min)*i/ticks
      const level=y(val)
      line(g,left,Math.floor(level)+.5,right,Math.floor(level)+.5,HAIR)
      if(Math.abs(level-lastY)>14)label(g,n(val,dp),textRight,level,MUTE,'right')
    }
    line(g,right+.5,top,right+.5,bottom,HAIR)
    line(g,left,bottom+.5,right,bottom+.5,HAIR)
    let prevX=-100
    for(let i=0;i<=axis;i++){
      const j=Math.round(i*(view.length-1)/axis),bar=view[j],pos=x(j)
      if(pos-prevX<48)continue
      prevX=pos
      const text=(i===0||this.period==='m'||(view.length>270&&this.period!=='d'))?isoDay(bar.t).slice(0,7):shortDate(bar.t,this.period)
      line(g,Math.floor(pos)+.5,top,Math.floor(pos)+.5,bottom,HAIR,[3,5])
      label(g,text,clamp(pos,31,right-10),h-11,MUTE,'center')
    }
    // The divider indicates the first post-start observation (including the projected region).
    const began=view.findIndex(b=>b.t>this.e.cfg.start)
    if(began>0){
      const xx=x(began)-step*.5
      line(g,xx,top,xx,bottom,'#88b6f065',[4,4])
      if(xx>left+34 && xx<right-36)label(g,this.e.m.sim?'模拟起点':'开局',xx,top+9,'#88b6f0b5','center',10)
    }
    g.save()
    g.beginPath();g.rect(left,top-1,width,base-top+2);g.clip()
    if(p.chart==='line'){
      const gradient=g.createLinearGradient(0,top,0,base)
      gradient.addColorStop(0,'#76b9fc46');gradient.addColorStop(1,'#76b9fc00')
      poly(g,view,x,y,b=>b.c,BLUE,1.9,{end:base,color:gradient})
      g.fillStyle=BLUE;g.beginPath();g.arc(x(view.length-1),lastY,2.7,0,Math.PI*2);g.fill()
    }else{
      for(let i=0;i<view.length;i++){
        const b=view[i],xx=x(i),color=b.c>=b.o?theme.up:theme.down
        line(g,xx,y(b.h),xx,y(b.l),color,[],Math.min(1.1,sw))
        g.fillStyle=color
        const height=Math.abs(y(b.c)-y(b.o))
        g.fillRect(xx-sw/2,Math.min(y(b.c),y(b.o)),sw,Math.max(1.25,height))
      }
    }
    if(p.ma)for(let j=0;j<3;j++)poly(g,view,x,y,b=>b.ma[j],averageColors[j],1.25)
    if(p.markers)this.drawLevels(g,left,right,top,base,y,dp,theme)
    this.markExtremes(g,view,ihi,ilo,x,y,dp,left,right,top,base)
    g.restore()
    if(p.markers) {
      for(let i=0;i<view.length;i++){
        const b=view[i]
        if(b.actions.length){
          const xx=x(i)
          box(g,xx-2,base-4,4,4,GOLD,1)
        }
        if(!b.fills.length)continue
        const buy=b.fills.some(f=>f.side==='buy'),sell=b.fills.some(f=>f.side==='sell')
        for(const side of [true,false]){
          if(side?!buy:!sell)continue
          const xx=x(i),yy=clamp((side?y(b.l)+14:y(b.h)-14),top+3,base-2)
          const color=side?theme.up:theme.down
          box(g,xx-7,yy-7,14,14,color,5)
          label(g,side?'B':'S',xx,yy,'#071423','center',10,true)
        }
      }
    }
    const lastColor=colorOf(theme,latest.change)
    line(g,left,lastY,right,lastY,lastColor+'8f',[4,4])
    box(g,right+2,lastY-9,w-right-5,18,lastColor,3)
    label(g,n(latest.c,dp),textRight,lastY,'#071421','right',11,true)
    const renderInfo=(g,list,yy)=>{
      let xx=left
      for(const [s,c]of list){
        const size=tiny?10.5:11.5
        g.font=font(size)
        const width=g.measureText(s).width
        if(xx+width>w-(yy<20?88:5))break
        label(g,s,xx,yy,c,'left',size)
        xx+=width+(tiny?9:14)
      }
    }
    const ma=averageSpans.map((v,k)=>['MA'+v+' '+(current.ma[k]==null?'—':n(current.ma[k],dp)),averageColors[k]])
    renderInfo(g,p.ma?ma:[[p.chart==='line'?'收盘价':'开高低收',MUTE],[px(a,current.c),colorOf(theme,current.change)],[pct(current.change),colorOf(theme,current.change)]],12)
    if(p.lower==='volume'){
      const yv=v=>bottom-v/Math.max(1,maxVol)*(bottom-subY-1)
      renderInfo(g,[[a.coin?'成交额 USD':'成交量',MUTE],[compact(current.v)+(a.coin?'':' '+a.unit),WHITE]],base+10)
      for(let i=0;i<view.length;i++){
        const b=view[i],pos=yv(b.v)
        g.fillStyle=(b.c>=b.o?theme.up:theme.down)+'9f'
        g.fillRect(x(i)-sw/2,pos,sw,Math.max(1,bottom-pos))
      }
      label(g,compact(maxVol),textRight,subY+3,MUTE,'right',10)
      label(g,'0',textRight,bottom-3,MUTE,'right',10)
    }else if(p.lower==='macd'){
      const middle=(subY+bottom)/2,ym=v=>middle-v/maxMacd*(bottom-subY)/2
      renderInfo(g,[['MACD',MUTE],['DIF '+n(current.dif,dp),GOLD],['DEA '+n(current.dea,dp),BLUE],['柱 '+n(current.hist,dp),colorOf(theme,current.hist)]],base+10)
      line(g,left,middle,right,middle,'#43516a')
      for(let i=0;i<view.length;i++){
        const v=view[i].hist
        g.fillStyle=colorOf(theme,v)+'b5'
        g.fillRect(x(i)-sw/2,middle,sw,ym(v)-middle)
      }
      poly(g,view,x,ym,b=>b.dif,GOLD);poly(g,view,x,ym,b=>b.dea,BLUE)
      label(g,'0',textRight,middle,MUTE,'right')
    }else{
      const yr=v=>bottom-v/100*(bottom-subY)
      renderInfo(g,[['RSI 14',MUTE],[n(current.rsi),averageColors[2]]],base+10)
      for (const v of [30,70]){
        line(g,left,yr(v),right,yr(v),'#40506b',[4,5])
        label(g,''+v,textRight,yr(v),MUTE,'right')
      }
      poly(g,view,x,yr,b=>b.rsi,averageColors[2],1.5)
    }
    $('.plot-back').hidden=!this.offset
    this.popup.hidden=!active
    if(active) {
      const xx=x(idx),yy=clamp(this.hover.y,top,bottom)
      line(g,xx,top,xx,bottom,'#9fb4cff0',[3,3])
      line(g,left,yy,right,yy,'#9fb4cfe0',[3,3])
      if(yy<=base){
        box(g,right+1,yy-9,w-right-3,18,'#d0dff3')
        label(g,n(max-(yy-top)/(base-top)*(max-min),dp),textRight,yy,'#132134','right',11,true)
      }
      const xt=clamp(xx,44,right-5)
      box(g,xt-41,h-21,82,18,'#c3d4e9')
      label(g,isoDay(current.t),xt,h-12,'#0a1525','center',11,true)
      this.tooltip(current,xx>width*.51,w-right)
    }
  }
  markExtremes(g,data,hi,lo,x,y,dp,left,right,top,base){
    for(const [i,isHigh]of [[hi,true],[lo,false]]) {
      const price=isHigh?data[i].h:data[i].l
      const xx=x(i),yy=y(price)
      const dir=xx>(left+right)/2?-1:1,oy=clamp(yy+(isHigh?-9:9),top+5,base-6)
      line(g,xx,yy,xx+dir*8,oy,'#b2c4dc99')
      line(g,xx+dir*8,oy,xx+dir*16,oy,'#b2c4dc99')
      label(g,n(price,dp),xx+dir*19,oy,'#c0cee2',dir===1?'left':'right',10)
    }
  }
  drawLevels(g,left,right,top,base,y,dp,theme){
    const e=this.e,code=this.a.id
    const levels=[]
    for(const o of e.s.orders)if(o.code===code&&o.kind!=='market'){
      if(o.kind==='guard'){
        if(o.take)levels.push([o.take,'止盈',theme.up])
        if(o.loss)levels.push([o.loss,'止损',theme.down])
      }else levels.push([o.price,o.side==='sell'?'卖单':'买单',GOLD])
    }
    for(const x of e.s.alerts)if(x.code===code)levels.push([x.price,'提醒',MINT])
    const pos=e.s.positions[code]
    if(pos?.qty)levels.push([pos.localCost/pos.qty,'均价',BLUE])
    for(const [v,name,c]of levels){
      const yy=y(v)
      if(yy<=top||yy>=base)continue
      line(g,left,yy,right,yy,c+'ac',[2,4])
      const t=name+' '+n(v,dp)
      g.font=font(10)
      const w=g.measureText(t).width+10
      box(g,left,yy-8,w,16,'#101b2cf5')
      label(g,t,left+5,yy,c,'left',10)
    }
  }
  tooltip(bar,left,gutter){
    const a=this.a,el=this.popup
    const rows=[['开',bar.o],['高',bar.h],['低',bar.l],['收',bar.c]]
    el.innerHTML=`<b>${dateStr(bar)}</b>
      ${rows.map(([key,v])=>`<div><span>${key}</span><strong class="num ${tone(v-bar.ref)}">${px(a,v)}</strong></div>`).join('')}
      <div><span>涨跌</span><strong class="num ${tone(bar.change)}">${pct(bar.change)}</strong></div>
      <div><span>${a.coin?'成交额':'成交量'}</span><strong class="num">${a.coin?'$':''}${compact(bar.v)}${a.coin?'':' '+a.unit}</strong></div>
      ${bar.fills.slice(-3).map(f=>`<div class="gold">${f.side==='buy'?'买':'卖'} ${amount(a,f.qty)} × ${px(a,f.px)}</div>`).join('')}
      ${bar.actions.map(b=>`<div class="gold">${b.div?'每'+a.unit+'派 '+a.sign+n(b.div,5,true):''} ${b.split!==1?'份额 ×'+b.split:''}${b.rights?'配股价 '+px(a,b.subscription):''}</div>`).join('')}`
    el.style.left=left?'12px':'auto'
    el.style.right=left?'auto':gutter+3+'px'
  }
}
