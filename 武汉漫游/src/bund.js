import {M}from './mesh.js'
import {abs,max,min,PI,TAU,cos,sin,hypot,level,rnd}from './geo.js'
import {openHalf,courtGate,courtyard,lightCourt,gateT}from './hankou.js'
const stone=0xb9a48d,cream=0xe7d4b5,base=0x82796e,slate=0x655c56,brick=0x91402b,rose=0xa34e37,
      sill=0xd4bb97,umbr=0x48342b,wood=0x4b291f,iron=0x272c2b,dark=0x344345,gold=0xefa954
const sides=[-1,1], wall=M.RED_BRICK
function plate(b,sg,x,y,z,w,h,text){
  b.box(x,y,z,w+.17,h+.16,.181,0xb69663)
  b.wall(x,y,z+.095,w,h,0xffffff,13,0,sg.get(text,'#2d3635','#ffe4a8','serif'))
}
// The passage in the large house leads to an open inner court. Split the
// lintel, the wall reveals, cellar coping and courtyard wall at its real axis.
function gallery(b,sg,y){
  const H=2.974,R=openHalf
  b.origin(393.25,y,-4243.75,gateT)
  for(let s of sides){
    b.box(s*R,H*.5,-4.598,.176,H,9.314,0x803f2d,wall)
    for(let i=0;i<=6;i++){
      b.box(s*(R-.133),1.478,-i*1.518,.256,3.061,.263,0xaf7457,M.LIMESTONE)
      b.box(s*(R-.158),2.884,-i*1.518,.318,.178,.406,sill)
    }
  }
  const p=(t,a,z)=>[a*cos(t),H+a*.716*sin(t),z]
  for(let i=0;i<22;i++){
    const a=i*PI/22,c=(i+1)*PI/22
    b.face(p(a,R,.061),p(c,R,.061),p(c,R,-9.265),p(a,R,-9.265),0x725341,wall,.323,9.31,i*.323)
    for(let z of [.084,-9.264]){
      let l=p(a,R,z),r=p(c,R,z)
      b.face(l,r,[r[0],5.36,z],[l[0],5.36,z],brick,wall,.34,1.89,i*.34)
      const v=z>0?.17:-9.352
      b.face(p(a,R,v),p(c,R,v),p(c,R+.48,v),p(a,R+.48,v),i%2?sill:stone,M.LIMESTONE)
    }
  }
  for(let i=0;i<=3;i++){
    b.cyl(0,4.266,-i*2.75-.304,.045,.704,iron,6)
    b.cyl(0,3.855,-i*2.75-.304,.17,.429,0xffd59b,8,M.BULB)
    b.cyl(0,4.058,-i*2.75-.304,.316,.182,iron,8,21,.079)
  }
  b.plane(0,.147,-4.618,4.83,12.539,0xbeb09a,M.PAVE)
  plate(b,sg,0,5.018,.308,4.435,.778,'巴 公 邸')
  for(let k of sides){
    b.box(k*(R+.318),1.512,.138,.717,3.039,.321,0xc7b699,M.LIMESTONE)
    for(let j of [.275,2.629,2.922])b.box(k*(R+.318),j,.211,.849,.235,.456,cream)
    b.cyl(k*(R+.318),3.177,.435,.124,.523,0x17201b,8)
  }
}
function pane(b,x,y,w,h,detail,trim=sill){
  const r=w/2
  b.wall(x,y,.04,w+.264,h+.25,0x784432)
  b.wall(x,y,.063,w,h,wood)
  b.wall(x,y,.084,w-.185,h-.163,dark,22)
  b.wall(x,y,.095,.056,h-.11,umbr)
  b.wall(x,y+.225*h,.102,w,.074,umbr)
  if(detail){
    for(let d of sides){
      b.box(x+d*(r+.087),y,.094,.132,h+.155,.167,trim)
      b.wall(x+d*w*.231,y,.112,.036,h-.145,iron)
    }
    b.box(x,y-h/2-.113,.128,w+.435,.163,.309,trim)
    const f=(j,a)=>[x+(j/4-1)*(r+.274),y+h/2+.057+.184*(1-(j/4-1)**2)+a*.178,.206]
    for(let j=0;j<8;j++)b.face(f(j,0),f(j+1,0),f(j+1,1),f(j,1),j%2?trim:stone)
    b.box(x,y+h/2+.299,.227,.244,.408,.193,cream)
    b.box(x,y+h/2+.501,.227,.329,.085,.22,stone)
  }else b.box(x,y+h/2+.147,.071,w+.37,.175,.224,trim)
}
function balcony(b,x,y,w,plants=false){
  const a=w/2
  b.box(x,y,.557,w+.422,.196,1.441,sill,M.LIMESTONE)
  for(let s of sides){
    b.beam([x+s*(a-.381),y-.104,1.09],[x+s*(a-.381),y-.673,.048],.107,base,5)
    b.box(x+s*(a+.016),y+.976,.645,.084,.091,1.199,iron)
    for(let j=0;j<5;j++)b.box(x+s*a,y+.52,.153+j*.257,.042,.943,.041,iron)
  }
  for(let k of [.22,.783,1.026])b.box(x,y+k,1.194,w+.1,.063,.074,iron)
  const n=Math.round(w/.302)
  for(let k=0;k<=n;k++){
    let u=x-a+k*w/n
    b.box(u,y+.579,1.194,.038,.956,.046,iron)
    if(k%2===1)b.torus(u,y+.498,1.214,.245,.022,iron,9,0,1)
  }
  if(plants)for(let u of [x-a*.59,x+.034,x+a*.646]){
    b.cyl(u,y+.297,.874,.172,.366,rose,8,0,.243)
    b.ball(u,y+.588,.887,.367,.352,.337,0x3e773c,7,5,M.TREE)
    for(let s of sides)b.ball(u+s*.144,y+.719,1.063,.104,.087,.148,s<0?0xc85042:0xd8878f,6,4)
  }
}
function cap(b,x,y,z,r,h){
  const point=(i,j)=>{
    let a=i*TAU/32,t=j*PI/16,d=r*cos(t)
    return [x+sin(a)*d,y+h*sin(t),z+cos(a)*d]
  }
  for(let i=0;i<32;i++)for(let j=0;j<8;j++){
    let p=point(i,j),q=point(i,j+1)
    b.face(p,point(i+1,j),point(i+1,j+1),q,j%2?0x9f2d17:0xae361e,21,.93,.79)
    if(i%2===0)b.beam(p,q,.07,0xe58455,4,21)
  }
  b.cyl(x,y-.09,z,r+.099,.264,0x772e23,32)
  b.cyl(x,y+h+.141,z,.41,.611,0x8f4031,16,21,.162)
  b.cyl(x,y+h+.992,z,.077,1.754,iron,9,21,.027)
  b.ball(x,y+h+.482,z,.18,.188,.176,gold,9,6,21)
}
function corner(b,sg,x,y,z,rot,w,large){
  const r=w/2,ped=large?13.882:14.573
  b.origin(x,y,z,rot)
  b.cyl(0,ped*.5-.36,0,r,ped+.723,brick,36,wall)
  for(let h of [.66,4.879,9.176,13.55,ped-.136])b.cyl(0,h,0,r+.317,.221,sill,36)
  const A=large?.663:.594
  for(let i=-3;i<=3;i++){
    const a=rot+A*i
    b.origin(x,y,z,a)
    for(let j=0;j<3;j++){
      const L=r-.028,h=2.812+4.219*j
      const [x1,y1,z1]=b.loc(0,0,L)
      b.origin(x1,y1,z1,a)
      if(i===0&&j===0){
        b.box(0,1.676,.193,2.568,3.472,.359,0x682b19)
        for(let s of sides){
          b.wall(s*.548,1.773,.393,1.013,2.887,dark,22)
          b.box(s*.11,1.579,.424,.037,.679,.061,0xe5c790)
        }
        plate(b,sg,0,3.967,.619,3.828,.883,'巴 公 邸')
        for(let k=0;k<3;k++)b.box(0,.352-k*.112,.578+k*.383,3.132,.234,.463,stone)
      }else{
        pane(b,0,h,large?1.448:1.734,2.64,true,0xca9871)
      }
      b.origin(x,y,z,a)
    }
    const u=r*sin(A/2),v=r*cos(A/2)
    for(let h of [6.952,11.207])b.cyl(u,h,v,.179,4.074,0xe3b894,8)
    for(let h of [4.943,9.264,13.463])b.cyl(u,h,v,.271,.34,cream,9)
  }
  b.origin(x,y,z,rot)
  const h0=ped+.45
  for(let j of [5.019,9.302]){
    b.cyl(0,j-.05,0,r+.9,.176,stone,36)
    const f=(k,d,h)=>[sin(k*.068)*d,j+h,cos(k*.068)*d]
    for(let i=-26;i<26;i++){
      b.beam(f(i,r+.783,0),f(i,r+.783,1.036),.034,iron,4)
      for(let h of [.277,.825,1.017])b.beam(f(i,r+.783,h),f(i+1,r+.783,h),h>1?.056:.029,iron,4)
    }
  }
  b.cyl(0,ped+.043,0,r+.54,.371,0xc39e7c,36)
  b.cyl(0,h0+.772,0,r-.233,1.532,brick,36,wall)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    b.wall(r*.958*sin(a),h0+.713,r*.958*cos(a),1.229,1.029,0x303b40,M.PANE,-a)
    b.cyl((r-.195)*sin(a+.247),h0+.734,(r-.195)*cos(a+.247),.101,1.434,sill,6)
  }
  cap(b,0,h0+1.546,0,r+.117,large?2.686:3.201)
}
function edges(b,sg,q,p,h,inside,big,small){
  const rich=big||small||q.osm===2192287420
  const {base:y,nFloors:n}=q
  const bottom=.678,step=(h-.85-bottom)/n
  const edge=(j,i)=>[p[j],p[j+1],p[i],p[i+1]]
  let area=0,span=-1,baseLine=0
  for(let j=p.length-2,i=0;i<p.length;j=i,i+=2){
    const [x,z,X,Z]=edge(j,i),l=hypot(x-X,z-Z)
    area+=x*Z-z*X
    if(l>span){span=l;baseLine=i}
  }
  for(let j=p.length-2,i=0;i<p.length;j=i,i+=2){
    const [x,z,X,Z]=edge(j,i),L=hypot(x-X,z-Z)
    if(L<.06)continue
    if(!inside&&((small&&i===2)||(big&&i===8)))continue
    const t=Math.atan2(Z-z,X-x)+((area>0)!==inside?PI:0)
    b.origin((x+X)/2,y,(z+Z)/2,t)
    let gap=0
    if(big&&i===2){
      const [a,d]=courtGate(0,-(inside?9.2:0))
      gap=(a-b.x)*cos(t)+(d-b.z)*sin(t)
    }
    const trim=rich?sill:0xccb797
    function band(l,u,k){
      b.face([l,k,0],[u,k,0],[u,h,0],[l,h,0],q.coat,wall,u-l,h-k,l,k)
      if(k<0)b.box((u+l)*.5,.277,.036,u-l,.751,.162,base,M.LIMESTONE)
    }
    if(big&&i===2){
      band(-L/2,gap-openHalf,-1.69)
      band(gap+openHalf,L/2,-1.69)
      band(gap-openHalf,gap+openHalf,5.27)
    }else band(-L/2,L/2,-2.666)
    for(let j=1;j<=n;j++){
      let height=bottom+j*step
      if(!inside)b.box(0,height,.084,L+.125,.129,.244,stone)
    }
    b.box(0,h-.425,.104,L+.267,.309,.34,trim)
    b.box(0,h-.112,.123,L+.31,.151,.448,slate)
    if(L<2.4)continue
    const count=Math.max(1,Math.round((L-.639)/(rich?3.847:3.935))),w=(L-.65)/count
    let hasText=q.osm===2192287420?i===4:!small&&!big&&q.label&&i===baseLine
    for(let k=0;k<count;k++){
      const u=(k-(count-1)*.5)*w
      for(let j=0;j<n;j++){
        const top=bottom+step*(j+.496)
        if(big&&i===2&&abs(u-gap)<3.946&&j===0)continue
        const portal=!inside&&j===0&&((L>18&&k===Math.floor(count/2)&&!big)||k===1&&rich)
        if(portal){
          const v=min(2.558,w*.659)
          b.box(u,1.571,.106,v,3.181,.294,wood)
          for(let d of sides)b.wall(u+d*v*.228,1.699,.268,v*.414,2.585,dark,22)
          b.box(u,3.353,.196,v+.217,.314,.577,trim)
          if(rich){
            b.box(u,3.561,.546,v+.439,.17,1.345,0x1b483e)
            b.box(u,3.388,1.261,v+.459,.329,.091,0x24564b)
          }
        }else pane(b,u,top,min(w*.533,1.926),step*.609,rich&&!inside,trim)
        if(rich&&!inside&&j>0&&L>21&&k>0&&k<count-1&&(k%4===2||k%4===3)&&!(big&&i===2&&abs(u-gap)<4.36)){
          balcony(b,u,bottom+step*j+.147,w*.747,(k+j)%3===0)
        }
      }
      if(rich&&!inside&&k%3===0&&abs(u-gap)>3.678){
        b.box(u-w*.436,h*.51,.096,.246,h-.924,.369,0xaf6347,wall)
        for(let d=0;d<3;d++)b.box(u-w*.436,h*.296+d*step,.193,.372,.24,.438,sill)
      }
    }
    if(hasText)plate(b,sg,0,3.947,q.osm===2192287420?1.527:.541,min(8.5,L*.651),.862,q.label)
  }
}
function basket(b,x,y,z){
  b.cyl(x,y+.357,z,.377,.722,0x79472d,9,0,.56)
  b.ball(x,y+1.043,z,.763,.727,.741,0x445f38,8,5,M.TREE)
  for(let j=0;j<8;j++)b.ball(x+sin(j*2.36)*.488,y+1.44,z+cos(j*2.36)*.478,.163,.146,.124,j%2?0xa94b42:0xc78891,6,4)
}
function ballBarrow(b,sg){
  b.origin(465.462,3.991,-4335.241,-2.455)
  b.box(0,.724,0,1.879,.621,.922,0x134331)
  b.box(0,1.072,0,1.972,.104,1.057,sill)
  b.wall(0,.739,.487,1.636,.422,0xffffff,13,0,sg.get('W U H A N','#175240','#fff6df','serif'))
  const colors=[0xef566d,0xe8352c,0xf7ca41,0x3d87bc,0xe88b5a,0x53aaa8,0xf6e3b8]
  for(let d of sides)b.torus(d*.647,.366,.358,.321,.052,iron,14,0,1)
  const rand=rnd(747)
  for(let j=0;j<23;j++){
    const a=j*2.398,g=rand()*.25+.86,r=1.36*Math.sqrt((j+.25)/23)
    const x=r*sin(a),z=r*cos(a),y=4.17-r+rand()*.389
    b.beam([-.408,1.091,0],[x,y-.271,z],.006,0xf0d9ad,3)
    b.ball(x,y,z,.314*g,.397*g,.321*g,colors[j%7],12,8,21)
    b.cyl(x,y-.377*g,z,.032,.079,colors[j%7],5,0,.008)
    b.ball(x+.097,y+.176,z+.241,.054,.082,.062,0xffebd4,5,4)
    if(j%4===0)b.wall(x,y,z+.327,.344,.147,0xffffff,13,0,sg.get('武 汉',null,'#fff3cf','serif'))
  }
}
export function bundHouse(b,q,sg){
  const small=q.osm===1535944382,big=q.osm===2628647756
  const outer=q.p.slice(2),inner=small?lightCourt:big?courtyard:null
  const h=small||big?14.32:q.h-.386
  b.origin()
  b.polygon(inner?[outer,inner]:[outer],q.base+h,slate,M.ROOF)
  if(inner)b.polygon([inner],q.base+.163,0xc7ad90,M.PAVE)
  edges(b,sg,q,outer,h,false,big,small)
  if(inner)edges(b,sg,q,inner,h,true,big,small)
  if(small){
    corner(b,sg,458.94,q.base,-4323.412,-2.409,11.848,false)
    ballBarrow(b,sg)
  }else if(big){
    gallery(b,sg,q.base)
    corner(b,sg,414.585,q.base,-4237.922,-.193,8.688,true)
    b.origin()
    for(let [x,z]of [[403.4,-4266.62],[414.111,-4246.776],[420.431,-4259.197],[392.914,-4261.727]])basket(b,x,q.base+.155,z)
    for(let s of sides){
      const x=408.163+s*2.836,z=-4259.768+s*3.44
      b.cyl(x,q.base+1.299,z,.047,2.558,iron,7)
      b.cyl(x,q.base+2.616,z,2.036,.566,s<0?0x1c5446:0xdbbd87,10,0,.328)
      b.cyl(x,q.base+.916,z,.768,.147,stone,11)
      for(let j=0;j<5;j++){
        const X=x+1.276*cos(j*TAU/5),Z=z+1.276*sin(j*TAU/5)
        b.cyl(X,q.base+.657,Z,.283,.158,wood,7)
        b.cyl(X,q.base+.424,Z,.09,.494,iron,6)
      }
    }
  }
}
