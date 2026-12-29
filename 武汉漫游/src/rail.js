import { Path, angle, clamp, distance, max, min, abs, level, PI, smooth } from './geo.js'

// A station may have several platforms, and the station centre may be
// hundreds of metres from a platform. Keep physical and transfer nodes distinct.
const streetChanges = [
  ['武汉火车站', '武汉站东广场', '武汉站西广场'],
  ['复兴路', '紫阳湖'],
  ['武昌火车站', '武昌站东广场'],
  ['汉口火车站', '汉口站北广场'],
]
const streetPairs = new Set(['丹水池','兴业路'])
const addPath=(pts,p)=>{
  if(pts.length && Math.hypot(p.x-pts.at(-2),p.z-pts.at(-1))<.04)return
  pts.push(p.x,p.z)
}
const append=(p,path)=>{
  if(path)for(let i=0;i<path.p.length;i+=2)addPath(p,{x:path.p[i],z:path.p[i+1]})
}
function arc(path,a,b,dir){
  // Accumulate on an unwrapped axis so a round trip has no 60 km seam.
  let wrap = dir*(b-a)<.01
  const out=[]
  addPath(out,path.at(a))
  const values=dir>0?path.ds:[...path.ds].reverse()
  for(let pass=0;pass<=(wrap?1:0);pass++){
    for (const s of values) {
      if(!pass && dir*(s-a)<=0)continue
      if((!wrap||pass) && dir*(b-s)<=0)continue
      addPath(out,path.at(s))
    }
  }
  addPath(out,path.at(b))
  return new Path(out)
}
export const lineLabel = (n)=>n===21?'阳逻线':n+' 号线'
export const linePill = (line)=>'<b class="linepill" style="--line:'+line.color+'">'+line.label+'</b>'
export const wrapS = (line,s)=>line.ring ? ((s%line.path.len)+line.path.len)%line.path.len : clamp(s,0,line.path.len)
export const railPoint=(line,d,dir=1,off=0)=>{
  const path=line.path, s=wrapS(line,d)
  const q=path.at(s),a=path.at(wrapS(line,d-dir*10)),b=path.at(wrapS(line,d+dir*10))
  q.yaw=angle(b.x-a.x,b.z-a.z)
  q.x+=Math.cos(q.yaw)*off
  q.z+=Math.sin(q.yaw)*off
  let above=-Infinity
  for(const [a,b] of line.hi)above=max(above,min(a===0?1e5:s-a,b>path.len-1?1e5:b-s))
  q.sky=above>=0
  q.grade=above
  q.y=-12+smooth((above+168)/329)*(level(q.x,q.z)+12+line.height)
  return q
}
export const serviceText=(line,dir)=>{
  if(line.ring)return dir===line.inner?'内环 · 顺时针':'外环 · 逆时针'
  return '往 '+(dir>0?line.list.at(-1):line.list[0]).name
}
function addChange(a,b,outside){
  if(a===b||a.line===b.line)return
  const d=distance(a,b)
  const time=outside ? max(360,145+d*1.08) : max(180,135+d*.94)
  a.links.push({from:a,to:b,change:true,walk:true,outside,d,time})
}
export class RailNetwork{
  constructor(g,dir,nav){
    this.g=g
    this.dir=dir
    this.nav=nav
    this.lines=[]
    this.stops=new Map()
    this.nodes=[]
    this.footpaths=new Map()
    for(const site of dir.metro){
      const name=site.name.replace(/地铁站$/,'')
      this.stops.set(name,{name,site,platforms:[],exits:[],x:site.x,z:site.z})
    }
    for(const v of dir.local)if(v.kind==='地铁口'){
      const stop=this.identify(v)
      if(stop)stop.exits.push(v)
    }
    for(const [n,color,names,parts] of g.data.subway){
      const {s,hi,en,platforms}=g.data.rail[n]
      const path=new Path(parts[0])
      const line={n,color,label:lineLabel(n),path,list:[],ring:n===12,hi,height:n===1?12.6:n===5?15.4:12.9}
      this.lines.push(line)
      let area=0
      for(let j=2; j<path.p.length;j+=2)area+=path.p[j-2]*path.p[j+1]-path.p[j]*path.p[j-1]
      line.inner=area>0?1:-1
      for(let i=0;i<names.length;i++){
        const name=names[i],stop=this.stops.get(name)
        const node={...railPoint(line,s[i]),s:s[i],stop,name,line,i,id:this.nodes.length,en:en[i],osm:platforms[i],links:[]}
        line.list.push(node)
        this.nodes.push(node)
        stop.platforms.push(node)
      }
      const last=line.list.length-1
      for(const node of line.list){
        for(const dir of [-1,1]){
          let j=node.i+dir
          if(!line.ring && (j<0||j>last))continue
          let other=line.list[(j+last+1)%(last+1)]
          const len=(dir*(other.s-node.s)+path.len)%path.len
          const time=32+len/(line.n===19?25:16.7)+23
          node.links.push({from:node,to:other,line,dir,len,time})
        }
      }
    }
    for (const stop of this.stops.values())for(const a of stop.platforms)for(const b of stop.platforms)
      addChange(a,b,streetPairs.has(stop.name))
    for(const names of streetChanges){
      for(const k of names)for(const j of names)if(k!==j){
        for(const a of this.stops.get(k).platforms)for(const b of this.stops.get(j).platforms)addChange(a,b,true)
      }
    }
  }
  identify(p){
    if(!p)return null
    if(p.stop?.platforms)return p.stop
    if(p.platforms)return p
    if(p.kind==='地铁站')return this.stops.get(p.name.replace(/地铁站$/,''))
    if(p.kind==='地铁口'){
      let best=null
      for(const stop of this.stops.values()){
        if(p.name.startsWith(stop.name) && distance(stop,p)<670 && (!best||stop.name.length>best.name.length))best=stop
      }
      return best
    }
    return null
  }
  nearby(p,limit=4){
    return [...this.stops.values()].map(stop=>{
      const exits=stop.exits.length ? stop.exits : [stop.site]
      let best=exits[0]
      for(const v of exits)if(distance(p,v)<distance(p,best))best=v
      return {stop,site:best,d:distance(p,best)}
    }).sort((a,b)=>a.d-b.d).slice(0,limit)
  }
  entrances(p,arrive){
    const fixed=this.identify(p)
    if(fixed) return [{stop:fixed,site:this.dir.resolve(p.site||p),d:0,seconds:0}]
    const place=this.dir.resolve(p)
    const entries=this.nearby(place.dest||place,6)
    const maxDist=max(850,entries[0].d*1.62)
    return entries.filter((e,i)=>e.d<=maxDist||i===0).slice(0,4).map(e=>{
      const site=this.dir.resolve(e.site)
      const a=arrive?site:place,b=arrive?place:site
      const key=[a.x,a.z,b.x,b.z].map(Math.round).join('/')
      let leg=this.footpaths.get(key)
      if(leg===undefined){
        leg=e.d<32||e.d>3500?null:this.nav.find(a,b,true)
        if(leg&&(leg.fromGap>130||leg.toGap>130))leg=null
        if(this.footpaths.size>96)this.footpaths.clear()
        this.footpaths.set(key,leg)
      }
      const d=leg ? leg.len+leg.fromGap+leg.toGap : e.d
      const seconds=leg ? d/1.31 : d<35 ? d/1.33 : d*1.49+130
      return {stop:e.stop,site,d,seconds,leg,approx:!leg&&e.d>=35}
    })
  }
  // Multi-source Dijkstra. Changes are links between platforms, walking to
  // an entrance is priced at each end. A valid result has at least one ride.
  plan(from,to, simple=false){
    if(!from||!to)return null
    if(distance(from,to)<3)return {error:'起点和终点太近，可直接步行。'}
    const starts=this.entrances(from,false), ends=this.entrances(to,true)
    const goal=new Map(ends.map(e=>[e.stop,e]))
    const best=new Map(), todo=[]
    const relax=(v,t,start,prev,edge,rode)=>{
      const k=v.id*2+(rode?1:0)
      if(t>=(best.get(k)??Infinity))return
      best.set(k,t);todo.push({v,t,start,prev,edge,rode,k})
    }
    for (const e of starts)for (const v of e.stop.platforms)relax(v,e.seconds,e,null,null,false)
    let win=null, cost=Infinity
    while(todo.length){
      let i=0
      for(let j=1;j<todo.length;j++)if(todo[i].t>todo[j].t)i=j
      const u=todo[i]
      todo[i]=todo.at(-1);todo.pop()
      if(u.t!==best.get(u.k)||u.t>=cost)continue
      const target=goal.get(u.v.stop)
      if(u.rode&&target&&target.stop!==u.start.stop&&u.t+target.seconds<cost){
        cost=u.t+target.seconds
        win={u,target}
      }
      for(const e of u.v.links){
        if(e.change&&u.edge?.change)continue
        if(e.to===u.edge?.from)continue
        relax(e.to,u.t+e.time+(e.change?(simple?1200:75):0),u.start,u,e,u.rode||!e.change)
      }
    }
    if(!win)return {error:'这些地点没有合适的地铁区间，试试步行或驾车。'}
    const edges=[]
    for(let q=win.u;q.prev;q=q.prev)edges.push(q.edge)
    return this.itinerary(edges.reverse(),win.u.start,win.target,from,to)
  }
  // Direct in-game service on one line, including one full circuit.
  service(node,dir,target){
    const edges=[]
    if(!target)target=node.line.ring?node:dir>0?node.line.list.at(-1):node.line.list[0]
    let a=node
    do{
      const e=a.links.find(e=>e.dir===dir&&!e.change)
      if(!e||edges.length>node.line.list.length)return null
      edges.push(e);a=e.to
    }while(a!==target)
    const single=q=>({stop:q.stop,site:this.dir.resolve(q.stop.site),d:0,seconds:0})
    return this.itinerary(edges,single(node),single(a),node.stop.site,a.stop.site)
  }
  itinerary(edges,entry,exit,from,to){
    let steps=[], legs=[], metres=0, stops=0, seconds=entry.seconds+exit.seconds
    const pts=[]
    addPath(pts,from)
    append(pts,entry.leg?.path)
    addPath(pts,entry.site)
    let current=null
    for(const e of edges){
      seconds+=e.time
      if(e.change){
        current=null
        steps.push(e)
        addPath(pts,e.from);addPath(pts,e.to)
        continue
      }
      if(!current){
        const {dir,line}=e
        current={line,dir,from:e.from,edges:[],len:0,head:serviceText(line,dir),index:legs.length}
        steps.push(current);legs.push(current)
      }
      const path=arc(e.line.path,e.from.s,e.to.s,e.dir)
      current.edges.push({...e,path})
      current.len+=e.len
      current.to=e.to
      append(pts,path)
      metres+=e.len;stops++
    }
    for(const leg of legs)leg.path=arc(leg.line.path,leg.from.s,leg.to.s,leg.dir)
    addPath(pts,exit.site)
    append(pts,exit.leg?.path)
    addPath(pts,to)
    return {from,to,rail:true,steps,legs,stops,metres,seconds,entry,exit,walk:false,
      route:{path:new Path(pts),len:metres,rail:true}}
  }
}
