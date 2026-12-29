import {decodeTape} from './market.mjs'
import {Exchange} from './exchange.mjs'
import {cnDate,isoDay,MODE_NAMES} from './universe.mjs'
import {Home} from './home.mjs'
import {portable,readPortable,LIMIT_BYTES,branchAt} from './portable.mjs'
import {Desk} from './desk.mjs'
import {Vault} from './vault.mjs'
import {openHelp,openPreferences} from './help.mjs'
import {$,$$,btn,ib,icon,esc,markets,pct,cny,tone,bind,download} from './ui.mjs'

function getStorage(){
  try{return window.localStorage}catch{return null}
}

class App {
  constructor(tape){
    this.tape=tape
    this.homeTitle=document.title
    this.vault=new Vault(getStorage())
    this.root=$('#app')
    this.dialog=$('#dialog')
    this.settings(false)
    document.addEventListener('fullscreenchange',()=>this.fullButton())
    document.addEventListener('keydown',e=>{
      if(this.dialog.open){
        if(e.key==='Enter'&&e.target.tagName==='INPUT'&&!e.isComposing){
          e.preventDefault();$('[data-do=ok]',this.dialog)?.click()
        }
        return
      }
      this.desk?.key(e)
    })
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){this.desk?.pause();this.desk?.flush()}
    })
    window.addEventListener('pagehide',()=>{this.desk?.pause();this.desk?.flush()})
    this.dialog.addEventListener('cancel',ev=>{ev.preventDefault();this.close()})
    this.dialog.addEventListener('click',ev=>{
      if(ev.target===this.dialog){
        const rect=this.dialog.getBoundingClientRect()
        if(ev.clientX<rect.x||ev.clientX>rect.right||ev.clientY<rect.y||ev.clientY>rect.bottom)this.close()
      }
    })
    bind(this.dialog,(action,b,ev)=>{
      if(action==='close'){this.close();return}
      try{this.modalAction?.(action,b,ev)}catch(error){this.toast(error.message,'warn')}
    })
    this.home()
  }
  home(options){
    this.close()
    this.desk?.destroy()
    this.desk=null
    document.title=this.homeTitle
    document.body.classList.remove('playing')
    this.lobby=new Home(this,options)
    window.scrollTo(0,0)
  }
  start(cfg,keep=0){
    const slot=this.vault.spare()
    if(slot)this.open(this.exchange(cfg),slot)
    else this.saves(cfg,keep)
  }
  exchange(cfg){return cfg instanceof Exchange?cfg:new Exchange(this.tape,cfg)}
  retryFrom(day){
    const {e}=this.desk,keep=this.vault.slot
    this.confirm('从 '+cnDate(day)+' 重试','新存档会保留当天收盘前的成交和持仓。从当天收盘后重新下单，原存档 0'+keep+' 保留。','另开一局',()=>{
      try{
        this.start(branchAt(e,day),keep)
      }catch(err){this.toast(err.message,'warn')}
    })
  }
  backup(slot,state){
    const blob=new Blob([portable(state)],{type:'application/json'})
    download('时光交易所-存档0'+slot+'-'+isoDay(state.day)+'.json',blob)
    this.toast('已导出存档 0'+slot+'，可以在另一台设备导入')
  }
  async importFile(input){
    const file=input.files?.[0]
    input.value=''
    if(!file)return
    try{
      if(file.size>LIMIT_BYTES)throw Error('请选择游戏导出的 JSON 存档（不超过 3 MB）')
      const text=await file.text()
      if(!input.isConnected)return
      const e=readPortable(this.tape,text)
      const description=MODE_NAMES[e.cfg.mode]+' · '+cnDate(e.day)+' · '+markets(e.cfg.areas)+'　总资产 '+cny(e.equity())
      this.confirm('导入'+(e.s.done?'已结算的存档':'未完成的存档'),description,'导入存档',
        ()=>this.start(e),()=>this.saves())
    }catch(err){this.toast(err.message,'warn')}
  }
  resume(slot){
    try{
      const saved=this.vault.getSlot(slot)
      if(!saved)throw Error('这个位置还没有存档')
      this.open(new Exchange(this.tape,saved.state.cfg,saved.state),slot,saved.view)
    }catch(err){this.toast(err.message,'warn')}
  }
  open(e,slot,view){
    this.close()
    this.desk?.destroy()
    this.vault.select(slot)
    this.lobby=null
    document.body.classList.add('playing')
    this.desk=new Desk(this,e,view)
    this.desk.save()
    this.fullButton()
    window.scrollTo(0,0)
    if(e.s.done)this.desk.report()
  }
  common(action){
    switch(action){
      case 'help':this.help();break
      case 'saves':this.saves();break
      case 'prefs':openPreferences(this);break
      case 'full':this.fullscreen();break
      case 'home':this.home(this.desk?.e.cfg);break
      default:return false
    }
    return true
  }
  help(selected){openHelp(this,selected)}
  settings(persist=true){
    document.documentElement.dataset.up=this.vault.prefs.redUp?'red':'green'
    if(persist)this.vault.settings()
  }
  fullButton(){
    const full=!!document.fullscreenElement
    for(const button of $$('[data-do=full]')){
      button.hidden=!document.fullscreenEnabled
      button.title=full?'退出全屏':'全屏'
      button.setAttribute('aria-label',button.title)
      button.innerHTML=icon(full?'contract':'expand')
    }
  }
  async fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{this.toast('浏览器暂不可用全屏，可用 F11 试试','warn')}
  }
  saves(cfg=null,keep=0){
    this.desk?.pause();this.desk?.flush()
    const slots=this.vault.list()
    const body=`<div class="save-slots">${slots.map((record,i)=>{
      const id=i+1
      if(!record)return `<div class="slot vacant"><b>0${id}</b><span>空存档</span>${cfg?btn('empty','使用','outline small',`data-slot="${id}"`):''}</div>`
      const {state:s,when}=record,c=s.cfg
      const total=s.curve.at(-1)[1],gain=total/c.initial-1
      const label=cfg?id===keep?'原存档':'覆盖':s.done?'复盘':'继续'
      const downloadButton=cfg?'':ib('backup','download','导出存档 0'+id,'quiet',17,`data-save="${id}"`)
      const here=this.desk&&id===this.vault.slot
      const time=new Date(when).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
      return `<div class="slot"><b>0${id}</b><div class="grow">
        <div>${MODE_NAMES[c.mode]||''} · ${cnDate(s.day)} ${here?'<small class="gold">当前</small>':s.done?'<small>已结算</small>':''}</div>
        <p>${markets(c.areas)} · ${cny(total,false,0)} <i class="${tone(gain)}">${pct(gain)}</i></p>
        <small>${this.vault.fallback.has(id)?'仅此页面':esc(time)+' 保存'}</small></div>
        ${downloadButton}${btn('load',label,'secondary small',`data-slot="${id}"${id===keep?' disabled':''}`)}</div>`
    }).join('')}</div>
    <p class="modal-caption">${cfg?'三个存档位均已使用。选择要替换的一局，确认后才会覆盖。':'每局自动保存在此浏览器。点存档旁的下载图标导出 JSON，换设备后可导入续玩。'} </p>`
    const footer=cfg?'':`<input type="file" id="savedFile" accept=".json,application/json" hidden>`+
      btn('importSave',icon('archive',16)+'导入存档','outline')+btn('close','返回','primary')
    this.modal({title:cfg?'选择存档位':'我的存档',body,footer,back:cfg?'取消':'返回',action:(act,b)=>{
      const slot=Number(b.dataset.slot)
      if(act==='backup')this.backup(+b.dataset.save,slots[+b.dataset.save-1].state)
      if(act==='importSave')$('#savedFile').click()
      if(slot===keep)return
      if(act==='empty')this.open(this.exchange(cfg),slot)
      if(act!=='load')return
      if(!cfg){if(this.desk&&this.vault.slot===slot&&!this.vault.conflict)this.close();else this.resume(slot);return}
      const old=slots[slot-1].state
      this.confirm('覆盖存档 0'+slot,'将替换 '+cnDate(old.day)+' 的「'+MODE_NAMES[old.cfg.mode]+'」进度。其他存档会保留。','确认并开始',
        ()=>this.open(this.exchange(cfg),slot),()=>this.saves(cfg,keep))
    }})
    if(!cfg){
      const input=$('#savedFile')
      input.onchange=()=>this.importFile(input)
    }
  }
  confirm(title,text,ok,yes,no){
    this.modal({title,body:`<p class="confirm-text">${esc(text)}</p>`,ok,back:'取消',action:act=>{
      if(act==='ok'){this.close();yes()}
      if(act==='back'){this.close();no?.()}
    },customBack:true})
  }
  modal({title,body,ok='',back='返回',footer='',size='',css='',action,after,customBack=false}){
    this.desk?.pause()
    this.close()
    const d=this.dialog
    d.className='modal '+size+' '+css
    const buttons=footer||(back?btn(customBack?'back':'close',back,'outline'):'')+(ok?btn('ok',ok,'primary'):'')
    d.innerHTML=`<div class="modal-head"><h2 id="modal-title">${title}</h2>${ib('close','x','关闭')}</div>
      <div class="modal-main">${body}</div>
      ${buttons?'<div class="modal-foot">'+buttons+'</div>':''}`
    this.modalAction=action
    this.after=after
    d.showModal()
    $('.modal-main',d).scrollTop=0
  }
  close(){
    if(this.dialog.open)this.dialog.close()
    this.after?.()
    this.after=this.modalAction=null
    this.dialog.innerHTML=''
  }
  toast(text,type='ok'){
    if(this.dialog.open){
      $('.dialog-toast',this.dialog)?.remove()
      const item=document.createElement('div')
      item.className='dialog-toast'
      item.textContent=text
      this.dialog.append(item)
      setTimeout(()=>item.remove(),3600)
      return
    }
    const t=document.createElement('div')
    t.className='toast '+type
    t.innerHTML=icon(type==='warn'?'info':'check',17)+'<span>'+esc(text)+'</span>'
    const parent=$('#toasts')
    while(parent.childElementCount>=2)parent.firstElementChild.remove()
    parent.append(t)
    setTimeout(()=>t.remove(),type==='warn'?4800:3000)
  }
  sfx(kind){
    if(!this.vault.prefs.sound)return
    // Short, non-musical interface sounds. No audio files or requests.
    try {
      const ctx=this.audio??(this.audio=new AudioContext())
      if(ctx.state==='suspended')ctx.resume()
      const duration=kind==='fill' ? .095 : .053
      const osc=ctx.createOscillator(),volume=ctx.createGain(),t=ctx.currentTime
      osc.type='sine'
      osc.frequency.setValueAtTime(kind==='fill'?920:kind==='alert'?570:410,t)
      osc.frequency.exponentialRampToValueAtTime(kind==='alert'?820:190,t+duration)
      volume.gain.setValueAtTime(.025,t)
      volume.gain.exponentialRampToValueAtTime(.0001,t+duration)
      osc.connect(volume);volume.connect(ctx.destination)
      osc.start(t);osc.stop(t+duration)
    }catch{}
  }
}
async function boot(){
  if(!('DecompressionStream' in window))throw Error('请使用支持离线解压的新版 Chrome、Edge、Firefox 或 Safari 打开。')
  const el=$('#archive')
  const compressed=Uint8Array.from(atob(el.textContent.trim()),x=>x.charCodeAt(0))
  el.remove()
  const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))
  const raw=await new Response(stream).json()
  const tape=decodeTape(raw)
  new App(tape)
}
boot().catch(e=>{
  $('#app').innerHTML=`<div class="loading"><strong>行情加载失败</strong><p>${esc(e.message)}</p><button class="primary" id="retry">重新载入</button></div>`
  $('#retry').onclick=()=>location.reload()
  console.error(e)
})
