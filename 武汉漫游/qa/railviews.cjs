const {check}=require('./browser.cjs')
check(async({p,take,expect,click,delay})=>{
  await click('#start')
  await p.evaluate(()=>{window.__whTest.freeze()})
  const shots=[
    ['cab',1,10,-1,0,0],['cab2',1,10,-1,132,0],['bend',1,8,-1,385,0],
    ['underground',12,1,1,0,0],['tube',12,1,1,272,0],['approach',2,12,1,-86,0],
    ['ride',2,12,1,0,1],['seats',2,12,1,0,2],['door',2,12,1,0,1,1.02],
    ['reverse',2,12,-1,0,0],['elevated',1,17,1,0,1],['eve',1,14,1,134,1,0,1],
    ['switch',5,20,1,552,0],['glow',1,6,1,442,0,0,2],['behind',12,28,-1,0,2],
  ]
  for(let args of shots){
    const n=args[0]
    if(process.argv.length>4&&!process.argv.slice(4).includes(n))continue
    const res=await p.evaluate(([name,line,station,dir,at,view,rot=0,time=0])=>{
      let {app,g,u,r}=__whTest
      const net=app.map.rail
      const start=net.lines.find(l=>l.n===line).list[station]
      const plan=net.service(start,dir)
      app.beginRail(plan)
      let ride=u.ride
      r.period(time,true);ride.view=view;ride.center(u)
      if(rot)ride.look=rot
      if(at!==0){ride.distance=at>0?at:ride.dNext+at;ride.standing=false;ride.speed=17.3}
      ride.sync(u)
      app.draw(.02,true);app.draw(.02,true)
      return [start.name,ride.next?.name,Math.round(ride.at.grade),r.draws,r.triangles]
    },args)
    console.log(n,...res)
    await delay(124)
    await take('carriage-'+n)
    expect.ok(res[3]>1&&res[4]>1200)
  }
})
