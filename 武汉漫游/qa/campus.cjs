const {check}=require('./browser.cjs')
check(async({p,click,take,expect})=>{
  await click('#start')
  const f=await p.evaluate(()=>{
    const {app,g,u,sites}=__whTest
    __whTest.freeze()
    return [g.courts.length,g.trackById.size,g.build.filter(q=>q.site==='seating').length,g.treeCount,
      sites.filter(q=>/九一二|万林|行政楼|宋卿/.test(q.name)).map(p=>[p.name,p.dest,!!g.collision(p.dest.x,p.dest.z,.35,p.dest.y)])]
  })
  console.log(f)
  expect.ok(f[0]>1500&&f[1]>=150&&f[2]>10)
  const shots=[
    ['track',6848,130,890,6783,12,1002,0,60],
    ['track2',6767,17.2,936,6800,27,1111,0,48],
    ['run',6747,17.1,993,6757,16,1048,1,60],
    ['hoop',6572,39,1105,6545,10,1070,0,65],
    ['administration',6810,24,1077,6802,41,1134,0,61],
    ['sides',6554,139,1027,6543,39,843,0,57],
    ['song',6403,56,1106,6351,11,1043,0,54],
    ['songfront',6359,9.6,1099,6351,12,1049,3,63],
    ['wanlin',6413,13,1163,6483,18,1220,0,51],
    ['cantilever',6480,9.63,1149,6479,19,1198,3,62],
    ['terrace',6544,51,915,6481,44,861,0,55],
    ['wide',6440,223,1334,6579,20,960,0,56],
    ['southern',6744,73.9,1213,6801,42,1142,1,52],
    ['under',6481,11,1196,6484,12,1221,0,72],
    ['portal',6801,18.4,1098,6804,32,1131,3,68],
    ['cross',6802,70,1036,6804,32,1131,0,54],
  ]
  for(let [name,...args]of shots){
    if(process.argv.length>4&&!process.argv.slice(4).includes(name))continue
    await p.evaluate(([x,y,z,X,Y,Z,t,f])=>__whTest.view({x,y,z},{x:X,y:Y,z:Z},t,f),args)
    await take('uni-'+name)
  }
})
