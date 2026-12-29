import {money} from './universe.mjs'

// Passive, fractional, no-fee total returns are a counterfactual only. They never
// touch the orders, P&L or daily values of the simulated investor.
export function benchmarks(e) {
  const assets=e.m.active(e.cfg.start)
  const priority=['510300','SPY','BTC','QQQ','510050','510500','159915','588000','DIA','GLD','TLT','ETH']
  const leading=priority.map(k=>assets.find(a=>a.id===k)).filter(Boolean)
  return [{value:'basket',label:'市场等权'},{value:'cash',label:'持有现金'},
    ...[...leading,...assets.filter(a=>!leading.includes(a))].map(a=>({value:a.id,label:a.name+' · '+a.id}))]
}
export function passiveCurve(e,id) {
  const {curve}=e.s
  if(id==='basket')return curve
  if(id==='cash')return curve.map(([d,eq])=>[d,eq,e.cfg.initial])
  const a=e.m.universe.find(x=>x.id===id)
  const first=a&&e.m.quote(id,e.cfg.start)
  if(!first)throw Error('该标的在本局开始时尚无报价')
  const value0=first.tr*e.m.rate(a,e.cfg.start)
  return curve.map(([d,eq])=>{
    const value=e.m.quote(id,d).tr*e.m.rate(a,d)
    return [d,eq,money(e.cfg.initial*value/value0)]
  })
}
export function relativeText(r){
  if(Math.abs(r)<.00005)return '基本持平'
  return (r>0?'领先 ':'落后 ')+(Math.abs(r)*100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' 个百分点'
}
