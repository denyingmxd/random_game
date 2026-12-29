import * as T from 'three'
import { Path, sin, cos, mix, max, abs, min, clamp, hypot } from './geo.js'
import { smoothHeading } from './journeys.js'

// Offsets are checked at both approach and departure for each modelled pier.
// Sample the channel normal over a long span to avoid jolts in bends.
function offsetLane(base, d, name, cut = 58) {
  const pts = [],
    n = Math.ceil((base.len - cut * 2) / 12.5)
  for (let i = 0; i <= n; i++) {
    const s = cut + ((base.len - 2 * cut) * i) / n
    const p = base.at(s),
      h = smoothHeading(base, s, 72)
    pts.push(p.x + d * cos(h), p.z + d * sin(h))
  }
  const path = new Path(pts)
  path.name = name
  return path
}
export function channels(paths) {
  const [yang, han, lake, ferry] = paths
  return [
    offsetLane(yang, 137, '长江东航道'),
    offsetLane(yang, -158, '长江西航道'),
    offsetLane(yang, 255, '长江客船'),
    offsetLane(han, 19, '汉江航道'),
    offsetLane(lake, 15, '东湖航道', 0),
    offsetLane(ferry, 32, '过江轮渡'),
    offsetLane(ferry, -32, '回程轮渡'),
  ]
}
const vert = `
varying vec2 v;
void main(){
 v=uv;
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);
}`
const frag = `
varying vec2 v;
uniform float clock,night;
void main(){
 float y=v.y;
 float x=abs(v.x-.5);
 float d=abs(x-.031-y*.411);
 float side=(1.-smoothstep(.004,.029+v.y*.04,d));
 float foam=(1.-smoothstep(.034,.053+y*.036,x))*(1.-smoothstep(.106,.65,y));
 float ripples=.74+.26*sin(178.*d+clock*3.41+cos(v.x*53.+y*13.5-clock*1.355)*2.2);
 float opacity=(side*.36+foam*.36)*ripples*(1.-smoothstep(.16,.96,y))*smoothstep(0.,.044,y);
 gl_FragColor=vec4(mix(vec3(.84,.92,.96),vec3(.24,.41,.57),night),opacity);
}`
export class Wakes {
  constructor(r) {
    const shape = new T.PlaneGeometry(1, 1)
    shape.rotateX(Math.PI / 2)
    shape.translate(0, 0, 0.5)
    const { clock, night } = r.u
    const m = new T.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { clock, night },
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    })
    this.o = new T.InstancedMesh(shape, m, 54)
    this.o.renderOrder = 19
    this.o.frustumCulled = false
    this.o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.o.count = 0
    this.o.name = '船舶尾波'
    this.tmp = new T.Matrix4()
    r.noShadow.push(this.o)
    r.scene.add(this.o)
  }
  start() {
    this.o.count = 0
  }
  add(x, z, yaw, k, big) {
    const s = sin(yaw),
      c = cos(yaw),
      l = k * (big ? 96 : 72),
      w = k * (big ? 57 : 46),
      d = k * (big ? 31 : 15)
    this.tmp.set(c * w, 0, -s * l, x - s * d, 0, 1, 0, 0.083, s * w, 0, c * l, z + c * d, 0, 0, 0, 1)
    this.o.setMatrixAt(this.o.count++, this.tmp)
  }
  finish() {
    this.o.visible = this.o.count > 0
    if (this.o.visible) this.o.instanceMatrix.needsUpdate = true
  }
}
