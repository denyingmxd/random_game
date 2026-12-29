import * as T from 'three'
import { Batch, M } from './mesh.js'
import { sin,cos,PI,min,max,abs,clamp } from './geo.js'
import { railPoint, serviceText, wrapS } from './rail.js'

const steel=0xbac5cb, navy=0x1a4159, rim=0x7c8f9c, ink=0x102636,
  soft=0xe7ebe8,coal=0x192229,lamp=0xf6fcff, yellow=0xffc54a
const BOX=61,TILE=62,WAY=63,FABRIC=64,TRIM=65,SIDE=66
const vertex=`
attribute vec4 look;
varying vec3 P;varying vec2 U;varying vec4 C;
void main(){
  vec4 v=modelMatrix*vec4(position,1.);
  P=v.xyz;C=vec4(look.rgb/255.,look.w);U=uv;
  gl_Position=projectionMatrix*viewMatrix*v;
}`
const fragment=`
varying vec3 P;varying vec2 U;varying vec4 C;
uniform sampler2D letter,consolePanel;
uniform float room,day,illum,phase,approach;
uniform vec3 lineColor;
float hash(vec2 p){vec3 v=fract(p.xyx*vec3(.1012,.1148,.1018));v+=dot(v,v.yzx+32.11);return fract((v.x+v.z)*v.y);}
float modLine(float a,float w,float d){float b=abs(fract(a/d+.5)-.5)*d;return 1.-smoothstep(w,w+max(.002,fwidth(a)),b);}
void main(){
  int m=int(floor(C.w+.5));
  vec3 c=C.xyz;
  vec3 view=cameraPosition-P;
  float d=max(.001,length(view));
  vec3 e=view/d;
  vec3 n=normalize(cross(dFdx(P),dFdy(P)));
  if(dot(n,e)<0.)n=-n;
  float f=1.-abs(dot(n,e));
  float t=.94+.06*n.y-.075*n.x+.046*n.z;
  float glint=0.;
  vec2 pp=(P.xz+vec2(P.y*.753,P.y*1.3))*121.;
  float grit=hash(floor(pp));
  vec3 ref=reflect(-e,n);
  float metal=pow(max(0.,dot(ref,normalize(vec3(.37,1.,-.16)))),19.);
  float side=pow(max(0.,dot(ref,normalize(vec3(-.72,.47,.33)))),6.);
  float tile=modLine(U.x,.005,1.8)+modLine(U.y,.006,.55);
  if(m==13||m==67){
    c=m==67?texture2D(consolePanel,U).rgb:texture2D(letter,U).rgb;
    t=1.;
  }else if(m==25||m==20){
    c=m==25?c*1.16:c*1.04;
    t=1.;
  }else{
    if(m==61){
      // Segment rings and paired tie bolts in a bored tunnel, in metres.
      float r=modLine(U.x,.024,1.6);
      float a=modLine(U.y+.43*mod(floor(U.x/1.6),2.),.012,2.26);
      float bolt=1.-smoothstep(.041,.089,length(vec2(fract((U.x+.18)/1.6)*1.6-.365,fract(U.y/.72)*.72-.36)));
      float light=.73+.27*cos(U.x*.375);
      c*=.83+.11*grit-.39*r-.31*a-.38*bolt;
      t*=light+(1.-smoothstep(3.,40.,d))*.19;
    }
    if(m==62)c*=1.-.17*tile-.02*grit;
    if(m==63){
      // Trackbed, sleepers, plates and rail shadows.
      float s=modLine(U.y,.136,.635);
      c=mix(c*(.73+grit*.31),vec3(.242,.252,.267),s*.93);
      c*=1.-.21*modLine(abs(U.x)-.72,.093,2.);
    }
    if(m==64){
      c*=.938+.084*grit-.11*modLine(U.x,.013,.431);
    }
    if(m==65)c=lineColor;
    if(m==66){
      c*=.93+.055*grit;
      glint=.107*pow(abs(ref.y),12.)+.19*f*f;
    }
    if(m==21){
      c*=.78+.19*abs(n.y)+.086*grit;
      glint+=.28*metal+.174*side+.095*f;
    }
    if(room>.5) {
      // Soft bounce from the ceiling strips and the side glazing.
      float wall=1.-smoothstep(.83,1.44,abs(P.x));
      float low=1.-smoothstep(1.14,1.89,P.y);
      t*=.885+.083*wall-.064*low+.082*illum+.078*day;
      if(m==66){
        float refl=abs(ref.x)-.42;
        glint+=illum*.137*(1.-smoothstep(.014,.086,abs(refl)));
      }
      t+=.023*sin(phase+P.z*.6)*(1.-day);
    }else{
      t*=.86+min(.18,abs(n.y)*.22);
      if(m==21)glint+=.08;
      t+=.18*(1.-smoothstep(3.,39.,d));
    }
  }
  vec3 col=c*t+glint;
  if(room<.5){
    float fade=exp(-d*(m==25?.0049:.0078));
    col=mix(vec3(.032,.056,.079),col,fade);
    col=mix(col,vec3(.6,.74,.83),approach*smoothstep(14.,127.,d));
  }
  gl_FragColor=vec4(col,1.);
}`
const cell=(x,y,w,h)=>[(x+1.5)/2048,1-(y+h-1.5)/1024,(w-3)/2048,(h-3)/1024]
const uv={
  stop:cell(0,0,1024,288),exit:cell(1024,0,1024,240),ad:cell(1024,240,512,540),speed:[.002,.006,.496,.988],
  data:[.502,.006,.496,.988],strip:cell(0,572,1024,170),caution:cell(0,742,1024,124),
  map:cell(0,866,1488,158),logo:cell(1536,240,512,520),number:cell(1536,760,512,264)
}
class Displays{
  constructor(){
    const c=document.createElement('canvas')
    c.width=2048;c.height=1024
    this.ctx=c.getContext('2d')
    this.tex=new T.CanvasTexture(c);this.tex.anisotropy=4
    this.tex.colorSpace=T.NoColorSpace
    const screen=document.createElement('canvas')
    screen.width=640;screen.height=178
    this.console=screen.getContext('2d')
    this.console.setTransform(.625,0,0,178/284,0,-288*178/284)
    this.panel=new T.CanvasTexture(screen)
    this.panel.colorSpace=T.NoColorSpace
    this.panel.minFilter=T.LinearFilter
    this.panel.generateMipmaps=false
    this.key=''
  }
  update(ride,platform){
    const station=platform||ride.current
    const lin=ride.line,n=lin.n, dest=ride.leg.to
    const cur=ride.standing?ride.current:ride.next
    const v=Math.round(ride.speed*3.6)
    const met=Math.round(ride.dNext/5)*5
    const key=[n,ride.dir,station.name,dest.name,cur.name,ride.standing].join(':')
    const gauge=[key,v,met].join(':')
    if(gauge===this.last)return
    let c=this.console
    c.textBaseline='middle'
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
    const text=(s,x,y,size,color,w,align='center',b=700)=>{
      c.textAlign=align;c.fillStyle=color;c.font=b+' '+size+'px "Microsoft YaHei","PingFang SC",Arial,sans-serif'
      c.fillText(s,x,y,w)
    }
    const block=(x,y,w,h,col,fn)=>{
      c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
      rect(0,0,w,h,col);fn();c.restore()
    }
    const white='#ffffff',light='#cce9ee', gold='#ffc654',accent=lin.color
    const direction=ride.leg.head
    block(0,288,512,284,'#081822',()=>{
      const k=v/120
      rect(19,14,474,3,'#47647d')
      text('运行速度     km/h',246,47,29,light,450)
      text(v,251,147,145,white,330)
      for(let i=0;i<36;i++)rect(24+13*i,238,9,23,i/36<=k?'#56f6d4':'#253943')
    })
    block(512,288,512,284,'#122535',()=>{
      text(lin.label+'   '+direction,25,41,32,light,462,'left')
      rect(22,75,461,2,'#58778f')
      text(cur.name,27,130,65,white,455,'left')
      text(ride.standing?'停 站':met+' m',26,218,43,ride.standing?gold:'#5df6cc',420,'left')
    })
    this.last=gauge
    this.panel.needsUpdate=true
    if(key===this.key)return
    c=this.ctx
    c.textBaseline='middle'
    block(0,0,1024,288,'#f6f7f3',()=>{
      rect(0,0,1024,31,accent);rect(0,248,1024,40,accent)
      text(station.name,512,116,118,'#182c37',848)
      text(station.en||'WUHAN  METRO',512,209,39,'#304753',917,'center',500)
    })
    block(1024,0,1024,240,'#102532',()=>{
      text('出 口   ↑',248,91,102,gold,393)
      text('EXIT',236,186,47,gold,360)
      rect(481,39,2,171,'#a0c0cf')
      const transfer=station.links.some(a=>a.change)
      text(transfer?'↗    换 乘':'↗    站 厅',758,91,92,white,428)
      text(transfer?'TRANSFER':'CONCOURSE',770,186,44,light,442)
    })
    block(0,572,1024,170,'#102337',()=>{
      rect(10,12,174,146,accent)
      text(n===21?'阳逻线':n,97,86,102,white,162)
      text((ride.standing?'当前站   ':'下一站   ')+cur.name,605,66,66,white,787)
      text(cur.en||direction,608,131,32,'#b5e2ed',725)
    })
    block(0,742,1024,124,'#f0c649',()=>{
      text('请 勿 倚 靠 车 门    ·    小 心 站 台 间 隙',512,66,51,'#192831',955)
    })
    block(0,866,1488,158,'#f0f2ef',()=>{
      const count=min(7,lin.list.length)
      const list=[]
      const start=lin.ring ? cur.i-2*ride.dir:clamp(cur.i-2*ride.dir,ride.dir>0?0:count-1,ride.dir>0?lin.list.length-count:lin.list.length-1)
      for(let i=0;i<count;i++)list.push(lin.list[(start+ride.dir*i+lin.list.length)%lin.list.length])
      rect(0,53,1488,13,accent)
      list.forEach((node,i)=>{
        const x=(i+.5)*1488/count
        c.beginPath();c.arc(x,59,21,0,PI*2);c.fillStyle=node===cur?'#ffad1a':white;c.fill();c.lineWidth=7;c.strokeStyle='#1e4155';c.stroke()
        text(node.name,x,113,36,'#182936',1488/count-10)
      })
    })
    block(1024,240,512,540,'#105577',()=>{
      const gradient=c.createLinearGradient(0,0,0,540)
      gradient.addColorStop(0,'#065880');gradient.addColorStop(1,'#e29b64')
      rect(0,0,512,540,gradient)
      text('江 城 晚 风',256,109,80,white,426)
      text('R I V E R    C I T Y',256,192,34,'#fff6dc',430)
      c.beginPath();c.arc(331,340,90,0,PI*2);c.fillStyle=gold;c.fill()
      for(let i=0;i<24;i++)rect(i*22,340+Math.cos(i*6.5)*50+Math.sin(i*.34)*65,24,225,'#124b5b')
      rect(0,432,512,108,'#1e6980')
      for(let i=0;i<18;i++)rect((i*371)%490,437+i*6,44,1.2,'#fbeec1')
    })
    block(1536,240,512,520,'#eef4f3',()=>{
      text('武汉',256,158,167,'#11415b',460)
      text('WUHAN',256,292,76,'#195572',459)
      rect(142,373,227,12,accent)
      text('轨道交通',256,445,43,'#33414f',389)
    })
    block(1536,760,512,264,accent,()=>{
      text(n===21?'阳逻线':n+'号线',256,92,91,white,422)
      text(direction,256,195,45,white,446)
    })
    this.key=key
    this.tex.needsUpdate=true
  }
}
export function passenger(b,x,y,z,t,seed,seated=false) {
  const skin=[0xc68c63,0xe3aa83,0xf4c49d][seed%3]
  const coat=[0x2b4658,0xb1b1a0,0xf6e6cf,0xb37646,0x80504c,0x4e797e][seed%6]
  const pants=seed%3===1?0x435977:0x263544
  b.origin(x,y,z,t)
  const waist=seated?.51:.9,hair=seed%3===2?0x4b3433:0x1a222a
  const h=waist+.69+(seed%4)*.019
  b.cyl(0,waist+.295,0,.209,.59,coat,8,0,.224)
  b.ball(0,waist+.521,0,.238,.125,.193,coat,8,4)
  b.cyl(0,waist+.6,0,.073,.15,skin,6)
  b.ball(0,h,-.026,.124,.162,.132,skin,10,6)
  b.ball(0,h+.052,.012,.137,.149,.146,hair,10,6)
  if(seed%2)b.ball(0,h-.047,.083,.144,.18,.079,hair,8,6)
  if(seed%3===0)b.box(0,h-.008,-.142,.218,.042,.027,ink)
  if(seed%3===1)b.box(0,h-.055,-.139,.218,.111,.054,0xd2e5ed)
  b.box(0,waist+.302,.203,.276,.366,.152,seed%2?0x3b434b:0x83654f)
  b.box(0,waist+.239,.283,.209,.145,.027,0x283540)
  for(const j of [-1,1]){
    const xf=j*.108, f=seated?-.38:0
    b.beam([j*.094,waist+.015,0],[xf,.461,f],.095,pants,7)
    b.beam([xf,.46,f],[xf,.095,f-.04],.083,pants,7,0,.065)
    b.box(xf,.066,f-.084,.153,.123,.268,0x1a252c)
    b.box(xf,.024,f-.086,.16,.038,.281,0x74777a)
    const phone=j===1 && seed%2
    const target=phone?[.069,waist+.391,-.332]:[j*.203,waist+(seated?.14:-.061),seated?-.227:-.071]
    b.beam([j*.19,waist+.502,0],[j*.243,waist+.214,-.047],.082,coat,7,0,.07)
    b.beam([j*.243,waist+.214,-.047],target,.069,coat,7,0,.048)
    b.ball(...target,.059,.079,.056,skin,7,4)
    if(phone)b.box(.069,waist+.446,-.364,.109,.182,.022,0x122938)
  }
  b.origin()
}
function hardware(b){
  // A small cab with a broad sightline, paired wipers and a two-screen desk.
  b.box(0,1.53,-1.31,2.712,.81,.52,soft)
  b.box(0,1.943,-1.142,2.695,.165,.672,ink)
  b.box(0,2.04,-1.234,2.62,.065,.376,0x4b5e69,M.METAL)
  b.box(0,2.085,-1.388,2.68,.072,.08,0x19262d)
  b.box(0,3.65,-1.42,2.73,.37,.18,soft,M.METAL)
  b.box(0,3.44,-1.399,2.6,.082,.09,ink)
  b.box(0,3.392,-1.245,1.072,.239,.156,ink)
  b.wall(0,3.392,-1.152,1.014,.177,0xffffff,M.SIGN,0,uv.strip)
  for(const j of [-1,1]){
    b.box(j*1.246,2.755,-1.4,.252,1.636,.205,0x36444d)
    b.box(j*1.154,2.752,-1.37,.068,1.419,.164,ink)
    b.beam([j*1.023,3.432,-1.381],[j*1.147,3.305,-1.381],.067,ink,6)
    b.beam([j*1.027,2.089,-1.384],[j*1.153,2.23,-1.384],.063,ink,6)
    // Low parked wipers. Their blades stay outside the central view.
    b.beam([j*.97,2.09,-1.427],[j*.852,2.478,-1.43],.016,0x27323a,6)
    b.beam([j*.818,2.303,-1.425],[j*.922,2.907,-1.425],.012,0x151d26,5)
    b.box(j*.362,2.201,-1.153,.632,.291,.125,0x16232c)
    b.box(j*.362,2.2,-1.087,.586,.266,.026,0x364554)
    b.wall(j*.362,2.201,-1.069,.546,.238,0xffffff,67,0,j<0?uv.speed:uv.data)
    b.box(j*.92,2.063,-1.117,.39,.108,.271,0x26333e)
    for(let k=-2;k<=2;k++)b.cyl(j*.92+.065*k,2.127,-1.032,.023,.037,[yellow,0x9aa4a7,0xbcdcac,0x7ceaea,0xd35540][k+2],8,M.METAL)
    b.box(j*1.056,2.229,-1.024,.119,.17,.134,0x344957,M.METAL)
    b.beam([j*1.026,2.318,-.987],[j*.907,2.353,-.913],.045,0x192a35,10)
    b.box(j*1.29,2.51,-.721,.197,2.61,.175,0xd0d6d9,M.METAL)
    b.box(j*1.279,2.43,-.575,.077,1.37,.051,steel,M.METAL)
    b.box(j*1.27,2.893,-.556,.089,.085,.075,0xc23426)
  }
}
function salon(mat,glass,scene){
  const b=new Batch(),windows=new Batch()
  b.box(0,1.092,8.75,2.91,.254,20.58,0x858f99,SIDE)
  b.box(0,3.814,8.81,2.76,.182,20.74,soft)
  b.box(0,3.686,8.78,.774,.128,20.61,0xd7e1e3)
  b.box(0,3.616,8.78,.65,.028,20.61,0xc6d0d1)
  windows.wall(0,2.764,-1.405,2.312,1.396,0xffffff)
  hardware(b)
  for(const j of [-1,1]){
    b.box(.37*j,1.224,8.83,.022,.008,20.45,0xb8c3bf)
    b.box(.669*j,3.675,8.91,.152,.079,20.51,lamp,M.BULB)
    b.box(.84*j,3.689,8.93,.054,.132,20.51,steel,M.METAL)
    b.box(1.15*j,3.54,8.843,.531,.239,20.51,0xd7dedc)
    b.box(1.14*j,3.409,8.849,.539,.05,20.51,0x4380ae,TRIM)
    b.box(1.348*j,3.31,8.843,.125,.254,20.51,0xf6f4ee)
    b.beam([.718*j,3.266,-.366],[.718*j,3.266,18.71],.014,steel,8,M.METAL)
    for(let i=0;i<36;i++){
      let t=i*.538-.17
      b.box(.719*j,3.258,t,.067,.052,.035,0x3d4d59)
      b.box(.719*j,3.176,t,.043,.152,.017,0x2b4b5c)
      // Triangular hanging rings with chamfered corners.
      const p=[.72*j,3.111,t]
      for(let k of [-1,1])b.beam(p,[.719*j,2.996,t+k*.072],.0121,0x3392bb,6,TRIM)
      b.beam([.72*j,2.996,t+.072],[.72*j,2.996,t-.072],.015,steel,7,M.METAL)
    }
    for(let i=0;i<5;i++){
      const z=.1+4.2*i, door=z+2.1
      b.box(1.346*j,1.667,z,.138,.891,2.83,0xd0d9d8)
      b.box(1.339*j,3.103,z,.126,.254,2.83,0xdee6e5)
      for(let k of [-1,1])b.box(1.33*j,2.531,z+1.245*k,.155,1.79,.359,0xe5e8e4)
      b.box(1.306*j,2.076,z,.152,.064,2.19,0x22323a)
      b.box(1.307*j,2.997,z,.151,.064,2.19,0x22323a)
      for(let k of [-1,1])b.box(1.304*j,2.539,z+k*1.062,.146,.933,.06,0x304151)
      windows.wall(1.351*j,2.539,z,2.103,.906,0xffffff,0,j*PI/2)
      if(i>0) {
        b.box(1.039*j,1.636,z,.498,.139,2.46,0x23618a,TRIM)
        b.box(1.216*j,1.885,z,.114,.46,2.454,0x1b6286,TRIM)
        b.box(1.065*j,1.513,z,.416,.113,2.46,0x80919c,M.METAL)
        for(let s=-2;s<=2;s++){
          b.box(1.037*j,1.708,z+.469*s,.479,.049,.45,0x3088ae,FABRIC)
          b.box(1.144*j,1.912,z+.469*s,.044,.408,.45,0x3088ae,FABRIC)
        }
        for(const k of [-1,1]){
          b.cyl(.765*j,2.481,z+k*1.208,.021,1.583,steel,7,M.METAL)
          b.beam([.766*j,1.741,z+k*1.208],[1.23*j,1.741,z+k*1.208],.019,steel,6,M.METAL)
          b.cyl(.763*j,3.258,z+k*1.208,.043,.076,0x215171,7)
        }
        b.wall(1.263*j,3.144,z,1.922,.195,0xffffff,M.SIGN,j*PI/2,uv.map)
      }
      if(i===4)continue
      b.box(1.343*j,1.237,door,.281,.044,1.579,yellow)
      b.wall(1.245*j,3.288,door,1.277,.206,0xffffff,M.SIGN,j*PI/2,uv.strip)
      for(const k of [-1,1])b.box(1.301*j,2.198,door+.703*k,.113,2.027,.089,0x34454d)
      b.box(1.287*j,3.181,door,.093,.068,1.387,0x617485)
    }
    b.box(1.343*j,2.211,18.731,.161,2,1.63,0xedf1ef)
  }
  for(let z of [2.19,6.4,10.64,14.8]){
    b.beam([-.722,3.259,z],[.722,3.259,z],.017,steel,7,M.METAL)
    b.cyl(0,3.456,z,.017,.375,steel,7,M.METAL)
  }
  b.box(0,2.49,19.23,2.74,2.76,.28,0xe7e8df)
  b.box(0,2.22,19.019,1.41,2.18,.195,0x384b57)
  b.box(0,2.22,18.893,1.266,2.035,.113,0x85919b)
  for(let j of [-1,1])b.box(j*.316,2.537,18.819,.44,.862,.056,0x334652)
  b.wall(0,3.424,18.714,1.26,.187,0xffffff,M.SIGN,PI,uv.strip)
  for(const [x,z,i] of [[-1,8.1,1],[1,9.14,5],[-1,12.76,0],[-1,13.22,3],[1,16.78,4]])passenger(b,x,1.22,z,x>0?-PI/2:PI/2,i,true)
  passenger(b,-.54,1.22,15.34,-.44,2)
  b.mesh(mat,scene,'地铁 · 车厢')
  const panes=windows.mesh(glass,scene,'车窗反射')
  panes.renderOrder=40
  const leaves=[]
  for(let j of [-1,1])for(let k of [-1,1]){
    const m=new Batch(),n=new Batch()
    for(let i=0;i<4;i++){
      const x=1.37*j, z=2.2+4.2*i+k*.347
      m.box(x,1.619,z,.069,.794,.697,0xdde5e5,M.METAL)
      m.box(x,3.026,z,.069,.304,.697,0xe1e6e6,M.METAL)
      for (const a of [-1,1]){
        m.box(x,2.442,z+.292*a,.071,.901,.12,0xc9d3d2,M.METAL)
        m.box(x-.024*j,2.444,z+.227*a,.03,.892,.032,0x213441)
      }
      m.box(x-.034*j,2.003,z,.051,.038,.492,0x2a3c48)
      m.box(x-.034*j,2.874,z,.051,.038,.492,0x2a3c48)
      m.box(x-.034*j,2.228,z-k*.33,.039,1.943,.023,0x243038)
      m.wall(x-.061*j,2.937,z,.584,.066,0xffffff,M.SIGN,j*PI/2,uv.caution)
      m.box(x-.046*j,1.357,z,.044,.111,.678,0x187498,TRIM)
      m.box(x-.049*j,1.927,z,.046,.039,.672,yellow)
      n.wall(x,2.438,z,.461,.847,0xffffff,0,j*PI/2)
    }
    const panels=[m.mesh(mat,scene,'列车车门'),n.mesh(glass,scene,'车门玻璃')]
    panels[1].renderOrder=42
    leaves.push({j,k,panels})
  }
  return leaves
}
const frameAt=(line,dir,s)=>{
  const q=railPoint(line,s*dir,dir,2.05)
  const dx=cos(q.yaw),dz=sin(q.yaw)
  // Extend a little beyond terminal platforms, including the city boundary.
  if(!line.ring){
    const d=s-clamp(s,min(0,dir*line.path.len),max(0,dir*line.path.len))
    q.x+=d*dz;q.z-=d*dx
  }
  return {q,pt:(x,h)=>[q.x+dx*x,q.y+h,q.z+dz*x]}
}
function pose(b,frame){const {x,y,z,yaw}=frame.q; b.origin(x,y,z,yaw)}
function bore(b,a,v,s,l,open){
  const strip=(x,y,X,Y,col,m=0,o=0)=>b.face(a(x,y),v(x,y),v(X,Y),a(X,Y),col,m,l,Math.hypot(x-X,y-Y),s,o)
  if(!open) {
    let start=-1.086
    const at=t=>[2.895*cos(t),2.57+2.895*sin(t)]
    for(let k=0;k<22;k++){
      const u=start+(PI-2*start)*k/22,w=start+(PI-2*start)*(k+1)/22
      strip(...at(u),...at(w),k>7&&k<15?0x5e666d:0x70787c,BOX,2.876*(u-start))
    }
    for(const j of [-1,1]){
      strip(j*1.21,-.08,j*2.66,-.08,0x44484d)
      strip(j*2,-.14,j*2,.61,0x595f63,TILE)
      strip(j*2,.61,j*2.19,.61,0xcba44d)
      strip(j*2.19,.61,j*2.89,.61,0x989893,TILE)
      for(let y of [1.12,1.27,1.48,1.57,2.02,2.26]){
        const x=j*Math.sqrt(2.779**2-(y-2.57)**2)
        strip(x,y,x,y+.091,y===2.02?0x8a4032:0x252c34,M.METAL)
      }
      strip(j*2.773,2.53,j*2.778,2.79,0x3f474c)
      strip(j*2.251,4.03,j*2.095,4.256,0x444d54,M.METAL)
      strip(j*2.254,4.03,j*2.155,4.062,0xc8c8c7,M.METAL)
      strip(j*1.986,1.06,j*1.986,1.128,0xffc846,M.METAL)
    }
    strip(-.136,5.11,.136,5.11,0x313732,M.METAL)
    strip(-.031,4.83,.031,4.83,0x715e49,M.METAL)
  }else{
    strip(-6.36,-.093,1.636,-.093,0x3a4147,TILE)
    strip(-6.38,-.1,-6.38,5.66,0x979c99,TILE)
    strip(-6.37,1.26,-6.37,1.74,0x416c8a,TRIM)
    strip(-6.4,5.64,10.62,5.64,0x889092,TILE)
    strip(1.608,-.12,1.608,1.22,0x555c61,TILE)
    strip(1.608,1.22,10.66,1.22,0xe1dbc8,TILE)
    strip(1.62,1.235,1.761,1.235,0xffd75e)
    strip(1.766,1.235,1.807,1.235,0x23232b)
    strip(2.46,1.233,2.69,1.233,0xeab64c)
    strip(10.61,1.22,10.61,5.7,0xdde1db,TILE)
    strip(10.595,2.56,10.595,3.169,0x267d9b,TRIM)
    strip(1.64,4.08,1.64,5.57,0x20384b,M.METAL)
    strip(1.61,4.238,1.61,4.592,0x17628b,TRIM)
    strip(1.65,4.02,10.63,4.02,0xe7e7da,TILE)
    for(const k of [-5.78,-2,1.23,2.28,4.59,7.666,9.46]){
      const h=k<=1.23?5.16:3.977
      strip(k,h,k+.177,h,0xfffaeb,M.BULB)
      strip(k,h,k,h+.214,0x9d9f99,M.METAL)
    }
    strip(-3.9,4.78,.9,4.78,0x424b4d)
    strip(-.07,4.74,.07,4.74,0x5f5b54,M.METAL)
  }
  for(const mid of open?[0,-4.1]:[0]){
    b.face(a(mid-1.37,-.052),a(mid+1.37,-.052),v(mid+1.37,-.052),v(mid-1.37,-.052),0x525557,WAY,2.74,l,-1.37,s)
    for(const j of [-1,1]){
      const x=mid+.718*j
      strip(x-.062,.116,x+.062,.116,0xd4dfe1,M.METAL)
      strip(x-.051,-.061,x-.051,.119,0x493f34,M.METAL)
      strip(x+.051,-.061,x+.051,.119,0x4f4943,M.METAL)
      strip(mid+1.17*j,.014,mid+1.271*j,.014,0x22282c,M.METAL)
    }
  }
}
function walkway(b,line,dir,s,k){
  const a=frameAt(line,dir,s);pose(b,a)
  for(const j of [-1,1]){
    b.box(j*2.225,1.634,0,.087,2.047,.146,0x858c8d,M.METAL)
    b.box(j*2.587,2.869,0,.104,.154,2.513,0x202935,M.METAL)
    b.box(j*2.518,2.874,0,.058,.104,2.339,k%3?0xdaecf4:0xffe2b6,M.BULB)
    b.box(j*2.524,2.94,0,.233,.037,2.42,0x454c52,M.METAL)
    b.box(j*2.112,.963,0,.193,.267,.21,0xfecd56,M.BULB)
    if(k%7===0){
      b.box(j*2.125,1.879,-4.7,.232,1.11,.608,0xab382b)
      b.box(j*2.118,1.969,-4.38,.178,.73,.067,0xf0dfb1)
    }
  }
  if(k%3===0){
    b.beam([0,5.11,0],[0,4.83,0],.043,steel)
    b.beam([-1.35,5.05,0],[1.35,5.05,0],.061,rim)
    b.box(-1.974,2.445,.008,.429,1.133,.286,0x191e24)
    for(let i=0;i<3;i++)b.ball(-1.974,2.83-i*.372,.159,.138,.138,.029,i===2?0x49f787:0x112431,10,6,i===2?M.BULB:0)
  }
  b.origin()
}
function platformProps(b,line,dir,s,k,doors){
  pose(b,frameAt(line,dir,s))
  const sideSign=(x,y,z,w,h,id)=>b.wall(x,y,z,w,h,0xffffff,M.SIGN,PI/2,uv[id])
  b.box(1.72,3.875,0,.187,.335,4.204,0x353f48,M.METAL)
  b.box(1.624,3.788,0,.027,.021,4.191,0xffedbc,M.BULB)
  for(const j of [-1,1]){
    const z=j*1.993
    b.box(1.74,2.493,z,.136,2.562,.142,0x93a3a8,M.METAL)
    b.box(1.74,1.464,z*.66,.084,.423,1.274,0x556572,M.METAL)
    b.box(1.725,2.232,z*.66,.084,.091,1.31,0xf2c766)
    b.box(1.739,2.52,j*.846,.144,2.551,.096,0x637584,M.METAL)
    b.box(1.754,3.523,z*.66,.124,.398,1.318,0x1a2531)
  }
  b.box(1.68,3.459,0,.113,.361,1.67,0x293b4c)
  b.box(1.59,3.292,0,.096,.057,.216,0x5bff9c,M.BULB)
  sideSign(1.613,3.46,0,1.51,.315,'stop')
  if(k%2===0){
    b.box(4.522,2.61,.24,.792,2.761,.929,0xe2dfd3,TILE)
    b.box(4.522,1.445,.24,.856,.42,.978,0x69717a,M.METAL)
    b.box(4.522,3.55,.24,.812,.214,.948,ink,TRIM)
    sideSign(4.113,2.689,.24,.841,.51,'number')
    for(let j of [-1,1]){
      b.wall(4.522,2.458,.241+j*.476,.712,1.018,0xffffff,M.SIGN,j===1?0:PI,uv.logo)
    }
    b.box(6.431,3.51,1.642,2.235,.477,.125,ink)
    b.wall(6.431,3.51,1.711,2.154,.419,0xffffff,M.SIGN,0,uv.exit)
    b.wall(6.431,3.51,1.571,2.154,.419,0xffffff,M.SIGN,PI,uv.exit)
    for(const j of [-1,1])b.box(6.431+j*.801,3.88,1.642,.025,.309,.025,rim,M.METAL)
    sideSign(10.573,2.604,0,3.349,.865,'stop')
    b.wall(-6.344,2.604,0,3.449,.966,0xffffff,M.SIGN,-PI/2,uv.stop)
  }else{
    sideSign(10.573,2.628,0,2.12,2.136,'ad')
    b.wall(-6.344,2.58,0,2.164,2.156,0xffffff,M.SIGN,-PI/2,uv.ad)
    b.box(6.542,1.732,0,.508,.155,3.137,0x8b9fa7,M.METAL)
    for(const j of [-1,1])b.box(6.542,1.457,j*1.182,.417,.51,.246,rim,M.METAL)
  }
  if(k%3===0){
    b.box(-2.033,2.88,0,.263,5.915,.374,0xa3a69f,TILE)
    b.box(-2.033,4.87,0,1.348,.412,.632,0x999e9d)
    b.box(-2.045,1.859,0,.292,.514,.392,0xdc9c48)
  }
  b.origin()
  if(k%4!==1){
    const p=frameAt(line,dir,s+.47),[x,y,z]=p.pt(3.16+abs(k*11%4)*.468,1.231)
    passenger(b,x,y,z,p.q.yaw-PI/2+(k%4)*.16,38+k)
  }
}
function gate(b,l,dir,s){
  const {pt}=frameAt(l,dir,s)
  // Fan of triangles from the circular liner to a rectangular station mouth.
  for(let j=0;j<32;j++){
    const map=i=>{
      const a=.5*PI+PI*2*i/32, x=cos(a),y=sin(a)
      const t=min(x<0?-6.35/x:10.61/(x||1e-6),y<0?-2.68/y:3.08/(y||1e-6))
      return [pt(x*2.88,2.57+y*2.88),pt(x*t,2.57+y*t)]
    }
    const [a,A]=map(j),[z,Z]=map(j+1)
    b.face(a,z,Z,A,0x4b555b,TILE,1,2)
    b.beam(a,z,.105,0x818a8b,4)
  }
}
function hull(line,dir,base){
  const b=new Batch()
  const lo=base-116,hi=base+438
  const samples=[lo,hi],platforms=[]
  for(let s=lo+4;s<hi-.1;s+=4)samples.push(s)
  for(const station of line.list){
    const middle=station.s*dir+(line.ring?Math.round((base-station.s*dir)/line.path.len)*line.path.len:0)
    if(middle<lo-82||middle>hi+82)continue
    platforms.push(middle)
    for(let j of [-1,1]){
      const t=middle+74*j
      if(t<=lo||t>=hi)continue
      samples.push(t)
      gate(b,line,dir,t)
    }
    for(let k=-17;k<=17;k++)platformProps(b,line,dir,middle+k*4.2-2.2,k)
  }
  let start=lo,a=frameAt(line,dir,start).pt
  samples.sort((a,b)=>a-b)
  for(const s of samples){
    const len=s-start
    if(len<.002)continue
    const q=frameAt(line,dir,s).pt
    const open=platforms.some(v=>abs((start+s)/2-v)<74)
    bore(b,a,q,start,len,open)
    start=s;a=q
  }
  for(let k=Math.ceil(lo/16.8);k<=Math.floor(hi/16.8);k++){
    const s=k*16.8
    if(!platforms.some(v=>abs(s-v)<76))walkway(b,line,dir,s,k)
  }
  return b
}
export class MetroScene {
  constructor(r){
    this.r=r
    this.display=new Displays()
    const value=v=>({value:v})
    const shared=this.u={letter:value(this.display.tex),consolePanel:value(this.display.panel),day:value(1),illum:value(1),phase:value(0),
      approach:value(0),lineColor:value(new T.Vector3(.3,.7,.9))}
    const mat=k=>new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{...shared,room:value(k)},side:T.DoubleSide})
    this.shell=mat(0)
    this.inner=mat(1)
    const glass=this.glass=new T.ShaderMaterial({
      uniforms:shared,vertexShader:vertex,side:T.DoubleSide,transparent:true,depthWrite:false,
      fragmentShader:`
        varying vec3 P;varying vec2 U;
        uniform float day,illum;
        void main(){
          vec3 ray=normalize(P-cameraPosition);
          vec3 n=normalize(cross(dFdx(P),dFdy(P)));
          vec3 r=reflect(ray,n);
          float edge=abs(dot(ray,n));
          float beam=1.-smoothstep(.008,.018,abs(r.y-.39+.072*cos(r.z*5.)));
          float bar=1.-smoothstep(.031,.044,abs(fract(r.x*4.77)-.35));
          float highlights=max(beam*.097,bar*.036)*(.86-day*.47);
          vec3 col=mix(vec3(.22,.43,.49),vec3(.94,1.,1.),min(1.,highlights*12.));
          float opacity=.027+highlights+.094*pow(1.-edge,3.)+.057*step(.4,abs(U.y-.5));
          gl_FragColor=vec4(col,opacity);
        }`
    })
    this.outside=new T.Scene()
    this.outside.background=new T.Color().setRGB(.023,.049,.074,T.SRGBColorSpace)
    this.cabin=new T.Scene()
    this.doors=salon(this.inner,glass,this.cabin)
    this.keys=''
    this.camera=new T.PerspectiveCamera(65,1,.046,104)
    this.samples=0
  }
  reset(){
    if(this.segment){this.outside.remove(this.segment);this.segment.geometry.dispose();this.segment=null}
    this.keys=''
  }
  update(ride,dt){
    const {line,dir}=ride
    const here=ride.at
    const s=ride.s*dir
    const block=Math.floor(s/168)*168
    const key=[line.n,dir,block].join('/')
    if(here.grade < -6 && this.keys!==key){
      const fresh=hull(line,dir,block)
      this.reset()
      this.segment=fresh.mesh(this.shell,this.outside,'隧道与站台')
      this.keys=key
      this.samples++
    }
    let station=ride.current
    if(ride.next && ride.dNext<ride.distance-ride.stops[ride.index])station=ride.next
    this.display.update(ride,station)
    const paint=parseInt(line.color.slice(1),16)
    this.u.lineColor.value.set((paint>>16)/255,((paint>>8)&255)/255,(paint&255)/255)
    this.u.day.value=here.grade>=-6 ? 1-this.r.u.night.value:0
    this.u.illum.value=here.sky || Math.abs(station.s-wrapS(line,ride.s))<73 ||ride.standing ? 1:.31
    this.u.phase.value=ride.distance*.374
    this.u.approach.value=clamp((here.grade+133)/120,0,1)
    for(const panel of this.doors){
      const slide=panel.j===1?ride.door*.711*panel.k:0
      for(const obj of panel.panels)obj.position.z=slide
    }
    return here
  }
  render(p,dt){
    const ride=p.ride,{r}=this
    const {camera,renderer:gl}=r
    const q=this.update(ride,dt)
    const [eye,target,fov]=ride.eye(p)
    r.look(eye,target,fov)
    if(q.grade>=-6){
      r.render(dt,p,false)
    }else{
      r.u.clock.value+=dt
      gl.info.reset()
      gl.render(this.outside,camera)
    }
    const c=this.camera
    const dx=eye.x-q.x,dz=eye.z-q.z
    c.position.set(dx*cos(q.yaw)+dz*sin(q.yaw),eye.y-q.y,-dx*sin(q.yaw)+dz*cos(q.yaw))
    c.rotation.set(-ride.tilt,-ride.look,0,'YXZ')
    c.aspect=camera.aspect;c.fov=camera.fov;c.updateProjectionMatrix()
    const auto=gl.autoClear
    gl.autoClear=false
    gl.clearDepth()
    gl.render(this.cabin,c)
    gl.autoClear=auto
    r.draws=gl.info.render.calls
    r.triangles=gl.info.render.triangles
  }
}
