const {check}=require('./browser.cjs')
check(async({p,click,key,take,expect,delay})=>{
  await click('#start')
  await key('m')
  const cmd=k=>click('[data-act="'+k+'"]')
  await cmd('maptab:plan')
  await cmd('journey:bike')
  await cmd('sample:0')
  const ride=await p.evaluate(()=>{const {ride,route}=__whTest.app.map.planner.result;return [!!ride,route.len,route.fromGap]})
  console.log(ride)
  await cmd(ride[0]?'begin:auto':'begin:guide')
  await delay(520)
  if(ride[0])await key('j')
  await take('court-start')
  const hits=()=>p.evaluate(()=>[.15,.24,.28,.32,.4,.49].map(y=>__whTest.pick(.5,y).slice(0,3)))
  console.log(JSON.stringify(await hits()))
  const list=[
    ['angle',5916,49,1520,5988,4,1624,0,53],
    ['bayi',5929,4.9,1604,5982,2,1637,0,64],
    ['top',6005,112,1610,6005,0,1614,0,61],
    ['gate',5991,6.3,1605,6016,9.5,1586,0,52],
    ['entrance',5865,7,1564,5971,4,1620,0,42],
    ['side',5946,6.2,1625,5978,5,1644,0,64],
    ['campus',6108,94,1523,5987,4,1622,0,56],
    ['belt',5985,5.8,1614,5931,5,1587,0,58],
  ]
  for(const [id,...args]of list){
    if(process.argv.length>4&&!process.argv.includes(id))continue
    await p.evaluate(([x,y,z,X,Y,Z,t,f])=>__whTest.view({x,y,z},{x:X,y:Y,z:Z},t,f),args)
    await take('court-'+id)
  }
})
