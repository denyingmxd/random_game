// Centre/radius from a least-squares fit of the 49 exported centreline
// vertices on ten consecutive one-way arcs of 光谷转盘. WGS84, metres.
// The sculpture is a procedural interpretation, not a surveyed steel model.
const {cos,sin,PI,hypot}=Math
const tau=PI*2
export const optic={x:9944.2,z:4613.07,r:90.09,angle:.327}
export const radial=(a,r,y)=>[cos(a)*r,y,sin(a)*r]
export function rib(a,j){
  const b=a-optic.angle,k=(1-cos(3*b))*.5
  const amp=.95+.05*sin(b-.527)
  const center=4.23+29.59*amp*Math.pow(k,.762)
  const tilt=j*tau/7+2*a-.595*cos(3*b)
  const span=3.84+k*2.37
  const h=center+span*sin(tilt)*(.877+.087*cos(b))
  return radial(a,38.94+1.6*cos(3*b)+cos(tilt)*span,h)
}
export function anchor(i){
  const a=optic.angle+Math.floor(i/2)*tau/3+((i%2)*2-1)*.121
  return {a,foot:radial(a,40.7,.32),neck:radial(a,40.39,6.257)}
}
export function opticClear(x,z,r=83){
  return x>9851&&x<10038&&z>4520&&z<4706&&(x-optic.x)**2+(z-optic.z)**2<r*r
}
export function opticSolids(g,base){
  const circle=(x,z,r,y,n=20)=>{
    const outline=[]
    for(let i=0;i<n;i++)outline.push(optic.x+x+r*cos(i*tau/n),optic.z+z+r*sin(i*tau/n))
    g.addSolid(outline,base+y,base)
    g.objects.at(-1).lifted=true
  }
  circle(0,0,16.56,4.72,36)
  for(let i=0;i<6;i++){
    const {foot:[x,,z]}=anchor(i)
    circle(x,z,2.55,6.56)
  }
  // Air vehicles should clear the twisting upper ribbons. Openings stay
  // walkable at ground level. Both roads in the tunnels pass underneath.
  for(let i=0;i<48;i++){
    const a=(i+.5)*tau/48
    const y=Array.from({length:7},(_,j)=>rib(a,j)[1])
    g.solidRect(optic.x+39.12*cos(a),optic.z+39.12*sin(a),13.13,5.73,base+Math.max(...y)+.47,a,base+Math.max(.25,Math.min(...y)-.42))
    g.objects.at(-1).lifted=true
  }
}
// A single counterclockwise lap in the right lane. The slight radial
// offset keeps it on the outside of the centre line and away from curbs.
export function opticLoop(Path,base){
  const {x,z,r}=optic,a0=1.882,rr=r+2.997
  const path=new Path(Array.from({length:181},(_,i)=>{
    const a=a0-tau*i/180
    return [x+rr*cos(a),z+rr*sin(a)]
  }).flat())
  return {name:'夜绕光谷转盘',desc:'沿转盘外侧车道环行一周，向左看七道钢架上的光带。',mode:1,aim:.157,
    len:path.len,speed:11.75,path,time:2,
    at(s){
      const a=a0-tau*s/path.len,p=path.at(s)
      return {...p,y:base+.286,bridge:-1,yaw:a}
    }}
}
