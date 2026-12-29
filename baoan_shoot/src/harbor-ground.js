import { random, TAU } from './space.js'

// Base maps use world-space coordinates. The asphalt continues through two
// T-junctions, then gives way to fan-cut granite, a dry fountain and timber.
export function paintHarbor(street) {
  const c = street.c,
    rnd = random(28511)
  const rect = (x, z, w, d, color) => {
    c.fillStyle = color
    c.fillRect(x - w / 2, z - d / 2, w, d)
  }
  const arc = (x, z, r, color, width = 0.11, lo = 0, hi = TAU) => {
    c.beginPath()
    c.strokeStyle = color
    c.lineWidth = width
    c.arc(x, z, r, lo, hi)
    c.stroke()
  }
  c.save()
  rect(0, 232, 352, 122.9, '#858788')
  for (let i = -176; i < 176; i += 4.5)
    for (let j = 171; j < 272; j += 3.92) {
      rect(i + 2.25, j + 1.96, 4.46, 3.86, rnd() < 0.52 ? '#939094' : '#9b9693')
    }
  // A shared-service road stops at the park itself. The access bay is
  // deliberately open to the north so a driver can reverse back out.
  rect(57.5, 175.91, 31.3, 11.19, '#4b515c')
  for (let j = 0; j <= 4; j++) rect(57.5, 172.2 + j * 2.15, 30.7, 0.111, '#78808b')
  for (let i = 0; i < 3; i++) {
    const x = 49.18 + i * 10.31
    for (const s of [-1, 1]) rect(x + s * 4.22, 177.5, 0.132, 4.37, '#d3d5d3')
    rect(x, 179.68, 8.57, 0.148, '#d3d5d3')
  }
  rect(0, 180, 3.7, 19.2, '#c9c2ae')
  rect(0, 180, 0.61, 19.2, '#938976')
  // Granite bands through the two rows of food stalls.
  rect(-38, 194, 57.7, 24.5, '#967f73')
  for (let i = -65; i < -10; i += 2.73) rect(i, 194, 0.123, 24.5, '#6d6058')
  for (let j = 0; j <= 7; j++) rect(-38, 184.4 + j * 2.74, 57.7, 0.114, '#675c58')
  for (const s of [-1, 1]) {
    rect(-38, 194 + s * 5.79, 57.7, 0.44, '#ebc190')
    rect(-38, 194 + s * 5.23, 57.7, 0.1, '#694f40')
    rect(-38 + s * 4.82, 194, 0.22, 33.29, '#e0b584')
  }
  for (const [x, z] of [
    [-38, 194],
    [-72, 220],
    [76, 194],
    [122, 226],
  ]) {
    for (let i = 0; i < 4; i++) arc(x, z, 3.7 + 1.63 * i, i % 2 ? '#616672' : '#c8ae8e', i % 2 ? 0.17 : 0.38)
  }
  // At the civic square concentric bands meet rays inlaid with brass.
  c.save()
  c.beginPath()
  c.rect(-13, 186, 53, 59)
  c.clip()
  for (let i = 0; i < 15; i++) {
    arc(13, 216, 2 + i * 2.16, i % 3 === 0 ? '#717881' : '#a3a4a1', 2.149)
    arc(13, 216, 2 + i * 2.16, i % 3 === 0 ? '#ebc792' : '#585e66', i % 3 === 0 ? 0.241 : 0.086)
  }
  for (let i = 0; i < 36; i++) {
    const angle = (TAU * i) / 36
    c.beginPath()
    c.lineWidth = i % 3 === 0 ? 0.161 : 0.083
    c.strokeStyle = i % 3 === 0 ? '#c8b09c' : '#606268'
    c.moveTo(13 + Math.cos(angle) * 4.98, 216 + Math.sin(angle) * 4.98)
    c.lineTo(13 + Math.cos(angle) * 38, 216 + Math.sin(angle) * 38)
    c.stroke()
  }
  c.restore()
  // Inset lighting channels and two banks of flush nozzles.
  rect(13, 241.72, 47, 5.5, '#59616c')
  for (let j = 0; j < 7; j++)
    rect(13, 239.69 + 0.69 * j, 46.15, 0.119, j === 0 || j === 6 ? '#a1d1ed' : '#333b40')
  for (let i = 0; i < 21; i++) {
    const x = 13 + (i - 10) * 2.11
    for (const s of [-1, 1]) arc(x, 241.72 + s * 1.57, 0.207, '#96afbf', 0.093)
    street.glow(x, 241.72, 3.8, 5.6, i % 5 < 2 ? '#58b4fc' : '#bd79e8', 0.49)
  }
  for (let i = 0; i < 4; i++) {
    const x = 13 + [-24, -11, 11, 24][i]
    street.glow(x, 221, 13, 14, '#efa680', 0.25)
  }
  // Deck seams are procedural at eye level, the base map supplies grain
  // variation and paint markers that remain stable in distant reflections.
  rect(0, 258, 352, 24, '#946a4c')
  for (let z = 246.09; z <= 270; z += 0.339) {
    const off = rnd(0, 4.1)
    for (let x = -181; x < 181; x += 4.7) {
      const l = Math.floor(rnd(0, 17))
      rect(x + off, z, 4.655, 0.298, 'rgb(' + (144 + l) + ',' + (104 + l) + ',' + (76 + l) + ')')
    }
  }
  for (const z of [246.3, 248.04, 254.43, 266.42, 269.6]) {
    rect(0, z, 352, 0.36, '#5d453a')
    rect(0, z, 352, 0.086, '#fad493')
  }
  for (let x = -147; x < 150; x += 12) {
    for (const s of [-1, 1]) rect(x, 262.7 + s * 0.11, 1.63, 0.1, '#ddbf8e')
  }
  for (let i = 0; i < 1850; i++)
    rect(
      rnd(-157, 157),
      rnd(149, 268),
      rnd(0.079, 0.43),
      rnd(0.04, 0.15),
      rnd() < 0.5 ? '#20182124' : '#efcbab20'
    )
  c.restore()
}

// The road's planar reflection buffer is reused for the sea. Broad swell
// and short, wind-driven capillaries distort different spatial frequencies.
export const seaFragment = `
  // Carry the sky all the way to sea level when looking down from a
  // capsule. This follows the same horizon colour and drift as the sky dome.
  vec3 horizonBand(vec3 view){
    float angle=atan(-view.z,-view.x)/6.2831853+.5;
    float u=abs(fract(angle-.075+(uTime-24.)*.00036)*2.-1.);
    float roll=smoothstep(.003,.089,view.y);
    float v=.021+min(.128,view.y*.54);
    vec3 clouds=texture2D(uHorizon,vec2(u,v)).rgb;
    vec3 haze=texture2D(uHorizon,vec2(u+.017,v+.009)).rgb;
    haze+=texture2D(uHorizon,vec2(u-.017,v+.006)).rgb;
    clouds=mix(clouds,haze*.5,roll*.689);
    return 1.2*mix(vec3(.23,.24,.334),clouds,smoothstep(-.15,.1,-view.y));
  }
  float shoreline(vec2 p){
    float x=abs(p.x);
    float inlet=smoothstep(164.,169.,x)*(1.-smoothstep(189.,194.,x));
    float extension=smoothstep(212.,352.,x)*(48.+21.*sin(p.x*.036));
    float cliffs=54.*sin(p.x*.021)+17.*sin(p.x*.053);
    return 269.96-83.*inlet+extension*(1.-smoothstep(394.,692.,x))+
      158.*smoothstep(468.,1190.,x)+cliffs*smoothstep(508.,729.,x);
  }
  vec3 outskirts(vec2 p,float dist,vec3 view){
    vec2 ref=p+vec2(4.,7.);
    vec2 block=abs(mod(ref,vec2(51.,38.))-vec2(25.5,19.));
    vec2 edge=vec2(25.5,19.)-block;
    float gap=min(edge.x,edge.y);
    vec3 green=vec3(.039,.079,.066);
    vec3 pavement=vec3(.112,.123,.147);
    vec3 street=mix(green,pavement,value(p*.137));
    street=mix(vec3(.044,.056,.069),street,smoothstep(2.4,3.,gap));
    float gleam=1.-smoothstep(.07,.38,abs(gap-2.454));
    street+=vec3(.756,.397,.117)*gleam*(.37+.63*value(p*.71));
    float quay=1.-smoothstep(.33,1.16,abs(p.y-shoreline(p)+1.51));
    street+=vec3(.937,.591,.189)*quay;
    float haze=1.-exp(-pow(dist*mix(.0048,.00263,smoothstep(7.,65.,cameraPosition.y)),2.));
    street=mix(street,vec3(.15,.2,.291),haze);
    vec3 coastMist=mix(vec3(.128,.181,.249),horizonBand(view),.147);
    street=mix(street,coastMist,smoothstep(338.,751.,dist));
    return mix(street,horizonBand(view),smoothstep(584.,9780.,dist));
  }
  vec3 sea(vec2 p,vec3 view,float dist){
    float t=uTime;
    vec2 q=p*.71;
    float w0=value(q*vec2(.47,1.68)+vec2(.19,-.17)*t);
    float w1=value(q*vec2(1.28,5.7)+vec2(-.31,.74)*t);
    float w2=value(q*vec2(3.3,13.4)+vec2(.38,.97)*t);
    // Short ripples become sub-pixel from a cabin. Roll them off smoothly
    // and retain the longer wind streaks, avoiding a sparkling moire field.
    float high=smoothstep(8.,94.,cameraPosition.y);
    float distant=smoothstep(42.,191.,dist);
    float swell=value(p*vec2(.031,.107)+vec2(.058,-.064)*t);
    w2=mix(w2,.5,distant*(.69+.24*high));
    w1=mix(w1,.5,smoothstep(121.,492.,dist)*.64);
    w0=mix(w0,swell,distant*.549);
    vec2 wave=vec2(w1*.45+w0*.55-.5,w1*.6+w2*.4-.5);
    wave.y+=.115*sin(p.y*3.87-t*2.65+w1*6.);
    vec2 st=mirrorCoord.xy/mirrorCoord.w*.5+.5;
    vec2 offset=vec2(.009,.089)*wave/(.76+dist*.006);
    vec2 limit=vec2(.002);
    vec3 ref=texture2D(uReflect,clamp(st+offset,limit,1.-limit)).rgb;
    ref+=texture2D(uReflect,clamp(st-offset*vec2(.64,.94),limit,1.-limit)).rgb;
    ref+=texture2D(uReflect,clamp(st+offset*vec2(.37,.51),limit,1.-limit)).rgb;
    ref*=.3333;
    float grazing=pow(1.-clamp(view.y,0.,1.),3.);
    vec3 water=mix(vec3(.006,.044,.072),vec3(.008,.023,.05),grazing);
    if(uMirror<.5)ref=mix(vec3(.063,.109,.166),vec3(.22,.302,.417),w0*.47+w1*.31);
    water+=ref*(.24+.42*grazing);
    water+=vec3(.021,.067,.085)*(w1-.46)+vec3(.076,.173,.18)*smoothstep(.78,.905,w1*.6+w2*.4);
    water+=distant*vec3(.018,.031,.046)*(swell-.46);
    // Soft strips beneath the pier lights on the seawall.
    float streak=length(vec2(mod(p.x+.8,4.)-2.,(p.y-270.)*.153));
    water+=vec3(.76,.42,.16)*smoothstep(.36,.84,w2)*exp(-streak*1.18);
    // Match the ferry's track in harbor-water.js. Turbulence behind its
    // twin propellers fans out, then dissolves into the prevailing swell.
    float trailing=mod(t*2.65+212.,666.)-333.-p.x;
    float across=abs(p.y-333.8);
    float wake=abs(across-2.12-.167*trailing+.74*(w0-.5));
    float foam=exp(-wake*1.66)*(1.-smoothstep(9.,64.,trailing));
    foam*=smoothstep(-10.,1.,trailing)*(.38+.62*w1);
    water+=vec3(.488,.582,.603)*foam;
    float fog=smoothstep(116.+high*138.,366.+high*522.,dist);
    float coast=smoothstep(430.,722.,dist)*(1.-smoothstep(0.,196.,p.y-shoreline(p)));
    fog=mix(fog,1.,coast);
    vec3 line=horizonBand(view);
    vec3 haze=mix(vec3(.128,.181,.249),line,.147);
    water=mix(water,haze,fog);
    return mix(water,line,smoothstep(584.,9780.,dist));
  }`
