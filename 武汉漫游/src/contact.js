import * as T from 'three'
import { cos, sin, min, max, abs, clamp, level } from './geo.js'
const mat = new T.Matrix4()
const vertexShader = `
 varying vec2 p;
 void main(){
  p=uv*2.-1.;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`
const fragmentShader = `
 varying vec2 p;
 void main(){
   float a=1.-smoothstep(.23,1.,length(p));
   gl_FragColor=vec4(.058,.079,.081,a*.44);
 }`
export class Contact {
  constructor(r) {
    let quad = new T.PlaneGeometry(1, 1)
    quad.rotateX(-Math.PI / 2)
    const m = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
    this.obj = new T.InstancedMesh(quad, m, 746)
    this.obj.renderOrder = 20
    this.obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.obj.frustumCulled = false
    this.obj.name = '人车接地阴影'
    this.obj.count = 0
    r.scene.add(this.obj)
    r.noShadow.push(this.obj)
  }
  put(x, y, z, c, s, w, l, p = 0) {
    const obj = this.obj
    if (obj.count >= 746) return
    mat.set(c * w, 0, -s * l, x, 0, 1, -p * l, y + 0.032, s * w, 0, c * l, z, 0, 0, 0, 1)
    obj.setMatrixAt(obj.count++, mat)
  }
  update(p, life, traveller) {
    let obj = this.obj
    obj.count = 0
    if (traveller && p.mode < 2 && p.visible && !p.lookout) {
      const car = p.mode === 1,
        h = p.yaw
      this.put(p.x, p.y, p.z, cos(h), sin(h), car ? 3.52 : 1.21, car ? 6.85 : p.bike?2.71:1.09, car||p.bike ? p.pitch : 0)
      if (car) this.put(p.x, p.y, p.z, cos(h), sin(h), 2.95, 5.15, p.pitch)
    }
    const group = (set, w, l) => {
      const o = set.obj,
        a = o.instanceMatrix.array
      for (let i = 0; i < o.count; i++) {
        const j = i * 16,
          x = a[j + 12],
          y = a[j + 13],
          z = a[j + 14]
        if ((x - p.x) ** 2 + (z - p.z) ** 2 > 29500) continue
        this.put(x, y, z, a[j], a[j + 2], w, l, -a[j + 9])
      }
    }
    if (p.y < 200) {
      for (let h of life.people) group(h.body, 1.174, 1.116)
      for (let c of life.cars) group(c, 3.68, 6.493)
      for (let b of life.cyclists.bikes)group(b,1.21,2.59)
      for (let c of life.coaches) group(c, 4.512, 14.127)
    }
    obj.visible = obj.count > 0
    if (obj.visible) {
      obj.instanceMatrix.clearUpdateRanges()
      obj.instanceMatrix.addUpdateRange(0, 16 * obj.count)
      obj.instanceMatrix.needsUpdate = true
    }
  }
}
