// Forward sRGB renderer. A single surface material keeps each city tile to one draw.
const greenery = `
attribute vec4 grove;
void plant(inout vec4 v,inout vec2 t,inout float material){
 float k=floor(grove.w/24.);
 float h=grove.w-k*24.;
 float a=fract(dot(grove.xz,vec2(.0473,.03289)))*3.14;
 float c=cos(a),s=sin(a);
 float w=h*(k<1.9?.835:.991);
 v.xz=mat2(c,s,-s,c)*v.xz*w+grove.xz;
 v.y=grove.y+(v.y-(k>1.9?.055:.067))*h;
 t.x=t.x*.495+.0025+mod(k,2.)*.5;
 material=k<1.9?14.:15.;
}
`
export const vert =
  greenery +
  `
attribute vec4 look;
varying vec3 D;
varying vec2 U;
varying vec4 C;
varying float coverage;
uniform float clock;
void main(){
  vec4 v=vec4(position,1.);
  coverage=1.;
  #ifdef USE_INSTANCING_COLOR
    coverage=instanceColor.r;
  #endif
  #ifdef USE_INSTANCING
    v=instanceMatrix*v;
  #endif
  // Interpolate camera-relative positions. Differentiating absolute positions
  // at 10-16 km from the origin destroys most of the precision inside a cabin.
  D=mat3(modelMatrix)*v.xyz+(modelMatrix[3].xyz-cameraPosition);
  v=modelMatrix*v;
  U=uv;C=vec4(look.rgb/255.,look.w);
  if(look.w==61.){
    plant(v,U,C.w);
    C.rgb*=mix(vec3(.45,.49,.41),vec3(.96,1.03,1.),sqrt(uv.y));
    C.rgb*=.93+.086*fract(grove.w*3.568);
  }
  if((C.w==14.||C.w==15.)&&uv.y>.1){
    v.x+=sin(clock*1.53+v.z*.11+v.x*.22)*.114*uv.y*uv.y;
  }
  if(C.w==14.||C.w==15.) D=v.xyz-cameraPosition;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*D,1.);
}`
export const weather = `
uniform sampler2D sky,dusk;
uniform float night,dawn,clock,mist,rain;
uniform vec3 sun;
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float valueNoise(vec2 x){
  vec2 p=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);
}
vec3 horizon(vec3 v){
  float a=pow(max(0.,dot(v,sun)),4.);
  vec3 day=mix(vec3(.755,.843,.887),vec3(1.,.953,.825),a*.8);
  vec3 rust=mix(vec3(.832,.629,.615),vec3(1.,.786,.488),a);
  vec3 hazeColor=mix(mix(day,rust,dawn),vec3(.067,.122,.21)+vec3(.054,.028,.016)*a,night);
  vec3 overcast=mix(vec3(.659,.724,.767),vec3(.087,.143,.215),night)+vec3(.196,.076,.015)*dawn*a;
  return mix(hazeColor,overcast,rain);
}
vec3 clouds(vec3 v,bool disk){
 float u=atan(v.z,v.x)*.159154943+.5;
 float a=asin(clamp(v.y,-1.,1.));
 float y=sat(a*1.08+.012);
 float h=fract(u*2.+clock*.00023)*.838;
 float g=fract(u*2.+clock*.00023+.18)*.838;
 vec3 col=mix(textureLod(sky,vec2(h+.838,y),.3).rgb,textureLod(sky,vec2(h,y),.3).rgb,smoothstep(.001,.161,h));
 vec3 sundown=mix(textureLod(dusk,vec2(g+.838,y),.3).rgb,textureLod(dusk,vec2(g,y),.3).rgb,smoothstep(.001,.161,g));
 float top=smoothstep(.71,1.42,a);
 col=mix(col,vec3(.133,.345,.62),top);
 sundown=mix(sundown,vec3(.107,.194,.369),top);
 vec3 dark=sundown*vec3(.149,.237,.376)*.65+vec3(.012,.023,.067);
 col=mix(mix(col,sundown,dawn),dark,night);
 col=mix(horizon(v),col,smoothstep(-.026,.145,a));
 if(rain>0.){
   vec3 soft=mix(vec3(.261,.344,.426),vec3(.03,.049,.094),night);
   float bias=dot(col,vec3(.31,.55,.14))-.536*(1.-night);
   float cloud=smoothstep(-.04,.76,a);
   vec3 heavy=mix(horizon(v),soft,cloud);
   heavy+=.36*bias*smoothstep(.014,.27,a);
   col=mix(col,heavy,rain);
 }
 if(disk&&rain<.9){
   float d=length(v-sun);
   col+=(1.-night)*vec3(1.,.843,.60)*(1.23*(1.-smoothstep(.013,.018,d))+.071/(d+.055));
   if(night>.01){
     float m=length(v-normalize(vec3(.5,.61,.78)));
     col+=night*vec3(.84,.89,1.)*(.94*(1.-smoothstep(.018,.019,m))+.011/(m+.026));
     vec2 p=v.xz/max(v.y+.12,.03)*340.;
     col+=.63*night*step(.998,hash(floor(p)))*(1.-smoothstep(.01,.48,length(fract(p)-.5)))*sat(v.y*2.5);
   }
 }
 return col;
}
vec3 haze(vec3 color,vec3 dir,float dist) {
 float fog=1.-exp(-pow(max(.00001,dist*mist*(1.+rain*1.04)),1.32));
 return mix(color,horizon(dir),sat(fog));
}
`
const leaf = `
vec4 leaves(int k,vec2 uv){
 vec4 t=k==14?texture2D(trees,uv):texture2D(spring,uv);
 if(t.a<.5)discard;
 if(k==14){
   // The foliage atlas has a pale sunlit fringe. Reject the matte in the
   // shadow pass as well, and limit desaturation in the distant mip levels.
   if(t.b>.52||(t.b>.385&&t.g-t.b<.125))discard;
   float spill=max(0.,t.b-.126);
   t.rgb-=spill*vec3(.91,.805,.736);
   t.g=min(.737,t.g*.922);
   t.b+=.043;
   t.r*=.89;
 }
 if(k==15&&uv.x>.5)t.rgb*=vec3(.81,.818,.937);
 return t;
}`
export const shadeVert =
  greenery +
  `
attribute vec4 look;
varying vec2 U;
varying float C;
void main(){
 vec4 w=vec4(position,1.);
 #ifdef USE_INSTANCING
 w=instanceMatrix*w;
 #endif
 U=uv;C=look.w;
 if(look.w==61.)plant(w,U,C);
 gl_Position=projectionMatrix*modelViewMatrix*w;
}`
export const shadeFrag =
  `
uniform sampler2D trees,spring;
varying vec2 U;
varying float C;
` +
  leaf +
  `
void main(){
 int t=int(C+.5);
 if(t==14||t==15)leaves(t,U);
 gl_FragColor=vec4(1.);
}`
export const frag =
  weather +
  `
varying vec3 D;
vec3 P;
varying vec2 U;
varying vec4 C;
varying float coverage;
uniform sampler2D trees,spring,ground,flats,bund,residence,storefront,signs,signSheet,depthTex;
uniform mat4 shadowMatrix;
uniform float useShadows;
uniform sampler2D occlusion;
uniform float lightTime;
uniform vec4 driver;
uniform float headlights,roadMirror,clipY,streetY;
uniform vec4 focusPoint;
uniform sampler2D asphalt;
uniform mat4 roadMatrix;
` +
  leaf +
  `
float shadow(vec3 n){
 if(useShadows<.5)return 1.;
 vec3 t=(shadowMatrix*vec4(P+n*.20,1.)).xyz*.5+.5;
 float margin=max(abs(t.x-.5),abs(t.y-.5));
 if(margin>.497||t.z>1.||t.z<0.)return 1.;
 float d=t.z-.000235;
 vec2 pix=1./vec2(textureSize(depthTex,0));
 float o=0.;
 for(int i=0;i<4;i++){
   vec2 s=vec2(float(i%2),float(i/2))-.5;
   o+=step(d,textureLod(depthTex,t.xy+s*pix*1.15,0.).r);
 }
 return mix(o*.25,1.,smoothstep(.42,.497,margin));
}
vec3 tile(vec2 v,float x,float y){
 vec2 d=fract(v)*.489+.0055;
 vec3 a=textureGrad(ground,vec2(x,y)+d,dFdx(v)*.494,dFdy(v)*.494).rgb;
 vec3 b=y>.1?(x>.1?vec3(.363,.459,.203):vec3(.363,.356,.350)):(x>.1?vec3(.24,.345,.137):vec3(.721,.703,.68));
 return mix(a,b,smoothstep(.042,.36,length(fwidth(v))));
}
float line(float v,float w){
 float f=max(.0008,fwidth(v)*.62);
 return 1.-smoothstep(w-f,w+f,abs(v));
}
void main(){
 P=D+cameraPosition;
 if(P.y<clipY)discard;
 if(coverage<.999 && hash(floor(gl_FragCoord.xy))>coverage) discard;
 float dist=max(.001,length(D));
 vec3 v=D/dist,n=normalize(cross(dFdx(D),dFdy(D)));
 int k=int(C.w+.5);
 vec3 col=C.rgb,glow=vec3(0.);
 float shiny=0.,glass=0.;
 vec2 xz=P.xz;
 float sn=dot(n,sun);
 bool leafs=k==14||k==15;
 bool structure=(k>=5&&k<=10)||k==76||k==77;
 bool luminous=k==16||k==20||k==25||k==27||k==31||k==37;
 float nv=sat(-dot(v,n));
 bool carriage=k>=40&&k<=54;
 if(k==57||k==58){
   // UVs are measured in metres. Light bands turn with the tunnel.
   if(k==57){
     float s=U.x,h=U.y;
     float tileCut=max(line(mod(s+.75,1.5)-.75,.011),line(mod(h+.235,.47)-.235,.008));
     float lamp=.5+.5*cos(6.283185*(s-1.85)/9.6);
     vec3 base=vec3(.643,.69,.72)*(.70+.16*lamp+.18*smoothstep(.35,3.5,h));
     float bar=step(.82,h)-step(1.4,h)+step(1.52,h)-step(1.59,h);
     base=mix(base,col,bar*.91);
     base=mix(base,vec3(.22,.267,.28),1.-smoothstep(.36,.53,h));
     float slope=abs(h-2.22);
     if(abs(fract((s+slope*.8)/4.8)-.46)<.038 && slope<.42)base=col*1.14;
     col=base*(1.-tileCut*.20*(1.-smoothstep(18.,92.,dist)));
     glow=vec3(.92,.58,.18)*line(h-.63,.054)*(.25+.71*step(.866,fract(s/6.)));
   }else{
     float edge=abs(U.x),s=U.y;
     float conduit=line(edge-.72,.064)+line(edge-.45,.057);
     float lamp=line(edge-1.74,.165)*(1.-smoothstep(.54,.56,fract(s/9.6)));
     float rib=line(mod(s+.9,1.8)-.9,.055);
     col=vec3(.19,.21,.24)*(.89+rib*.28+conduit*.55)+lamp*vec3(.65,.63,.54);
     glow=vec3(1.,.926,.81)*lamp*1.65+vec3(.42,.38,.31)*exp(-2.2*abs(edge-1.74));
   }
 }else if(k==1||k==33||carriage){
  vec3 a=tile(xz/6.,0.,.5);
  col*=a*.765+vec3(.069,.091,.119);
  col*=.95+.08*valueNoise(xz*.34);
  if(k>=40){
    int t=k-40;float num=float(t%8);
    bool single=t>=8;
    float q=U.x*num;
    float lanes=line((fract(q+.5)-.5),.023);
    float dash=1.-smoothstep(.48,.56,fract(U.y/10.2));
    float center=line(q-num*.5,.029);
    float dual=line(abs(q-num*.5)-.037,.016);
    float boundary=line(min(U.x,1.-U.x)*num-.099,.021);
    float markings=max(boundary,lanes*dash*step(.42,q)*step(.42,num-q));
    float fade=1.-smoothstep(250.,1400.,dist);
    col=mix(col,vec3(.88,.862,.796),markings*fade);
    if(!single&&num>=2.)col=mix(col,vec3(1.,.717,.222),fade*(num>=4.?dual:center));
    col*=.96+.047*smoothstep(.1,.37,abs(fract(q)-.5));
    if(night>.1){
      float l=pow(max(0.,cos(U.y*.178)),3.);
      glow+=vec3(.25,.165,.068)*(.25+.48*l)*(.75+abs(U.x-.5));
    }
  }
  shiny=.035;
 }else if(k==2||k==30||k==35){
   vec3 p=tile(xz/5.6,0.,0.);
   if(k==30){
    vec3 grass=tile(xz/9.,.5,.5);
    float d=valueNoise(xz*.016);
    p=mix(p*.86+vec3(.017,.048,.073),grass*vec3(.97,1.08,1.32),smoothstep(.25,.72,d)*.48);
   }
   col*=p;
 }else if(k==3||k==4){
   vec3 a=tile(xz/5.,.5,.5);
   vec3 b=tile(xz/63.,.5,0.);
   col*=mix(a*vec3(1.02,1.22,1.2)+vec3(.015,.081,.044),b*vec3(1.,1.16,1.28)+vec3(.031,.061,.06),smoothstep(30.,310.,dist)*.76+(k==4?.23:0.));
   col*=.91+.19*valueNoise(xz*.037);
 }else if(k==5||k==6||k==7){
   vec2 uv=U/(k==5?vec2(16.,18.):k==6?vec2(24.,20.):vec2(16.4,11.7));
   vec3 t=k==5?texture2D(flats,uv).rgb:k==6?texture2D(residence,uv).rgb:texture2D(bund,uv).rgb;
   col*=t;
   if(night>.001||dawn>.01){
    float win=(1.-smoothstep(.25,.56,t.r))*(k==7?.84:1.);
    float h=hash(floor(uv*(k==7?vec2(5.,3.):vec2(6.,6.)))+floor((P.xz+n.xz*6.)*.02));
    glow+=win*step(.42,h)*mix(vec3(1.,.573,.182),vec3(.62,.833,1.),step(.85,h))*(.33+h*.62);
   }
 }else if(k==76||k==77){
   // Office and institutional elevations. Integer bays and storeys keep
   // windows out of corners. Sub-pixel mullions fade into a mean colour.
   bool ribbon=k==77;
   vec2 grid=U;
   vec2 delta=max(fwidth(grid),vec2(.0006));
   vec2 cell=fract(grid);
   vec2 edge=abs(cell-.5);
   vec2 extent=ribbon?vec2(.46,.287):vec2(.323,.273);
   vec2 cut=1.-smoothstep(extent-delta*.56,extent+delta*.56,edge);
   float detail=1.-smoothstep(.12,.63,max(delta.x,delta.y));
   float windowMask=mix(4.*extent.x*extent.y,cut.x*cut.y,detail);
   float room=hash(floor(grid)+floor((P.xz+n.xz)*.006));
   float blind=hash(floor(grid)+2.1);
   float y=cell.y;
   float rim=1.-smoothstep(.008,.016+delta.x*.65,abs(cell.x-.5));
   float mullion=max(rim,1.-smoothstep(.009,.02+delta.y*.61,abs(y-.624)));
   float lip=1.-smoothstep(.017,.04+delta.y*.42,abs(y-.176));
   float arch=1.-smoothstep(.041,.057+delta.y*.36,abs(y-.857));
   vec3 wall=col*(ribbon?vec3(.89,.93,.96):vec3(.96,.947,.924));
   wall*=1.+detail*(.102*arch+.124*lip-.062*step(.466,edge.x));
   if(!ribbon)wall*=1.-.13*detail*step(.408,edge.x);
   vec3 pane=mix(vec3(.104,.153,.194),vec3(.294,.426,.51),room*.645+.346*smoothstep(5.,68.,P.y));
   pane*=mix(.79,1.11,cell.x);
   float curtain=step(.57,blind)*smoothstep(.672-(blind-.57)*.78,.705-(blind-.57)*.78,y);
   pane=mix(pane,vec3(.61,.58,.503),curtain*.731*detail);
   pane=mix(pane,wall*.62,mullion*.92*detail);
   col=mix(wall,pane,windowMask);
   glass=windowMask*(.49-.31*curtain*detail);
   shiny=.06+.146*windowMask;
   glow=windowMask*step(.675,room)*mix(vec3(.93,.665,.336),vec3(.65,.812,.955),step(.792,blind))*(.66-.33*mullion*detail);
 }else if(k==8||k==9||k==10||k==22||k==24){
   float scale=k==10?2.68:k==22?1.35:k==24?3.35:1.85;
   vec2 uv=U/vec2(scale,k==10?3.75:3.57);
   vec2 cell=fract(uv);
   float bars=max(line(fract(uv.x+.5)-.5,.029),line(fract(uv.y+.5)-.5,.026));
   float h=hash(floor(uv)+floor((P.xz+n.xz)*.011));
   float thick=k==10||k==24?.76:k==9?.35:.196;
   float jamb=k==10||k==24?.137:.023;
   float box=smoothstep(jamb-.012,jamb+.012,min(cell.x,1.-cell.x))*smoothstep(thick*.5-.009,thick*.5+.009,min(cell.y,1.-cell.y));
   float fine=1.-smoothstep(.13,.64,length(fwidth(uv)));
   box=mix(clamp(1.-thick,0.,1.)*(1.-jamb*2.),box,fine);
   vec3 body=col;
   vec3 c=mix(vec3(.21,.29,.34),vec3(.37,.54,.65),h*.51+smoothstep(1.,112.,P.y)*.46);
   if(k==8)c+=vec3(.0,.045,.036);
   if(k==9)c+=vec3(.038,.012,.057);
   if(k==10||k==24)c*=.85;
   float side=sat(.53+.20*n.x-.11*n.z);
   vec3 gl=col*c*(.911+.18*h)*1.23;
   vec3 frame=(k==10||k==24?vec3(.91,.89,.84):mix(vec3(.175,.247,.283),vec3(.512,.6,.663),k==8?.21:.52))*body;
   col=mix(frame,gl,box);
   col=mix(col,body*vec3(.68,.73,.76),bars*.73*fine);
   glass=box*.43;
   shiny=.21;
   glow+=step(k==24?.73:.57,h)*box*mix(vec3(.98,.65,.283),vec3(.53,.812,1.),step(.845,h))*(.35+.48*h);
   if(k==9)glow+=vec3(.06,.28,.41)*line(fract(uv.x/8.+.5)-.5,.017);
 }else if(k==11||k==12){
  vec2 uv=vec2(U.x,U.y*.483+(k==11?.506:.006));
  col*=texture2D(storefront,uv).rgb;
  glow=col*.93;
 }else if(k==13||k==26||k==32){
  vec4 sampleText=U.x>1.?texture2D(signSheet,U-vec2(1.,0.)):texture2D(signs,U);
  if(sampleText.a<.42)discard;
  col*=sampleText.rgb;
  glow=col*(k==32?.43:1.12);
 }else if(leafs){
  vec4 t=leaves(k,U);
  if(dist<1.17)discard;
  if(focusPoint.w>0.&&cameraPosition.y>.0&&dist<82.){
    vec3 toward=focusPoint.xyz-cameraPosition;
    float t=clamp(dot(D,toward)/max(.01,dot(toward,toward)),0.,1.);
    float rad=mix(focusPoint.w*1.53,focusPoint.w,t);
    float opacity=smoothstep(rad*.79,rad*1.27,length(D-toward*t));
    if(opacity<.999&&opacity<hash(floor(gl_FragCoord.xy)))discard;
  }
  col*=t.rgb*vec3(1.,1.024,1.)+vec3(.015,.042,.029);
  sn=.396;
 }else if(k==17){
   float rid=fract(U.x*3.8);
   col*=.83+cos(rid*6.283)*.16+sin(U.y*24.)*.042;
   shiny=.125;
 }else if(k==18){
   col*=tile(P.xz/6.,0.,.5)*.54+vec3(.635);
   vec2 seam=abs(fract(P.xz/vec2(7.1,6.1))-.5);
   float grating=smoothstep(.471,.494,max(seam.x,seam.y));
   col*=1.-grating*.098*(1.-smoothstep(91.,383.,dist));
   col*=.922+valueNoise(P.xz*.18)*.146;
 }else if(k==19){
   col+=vec3(.042,.078,.092);glass=.56;shiny=.405;
 }else if(k==21||k==38){
   shiny=.51;
 }else if(k==23||k==29){
   col*=.78+.29*tile(U/6.,0.,0.);
 }else if(k>=65&&k<=71){
   vec2 p=abs(U);
   float edge=0.;
   if(k==65){
     float d=52.5-p.y;
     col*=.93+.102*step(.5,fract((U.y+52.5)/12.34))+.095*valueNoise(P.xz*3.12);
     edge=max(line(p.y,.185),line(length(p)-9.15,.186));
     edge=max(edge,max(line(p.x-33.66,.163),line(d-.33,.145)));
     edge=max(edge,max(line(max(p.x-20.12,d-16.5),.153),line(max(p.x-9.14,d-5.54),.172)));
     edge=max(edge,step(16.56,d)*line(length(vec2(p.x,d-11.))-9.15,.127));
     edge=max(edge,1.-smoothstep(.256,.421,length(vec2(p.x,d-11.))));
   }else if(k==66){
     float y=14.-p.y;
     col=mix(col,vec3(.735,.385,.287),1.-step(0.,max(p.x-2.45,y-5.83)));
     edge=max(line(p.y,.056),line(length(p)-1.83,.053));
     edge=max(edge,line(max(p.x-2.45,y-5.83),.059));
     edge=max(edge,line(length(vec2(p.x,y-5.83))-1.786,.057));
     edge=max(edge,line(length(vec2(p.x,max(0.,y-1.58)))-6.752,.055));
     edge=max(edge,line(max(p.x-7.415,p.y-13.91),.072));
   }else if(k>=67&&k<=69){
     float w=k==67?5.478:k==68?4.5:3.046,l=k==67?11.878:k==68?9.:6.688;
     float area=k==67?6.391:k==68?3.:1.978;
     edge=max(line(p.x-w+.056,.046),line(p.y-l+.051,.042));
     edge=max(edge,line(p.y-area,.043));
     if(k!=68){
       edge=max(edge,line(p.x-w*.774,.043));
       if(k==67&&p.x>w*.774)col*=.81;
       edge=max(edge,line(p.x,.035)*step(p.y,area));
     }else col=mix(col,vec3(.89,.542,.372),step(area,p.y));
   }else if(k==70){
     edge=line(fract(U.y+.5)-.5,.034);
     col*=.92+.116*fract(floor(U.y)*.678)+.059*valueNoise(P.xz*37.);
   }else{
     vec2 grid=abs(fract(U*6.8)-.5);
     if(max(grid.x,grid.y)<.471||dist>106.)discard;
   }
   col=mix(col,vec3(.993,.968,.873),edge*(1.-smoothstep(1010.,2050.,dist)));
 }else if(k==75){
   vec2 s=U;
   float t=clock*.76+floor(P.x*.006);
   float z=sin(s.x*5.2+t)*.156+.484;
   float stripe=exp(-5.5*abs(s.y-z))+.54*exp(-16.*abs(s.y-(z*.418+.135)));
   float lamp=.5+.5*sin(4.46*s.x-t+P.y*.11);
   col=mix(vec3(.013,.019,.074),mix(col,col.brg,lamp),stripe*.871);
   col+=vec3(.27,.36,.47)*pow(lamp,3.2)*.79;
   glow=col*.957;
   shiny=.185;
 }else if(k==74){
   // Optical Valley. One continuous wave travelling along all seven ribs.
   vec2 delta=P.xz-vec2(9944.2,4613.07);
   float a=atan(delta.y,delta.x);
   float t=clock*.734;
   float phase=2.*a+t+P.y*.052+sin(3.*a-t*.816)*.53;
   vec3 paint=.58+.416*cos(phase+vec3(.31,4.133,2.122));
   float streak=pow(.5+.5*cos(7.*a+t*3.444+P.y*.177),7.);
   col=mix(col,paint,.066);
   shiny=.777;
   glow=mix(paint,vec3(.938,.968,1.),streak*.48)*(.927+.36*streak);
 }else if(k==73){
   // Handmade alternating red courses, chalky mortar, slightly darker
   // plinths and pools of warm light under the eaves of the old Bund.
   vec2 st=vec2(U.x*3.916,P.y*11.086);
   st.x+=.5*mod(floor(st.y),2.);
   vec2 f=abs(fract(st)-.5);
   float fine=1.-smoothstep(9.,46.,dist);
   float mortar=max(smoothstep(.411,.496,f.y),smoothstep(.463,.498,f.x))*fine;
   float variation=valueNoise(floor(st)*5.236);
   col*=.84+.266*variation+.061*valueNoise(st*vec2(4.,1.7))+.032*valueNoise(P.xz*3.);
   col=mix(col,vec3(.745,.652,.543),mortar*.63);
   col*=.8+.182*smoothstep(3.8,5.,P.y);
   glow=col*vec3(.611,.331,.147)*(.5+.8*pow(max(0.,cos(U.x*1.578+.258)),7.));
 }else if(k==72){
   // Staggered brushed tiles catch the light differently from the reveals.
   vec2 st=vec2(U.x*.814,P.y*1.626);
   st.x+=.5*mod(floor(st.y),2.);
   vec2 f=abs(fract(st)-.5);
   float joint=max(smoothstep(.477,.498,f.y),smoothstep(.486,.5,f.x));
   float grain=valueNoise(floor(st)+.312);
   col*=.91+.104*grain+.073*valueNoise(st*vec2(3.,48.))-.29*joint*(1.-smoothstep(18.,90.,dist));
   col+=.073*smoothstep(-.26,.3,sin(P.y*.187+U.x*.042));
   shiny=.39+.23*grain;
 }else if(k==64){
   // Slightly staggered courses, joint size filtered with distance.
   vec2 rel=P.xz-vec2(6558.4,908.);
   vec2 uv=mat2(.97546,.22018,-.22018,.97546)*rel;
   vec2 loc=abs(n.y)>.73?uv:vec2(abs(n.x)>.69?uv.y:uv.x,P.y);
   vec2 kst=loc*vec2(1.316,2.9);
   kst.x+=.5*mod(floor(kst.y),2.);
   vec2 f=abs(fract(kst)-.5);
   float mortar=max(smoothstep(.467,.499,f.y),smoothstep(.482,.499,f.x));
   col*=.932+.116*valueNoise(floor(kst)*2.461)+.059*valueNoise(loc*21.)-mortar*.241*(1.-smoothstep(15.,63.,dist));
   glow=col*vec3(.4,.213,.082)*(.47+.7*pow(max(0.,sin(uv.x*.475)),5.3));
 }else if(k==63){
   vec2 f=P.xz*.78;
   float v=valueNoise(f*2.43);
   col*=(.943+.052*v+.085*valueNoise(f*36.)+.034*sin(P.x*2.41+P.z*.63+v*6.8));
   shiny=.095;
 }else if(k==62){
   // Guishan • Tiemen red sandstone coursing and shallow mortar joints.
   float base=dot(P.xz,vec2(.9930,.1182));
   float lateral=dot(P.xz,vec2(-.1182,.993));
   float u=abs(n.x)>.6?lateral:base;
   vec2 st=vec2(u*.97,P.y*2.26);
   st.x+=mod(floor(st.y),2.)*.51;
   vec2 corner=abs(fract(st)-.5);
   float mortar=max(smoothstep(.479,.498,corner.x),smoothstep(.452,.493,corner.y));
   col*=.805+.24*valueNoise(floor(st)*1.839)+.11*valueNoise(st*18.)-.237*mortar;
   glow=col*vec3(1.,.56,.23)*(.21+1.5*pow(max(0.,cos((base+1059.)*.819)),5.)*(1.-smoothstep(4.2,18.,P.y)));
 }else if(k==59){
   // Mineral pigment on the raised terrace. Ambient uplight at night.
   vec2 st=vec2(P.x+P.z*.143,P.y);
   col*=.96+.081*valueNoise(st*19.)+.021*valueNoise(st*2.2);
   glow=col*(.52+.21*pow(max(0.,sin(P.x*1.7)),4.)+.32*(1.-smoothstep(.15,2.73,abs(P.y-11.1))));
 }else if(k==60){
   float dir=sign(P.x-681.3);
   col*=.73+.22*smoothstep(.24,.42,fract(P.x*32.))+.53*smoothstep(.815,.959,fract((P.z-clock*.94*dir)/.71));
   shiny=.38;
 }else if(k==36||k==39){
   float phase=mod(lightTime+(k==39?12.:0.),24.);
   float enabled=col.r>.85?(col.g>.45?(phase>=10.&&phase<12.?1.:0.):(phase>=12.?1.:0.)):(phase<10.?1.:0.);
   col*=.18+enabled*.94;
   glow=col*1.2;
 }else if(luminous){
   glow=col*(k==16||k==25?1.75:k==27?1.24:.95);
   if(k==37)glow*=step(.53,sin(clock*4.));
   if(k==31)glow*=.77+.23*cos(clock+P.y*.3);
 }else if(k==28){
   float d=length(U-.5);
   if(d>.5)discard;
   col*=.65+d;
 }
 if(glass>.01){
   vec3 ray=reflect(v,n);
   vec3 refl=mix(vec3(.105,.169,.198),clouds(normalize(vec3(ray.x,abs(ray.y)*.76+.02,ray.z)),false),smoothstep(-.5,.2,ray.y+.053));
   col=mix(col,refl*vec3(.87,.98,1.),glass*(.62+.8*pow(1.-nv,2.)));
 }
 // A slowly travelling ribbon of light across high-rise facades along
 // the Yangtze. Position is shared in metres so the pattern spans buildings.
 if(night>.02&&(k==8||k==9||k==5||k==6)&&P.y>17.&&abs(n.y)<.32){
   float along=dot(P.xz,vec2(.48,-.877));
   float shore=abs(P.x+.572*P.z+827.);
   float band=(1.-smoothstep(1200.,2100.,shore))*(1.-smoothstep(7400.,9300.,abs(P.z+2400.)));
   float zone=smoothstep(18.,k==8||k==9?47.:83.,P.y)*band;
   if(zone>.001){
    float h=floor(P.y/1.33)*1.33;
    float a=floor(along*.67)/.67;
    float roll=sin(.0063*a-clock*.52+.67*sin(.013*a+.43*clock));
    float curtain=h+roll*31.+11.*sin(a*.019+clock*.92);
    float sweep=.5+.5*sin(a*.00145-clock*.217);
    vec3 ink=mix(vec3(.012,.182,.72),vec3(.009,.61,.776),sweep);
    vec3 warm=mix(vec3(.984,.125,.20),vec3(1.,.691,.199),sweep);
    vec3 dye=mix(ink,warm,smoothstep(-.49,.65,sin(.093*clock-a*.0029+curtain*.021)));
    float line1=pow(max(0.,cos(curtain*.099+clock*.85)),11.);
    float line2=pow(max(0.,sin(curtain*.099-clock*.63)),6.);
    float streaks=.41+.39*line1+.31*line2+.087*sin(a*.46);
    vec3 show=dye*streaks+vec3(.56,.404,.205)*line1;
    glow=mix(glow,show+.152*glow,zone*night*(k==8||k==9?.97:.61));
   }
 }
 if(k==30||k==3||k==4||k==2||k==1||carriage){
   float ao=texture2D(occlusion,(P.xz+vec2(11800.,16200.))/vec2(28900.,27100.)+vec2(.000122,.000163)).r;
   col*=1.-ao*(P.y>13.&&k>=40?.087:.39);
   if(k==30||k==4||k==3)col*=vec3(.93,.958,.929);
 }
 float sh=shadow(leafs?vec3(0,1,0):n);
 float lam=max(sn,0.)*(.12+.88*sh);
 vec3 ambient=mix(vec3(.667,.758,.864),vec3(.709,.643,.698),dawn);
 vec3 sunLight=mix(vec3(.477,.424,.328),vec3(.733,.362,.147),dawn);
 float hemi=leafs?1.:.894+.106*n.y;
 vec3 lit=col*(ambient*hemi+sunLight*lam);
 if(rain>.0)lit=mix(lit,col*(vec3(.719,.792,.862)*hemi+sunLight*lam*.14)*mix(.96,.83,dawn),rain);
 if(k==16||k==25||k==32||k==13)lit=mix(lit,col,.50);
 lit+=vec3(1.,.912,.786)*sh*shiny*(1.-rain*.87)*pow(max(0.,dot(reflect(v,n),sun)),38.);
 if(structure||k==24)lit*=.88+.12*smoothstep(2.,25.,P.y);
 float g=night+dawn*.47;
 vec3 dark=col*vec3(.25,.307,.42)*hemi;
 if(night>.0&&P.y<98.){
   float local=exp(-dist*.025);
   float pool=.25+.75*valueNoise(P.xz*.052);
   dark+=col*vec3(.30,.218,.137)*local*pool;
   if((k==0||k==2||k==21||k==23)&&dist<68.)dark+=col*vec3(.16,.108,.064)*local;
 }
 if(headlights>.01&&night+dawn>.01&&dist<172.){
   vec3 d=P-driver.xyz;
   float dir=dot(d.xz,vec2(sin(driver.w),-cos(driver.w)));
   float side=abs(dot(d.xz,vec2(cos(driver.w),sin(driver.w))));
   float pool=1.-smoothstep(.038,.24,abs(side-.94)/(max(1.,dir)+4.5));
   pool*=smoothstep(1.1,3.9,dir)*(1.-smoothstep(7.,headlights,dir));
   pool*=1.-smoothstep(.42,2.74+dir*.071,abs(d.y+dir*.031));
   dark+=vec3(.94,.86,.691)*(col*.89+.138)*pool;
 }
 lit=mix(lit,dark,night)+glow*g;
 if(k==57||k==58)lit=col+glow;
 if(carriage&&P.y<2.0){
    float under=1.-smoothstep(-2.0,2.,P.y);
    vec3 indoor=col*(.79+.109*cos((U.y-1.9)*.6545))*vec3(.94,.979,1.);
    lit=mix(lit,indoor,under);
 }
 if(night>.12&&P.y<7.&&k==2)lit+=vec3(.052,.029,.011)*night;
 // Local planar reflection. Use a low-pass sky approximation on slopes and
 // when the mirror is out of range. The water reflection is a separate pass.
 if(rain>.01&&dist<260.&&P.y>1.6&&(carriage||k==1||k==2||k==33||k==35||k==18)){
   float wetness=rain*(1.-smoothstep(70.,259.,dist))*(k==2||k==35?.55:1.);
   float fleck=valueNoise(xz*.623)*.32+valueNoise(xz*.192)*.50+.18*valueNoise(xz*2.4);
   float pool=smoothstep(.343,.691,fleck);
   vec3 incoming=horizon(v);
   float edge=roadMirror*(1.-smoothstep(.31,2.88,abs(P.y-streetY)));
   if(edge>.002){
      vec4 h=roadMatrix*vec4(P,1.);
      vec2 uv=h.xy/max(.001,h.w)*.5+.5;
      float grain=hash(floor(xz*14.6));
      uv+=vec2(fleck-.48,grain-.5)*vec2(.012,.045)*(1.-pool*.83);
      float border=sat(min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y))*21.);
      incoming=mix(incoming,texture2D(asphalt,clamp(uv,.001,.999)).rgb,border*edge);
   }
   float fresnel=.28+.71*pow(1.-sat(abs(v.y)),3.);
   lit=mix(lit,lit*.635+incoming*(.14+.48*pool)*fresnel,wetness);
 }
 gl_FragColor=vec4(haze(lit,v,dist),1.);
}`
export const skyVert = `
varying vec3 V;
void main(){
 V=position;
 vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position=p.xyww;
}`
export const skyFrag =
  weather +
  `
varying vec3 V;
void main(){gl_FragColor=vec4(clouds(normalize(V),true),1.);}
`

export const waterVert = `
varying vec3 P;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 P=p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
}`
export const waterFrag =
  weather +
  `
varying vec3 P;
uniform sampler2D reflectionTex;
uniform mat4 reflectionMatrix;
uniform float reflectActive;
uniform vec4 wake;
float ripple(vec2 p){
  float t=clock;
  vec2 z=mat2(.72,.69,-.69,.72)*p;
  return valueNoise(p*vec2(.23,.56)+vec2(.12,.40)*t)*.55+
  valueNoise(z*vec2(.75,1.4)-vec2(.27,.6)*t)*.28+
  .13*valueNoise((z+p)*vec2(1.2,2.7)+vec2(-.76,.42)*t)+.05*sin(p.x*.83+p.y*1.46+t);
}
vec3 waveField(vec2 p){
 float a=ripple(p);
 return vec3(a,ripple(p+vec2(.133,0))-a,ripple(p+vec2(0,.133))-a);
}
void main(){
 vec3 r=P-cameraPosition;
 float dist=length(r);
 vec3 v=normalize(r);
 vec2 p=P.xz;
 float t=clock;
 // The mesh is now clipped to the mapped water polygons.
 // Crossfade fields, not coordinates: camera motion must not make
 // the river slide sideways at mid-distance.
 float detail=smoothstep(125.,725.,dist);
 vec3 swell=vec3(0.);
 if(detail<1.)swell=waveField(p);
 if(detail>0.)swell=mix(swell,waveField(p*.188),detail);
 float a=swell.x,dx=swell.y,dz=swell.z;
 if(rain>0.&&dist<122.){
   vec2 cell=p*1.35;
   float stamp=fract(clock*2.16+hash(floor(cell)));
   vec2 rp=fract(cell)-.5;
   float spray=(1.-smoothstep(.004,.087,abs(length(rp)-stamp*.49)))*(1.-stamp);
   vec2 dr=rp*spray*(1.-smoothstep(22.,121.,dist))*rain;
   dx+=dr.x;dz+=dr.y;
 }
 vec3 n=normalize(vec3(dx,.52,dz)*vec3(1.-detail*.56,1.,1.-detail*.48));
 float f=pow(1.-max(0.,dot(n,-v)),4.);
 vec3 dir=reflect(v,n);
 vec3 skyLight=clouds(normalize(vec3(dir.x,abs(dir.y),dir.z)),false);
 vec3 mirror=skyLight;
 if(reflectActive>.5){
   vec4 pr=reflectionMatrix*vec4(P,1.);
   vec2 uv=pr.xy/pr.w*.5+.5;
   vec2 q=uv+n.xz*vec2(.045,.133)*(.33+.67*smoothstep(0.,.25,f));
   float edge=sat(min(min(q.x,1.-q.x),min(q.y,1.-q.y))*23.);
   mirror=mix(skyLight,texture2D(reflectionTex,clamp(q,.002,.998)).rgb,edge);
 }
 float lake=smoothstep(4410.,5660.,P.x);
 float han=1.-smoothstep(-90.,90.,P.z+1540.);
 float west=han*(1.-smoothstep(-900.,-155.,P.x));
 float swirl=smoothstep(-265.,185.,P.x+.37*P.z+1030.+90.*sin(.007*P.z)+a*70.)*smoothstep(-2950.,-1600.,P.z);
 vec3 body=mix(vec3(.107,.347,.412),vec3(.282,.438,.413),swirl*.79);
 body=mix(body,vec3(.061,.318,.37),sat(west+lake));
 body=mix(body,vec3(.206,.264,.36),dawn*.81);
 body=mix(body,vec3(.014,.053,.115),night);
 float stripe=(a-.48)*.16;
 vec3 c=mix(body+stripe*(1.-night*.82),mirror,mix(.23,.76,f)+night*.074);
 float sp=max(0.,dot(dir,sun));
 c=mix(c,c*vec3(.827,.931,1.025),rain);
 c+=vec3(1.,.886,.666)*(1.-night)*(1.-rain)*(2.1*pow(sp,480.)+.16*pow(sp,33.));
 c+=smoothstep(.72,.89,a)*.15*(1.-night);
 if(wake.w>.4){
  vec2 d=P.xz-wake.xy;
  vec2 ax=vec2(sin(wake.z),-cos(wake.z));
  float u=abs(dot(d,ax.yx*vec2(-1.,1.))),k=-dot(d,ax);
  float side=abs(u-1.8-max(0.,k)*.34);
  float foam=(1.-smoothstep(.06,1.6,side))*(1.-smoothstep(2.,33.,k))*smoothstep(-4.,.4,k);
  foam+=smoothstep(1.,5.,k)*(1.-smoothstep(3.,21.,k))*(1.-smoothstep(.3,3.,u));
  c+=sat(foam)*(.23+.54*valueNoise(d*3.+clock))*min(1.,wake.w*.14)*mix(vec3(.86,1.,1.),vec3(.23,.4,.58),night);
 }
 gl_FragColor=vec4(haze(c,v,dist),1.);
}`
