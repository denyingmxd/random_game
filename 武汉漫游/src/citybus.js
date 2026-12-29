import * as T from 'three'
import {Batch,M,tint} from './mesh.js'
import {PI,sin,cos,min,max} from './geo.js'

const ink=0x202e33,shadow=0x121f26,steel=0x9da8aa,glass=0x264a5a,seat=0x198575
const light=0xfff3cb,sun=0xffbe34,ivory=0xf2f3ec
function row(b,x,z,i){
  b.cyl(x,.821,z,.039,.49,steel,6,M.METAL)
  b.box(x,1.049,z,.415,.097,.437,seat)
  b.box(x,1.308,z+.192,.42,.55,.091,i%4?seat:0x2a8b9e)
  b.box(x,1.283,z+.249,.412,.31,.038,0x176352)
  b.box(x,1.55,z+.247,.306,.047,.027,0xbad2ca)
  b.box(x,1.704,z+.216,.332,.037,.047,ink)
  for(const k of [-1,1])b.box(x+k*.15,1.64,z+.216,.036,.144,.049,ink)
}
function rider(b,x,z,i,driver=false){
  const skin=[0xe7b185,0xdca279,0xe6b890,0xc99368][i%4],top=driver?0x5392c2:[0xe69c3c,0x3c6e95,0xb8cfd7,0xe8e1d6,0x983b45,0x447255][i%6]
  const hair=[0x271f1b,0x271f1b,0x392920,0x242224][i%4]
  const h=driver?.135:0
  b.cyl(x,1.381+h,z,.168,.55,top,8,0,.214)
  b.cyl(x,1.695+h,z,.077,.118,skin,6)
  b.ball(x,1.81+h,z-.017,.119,.152,.126,skin,10,7)
  b.ball(x,1.905+h,z+.011,.137,.099,.14,hair,10,6)
  b.ball(x,1.807+h,z+.051,.128,.152,.092,hair,9,6)
  if(i%3===1)b.ball(x,1.687+h,z+.083,.14,.16,.086,hair,9,6)
  if(driver){
    b.cyl(x,1.944+h,z,.151,.085,0x293c55,10)
    b.box(x,1.913+h,z-.12,.209,.021,.16,0x1e354e)
  }
  for(let k of [-1,1]){
    b.ball(x+.053*k,1.83+h,z-.137,.011,.014,.008,shadow,6,4)
    const shoulder=[x+.172*k,1.578+h,z],elbow=[x+.218*k,1.311+h,z-.15],hand=[x+.154*k,1.327+h,z-(driver?.548:.259)]
    b.ball(...shoulder,.093,.086,.094,top,7,5)
    b.beam(shoulder,elbow,.077,top,7)
    b.beam(elbow,hand,.044,skin,6)
    b.ball(...hand,.046,.045,.064,skin,6,4)
    b.beam([x+.092*k,1.166+h,z],[x+.097*k,1.126+h,z-.365],.082,0x374b5a,7)
    b.beam([x+.097*k,1.126+h,z-.365],[x+.097*k,.714,z-.433],.069,0x334551,7)
    b.box(x+.098*k,.676,z-.482,.145,.112,.254,shadow)
  }
}
function board(){
  const c=document.createElement('canvas')
  c.width=768;c.height=128
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  const m=new T.MeshBasicMaterial({map,toneMapped:false})
  return {
    add(group,w,h,x,y,z,angle=0){
      const p=new T.Mesh(new T.PlaneGeometry(w,h),m)
      p.position.set(x,y,z)
      p.rotation.y=angle
      group.add(p)
    },
    write(code,text,color='#ffc356'){
      const g=c.getContext('2d')
      g.fillStyle='#101c20';g.fillRect(0,0,c.width,c.height)
      g.textAlign='center';g.textBaseline='middle'
      g.fillStyle=color
      g.font='bold 93px Arial,Microsoft YaHei,sans-serif'
      g.fillText(code,105,70,179)
      g.font='bold 77px Microsoft YaHei,sans-serif'
      g.fillText(text,486,67,502)
      g.fillStyle='#0003'
      for(let j=0;j<128;j+=4)g.fillRect(0,j,768,1)
      map.needsUpdate=true
    }
  }
}
function model(r,axle,school){
  const root=new T.Group(),b=new Batch(),glasswork=new Batch(),driver=new Batch()
  const exterior=board(),interior=board(),dashboard=board()
  const col=school?0x77b59b:0x107c79,lower=school?0xd9e7df:0x11688b
  const W=school?1.087:1.23,F=school?3.65:5.37
  const doors=school?[-F+.74]:[-F+.824,.88]
  const rim=0xf4eee2
  const sg=r.signs
  b.box(0,.514,0,2*W,.283,F*2,lower)
  b.box(0,.659,0,2*W-.04,.071,F*2-.025,0x879197,M.METAL)
  b.box(0,.427,0,2*W-.206,.33,F*2-.52,0x293135)
  b.box(0,2.918,0,2*W,.201,F*2,rim)
  b.box(0,2.797,0,W*2-.056,.068,F*2-.19,0xd2d5cc)
  b.box(0,3.087,.271,1.664,.244,F*.917,0xd5e1e3)
  for(let i=-2;i<3;i++)b.box(0,3.23,.221+i*.161,1.26,.051,.093,0x94a7a9)
  b.box(0,2.849,-F*.772,1.45,.435,.155,shadow)
  interior.add(root,1.402,.242,0,2.677,-F*.772+.086)
  b.box(0,1.21,F-.093,W*2-.13,1.11,.143,0x25424b)
  for(const k of [-1,1]){
    let side=k*W
    for(let d of [-1,1]){
      b.box(side*.971,1.766,d*(F-.061),.095,2.345,.124,ink)
      b.box(side*.953,2.303,d*(F-.021),.068,1.156,.106,col)
      axle(b,k*(W-.119),.437,d*(F-1.911),.276,.438,true)
    }
    b.box(0,.89,F*k,W*2-.035,.923,.128,col)
    b.box(0,.558,F*k,W*2-.016,.177,.207,lower)
    b.box(0,1.288,F*k,W*2-.071,.239,.13,ink)
    b.box(0,2.726,F*k,W*2-.079,.435,.138,shadow)
    exterior.add(root,1.987,.333,0,2.731,k*(F+.096),k===-1?PI:0)
    glasswork.box(0,1.957,k*F,2*W-.14,1.166,.04,glass,M.CARGLASS)
    b.box(0,.743,k*(F+.072),.473,.154,.034,0xd4b53d)
    b.wall(0,.746,k*(F+.092),.435,.125,0xffffff,M.SIGN,k===-1?PI:0,
      sg.plate(school?'校 园':'江 城',2,'#d29029','#16282a'))
    // Front and rear light banks, rear vents and turn indicators.
    const x=k*(W-.223)
    b.box(x,.91,-F-.067,.332,.223,.051,shadow)
    b.box(x,.935,-F-.1,.304,.067,.036,light,M.BULB)
    b.box(x,.856,-F-.103,.296,.046,.039,0xffca56,M.NEON)
    b.box(x,.982,F+.081,.149,.431,.04,0x9e2b1b)
    for(let j=0;j<3;j++)b.box(x,.833+j*.148,F+.104,.127,.092,.052,j===2?0xff9d2c:0xff351e,27)
    b.beam([k*(W-.069),2.664,-F+.02],[k*(W+.249),2.664,-F-.274],.047,ink)
    b.box(k*(W+.242),2.418,-F-.273,.21,.476,.137,ink)
    b.box(k*(W+.242),2.418,-F-.195,.177,.421,.033,0x90aebe,M.CARGLASS)
    b.box(k*.413,2.751,.02,.163,.039,F*1.89,light,M.LAMP)
    b.box(k*.357,2.503,0,.031,.037,F*1.41,steel,M.METAL)
    b.box(side*.891,2.661,0,.148,.177,F*1.921,0xf0efdb)
    b.box(side*.899,2.56,.02,.121,.035,F*1.901,ink)
    b.box(side*.94,1.341,0,.042,.079,2*F-.18,sun)
    const frames=k<0?[-F,F]:[-F,...doors.flatMap(p=>[p-.661,p+.661]),F]
    for(let i=0;i<frames.length;i+=2){
      const a=frames[i],z=(a+frames[i+1])/2,l=frames[i+1]-a
      if(l<=.01)continue
      b.box(side,1.012,z,.081,.777,l,ivory)
      b.box(side*1.006,.582,z,.095,.277,l,col)
      b.box(side*1.007,1.288,z,.092,.159,l,col)
      b.box(side,2.681,z,.103,.302,l,ink)
      b.box(side,1.495,z,.102,.241,l,ink)
      glasswork.box(side,2.073,z,.041,.979,l,glass,M.CARGLASS)
      b.box(side*1.008,2.927,z,.081,.123,l,col)
      const m=Math.ceil(l/1.545)
      for(let j=0;j<=m;j++)b.box(side,2.036,a+l*j/m,.092,1.268,.066,ink)
      if(l>2.3)b.wall(side+k*.055,.98,z,1.78,.292,0xffffff,M.SIGN,k*PI/2,
        sg.get(school?'校 园 巴 士':'武 汉 公 交','#f1f4e9',school?'#9c3124':'#036661'))
    }
  }
  // Driver's compartment and handrails, outside moving doors.
  for(let i=0;i<5;i++)b.box(0,.925+i*.059,F+.078,1.023,.03,.031,shadow)
  b.box(0,1.321,-F+.114,W*2-.17,.173,.352,ink)
  b.box(-.566,1.52,-F+.157,.698,.218,.174,shadow)
  dashboard.add(root,.602,.133,-.556,1.515,-F+.262)
  for(const s of [-1,1]){
    const x=-.55+s*.31
    b.beam([x,1.619,-F+.07],[x+s*.18,1.68,-F+.045],.008,shadow)
    b.beam([x+s*.02,1.659,-F+.056],[x+s*.37,1.69,-F+.044],.009,shadow)
  }
  for(let i=0;i<4;i++)b.box(.171+i*.095,1.419,-F+.234,.066,.055,.079,[0x1f7769,0xd69232,0x6f878d,0xb6382f][i])
  b.torus(-.55,1.423,-F+.611,.245,.023,ink,24,0,0)
  b.cyl(-.55,1.217,-F+.611,.06,.489,ink,8)
  b.box(-.57,1.248,-F+1.223,.487,.231,.432,shadow)
  b.box(-.57,1.534,-F+1.444,.49,.799,.152,ink)
  rider(driver,-.57,-F+1.223,0,true)
  b.cyl(.396,1.343,-F+1.289,.035,1.38,sun,9)
  b.box(.393,1.851,-F+1.289,.225,.291,.144,ink)
  b.box(.393,1.905,-F+1.373,.158,.087,.016,0x50f5c0,M.NEON)
  for(let k of [-1,1]){
    for(let z=-F+2.36;z<F-1.4;z+=2.39)b.cyl(.358*k,1.591,z,.026,1.884,sun,7)
    for(let z=-F+2.26;z<F-1.47;z+=.66){
      b.box(.36*k,2.433,z,.023,.16,.025,ink)
      b.torus(.36*k,2.27,z,.087,.019,sun,12,0,1)
    }
    let j=0
    for(let z=-F+2.454;z<F-.387;z+=.935){
      j++
      if(k>0&&doors.some(a=>Math.abs(a-z)<1.07))continue
      const x=k*(W-.274)
      row(b,x,z,j)
      if((Math.round(j+k)+2)%3===0&&z<F-1.64&&!(k>0&&Math.abs(z+1.42)<.773))
        rider(b,x,z,j)
      if(k===-1&&!school&&j>=2)row(b,-.487,z,j)
    }
  }
  b.mesh(r.mat,root,'车厢')
  const panes=glasswork.mesh(r.mat,root),staff=driver.mesh(r.mat,root),panels=[]
  for(let z of doors){
    for(let k of [-1,1]){
      const door=new T.Group(),a=new Batch()
      door.position.set(W+.066,0,z+k*.332)
      root.add(door)
      a.box(0,.975,0,.087,.63,.651,col)
      a.box(0,2.639,0,.084,.286,.661,ink)
      for(let d of [-1,1])a.box(0,1.871,d*.314,.073,1.537,.052,ink)
      a.box(0,1.392,0,.06,.052,.654,sun)
      a.cyl(-.08,1.576,k*.22,.018,1.24,sun,6)
      a.mesh(r.mat,door)
      const w=new Batch()
      w.box(0,1.888,0,.026,1.248,.616,glass,M.CARGLASS)
      const side=w.mesh(r.mat,door)
      panels.push({door,side,z:door.position.z,k})
    }
  }
  return {root,panels,staff,panes,exterior,interior,dashboard}
}
export class TransitBody{
  constructor(r,fleet,axle){
    this.models=[model(r,axle,false),model(r,axle,true)]
    for(const m of this.models){m.root.visible=false;fleet.add(m.root)}
  }
  update(ride,speed){
    for(const [j,m] of this.models.entries()){
      m.root.visible=!!ride&&+ride.line.campus===j
      if(!m.root.visible)continue
      m.panes.visible=!ride.view
      m.staff.visible=ride.view!==1
      for(const {side,door,z,k} of m.panels){
        side.visible=!ride.view
        door.position.x=(j?1.087:1.23)+.066+min(1,ride.doors*6)*.09
        door.position.z=z+k*ride.doors*.686
      }
      if(m.key!==ride.line){
        m.key=ride.line
        m.exterior.write(ride.line.ref,ride.line.last,j?'#51edb1':'#ffc356')
      }
      const speedK=Math.round(speed*3.6)
      if(ride.view===1&&m.speed!==speedK){
        m.speed=speedK
        m.dashboard.write(String(speedK).padStart(2,'0'),'km/h    '+(speedK?'D':'P')+'    91%','#7ff7d7')
      }
      const sign=ride.standing?ride.current:ride.next
      if(sign!==m.station||m.stationary!==ride.standing){
        m.station=sign;m.stationary=ride.standing
        m.interior.write(ride.standing?'到站':'下站',sign.name,'#9cf7bc')
      }
    }
  }
}
