const {check}=require('./browser.cjs')
check(async({p,delay,take,expect})=>{
  const data=await p.evaluate(()=>{
    const {g,app}=window.__whTest
    return {remodeled:g.build.filter(b=>b.site==='platform').length,
      names:g.viaducts.map(q=>[q.n,q.stations.length]),plaques:app.r.signs.counts}
  })
  console.log(data)
  for (const [name,n,i,d,off,h,target,tm] of [
    ['station',1,11,0,-103,59,71,0],['street',1,10,-93,12,1.8,74,0],
    ['cab',1,10,-142,2.05,15.18,61,0],['platform',1,11,-14,2.05,15.18,13,0],
    ['inside',1,1,4,2.05,15.18,7,0],['line',5,2,-82,56,45,72,1],
    ['train',1,10,-150,55,30,113,0],['over',1,10,-431,2.05,15.18,40,0],
    ['dusk',1,9,-448,2.05,15.18,27,2],['nant',5,0,-201,2.05,18.12,70,0],
    ['night',1,4,-310,110,97,190,2],
  ]){
    if(process.argv.length>4&&!process.argv.slice(4).includes(name))continue
    const info=await p.evaluate(([n,i,d,off,h,target,tm])=>{
      const {view,g,life,r}=window.__whTest
      const l=g.viaducts.find(a=>a.n===n)
      const v=l.stations[i],s=v.s+d,e=l.hi[0][1]-l.hi[0][0]
      life.time=(e+s+target+44-e*.116)/16.8+(off===2.05?42:0)
      const eye={...l.path.at(s,off),y:h+3.8}
      const q={...l.path.at(s+target,off===2.05?2.05:0),y:3.8+l.height+(off===2.05?1.3:2)}
      view(eye,q,tm,65)
      return [v.name,r.draws,r.triangles]
    },[n,i,d,off,h,target,tm])
    console.log(name,...info)
    await delay(100)
    await take('rail-'+name)
  }
})
