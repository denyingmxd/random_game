const {check}=require('./browser.cjs')
check(async({p,click,key,take,expect,delay})=>{
  await click('#start')
  console.log(await p.evaluate(()=>{
    const {u,app,states,tours,r}=__whTest
    app.debugStop=true
    const {render:i,memory:m}=r.renderer.info
    return {states,i,m,tour:tours.find(t=>t.name.includes('铁门'))?.len}
  }))
  const keys=['m']
  const cmd=k=>click('[data-act="'+k+'"]')
  await p.evaluate(()=>{__whTest.app.debugStop=false})
  await key('m')
  await cmd('maptab:plan');await cmd('sample:3');await cmd('journey:walk')
  console.log(await p.$eval('#sitelist',e=>e.innerText.slice(0,103)))
  await cmd('begin:auto')
  await key('x');await key('j')
  expect.ok(await p.evaluate(()=>__whTest.u.tour?.onFoot&&__whTest.u.parked))
  const a=await p.evaluate(()=>{
    const {app,u,g,tours,r,freeze}=__whTest
    const trip=tours.find(t=>t.name.includes('铁门'))
    freeze()
    app.map.a.setPin(null)
    u.route(trip)
    return trip.path.ds.map(s=>Math.round(s))
  })
  console.log(a)
  for(let [n,s,off,aim,eye]of [
    ['foot',1,0,-.32,0],['bend',13,0,-.19,1],['top',24,0,.03,1],['hall',38,0,.08,1],['east',51,1.16,.27,0],
    ['stairs',65,0,.32,0],['park',87,3.16,-.13,1],['front',99,3.1416,-.28,1]
  ]){
    await p.evaluate(([s,off,a,v])=>{
      const {app,u}=__whTest
      u.grace=0;u.seek(s/u.tour.len);u.focus+=off;u.aim=a;u.view=v
      app.draw(1/55,true)
    },[s,off,aim,eye])
    await take('over-'+n)
  }
  const all=await p.evaluate(()=>{
    const {app,g,u}=__whTest,trip=u.tour
    const gl=app.r.renderer.getContext(),bad=[]
    for(let s=0;s<trip.len;s+=.16){
      let q=trip.at(s)
      let f=g.surface(q.x,q.z,-1,q.y,0)
      if(g.collision(q.x,q.z,.36,q.y)||Math.abs(f.y-q.y)>.53)bad.push(s)
    }
    window.__whTest.view({x:-1117,y:39,z:-924},{x:-1045,y:18,z:-966},1,54)
    return {bad:bad.length,gl:gl.getError()}
  })
  await take('over-air')
  await p.evaluate(()=>__whTest.view({x:-986,y:22,z:-928},{x:-1056,y:19,z:-966},0,48))
  await take('over-yu')
  await p.evaluate(()=>__whTest.view({x:-1045.6,y:6.1,z:-903},{x:-1053,y:15.2,z:-966},0,44))
  await take('over-arch')
  expect.deepEqual(all,{bad:0,gl:0})
})
