// Field heights are a local flattening of the relief grid. Keep the exact
// court location, long axis and nominal size from the mapped geometry.
const {abs,min,max,hypot,sin,cos,PI,floor}=Math
let graded=new Map()
const bucket=(x,z)=>floor(x/128)*2048+floor(z/128)
const insert=(map,p,r)=>{
  for(let x=floor((p.x-r)/128);x<=floor((p.x+r)/128);x++)for(let z=floor((p.z-r)/128);z<=floor((p.z+r)/128);z++){
    const k=x*2048+z
    let a=map.get(k)
    if(!a)map.set(k,a=[])
    a.push(p)
  }
}
export function fieldDistance(p,x,z){
  const u=(x-p.x)*p.c+(z-p.z)*p.s,v=(z-p.z)*p.c-(x-p.x)*p.s
  if(p.track)return hypot(u,max(0,abs(v)-p.straight*.5))-p.w*.5
  const a=abs(u)-p.w*.5,b=abs(v)-p.l*.5
  return a>0&&b>0?hypot(a,b):max(a,b)
}
// Test separating axes of two oriented rectangles. A shared 8 m terrain
// triangle can straddle their edges, even with a strip of grass between.
function apart(p,q){
  const u=abs((q.x-p.x)*p.c+(q.z-p.z)*p.s),v=abs((q.z-p.z)*p.c-(q.x-p.x)*p.s)
  const c=abs(q.c*p.c+q.s*p.s),s=abs(q.s*p.c-q.c*p.s)
  return u>(p.w+q.w*c+q.l*s)*.5+22.77||v>(p.l+q.w*s+q.l*c)*.5+22.77
}
function fitPitch(p,ring){
  // Preserve the surveyed centre and axis. Paint just inside the innermost
  // running lane, even on partially misregistered soccer rectangles.
  let size=1
  for(let a of [-1,1])for(let b of [-1,1]){
    while(size>.8 && fieldDistance(ring,...p.at(a*p.w*.5*size,b*p.l*.5*size))>ring.round-ring.w*.5-.57)size-=.005
  }
  p.w*=size;p.l*=size
}
export function setupFields(g,level){
  graded=new Map()
  const all=g.courtGrid=new Map()
  const pitches=[]
  g.trackById=new Map()
  for(let [id,kind,x,z,w,l,t,lanes]of g.data.courts||[]){
    if(g.wet(x,z))continue
    const c=cos(t),s=sin(t),track=kind==='running',straight=l-w
    const p={id,kind,x,z,w,l,c,s,t,lanes,track,straight,y:level(x,z),r:hypot(w,l)*.5+6}
    p.at=(a,b)=>[x+a*c-b*s,z+b*c+a*s]
    // Match fields to ovals using their centres, not bounding-box corners.
    if(track){
      const duplicate=pitches.some(q=>q.track&&hypot(q.x-x,q.z-z)<w*.15&&abs(q.l-l)<l*.18)
      if(duplicate)continue
      p.lanes=min(p.lanes,Math.max(2,floor(w*.146)))
      p.width=min(1.22,w*.142/p.lanes)
      p.round=w*.5-p.lanes*p.width
      g.trackById.set(id,p)
    }
    pitches.push(p)
  }
  pitches.sort((a,b)=>b.track-a.track||b.l-a.l)
  const parent=new Map(),regions=new Map()
  const root=p=>{
    let q=parent.get(p)
    if(!q)return p
    while(parent.has(q))q=parent.get(q)
    parent.set(p,q)
    return q
  }
  for(let i=0;i<pitches.length;i++){
    const p=pitches[i]
    for(let j=0;j<i;j++){
      const q=pitches[j]
      if(abs(p.x-q.x)>p.r+q.r+11||abs(p.z-q.z)>p.r+q.r+11||apart(p,q)||apart(q,p))continue
      if(q.track&&p.kind==='soccer'&&fieldDistance(q,p.x,p.z)<=0&&!p.oval){
        p.oval=q.id
        q.football=true
        fitPitch(p,q)
      }
      const a=root(p),b=root(q)
      if(a!==b)parent.set(a,b)
    }
    insert(all,p,p.r+4)
  }
  for(const p of pitches){
    const q=root(p)
    if(!regions.has(q))regions.set(q,{list:[],area:0,y:0,hi:0,lo:Infinity})
    const region=regions.get(q),w=p.w*p.l
    region.list.push(p)
    region.area+=w;region.y+=p.y*w
    for(let a of [-1,0,1])for(let b of [-1,0,1]){
      let y=level(...p.at(a*(.5*p.w+11),b*(.5*p.l+11)))
      region.hi=max(region.hi,y);region.lo=min(region.lo,y)
    }
  }
  for(const {list,area,y,hi,lo} of regions.values()){
    if(hi<3.804)continue
    const h=list[0].track?list[0].y:y/area
    for(let p of list){
      p.y=h
      p.margin=max(17,min(57,max(hi-h,h-lo)*3.5))
      insert(graded,p,p.r+p.margin+14)
    }
  }
  g.courts=pitches
}
export function playLevel(x,z,base){
  const fields=graded.get(bucket(x,z))
  if(!fields)return base
  let s=0,h=base,dh=0,weight=0
  for(const p of fields){
    if(abs(p.x-x)>p.r+p.margin+10||abs(p.z-z)>p.r+p.margin+10)continue
    const d=fieldDistance(p,x,z)
    if(d<11.35)return p.y
    const a=1-(d-11.35)/p.margin
    if(a>0){
      if(a>s){s=a;h=p.y}
      const w=a*a/(1-a+.001)
      dh+=p.y*w;weight+=w
    }
  }
  if(weight>0)h=dh/weight
  return base+(h-base)*s*s*(3-2*s)
}
export function inField(g,x,z,r=.1){
  const fields=g.courtGrid?.get(bucket(x,z))
  if(fields)for(const p of fields)if(fieldDistance(p,x,z)<r)return p
}
export function trackPoint(p,dist,lane=1){
  const radius=p.round+(min(p.lanes-1,max(lane,0))+.5)*p.width
  const L=p.straight,half=L+PI*radius
  let q=dist%(half*2)
  if(q<0)q+=half*2
  let d=1
  if(q>half){d=-1;q-=half}
  const a=max(0,(q-L)/radius),u=cos(a)*radius*d,v=(q<L?q-L*.5:L*.5+sin(a)*radius)*d
  const [x,z]=p.at(u,v)
  return {x,z,y:p.y+.148,yaw:p.t+(d>0?PI:0)+a}
}
