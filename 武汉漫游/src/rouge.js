import { Batch, M, tint } from './mesh.js'
import { PI, cos,sin,abs,min,max,clamp,level } from './geo.js'
import { pavement as y, top as H, wall as Z, aperture as X, spiral, stairs } from './redwall.js'

const red=0xc2322b,plum=0x862422, vermilion=0xd63826, granite=0xb5b1a7,brass=0xdbab65,wood=0x6f3927,
 charcoal=0x293741,glow=0xffdc96,blue=0x1e4d6c
function balustrade(b,x,z,X,Z,h,base=H,color=red){
  const step=Math.ceil(Math.hypot(X-x,Z-z)/1.52)
  const point=(u,dy)=>[x+(X-x)*u,base+dy,z+(Z-z)*u]
  b.beam(point(0,h),point(1,h),.05,color,6,M.METAL)
  b.beam(point(0,.12),point(1,.12),.034,color,5)
  b.beam(point(0,.07),point(1,.07),.023,glow,4,M.NEON)
  for(let i=0;i<=step;i++)b.beam(point(i/step,.01),point(i/step,h),.053,color,5)
  for(let i=1;i<step*7;i++)if(i%7)b.beam(point(i/(step*7),.12),point(i/(step*7),h-.02),.019,color,4)
}
function crown(b,x,w,h){
  b.box(x,H+h,Z,w+.08,.084,.604,0x352b27)
  b.box(x,H+h+.049,Z,w+.16,.106,.758,charcoal,M.TILE)
  b.box(x,H+h+.143,Z,w+.09,.098,.46,0x555b59)
  for (let i=x-w/2+.085;i<x+w/2;i+=.174){
    b.beam([i,H+h+.052,Z-.431],[i,H+h+.143,Z],.071,0x464747,7,M.TILE)
    b.beam([i,H+h+.047,Z-.44],[i,H+h+.056,Z-.39],.06,0x232733,7)
    b.beam([i,H+h+.143,Z],[i,H+h+.049,Z+.431],.071,0x454747,7,M.TILE)
  }
}
function framedTower(b,sg){
  // The circular opening is modelled as an annulus. Looking through it
  // renders the same distant pagoda, rooflines and sky as everywhere else.
  const width=3.2,radius=.938,center=2.679,r=1.116
  const slab=(a,A,h)=>{
    b.box((a+A)*.5,H+h/2,Z,A-a,h,.462,red,M.VERMILION)
    crown(b,(a+A)*.5,A-a,h)
  }
  const a=X-width,d=X+width,h=3.932
  slab(648,a-.7,2.38);slab(a-.7,a,2.97)
  slab(d,d+.7,2.97);slab(d+.7,688,2.38)
  const panel=(x,w,k,h)=>b.box(x,H+k+h/2,Z,w,h,.462,red,M.VERMILION)
  for (const j of [-1,1])panel(X+j*(width+r)*.5,width-r,0,h)
  panel(X,2*r,0,center-r);panel(X,2*r,center+r,h-center-r)
  crown(b,X,width*2,h)
  b.box(668,H+.149,Z,40,.298,.494,0x8a241e,M.WALL)
  b.box(668,H+.037,Z-.251,40,.053,.049,0xffaf64,M.BULB)
  for(const j of [-1,1])b.box(X+j*3.13,H+1.95,Z-.233,.083,3.89,.047,brass,M.METAL)
  const circle=(i,rad,d=0,box=false)=>{
    let t=i/96*PI*2
    if(box)rad/=max(abs(sin(t)),abs(cos(t)))
    return [X+cos(t)*rad,H+center+sin(t)*rad,Z+d]
  }
  for(let i=0;i<96;i++){
    for(let side of [-1,1]){
      const q=(u,s,e=false,d=.231)=>circle(u,s,d*side,e)
      b.face(q(i,radius),q(i+1,radius),q(i+1,r,true),q(i,r,true),red,M.VERMILION)
      b.beam(q(i,radius,false,.248),q(i+1,radius,false,.248),.056,0x421815,7,M.METAL)
      b.beam(q(i,1.03,false,.247),q(i+1,1.03,false,.247),.012,brass,5,M.METAL)
      if(side<0)b.beam(q(i,.924,false,.256),q(i+1,.924,false,.256),.009,0xffb36a,5,M.NEON)
    }
    b.face(circle(i,radius,-.24),circle(i+1,radius,-.24),circle(i+1,radius,.24),circle(i,radius,.24),0x6b2c1c,M.WALL)
  }
  // Painted lettering, small seal and brass relief.
  for(const [cx,word] of [[656.42,'武汉'],[683.58,'钟意武汉']]){
    const unit=word.length===2?1.37:1.073
    for(let i=0;i<word.length;i++){
      const u=sg.glyph(word[i],'transparent','#ffefce')
      const offset=(i-(word.length-1)/2)*unit
      if(u)b.wall(cx-offset,H+1.235,Z-.237,unit*1.2,unit*1.2,0xffffff,M.SIGN,PI,u)
    }
    const seal=cx-unit*(word.length*.5+.177)
    b.wall(seal,H+1.125,Z-.24,.29,.595,0xffffff,M.SIGN,PI,sg.get('江城','#f7e1ba','#af2821','board'))
  }
  b.wall(665.13,H+1.435,Z-.241,4.436,.62,0xffffff,M.SIGN,PI,sg.get('司门口黄鹤楼站',null,'#fff2d1','serif'))
  b.wall(665.13,H+.983,Z-.241,3.286,.283,0xffffff,M.SIGN,PI,sg.get('WUHAN   METRO   ·   05',null,'#f6d79e'))
  // Brass camera position, 4.6 m from the wall.
  for(let i=0;i<32;i++){
    const v=t=>[675.797+.45*cos(t*PI/16),H+.021,89.7+.45*sin(t*PI/16)]
    b.beam(v(i),v(i+1),.016,0xffd471,4,M.NEON)
  }
  b.plane(675.797,H+.022,89.7,.346,.25,brass,M.METAL)
  b.cyl(675.797,H+.037,89.7,.085,.016,charcoal,12)
  b.box(675.732,H+.029,89.555,.097,.023,.047,brass)
}
function flights(b,sg){
  for(const item of stairs){
    const {x,z,width:w,steps:n,auto}=item
    const d=(32-z)/n
    const h=7/n
    for(let i=0;i<n;i++){
      const base=y+(i+1)*h,p=z+d*(i+.5)
      b.box(x,base-.196,p,w,.37,d+.02,auto?0x424f52:i%4===0?0x918e8b:0xa4a097,auto?M.METAL:M.WALL)
      b.box(x,base-.017,p-d*.474,w,.024,.04,auto?0xffc33e:0xded4bf)
      if(auto){
        b.box(x,base-.011,p,w*.937,.014,d*.67,0x364044,M.STEP)
        if(i%8===2)for(const j of [-1,1]){
          const cx=x+j*w*.26
          for(const k of [-1,1])b.beam([cx,base+.008,p+j*.101],[cx+k*.178,base+.008,p-j*.134],.027,j>0?0x68f8bb:glow,4,M.NEON)
        }
      }else if(i%7===1)for(let j of [-1,1])b.box(x+j*(w/2-.197),base-.093,p-d*.56,.184,.069,.019,glow,M.BULB)
    }
    for(const j of [-1,0,1]){
      const u=x+j*w/2
      const point=(t,k)=>[u,y+t*7+k,z+(32-z)*t]
      if(auto){
        b.face(point(0,-.16),point(1,-.16),point(1,.93),point(0,.93),0x728a99,M.METAL)
        b.beam(point(0,.933),point(1,.933),.077,0x192634,8)
        b.beam(point(0,.851),point(1,.851),.025,0xffefbd,6,M.BULB)
        for(const t of [0,1])b.box(u,y+t*7+.432,z+(32-z)*t,.147,.989,.435,0xbabbb5,M.METAL)
      }else{
        for(let i=0;i<=10;i++)b.beam(point(i/10,-.2),point(i/10,.928),.056,red,6)
        b.beam(point(0,.928),point(1,.928),.066,0x992828,7,M.METAL)
        b.beam(point(0,.121),point(1,.121),.046,0x992828,6,M.METAL)
      }
      if(!j)continue
      b.face(point(0,0),point(1,0),point(1,-7),point(0,-.11),auto?0x455760:0x928e85,M.WALL)
    }
  }
  const a=spiral,N=48
  const pt=(i,r,h,t=i)=>[a.x-a.r*Math.cos(i*a.span/N)-r*Math.cos(i*a.span/N),y+t*7/N+h,a.z-(a.r+r)*Math.sin(i*a.span/N)]
  b.cyl(a.x,y+3.49,a.z,1.86,7.15,red,28,M.VERMILION)
  for(let i=0;i<N;i++){
    const w=a.width
    b.face(pt(i,-w,0,i+1),pt(i,w,0,i+1),pt(i+1,w,0),pt(i+1,-w,0),0xb79278,M.PAVE)
    b.face(pt(i,-w,0),pt(i,w,0),pt(i,w,0,i+1),pt(i,-w,0,i+1),0x883833)
    b.face(pt(i,-w,-.21),pt(i,w,-.21),pt(i+1,w,-.21),pt(i+1,-w,-.21),plum)
    for(const j of [-w,w]){
      b.face(pt(i,j,-.32),pt(i+1,j,-.32),pt(i+1,j,.914),pt(i,j,.914),vermilion,M.VERMILION)
      b.beam(pt(i,j,.914),pt(i+1,j,.914),.063,0xae2319,8,M.METAL)
      b.beam(pt(i,j,-.28),pt(i+1,j,-.28),.047,0xffd098,6,M.NEON)
    }
  }
  b.box(652.49,H-.159,30.39,2.86,.312,3.22,granite,M.WALL)
  balustrade(b,651.21,28.89,651.21,32,1.08)
  balustrade(b,651.21,28.89,653.93,28.89,.943)
}

function market(b,sg){
  b.box(668,H-.364,64,44,.716,64,0x843f30)
  b.box(668,H-.146,64,44.26,.254,64.23,granite,M.WALL)
  b.plane(668,H-.005,64,44,64,0xb5ada0,M.PAVE)
  b.plane(675.91,y-.017,37.82,61.32,113.5,0xa39d90,M.PAVE)
  b.plane(665.96,y-.01,111.2,39.62,23.01,0xcdc5bd,M.PAVE)
  b.box(667.1,y+.328,105.2,42.8,.71,2.1,0x715854,M.WALL)
  for(let j=0;j<18;j++){
    const x=647.4+2.32*j
    b.cyl(x,y+1.97,105.2,.127,4.173,0x835c33,7,M.BARK)
    for(let i=0;i<4;i++){
      const u=x+1.03*cos(i*3.86+j)
      b.ball(u,y+3.74+.67*sin(i*5+j),105+sin(i*3+j),1.75,1.64,2.07,[0x6c9345,0x4a712c,0x728844,0x538541][(i+j)%4],8,4,M.WOODLAND)
    }
  }
  for(let j=0;j<51;j++){
    const x=590+3.45*j,z=253+4.4*sin(j*1.77)+(x-676)*.15
    const h=level(x,z)
    b.cyl(x,h+3.1,z,.27,6.41,0x634936,7,M.BARK,.13)
    for(let i=0;i<5;i++){
      const u=x+1.69*cos(i*2.947+j)
      b.ball(u,h+6.7+1.94*sin(i*5+j),z+1.663*sin(i*3+j),2.68,2.94,3.02,[0x6c9345,0x42732c,0x648649,0x538541][(i+j)%4],8,5,M.WOODLAND)
    }
  }
  for(const [a,A]of [[646,651.2],[654,663.2],[670.8,679.15],[683.45,690]])balustrade(b,a,32,A,32,1.11)
  const brands=['热 干 面','豆皮小馆','茶 叙','汉 绣','鲜鱼糊汤粉','小 笼 包','旧城印象','漆 扇','汽 水','藕 汤']
  for(const j of [-1,1]){
    const x=668+j*16.4
    balustrade(b,668+22*j,32,668+22*j,95.99,1.14)
    b.box(668+22.07*j,H-.51,64,.084,.4,64.31,red,M.VERMILION)
    b.box(668+22.19*j,H-.32,64,.051,.066,64.25,glow,M.NEON)
    for(let k=0;k<5;k++){
      const z=39+k*12.05,paint=k%2?wood:0x722b25
      b.origin(x,y,z,j>0?PI/2:-PI/2)
      b.box(0,2.804,0,10.9,5.64,10.95,0xe3d9c4,M.WALL)
      for(const u of [-1,1]){
        b.box(0,2.065,u*5.49,10.26,4.13,.102,0x39525b,M.PANE)
        b.box(0,3.977,u*5.58,10.6,.249,.28,wood)
        b.box(0,3.52,u*5.69,5.21,.849,.39,paint)
        b.wall(0,3.54,u*5.9,4.951,.742,0xffffff,M.SIGN,u>0?0:PI,sg.get(brands[k+(j>0?5:0)],'#702827','#ffeda3','old'))
        for(let h=-5;h<=5;h++)b.box(h,1.9,u*5.67,.078,3.877,.16,wood)
        if(u<0)continue
        b.box(0,1.03,5.95,9.442,.986,.61,0x905134,M.WALL)
        b.box(0,1.36,5.99,9.884,.113,.738,0x544336)
        b.box(0,1.4,5.9,9.44,.045,.59,glow,M.LAMP)
        for(const m of [-1,1]){
          b.beam([5.14*m,0,u*5.49],[5.14*m,4.39,u*5.49],.153,0x511e1c,7)
          b.cyl(m*4.1,3.39,u*6.13,.253,.75,0xd4371e,12,M.NEON)
          for(let y of [2.96,3.82])b.cyl(m*4.1,y,u*6.13,.19,.13,brass,10,M.METAL)
          b.box(m*4.1,2.77,u*6.13,.035,.31,.035,0xd88b27)
        }
        b.face([-5.65,4.18,6.58*u],[5.65,4.18,6.58*u],[5.65,5.61,4.95*u],[-5.65,5.61,4.95*u],0x2c3949,M.TILE,11.3,2.2)
        b.box(0,4.157,u*6.59,11.34,.124,.222,charcoal)
      }
      b.origin()
    }
    for(let i=0;i<7;i++){
      const x=668+8.4*j,z=33.8+i*10
      b.cyl(x,y+3.12,z,.374,6.47,0x74231c,14,M.VERMILION)
      b.cyl(x,y+.43,z,.49,.89,0x7e8181,12,M.WALL)
      b.cyl(x,y+5.59,z,.441,1.302,0x792622,9,M.VERMILION,1.146)
      b.cyl(x,y+5.2,z,.514,.117,brass,12,M.NEON)
    }
    for(let i=0;i<4;i++){
      const x=668+19.4*j,z=41+i*12
      b.box(x,H+.193,z,2.71,.48,6.65,0x555555,M.WALL)
      b.box(x,H+.406,z,2.84,.152,6.84,0x83492b)
      b.box(x,H+.479,z,2.062,.077,6.176,0x706240)
      b.cyl(x,H+2.131,z,.178,3.42,0x6e4931,8,M.BARK,.117)
      for(let m=0;m<6;m++){
        const u=Math.cos(m*4.126),v=Math.sin(m*4.126)
        b.beam([x,H+2.42,z],[x+u*1.46,H+3.93+.45*v,z+v],.074,0x543927,6,M.BARK,.045)
        b.ball(x+u*1.2,H+4.34+.86*v,z+v*1.33,1.945,1.63,2.062,[0x526b3c,0x437044,0x4c6c3e,0x698846][m%4],8,5,M.WOODLAND)
      }
      b.ball(x,H+5.626,z,2.033,1.617,2.8,0x6a8844,9,6,M.WOODLAND)
    }
  }
  for(let i=0;i<8;i++){
    const z=34+8.55*i
    b.box(668,y+5.952,z,23,.771,.514,wood)
    for(const j of [-1,1]){
      b.box(668+j*4.35,y+5.52,z,6.045,.096,.176,0xffdaa2,M.BULB)
      b.box(668+6*j,H+.004,z,7,.013,.112,0x846c55)
    }
    b.box(668,H+.006,z,4.32,.012,.068,brass,M.METAL)
  }
  b.box(668,H-.698,31.857,12.52,1.321,.51,0x72201f)
  b.wall(668,H-.698,31.583,7.45,1.036,0xffffff,M.SIGN,PI,sg.get('胭 脂 浮 岛',null,'#ffe9be','serif'))
  b.box(675.2,y+2.524,14.3,2.158,1.132,.176,plum)
  for (const j of [-1,1])b.cyl(675.2+j*.94,y+1.288,14.3,.077,2.596,plum,7)
  b.wall(675.2,y+2.767,14.177,2.032,.41,0xffffff,M.SIGN,PI,sg.get('红墙观景 ↑','#77201c','#f9dab3'))
  b.wall(675.2,y+2.302,14.176,2.032,.394,0xffffff,M.SIGN,PI,sg.get('街 巷 市 集','#77201c','#f9dab3'))
}
export function cinnabar(r,g){
  const b=new Batch()
  market(b,r.signs)
  flights(b,r.signs)
  framedTower(b,r.signs)
  const m=b.mesh(r.mat,r.scene,'胭脂浮岛 · 红墙巷')
  if(m)r.limit(m,1230)
}
