import {AREAS, tick} from './universe.mjs'

// Small, monochrome, hand-drawn controls share 24×24 coordinates.
const ICON={
  mark:'M21.5 11.5a9.5 9.5 0 1 1-2-5.5M20 2v4h-4M8 11v5m4-10v8m4-4v7M8 12v2m4-5v3m4 1v2',
  history:'M2.5 5.5V11H8M3 10a9 9 0 1 1 2.5 8.3M12 6.5V12l3.5 2.5',
  future:'M11 2c-1.1 7-2.1 8-9 9 6.9 1.1 7.9 2.1 9 9 1-6.9 2-7.9 9-9-7-1-8-2-9-9ZM19 2v4m-2-2h4M19 16v6m-3-3h6',
  shanghai:'M2 21h20M3 21v-9l3-2v11M9 21l1.3-7.8A2.4 2.4 0 0 1 11 9V6m0-3v3m1 0v3a2.4 2.4 0 0 1 .7 4.2L14 21m2.5 0V7.5L20 5v16m-10-5h3',
  nyc:'M2 21h20M4 21V11h5m6 1h5v9M9 21V7h1.5V4h3v3H15v14M12 4V1.5m0 9v2m0 3v2M6.5 14v3m11-2v2',
  bitcoin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 7.5h5a2.3 2.3 0 0 1 0 4.6H9.5h4a2.3 2.3 0 1 1 0 4.6H8m1.5-9v9m1-9V5.5m3 2V5.6m-3 13v-1.9m3 1.9v-1.9',
  check:'M4.5 12.5 10 18 20 6',right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',arrow:'M3 12h17m-7-7 7 7-7 7',back:'M21 12H4m7 7-7-7 7-7',down:'m5 9 7 7 7-7',up:'m5 15 7-7 7 7',
  x:'M6 6l12 12M18 6 6 18',minus:'M5 12h14',plus:'M12 5v14M5 12h14',exchange:'M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4',
  shuffle:'M3 6h2.5c5.5 0 6.5 12 12 12H21l-3.5-3.5M21 18l-3.5 3.5M3 18h2.5c1.7 0 3.1-1.1 4.3-2.9m4.3-6.2C15.3 7.1 16.3 6 18 6h3l-3.5-3.5M21 6l-3.5 3.5',
  expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',contract:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4.8 2.5c-1 .8-1.8 1.1-1.8 2.5m0 3h.01',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10h.01',
  calendar:'M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm2-2v4m10-4v4M3 9h18m-14 4h1m3.5 0h1m3.5 0h1m-10 4h1m3.5 0h1',
  save:'M4 3h12l5 5v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM7 3v6h9V3M7 21v-8h10v8',
  archive:'M3 4h18v5H3ZM5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9m-10 4h6',
  play:'M6 4Q6 2.6 7.3 3.5L20 11.3q1.2.7 0 1.4l-12.7 7.8Q6 21.4 6 20Z',pause:'M6 4h3v16H6ZM15 4h3v16h-3Z',
  next:'M5 4.5 16 12 5 19.5ZM19 4v16',fast:'M3 5l9 7-9 7ZM12 5l9 7-9 7Z',
  end:'M5 21V4c6-5 8 5 15 0v10c-7 5-9-5-15 0',
  stop:'M5 5h14v14H5z',sort:'M7 20V4L3 8m4-4 4 4m6-4v16l4-4m-4 4-4-4',
  trophy:'M7 4h10v6c0 7-10 7-10 0ZM7 6H3c0 5 1.5 6 5 6m9-6h4c0 5-1.5 6-5 6m-4 3v4m-5 2h10M10 19h4',
  home:'M3 10 12 3l9 7v10h-6v-7H9v7H3Z',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5',
  trend:'M3 17 9 11l4 4 8-9m-6 0h6v6',
  portfolio:'M3 7h18v13H3ZM9 7V4h6v3M3 11q9 4 18 0m-9 1v3',
  wallet:'M20 7H4a2 2 0 0 1 0-4h13v4M2 5v13a2 2 0 0 0 2 2h16V7m0 4h-4a2.5 2.5 0 0 0 0 5h4m-3.5-2.5h.1',
  pie:'M10 3v11h11A9.1 9.1 0 1 1 10 3ZM14 2v8h8a9.2 9.2 0 0 0-8-8Z',
  chart:'M3 20h18M6 17v-6h2v6m3 0V6h2v11m3 0V3h2v14',
  candles:'M6 2v4m0 10v4M4 6h4v10H4Zm8 1v3m-2 0h4v8h-4Zm2 8v4M18 2v2m-2 0h4v9h-4Zm2 9v4',
  star:'m12 2 3 6.4 7 .9-5.1 5 1.3 7-6.2-3.4-6.2 3.4 1.3-7-5.1-5 7-.9Z',
  bell:'M5 10c0-10 14-10 14 0 0 5 2 5 2 7H3c0-2 2-2 2-7Zm5 10q2 2 4 0M12 2v1',
  target:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-6 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM12 1v4m0 14v4M1 12h4m14 0h4',
  time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
  plan:'M4 11a8 8 0 0 1 14-4l2 2m0-5v5h-5m5 4a8 8 0 0 1-14 4l-2-2m0 5v-5h5m3-6v6m-3-3h6',
  tune:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M6 4h4v4H6Zm8 6h4v4h-4Zm-6 6h4v4H8Z',
  news:'M5 4h14v14a2 2 0 0 0 2 2H5a2 2 0 0 1-2-2V4Zm16 16q1.5 0 1.5-2V7M7 8h8m-8 4h3v4H7Zm6 0h2m-2 4h2',
  list:'M4 5h1m3 0h12M4 12h1m3 0h12M4 19h1m3 0h12',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  restore:'M4 4v6h6M4 10a8.2 8.2 0 1 1 1 7',external:'M13 4h7v7M10 14 20 4M9 5H4v15h15v-5',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6m2-10q7 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3Zm13 0 6 6m0-6-6 6',
  book:'M3 4h5q4 0 4 3 0-3 4-3h5v15h-5q-4 0-4 2 0-2-4-2H3ZM12 7v14',
  edit:'M3 16 16 3l5 5-13 13H3Zm11-11 5 5M3 16l5 5',
  card:'M3 5h18v14H3ZM3 9h18M7 15h3',
  pin:'m8 3 10 1-2 2v5l3 4H5l3-4V6L6 4ZM12 15v7',
  compare:'M3 7h8v4H3ZM3 14h16v4H3Zm13-9v6m-3-3h6',
  compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-6-4-2.5 5.5L8 16l2.5-5.5Z'
}
export function icon(name,size=18,fill=false) {
  return `<svg class="ico i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${ICON[name]||''}"/></svg>`
}
export const $=(sel,scope=document)=>scope.querySelector(sel)
export const $$=(sel,scope=document)=>[...scope.querySelectorAll(sel)]
export const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
export const btn=(doWhat,label,cls='',attr='')=>`<button type="button" class="${cls}" data-do="${doWhat}" ${attr}>${label}</button>`
export const ib=(action,name,title,cls='',size=18,attr='')=>btn(action,icon(name,size),'icon-btn '+cls,`title="${title}" aria-label="${title}" ${attr}`)
export const bind=(root,fn)=>{
  root.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-do]')
    if(b&&!b.disabled&&root.contains(b))fn(b.dataset.do,b,ev)
  })
}
export function setOn(el,on){
  el.classList.toggle('on',on)
  el.setAttribute('aria-pressed',String(on))
}
export function selectOn(el,selector,key,val){
  for(const b of $$(selector,el))setOn(b,b.dataset[key]===String(val))
}
const formatters=new Map()
export function n(value,dp=2,strip=false) {
  if(!Number.isFinite(value))return '—'
  const key=dp+(strip?'s':'f')
  if(!formatters.has(key))formatters.set(key,new Intl.NumberFormat('en-US',{minimumFractionDigits:strip?0:dp,maximumFractionDigits:dp}))
  return formatters.get(key).format(Math.abs(value)<.5*10**-dp?0:value)
}
export const sign=value=>value>0?'+':value<0?'−':''
export const tone=value=>value>0?'pos':value<0?'neg':'flat'
export const pct=(r,signed=true,dp=2)=>Number.isFinite(r)?(signed?sign(r):r<0?'−':'')+n(Math.abs(r)*100,dp)+'%':'—'
export const cny=(v,signed=false,dp=2)=>Number.isFinite(v)?(signed?sign(v):v<0?'−':'')+'¥'+n(Math.abs(v),dp):'—'
export const decimal=(a,v)=>a.cnFund?3:a.coin&&Math.abs(v)<10?(Math.abs(v)<1?6:4):2
export const px=(a,v,unit=true)=>Number.isFinite(v)?(unit?a.sign:'')+n(v,decimal(a,v)):'—'
export const priceInput=(a,v)=>String(tick(v,a))
export const amount=(a,v,unit=false)=>n(v,a.coin?6:0,true)+(unit?a.unit:'')
export const compact=v=>Math.abs(v)>=1e8?n(v/1e8,2,true)+'亿':Math.abs(v)>=1e4?n(v/1e4,2,true)+'万':n(v,0)
export const markets=keys=>keys.map(k=>AREAS[k].short).join(' / ')
export const showGain=(r,money=false)=>`<span class="num ${tone(r)}">${money?cny(r,true):pct(r)}</span>`
export const empty=(name,text,more='')=>`<div class="empty">${icon(name,26)}<div>${text}</div>${more}</div>`
export const selected=on=>on?' selected':''
export const disabled=off=>off?' disabled':''
export const checked=on=>on?' checked':''
export function download(name,blob){
  const url=URL.createObjectURL(blob)
  const a=document.createElement('a')
  a.href=url
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
}
export function exportCSV(name,rows){
  const cell=x=>'"'+String(x??'').replaceAll('"','""')+'"'
  download(name+'.csv',new Blob(['\ufeff',rows.map(cols=>cols.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
}
