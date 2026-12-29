const {check}=require('./browser.cjs')
check(async({p,click,expect,take})=>{
  await click('#start')
  const data=await p.evaluate(()=>{
    const{g,app,sites,freeze}=__whTest
    freeze()
    return sites.filter(v=>/晴川|铁门|禹稷|朝宗亭|招月/.test(v.name)).map(q=>[q.name,q.dest.x,q.dest.z,q.tower?.name,!!g.collision(q.dest.x,q.dest.z,.4,q.dest.y)])
  })
  console.log(data)
  for(let [n,...args]of [
    ['bill',-950.5,5.9,-957.22,-970,12.4,-960,0,67],
    ['lamp',-922,11.9,-931,-974,12.47,-960,1,49],
    ['slope',-1028,6.73,-925,-995,10,-945,0,53],
    ['yu',-994.3,5.76,-936,-989.2,9.9,-960,0,62],
    ['gate',-1038.6,6.1,-887,-1028,7.7,-905,0,50],
    ['garden',-1026,74,-876,-983,6,-963,0,60],
    ['top',-955,41,-1033,-976,6,-956,0,52],
    ['moon',-956.67,6.3,-987.8,-959,6.14,-978,0,56],
    ['view',-945.61,5.716,-968.8,676,46,324,3,54],
    ['pillar',-939.05,5.738,-944.8,-945.62,7.131,-968.8,2,64],
    ['river',-874.66,17.41,-1020,-982,14,-956,0,42],
  ]){
    if(process.argv.length>4&&!process.argv.slice(4).includes(n))continue
    await p.evaluate(([x,y,z,X,Y,Z,t,f])=>__whTest.view({x,y,z},{x:X,y:Y,z:Z},t,f),args)
    await take('qc-'+n)
  }
  expect.ok(!data.find(q=>q[4]))
})
