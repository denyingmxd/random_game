// Optional development contact sheet: render camera variants supplied as JSON.
const {check}=require('./browser.cjs'),fs=require('node:fs'),path=require('node:path')
const config=JSON.parse(fs.readFileSync(process.argv[4],'utf8').replace(/^\uFEFF/,''))
check(async({p})=>{
  console.log(await p.evaluate(()=>{
    const {r,u,g,tours,app}=__whTest
    app.debugStop=true
    app.hide=true
    r.preset(2)
    const b=g.bridges[12]
    return {atlas:[r.signs.dict.size,r.signs.counts,r.signs.used,r.signs.missed],tours:tours.slice(17,21).map(v=>v.name),bridge:[b.len,b.focus,b.s1,b.s2,b.towers]}
  }))
  for(const [i,data]of config.entries()){
    const [jpg,details]=await p.evaluate(([i,data])=>{
      const {app,u,g,r,pick}=__whTest
      const [index,changes,pos]=data,v=app.map.views[index]
      app.map.views[index]={...v,...changes}
      app.map.handle('viewpoint',String(index))
      app.map.views[index]=v
      if(pos){
        const [x,z,yaw,y]=pos
        u.reset(0,{x,z,yaw,y:y??g.surface(x,z).y})
        u.view=changes.v??1
        u.aim=changes.aim??0
      }
      app.dressing.update(u,true)
      app.closeToast()
      app.hide=true
      for(let z=0;z<3;z++)app.draw(.032,z===0)
      const hits=changes.test?pick(.34,.52).slice(0,3):null
      return [r.canvas.toDataURL('image/jpeg',.91),hits]
    },[i,data])
    if(details)console.log(i,details)
    fs.writeFileSync(path.join(process.argv[2],'frame-'+i+'.jpg'),Buffer.from(jpg.split(',')[1],'base64'))
  }
},{w:512,h:288})
