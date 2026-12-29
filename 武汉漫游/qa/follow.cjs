const {check}=require('./browser.cjs')
const touch=process.argv[4]==='touch'
check(async({p,click,key,take,expect,delay})=>{
  const act=a=>click('[data-act="'+a+'"]')
  const title=()=>p.$eval('#routeTitle',v=>v.textContent)
  const shot=async s=>{await delay(290);await take((touch?'small-':'')+'follow-'+s)}
  const active=()=>p.waitForFunction(()=>!!__whTest.u.tour?.guided,{timeout:3500})
  const join=async(keyboard=false)=>{
    await p.waitForSelector('#followPin',{visible:true,timeout:3200})
    if(keyboard)await key('j')
    else await click('#followPin')
    await active()
  }
  const manual=async()=>{
    await p.keyboard.down('w')
    await p.waitForFunction(()=>!__whTest.u.tour,{timeout:3900})
    await p.keyboard.up('w')
  }
  const drive=async method=>{
    await key('m')
    await act('maptab:plan')
    if(method)await act('journey:'+method)
    await act('sample:0')
    await act('begin:guide')
    await join()
  }
  const skip=async()=>{await p.evaluate(()=>{const {u}=__whTest;u.rate=4;u.seek(1-.04/u.tour.len)})
    await p.waitForFunction(()=>!__whTest.u.tour,{timeout:4000});await delay(180)}
  const resume=async()=>{
    await p.evaluate(()=>__whTest.u.seek(.46))
    await manual();await delay(130)
    await join(true)
    expect.ok(await p.evaluate(()=>{const {u}=__whTest;return Math.abs(u.progress/u.tour.len-.46)<.02}))
  }
  await click('#start')
  await drive()
  await resume()
  await skip()
  console.log(await p.$eval('#event',v=>v.innerText))
  await key('e')
  await shot('step')
  console.log(await title())
  await join()
  console.log(await p.evaluate(()=>{const {u}=__whTest;return [u.tour.name,u.tour.len,u.tour.onFoot]}))
  expect.ok(await p.evaluate(()=>__whTest.u.tour.onFoot))
  await resume()
  await shot('walking')
  await skip()
  await p.waitForFunction(()=>!__whTest.u.arrival,{timeout:4900})
  expect.ok(await p.evaluate(()=>{const {u,sites}=__whTest;return Math.cos(u.focus-sites[0].dest.yaw)>.99}),'faces the tower')
  await shot('crane')
  expect.ok(await p.evaluate(()=>{const {u,sites}=__whTest;return Math.hypot(u.x-sites[0].dest.x,u.z-sites[0].dest.z)<20}))
  await drive('bike')
  await resume()
  expect.ok(await p.evaluate(()=>__whTest.u.bike?.distance>=0))
  await key('m');await act('maptab:plan');await act('journey:bus');await act('sample:0')
  await act('begin:access')
  await join(true)
  expect.ok(await p.evaluate(()=>!!__whTest.u.connect))
  await skip()
  console.log('Connecting bus',await p.$eval('#event',v=>v.innerText))
  await key('e')
  expect.equal(await p.evaluate(()=>__whTest.u.bus?.line.ref),'413')
},touch?{w:844,h:390,touch:true}:{})
