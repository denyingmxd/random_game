const {check} = require('./browser.cjs')
check(async ({p,take,click,key,expect})=>{
  await click('#start')
  await key('m')
  await click('[data-act="maptab:plan"]')
  await click('[data-act="sample:0"]')
  await click('[data-act="begin:auto"]')
  const stats=await p.evaluate(()=>{
    const {u,g,freeze}=__whTest
    freeze()
    const t=u.tour
    let bad=[]
    for(let d=0;d<=t.len;d+=.33){
      const q=t.at(d)
      if(q.bridge<0&&g.collision(q.x,q.z,1.04,q.y))bad.push(d)
    }
    const parked=g.bays.filter(a=>a.parked),tower=g.build.find(b=>b.osm===208901628)
    const solid=parked.every(q=>g.collision(q.x,q.z,.16,q.y))
    return [g.parking.length,g.bays.length,parked.length,solid,tower.h,bad.length,bad.slice(0,6)]
  })
  console.log('Parking polygons / spaces / occupied / collision / office height / route conflicts',JSON.stringify(stats))
  const spots=[
    ['dropoff',[1183,10.51,554],[1211,9,567]],
    ['dropoff-taxi',[1197,10.27,560.25],[1216,9.63,569.45]],
    ['dropoff-air',[1177,98,606],[1218,7.3,576]],
    ['whu-approach',[5927,6.48,1650.5],[5882,6.45,1688]],
    ['whu-lane',[5916,5.71,1656],[5901,7.04,1693]],
    ['whu-tea',[5893,5.86,1678],[5881,7.02,1711]],
    ['whu-stores',[5932,6.7,1655],[5891,8.8,1633]],
    ['whu-rise',[5991,79,1759],[5870,46,1622]],
    ['whu-dusk',[5885,6.05,1686],[5867,6.87,1717],2],
    ['whu-office',[5928,6.41,1668],[5870,40,1624]],
    ['whu-over',[5800,164,1850],[6000,2,1598]],
  ]
  for(const [id,a,b,h]of spots){
    if(process.argv[4]&&!process.argv.slice(4).includes(id))continue
    await p.evaluate(([a,b,h])=>{
      const at=([x,y,z])=>({x,y,z})
      __whTest.view(at(a),at(b),h,65)
      __whTest.view(at(a),at(b),h,65)
    },[a,b,h||0])
    await take(id)
  }
  expect.ok(stats[0]>600&&stats[1]>=20&&stats[2]>8&&stats[3])
  expect.equal(stats[4],93.95)
  expect.equal(stats[5],0)
})
