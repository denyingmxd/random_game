// Walkways cross the vehicle graph only at the mapped end nodes. Their
// banks come from the OSM pedestrian/cycle ways. Heights and the joins to
// our simplified cross-sections are reconstructed, not a survey.
import {Path,Grid,project,distance,level,abs,min,max,clamp,mix} from './geo.js'

const bank=p=>({...p,y:level(p.x,p.z)+.168})
function approaches(b,side,nodes,start,lower){
  const k=b.i
  const endpoint=nodes[0], near=b.nearest(endpoint.x,endpoint.z)
  const sign=start?1:-1, edge=b.w/2
  const a=near.s
  if(k===1||k===10){
    // A stair alongside each raised approach, outside the side rail.
    const width=side*(edge+2.144)
    const v=a+sign*3
    const s=a+sign*(k===1?92:41)
    const y=b.height(s)+.164
    const corner=b.at(v,width)
    const path=[bank(endpoint),bank(corner)]
    const N=k===1?8:4
    for(let i=0;i<N;i++){
      const m=mix(v,s,i/N),e=mix(v,s,(i+1)/N),H=mix(path[1].y,y,(i+1)/N)
      path.push({...b.at(e-sign*1.75,width),y:H,steps:true})
      path.push({...b.at(e,width),y:H})
    }
    ;(b.openings??=[]).push({side,s})
    return {nodes:path,s}
  }
  if(k===2){
    const s=start?a+8:b.len
    // The eastern pavement continues 200 m on the bank to Xumei Road.
    const line=start?[bank(endpoint)]:nodes.filter((p,i)=>i===0||b.nearest(p.x,p.z).s>=b.len-.1).map(bank)
    return {nodes:line,s}
  }
  if(k===6){
    const s=start?325:2205
    const half=nodes.filter((p,i)=>!i||sign*(b.nearest(p.x,p.z).s-s)<-4)
    return {nodes:half.map(bank),s}
  }
  if(k===4){
    const s=start?0:b.len
    const half=[]
    for(const p of nodes){
      const q=b.nearest(p.x,p.z)
      if(half.length&&abs(q.off)<32&&sign*(q.s-s)>1)break
      half.push(bank(p))
    }
    return {nodes:half,s}
  }
}
function channel(b,raw,lower){
  let p=[]
  for(let i=0;i<raw.length;i+=2)p.push({x:raw[i]*.5,z:raw[i+1]*.5})
  const near=q=>b.nearest(q.x,q.z)
  const flip=near(p[0]).s>near(p.at(-1)).s
  if(flip)p.reverse()
  const side=Math.sign(near(p[Math.floor(p.length/2)]).off)||1
  const start=approaches(b,side,p,true,lower)
  const end=approaches(b,side,[...p].reverse(),false,lower)
  const under=b.i===6
  const off=side*(under?17.052:b.w*.5-1.337)
  const deck=s=>{
    const v=b.at(s,off)
    if(!under)return {...v,y:b.height(s)+.164,shared:true}
    const r=lower[side<0?0:1],q=r.path.nearest(v.x,v.z)
    return {...v,y:r.roadY(q.s,q.x,q.z)+.147,below:true}
  }
  const middle=[],n=Math.ceil((end.s-start.s)/7)
  for(let i=0;i<=n;i++)middle.push(deck(mix(start.s,end.s,i/n)))
  const transition=(items,top)=>{
    if(b.i!==6)return items
    const path=new Path(items.concat(top).flatMap(v=>[v.x,v.z]))
    const h=items[0].y
    return items.map((p,i)=>{
      const t=path.ds[i]/path.len
      const arch=items[0].x>-3000?Math.sin(t*Math.PI)*4.28:0
      return {...p,y:mix(h,top.y,t)+arch}
    })
  }
  const nodes=[...transition(start.nodes,middle[0]),...middle,...transition(end.nodes,middle.at(-1)).reverse()]
  if(flip)nodes.reverse()
  return {nodes,side}
}
export function installLinks(g){
  g.feet=new Grid(47)
  g.slowBridges=[]
  const lower=g.routes.filter(r=>r.rule&8192).sort((a,b)=>a.sid-b.sid)
  for(const [id,sid,p] of g.data.walkways||[]){
    if(![1,2,4,6,10].includes(id)||id===6&&lower.length!==2)continue
    const b=g.bridges[id],{nodes,side}=channel(b,p,lower)
    const bike=id===4||id===6
    const path=new Path(nodes.flatMap(v=>[v.x,v.z]))
    const r={k:7,f:10,cycle:bike?9:4,rule:1024|128|1,sid,path,side,deck:b,link:true,
      w:bike?2.837:2.42,name:b.name+(id===6?'下层':'')+(bike?'慢行道':'人行道'),spans:[]}
    g.slowBridges.push(r)
    for(let i=1;i<nodes.length;i++){
      const a=nodes[i-1],c=nodes[i],{x,z}=a,X=c.x,Z=c.z
      const l=distance(a,c)
      if(l<.02)continue
      const shared=a.shared&&c.shared
      const segment={x,z,X,Z,a,c,r,l,shared,dx:(X-x)/l,dz:(Z-z)/l,start:path.ds[i-1],
        slope:(c.y-a.y)/l,step:(a.steps||c.steps)&&abs(c.y-a.y)>.5}
      r.spans.push(segment)
      g.feet.put(min(x,X)-2,min(z,Z)-2,max(x,X)+2,max(z,Z)+2,segment)
    }
  }
}
export function linkFloor(g,x,z,h){
  let best=null,score=Infinity
  for(const seg of g.feet.point(x,z)){
    const {a,c,r}=seg
    const q=project(x,z,a.x,a.z,c.x,c.z)
    if(q.d>r.w*.5+.066)continue
    const y=mix(a.y,c.y,q.v)
    const dy=abs(y-(h??(level(x,z)+.17)))
    if(dy>1.325)continue
    const cost=q.d+dy*.224
    if(cost<score){
      score=cost
      best={bridge:seg.shared?r.deck.i:-1,shared:seg.shared,y:seg.shared?y-.131:y,
        wet:false,road:false,promenade:r,ramp:seg.step,d:q.d}
    }
  }
  return best
}
