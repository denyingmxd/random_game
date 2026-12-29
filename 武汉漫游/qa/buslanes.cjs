const {check}=require('./browser.cjs')
const cases=[
 ['tower','铁门关',0,0,0],['gate','711',-1052,-966,-62],['iron','711',-1052,-966,-27],
 ['under','653',-3086,4484,0],['approach','653',-3960,3798,-58],
 ['zhong','576',2865,-4160,-60],['chuhan','566',4557,-946,-60],
 ['brt','521',7462,4579,30],['terminus','538',2092,1888,-46],
 ['whu','武大1',6877,1095,0],['whu2','武大2',7187,717,-36],
 ['yuehu','575',-4296,-2206,-25],['yuehu2','575',-4296,-2206,8],
 ['across','413',-1450,-723,0]
]
check(async({p,click,take,expect,delay})=>{
  await click('#start')
  for(const [label,ref,x,z,s] of cases){
    if(process.argv.length>4&&!process.argv.includes(label))continue
    const k=await p.evaluate(([ref,x,z,s])=>{
      const {g,u,app,sites}=__whTest
      app.debugStop=true
      if(ref==='铁门关'){
        const a=sites.find(v=>v.name===ref)
        u.reset(0,a.dest);u.aim=a.aim;u.view=1
      }else{
        const net=app.map.buses
        const line=net.services.get(ref)[0]
        const ride=net.compile(line)
        const w=ride.path.nearest(x,z)
        u.route(ride,w.s+s);u.view=0;u.aim=.135
      }
      app.modeChanged()
      document.querySelector('#hud').hidden=true
      app.hide=true
      document.querySelector('.toast').hidden=true
      app.draw(.04,true);app.draw(.04,true)
      return [Math.round(u.x),Math.round(u.z),Math.round(u.y)]
    },[ref,x,z,s])
    console.log(label,k)
    await delay(66)
    await take('lanes-'+label)
  }
})
