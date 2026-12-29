import {Exchange,TAPE_EDITION} from './exchange.mjs'
import {placeBasket} from './basket.mjs'
import {KEYS} from './universe.mjs'

const format='market-replay/1'
export const LIMIT_BYTES=3*1024*1024
const check=condition=>{if(!condition)throw Error('这份存档不完整或与当前版本不兼容')}
const scalar=v=>typeof v==='string'&&v.length<=18||Number.isFinite(v)
const checkOrder=x=>check(Array.isArray(x)&&x.length>=3&&x.length<=14&&x.every(scalar))
function digest(s){
  return [s.cash,s.curve.at(-1)[1],s.fees,s.dividends,s.orders.length,s.logs.length,s.seq]
}
export function portable(s){
  check(s.version===TAPE_EDITION&&s.commands&&s.commands.length<=16000)
  const json=JSON.stringify({format,version:s.version,cfg:s.cfg,day:s.day,commands:s.commands,
    done:s.done,totals:digest(s)})
  if(json.length>LIMIT_BYTES)throw Error('操作记录太多，无法导出。可单独导出净值和成交 CSV。')
  return json
}

// Execute only normalized game decisions. Never accept imported holdings,
// balances, markup, logs, prices or chart data as internal game state.
function execute(e,command){
  checkOrder(command)
  const [,kind,...args]=command
  const [code,side,type,qty,price,tif,loss,take]=args
  const count=e.s.commands.length
  if(kind==='order')e.place({code,kind:type,side,qty,price,tif,loss,take})
  else if(kind==='plan')e.addPlan(code,side,type)
  else if(kind==='alert')e.addAlert(code,side)
  else if(kind==='cancel')e.cancel(code)
  else if(kind==='remove')e.removeSetting(code)
  else if(kind==='basket'){
    check(args.length%2===0)
    const rows=[]
    for(let i=0;i<args.length;i+=2)rows.push({code:args[i],bp:args[i+1]})
    placeBasket(e,rows)
  }else check(false)
  const normalized=e.s.commands.at(-1)
  check(e.s.commands.length===count+1&&normalized.length===command.length&&normalized.every((x,i)=>x===command[i]))
}
function rebuild(tape,cfg,day,commands,branch){
  check(cfg&&typeof cfg.mode==='string'&&typeof cfg.scene==='string'&&typeof cfg.friction==='boolean')
  check(Array.isArray(cfg.areas)&&cfg.areas.length>=1&&cfg.areas.length<=KEYS.length&&cfg.areas.every(x=>KEYS.includes(x)))
  const e=new Exchange(tape,cfg)
  check(Number.isInteger(day)&&day>=e.cfg.start&&day<=e.cfg.end)
  check(Array.isArray(commands))
  function go(target){
    // Replay independent of the UI's auto-pause preferences and one-shot alerts.
    while(e.day<target&&e.trading)e.one()
    check(e.day===target)
  }
  for(const command of commands){
    const t=command?.[0]
    if(branch&&t>=day)break
    check(Number.isInteger(t)&&t>=e.day&&t<=day&&t<e.cfg.end)
    go(t)
    execute(e,command)
  }
  go(day)
  return e
}
export function readPortable(tape,text){
  check(typeof text==='string'&&text.length<=LIMIT_BYTES)
  let p
  try{p=JSON.parse(text)}catch{throw Error('无法读取文件，请选择游戏导出的 JSON 存档')}
  check(p?.format===format&&p.version===TAPE_EDITION&&typeof p.done==='boolean'&&
    Array.isArray(p.commands)&&p.commands.length<=16000&&Array.isArray(p.totals)&&p.totals.length===7)
  const e=rebuild(tape,p.cfg,p.day,p.commands,false)
  if(p.done)e.finish()
  check(e.s.done===p.done&&digest(e.s).every((x,i)=>x===p.totals[i]))
  return e
}
export function branchAt(e,day){
  check(e.s.version===TAPE_EDITION&&day<=e.day&&day<e.cfg.end)
  // Opening orders and distributions for this date have already occurred.
  // Player actions at this close are deliberately left for a different decision.
  const alt=rebuild(e.tape,e.cfg,day,e.s.commands,true)
  check(alt.equity()===e.s.curve[day-e.cfg.start][1])
  return alt
}
