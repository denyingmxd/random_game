const {check}=require('./browser.cjs')
check(async({p,click,expect})=>{
 await click('#start')
 const report=await p.evaluate(()=>{
   const {g,app,u}=__whTest
   app.debugStop=true
   const net=app.map.buses
   let errors=[],ok=[],dis=[],edges=[],stops=[]
   for(const line of net.lines){
     const rec={rejected:[]}
     const t=net.compile(line,rec)
     if(!t){
       const [id,x,z]=rec.rejected[0]||[],bad=g.collision(x,z,1.6,4)
       errors.push([line.ref,line.id,rec.missing,rec.stop,id,x|0,z|0,bad?.x,bad?.z,bad?.X,bad?.Z, bad?.osm])
       continue
     }
     ok.push(line.id)
     for(const q of t.berths){
       const v=net.dir.resolve(q.call.site)
       const d=Math.hypot(v.dest.x-v.x,v.dest.z-v.z)
       if(d>45)dis.push([v.name,d|0])
       if(!v.dest?.x||!Number.isFinite(v.dest.z))stops.push(v.name)
     }
   }
   return {errors,n:ok.length,places:dis.slice(0,6),nd:dis.length,stops}
 })
 console.log(JSON.stringify(report))
 expect.deepEqual(report.errors,[])
 expect.deepEqual(report.stops,[])
})
