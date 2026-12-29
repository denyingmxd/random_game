const {check}=require('./browser.cjs')
check(async({p,click,take,expect})=>{
  await click('#start')
  const pos=await p.evaluate(()=>{
    const {sites,app,u,g}=__whTest
    const site=sites.find(q=>q.name==='凌波门栈桥')
    __whTest.freeze()
    u.moveTo(0,site.dest.x,site.dest.z,site.dest.yaw)
    app.draw(0,true)
    return [u.x,u.y,u.z,g.surface(u.x,u.z).ling]
  })
  console.log('deck',pos)
  expect.ok(pos[3]&&pos[1]>.8&&pos[1]<1)
  const shots=[
   ['wide',7333,87,352,7276,4,470,0,57],
   ['sun',7244.72,2.55,412.61,7297.4,4.1,417.84,3,45],
   ['school',7209.8,5.66,471.6,7208,6.29,487,0,57],
   ['edge',7275.6,6.16,483,7294.5,1,421.5,0,63],
   ['walk',7288,2.52,445.5,7295,2,424,3,42],
   ['low',7263,1.18,422.5,7267,2,414,0,67],
   ['sky',7276,7.9,484,7358.6,12,441,3,42],
   ['east',7350.7,1.94,514.4,7290,4,462,2,63],
   ['loop',7210,18,489,7283,0,449,3,57],
  ]
  for(let [name,...args] of shots){
    if(process.argv.length>4&&!process.argv.slice(4).includes(name))continue
    await p.evaluate(([x,y,z,X,Y,Z,t,f])=>__whTest.view({x,y,z},{x:X,y:Y,z:Z},t,f),args)
    if(name==='edge')console.log('horizon',await p.evaluate(()=>[...([.676,.678,.681,.722,.952].map(x=>__whTest.pick(x,.4305))),__whTest.pick(.48,.609)]))
    await take('pier-'+name)
  }
})
