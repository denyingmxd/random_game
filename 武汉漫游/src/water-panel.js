import {meters}from './geo.js'
import {icon}from './icons.js'
import {esc}from './panels.js'
import {samples}from './water-trip.js'

export function waterSuggestions(){
  return '<div class="listtitle">乘船推荐 <small>含两岸步行</small></div>'+
    samples.map(([a,b],i)=>'<button class="shortcut" data-act="voyage:'+i+'">'+icon('ship',16)+a+' → '+b+'</button>').join('')
}
export function waterDetails(q){
  if(!q||q.error)return '<div class="empty">'+esc(q?.error||'选择起点和终点')+'</div>'+waterSuggestions()
  const {line,before,after,alternatives,walkLen}=q
  const first=line.lines[0],type=line.lake?'游船':'轮渡'
  const parts=[]
  const leg=(k,title,dist,note,depth)=>'<button class="pierLeg" data-act="portLeg:'+depth+'"><i>'+icon(k,18)+'</i><span><strong>'+esc(title)+'</strong><small>'+esc(note)+'</small></span><em>'+meters(dist)+'</em></button>'
  if(before)parts.push(leg('walk','步行到'+line.entry.name,before.len,before.ride?'到码头按 E 上船':'跟随导航，到码头按 E',-1))
  for(const [i,v]of line.lines.entries())parts.push(leg('ship',v.entry.name+' → '+v.exit.name,v.trip.len,v.name+(i+1<line.lines.length?' · 到岸按 E 换船':' · 到岸按 E 下船'),i))
  if(after)parts.push(leg('walk','步行到'+q.to.name,after.len,after.extended?'下船后自动步行，可随时接管':'从栈桥上岸，沿蓝线步行',99))
  const alternativesUI=alternatives.length>1?'<div class="ferrypick">'+alternatives.map(v=>'<button data-act="crossing:'+v.id+'" class="'+(v.id===line.id?'selected':'')+'">'+esc(v.lines[0].name)+'</button>').join('')+'</div>':''
  return '<div class="routebox"><div class="routeheading"><strong>'+type+' '+meters(line.len)+'</strong><small>'+(line.lines.length>1?'换船 1 次':'直达')+(walkLen?' · 步行 '+meters(walkLen):'')+'</small></div>'+
    '<div class="routeactions">'+(before?'<button class="gold" data-act="begin:access">'+icon('walk',15)+' 从起点出发</button>':'')+
    '<button class="'+(before?'':'gold')+'" data-act="begin:sail">'+icon('ship',15)+' 直接登船</button>'+
    '<button data-act="showtrip" title="路线全览" aria-label="路线全览">'+icon('map',15)+'</button></div>'+
    '<p>从'+esc(first.entry.name)+'上船。'+(line.lines.length>1?'在'+esc(first.exit.name)+'换船。':'')+'上船后按 V 看甲板，X 切换倍速。</p></div>'+
    alternativesUI+'<div class="listtitle">分段路线 <small>点选定位</small></div>'+parts.join('')+
    '<div class="pierNote">游戏模拟航线，不含候船时间。实际出行请查询运营方公告。</div>'+waterSuggestions()
}
