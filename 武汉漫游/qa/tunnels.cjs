const { check } = require('./browser.cjs')
check(async ({ p, click, take, expect, delay }) => {
  await click('#start')
  const shots = [
    ['fork3',388433250,1707,0],['arm',425879120,65,1],['arm2',425879126,68,1],
    ['split',629739868,2787,1],['out',629739868,2816,0],['upper',978034079,1403,0],
    ['sign',629739868,116,0],['mouth2',103942908,23,1],
    ['board',388433250,1505,1],['arrow',629739868,2672,0],['vent',978034078,266,0],
    ['exitmark',388433250,5521,0],['lane',264411350,337,0],
    ['portal',388433255,37,0],['mouth',388433255,74,1],['fork',388433250,1596,0],
    ['fork2',388433250,1638,1],['exit',388433250,6497,0],['river',264411350,1210,0],
    ['rail',629739868,942,1],['hill',978034078,482,0],['return',425879115,5799,0],
    ['tower',-1,3268,1],['deck',-1,3070,0],['ship',-2,3521,0],
    ['train',-2,3470,1],['overview',-2,3630,2],['night',-2,3630,3],
  ]
  for(const [name,id,s,mode] of shots){
    if(process.argv.length>4&&!process.argv.slice(4).includes(name))continue
    let res=await p.evaluate(([id,s,mode])=>{
      const { app,g,u,r,view,life }=window.__whTest
      app.debugStop=true
      const b=g.bridges.find(b=>b.type==='tianxing')
      if(id===-2){
        const cam=b.at(s-[52,129,375,425][mode],-[98,102,646,546][mode])
        const aim=b.at(mode===1?s+145:s+62)
        life.time=0
        view({...cam,y:[5,26,158,152][mode]},{...aim,y:[63,34,61,73][mode]},mode===3?2:0,[66,29,64,66][mode])
      }else{
        const v=g.routes.find(v=>v.sid===id&&v.tube)
        const q=id===-1?b.place(s,6):v.path.at(s)
        u.reset(1,id===-1?q:{...q,y:v.roadY(s,q.x,q.z),bridge:-1})
        u.view=mode
        app.modeChanged()
        app.closeToast()
        app.draw(.02,true);app.draw(.02,true)
      }
      return [r.draws, r.triangles]
    },[id,s,mode])
    expect.ok(res[0]>0&&res[1]>1000)
    await delay(160)
    await take('tube-'+name)
    console.log(name,...res)
  }
})
