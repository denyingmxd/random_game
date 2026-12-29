const {check}=require('./browser.cjs')
check(async({p,click,key,take,delay,expect})=>{
  await click('#start')
  const lines=await p.evaluate(()=>{
    const {app,tours,freeze}=__whTest
    app.debugStop=true
    return tours.filter(t=>t.liner).map(t=>t.liner)
  })
  for(const item of lines){
    const v=await p.evaluate(({from,to})=>{
      const {u,g,app,sites,tours}=__whTest
      app.map.chosen=sites.find(q=>q.name===g.ports[from].name)
      app.map.place('jump')
      if(g.ports[from].partner===to)app.command('observe')
      else u.route(tours.find(t=>t.liner?.from===from&&t.liner.to===to))
      app.draw(.03,true)
      return [u.liner?.from,u.liner?.to]
    },item)
    expect.deepEqual(v,[item.from,item.to])
    for(let [from,f,a,d,t,y]of [[2,'cross',.565,0,3,.263],[5,'song',.243,0,0,-.69],[11,'hear',.63,1,3,-1.396],
      [13,'sailing',.802,1,0,0],[6,'island',.953,0,1,.45],[8,'board',.048,1,0,.127],[12,'huguang',.027,0,0,1.24]]){
      if(item.from!==from||from===12&&item.to!==6)continue
      await p.evaluate(([a,d,t,y])=>{
        const{u,app,r}=__whTest
        u.seek(a);u.view=d;u.reorient();u.rotate(y,0)
        app.modeChanged();app.closeToast();r.period(t,true);app.draw(.038,true)
      },[a,d,t,y])
      await take('lake-'+f)
    }
    const done=await p.evaluate(()=>{
      const{u,app,g,r}=__whTest
      u.seek(1)
      u.update(.05,{forward:0,side:0,rise:0,brake:false,lx:0,ly:0,shift:false})
      app.hud(true);app.draw(.04,true)
      const hint=document.querySelector('#event').textContent
      app.command('observe')
      return [hint,u.mode,!!g.surface(u.x,u.z,u.bridge,u.y).port,r.renderer.getContext().getError()]
    })
    expect.match(done[0],/下船/)
    expect.deepEqual(done.slice(1),[0,true,0])
  }
  console.log('All '+lines.length+' water lines, checked both travel directions and gangway transfer')
})
