import {bundClear}from './hankou.js'
import {gardenClear}from './hanyang.js'
import {inField}from './field.js'
import {clearHalls}from './campus.js'
import {lawn} from './meiyuan.js'
import {clearCourt}from './college.js'
import {island,inSand,aerostat} from './island.js'
import {shoreZ} from './ling.js'
import * as T from 'three'
import { Batch } from './mesh.js'
import {
  PI,
  cos,
  sin,
  abs,
  max,
  min,
  clamp,
  floor,
  sqrt,
  round,
  noise,
  level,
  BASE,
  project,
} from './geo.js'
function shadeField(r, g) {
  const w = 4096,
    h = 3072,
    shade = new Uint8Array(w * h)
  // Soft occlusion for terrain beyond the near directional shadow map.
  const [x, z, X, Z] = g.bounds,
    dx = w / (X - x),
    dz = h / (Z - z)
  const dark = (a, b, amt) => {
    const i = round((a - x) * dx),
      j = round((b - z) * dz),
      p = j * w + i
    if (i <= 1 || j <= 1 || i >= w - 2 || j >= h - 2) return
    shade[p] = min(201, shade[p] + amt)
  }
  for (let b of [...g.build, ...g.objects]) {
    let pts = b.p
    const d = min(155, 80 + b.h * 0.96)
    for (let i = b.start, j = pts.length - 2; i < pts.length; j = i, i += 2) {
      const u = pts[j],
        v = pts[j + 1],
        a = pts[i] - u,
        c = pts[i + 1] - v,
        len = sqrt(a * a + c * c)
      if (len < 1.5) continue
      for (let t = 0; t < len; t += 5.7) dark(u + (a * t) / len, v + (c * t) / len, d)
    }
  }
  const publish = () => {
    const tex = new T.DataTexture(shade, w, h, T.RedFormat, T.UnsignedByteType)
    tex.magFilter = T.LinearFilter
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.generateMipmaps = true
    tex.needsUpdate = true
    r.u.occlusion = { value: tex }
  }
  return { dark, publish }
}
// Keep the pedestrian corridor and the sight-lines from the chosen
// gate and plaza viewpoints free of procedural trunks.
const paths = new Set([98845192, 1497401687, 853597185, 645296910, 635793281, 1175591014, 1123508069])
import{inBayi,inHanlin}from './square.js'
import{inParking}from './parking-layout.js'
function keepClear(g, x, z) {
  if(inParking(g,x,z))return true
  if(x>9847&&x<9887&&z>4649&&z<4679&&abs(x-9851.4+(z-4673)*1.543)<11)return true
  if(x>9847&&x<10043&&z>4515&&z<4711&&Math.hypot(x-9944.2,z-4613.07)<89.5)return true
  if(x>9286&&x<9328&&z>-2433&&z<-2396&&abs(x-9286-(z+2431)*1.11)<9.2)return true
  if(x>200&&x<254&&z>-3199&&z<-3138&&abs(z+3170-(x-194)*.441)<9.3)return true
  if(x>-1060&&x<-1040&&z>-961&&z<-917)return true
  if(inHanlin(x,z)||inBayi(x,z))return true
  if(lawn(x,z)||bundClear(x,z)||gardenClear(x,z)||clearHalls(x,z)||clearCourt(x,z)||inField(g,x,z,1.97))return true
  if(island(x,z)&&(inSand(g,x,z)||Math.hypot(x-aerostat.x,z-aerostat.z)<18.41))return true
  if(x>7181&&x<7370&&z>427&&z<552&&z-shoreZ(g,x)<10.67)return true
  if(x>642&&x<712&&z>-23&&z<101)return true
  if(x>650&&x<704&&z>84&&z<239&&abs(x-676)<16.5)return true
  // A shallow slice through a tree crown can otherwise show up on the track.
  if(g.railGrid?.point(x,z).some(q=>Math.hypot(q.x-x,q.z-z)<(q.w>17?12:7.21)))return true
  if (x > 5986 && x < 6048 && z > 1574 && z < 1632) {
    if (project(x, z, 6000, 1598, 6029, 1574).d < 4.8 || project(x, z, 6007, 1618, 6016, 1586).d < 4.7)
      return true
  }
  if (x > 9020 && x < 9288 && z > 6656 && z < 6750 && abs(z - 6703) < 13) return true
  if (x > 3580 && x < 3680 && z > 4260 && z < 4327 && project(x, z, 3621, 4302, 3631, 4269).d < 13)
    return true
  if (x < 3700 || x > 9460 || z < 4820 || z > 8900) return false
  for (const a of g.rg.point(x, z)) {
    if (!paths.has(a.r.sid)) continue
    if (project(x, z, a.x, a.z, a.X, a.Z).d < a.r.w * 0.5 + 1.97) return true
  }
  return false
}
export function groves(r, g, words) {
  const tile = 512,
    n = words[0]
  const b = new Batch(),
    shade = shadeField(r, g)
  for (let i = 0; i < 2; i++) {
    let t = i * PI * 0.5,
      a = 0.5 * cos(t),
      d = 0.5 * sin(t)
    // The material number 61 is expanded to an atlas half in the vertex shader.
    b.face([-a, 0, -d], [a, 0, d], [a, 1, d], [-a, 1, -d], 0xffffff, 61)
  }
  const base = b.geo()
  let off = 1
  g.forests = new Map()
  g.treeCount = 0
  for (let t = 0; t < n; t++) {
    let id = words[off++],
      count = words[off++]
    const x = (floor(id / 128) - 64) * tile,
      z = ((id % 128) - 64) * tile
    const a = new Float32Array(count * 4)
    let i = 0,
      j = 0
    let kept = 0
    for (let k = 0; k < count; k++) {
      let q = words[off++],
        u = x + (q & 2047) * 0.25,
        v = z + ((q >>> 11) & 2047) * 0.25,
        H = ((q >>> 22) & 255) / 12,
        type = q >>> 30
      if (keepClear(g, u, v)) continue
      kept++
      const y = level(u, v)
      a[i++] = u
      a[i++] = y
      a[i++] = v
      a[i++] = H + 24 * type
      shade.dark(u, v, H * 8.6)
    }
    if (!kept) continue
    g.treeCount += count = kept
    // Interleave the survey strata. Distant shores can use the first sixth
    // of each buffer without reuploading, duplicating geometry or moving trees.
    const shore=g.wg.query(x+256,z+256,368).some(e=>e.big)
    if(shore)for(let k=0;k<Math.floor(count/6);k++){
      for(let h=0;h<4;h++){
        const j=k*4+h,m=(k*6+3)*4+h,tmp=a[m]
        a[m]=a[j];a[j]=tmp
      }
    }
    const geo = new T.InstancedBufferGeometry()
    geo.index = base.index
    for (let [key, attrib] of Object.entries(base.attributes)) geo.setAttribute(key, attrib)
    geo.setAttribute('grove', new T.InstancedBufferAttribute(a, 4))
    geo.instanceCount = count
    geo.boundingSphere = new T.Sphere(new T.Vector3(x + tile / 2, 35, z + tile / 2), 371)
    const mesh = new T.Mesh(geo, r.mat)
    mesh.name = '行道树与山林'
    mesh.renderOrder = 2
    r.scene.add(mesh)
    r.limit(mesh, shore?5010:2180)
    mesh.vegetation = shore?count:0
    g.forests.set(id, { a: a.subarray(0, kept * 4), x, z, count, mesh })
  }
  shade.publish()
  r.u.groveFar = { value: 2100 }
  r.mat.defaultAttributeValues.grove = [0, 0, 0, 0]
  r.shMat.defaultAttributeValues.grove = [0, 0, 0, 0]
}
export function nearTrees(g, x, z, radius, fn) {
  for (let i = floor((x - radius) / 512); i <= floor((x + radius) / 512); i++)
    for (let j = floor((z - radius) / 512); j <= floor((z + radius) / 512); j++) {
      const group = g.forests.get((i + 64) * 128 + j + 64)
      if (!group) continue
      let a = group.a
      for (let k = 0; k < a.length; k += 4) {
        const u = a[k],
          v = a[k + 2]
        if (abs(u - x) > radius || abs(v - z) > radius) continue
        fn(u, v, a[k + 1], a[k + 3] % 24, floor(a[k + 3] / 24))
      }
    }
}
