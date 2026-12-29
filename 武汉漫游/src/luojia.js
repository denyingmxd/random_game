// Two exterior studies by the start of the WHU → Yellow Crane Tower drive.
// The footprints and the sequence of shops come from the same OSM snapshot.
// Store widths, lettering, colours, setbacks and decoration are illustrative.
import {M} from './mesh.js'
const {PI,cos,sin,atan2,hypot}=Math
const blue=0x467385, metal=0x899096, frame=0xd6d9d3, inset=0x283645
const pane=(b,x,y,z,w,h,k=M.GLASS,col=blue)=>b.wall(x,y,z,w,h,col,k,0,[0,0,w,h])
const sign=(b,sg,text,x,y,z,w,h,bg,ink)=>{
  b.box(x,y,z,w+.18,h+.15,.18,inset,M.METAL)
  b.wall(x,y,z+.102,w,h,0xffffff,M.SIGN,0,sg.get(text,bg,ink))
}

// The five-storey commercial base follows the map polygon. An upper
// office slab and recessed crown bring the roof to the documented 93.95 m.
export function kaiwu(b,q,sg,mass){
  const stone=0xbcbcba,lo=23.5
  mass(b,q,lo,stone,({len:w})=>{
    if(w<3)return
    const n=Math.max(2,Math.round(w/5.55))
    pane(b,0,2.23,.087,w-.2,4.34,M.PANE,0x456171)
    for(let k=0;k<n;k++){
      const x=w*((k+.5)/n-.5)
      b.box(x,2.23,.26,.13,4.46,.19,frame,M.METAL)
      b.box(x,4.94,.13,w/n-.12,1.27,.31,0x454955,M.METAL)
    }
    pane(b,0,14,.042,w-.15,15.93)
    for(let j=0;j<4;j++){
      const y=6.23+j*4.01
      b.box(0,y,.14,w,.53,.39,stone,M.METAL)
      b.box(0,y+.32,.375,w,.053,.074,0xddd3bd,M.LIGHT)
    }
    for(let i=0;i<=n;i++)b.box(w*(i/n-.5),12.25,.25,.42,20.52,.56,0x9d9c98,M.METAL)
    b.box(0,22.67,.27,w+.29,1.37,.86,0xe6e1d1,M.WALL)
    if(w>21){
      b.box(0,4.64,1.09,14.4,.29,2.8,0x737877,M.METAL)
      for(const side of [-1,1])b.box(6.75*side,2.31,2.15,.28,4.63,.28,metal,M.METAL)
      sign(b,sg,'优 品 汇',0,7.23,.75,10.1,2.57,'#374455','#ffe7ae')
    }
    if(w>32)for(let k of [-1,1]){
      const u=k*(w/2-6.4)
      b.box(u,13.5,.65,9.77,12,1.12,0x313946,M.METAL)
      b.wall(u,13.5,1.24,9.43,11.52,0xffffff,k<0?M.CAFE:M.SHOP)
      sign(b,sg,k<0?'珞珈书屋':'咖啡空间',u,9.87,1.36,8.62,2.23,'#242a39','#fff2dc')
    }
  })
  const t=atan2(26.5,48.5),c=cos(t),s=sin(t),x=5832.5+28.72*c+20.45*s,z=1623.5+28.72*s-20.45*c
  const w=50.372,l=29.489
  b.origin(x,q.base,z,t)
  b.box(0,55.88,0,w,65.35,l,blue,M.METAL)
  b.box(0,89.22,0,w+.95,2.07,l+.87,metal,M.METAL)
  b.box(1,91.75,-2,w*.62,4.4,l*.55,0x717a7c,M.WALL)
  for(let i=0;i<4;i++){
    const a=t+i*PI/2,span=i%2?l:w,d=(i%2?w:l)*.5
    b.origin(x-sin(a)*d,q.base,z+cos(a)*d,a)
    pane(b,0,55.743,.042,span,64.71,M.GLASS,0x42718b)
    // Eighteen rows of windows, pale bands in the masonry and a dark
    // vertical ribbon along the side of the office core.
    for(let j=0;j<18;j++){
      const y=24.13+3.57*j
      b.box(0,y,.145,span+.039,.911,.31,j%3===0?0x99a3a7:0xb2babc,M.METAL)
      b.box(0,y-.425,.314,span,.078,.179,0x55636b,M.METAL)
    }
    let m=Math.round(span/3.38)
    for(let j=0;j<=m;j++)b.box(span*(j/m-.5),55.87,.211,j===0||j===m?.55:.137,65.12,.569,frame,M.METAL)
    const u=span*.215
    pane(b,u,56.83,.55,span*.302,65.12,M.GLASS,0x2c526b)
    for(let j of [-1,1]){
      b.box(u+j*span*.15,57.49,.614,.53,66.55,.845,0xdbdede,M.METAL)
      b.box(u+j*span*.15,57.61,1.045,.081,66.47,.061,0x98d1e6,M.LIGHT)
    }
    b.box(0,89.61,.472,span+.934,1.017,.451,frame,M.METAL)
    if(!(i%2))sign(b,sg,'中 科 开 物 大 厦',-.102*span,85.32,.952,21.85,3.63,'#344956','#ffe0a5')
  }
  b.origin()
}

const shops=[
  ['爷爷不泡茶','#325c49','#f7ecc2'],['瑞幸咖啡','#243c82','#ffffff'],
  ['百果园','#287341','#ffedd3'],['张亮麻辣烫','#9c392c','#fff0db'],
  ['幸运咖','#aa2927','#fff1bd'],['古茗','#294a39','#fffbed'],
  ['杨国福麻辣烫','#253b45','#ffecbe'],['茶百道','#266bb0','#ffffff'],
  ['真茶屋','#795442','#fae6c4'],['蜜雪冰城','#c72b39','#ffffff'],
]
export function teaLane(b,q,sg,mass){
  const h=q.h
  mass(b,q,h,0xd6c8b0,({len:w,x,z})=>{
    if(w<4)return
    const long=w>80
    const front=long&&x<5890&&z<1710
    const n=long?20:5
    for(let k=0;k<n;k++){
      const u=w*((k+.5)/n-.5)
      for(let j=0; j<4; j++){
        const y=6.69+j*3.415
        if(y+1.16>=h)continue
        pane(b,u,y,.053,w/n*.7,1.949,M.PANE,0x4e6470)
        b.box(u,y-1,.184,w/n*.738,.13,.471,0xefdeb8)
        b.box(u,y,.142,.112,1.974,.117,0xa8a390)
        if((3*j+k)%5===1){
          b.box(u-1.13,y-1.306,.357,1.174,.723,.609,0xadaeaa,M.METAL)
          for(let i=0;i<4;i++)b.box(u-1.13,y-1.526+i*.152,.677,1.043,.046,.041,0x536164)
        }
      }
    }
    b.box(0,h-.235,.056,w+.33,.498,.54,0x695e51)
    if(!front)return
    const bay=w/shops.length
    for(const [i,[name,bg,ink]] of shops.entries()){
      const u=(i+.5)*bay-w*.5,col=parseInt(bg.slice(1),16)
      b.wall(u,1.742,.127,bay-.2,3.451,0xffffff,i%3===0?M.SHOP:M.CAFE)
      b.box(u-.5*bay,2.34,.168,.32,4.682,.545,0x56504c)
      sign(b,sg,name,u,4.085,.373,bay-.36,1.159,bg,ink)
      b.box(u,3.276,.764,bay-.05,.22,1.62,col,M.WALL)
      b.box(u,3.161,1.56,bay-.11,.055,.079,0xffdfaa,M.LIGHT)
      b.box(u-bay*.29,1.549,.279,1.906,3.077,.192,0x384242)
      pane(b,u-bay*.29,1.546,.386,1.652,2.887,M.PANE,0x345464)
      b.box(u-bay*.29,1.532,.428,.061,2.882,.087,frame,M.METAL)
      sign(b,sg,i%2?'今日供应':'到店自取',u+bay*.29,1.656,.222,1.707,.693,bg,ink)
      if(i%2===0){
        b.box(u+bay*.424,3.81,.953,.64,1.53,.86,col)
        b.wall(u+bay*.424,3.81,1.411,.56,1.359,0xffffff,M.SIGN,0,sg.get(name[0],bg,ink,'serif'))
      }
      b.box(u,.14,.617,bay,.235,1.19,0xbdb6a6)
    }
  })
}
