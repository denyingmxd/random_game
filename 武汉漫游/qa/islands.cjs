const {check}=require('./browser.cjs')
check(async({p,click,take,expect})=>{
  await click('#start')
  const status=await p.evaluate(()=>{
    const {sites,app,u,g}=__whTest
    const site=sites.find(q=>q.name==='东湖彩旦')
    u.moveTo(0,site.dest.x,site.dest.z,site.dest.yaw)
    const start=u.viewpoint()
    app.command('observe')
    app.debugStop=true
    return [u.lookout?.name,u.y,start?.name]
  })
  console.log(status)
  expect.equal(status[0],'东湖彩旦')
  for(let sec of [0,5,11]){
    const y=await p.evaluate(sec=>{
      const {app,u}=__whTest
      for(let i=0;i<60*sec;i++)u.update(1/60,{forward:0,side:0,lx:0,ly:0,rise:0,brake:false})
      app.hud?.(true)
      app.draw(.016,true)
      return u.y
    },sec)
    if(sec===11)expect.ok(y>=154.4)
    await take('balloon-'+sec)
  }
  expect.ok(await p.evaluate(()=>{
    const {app,u}=__whTest
    app.command('observe')
    return !u.lookout&&u.y<6&&Math.abs(u.x-9295)<.1
  }))
  const shots=[['bay',9207,127,-2172,9436,5,-2210,0,49],['red',9144,177,-2384,9286,136,-2431,0,48],
    ['air',9160,205,-2724,9374,22,-2119,1,45],['airday',8970,187,-2510,9337,110,-2388,0,42],
    ['shore',9376,11,-2185,9405,4,-2191,1,63],['sand',9434,6.11,-2183,9403,6,-2191,0,53],
    ['dock',9806,21,-2096,9774,1,-2019,0,53],['deck',9756.7,3,-2039.6,9737,3.14,-1988,0,56],
    ['row',9901,56,-1831,9796,5,-2029,0,58],
    ['base',9295,6.3,-2419,9286,15,-2431,3,87],
    ['lake',7275.6,6.16,483,7294.5,1,421.5,0,63],['dawn',7244.72,2.55,412.61,7297.4,4.1,417.84,3,45]]
  for(let [name,...args]of shots){
    if(process.argv.length>4&&!process.argv.slice(4).includes(name))continue
    await p.evaluate(([x,y,z,X,Y,Z,t,f])=>__whTest.view({x,y,z},{x:X,y:Y,z:Z},t,f),args)
    await take('isle-'+name)
  }
})
