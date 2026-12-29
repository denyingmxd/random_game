import * as T from 'three'
import {Batch,M}from './mesh.js'
import {PI,TAU,sin,cos,abs,max,min,clamp,mix}from './geo.js'
const tyre=0x20282f,night=0x263c48,white=0xfff5d8,metal=0xb0c1c2,deep=0x123844,
  frame=0x00a5a2,light=0x6bd8c1,gold=0xffb834,cloth=0x167470,pants=0x273e57,skin=0xeab28d,
  R=.347,rear=.524,front=-.524
const rims=b=>{
  b.torus(0,0,0,.318,.029,tyre,40,0,2)
  b.torus(0,0,0,.289,.012,metal,40,M.METAL,2)
  for(let k of [-1,1])b.torus(.024*k,0,0,.307,.0041,0xdcc5a2,38,0,2)
  for(let i=0;i<24;i++){
    let a=i*TAU/24
    b.beam([.023*(i%2?1:-1),0,0],[0,.286*cos(a),.286*sin(a)],.00235,night)
    if(i%12===0)b.beam([0,cos(a)*.164,sin(a)*.164],[0,cos(a)*.251,sin(a)*.251],.013,gold,6,M.LAMP)
  }
  b.beam([-.073,0,0],[.073,0,0],.025,metal,10,M.METAL)
  b.torus(-.039,0,0,.06,.008,metal,16,M.METAL,2)
}
function chassis(b){
  const pedal=[0,.305,.045],seat=[0,.81,.144],head=[0,.812,-.38],fork=[0,.658,-.423]
  b.beam(pedal,seat,.028,frame,10)
  b.beam([0,.427,.069],fork,.041,frame,12)
  b.beam([0,.716,.126],head,.027,frame,10)
  b.beam(fork,head,.041,light,10)
  b.beam([0,.482,-.042],[0,.552,-.185],.042,white,10)
  b.beam(seat,[0,.915,.169],.021,metal,10,M.METAL)
  b.ball(0,.903,.212,.132,.048,.145,tyre,12,5)
  b.ball(0,.893,.078,.06,.035,.122,night,9,4)
  for(let k of [-1,1]){
    const s=[k*.063,R,rear]
    b.beam(s,[k*.041,.33,.038],.017,frame,8)
    b.beam(s,[k*.031,.781,.127],.014,frame,8)
    b.beam(s,[k*.074,.729,.686],.008,metal,7)
    b.beam([k*.074,.729,.686],[k*.074,.729,.316],.009,night,7)
    b.beam([k*.074,.729,.316],[k*.06,.756,.14],.008,night,6)
  }
  for(let i=0;i<5;i++)b.beam([-.074,.73,.33+i*.083],[.074,.73,.33+i*.083],.008,night,6)
  b.torus(0,R,rear,.378,.033,frame,27,M.METAL,2,-1.17,2.42)
  b.box(0,.69,.708,.112,.064,.041,night)
  b.box(0,.693,.732,.097,.049,.013,0xff3723,M.NEON)
  b.torus(.079,.305,.045,.089,.019,metal,22,M.METAL,2)
  for(let k of [-1,1])b.beam([.078,.305+k*.089,.045],[.078,.347+k*.04,.528],.009,tyre,6)
  b.torus(.079,.347,rear,.04,.009,night,14,0,2)
  b.beam([-.103,.305,.045],[.103,.305,.045],.022,night,10)
}
// Handlebar and basket pivot with the fork, in local space about the steering axis.
function handle(b){
  b.beam([0,.771,.024],[0,1.053,-.012],.022,metal,10,M.METAL)
  b.beam([-.092,1.049,-.015],[.092,1.049,-.015],.018,night,10)
  for(let k of [-1,1]){
    b.beam([.087*k,1.049,-.015],[.195*k,1.086,.022],.016,metal,10,M.METAL)
    b.beam([.18*k,1.082,.017],[.317*k,1.088,.053],.024,night,10)
    b.beam([.18*k,1.066,.021],[.288*k,1.046,-.022],.009,tyre,6)
    b.beam([.058*k,R,-.133],[.033*k,.711,-.011],.019,frame,10)
    b.beam([.045*k,R,-.133],[.176*k,.681,-.272],.007,metal,6)
    b.beam([.18*k,.685,-.048],[.045*k,.723,.012],.009,night,6)
  }
  b.ball(-.136,1.09,.006,.04,.031,.04,gold,10,5,M.METAL)
  b.ball(0,.994,-.038,.056,.052,.065,night,10,6)
  b.ball(0,.994,-.092,.045,.043,.019,0xffe6a1,12,6,M.NEON)
  b.torus(0,R,-.133,.377,.031,frame,22,M.METAL,2,-.64,1.7)
  b.box(0,.735,-.249,.364,.015,.285,deep)
  for(let m=0;m<4;m++){
    const t=m/3,y=.735+t*.215,w=.182+t*.045,d=.106-.034*t,f=.39+.038*t
    for(const k of [-1,1]){
      b.beam([k*w,y,-d],[k*w,y,-f],m===3?.008:.004,night,6)
      b.beam([-w,y,k>0?-d:-f],[w,y,k>0?-d:-f],m===3?.008:.004,night,6)
    }
  }
  for(let i=-5;i<=5;i++)for(let k of [-1,1]){
    b.beam([.0364*i,.737,k<0?-.106:-.39],[.0454*i,.946,k<0?-.072:-.428],.0033,night,5)
    if(abs(i)<5)b.beam([k*.182,.735,-.248+.028*i],[k*.227,.943,-.25+.0356*i],.0034,night,5)
  }
  b.box(0,.866,-.425,.178,.09,.014,frame)
  b.box(0,.875,-.434,.105,.014,.01,white)
}
function torso(b){
  b.cyl(0,.058,0,.179,.137,pants,12)
  b.cyl(0,.287,0,.169,.442,cloth,12,0,.222)
  b.cyl(0,.475,0,.225,.041,light,12)
  b.cyl(0,.514,0,.126,.09,deep,12)
  b.cyl(0,.567,0,.078,.12,skin,10)
  b.box(0,.288,.214,.298,.37,.157,0xad6037)
  b.box(0,.378,.256,.287,.162,.102,0xcd8344)
  b.box(0,.218,.313,.241,.118,.056,0xdd9650)
  b.box(0,.261,.344,.213,.019,.011,white)
  b.box(0,.334,.316,.038,.085,.019,night)
  b.box(0,.346,.326,.033,.032,.011,gold)
  for(let k of [-1,1]){
    b.beam([.124*k,.467,.207],[.118*k,.546,-.077],.029,night,6)
    b.beam([.118*k,.546,-.077],[.134*k,.18,-.127],.022,night,6)
    b.beam([.134*k,.18,-.127],[.165*k,.161,.221],.017,night,6)
    b.box(.091*k,.39,.311,.064,.021,.014,white)
  }
}
function helmet(b){
  b.ball(0,0,0,.127,.165,.14,skin,14,8)
  b.ball(0,.041,.042,.14,.148,.14,tyre,12,8)
  b.ball(0,.007,-.136,.023,.027,.022,skin,8,4)
  b.ball(0,.061,-.132,.126,.042,.043,0x134c60,12,6,M.METAL)
  for(const k of [-1,1]){
    b.ball(.126*k,.008,.019,.027,.043,.024,skin,8,4)
    b.beam([.129*k,.087,-.03],[.096*k,-.089,.033],.009,night,6)
    b.beam([.096*k,-.089,.033],[.053*k,-.148,-.066],.009,night,6)
    b.beam([.114*k,.044,-.114],[.13*k,.049,.055],.012,tyre,6)
  }
  b.box(0,-.059,-.13,.037,.006,.008,0x995443)
  b.ball(0,.108,.011,.16,.09,.181,night,16,7)
  b.ball(0,.136,.017,.163,.113,.186,gold,16,7)
  b.ball(0,.105,-.157,.13,.019,.067,deep,10,5)
  for(let i=-2;i<=2;i++)b.ball(i*.057,.244-.011*i*i,.02,.012,.009,.064,deep,8,4)
  b.box(0,.106,.199,.11,.027,.016,white)
}
const down=new T.Vector3(0,-1,0),v=new T.Vector3()
function limb(o,a,b){
  v.subVectors(b,a)
  o.position.copy(a)
  o.scale.y=v.length()
  o.quaternion.setFromUnitVectors(down,v.normalize())
}
function flex(start,end,len,front,bias=0){
  const d=v.subVectors(end,start)
  const h=Math.sqrt(max(0,len*len-d.lengthSq()*.25))
  const q=new T.Vector3(bias,-d.z*front,d.y*front).normalize()
  return q.multiplyScalar(h).addScaledVector(start,.5).addScaledVector(end,.5)
}
const vector=(...p)=>new T.Vector3(...p)
export class CycleRig{
  constructor(r,parent){
    this.root=new T.Group()
    this.frame=new T.Group()
    this.steer=new T.Group()
    parent.add(this.root)
    this.root.add(this.frame);this.frame.add(this.steer)
    this.steer.position.set(0,0,-.391)
    const make=(f,p=this.root)=>{
      let b=new Batch()
      f(b)
      return b.mesh(r.mat,p)
    }
    make(chassis,this.frame)
    this.a=make(rims,this.frame)
    this.a.position.set(0,R,rear)
    this.b=this.a.clone()
    this.steer.add(this.b)
    this.b.position.set(0,R,-.133)
    make(handle,this.steer)
    this.bag=make(torso)
    this.head=make(helmet)
    const segment=(col,a,b,end=col)=>make(g=>{
      g.beam([0,0,0],[0,-1,0],a,col,10,0,b)
      g.ball(0,0,0,a,a*2.32,a,col,10,5)
      g.ball(0,-1,0,b,b*2.1,b,end,10,5)
    })
    this.sides=[-1,1].map(k=>({
      k,thigh:segment(pants,.088,.073),leg:segment(0x304b62,.072,.045),
      sleeve:segment(cloth,.081,.057),arm:segment(0x205c60,.057,.043,skin),
      hand:make(b=>b.ball(0,0,0,.057,.051,.055,tyre,9,5)),
      shoe:make(b=>{
        b.ball(0,-.022,-.04,.064,.055,.118,white,10,5)
        b.box(0,-.058,-.039,.116,.029,.224,night)
        b.box(.056*k,-.025,-.04,.015,.014,.115,gold)
      }),
      pedal:make(b=>b.box(0,0,0,.102,.027,.072,tyre),this.frame),
      crank:make(b=>b.beam([0,0,0],[0,-1,0],.016,metal,8,M.METAL),this.frame)
    }))
    this.push=0
  }
  update(u,dt){
    const b=u.bike
    if(!(this.root.visible=!!b))return
    const eye=u.view===1
    const w=this.push=mix(this.push,+b.push,1-Math.exp(-dt*9.8))
    const ride=1-w,idle=1-clamp(abs(u.speed)/1.42,0,1),lean=ride*(.377-idle*.135+sin(b.crank*2)*.014)
    this.frame.position.x=.267*w
    const turn=this.steer.rotation.y=-u.turn*.284
    const hip=vector(-w*.316,.944-.065*w+.021*w*abs(sin(u.steps)),.167-.096*w)
    this.bag.position.copy(hip)
    this.bag.rotation.x=-lean
    this.head.position.copy(hip).add(vector(0,.673*cos(lean),-.673*sin(lean)))
    this.head.rotation.set(-.044,-u.turn*.25,0)
    this.head.visible=this.bag.visible=!eye
    for(let s of this.sides){
      const k=s.k,phase=k*sin(b.crank),stride=k*sin(u.steps)*clamp(abs(u.speed),0,1)
      const foot=vector(k*.139,.306+k*.162*cos(b.crank),.045-.162*phase)
      s.pedal.position.copy(foot)
      limb(s.crank,vector(k*.103,.305,.045),vector(k*.103,foot.y,foot.z))
      foot.y+=.08;foot.z+=.054
      if(k===-1)foot.lerp(vector(-.254,.082,.116),idle)
      foot.lerp(vector(-.316+k*.108,.085+.103*max(0,k*cos(u.steps)),.084+.302*stride),w)
      const pelvis=hip.clone().add(vector(.092*k,.014,0))
      const knee=flex(pelvis,foot,.438,1,k*.074)
      limb(s.thigh,pelvis,knee)
      limb(s.leg,knee,foot)
      s.shoe.position.copy(foot)
      s.shoe.rotation.x=.15*phase*ride
      const shoulder=hip.clone().add(vector(.2*k,.465*cos(lean),-.465*sin(lean)))
      const palm=vector(.267*k*cos(turn)+.046*sin(turn),1.101,-.391-.267*k*sin(turn)+.046*cos(turn))
      palm.lerp(k<0?vector(-.55,.83,.057-.225*stride):vector(.038,1.084,-.36),w)
      const elbow=flex(shoulder,palm,.312,-1,k*.193)
      limb(s.sleeve,shoulder,elbow)
      limb(s.arm,elbow,palm)
      s.hand.position.copy(palm)
      s.sleeve.visible=s.thigh.visible=!eye
    }
    this.a.rotation.x=this.b.rotation.x=-b.spin
  }
}
