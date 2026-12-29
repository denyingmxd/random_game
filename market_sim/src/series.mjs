import {atOrBefore} from './market.mjs'
import {isoDay,weekday} from './universe.mjs'

export const PERIODS={d:'日 K',w:'周 K',m:'月 K'}
export const averageColors=['#f8cc77','#83bfff','#cc98ff']
export const averageSpans=[5,10,20]

function metrics(rows){
  const sums=[0,0,0]
  let ema12=0,ema26=0,signal=0,losses=0,gains=0
  for(let i=0;i<rows.length;i++){
    const b=rows[i]
    b.ma=averageSpans.map((p,k)=>{
      sums[k]+=b.c
      if(i>=p)sums[k]-=rows[i-p].c
      return i+1>=p?sums[k]/p:null
    })
    if(i>0) {
      ema12+=(b.c-ema12)*2/13
      ema26+=(b.c-ema26)*2/27
      const diff=b.c-rows[i-1].c
      losses=(losses*Math.min(i-1,13)+Math.max(0,-diff))/Math.min(i,14)
      gains=(gains*Math.min(i-1,13)+Math.max(0,diff))/Math.min(i,14)
    }else ema12=ema26=b.c
    b.dif=ema12-ema26
    signal+=(b.dif-signal)*.2
    b.dea=signal
    b.hist=(b.dif-signal)*2
    b.rsi=i<14?null:(gains+losses===0?50:100*gains/(gains+losses))
  }
  return rows
}
function key(day,period){
  if(period==='w')return day-((weekday(day)+6)%7)
  if(period==='m')return isoDay(day).slice(0,7)
  return day
}
// Adjusting to the last *visible* trading day is essential: no later corporate
// action, Friday close or month-end high may leak into a partially played bar.
export function seriesAt(m,id,day,period='d',adjust=true,logs=[]){
  const src=m.rows[id],end=atOrBefore(src,day)
  if(end<0)return []
  const rows=[],base=src[end].adj
  const marks=new Map()
  for (const x of logs)if(x.code===id&&x.type==='fill'&&x.day<=day) {
    if(!marks.has(x.day))marks.set(x.day,[])
    marks.get(x.day).push(x)
  }
  for(let i=0;i<=end;i++){
    const b=src[i],k=key(b.t,period)
    const factor=adjust?b.adj/base:1
    let r=rows.at(-1)
    if(!r||r.key!==k){
      r={key:k,from:b.t,t:b.t,o:b.o*factor,l:Infinity,h:0,v:0,ref:b.ref*factor,fills:[],actions:[]}
      rows.push(r)
    }
    r.l=Math.min(r.l,b.l*factor)
    r.h=Math.max(r.h,b.h*factor)
    r.t=b.t
    r.c=b.c*factor
    r.v+=b.v
    r.change=r.c/r.ref-1
    if(marks.has(b.t))r.fills.push(...marks.get(b.t))
    if(b.div||b.split!==1||b.rights)r.actions.push(b)
  }
  return metrics(rows)
}
export function lastReturn(e,a,window){
  const src=e.m.rows[a.id]
  const j=atOrBefore(src,e.day)
  const i=window==='ytd'?atOrBefore(src,Math.floor(Date.parse(isoDay(e.day).slice(0,4)+'-01-01T00:00:00Z')/86400000)-1):
    window==='run'?atOrBefore(src,e.cfg.start):j-window
  if(j<0||i<0)return null
  return src[j].tr/src[i].tr-1
}
