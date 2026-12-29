import {bbox,polyInside,distance,min,angle,meters} from './geo.js'
import {landing} from './pilot.js'

export function collectGrounds(dir) {
  const links=new Map()
  for(const v of dir.all)if(v.osm&&v.cat!=='道路')links.set(v.osm,v)
  const zones=[]
  for(const [id,[shape,doors,items]]of Object.entries(dir.g.data.grounds||{})){
    const parent=links.get(id)
    if(!parent)continue
    const area=bbox(shape)
    const gates=doors.flatMap(([uid,priority])=>links.has(uid)?[{site:links.get(uid),priority}]:[])
    let list=items.map(u=>links.get(u)).filter(Boolean)
    const school=parent.kind==='大学'||parent.cat==='教育'&&/大学|学院/.test(parent.name)
    for(const site of dir.primary){
      if(site===parent||site.bridge||site.mode===2)continue
      if(site.x<area.x-25||site.x>area.X+25||site.z<area.z-25||site.z>area.Z+25)continue
      if(polyInside(site.x,site.z,shape)&&!list.includes(site))list.push(site)
    }
    const zone={parent,area,shape,gates,list,school}
    for(const v of list){
      if(v===parent)continue
      if(!v.group||school)v.group=zone
    }
    for(const {site} of gates)site.group=zone
    parent.estate=zone
    zones.push(zone)
  }
  // Keep location records serializable for bookmarks and route exports.
  for(const v of dir.all)for(const k of ['group','estate'])if(v[k]){
    Object.defineProperty(v,k,{value:v[k],writable:true,configurable:true,enumerable:false})
  }
  return zones
}
export function outside(g,p,zone){
  if(!zone?.gates?.length)return
  let target=null,score=Infinity
  for(const {site:v,priority} of zone.gates){
    const car=g.nearest(v.x,v.z,{maxKind:5,radius:112,valid:r=>!(r.rule&13)&&r.k>0&&!(r.f&24)})
    if(!car)continue
    const s=car.d+min(147,distance(v,p)*.078)-priority*47+(v.note?.includes('受限')?30:0)
    if(s<score){score=s;target={x:car.x,z:car.z,name:v.name+'附近',gate:v.osm}}
  }
  return target
}
export function coordinate(g,raw){
  const q=String(raw||'').normalize('NFKC').trim()
  const match=q.match(/^(?:WGS\s*[-_]?\s*84\s*[:：]?\s*)?(\d{2,3}(?:\.\d+)?)\s*°?\s*[NE]?\s*[,，、;；/\s]+\s*(\d{2,3}(?:\.\d+)?)\s*°?\s*[NE]?$/i)
  if(!match)return
  let a=Number(match[1]),b=Number(match[2])
  if(b>90)[a,b]=[b,a]
  const [lon,lat,w,h]=g.data.projection
  const x=(a-lon)*w,z=(lat-b)*h
  if(!g.inside(x,z,18))return null
  return dropAt(g,{x,z},true)
}
export function dropAt(g,pos,gps=false){
  const {x,z}=pos,span=g.nearbyBridge(x,z,0),wet=!span&&g.wet(x,z)&&g.surface(x,z).wet
  let m=wet?2:span?1:0
  const dest=wet?{x,z,yaw:0}:span?span.b.place(span.s,0):landing(g,x,z,0)
  const gap=distance(pos,dest)
  if(m===0&&gap>1)dest.yaw=angle(x-dest.x,z-dest.z)
  const name=g.landmarkName(x,z),r=g.nearest(x,z,{named:true,maxKind:6,radius:150})
  const nearby=r?.r.name
  const desc=wet?'水面 · 可以登船':span?'桥上 · 可以驾车':gap>2?'移到附近空地，距标记 '+meters(gap):'可在这里步行'
  return {x,z,area:g.region(x,z),name:name||nearby||'地图选点',dest,mode:m,
    kind:gps?'经纬度定位':'地图选点',cat:'地标',rank:100,free:true,
    note:gps?'WGS84 经纬度':'',desc:(nearby&&nearby!==name?nearby+'附近 · ':'')+desc}
}
export function drawBorder(c,f,zone) {
  if(!zone)return
  c.save()
  c.beginPath()
  const p=zone.shape
  for(let i=0;i<p.length;i+=2){
    const [u,v]=f(p[i],p[i+1])
    if(!i)c.moveTo(u,v)
    else c.lineTo(u,v)
  }
  c.closePath()
  c.fillStyle='#0a94801c'
  c.fill()
  c.strokeStyle='#fffcf3ca';c.lineWidth=4.7;c.stroke()
  c.setLineDash([7,3])
  c.strokeStyle='#05786a';c.lineWidth=2.35;c.stroke()
  c.restore()
}
