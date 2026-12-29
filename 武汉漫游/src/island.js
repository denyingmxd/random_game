// Guozheng Lake. These elevations describe the massing in the game.
// Neither image-based estimates nor single-storey defaults are survey data.
export const lakePavilions = {
  2667381954:[7.18,'东湖沙滩'],2667381956:[6.45,'沙滩营地'],
  2578180506:[9.9,'湖心岛动物博物馆'],2578180500:[13.25,'湖光阁'],
  2578180510:[4.8,'美佳宜'],2578180512:[5.4,'湖中道'],
  2924120840:[8.55,'Marina'],2924120842:[4.69,'湖心岛'],3027736974:[5.43,'爱情岛']
}
export const aerostat={name:'东湖彩旦',x:9286.16,z:-2431.32,r:29.6,radius:3.255,y:154.45,yaw:2.387,balloon:true}
export const island=(x,z)=>x>=9210&&x<9920&&z>-2560&&z<-1800
export function inSand(g,x,z){
  if(x<9244||x>9572||z<-2349||z>-2121||!g.data.sightRings)return false
  const poly=g.data.sightRings[2061726244][0]
  let is=false
  for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
    const X=poly[i],Z=poly[i+1],a=poly[j],b=poly[j+1]
    if(b>z!==Z>z&&a+(z-b)*(X-a)/(Z-b)>x)is=!is
  }
  return is
}
export function pontoons(city){
  const parts=[],craft=[]
  for(const [key,line]of Object.entries(city.marina||{})){
    const id=Number(key)
    if(id<1184770852||id>1277752180)continue
    const wide=id<=1184770855,first=id===1184770852
    const p=first?[9724.16,-2121.13,...line]:line
    for(let j=2;j<p.length;j+=2){
      const x=p[j-2],z=p[j-1],X=p[j],Z=p[j+1],l=Math.hypot(X-x,Z-z)
      const ramp=first&&j===4
      const t=Math.atan2(Z-z,X-x)
      const y=first&&j<=4?4.056:1.32
      const width=wide?2.94:1.41
      const add=(u,v,h,H)=>parts.push({x:x+u*(X-x),z:z+u*(Z-z),dx:(X-x)/l,dz:(Z-z)/l,l:l*(v-u),w:width,y:h,Y:H,t,id})
      if(ramp){add(0,.28,y,1.32);add(.28,1,1.32,1.32)}
      else add(0,1,y,y)
      if(!wide&&id%3!==2&&l>=8){
        const side=(id+j)%3===0?-1:1
        craft.push({x:(x+X)*.5-Math.sin(t)*side*2.61,z:(z+Z)*.5+Math.cos(t)*side*2.61,t,variant:(id+j)%6})
      }
    }
  }
  return {parts,craft}
}
export function mooring(g,x,z,r=.02){
  const a=g.mooring
  if(!a)return
  if(r>.5)for(const q of a.craft){
    if(Math.abs(q.x-x)<r+4.1&&(q.x-x)**2+(q.z-z)**2<(r+3.8)**2)return true
  }
  let d=1e3,y
  for(const q of a.parts){
    const dx=x-q.x,dz=z-q.z
    const u=Math.max(0,Math.min(q.l,dx*q.dx+dz*q.dz))
    const e=(dx-q.dx*u)**2+(dz-q.dz*u)**2
    if(e<=(q.w*.5+r)**2&&e<d){
      d=e;y=q.y+(q.Y-q.y)*u/q.l
    }
  }
  if(y!=null)return {y:y+.033,port:true,marina:true,wet:false,road:false,bridge:-1}
}
