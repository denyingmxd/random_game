const {check}=require('./browser.cjs')
check(async({p,take,click,key,expect,delay})=>{
  await click('#start')
  const title=await p.evaluate(()=>{
    const {u,app}=__whTest
    const q=app.map.dir.search('梅操')[0]
    u.moveTo(0,q.dest.x,q.dest.z,q.dest.yaw)
    u.aim=q.aim
    app.modeChanged()
    app.closeToast()
    return q.name
  })
  expect.equal(title,'梅园小操场')
  await delay(442)
  await take('moviefront')
  await key('e')
  await delay(393)
  expect.ok(await p.evaluate(()=>__whTest.u.lookout?.cinema))
  await key('j')
  const seconds=()=>p.evaluate(()=>__whTest.u.lookout.seconds)
  const first=await seconds()
  await delay(335)
  expect.equal(await seconds(),first)
  await take('movieplay')
  await key('y')
  await delay(293)
  expect.ok((await seconds())-first>4.9)
  await key('p')
  await take('movieskip')
  await key('j')
  await delay(374)
  await key('e')
  expect.ok(await p.evaluate(()=>!__whTest.u.lookout))
  const coords=[['field',-20,52,65,0,20,18,0,57],['lawn',4,24,68,0,22,0,0,52],['crowd',3,21,0,0,21,62,1,66],['alley',53,27,85,0,21,41,0,58],['side',-54,36,63,0,23,0,1,52],['dusk',-24,28,86,0,21,2,2,42],['high',-86,126,143,0,26,16,0,63]]
  for(let [name,...args]of coords){
    await p.evaluate(([a,y,v,b,h,z,t,f])=>{
      const {view}=__whTest
      const pos=(u,y,v)=>({x:6639.59+.89115*u+.4537*v,y,z:1004.95-.4537*u+.89115*v})
      view(pos(a,y,v),pos(b,h,z),t,f)
    },args)
    await take('movie-'+name)
  }
  const a=await p.evaluate(()=>{
    const {u,g}=__whTest
    let diff=0,stalls=0
    for(let k of [-1,1]){
      const pos=v=>[6639.59-.89115*17.42+.4537*v,1004.95+.4537*17.42+.89115*v]
      u.moveTo(0,...pos(k>0?15:85),0)
      for(let i=1;i<=350;i++){
        const [x,z]=pos(50+k*(i*.2-35)),y=u.y
        u.slide(x-u.x,z-u.z)
        if(Math.hypot(x-u.x,z-u.z)>.22)stalls++
        diff=Math.max(diff,Math.abs(y-u.y))
      }
    }
    return {diff,stalls}
  })
  console.log(a)
  expect.ok(!a.stalls&&a.diff<.5)
})
