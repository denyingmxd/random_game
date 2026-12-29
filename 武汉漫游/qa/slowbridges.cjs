const {check}=require('./browser.cjs')
check(async({p,take,expect})=>{
  const r=await p.evaluate(()=>{
    const {g,app,freeze,u,sites}=__whTest
    freeze()
    const issues=[]
    let n=0
    for(const way of g.slowBridges){
      const q=way.path
      for(const k of [-1,1]){
        const a=q.at(k>0?0:q.len)
        u.moveTo(0,a.x,a.z,0)
        u.x=a.x;u.z=a.z;u.bridge=-1
        u.y=g.surface(a.x,a.z).y
        let count=Math.ceil(q.len/.27)
        for(let i=1;i<=count;i++){
          const s=(k>0?i:count-i)*q.len/count,v=q.at(s)
          u.slide(v.x-u.x,v.z-u.z);n++
          if(Math.hypot(u.x-v.x,u.z-v.z)>.31){
            issues.push([way.sid,k,s|0,u.x,u.z,u.y,v.x,v.z]);break
          }
        }
      }
    }
    const dir=app.map.dir
    return {n,issues,hits:dir.search('中华路3号码头').map(v=>v.name)}
  })
  console.log(r)
  for(const [num,where,tm] of [[1,48,0],[1,111,1],[2,1325,0],[4,400,0],[6,790,1],[6,240,0],[10,26,0]]){
    await p.evaluate(([id,s,t])=>{
      const {g,view}=__whTest
      const r=g.slowBridges.find(v=>v.deck.i===id)
      const at=(s,d)=>{
        let span=r.spans.find(a=>a.start+a.l>=s),q=r.path.at(s)
        return {...q,y:span.a.y+span.slope*(s-span.start)+d}
      }
      view(at(s,1.71),at(s+18,1.26),t,72)
    },[num,where,tm])
    await take('ped-'+num+'-'+where)
  }
  for(const [i,a,b] of [[1,[-21,6.87,-319],[-52,7,-340]],[2,[-66,5.7,-320],[-51,6.31,-342]],[3,[-27,37,-291],[-50,5,-336]]]){
    await p.evaluate(([v,w])=>{
      const pos=([x,y,z])=>({x,y,z})
      __whTest.view(pos(v),pos(w),0,61)
    },[a,b])
    await take('ped-port-'+i)
  }
  expect.deepEqual(r.issues,[])
  expect.deepEqual(r.hits,['中华路3号码头'])
})
