const {check}=require('./browser.cjs')
check(async({p,key,take,expect,delay,click})=>{
  await click('#start')
  const select=async id=>{
    await p.evaluate(id=>{
      const a=__whTest.app
      a.map.handle('viewpoint',String(a.map.views.findIndex(v=>v.id===id)))
      a.closeToast()
      a.hud(true)
    },id)
    await delay(357)
  }
  await select('galaxy')
  await take('galaxy-hud')
  const optics=await p.evaluate(()=>{
    const {u,tours,g}=__whTest
    const t=tours.find(v=>v.name==='夜绕光谷转盘')
    let bad=0,high=0,diff=0,wrong=0
    const roads=g.routes.filter(v=>v.name==='光谷转盘')
    for(let j=0;j<=1200;j++){
      const q=t.at(t.len*j/1200),a=q.yaw
      const m=roads.map(v=>v.path.nearest(q.x,q.z)).sort((a,b)=>a.d-b.d)[0]
      high=Math.max(high,m.d)
      if(Math.abs(q.y-g.surface(q.x,q.z,-1,q.y,1).y)>.286||g.collision(q.x,q.z,1.25,q.y))bad++
      const k=t.at(Math.min(t.len,q.s+.18))
      if(j<1200){
        const r=Math.atan2(k.x-q.x,q.z-k.z)-a
        diff=Math.max(diff,Math.abs(Math.atan2(Math.sin(r),Math.cos(r))))
        if(m.dx*Math.sin(a)-m.dz*Math.cos(a)<0)wrong++
      }
    }
    return {lens:!!u.lens,count:roads.length,len:t.len,bad,high,diff,wrong}
  })
  console.log(optics)
  expect.ok(optics.lens&&optics.count===10&&optics.high<4.25&&!optics.bad&&optics.diff<.027&&!optics.wrong)
  await key('p');await delay(350);await take('galaxy')
  await key('p');await key('o')
  expect.equal(await p.evaluate(()=>__whTest.u.view),0)
  await key('o')
  await p.waitForFunction(()=>!!__whTest.u.lens&&!__whTest.fleet.root.visible,{timeout:4000})
  await key('v')
  expect.ok(await p.evaluate(()=>!__whTest.u.lens))
  await select('galaxydrive')
  await key('p')
  await delay(350);await take('galaxy-drive')
  await key('p')
  await key('j')
  // At 12 m/s² the car needs at least 667 ms from rest.
  await p.waitForFunction(()=>__whTest.u.speed>8,{timeout:5500})
  await p.evaluate(()=>{const {u,app}=__whTest;u.seek(.622);u.parked=true;u.rotate(-.364,0);app.setPeriod(2)})
  await key('v')
  await key('p');await delay(1750);await take('galaxy-car')
  await key('p');await key('o')
  await delay(270);await take('galaxy-lens')
})
