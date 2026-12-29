const {check}=require('./browser.cjs')
check(async({p,take})=>{
   for(let [name,x,z,fov,pitch] of [['stair',664,-17,59,53],['door',671,-18,42,43],['front',678,-23,50,42],['sideb',703,8,55,48],['entrance',655,154,65,52],['side',688,62,50,47],['long',763,-136,20,56],['over',680,-46,62,24]]){
     if(process.argv.length>4&&!process.argv.slice(4).includes(name))continue
     await p.evaluate(([x,z,fov,pitch])=>{
       let {g,view}=__whTest,u=g.surface(x,z)
       const high=pitch===24
       view({x,y:high?186:u.y+1.8,z},{x:676,y:pitch,z:high?73:324},0,fov)
     },[x,z,fov,pitch])
     await take('exit-'+name)
   }
})
