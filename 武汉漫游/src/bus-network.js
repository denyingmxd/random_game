import {Path, Grid, distance, project, min, max, abs, clamp} from './geo.js'
import {prepare} from './roadtrip.js'

const at=(p,i)=>({x:p[i],z:p[i+1]})
const emptyRamp={f:8,k:1,w:9}
// The data holds signed references into the same street graph used by the
// navigator. Leave bridge connectors for the lane solver, which splices
// artificial deck extensions into the approaching carriageway.
function trace(g,line) {
  const steps=[]
  let s=0
  const append=(n,r)=>{
    const d=steps.length?distance(n,steps.at(-1).n):0
    if(steps.length&&d<.01)return
    s+=d
    steps.push({r,n,s})
  }
  for(const key of line.arcs){
    const r=g.routes[abs(key)-1]
    const p=r.path.p,d=key>0?2:-2
    let i=key>0?0:p.length-2
    if(line.id===12714981 && key<0 && r.sid===1592152078)
      while(i>=2 && (p[i]!==5183||p[i+1]!==8198.5))i-=2
    const last=steps.at(-1)
    if(last&&!(r.f&8)&&!(last.r.f&8)&&(r.bridge||last.r.bridge))append(at(p,i),emptyRamp)
    for(;i>=0&&i<p.length;i+=d)append(at(p,i),r)
  }
  // Keep a little run-in and run-out, especially near the edge of the map.
  const a=line.calls[0].s,b=line.calls.at(-1).s
  let lo=1,hi=steps.length-1
  while(lo<hi&&steps[lo].s<a-28)lo++
  while(hi>lo&&steps[hi-1].s>b+25)hi--
  const range=steps.slice(lo-1,hi+1)
  function shorten(step,target){
    const q=range[step],j=range[step?step-1:1]
    const k=clamp((target-q.s)/(j.s-q.s),0,1)
    q.n={x:q.n.x+k*(j.n.x-q.n.x),z:q.n.z+k*(j.n.z-q.n.z)}
    q.s+=(j.s-q.s)*k
  }
  if(range[0].s<a-24)shorten(0,a-24)
  if(range.at(-1).s>b+22)shorten(range.length-1,b+22)
  return range
}
export function pathSlice(path,a,b){
  const start=path.at(a),end=path.at(b)
  const pp=[start.x,start.z]
  for(let i=0;i<path.ds.length;i++)if(path.ds[i]>a+.1&&path.ds[i]<b-.1)pp.push(path.p[i*2],path.p[i*2+1])
  pp.push(end.x,end.z)
  return new Path(pp)
}
function berth(path,site,from,wish){
  let opt=null
  const p=path.p,D=path.ds
  for(let i=1;i<D.length;i++){
    if(D[i]<from)continue
    const j=i*2
    if(abs(p[j]-site.x)>155||abs(p[j+1]-site.z)>155)continue
    const f=project(site.x,site.z,p[j-2],p[j-1],p[j],p[j+1])
    const at=D[i-1]+(D[i]-D[i-1])*f.v
    if(at<from)continue
    const rank=f.d+min(178,abs(wish-at)*.086)
    if(!opt||opt.rank>rank)opt={at,rank,error:f.d}
  }
  return opt
}

export class BusNetwork{
  constructor(g,dir,nav){
    this.nav=nav
    this.g=g
    this.dir=dir
    this.lines=[]
    this.services=new Map()
    this.cache=new Map()
    this.spatial=new Grid(280)
    const [nodes,raw]=g.data.busways||[[],[]]
    const known=new Map((dir?.local||[]).filter(v=>v.cat==='公交').map(v=>[v.osm,v]))
    this.stops=nodes.map(([id,name,x,z],i)=>{
      x*=.1;z*=.1
      const osm='n'+id
      const site=known.get(osm)||{x,z,osm,name,mode:0,kind:'公交站',cat:'公交',area:g.region(x,z)}
      const v={site,x,z,id,name,i,departures:[]}
      this.spatial.put(x,z,x,z,v)
      return v
    })
    for(const [id,ref,full,length,arcs,order] of raw){
      const calls=[]
      const campus=/武大|华农/.test(ref)
      const line={id,ref,full:!!full,length,arcs,calls,campus,i:this.lines.length,
        name:ref+(campus?'号校巴':'路')}
      for(let j=0;j<order.length;j+=2){
        const platform=this.stops[order[j]]
        const q={line,platform,stop:platform,name:platform.name,site:platform.site,x:platform.x,z:platform.z,s:order[j+1],i:calls.length}
        if(j>0)(platform.arrivals??=[]).push(q)
        if(j<order.length-2)platform.departures.push(q)
        calls.push(q)
      }
      line.label=line.name
      line.color=campus?'#387456':['#096e7a','#b24d2e','#345c9c','#725292','#007473','#2b7088'][parseInt(ref.replace(/\D/g,''))%6]
      line.first=calls[0].name
      line.last=calls.at(-1).name
      line.loop=line.first===line.last
      line.distance=calls.at(-1).s-calls[0].s
      this.lines.push(line)
      if(!this.services.has(ref))this.services.set(ref,[])
      this.services.get(ref).push(line)
    }
  }
  nearby(p,r=640){
    const a=[]
    for(const stop of this.spatial.query(p.x,p.z,r)){
      const d=distance(stop,p)
      if(d<=r&&stop.departures.length)a.push({stop,d})
    }
    return a.sort((a,b)=>a.d-b.d)
  }
  segment(line,start=0,end=line.calls.length-1){
    const from=line.calls[start],to=line.calls[end],ride=this.compile(line)
    if(!ride||!from||!to||start>=end)return null
    const a=ride.berths[start].at,b=ride.berths[end].at
    const path=pathSlice(ride.path,a,b)
    return {line,from,to,path,len:path.len,head:'往 '+line.last,edges:line.calls.slice(start+1,end+1).map(v=>({to:v}))}
  }
  build(legs,from=legs[0].from.site,to=legs.at(-1).to.site,entry={},exit={},changeLeg=null){
    let steps=[],paths=[],len=0,count=0
    for(let l of legs){
      if(steps.length)steps.push({change:true,from:steps.at(-1).to,to:l.from,walk:changeLeg})
      steps.push(l)
      paths.push(...l.path.p)
      len+=l.len;count+=l.edges.length
    }
    const path=new Path(paths)
    return {bus:true,from,to,legs,steps,entry:{site:legs[0].from.site,...entry},exit:{site:legs.at(-1).to.site,...exit},
      len,count,route:{path,len},changeLeg}
  }
  service(line,from=0,to=line.calls.length-1){
    const seg=this.segment(line,from,to)
    return seg&&this.build([seg])
  }
  transfers(platform){
    if(platform.links)return platform.links
    // At the same interchange platforms can have separate OSM nodes.
    // Limit the walking radius and keep only short transfers.
    const a=[]
    for(const p of this.spatial.query(platform.x,platform.z,305)){
      if(!p.departures.length)continue
      const d=distance(p,platform)
      if(d<305)a.push({d,p})
    }
    return platform.links=a
  }
  // Search a direct journey or one change. A cheap geometric pass narrows
  // the set before trying real foot routes to all three access points.
  plan(a,b,noChange=false){
    const dir=this.dir,nav=this.nav
    const from=dir.resolve(a),to=dir.resolve(b)
    const start=from.dest||from,goal=to.dest||to
    const span=distance(start,goal)
    if(span<120)return {error:'起终点很近，试试步行。'}
    const errors={error:'附近没有找到可直达或换乘一次的公交。试试地铁、驾车或换个起点。'}
    const range=min(1850,span*.65+150)
    const options=p=>this.spatial.query(p.x,p.z,range).map(s=>({s,d:distance(p,s)})).filter(v=>v.d<=range).sort((a,b)=>a.d-b.d).slice(0,26)
    const ends=new Map(),near=options(start),answers=[]
    for(const {s,d} of options(goal))for(const call of s.arrivals||[]){
      if(!ends.has(call.line))ends.set(call.line,[])
      ends.get(call.line).push({call,d})
    }
    const deliver=(entry,f,t,m,d,h=0)=>{
      const changed=!!m,x=m||f
      for(const {call:y,d:last} of ends.get(x.line)||[]){
        if(x.i>=y.i)continue
        const road=y.s-x.s+(changed?t.s-f.s:0)
        const walk=d+last+h
        if(road>span*4+3100||walk>span*1.1+140)continue
        const board=y.i-x.i+(changed?t.i-f.i:0)
        const cost=road/10.5+board*15+walk/1.2+(changed?322:0)
        answers.push({f,t,m,y,cost,d,last,h})
      }
    }
    for(const {s,d} of near)for(const f of s.departures){
      deliver(s,f,null,null,d)
      if(noChange)continue
      for(let i=f.i+1;i<f.line.calls.length;i++){
        const t=f.line.calls[i]
        for(const {p,d:h} of this.transfers(t.platform)){
          for(const m of p.departures)if(m.line.ref!==f.line.ref&&ends.has(m.line))deliver(s,f,t,m,d,h)
        }
      }
    }
    if(!answers.length)return errors
    answers.sort((a,b)=>a.cost-b.cost)
    const tries=new Map()
    function foot(u,v,straight){
      if(straight<26)return {site:v,meters:straight}
      const key=[u.uid??u.name,u.x,u.z,v.uid??v.name,v.x,v.z].join('|')
      if(tries.has(key))return tries.get(key)
      const leg=nav.find(dir.resolve(u),dir.resolve(v),true)
      const meters=leg?leg.len+leg.fromGap+leg.toGap:Infinity
      const res=leg&&meters<max(3*straight,straight+400)&&leg.fromGap<129&&leg.toGap<129?
        {site:v,meters,leg}:null
      tries.set(key,res)
      return res
    }
    let best=null,cost=Infinity,combos=0
    const used=new Set()
    for(const r of answers){
      if(r.cost>cost+60||combos>21)break
      const {f,t,m,y,d,last,h}=r
      const key=[f.site.name,t?.site.name,m?.site.name,y.site.name].join('/')
      if(used.has(key))continue
      used.add(key);combos++
      const on=foot(from,f.site,d)
      if(!on)continue
      const off=foot(y.site,to,last)
      if(!off)continue
      const change=m?foot(t.site,m.site,h):null
      if(m&&(!change||change.meters>555))continue
      const val=r.cost+(on.meters+off.meters+(change?.meters||0)-d-last-h)/1.3
      if(val<cost){
        cost=val
        best={legs:[[f,t||y],...(m?[[m,y]]:[])],on,off:{...off,site:y.site},change}
      }
    }
    if(!best)return errors
    const legs=best.legs.map(([s,t])=>this.segment(s.line,s.i,t.i))
    if(legs.some(l=>!l))return errors
    return this.build(legs,from,to,best.on,best.off,best.change)
  }
  skeleton(line){
    if(!line.shape){
      const steps=trace(this.g,line),start=steps[0].s
      const path=new Path(steps.flatMap(v=>[v.n.x,v.n.z]))
      line.shape=pathSlice(path,line.calls[0].s-start,line.calls.at(-1).s-start)
    }
    return line.shape
  }
  compile(line,report=null){
    if(this.cache.has(line))return this.cache.get(line)
    const steps=trace(this.g,line)
    const skip=new Set()
    const t={publicBus:true,steps,rejected:report?.rejected}
    const ride=prepare(this.g,t,skip,line)
    if(!ride){
      if(report)report.missing=Array.from(skip,r=>r.sid)
      return null
    }
    const positions=[]
    let from=0
    for(const call of line.calls){
      const wish=ride.len*(call.s-steps[0].s)/(steps.at(-1).s-steps[0].s)
      const result=berth(ride.path,call.platform,from,wish)
      if(!result||result.error>103){
        if(report)report.stop=[call.name,call.i,from|0,wish|0,result?.error|0]
        return null
      }
      positions.push({...result,call})
      from=result.at+10
    }
    ride.berths=positions
    if(this.cache.size>4)this.cache.delete(this.cache.keys().next().value)
    this.cache.set(line,ride)
    return ride
  }
}
