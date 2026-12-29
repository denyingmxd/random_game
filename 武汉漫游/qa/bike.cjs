const {check}=require('./browser.cjs')
const touch=process.argv[4]==='touch'
check(async({p,key,take,delay,click,expect})=>{
  const cmd=k=>click('[data-act="'+k+'"]')
  const snap=async name=>{await delay(275);await take((touch?'mbike-':'bike-')+name)}
  const state=()=>p.evaluate(()=>{
    const {app,u}=__whTest
    return {mode:u.mode,ride:!!u.bike,dist:u.bike?.distance,auto:u.tour?.name,push:u.bike?.push,paused:u.parked,
      rate:u.rate,pin:app.map.a.waypoint?.name,checked:document.querySelector('#travelmodes .active')?.innerText}
  })
  await click('#start')
  console.log(await p.evaluate(()=>__whTest.states))
  await key('8')
  await snap('start')
  expect.ok((await state()).ride)
  await key('1')
  expect.ok(!(await state()).ride)
  await key('m')
  await cmd('maptab:plan')
  await cmd('journey:bike')
  await cmd('sample:0')
  await snap('plan')
  console.log(await p.$eval('#sitelist',v=>v.innerText.slice(0,190)))
  await cmd('begin:auto')
  await delay(327)
  console.log(await state())
  expect.ok((await state()).ride)
  await snap('whu')
  await p.keyboard.down('w')
  await delay(370)
  await p.keyboard.up('w')
  expect.ok((await state()).pin)
  await key('g')
  const n=await p.evaluate(()=>__whTest.tours.findIndex(t=>t.bike))
  expect.ok(n>0)
  await cmd('tripType:骑行')
  expect.equal(await p.evaluate(()=>__whTest.app.map.items.length),4)
  await cmd('choose:0')
  await snap('list')
  await cmd('depart')
  await key('x')
  await key('x')
  await key('q')
  expect.ok(await p.evaluate(()=>__whTest.u.bike.ring>0))
  await snap('go')
  expect.equal((await state()).rate,4)
  await key('j')
  expect.ok((await state()).paused)
  const look=async (name,i,t,h=0,a=.13,eye=0,zoom=1)=>{
    await p.evaluate(([i,t,h,a,eye,zoom])=>{
      const {app,u,tours}=__whTest
      const tour=tours.filter(t=>t.bike)[i]
      u.route(tour,tour.len*t)
      u.parked=true
      u.bike.crank=.86
      u.focus+=h;u.aim=a;u.view=eye;u.zoom=zoom
      app.modeChanged()
    },[i,t,h,a,eye,zoom])
    await snap(name)
  }
  if(!touch){
    await look('back',0,.65,0,.167,1)
    await look('group',3,.24)
    await look('ling',0,.559,.78,.036)
    await look('side',0,.433,-1.541,.09,0,.8)
    await look('path',3,.047)
    await look('bank',1,.545)
    await look('lake',2,.35)
    await look('eye',3,.534,0,.369,1)
    await look('close',1,.068,2.32,-.056,0,.64)
  }
  await key('2')
  expect.equal((await state()).mode,1)
  await cmd('cycle')
  expect.ok((await state()).ride)
  await cmd('cycle')
  expect.equal((await state()).mode,0)
  expect.ok(!(await state()).ride)
},touch?{w:844,h:390,touch:true}:{w:1440,h:860})
