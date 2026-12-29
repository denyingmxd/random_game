import {esc} from './panels.js'
import {dropAt} from './grounds.js'
import {icon} from './icons.js'
import {clamp} from './geo.js'

// Camera bookmarks keep a tiny, local preview, never a full PNG or the
// live route graph. Position, season-independent lighting and framing can
// be recalled even when the traffic around the player has changed.
const key='wh-city-ramble.views.1',limit=24
const moods=['晴日','落日','夜色','晨曦'],ways=['步行','驾车','乘船','直升机','飞机']
const pose=u=>({x:u.x,y:u.y,z:u.z,yaw:u.yaw,bridge:u.bridge??-1})
const valid=(g,p)=>p&&[p.x,p.y,p.z,p.yaw,p.bridge].every(Number.isFinite)&&g.inside(p.x,p.z)&&p.y>=-70&&p.y<=1500&&Number.isInteger(p.bridge)&&p.bridge>=-1&&p.bridge<g.bridges.length
function usable(g,s){
  return s&&valid(g,s.pos)&&(!s.origin||valid(g,s.origin))&&
    [s.mode,s.time,s.view].every(Number.isInteger)&&ways[s.mode]&&moods[s.time]&&s.view>=0&&s.view<3&&
    [s.focus,s.zoom,s.aim,s.at,s.seconds].every(Number.isFinite)&&s.zoom>.1&&s.zoom<5&&
    typeof s.title==='string'&&s.title.length<130&&typeof s.img==='string'&&s.img.length<160000&&
    /^data:image\/webp;base64,[a-zA-Z0-9+/]+=*$/.test(s.img)
}
function preview(app){
  app.draw(0,true)
  const src=app.r.canvas,c=document.createElement('canvas')
  c.width=320;c.height=180
  const ctx=c.getContext('2d',{alpha:false})
  const scale=Math.min(src.width/320,src.height/180)
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(src,(src.width-320*scale)/2,(src.height-180*scale)/2,320*scale,180*scale,0,0,320,180)
  return c.toDataURL('image/webp',.8)
}
export class Album {
  constructor(app){
    this.app=app
    this.items=[]
    this.removing=null
    this.memoryOnly=false
    try{
      const saved=JSON.parse(localStorage.getItem(key)||'[]')
      if(Array.isArray(saved))this.items=saved.filter(s=>usable(app.g,s)).slice(0,limit)
    }catch{this.memoryOnly=true}
  }
  write(){
    try{
      localStorage.setItem(key,JSON.stringify(this.items))
      this.memoryOnly=false
    }catch{this.memoryOnly=true}
  }
  capture(){
    const {app}=this,{u,options:o}=app
    if(!app.active)return app.toast('开始漫游后，按 U 保存眼前的风景')
    if(u.bus||u.ride)return app.toast('公交和地铁车内可按 K 拍照，下车后再保存机位')
    if(this.items.length>=limit)return app.toast('已经有 24 个机位，先在「取景 · 我的」里移除一个')
    const t=app.tours.find(v=>v===u.tour||(u.liner&&u.liner.from===v.liner?.from&&u.liner.to===v.liner?.to))
    const q=u.lookout
    const entry={
      title:app.locationName()||app.g.region(u.x,u.z),pos:pose(u),mode:u.mode,bike:!!u.bike,
      time:o.time,rain:o.rain,focus:u.focus,aim:u.aim,zoom:u.zoom,view:u.lens?.view??u.view,lens:!!u.lens,
      origin:q?pose(q.return):null,lookout:q?.name,seconds:q?.seconds??0,
      tour:t?.name,at:t?clamp(u.tour?u.progress/t.len:1,0,1):0,
      img:preview(app)
    }
    if(!usable(app.g,entry))return app.toast('这里暂时无法记录，按 K 可保存图片')
    this.items.unshift(entry)
    this.removing=null
    this.write()
    app.toast(this.memoryOnly?'仅本次可用 · 浏览器存储不可用':'已保存机位 · 按 I 在「我的」里重访')
    if(app.state==='map'){
      app.map.album='我的'
      app.map.list()
    }
  }
  recall(s){
    const {app}=this,{u,r,options:o}=app
    if(!usable(app.g,s))return app.toast('这个机位无法还原')
    const place=s.lookout&&app.sites.find(v=>v.tower?.name===s.lookout)?.tower
    const perch=place||app.g.lookouts?.find(v=>v.name===s.lookout)
    const t=s.tour&&app.tours.find(v=>v.name===s.tour)
    app.map.a.setPin(null)
    app.play()
    if(perch&&s.origin){
      u.reset(0,s.origin)
      u.observe(perch)
      if(perch.balloon||perch.cinema)u.lookout.seconds=s.seconds
      if(perch.balloon)u.y=u.camY=s.pos.y
    }else if(t){
      u.route(t,clamp(s.at,0,1)*t.len)
      u.parked=true
      u.speed=0
    }else{
      u.reset(s.mode,s.pos)
      if(s.bike&&s.mode===0)u.mount(true,true)
    }
    u.view=s.view
    if(s.lens)u.toggleLens()
    u.focus=s.focus;u.aim=s.aim;u.zoom=s.zoom;u.grace=60
    o.time=s.time;o.rain=!!s.rain
    r.u.rain.value=o.rain?1:0
    r.u.roadMirror.value=0
    r.period(s.time,true)
    app.modeChanged()
    app.renderSettings()
    app.save()
    app.toast('重访 · '+s.title+(t?' · J 继续观光':''))
  }
  row(s,i){
    const desc=[moods[s.time],s.rain?'细雨':'',s.tour||s.lookout||(s.bike?'骑行':ways[s.mode])].filter(Boolean).join(' · ')
    const inner=this.removing===s
      ?'<small>移除此机位？</small><button data-act="unmark:'+i+'">移除</button><button data-act="keep">取消</button>'
      :'<button data-act="markMap:'+i+'">'+icon('map',13)+' 地图</button><button data-act="removeMark:'+i+'">移除</button>'
    return '<div class="personalView"><button data-act="recall:'+i+'"><img alt="" src="'+s.img+'"><span><strong>'+esc(s.title)+'</strong><small>'+esc(desc)+'</small></span></button><div>'+inner+'</div></div>'
  }
  html(){
    const note=this.memoryOnly?'浏览器存储不可用，本次会话结束后将丢失机位。':'仅保存在当前浏览器。还原机位和天气，不保存行人与车辆的位置。'
    const mark=this.app.active?'<button class="saveView" data-act="saveMark">'+icon('camera',16)+' 保存当前机位　U</button>':''
    return '<div class="myViews">'+mark+'<small>'+this.items.length+' / '+limit+'　'+note+'</small></div>'+
      (this.items.length?this.items.map((s,i)=>this.row(s,i)).join(''):'<div class="empty">在漫游中按 U 收藏一个角度。<br>下次在这里点照片，就能回到现场。</div>')
  }
  handle(action,arg){
    const p=this.app.map,s=this.items[+arg]
    if(action==='saveMark')this.capture()
    else if(action==='recall'&&s)this.recall(s)
    else if(action==='markMap'&&s){
      p.handle('maptab','poi')
      const v=dropAt(this.app.g,s.pos)
      if(v)p.select(v)
    }else if(action==='removeMark'&&s){this.removing=s;p.list(false)}
    else if(action==='unmark'&&s&&s===this.removing){
      this.items.splice(+arg,1)
      this.removing=null;this.write();p.list(false)
      this.app.toast(this.memoryOnly?'已从本次会话移除，浏览器存储不可用':'机位已移除')
    }else if(action==='keep'){this.removing=null;p.list(false)}
    else return false
    return true
  }
}
