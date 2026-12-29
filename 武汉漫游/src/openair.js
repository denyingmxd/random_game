import * as T from 'three'
import {M} from './mesh.js'
import {floor,first,pitch,rise,rows,t,xy,x0,z0,screenZ,screenY,screenW} from './meiyuan.js'
const stone=0xaba79f,white=0xeee9d9,frame=0x29483f,trim=0x455749,wood=0x99542d
const pi=Math.PI
const stage=(b)=>b.origin(x0,floor,z0,t)
export function meiStage(b,q,sg){
  stage(b)
  const deck=1.58
  b.box(0,.739,-.114,39.22,1.6,21.153,0xb0aca3,M.STONE)
  b.box(0,deck-.064,-.125,39.19,.123,21.09,0xb9a38a,M.PAVE)
  for(let i=0;i<9;i++){
    const y=.137+(9-i)*.157,z=10.697+i*.367
    b.box(0,y*.5,z,39.12,y,.382,0xd1c8b0,M.LIMESTONE)
    b.box(0,y,z+.153,39.15,.013,.036,white)
  }
  b.box(0,7.125,-7.04,39.18,12.586,7.233,stone,M.LIMESTONE)
  for(let k=-5;k<=5;k++){
    const x=3.38*k
    b.box(x,4.132,-10.712,2.51,3.18,.05,0x283a42,M.PANE)
    b.box(x,4.132,-10.811,.136,3.221,.09,white)
    b.box(x,4.788,-10.815,2.57,.125,.12,white)
  }
  for(let side of [-1,1]){
    const u=side*17.54
    b.box(u,7.98,1.46,3.72,13.06,11.26,0xc9c1ab,M.LIMESTONE)
    for(let k=-1;k<=1;k++){
      b.box(u+k*.943,7.046,7.129,.622,10.93,.13,0x795542)
      for(let j=0;j<4;j++)b.box(u+k*.943,2.864+j*2.753,7.206,.51,2.42,.043,0xb56b40)
    }
    for(let k=0;k<5;k++){
      const z=side===1?-.9+k*2.04:7.26-k*2.04
      b.box(u+side*1.857,7.438,z,.271,11.953,.349,0xb8b5a8,M.LIMESTONE)
    }
    b.box(side*14.74,4.024,-3.308,1.82,4.91,.154,0x151f1f,M.PANE)
    b.box(side*14.74,6.651,-3.29,1.256,.44,.11,0x93f3a3,M.NEON)
    b.box(side*15.138,6.159,6.311,1.058,5.311,1.147,0x20262a)
    for(let k=0;k<5;k++){
      b.box(side*15.138,4.06+k*1.024,6.933,.945,.883,.145,0x323234,M.METAL)
      b.ball(side*15.138,4.06+k*1.024,7.021,.315,.316,.036,0x14171a,9,5)
    }
    for(const v of [-8.1,8.1]){
      b.cyl(side*19.061,7.912,v,.282,13.337,0xbabdb9,9,M.METAL)
      b.cyl(side*19.061,1.94,v,.437,.772,frame,9)
    }
    b.box(side*13.732,6.33,-3.271,.304,9.62,.31,0xede0c9,M.METAL)
  }
  b.box(0,screenY,-2.507,26.55,14.291,1.647,0x1f222a)
  b.box(0,screenY,-1.651,screenW+.276,screenW*9/16+.276,.098,0xf6f0da)
  b.box(0,15.11,-4.35,40.44,.721,14.21,frame,M.METAL)
  // A shallow canopy, open on the side facing the bank of seats.
  for(let i=0;i<7;i++){
    b.box(0,15.06+i*.08,-1.64+i*1.684,40.161,.252,1.712,i%2?0xc1c4b9:0xcccfc3,M.METAL)
    b.box(0,14.849+i*.08,-1.65+i*1.684,40.123,.229,.131,trim)
  }
  b.box(0,15.779,9.431,40.667,1.14,.472,frame,M.METAL)
  b.box(0,16.364,9.39,40.926,.131,.663,white)
  b.box(0,15.686,9.697,12.3,1.822,.364,frame)
  b.wall(0,15.668,9.888,12.04,1.756,0xffffff,M.SIGN,0,sg.get('武 漢 大 學 · 梅 園','#203e37','#fff0ca','serif'))
  for(let j=-7;j<=7;j++){
    const x=j*2.47
    b.beam([x,14.5,-3.46],[x,15.2,9.11],.096,trim,5)
    b.cyl(x,14.85,7.803,.164,.565,0x161d25,7)
    b.cyl(x,14.558,7.803,.137,.066,0xffdf9b,7,M.NEON)
  }
  b.origin()
}
function bench(b,a,d,y,z,j){
  const mid=(a+d)*.5,w=d-a
  const color=[wood,0x8d4928,0xa3663d,0x9c5a36][j%4]
  for(let i=-1;i<=1;i++)b.box(mid,y+.434,z+i*.135,w,.078,.111,color)
  b.box(mid,y+.287,z,w,.153,.201,0x534232)
  for(let i=0;i<2;i++)b.box(mid,y+.635+i*.14,z+.205,w,.119,.072,color)
  const n=Math.ceil(w/3.34)
  for(let i=0;i<=n;i++){
    const x=a+.125+(w-.25)*i/n
    b.box(x,y+.204,z,.091,.411,.39,0x375248,M.METAL)
    b.box(x,y+.579,z+.249,.062,.487,.092,0x384643,M.METAL)
  }
}
export function projectionRoom(b){
  b.origin(x0,floor,z0,t)
  const w=8.57,z=61.999
  b.box(2.034,4.191,z,w,5.31,7.48,0xaaa596,M.LIMESTONE)
  b.box(2.034,6.966,z,w+.71,.31,8.22,frame,M.METAL)
  b.box(2.034,7.172,z,w+.244,.113,7.7,stone)
  for(let k=0;k<4;k++){
    const u=-.92+k*1.93
    b.box(u,5.057,58.217,1.475,1.227,.224,frame)
    b.box(u,5.109,58.079,1.258,1.037,.103,0x172730,M.PANE)
    b.box(u,4.456,58.066,1.682,.137,.372,white)
    b.box(u,5.136,58.01,.054,1.025,.05,trim)
  }
  b.box(3.413,5.375,65.827,1.23,2.16,.16,frame)
  b.box(1.831,6.077,65.943,1.497,.524,.11,0x173124)
  b.origin()
}
export function meiSeats(b,q){
  stage(b)
  const a=-36.31,d=35.33,mid=(a+d)/2
  for(let j=0;j<rows;j++){
    const h=(j+1)*rise+.149,v=first+pitch*j
    for(let k=0;k<2;k++){
      const z=v+pitch*(k*.5+.25)
      const y=h-rise*(1-k)*.5
      b.box(mid,y-.244,z,d-a,.488,pitch*.5+.011,j%3?0xbcb6ac:0xb0ada5,M.PAVE)
      b.box(mid,y+.003,z-pitch*.249,d-a,.009,.035,0xf6e3b6)
      for(let x of [a,d])b.box(x,y-4.66,z,.29,9.376,pitch*.5+.02,stone,M.LIMESTONE)
    }
    if(j===7||j===16||j===24)continue
    for(let k=-2;k<=1;k++){
      const room=j>=5&&j<=11
      const a=room&&k===0?8.114:k*17.42+1.09
      const d=room&&k===-1?-4.04:(k+1)*17.42-1.04
      bench(b,a,d,h,v+1.069,j+2+k)
    }
  }
  const end=first+pitch*rows,y=rows*rise+.15
  b.box(mid,y-4.91,end,d-a,9.8,.258,stone,M.LIMESTONE)
  b.box(mid,-3.527,first,d-a,7.276,.115,stone,M.STONE)
  for(let k=0;k<34;k++)b.box(mid+(k-16.5)*2.116,y+.506,end,.15,1.034,.15,trim)
  for(let i=0;i<3;i++)b.box(mid,y+.37+i*.335,end,d-a,.059,.108,trim)
  for(const side of [-1,1]){
    const u=side*32.85
    for(const [v,base]of [[15,.26],[48,.26],[87,9.3]]){
      b.cyl(u,base+6.33,v,.141,12.65,trim,8,M.METAL)
      b.box(u,base+12.37,v,2.846,1.32,.29,0x3a423f)
      for(let j=-1;j<=1;j++)for(let k of [0,1])
        b.box(u+j*.907,base+12.093+k*.55,v+.186,.827,.464,.107,0xffe4a6,M.LAMP)
    }
  }
  b.origin()
}

// A silent, local retrospective of the city. Use the same original WebGL
// photographs as the gallery. No external videos, sound or network traffic.
export function installScreen(r,views,thumbs){
  const canvas=document.createElement('canvas')
  canvas.width=960;canvas.height=540
  const ctx=canvas.getContext('2d',{alpha:false})
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  const mat=new T.MeshBasicMaterial({map:texture,toneMapped:false})
  const image=new T.Mesh(new T.PlaneGeometry(screenW,screenW*9/16),mat)
  const [x,z]=xy(0,screenZ)
  image.rotation.y=-t
  image.position.set(x,floor+screenY,z)
  image.name='梅园 · 江城影展'
  r.scene.add(image)
  r.noShadow.push(image)
  const list=views.filter(v=>v.id!=='cinema'&&thumbs[v.id])
  const frames=new Map()
  function frame(i){
    if(!list.length)return
    i=(i%list.length+list.length)%list.length
    if(!frames.has(i)){
      const img=new Image()
      img.src=thumbs[list[i].id]
      frames.set(i,img)
      if(frames.size>4)frames.delete(frames.keys().next().value)
    }
    return frames.get(i)
  }
  let last='',seconds=0
  function poster(){
    const sky=ctx.createLinearGradient(0,0,0,540)
    sky.addColorStop(0,'#0c3648');sky.addColorStop(.77,'#368b88');sky.addColorStop(1,'#072d38')
    ctx.fillStyle=sky;ctx.fillRect(0,0,960,540)
    ctx.fillStyle='#ffce85';ctx.beginPath();ctx.arc(735,146,74,0,pi*2);ctx.fill()
    ctx.strokeStyle='#f2e5bb';ctx.lineWidth=4
    for(let i=0;i<10;i++){
      ctx.beginPath();ctx.moveTo(20+i*100,413);ctx.lineTo(70+i*100,343);ctx.lineTo(120+i*100,413);ctx.stroke()
    }
    ctx.fillStyle='#ffeab6';ctx.fillRect(0,344,960,5);ctx.fillRect(0,413,960,7)
    ctx.font='700 37px serif';ctx.fillText('梅 园   ·   露 天 放 映',70,101)
    ctx.font='700 102px serif';ctx.fillText('江 城 留 影',60,236)
    ctx.font='25px sans-serif';ctx.fillText('W U H A N    /    城 市 漫 游 影 展',71,299)
    ctx.fillStyle='#fff2cc';ctx.font='28px sans-serif';ctx.fillText('长 江   ×   汉 江     ·     三 镇 的 光 与 影',68,493)
  }
  r.project=(u,dt)=>{
    if(Math.hypot(u.x-x,u.z-z)>418){image.visible=false;return}
    image.visible=true
    const watching=u.lookout?.cinema
    if(!watching||!u.lookout.paused)seconds+=dt
    const pos=watching?u.lookout.seconds:seconds
    const i=Math.floor(pos/6.4)%Math.max(1,list.length)
    const play=watching||r.u.night.value>.28
    const prev=frame(i),next=frame(i+1)
    const show=play&&prev?.complete&&prev.naturalWidth>0
    const blend=show&&next?.complete&&next.naturalWidth?Math.max(0,(pos%6.4-5.62)/.78):0
    const key=show?i+':'+Math.round(blend*24):'poster'
    if(last===key)return
    last=key
    ctx.globalAlpha=1
    if(show){
      ctx.drawImage(prev,0,0,960,540)
      const fill=ctx.createLinearGradient(0,395,0,540)
      fill.addColorStop(0,'#0a132400');fill.addColorStop(1,'#0a1324ed')
      ctx.fillStyle=fill;ctx.fillRect(0,395,960,145)
      ctx.fillStyle='#fff4d7';ctx.font='700 40px serif';ctx.fillText(list[i].name,42,491)
      ctx.textAlign='right';ctx.fillStyle='#ffe9b6';ctx.font='25px sans-serif';ctx.fillText('江 城 留 影     /     '+String(i+1).padStart(2,'0'),914,493);ctx.textAlign='left'
      if(blend>0){ctx.globalAlpha=blend;ctx.drawImage(next,0,0,960,540);ctx.globalAlpha=1}
    }else poster()
    texture.needsUpdate=true
  }
}
