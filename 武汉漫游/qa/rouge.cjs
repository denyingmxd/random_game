const {check}=require('./browser.cjs')
check(async({p,click,key,take,expect,delay})=>{
  await click('#start')
  console.log(await p.evaluate(()=>{
    const {g,u,sites,app}=__whTest
    const poses=sites.filter(q=>q.name.includes('红墙')||q.name.includes('胭脂'))
    return poses.map(q=>[q.name,q.dest,g.collision(q.dest.x,q.dest.z,.52,q.dest.y)?.id])
  }))
  await p.evaluate(()=>{__whTest.freeze()})
  const shots=[
    ['btm',667,5.6,9.3,666,11,38,0,62],
    ['steps',668.5,7.4,23.8,668,19,106,0,61],
    ['shop',674,5.7,34.7,667,6.58,51,2,69],
    ['square',673,13,63,668,22,115,0,57],
    ['wall',675.8,12.65,84.2,676,15,98,0,52],
    ['right',666,12.3,83.81,669,14.1,96,1,47],
    ['side',653.3,14.82,79.1,673.6,15.33,93,2,46],
    ['orbit',715,72,-16,668,10,67,0,52],
    ['old',664,5.69,-11,676,53,324,0,44],
    ['alley',700.1,5.65,13.5,671,9.4,44,1,58],
    ['spire',645.8,8.5,11.4,654,9,27,0,55]]
  for(const [name,...params] of shots){
    if(process.argv.length>4&&!process.argv.slice(4).includes(name))continue
    await p.evaluate(([x,y,z,X,Y,Z,t,f])=>__whTest.view({x,y,z},{x:X,y:Y,z:Z},t,f),params)
    await take('red-'+name)
  }
  for(const t of [0,1,2]){
    const a=await p.evaluate(t=>{
      const {app,r,g,u,sites}=__whTest
      const site=sites.find(q=>q.name==='黄鹤楼红墙')
      u.moveTo(0,site.dest.x,site.dest.z,site.dest.yaw)
      app.command('observe')
      const form=u.lookout?.name
      const eye=u.camera()
      r.period(t,true)
      app.draw(0,true)
      return [form,eye.map(a=>a.y||a)]
    },t)
    console.log('focus',a)
    expect.equal(a[0],'红墙花窗')
    await take('moon-'+t)
  }
  await key('e')
  expect.ok(!await p.evaluate(()=>!!__whTest.u.lookout))
})
