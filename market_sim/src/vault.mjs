import {DEFAULT_STARS,UNIVERSE} from './universe.mjs'
import {TAPE_EDITION} from './exchange.mjs'

const prefix='rg.market.v1.'
const slots=[1,2,3]
const tabDefaults={speed:1,redUp:true,autoPause:false,newsPause:false,sound:false,chart:'candle',ma:true,lower:'volume',adjust:true,markers:true}
const safe=fn=>{try{return fn()}catch{return null}}
const read=(store,key)=>safe(()=>JSON.parse(store.getItem(prefix+key)))
const write=(store,key,data)=>!!safe(()=>{store.setItem(prefix+key,JSON.stringify(data));return true})
export class Vault {
  constructor(storage){
    this.store=storage
    const raw=read(storage,'prefs')||{}
    this.prefs={...tabDefaults}
    for(const k in tabDefaults){
      if(typeof raw[k]===typeof tabDefaults[k])this.prefs[k]=raw[k]
    }
    const p=this.prefs
    if(![1,2,5,10,20].includes(p.speed))p.speed=1
    if(!['line','candle'].includes(p.chart))p.chart='candle'
    if(!['volume','macd','rsi'].includes(p.lower))p.lower='volume'
    this.stars=Array.isArray(raw.stars)?raw.stars.filter(id=>Object.hasOwn(UNIVERSE,id)):DEFAULT_STARS.slice()
    this.fallback=new Map()
    this.slot=null
    this.revision=null
    this.unsaved=false
    this.conflict=false
  }
  settings(){return write(this.store,'prefs',{...this.prefs,stars:this.stars})}
  toggleStar(id){
    if(this.stars.includes(id)) this.stars=this.stars.filter(code=>code!==id)
    else this.stars.unshift(id)
    this.settings()
  }
  getSlot(slot) {
    return this.fallback.get(slot)||read(this.store,'slot.'+slot)
  }
  list(){
    return slots.map(slot=>{
      const s=this.getSlot(slot)
      return s?.state?.cfg&&s?.state?.curve?.length?{...s,slot}:null
    })
  }
  last(){
    return this.list().filter(s=>s&&s.state.version===TAPE_EDITION).sort((a,b)=>b.when-a.when)[0]
  }
  spare(){
    const index=this.list().indexOf(null)
    return index<0?null:index+1
  }
  select(slot) {
    if(!slots.includes(slot))throw Error('存档位置无效')
    this.slot=slot
    this.revision=this.getSlot(slot)?.revision||null
    this.unsaved=false
    this.conflict=false
  }
  save(e,view){
    if(this.conflict||!this.slot)return false
    const latest=this.getSlot(this.slot)
    if((latest?.revision||null)!==this.revision){
      this.conflict=this.unsaved=true
      return false
    }
    const when=Date.now()
    const revision=when+'-'+Math.random().toString(36).slice(2)
    const payload={state:e.s,view,when,revision}
    const ok=write(this.store,'slot.'+this.slot,payload)
    this.revision=revision
    if(ok)this.fallback.delete(this.slot)
    else this.fallback.set(this.slot,JSON.parse(JSON.stringify(payload)))
    this.unsaved=!ok
    return ok
  }
}
