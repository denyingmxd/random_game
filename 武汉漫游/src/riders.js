import * as T from 'three'
import {Batch,M}from './mesh.js'
import {sin,cos,PI,abs,max,min,clamp,hypot,angle,delta,level,noise}from './geo.js'

const dark=0x213239,steel=0xbac6c2,pants=0x374557,skin=0xe4ae83
function group(tone,bike){
  let b=new Batch()
  for(let z of [-.503,.5]){
    b.torus(0,.346,z,.313,.035,dark,18,0,2)
    b.torus(0,.346,z,.279,.009,steel,18,M.METAL,2)
    for(let i=0;i<6;i++){
      const v=i*PI/6,h=.281*cos(v),w=.281*sin(v)
      b.beam([0,.346-h,z-w],[0,.346+h,z+w],.0037,0x748180,4)
    }
  }
  const p=[0,.304,.056],h=[0,.793,-.346],s=[0,.811,.162],back=[0,.346,.5]
  for(let [a,d]of [[p,h],[p,s],[back,p],[back,s],[[0,.635,.108],h],[[0,.346,-.503],h]]){
    b.beam(a,d,.025,bike,6)
  }
  b.box(0,.855,.135,.167,.074,.266,dark)
  b.beam(h,[0,1.062,-.37],.022,dark,6)
  b.beam([-.297,1.062,-.37],[.297,1.062,-.37],.024,dark,6)
  b.box(0,.911,-.547,.343,.185,.24,bike)
  b.box(0,.994,-.547,.308,.053,.201,0x394649)
  b.box(0,.926,-.668,.119,.073,.009,0xfff6de,M.LAMP)
  b.box(0,.722,.679,.081,.046,.044,0xfd381d,M.NEON)
  b.beam([0,.695,.554],[0,.709,.269],.053,dark,4)
  for(let e of [-1,1]){
    b.beam([.059*e,.346,.503],[.059*e,.717,.48],.011,steel,5)
    b.beam([.164*e,1.349,-.043],[.214*e,1.131,-.136],.082,tone,7,0,.062)
    b.capsule([.214*e,1.131,-.136],[.246*e,1.076,-.377],.052,skin,6,0,.045)
  }
  b.ball(0,1,.113,.182,.154,.183,pants)
  b.beam([0,.984,.106],[0,1.402,-.052],.178,tone,9,0,.215)
  b.cyl(0,1.417,-.069,.079,.167,skin,7)
  b.ball(0,1.559,-.092,.13,.153,.139,skin,9,5)
  b.ball(0,1.623,-.064,.136,.114,.155,dark,9,5)
  b.ball(0,1.679,-.081,.151,.112,.178,bike,9,5)
  b.ball(0,1.592,-.198,.103,.033,.044,dark,8,4)
  b.box(0,1.657,-.247,.178,.027,.104,bike)
  b.box(0,1.243,.212,.272,.341,.122,dark)
  b.box(0,1.197,.272,.213,.088,.037,0xd0c099)
  return b
}
const root=new T.Matrix4(),leg=new T.Matrix4(),o=new T.Object3D(),axis=new T.Vector3(0,-1,0)
function move(x,y,z,X,Y,Z){
  o.position.set(x,y,z)
  o.scale.set(1,hypot(X-x,Y-y,Z-z),1)
  o.quaternion.setFromUnitVectors(axis,new T.Vector3(X-x,Y-y,Z-z).normalize())
  o.updateMatrix()
  return leg.multiplyMatrices(root,o.matrix)
}
function part(r,c){
  const b=new Batch()
  b.cyl(0,-.5,0,r*.85,1,c,6,0,r)
  b.ball(0,-.98,0,r,.146,r,c,6,4)
  return b
}
function shoes(){
  const b=new Batch()
  b.box(0,.009,-.034,.136,.068,.226,0xe6e4de)
  b.box(0,-.031,-.034,.135,.024,.219,dark)
  return b
}
export class Locals{
  constructor(g,set){
    this.g=g
    this.list=[]
    this.bikes=[set(group(0xf0b84f,0x17a39d),18,'骑手',true),set(group(0x32618a,0xf39b2c),18,'骑手',true)]
    this.upper=set(part(.082,pants),72,'骑手 · 上腿',true)
    this.lower=set(part(.062,0x455269),72,'骑手 · 小腿',true)
    this.shoe=set(shoes(),72,'骑手 · 脚踏',true)
  }
  nearby(x,z){
    this.list=[]
    const paths=new Set()
    for(const {r} of this.g.rg.query(x,z,298)){
      if(!(r.cycle&64)&&r.sid!==122750321||r.path.len<85||r.cycle&4||r.tube||paths.has(r))continue
      paths.add(r)
      const n=Math.ceil(r.path.len/(r.name?86:152))
      for(let i=0;i<n;i++){
        const start=(i+.29+noise(17*i,r.idx)*.38)*r.path.len/n
        const rev=!(r.f&1)&&i%2===0
        const v=3.25+noise(r.idx,i*12)*2.27
        this.list.push({r,start,v,rev,id:(i+r.idx)%2})
      }
    }
  }
  update(time,p){
    if(p.y>180)return
    const dx=cos(p.yaw),dz=sin(p.yaw)
    for(const {r,start,v,rev,id}of this.list){
      const l=r.path.len,dist=start+time*v
      const back=!(r.f&1)&&((dist%(l*2))>l)!==rev
      const s=back?l-dist%l:dist%l,sign=back?-1:1
      let q=r.path.at(s)
      const d2=(p.x-q.x)**2+(p.z-q.z)**2
      if(d2>24750)continue
      let off=(r.w>6?1.55:r.w<3.3?.59:.788)*sign
      if(d2<149&&p.mode===0){
        const side=(p.x-q.x)*-q.dz+(p.z-q.z)*q.dx
        const diff=off-side
        off+=clamp(Math.sign(diff||1)*max(0,1.24-abs(diff))*(1-d2/149),-1.1,1.1)
      }
      const a=r.path.at(s-1.84),b=r.path.at(s+1.84)
      const h=angle(b.x-a.x,b.z-a.z)+(back?PI:0)
      const x=q.x+cos(h)*off*sign,z=q.z+sin(h)*off*sign
      const y=level(x,z)+(r.sid===853597185?.25:r.k===6?.155:.138)
      if(this.g.collision(x,z,.367,y)||this.g.wet(x,z)&&!(r.f&2))continue
      let alpha=clamp((157-Math.sqrt(d2))/36,0,1)*clamp(min(s,l-s)/6,0,1)
      if(d2<24&&p.mode<2&&abs(p.y-y)<2){
        const toward=(x-p.x)*dz-(z-p.z)*dx
        if(toward<.3)alpha*=clamp((abs((x-p.x)*dx+(z-p.z)*dz)-.38)/.64,0,1)
      }
      if(alpha<.02)continue
      o.position.set(x,y,z)
      o.rotation.set(clamp((level(b.x,b.z)-level(a.x,a.z))/3.68*sign,-.21,.21),-h,clamp(-delta(a.yaw,b.yaw)*.44*sign,-.294,.294),'YXZ')
      o.scale.setScalar(1)
      o.updateMatrix()
      root.copy(o.matrix)
      this.bikes[id].put(root,alpha)
      for(let k of [-1,1]){
        const Y=.384+cos(dist*1.24)*k*.168,Z=.102-sin(dist*1.24)*k*.168
        const dy=Y-.962,dz=Z-.134
        const f=Math.sqrt(max(.01,.187/(dy*dy+dz*dz)-.25)),H=.962+dy*.5-dz*f,D=.134+dz*.5+dy*f
        this.upper.put(move(k*.087,.962,.134,k*.127,H,D),alpha)
        this.lower.put(move(k*.127,H,D,k*.127,Y,Z),alpha)
        o.position.set(k*.127,Y-.041,Z)
        o.scale.setScalar(1)
        o.rotation.set(0,0,0)
        o.updateMatrix()
        this.shoe.put(leg.multiplyMatrices(root,o.matrix),alpha)
      }
    }
  }
}
