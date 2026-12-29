// Browser-level regression on the shipping file. Use only the controls and
// text shown to a player. There are no calls to the game's JavaScript API.
const {check}=require('./browser.cjs')
check(async({p,click,key,delay,expect,take})=>{
  const visible=selector=>p.waitForSelector(selector,{visible:true,timeout:11000})
  const sel=a=>'[data-act="'+a+'"]'
  const cmd=async a=>{await visible(sel(a));await click(sel(a))}
  const read=selector=>p.$eval(selector,b=>b.innerText.trim())
  const contains=async(selector,value)=>{
    await p.waitForFunction((s,v)=>{
      const b=document.querySelector(s)
      return b&&b.getClientRects().length&&b.innerText.replace(/\s/g,'').includes(v.replace(/\s/g,''))
    },{timeout:9500},selector,value)
  }
  const lookup=async name=>{
    await key('m')
    await cmd('maptab:poi')
    await click('#search')
    await p.keyboard.down('Control');await key('a');await p.keyboard.up('Control')
    await p.keyboard.type(name)
    await key('Enter')
    await contains('#detail h3',name)
  }
  const plan=async mode=>{
    await key('m')
    await cmd('maptab:plan')
    await cmd('journey:'+mode)
    // A previous trip keeps its destination when changing transport.
    // Edit a terminal to reveal the sample choices again.
    const sample=mode==='water'?'voyage:0':'sample:0'
    if(!await p.$(sel(sample)))await cmd('terminal:to')
    await cmd(sample)
    await delay(180)
    await take('release-'+mode)
  }
  try{
    expect.equal(await p.evaluate(()=>('__whTest'in window)),false)
    await click('#start')
    await lookup('招月洞')
    await cmd('jump')
    await lookup('晴川阁')
    expect.match(await read(sel('taxi')),/走过去/)
    await cmd('taxi')
    await contains('#routeTitle','晴川阁')
    await key('x');await key('x')
    await delay(500)
    await take('release-gate')
    await p.waitForSelector('#progress',{hidden:true,timeout:22000})
    console.log('Moon gate to pavilion',await read('#road'))
    await plan('bike')
    await contains('.routeheading','骑行')
    expect.match(await read('#sitelist'),/推行约 224 m/)
    await cmd('begin:auto')
    await contains('#travelmodes .active b','骑行')
    await key('q')
    await key('w')
    await key('1')
    await plan('metro')
    await contains('#sitelist','积玉桥')
    await cmd('begin:metro')
    await key('j')
    await contains('#district','2号线')
    await key('v');await key('v')
    let legs=0
    while(legs<12&&!((await read('#trainHud')).includes('终点站'))){
      await key('y');legs++
      await delay(145)
    }
    console.log('Rail',legs,await read('#road'),await read('#district'))
    await contains('#district','5号线')
    await contains('#road','司门口黄鹤楼')
    await take('release-terminal')
    await key('e')
    await contains('#routeTitle','黄鹤楼')
    await plan('bus')
    await cmd('begin:bus')
    await key('j')
    await contains('#district','413')
    for(let i=0;i<7;i++){await key('y');await delay(80)}
    await contains('#road','武昌路阅马场')
    console.log('Bus',await read('#road'))
    await key('e')
    await contains('#routeTitle','黄鹤楼')
    await plan('water')
    await cmd('begin:sail')
    await contains('#routeTitle','武中线')
    await take('release-boat')
    await key('i')
    await cmd('album:我的')
    await cmd('saveMark')
    await visible(sel('recall:0'))
    await p.reload({waitUntil:'load',timeout:70000})
    await p.waitForSelector('#home',{visible:true,timeout:49000})
    await key('i')
    await cmd('album:我的')
    await cmd('recall:0')
    await visible('#hud')
    console.log('Recalled',await read('#road'))
    await take('release-revisit')
  }catch(e){
    await take('release-issue')
    console.log('Current screen', (await read('body')).slice(-360))
    throw e
  }
})
