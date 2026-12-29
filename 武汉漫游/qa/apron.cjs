// Test two different endings in the public file. One has walkable open
// space. The other must keep the directional pin past the end of the graph.
const {check}=require('./browser.cjs')
check(async({p,key,click,take,delay,expect})=>{
  const act=s=>click('[data-act="'+s+'"]')
  const text=s=>p.$eval(s,q=>q.innerText)
  const type=async(name)=>{
    await click('#search')
    await p.keyboard.down('Control')
    await key('a')
    await p.keyboard.up('Control')
    await p.keyboard.type(name)
    await key('Enter')
    await delay(190)
  }
  const plan=async(to)=>{
    await key('m')
    await act('maptab:plan')
    await act('terminal:from')
    await type('武汉大学牌坊')
    await act('terminal:to')
    await type(to)
    await act('journey:walk')
    await delay(260)
    console.log((await text('#planner')).slice(0,75),(await text('#sitelist')).slice(0,152))
  }
  await click('#start')
  await plan('塔子湖体育中心·篮球场')
  await take('approach-extended')
  expect.match(await text('#sitelist'),/游戏内步行接驳/)
  await act('begin:auto')
  await delay(140)
  await plan('武汉市普仁江岸医院')
  await take('approach-direction')
  expect.match(await text('#sitelist'),/虚线仅指示方向/)
  await act('begin:auto')
  await p.waitForSelector('#progress',{visible:true,timeout:4100})
  const at=await p.$eval('#progress',b=>{
    const r=b.getBoundingClientRect()
    return [r.right-1,r.y+r.height*.5]
  })
  await p.mouse.click(...at)
  await p.waitForSelector('#progress',{hidden:true,timeout:8300})
  await delay(270)
  await take('approach-pin')
  console.log((await text('#routeTitle')),(await text('.toast')))
  expect.match(await text('#routeTitle'),/普仁江岸医院/)
  expect.match(await text('.toast'),/自动路线结束/)
})
