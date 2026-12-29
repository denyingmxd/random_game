import * as T from 'three'
import { TAU, sin, cos, rnd, level } from './geo.js'
import { river, han, lake, ferry } from './journeys.js'

// A small camera-centred volume keeps each drop tied to the world even while
// turning the view. The wrapped volume fades out on all sides.
const rainVertex = `
attribute vec3 param;
uniform float clock;
varying float alpha;
void main(){
 vec3 dim=vec3(34.,21.,34.);
 vec3 fall=vec3(-1.84,-11.-param.x*5.,1.1);
 vec3 local=mod(position+fall*clock-cameraPosition+dim*.5,dim)-dim*.5;
 vec3 p=cameraPosition+local+param.z*fall*(.009+.013*param.y);
 float d=length(local);
 alpha=(.146+.22*param.y)*smoothstep(.85,3.8,d)*(1.-smoothstep(7.,16.5,d));
 alpha*=1.-smoothstep(7.,10.45,abs(local.y));
 alpha*=.44+param.z*.56;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const rainFragment = `
uniform float night;
varying float alpha;
void main(){
 gl_FragColor=vec4(mix(vec3(.87,.935,.986),vec3(.451,.644,.826),night),alpha);
}`
function rainCloud(r, rand) {
  let p = [],
    a = []
  for (let i = 0; i < 2850; i++) {
    const x = 34 * rand(),
      y = 21 * rand(),
      z = 34 * rand(),
      speed = rand(),
      size = rand()
    p.push(x, y, z, x, y, z)
    a.push(speed, size, 0, speed, size, 1)
  }
  const { clock, night } = r.u
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('param', new T.Float32BufferAttribute(a, 3))
  const mat = new T.ShaderMaterial({
    uniforms: { clock, night },
    vertexShader: rainVertex,
    fragmentShader: rainFragment,
    transparent: true,
    depthWrite: false,
  })
  const rain = new T.LineSegments(geo, mat)
  rain.name = '江城细雨'
  rain.frustumCulled = false
  rain.renderOrder = 43
  return rain
}
const flowerVertex = `
uniform float clock,px;
attribute vec3 param;
varying float spin,alpha,tint;
void main(){
 float w=clock*(.54+param.y*.35)+param.x;
 float f=fract(w*.113);
 vec3 p=position+vec3(1.48*sin(w)+4.*f,10.3-10.4*f,.62*cos(1.35*w)-1.14*f);
 vec4 h=viewMatrix*vec4(p,1.);
 spin=4.6*w;
 alpha=smoothstep(.0,.11,f)*(1.-smoothstep(.87,1.,f))*(1.-smoothstep(19.,54.,-h.z));
 tint=param.z;
 gl_PointSize=px*clamp((36.+param.z*14.)/max(.25,-h.z),1.,14.);
 gl_Position=projectionMatrix*h;
}`
const flowerFragment = `
uniform float night;
varying float spin,alpha,tint;
void main(){
 vec2 c=gl_PointCoord-.5;
 vec2 q=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*c;
 q.x*=1.18+.72*abs(sin(.38*spin));
 if(dot(q,q)>.188)discard;
 gl_FragColor=vec4(mix(vec3(1.,.642,.774),vec3(1.,.958,.97),tint)*(1.-.42*night),alpha);
}`
function petals(r, rand) {
  const p = [],
    a = []
  for (let i = 0; i < 2500; i++) {
    let x = 6450 + rand() * 335,
      z = 880 + (x - 6550) * 0.028 + rand() * 61 - 16
    p.push(x, level(x, z), z)
    a.push(rand() * 62, rand(), rand())
  }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('param', new T.Float32BufferAttribute(a, 3))
  const { clock, night } = r.u
  const m = new T.ShaderMaterial({
    uniforms: { clock, night, px: { value: 1 } },
    vertexShader: flowerVertex,
    fragmentShader: flowerFragment,
    transparent: true,
    depthWrite: false,
  })
  const obj = new T.Points(geo, m)
  obj.name = '珞珈落樱'
  obj.renderOrder = 37
  obj.frustumCulled = false
  return obj
}

// Each bird has a narrow body and jointed, two-colour wings. They alternate
// between gliding and flapping in small loose flocks over open water.
const wingVertex = `
uniform float clock;
attribute vec4 orbit,drift;
attribute vec3 shade;
varying vec3 dye;
varying float fade;
void main(){
 float angle=drift.x+clock*drift.y;
 float t=drift.z+clock;
 float flap=sin(t*10.72)*smoothstep(-.37,.36,sin(t*1.358))*.54;
 float d=abs(position.x);
 float fold=max(0.,d-.33);
 vec3 local=position;
 local.y+=d*(flap+.163)-fold*(flap*.61+.362)+d*.021*sin(t*5.);
 local.x*=1.-abs(flap)*.168;
 vec2 dir=vec2(cos(angle),sin(angle));
 vec3 p=orbit.xyz+vec3(dir.x*orbit.w,1.27*sin(t*.6),dir.y*orbit.w);
 p.xz+=mat2(dir.x,dir.y,dir.y,-dir.x)*local.xz;
 p.y+=local.y;
 dye=shade*(.82+.16*drift.w);
 fade=1.-smoothstep(164.,333.,length(p-cameraPosition));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const wingFragment = `
uniform float dawn,night;
varying vec3 dye;
varying float fade;
void main(){
 gl_FragColor=vec4(dye*(1.-night*.85)*mix(vec3(1.),vec3(1.,.76,.6),dawn),fade);
}`
function birds(r, g, rand) {
  let v = [],
    o = [],
    d = [],
    c = []
  const white = [1, 0.986, 0.96],
    grey = [0.724, 0.786, 0.845],
    black = [0.138, 0.192, 0.259]
  for (const route of [river,han,lake,ferry,[0,0,9423,-1924,0,1,10009,-959,0,1,8618,-2853,0,1,8120,-1577,0,1,9516,-241,0,0]]) {
    for (let i = 2; i < route.length - 2; i += 4) {
      const x = route[i],
        z = route[i + 1]
      if (!g.wet(x, z) || g.shore(x, z, 99) < 69) continue
      const spin = rand() * TAU,
        alt = 6.5 + rand() * 9.1
      for (let j = 0; j < 10; j++) {
        const orbit = [x + rand() * 10, alt + rand() * 5, z + rand() * 10, 34 + rand() * 18]
        const drift = [spin + rand() * 1.07, 0.179 + rand() * 0.009, rand() * 51, rand()]
        function tri(color, ...points) {
          for (let p of points) {
            v.push(...p)
            c.push(...color)
            o.push(...orbit)
            d.push(...drift)
          }
        }
        const head = [0, 0.042, -0.258],
          tail = [0, 0, 0.311],
          keel = [0, -0.088, -0.025]
        for (let s of [-1, 1]) {
          let a = [s * 0.084, 0, -0.119],
            b = [s * 0.058, 0.013, 0.159]
          tri(white, a, b, head)
          tri(white, head, a, keel)
          tri(grey, b, a, keel)
          tri(white, b, tail, keel)
          const h = [s * 0.39, 0.045, -0.14],
            l = [s * 0.438, 0.017, 0.076],
            tip = [s * 0.786, 0.036, 0.184]
          tri(grey, a, b, h)
          tri(white, b, h, l)
          tri(grey, h, l, [s * 0.697, 0.067, 0.092])
          tri(black, [s * 0.697, 0.067, 0.092], l, tip)
        }
      }
    }
  }
  const geo = new T.BufferGeometry(),
    { clock, dawn, night } = r.u
  for (let [key, a, n] of [
    ['position', v, 3],
    ['orbit', o, 4],
    ['drift', d, 4],
    ['shade', c, 3],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(a, n))
  let ob = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { clock, dawn, night },
      vertexShader: wingVertex,
      fragmentShader: wingFragment,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
  )
  ob.frustumCulled = false
  ob.name = '江鸥'
  ob.renderOrder = 31
  return ob
}
export class Atmosphere {
  constructor(r, g) {
    this.r = r
    const rand = rnd(3281)
    this.drops = r.sprinkles = rainCloud(r, rand)
    this.flowers = petals(r, rand)
    this.gulls = birds(r, g, rand)
    for (let v of [this.drops, this.flowers, this.gulls]) {
      v.visible = false
      r.noShadow.push(v)
      r.scene.add(v)
    }
  }
  step(p) {
    const r = this.r
    this.drops.visible = r.u.rain.value > 0.01
    this.flowers.visible = p.y < 74 && Math.abs(p.x - 6610) < 242 && Math.abs(p.z - 898) < 101
    this.flowers.material.uniforms.px.value = r.px
    this.gulls.visible = p.y < 323 && r.u.night.value < 0.91
  }
}
