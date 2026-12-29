const {check}=require('./browser.cjs')
check(async({p,take,expect,click,delay})=>{
 await click('#start')
 const info=await p.evaluate(()=>{
  let {app,g,u}=__whTest
  app.debugStop=true
  if(!app.hide)app.command('hide')
  return {total:g.build.length,orig:g.build.filter(v=>v.parts).length,
    high:g.towerParts.filter(v=>v.top>=100).length,parts:g.towerParts.length,
    errors:g.towerParts.filter(v=>!Number.isFinite(v.top)||v.h<=0||v.base<0).length,
    height:g.build.reduce((a,b)=>{a[b.heightType]=(a[b.heightType]||0)+1;return a},{}),
    valid:g.build.filter(b=>b.h>50).length,
    detail:g.build.filter(b=>b.parts&&[1241979364,1241979322,440460712].includes(b.osm)).map(b=>[b.osm,b.h,b.crown.top-b.base])
  }
 })
 console.log(info)
 expect.equal(info.errors,0)
 expect.ok(info.parts>154)
 for(const [name,x,y,z,tx,tz,aim,t=0]of [
  ['zhongnan',3185,126,1602,3492,1270,.225],
  ['bank',-2767,185,-5046,-2322,-5442,.161],
  ['hankou',-3863,513,-9249,-655,-3742,.137,1],
  ['residence',-1050,227,-11223,-499,-11847,.245],
  ['wuda',5490,325,2505,6260,1520,.291],
  ['chuhe',4058,126,-1282,4845,-724,.084,1],
  ['nan',6428,350,7826,5320,5343,.176,1],
  ['tower',735,142,577,3487,1215,.067,0]
 ]){
   if(process.argv[4]&&!process.argv.slice(4).includes(name))continue
   await p.evaluate(({x,y,z,tx,tz,aim,t})=>{
    const {app,u}=__whTest
    app.r.period(t,true)
    u.moveTo(3,x,z,Math.atan2(tx-x,z-tz),y)
    u.view=1;u.aim=aim
    for(let i=0;i<3;i++)app.draw(.032)
   },{x,y,z,tx,tz,aim,t})
   await delay(130)
   await take('built-'+name)
 }
})
