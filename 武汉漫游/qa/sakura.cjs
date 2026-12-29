const {check}=require('./browser.cjs')
check(async({p,click,take,expect})=>{
  await click('#start')
  await p.evaluate(()=>__whTest.freeze())
  const T=-.222
  const pos=(u,y,v)=>[6558.4+u*Math.cos(T)-v*Math.sin(T),y,908+u*Math.sin(T)+v*Math.cos(T)]
  const views=[
   ['wide',...pos(57,110,84),...pos(0,36,-36),0,50],
   ['gate',...pos(0,27.1,21),...pos(0,34,5),0,62],
   ['gate2',...pos(-3.73,27.51,24),...pos(0,35,5),0,59],
   ['side',...pos(-72,30,17),...pos(-50,36,6),3,58],
   ['under',...pos(0,30.6,2.2),...pos(0,39,-25),0,55],
   ['stairs',...pos(.17,33,-11),...pos(0,44,-45),0,59],
   ['terrace',...pos(0,42.27,-36.1),...pos(0,49.21,-63),0,62],
   ['sun',...pos(23.7,43,-38.4),...pos(-13,49.26,-63),1,56],
   ['back',...pos(-21.7,42.64,-36),...pos(8,42.6,-2),0,53],
   ['roman',...pos(0,32,39),...pos(0,35,2.38),1,38],
   ['night',...pos(-7,28,23),...pos(0,34.53,5),2,64],
   ['path',...pos(0,30.5,8),...pos(0,34,-5),0,60],
  ]
  for(let [name,...args]of views){
    if(process.argv.length>4&&!process.argv.slice(4).includes(name))continue
    await p.evaluate(([x,y,z,X,Y,Z,t,f])=>__whTest.view({x,y,z},{x:X,y:Y,z:Z},t,f),args)
    await take('whu-'+name)
  }
  let result=await p.evaluate(()=>{
    const {g,u,r,app,sites,tours}=__whTest
    let stats=[]
    for(let site of sites.filter(s=>/老斋舍|武大老图书馆|樱顶/.test(s.name)))stats.push([site.name,site.dest.y,!!g.collision(site.dest.x,site.dest.z,.32,site.dest.y)])
    const route=tours.find(a=>a.name==='穿过樱园拱门')
    const co=route.at(0)
    u.reset(0,co)
    let e=0,h=0
    for(let s=.1;s<route.path.len;s+=.1){
      const p=route.at(s),Y=u.y
      u.slide(p.x-u.x,p.z-u.z)
      h=Math.max(h,Math.abs(u.y-Y))
      e=Math.max(e,Math.hypot(u.x-p.x,u.z-p.z))
    }
    return [e,h,stats]
  })
  console.log(result)
  expect.ok(result[0]<.01&&result[1]<.27)
})
