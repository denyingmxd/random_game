const {check}=require('./browser.cjs')
check(async({p,take,click,expect})=>{
 await click('#start')
 const data=await p.evaluate(()=>{
  const {app,u,g,sites,r,freeze}=__whTest
  freeze()
  return [r.signs.dict.size,r.signs.used,r.signs.missed,g.build.filter(v=>v.site==='bundHouse').length,
   sites.filter(v=>/巴公|黎黄陂|打包|咸安|八七/.test(v.name)).map(v=>[v.name,v.dest.x,v.dest.z,!!g.collision(v.dest.x,v.dest.z,.4,v.dest.y)])]
 })
 console.log(data)
 for(let [n,...args]of [
  ['dome',485,6,-4352,455,13.41,-4318,0,50],
  ['front',478.2,5.64,-4345.65,456,12.2,-4319,3,58],
  ['room',473,5.64,-4338,454,13,-4316,0,66],
  ['dark',478.2,5.74,-4345.65,456,12.2,-4319,2,58],
  ['lanes',513,9.1,-4351,465,13,-4328,0,49],
  ['birds',496,105,-4360,434,6,-4291,0,52],
  ['zhai',386.2,5.787,-4235.86,393.25,9.514,-4243.75,0,67],
  ['hall',391.01,5.86,-4241.23,405,6.32,-4257,0,64],
  ['court',401,5.89,-4253,416,10.1,-4267,3,65],
  ['big',405.14,58.44,-4208.7,409.25,11.6,-4241,0,58],
  ['site',438.814,5.91,-4314.242,433,9.48,-4322,0,74],
  ['street',533,5.8,-4347,475,8.1,-4365,0,62],
  ['east',450.883,6,-4256.848,450,11,-4293,2,59],
  ['factory',179,7.8,-3825,212,12,-3880,0,56],
  ['xian',1,74,-3779,30,5,-3907,0,60],
  ['brick',42.8,6.014,-3908,66.1,10,-3892,3,69]
 ]){
  if(process.argv.length>4&&!process.argv.slice(4).includes(n))continue
  await p.evaluate(([x,y,z,X,Y,Z,t,f])=>__whTest.view({x,y,z},{x:X,y:Y,z:Z},t,f),args)
  await take('town-'+n)
 }
})
