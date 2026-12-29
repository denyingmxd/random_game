import {bulletins} from './bulletins.mjs'
import {calibrate} from './calibration.mjs'
import {ASSETS, KEYS, dayOf, isoDay, weekday, cnBand, clamp, tick} from './universe.mjs'

// Date labels are exchange-local calendar dates, stored as consecutive UTC integers.
export function atOrBefore(rows, day) {
  let lo=0, hi=rows.length
  if (hi && rows[hi-1].t<=day) return hi-1
  while(lo<hi) {
    const m=(lo+hi)>>>1
    if(rows[m].t<=day) lo=m+1
    else hi=m
  }
  return lo-1
}
function pushBar(rows,t,o,h,l,c,v,div=0,split=1,rights=0,subscription=0) {
  const prev=rows[rows.length-1]
  // A reference level excluding detached cash and shares, but no future adjustments.
  // Pre-2020 rights offerings are chart-only and use the subscription price.
  const ref=prev ? (prev.c-div+rights*subscription)/(split+rights) : o
  const adj=prev ? prev.adj*prev.c/ref : 1
  const tr=prev ? prev.tr*(c*(split+rights)+div-rights*subscription)/prev.c : 1
  rows.push({t,o,h,l,c,v,div,split,ref,adj,tr,change:c/ref-1})
  if(rights)Object.assign(rows.at(-1),{rights,subscription})
}
export function decodeTape(json) {
  if(json.version!==1) throw Error('行情版本不匹配')
  const days={cn:new Set(),us:new Set(),coin:new Set()}
  const bars=Object.create(null)
  for(const s of ASSETS) {
    const [area,k,data]=json.series[s.id]
    if(area!==s.area || !data.length) throw Error('缺少行情 '+s.id)
    const seq=bars[s.id]=[]
    for (const [t,o,h,l,c,v,div,split,rights,subscription] of data) {
      days[area].add(t)
      pushBar(seq,t,o/k,h/k,l/k,c/k,v,div,split,rights,subscription)
      if(s.star && seq.length<=5 && seq[0].t>json.start)seq.at(-1).noBand=true
    }
  }
  const fx=json.fx.map(([t,c])=>({t,c}))
  return {first:json.start,last:json.end,days,bars,fx}
}

const holidays = {cn:new Set(),us:new Set()}
function addHoliday(area,year,dates){
  for(const block of dates.split(' ')){
    const [start,end=start]=block.split('~')
    for(let d=dayOf(year+'-'+start);d<=dayOf(year+'-'+end);d++) holidays[area].add(d)
  }
}
addHoliday('cn',2027,'01-01 02-05~02-13 04-03~04-05 05-01~05-05 06-09 09-15 10-01~10-07')
addHoliday('us',2027,'01-01 01-18 02-15 03-26 05-31 06-18 07-05 09-06 11-25 12-24')
addHoliday('us',2028,'01-17 02-21 04-14 05-29 06-19 07-04 09-04 11-23 12-25')
addHoliday('us',2029,'01-01 01-15 02-19 03-30 05-28 06-19 07-04 09-03 11-22 12-25')
// The later mainland calendar is an explicit approximation, not an exchange announcement.
const lunarNewYear={2028:'01-26',2029:'02-13',2030:'02-03',2031:'01-23',2032:'02-11',2033:'01-31'}
export function projectionSession(area,t) {
  if(area==='coin')return true
  if(weekday(t)===6||!weekday(t))return false
  const label=isoDay(t),year=Number(label.slice(0,4)),md=label.slice(5)
  if (holidays[area].has(t)) return false
  if (area==='cn' && year>2027) {
    const spring=dayOf(year+'-'+(lunarNewYear[year]||'02-01'))
    if ((t>=spring-1&&t<=spring+5) || md==='01-01' || md==='04-05' ||
      (md>='05-01' && md<='05-03') || (md>='10-01' && md<='10-07'))return false
  }
  if (area==='us' && year>2029) {
    if (['01-01','06-19','07-04','12-25'].includes(md)) return false
    const n=Number(md.slice(3))
    if(weekday(t)===1 && (((md.startsWith('01-')||md.startsWith('02-')) && n>=15&&n<=21) ||
      (md.startsWith('05-')&&n>=25)||(md.startsWith('09-')&&n<=7))) return false
    if(weekday(t)===4 && md.startsWith('11-') && n>=22 && n<=28) return false
  }
  return true
}
const roundFX=n=>Math.round(n*1e6)/1e6

function dailyRandom(seed,day) {
  let x=(seed ^ Math.imul(day,0x45d9f3b))>>>0
  const u=()=>{
    x=(x+0x6d2b79f5)>>>0
    let y=Math.imul(x^(x>>>15),1|x)
    y^=y+Math.imul(y^(y>>>7),61|y)
    return ((y^(y>>>14))>>>0)/4294967296
  }
  const normal=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u())
  return {u,normal,choose:items=>items[Math.floor(u()*items.length)]}
}
const ECONOMY=[
  ['global','通胀降温，风险偏好回升','几家主要经济体的通胀读数低于预期，市场重新评估利率路径。',1.25],
  ['global','融资成本意外上升','长期利率快速上行，资金从高估值板块撤出。',-1.5],
  ['global','信贷市场承压','银行收紧授信，多类风险资产同时遭遇抛售。',-2.2],
  ['global','全球制造业订单扩张','出口订单好于预期，工业与科技板块交易活跃。',1.0],
  ['cn','稳增长措施落地','多地项目启动，A 股资金情绪回暖。',1.3],
  ['cn','消费数据不及预期','投资者下调盈利假设，内需板块出现分歧。',-1.2],
  ['us','降息预期升温','新增岗位增速放缓，美股资金重新流向成长股。',1.35],
  ['us','财报季指引转弱','多家公司下调下季度的收入预期，美股波动加大。',-1.55],
  ['coin','链上清算连锁发生','杠杆仓位集中平仓，现货市场也受到影响。',-2.75],
  ['coin','数字资产基金流入增加','连续一周资金净流入，部分币种成交额明显放大。',2.05],
  ['chip','算力采购提前','多家云厂商宣布扩大基础设施预算，芯片板块交易升温。',2.05],
  ['chip','库存周期反转','部分存储器报价回落，芯片厂商下调出货预期。',-1.95],
  ['ev','车企新一轮降价','多款车型同步降价，市场关注毛利率压力。',-1.75],
  ['energy','能源供给扰动','关键运输航线临时停运，能源价格快速走高。',1.7],
  ['biz','银行拨备增加','市场重新评估贷款质量，金融板块波动放大。',-1.35],
  ['tech','终端需求迎来复苏','电子产品换机周期提前，上游供应链预期转强。',1.55],
  ['food','假期消费超出预期','客流和客单价双双回升，消费类股票受到关注。',1.4],
  ['health','医药研发取得进展','一项新疗法达到试验终点，医药板块关注度提升。',1.65],
  ['net','平台合规支出上升','多家互联网企业增加合规预算，投资者担心利润率下降。',-1.65],
  ['materials','工业原材料价格上行','矿区运力短缺，现货升水扩大。',1.85]
]
const IDIO=[
  ['新订单超出预期','公司获得一笔长期合同，市场重新评估增长空间。',2.45],
  ['核心产品推迟发布','供应链变动影响交付节奏，股价波动加剧。',-2.6],
  ['业绩好于预期','最新业绩显示利润率改善，交投明显升温。',2.25],
  ['下调全年指引','管理层在业绩会上调低了全年销售预期。',-2.7],
  ['宣布股份回购','董事会公布新的回购计划，短期交易活跃。',1.85]
]


export class Market {
  constructor(tape,config){
    const sim=config.mode==='future'
    this.source=tape
    this.config=config
    this.sim=sim
    this.universe=ASSETS.filter(s=>config.areas.includes(s.area))
    this.rows=sim?Object.fromEntries(ASSETS.map(s=>[s.id,tape.bars[s.id].slice()])):tape.bars
    this.rates=sim?tape.fx.slice():tape.fx
    this.cursor=sim?config.start:tape.last
    this.news=sim?{}:bulletins(config)
    if(sim){
      this.model=calibrate(tape)
      // Calibration is shared read-only, stress is local to this playthrough.
      this.params=Object.fromEntries(ASSETS.map(s=>[s.id,{...this.model.params[s.id],stress:1}]))
      this.factors={trend:0,left:0,heat:1}
    }
  }
  open(area,d){
    if(this.sim && d>this.config.start) return projectionSession(area,d)
    return this.source.days[area].has(d)
  }
  session(d){return this.config.areas.some(key=>this.open(key,d))}
  fx(d){
    return this.rates[Math.max(0,atOrBefore(this.rates,d))].c
  }
  rate(asset,d){return asset.cn?1:this.fx(d)}
  quote(id,d){const a=this.rows[id];return a[atOrBefore(a,d)]}
  active(d){return this.universe.filter(s=>this.quote(s.id,d))}
  to(d){
    if(!this.sim)return
    while(this.cursor<d)this.simulate(++this.cursor)
  }
  simulate(d){
    const {seed,scene}=this.config
    const {u,normal,choose}=dailyRandom(seed,d)
    const f=this.factors
    if (--f.left<=0){
      f.trend=choose([-.0014,-.0006,0,.00035,.0008,.0015])
      f.left=22+Math.floor(u()*69)
    }
    const mood=scene==='bull' ? .00071:scene==='bear'?-.00075:.00018
    const intensity=scene==='storm'?1.55:1
    const trading=Object.fromEntries(KEYS.map(area=>[area,this.open(area,d)]))
    // A scenario fixes a global market. Enabling another exchange only
    // changes what can be traded and which event headlines are displayed.
    const relevant=ASSETS.filter(a=>trading[a.area])
    let impact='',shock=0
    if(relevant.length&&u()<(scene==='storm' ? 0.185:.092)){
      const company=relevant.filter(s=>!s.coin&&!s.fund)
      let title,detail
      if(company.length && u()<.32){
        const stock=choose(company)
        impact=stock.id
        ;[title,detail,shock]=choose(IDIO)
        title=stock.name+' · '+title
      }else{
        ;[impact,title,detail,shock]=choose(ECONOMY.filter(([key])=>key==='global'||relevant.some(s=>s.area===key||s.sector===key)))
      }
      if(impact==='global'?this.session(d):this.universe.some(a=>trading[a.area]&&
        (impact===a.area||impact===a.sector||impact===a.id)))this.news[d]={title,detail,impact}
    }
    // Sample a synchronized day, then add fresh common and individual shocks.
    const holiday=weekday(d)===0||weekday(d)===6
    const draw=Math.floor(u()*(holiday?this.model.weekends:this.model.sessions))
    const global=normal()
    f.heat=clamp(.86*f.heat+.14*(.5+Math.abs(global)*.59)+(Math.abs(shock)>1.7 ? 0.16:0),.7,2.1)
    const region={cn:normal(),us:normal(),coin:normal()}
    const clusters={}
    const returns={cn:[],us:[],tech:[],blue:[],growth:[],star:[],gem:[]}
    if(weekday(d)>0&&weekday(d)<6){
      const prev=this.rates.at(-1).c
      const fx=prev*Math.exp(.00185*normal()-.00042*global+.004*(this.source.fx.at(-1).c/prev-1))
      this.rates.push({t:d,c:roundFX(clamp(fx,4,11))})
    }
    for(const s of ASSETS){
      if(!trading[s.area])continue
      const seq=this.rows[s.id],prev=seq.at(-1)
      const p=this.params[s.id],coin=s.coin
      const corr=clusters[s.sector]??(clusters[s.sector]=normal())
      const news=(impact==='global' || impact===s.area || impact===s.sector || impact===s.id)?shock:0
      const common=global*.29+region[s.area]*(coin ? 0.64:.48)+corr*.37
      const sample=(holiday?p.weekend:p.daily)?.[draw]
      const stylized=common+normal()*(coin ? .57:.73)
      const z=(sample==null?stylized:.8*sample+.6*stylized)+news
      const sd=p.risk*intensity*f.heat*p.stress*(holiday?p.weekendScale:p.businessScale)
      const drift=(mood+f.trend)*(coin?1.35:1)-.22*sd*sd
      let r=drift+sd*z
      // Fund proxies follow common shocks and the realized basket in this scenario.
      // These stylized baskets are deliberately not presented as future index holdings.
      if(s.sector==='index'){
        const key=({QQQ:'tech',DIA:'blue','510050':'blueCN','510500':'growth','159915':'gem','588000':'star'})[s.id]||s.area
        const xs=key==='blueCN'?returns.cn.slice(0,16):returns[key]
        const basket=xs?.length?xs:returns[s.area]
        const value=basket.reduce((n,x)=>n+x,0)/Math.max(1,basket.length)
        r=.43*value+.51*r+.06*drift+sd*.10*normal()
      }else if(s.sector==='metal')r=.00009+sd*(.8*(sample??0)+.6*(-.12*global+.99*normal()))
      else if(s.sector==='bond')r=.0001+sd*(.8*(sample??0)+.6*(-.3*global-.16*region.us+.91*normal()))
      r=clamp(r,coin?-.29:-.22,coin ? 0.29:.22)
      p.stress=clamp(.85*p.stress+.15*(.59+.46*Math.abs(z)),.72,1.85)
      const band=s.cn?cnBand(s,d):0
      const floor=s.cn?Math.max(10**(-s.precision),tick(prev.c*(1-band),s)):coin ? 0.00001:.05
      const ceil=s.cn?tick(prev.c*(1+band),s):Math.max(1e6,prev.c*1.9)
      const norm=value=>tick(clamp(value,floor,ceil),s)
      const w=p.gap**2
      const o=coin ? prev.c : norm(prev.c*Math.exp(r*w+normal()*Math.sqrt(w*(1-w))*sd))
      const c=norm(prev.c*Math.exp(r))
      const h=norm(Math.max(o,c)*Math.exp(sd*p.wick*(.2+Math.abs(normal()))))
      const l=norm(Math.min(o,c)*Math.exp(-sd*p.wick*(.2+Math.abs(normal()))))
      const v=Math.round(Math.max(1,p.vol*Math.exp(.32*normal()+.32*Math.abs(z)-.19)))
      pushBar(seq,d,o,h,l,c,v)
      if(!coin&&!s.fund){
        const realized=Math.log(c/prev.c)
        returns[s.area].push(realized)
        if(s.star)returns.star.push(realized)
        if(s.gem)returns.gem.push(realized)
        if(s.cn&&['net','chip','tech','ind','ev','materials'].includes(s.sector))returns.growth.push(realized)
        if(!s.cn)returns[['net','chip','tech','ev'].includes(s.sector)?'tech':'blue'].push(realized)
      }
    }
  }
}
