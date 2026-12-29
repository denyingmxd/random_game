const {check}=require('./browser.cjs')
check(async({p,take,click,delay,expect})=>{
  await click('#start')
  console.log(await p.evaluate(()=>{
    const {r,g,app}=window.__whTest
    const props=[...g.transitProps.values()]
    const rail=app.map.rail
    const read=app.map.dir
    const byname=a=>read.all.find(v=>v.name===a)
    const bad=props.filter(b=>!b.label)
    window.showShelf=(name,time,eye)=>{
      const {r,g,app,u,life,view}=window.__whTest
      if(!byname(name))return 'no entry '+name
      const v=read.resolve(byname(name))
      const b=g.transitProps.get(v.osm)
      if(!b)return 'no prop '+name
      const h=g.surface(b.x,b.z).y
      const a=b.t
      const [x,z]=[b.x,b.z]
      const pos=eye?{x:x-Math.sin(a)*eye,z:z+Math.cos(a)*eye,y:h+2.08}:{...v.dest,y:v.dest.y+1.85}
      view(pos,{x,y:h+2.28,z},time,64)
      return [name,b.roof,b.label[0].toFixed(3),Math.hypot(b.x-v.x,b.z-v.z).toFixed(2),Math.hypot(v.dest.x-v.x,v.dest.z-v.z).toFixed(2)]
    }
    const st=app.dressing.transit
    return {props:st,bad:bad.length,road:app.dressing.sg.roads.size,atlas:[r.signs.dict.size,r.signs.counts,r.signs.missed,r.signs.used,r.signs.small.size],stations:rail.stops.size,exits:read.local.filter(q=>q.kind==='地铁口').length}
  }))
  let i=0
  for(const name of ['街道口站C口','司门口黄鹤楼站C口','循礼门地铁站','街道口站A口','中南路站D口','积玉桥站C口','宝通寺站A口']){
    const info=await p.evaluate(([name,i])=>showShelf(name,i===3?2:0,i===0||i===6?12:0),[name,i])
    console.log(info)
    if(Array.isArray(info))await take('way-'+i)
    i++
  }
})
