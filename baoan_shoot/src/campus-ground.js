import { T, P, tex, canvas, canvasTexture } from './kit.js'
import { random, TAU } from './space.js'
import { Avenue } from './avenue.js'
import { maps } from './maps.js'

// A second ground plane shares only the planar reflection pass with Bao'an.
// Paint in metres in both maps. This keeps the in-world courts, lane lines,
// minimap, trees, crosswalks and route gates registered to the simulation.
const W = 400,
  H = 480,
  top = 255
const cross = (c, x, z, a, span = 11) => {
  c.save()
  c.translate(x, z)
  c.rotate(a)
  c.fillStyle = '#494951'
  c.fillRect(-span / 2 - 0.2, -2.5, span + 0.4, 5)
  c.fillStyle = '#e7ded0'
  for (let i = -span / 2 + 0.16; i < span / 2 - 0.1; i += 0.83) c.fillRect(i, -1.78, 0.39, 3.56)
  c.fillRect(-span / 2, 2.32, span, 0.18)
  c.restore()
}
function rectangle(c, x, z, w, d, color) {
  c.fillStyle = color
  c.fillRect(x - w / 2, z - d / 2, w, d)
}
function road(c, seg, r) {
  const { x1, z1, x2, z2, w } = seg
  const l = Math.hypot(x2 - x1, z2 - z1)
  c.save()
  c.translate(x1, z1)
  c.rotate(Math.atan2(z2 - z1, x2 - x1))
  const fill = (z, d, col) => rectangle(c, l / 2, z, l + w - 0.05, d, col)
  fill(0, w + 5, '#aaa196')
  fill(0, w + 0.64, '#d2cbbe')
  fill(0, w, '#454651')
  for (let i = 0; i < l * 1.18; i++) {
    rectangle(
      c,
      r(0, l),
      r(-w * 0.44, w * 0.44),
      r(0.03, 0.12),
      r(0.36, 1.55),
      r() < 0.5 ? '#555660' : '#34353c'
    )
  }
  for (let s of [-1, 1]) {
    for (const b of [w * 0.24 - 1, w * 0.24 + 1]) {
      const z = b * s
      const g = c.createLinearGradient(0, z - 0.52, 0, z + 0.52)
      g.addColorStop(0, '#22222f00')
      g.addColorStop(0.5, '#29293280')
      g.addColorStop(1, '#22222f00')
      fill(z, 1.04, g)
    }
    fill((w * 0.5 - 0.38) * s, 0.147, '#e7ded4')
    fill(s * 0.132, 0.119, '#f5b643')
    for (let x = 3; x < l - 3; x += 1.14) {
      rectangle(c, x, (w / 2 + 0.21) * s, 1.056, 0.28, Math.floor(x) % 10 < 5 ? '#6c6970' : '#e3ddcc')
    }
    for (let x = 13; x < l - 10; x += 23) {
      rectangle(c, x, (w * 0.5 - 0.71) * s, 0.67, 0.38, '#222333')
      for (let i = 0; i < 5; i++)
        rectangle(c, x + 0.122 * (i - 2), (w * 0.5 - 0.71) * s, 0.061, 0.335, '#6a6770')
    }
  }
  c.restore()
}
function intersection(c, x, z, up = 1, down = 1, left = 1, right = 1) {
  c.fillStyle = '#494951'
  c.fillRect(x - 6.9, z - 6.9, 13.8, 13.8)
  for (const [a, ok] of [
    [0, down],
    [P, left],
    [-P, right],
    [Math.PI, up],
  ])
    if (ok) {
      cross(c, x - 9.38 * Math.sin(a), z + 9.38 * Math.cos(a), a, 11.9)
      c.save()
      c.translate(x, z)
      c.rotate(a)
      c.fillStyle = '#e3ded3'
      c.beginPath()
      c.moveTo(-3.22, 12.95)
      c.lineTo(-4.14, 15.02)
      c.lineTo(-3.44, 14.63)
      c.lineTo(-3.44, 16.9)
      c.lineTo(-3.01, 16.9)
      c.lineTo(-3.01, 14.63)
      c.lineTo(-2.34, 15.02)
      c.closePath()
      c.fill()
      c.restore()
    }
}
function stadium(c) {
  c.save()
  c.translate(-109, 55)
  function loop(rad, color, w = 0) {
    c.beginPath()
    c.arc(0, -14, rad, Math.PI, TAU)
    c.arc(0, 14, rad, 0, Math.PI)
    c.closePath()
    if (w) {
      c.strokeStyle = color
      c.lineWidth = w
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  loop(30, '#8d3c36')
  loop(29.3, '#ae5047')
  loop(22.1, '#41694c')
  for (let j = 0; j <= 6; j++) loop(22.1 + j * 1.16, '#f7eee2', 0.123)
  c.lineWidth = 0.13
  c.strokeStyle = '#f6ead7'
  for (let x of [-1, 1]) {
    c.beginPath()
    c.moveTo(22 * x, -14)
    c.lineTo(29.3 * x, -14)
    c.stroke()
    for (let i = 0; i < 6; i++) {
      const at = x * (22.66 + i * 1.16)
      c.fillStyle = '#fbe7d1'
      c.font = 'bold 1.2px Arial'
      c.textAlign = 'center'
      c.fillText(String(i + 1), at, -12.3)
      c.fillRect(at - 0.58, 8 - i * 1.75, 1.16, 0.16)
    }
  }
  for (let i = 0; i < 10; i++) rectangle(c, 0, -26.1 + 5.8 * i, 36.8, 5.8, i % 2 ? '#44805a' : '#4b895d')
  c.strokeRect(-18, -28.5, 36, 57)
  c.beginPath()
  c.arc(0, 0, 5.78, 0, TAU)
  c.stroke()
  rectangle(c, 0, 0, 36, 0.145, '#f3ece8')
  for (let i = 0; i < 2; i++) {
    c.rotate(Math.PI)
    c.strokeRect(-10.62, -28.5, 21.24, 9.3)
    c.strokeRect(-5.44, -28.5, 10.88, 3.64)
    c.beginPath()
    c.arc(0, -21.66, 4.1, 0.66, 2.48)
    c.stroke()
    rectangle(c, 0, -21.46, 0.36, 0.36, '#eae4de')
  }
  c.restore()
}
function basketball(c, x, z) {
  c.save()
  c.translate(x, z)
  rectangle(c, 0, 0, 31.9, 19.5, '#296876')
  rectangle(c, 0, 0, 28, 15, '#517fb1')
  c.lineWidth = 0.132
  c.strokeStyle = '#fff2d0'
  c.strokeRect(-14, -7.5, 28, 15)
  c.beginPath()
  c.arc(0, 0, 1.8, 0, TAU)
  c.stroke()
  rectangle(c, 0, 0, 0.13, 15, '#fff2d1')
  for (let i = 0; i < 2; i++) {
    c.rotate(Math.PI)
    rectangle(c, -11.08, 0, 5.76, 4.86, '#ca6945')
    c.strokeRect(-14, -2.43, 5.76, 4.86)
    c.beginPath()
    c.arc(-8.24, 0, 1.8, 0, TAU)
    c.stroke()
    c.beginPath()
    c.moveTo(-14, -6.66)
    c.arc(-12.4, 0, 6.75, -1.42, 1.42)
    c.lineTo(-14, 6.66)
    c.stroke()
  }
  c.restore()
}
export const courts = [
  [88, -132],
  [122, -132],
  [88, -158],
  [122, -158],
  [88, -184],
  [122, -184],
]
const vertexShader = `
  uniform mat4 uTransform;
  varying vec4 mirrorCoord; varying vec3 wp;
  void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    wp=p.xyz;mirrorCoord=uTransform*p;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`
// Luminance and channel signatures of the painted field encode the
// different surface types. The water is a reserved saturated cyan.
const fragmentShader = `
  uniform sampler2D uBase,uLight,uDetail,uReflect;
  uniform float uMirror,uTime,uWeather;
  varying vec3 wp; varying vec4 mirrorCoord;
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
  }
  void main(){
    vec2 p=wp.xz, uv=vec2(.5+p.x/400.,1.-(p.y+255.)/480.);
    vec3 base=texture2D(uBase,uv).rgb;
    vec3 light=texture2D(uLight,uv).rgb;
    vec3 ray=cameraPosition-wp;float dist=length(ray);ray/=max(.01,dist);
    float pond=step(base.r,.02)*step(.59,base.b);
    float grass=(1.-step(base.g,max(base.r,base.b)*1.3))*(1.-pond);
    float paving=step(.225,base.r)*step(abs(base.r-base.g),.109)*(1.-grass);
    float grit=texture2D(uDetail,p*.23).r;
    float fine=texture2D(uDetail,p*.97).r;
    float cloud=noise(p*.36)*.6+noise(p*1.02)*.25+noise(p*3.8)*.15;
    float wet=smoothstep(.47,.71,cloud)*uWeather;
    vec2 bump=vec2(grit-.083,fine-.083);
    vec2 wave=vec2(.0);
    if(pond>.01){
      wave=vec2(noise(p*vec2(.75,3.6)+vec2(-.38,.3)*uTime),noise(p*vec2(.58,7.1)-vec2(.19,.34)*uTime))-.5;
      wave.y+=.12*sin(dot(p,vec2(.89,18.1))+uTime*2.6);
      base=vec3(.031,.125,.148);
    }
    vec2 cell=p*vec2(1.6,2.35);
    cell.x+=.5*step(.5,fract(cell.y*.5));
    vec2 d=abs(fract(cell-.5)-.5)/max(fwidth(cell),vec2(.001));
    float seam=(1.-min(min(d.x,d.y),1.))*(1.-smoothstep(10.,28.,dist));
    vec3 pigment=base*(.928+.76*grit+.32*fine);
    pigment*=1.+grass*(.35*cloud-.26+grit*.82+1.05*fine);
    pigment*=1.+paving*((hash(floor(cell))-.5)*.19-.43*seam);
    vec3 color=pigment*(light*1.64+vec3(.072,.073,.105));
    color+=max(vec3(0.),light-.34)*.37;
    float fres=pow(1.-max(ray.y,.0),3.);
    vec2 st=mirrorCoord.xy/max(mirrorCoord.w,.001)*.5+.5;
    st+=mix((bump*(.044-wet*.04)+.001*vec2(cloud,.1))/(1.+dist*.036),wave*vec2(.009,.036),pond);
    vec2 blur=vec2(.004,.018)*(1.-wet*.9)*(1.-pond);
    st=clamp(st,vec2(.003),vec2(.997));
    vec3 ref=vec3(.35,.302,.34);
    if(uMirror>.5){
      ref=.5*texture2D(uReflect,st).rgb+.25*(texture2D(uReflect,st-blur).rgb+texture2D(uReflect,st+blur).rgb);
    }else{
      ref=vec3(.27,.227,.32)+.41*light+.1*wave.x;
    }
    float gloss=(.045+.115*wet+.21*fres)*(.48+uWeather*.52)*(1.-grass*.89);
    color=mix(color,ref,mix(gloss,.48+.25*fres+.12*wave.y,pond));
    color+=pond*.105*smoothstep(.21,.58,wave.y)*vec3(1.,.84,.59);
    color=mix(color,vec3(.365,.344,.453),smoothstep(138.,390.,dist));
    gl_FragColor=vec4(color,1.);
  }`
export class CampusGround {
  constructor() {
    const next = random(9582)
    const c = (this.c = canvas(8 * W, 8 * H))
    c.scale(8, 8)
    c.translate(W / 2, top)
    rectangle(c, 0, -15, W, H, '#507147')
    for (let i = 0; i < 8000; i++)
      rectangle(
        c,
        next(-200, 200),
        next(-255, 225),
        next(0.6, 2.4),
        next(0.07, 0.19),
        i % 2 ? '#3c6639' : '#637d53'
      )
    this.slab(-1, 66, 102, 80)
    this.slab(-109, 55, 67, 93, '#75926a')
    this.slab(103, 57, 69, 93)
    this.slab(0, 149, 278, 52)
    this.slab(0, 193, 78, 26)
    this.slab(0, -151, 105, 87)
    this.slab(-107, -148, 75, 88)
    this.slab(107, -149, 76, 96, '#a69e92')
    this.slab(106, -41, 74, 75)
    this.slab(0, -224, 277, 20)
    for (let side of [-1, 1]) {
      this.slab(22 * side, 90, 23, 22, '#547b4d')
      this.slab(22 * side, 89.7, 23, 1.83)
      this.slab(33 * side, 90, 4, 23)
      this.slab(37 * side, 32, 12, 47)
      this.slab(15 * side, -32, 5.8, 78)
      this.slab(54 * side, 85, 40, 7)
      this.slab(35 * side, -125, 40, 7)
    }
    this.slab(0, 0, 10, 209)
    this.slab(0, -46, 125, 7.4)
    this.slab(0, -8, 124, 6)
    this.slab(0, -77, 124, 6)
    this.slab(-129, -41, 104, 1.5)
    for (const roadData of maps.campus.roads) road(c, roadData, next)
    for (let x of [-151, -63, 63, 151]) {
      const inner = Math.abs(x) < 100
      intersection(c, x, 112, 1, !inner, x !== -151, x !== 151)
      intersection(c, x, 3, inner, 1, x !== -151, x !== 151)
      intersection(c, x, -93, 1, inner, x !== -151, x !== 151)
      intersection(c, x, -205, 0, 1, x !== -151, x !== 151)
    }
    intersection(c, 151, 179, 1, 0, 1, 0)
    intersection(c, -151, 179, 1, 0, 0, 1)
    for (const [x, z] of [
      [-8, 112],
      [38, 112],
      [0, -93],
      [-109, 112],
      [0, 179],
    ])
      cross(c, x, z, -P, 12.65)
    for (let s of [-1, 1]) cross(c, 63 * s, -46, 0, 12.65)
    for (const [x, z, a] of [
      [-29, 112, 0],
      [32, -93, Math.PI],
      [-63, -13, P],
      [63, -13, -P],
      [-82, -205, 0],
      [95, 179, Math.PI],
    ]) {
      c.save()
      c.translate(x, z)
      c.rotate(a)
      c.strokeStyle = '#ddd3ad'
      c.lineWidth = 0.15
      c.beginPath()
      c.arc(0, 3.28, 1.59, 0, TAU)
      c.stroke()
      c.fillStyle = '#e5ddc3'
      c.textAlign = 'center'
      c.font = 'bold 2px Arial'
      c.fillText('20', 0, 3.98)
      c.restore()
    }
    stadium(c)
    for (let p of courts) basketball(c, ...p)
    const l = (this.l = canvas(4 * W, 4 * H))
    l.scale(4, 4)
    l.translate(W / 2, top)
    rectangle(l, 0, -15, W, H, '#aaa5ae')
    for (let i = 0; i < 200; i++)
      this.shade(next(-200, 200), next(-255, 225), next(14, 42), next(15, 46), 0.073)
  }
  slab(x, z, w, d, col = '#bfb5a7') {
    rectangle(this.c, x, z, w, d, col)
  }
  glow(x, z, width, depth, color, strength = 1, a = 0) {
    const c = this.l
    c.save()
    c.translate(x, z)
    c.rotate(-a)
    c.scale(width, depth)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(0.4, color + '82')
    g.addColorStop(1, color + '00')
    c.fillStyle = g
    c.globalAlpha = Math.min(1, strength)
    c.globalCompositeOperation = 'lighter'
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  shade(x, z, width, depth, strength = 0.66, a = 0) {
    const c = this.l
    c.save()
    c.translate(x, z)
    c.rotate(-a)
    c.scale(width, depth)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, '#201a32')
    g.addColorStop(0.46, '#27233bb0')
    g.addColorStop(1, '#14153b00')
    c.globalAlpha = strength
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  shadow(x, z, w, d, h, a = 0) {
    const c = this.l
    c.save()
    c.translate(x, z)
    c.fillStyle = '#21223baa'
    c.shadowColor = '#161530'
    c.shadowBlur = Math.min(28, h * 3)
    c.rotate(-a)
    c.fillRect(-w / 2 - 0.29, -d / 2 - 0.29, w + 0.58, d + 0.58)
    c.shadowOffsetX = h * 0.92
    c.shadowOffsetY = h * 1.27
    c.shadowBlur = Math.min(34, h * 5)
    c.fillStyle = '#17142f92'
    c.fillRect(-w / 2, -d / 2, w, d)
    c.restore()
  }
  make(scene) {
    const uniforms = (this.uniforms = {})
    const vals = {
      uBase: canvasTexture(this.c),
      uLight: canvasTexture(this.l),
      uDetail: tex.asphalt || tex.clouds,
      uReflect: tex.clouds,
      uTime: 0,
      uTransform: new T.Matrix4(),
      uWeather: 1,
      uMirror: 0,
    }
    vals.uBase.anisotropy = 8
    for (const [key, value] of Object.entries(vals)) uniforms[key] = { value }
    const m = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader })
    this.ground = new T.Mesh(new T.PlaneGeometry(1040, 1040), m)
    this.ground.rotation.x = -P
    this.ground.userData.noProbe = true
    scene.add(this.ground)
    this.mirror = new T.PerspectiveCamera()
  }
  resize(...args) {
    return Avenue.prototype.resize.apply(this, args)
  }
  draw(...args) {
    return Avenue.prototype.draw.apply(this, args)
  }
}
