import {Batch,M,tint}from './mesh.js'
import {deckY as D,shoreZ,stair,brick,inset} from './ling.js'
import {PI,TAU,sin,cos,hypot,level}from './geo.js'

const concrete=0xe1d8c7,stone=0xb6b4ac,iron=0x353d3d,steel=0xb8c2c1,light=0xffcd84
function pier(b,g){
  const rings=g.data.lingPier
  b.polygon(rings,D,0xdfd9ca,M.WALL)
  b.polygon(rings,D-.327,0xa19c8f,M.WALL)
  for(const ring of rings){
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const x=ring[i],z=ring[i+1],X=ring[j],Z=ring[j+1],l=hypot(x-X,z-Z)
      const v=(u,h)=>[x+(X-x)*u,h,z+(Z-z)*u]
      b.face(v(0,D-.327),v(1,D-.327),v(1,D),v(0,D),0xe6d9c5,M.WALL,l,.327,0,0,0x827f75)
      b.beam(v(0,D-.087),v(1,D-.087),.016,0x877e6f,5)
      b.beam(v(0,D-.259),v(1,D-.259),.013,0x6e7574,4)
    }
  }
  // Draw the support rows on the centreline rather than thickening the
  // outline. The lake is visible through both openings and under the slab.
  for(let r of g.routes)if(r.sid>=1485837535&&r.sid<=1485837537){
    const p=r.path
    for(let i=1;i<p.len;i+=4.92){
      const a=p.at(i)
      b.origin(a.x,D,a.z,a.yaw)
      b.cyl(0,-.926,0,.249,1.32,0x8a8a80,10,M.WALL,.218)
      b.box(0,-.437,0,1.27,.237,.425,0xbdb4a6,M.WALL)
      if(i>2)b.plane(0,.004,0,r.sid===1485837535?3:1.37,.022,0x8b877f)
    }
  }
  b.origin(7295.65,D,422.24,.314)
  for(let i of [-2,2])for(const j of [-2,2])b.cyl(i,-1.13,j,.37,1.8,0x8b8a85,10,M.WALL)
  // Stainless rails rise above the slab only at intervals.
  for(const [x,z,a]of [[7230.2,435.11,.315],[7214.6,430.04,.315],[7262.8,445.76,.315],[7301.8,458.47,.315],
    [7347.65,473.33,.315],[7258.6,416.03,.315],[7330,439.19,.315],[7200.7,442.6,-1.257],[7287.7,441.38,1.89],
    [7357,497.6,1.89],[7296.3,418.35,.315],[7317.6,435.15,.315]]){
    b.origin(x,D,z,a)
    for(let f of [-1,1]){
      b.beam([f*1.53,0,0],[f*1.53,.61,0],.038,steel,8,M.METAL)
      b.cyl(f*1.53,.028,0,.083,.066,steel,10,M.METAL)
      b.torus(f*1.33,.61,0,.2,.038,steel,7,M.METAL,1,f>0?0:PI/2,PI/2)
    }
    b.beam([-1.33,.81,0],[1.33,.81,0],.038,steel,8,M.METAL)
    b.beam([-1.53,.335,0],[1.53,.335,0],.022,steel,8,M.METAL)
  }
  for(const [x,z,a]of [[7219,431.15,.315],[7272.6,420.5,.315],[7350,473.51,.315],[7308.2,432.05,.315],[7282.7,462.3,1.89]]){
    b.origin(x,D,z,a)
    for(const k of [-.32,.32]){
      b.beam([k,0,0],[k,.32,0],.032,steel,7,M.METAL)
      b.torus(k,.32,-.305,.305,.032,steel,9,M.METAL,2,-PI/2,PI)
      b.beam([k,.32,-.61],[k,-1.4,-.61],.032,steel,8,M.METAL)
    }
    for(let y=-.92;y<=.02;y+=.27)b.box(0,y,-.61,.675,.046,.165,steel,M.METAL)
  }
  b.origin()
}
function seats(b,g){
  const x0=7182.4,x1=7369
  const points=g.data.lingbo.map(d=>d[0])
  for(let x of [7207,7276,7350])points.push(x-3.64,x+3.64)
  points.sort((a,b)=>a-b)
  for(let i=1;i<points.length;i++){
    const l=points[i-1],r=points[i],n=Math.ceil((r-l)/3.47),N=stair((l+r)/2)?18:6
    for(let j=0;j<n;j++){
      const a=l+(r-l)*j/n,u=l+(r-l)*(j+1)/n
      const A=shoreZ(g,a),U=shoreZ(g,u),w=hypot(u-a,U-A)
      const p=(end,depth,t)=>[end?u:a,brick(g,end?u:a,t),(end?U:A)+depth-(depth>3.65?inset(end?u:a):0)]
      const low=(k,d)=>[k?u:a,-.87,(k?U:A)+d]
      const tone=(j%3===2?1.009:j%3===0?.97:1)
      b.face(low(0,-.837),low(1,-.837),p(1,-.837,0),p(0,-.837,0),0xb4af9f,M.WALL,w,1.73,0,0,0x53615a)
      b.face(p(0,-.837,0),p(1,-.837,0),p(1,5.025,0),p(0,5.025,0),tint(0xd1c6b4,tone),M.PAVE,w,5.33)
      b.beam(p(0,-.79,0),p(1,-.79,0),.034,0xf0d384,5)
      b.beam(p(0,-.837,0),p(0,5.025,0),.013,0x958f87,5)
      for(let m=1;m<=N;m++){
        const k=m/N,o=(m-1)/N,d=5.025+2.725*o,f=d+2.725/N
        b.face(p(0,d,o),p(1,d,o),p(1,d,k),p(0,d,k),tint(N>6?0xbab7ae:0xb6aba0,tone),M.WALL,w,3.5/N)
        b.face(p(0,d,k),p(1,d,k),p(1,f,k),p(0,f,k),tint(N>6?concrete:0xd3c6b1,tone),M.WALL,w,f-d)
        if(N===6){
          b.beam(p(0,d+.035,k),p(1,d+.035,k),.026,0xf1eee6,5)
          b.beam(p(0,d,k-.028),p(1,d,k-.028),.019,m===1||m===6?light:0x817b73,4,m===1||m===6?M.NEON:0)
        }
        if(!j||j===n-1)for(let end of [0,1]){
          if(end&&j!==n-1||!end&&j)continue
          b.face(low(end,d),low(end,f),p(end,f,k),p(end,d,k),stone,M.WALL)
        }
      }
      b.face(p(0,7.75,1),p(1,7.75,1),[u,level(u,U+9.35)+.092,U+9.35],[a,level(a,A+9.35)+.092,A+9.35],0xbdbbb1,M.PAVE,w,1.6)
    }
  }
  // End walls meet the first unmodified East Lake shoreline segment.
  for(const [x,X,Z] of [[x0,7148,433.5],[x1,7398.5,542]]){
    const z=shoreZ(g,x),Y=level(x,z+8)
    b.face([x,-.8,z-.837],[x,-.8,z+8],[x,Y+.14,z+8],[x,Y+.14,z-.837],stone,M.WALL,8,Y+.94)
    b.face([x,-.8,z],[X,-.8,Z],[X,level(X,Z)+.01,Z],[x,Y+.06,z],stone,M.WALL,32,Y+.8)
  }
  for(const x of [7193,7218,7243,7288,7312,7343,7356.5]){
    const z=shoreZ(g,x)
    b.origin(x,D,z+.48,Math.atan((shoreZ(g,x+1)-shoreZ(g,x-1))*.5))
    b.cyl(0,.6,0,.053,1.2,iron,7)
    b.box(0,1.17,0,.63,.26,.056,0xe9e2d0)
    b.torus(0,.71,-.075,.29,.063,0xf26333,28,M.SOLID,1)
    for(let i=0;i<4;i++)b.torus(0,.71,-.075,.29,.066,0xfff8ec,3,M.SOLID,1,TAU*i/4-.104,.208)
  }
  b.origin()
}
function visitor(b,x,z,y,t,coat,pants,pose,hat){
  b.origin(x,y,z,t)
  const skin=0xe7b99a,head=0x322628,sit=pose===0
  const hips=sit?.14:.928
  for(let k of [-1,1]){
    const hip=[k*.094,hips,0],knee=[k*.114,sit?.082:.509,sit?-.422:-.036+k*.067],foot=[k*.119,sit?-.314:.107,sit?-.47:k*.146]
    b.beam(hip,knee,.112,pants,8,0,.083)
    b.beam(knee,foot,.084,pants,8,0,.06)
    b.box(foot[0],foot[1]-.045,foot[2]-.047,.137,.11,.244,0xeee8dc)
    b.box(foot[0],foot[1]-.092,foot[2]-.047,.143,.034,.255,0xb7ad9c)
  }
  b.cyl(0,hips+.223,0,.208,.539,coat,10,0,.229)
  b.cyl(0,hips+.529,0,.079,.125,skin,10)
  b.ball(0,hips+.702,-.015,.137,.187,.143,skin,10,6)
  b.ball(0,hips+.78,.018,.148,.134,.151,head,10,5)
  if(hat){
    b.cyl(0,hips+.81,.012,.247,.021,0xfbdbc0,14)
    b.cyl(0,hips+.855,.012,.154,.104,0xe7c196,12,0,.13)
    b.cyl(0,hips+.837,.012,.152,.028,coat,12)
  }else b.ball(0,hips+.663,.093,.144,.176,.089,head,10,5)
  for(let k of [-1,1]){
    const shoulder=[k*.184,hips+.418,0],elbow=[k*.262,hips+(pose===2?.29:.14),sit?-.12:-.072]
    const hand=[k*(pose===2?.083:.191),hips+(sit?.044:pose===2?.622:-.078),sit?-.393:pose===2?-.342:-.12]
    b.beam(shoulder,elbow,.091,coat,8,0,.07)
    b.beam(elbow,hand,.068,coat,8,0,.051)
    b.ball(...hand,.059,.068,.056,skin,7,4)
  }
  if(pose===2){
    b.box(0,hips+.666,-.351,.19,.116,.073,iron)
    b.box(0,hips+.668,-.313,.136,.086,.007,0x9ab3c0,M.PANE)
    b.beam([0,hips+.667,-.373],[0,hips+.667,-.531],.054,iron,10)
    b.beam([0,hips+.667,-.531],[0,hips+.667,-.54],.043,0x326093,10,M.PANE)
  }
  b.origin()
}
function gate(b,r,g){
  b.origin(7208.12,3.91,486.81,.246)
  for(let side of [-1,1]){
    const x=side*5.33,c=0xd0c8b2
    b.box(x,1.82,0,1.376,3.771,1.37,c,M.WALL)
    for(const [h,w] of [[.213,1.72],[.616,1.592],[3.357,1.511],[3.641,1.827],[3.834,1.526],[3.979,1.213]])
      b.box(x,h,0,w,h<.6?.47:.162,w,0xc5bba5,M.WALL)
    b.box(x,2.02,-.721,.753,2.29,.083,side===1?0xe5d8bf:0x255e58)
    const name=side===1?'武汉大学':'凌波门',pad=side===1?.497:.583
    for(let k=0;k<name.length;k++){
      const uv=r.signs.get(name[k],side===1?'#e5d8bf':'#255e58',side===1?'#9f3f1f':'#fff2cb')
      b.wall(x,2.02+((name.length-1)*.5-k)*pad,-.768,.642,.457,0xffffff,M.SIGN,PI,[uv[0]+uv[2]*.31,uv[1],uv[2]*.38,uv[3]])
    }
    const [u,y,v]=b.loc(x,0,0)
    for(let i=0;i<41;i++){
      const u=x+side*(.8+i*.17)
      b.cyl(u,1.007,0,.021,2.052,iron,5,M.METAL)
      b.cyl(u,2.086,0,.049,.152,iron,5,M.METAL,.005)
    }
    for(let h of [.24,1.7,1.92])b.box(x+side*4.23,h,0,6.89,.065,.08,iron,M.METAL)
    g.solidRect(u,v,1.57,1.511,y+4.034,.246)
    b.box(x+side*3.6,.282,.873,5.7,.578,1.67,stone,M.WALL)
    for(let i=0;i<6;i++)b.ball(x+side*(1.38+.842*i),.838,.819,.739,.5,.802,i%2?0x496639:0x597342,8,4,M.TREE)
    b.box(x*.736,1.318,.55,.094,2.73,.13,iron)
    b.box(x*.736,2.62,.55,1.136,.385,.126,0x255e58)
    b.wall(x*.736,2.62,.475,1.11,.31,0xffffff,M.SIGN,PI,r.signs.get(side===1?'入 校':'出 校','#255e58','#fff5e0'))
  }
  b.origin()
}
export function lingbo(r,g){
  if(!g.data.lingPier)return
  const b=new Batch()
  pier(b,g)
  seats(b,g)
  gate(b,r,g)
  const coats=[0xd75438,0xf4e7da,0x38918c,0x273543,0xebaa42,0x4185a0,0xca6b73,0xa23a30]
  let i=0
  for(let [x,z,a,pose]of [
    [7213.9,430.61,.33,0],[7214.7,430.88,.28,0],[7227,434.88,1.61,2],
    [7252.3,414.12,.63,0],[7253.1,414.39,1.14,0],[7274.8,422.09,1.13,1],
    [7295.6,418.3,1.71,0],[7296.2,418.52,.52,0],[7297.8,424.4,1.04,2],
    [7321,436.58,1.68,1],[7310,433.68,1.84,0],[7311,434,1.69,0],
    [7319.3,465.05,.54,2],[7330.9,468.03,.127,0],[7353.8,475.24,.03,0],
    [7201.5,442.76,-1.11,1],[7257.5,444.87,-2.9,0],[7256.79,444.63,-2.75,0]
  ])visitor(b,x,z,D,pose===0?Math.round(a/PI)*PI+.315:a,coats[++i%8],i%3===1?0x4a5559:0x294963,pose,i%5===3)
  for(let x of [7191,7192,7221,7222,7223,7229.5,7244,7264,7265,7295,7330,7330.8,7359]){
    const t=(i%4+1)/6
    visitor(b,x,shoreZ(g,x)+5.173+t*2.725-.454,brick(g,x,t),x<7310?.28:.52,coats[(++i+3)%8],0x3d434f,0,i%4===2)
  }
  const m=b.mesh(r.mat,r.scene,'武汉大学 · 凌波门栈桥')
  if(m)r.limit(m,1330)
}
