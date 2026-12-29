const {check}=require('./browser.cjs')
check(async({p,click,key,expect,take,delay})=>{
  await click('#start')
  await key('m')
  await click('[data-act="maptab:plan"]')
  await click('[data-act="sample:0"]')
  await click('[data-act="begin:auto"]')
  const result=await p.evaluate(()=>{
    const {app,u}=__whTest
    app.debugStop=true
    return {on:u.obeyLights,n:u.tour?.lights?.length}
  })
  console.log(result)
  expect.ok(result.on&&result.n>=6)
  for(const [j,s,v,t] of [[0,34,1,14],[1,27,0,4],[2,22,1,11],[3,25,0,16],[4,28,1,14],[5,22,0,18],[3,0,0,16]]){
    const info=await p.evaluate(([j,s,v,t])=>{
      const {app,u}=__whTest
      const l=u.tour.lights[j]
      u.grace=0
      u.seek((l.at-s)/u.tour.len)
      u.lightTime=24+t-l.mark.phase
      u.view=v
      if(s===0)u.speed=0
      app.draw(.01,true)
      app.draw(.01,true)
      app.hud(true)
      const q=document.querySelector('#signalPreview')
      return [l.mark.road,q.hidden,q.dataset.state,q.innerText,document.querySelector('#signSpeed').innerText]
    },[j,s,v,t])
    console.log(info)
    expect.ok(!info[1])
    expect.equal(info[2],t>=12?'red':t>=10?'amber':'go')
    await delay(90)
    await take('signal-'+(s?j:'wait'))
  }
})
