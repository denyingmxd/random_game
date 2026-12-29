import {mooring} from './island.js'
import {terraceFloor} from './ling.js'
import { PI, cos, sin, abs, max, min, hypot, BASE, angle, level, clamp, mix } from './geo.js'
export const ferryPoints = [
  ['武汉关码头',343,-2972,2,1,1,63,38,2.258],
  ['中华路1号码头',-65,-444,1,1,0,81,45,-.948],
  ['晴川码头',-910,-839,1,1,8,54,29,2.00],
  ['粤汉码头', 1140, -4710, 2, 0],
  ['知音号码头', 1624, -5377, 3, 0],
  ['行吟阁码头',7807,-1841,0,0,11],
  ['磨山码头',10669,-649,0,0,12],
  ['武昌江滩', 2468, -3855, 1, 0],
  ['中华路2号码头',-141,-291,1,1,2,42,30,-1.062],
  ['中华路3号码头',-198,-165,1,0,null,33,28,-.83],
  ['集家嘴码头',-960,-1920,1,0],
  ['梅园码头',10338,298,0,0,5,26,19,-.576],
  ['湖光阁码头',9584,-2051,0,0,6,51,20,-2.881],
  ['楚风园码头',7987,-3292,0,0,12],
  ['晴川阁北栈桥',-810,-1015,1,0,null,50,29,2.034],
]
// These mapped approaches include gangways. Stop their street-level
// meshes at the landside forecourt, since docks() and onPier() already
// provide a sloping deck down to the floating pontoon.
export function shoreApproach(id,points) {
  if(id===1033376829)return [...points.slice(0,2),-20.5,-393,3.5,-394.5,13,-388]
  if(id===1033376828)return [-91,-263,...points.slice(4)]
  if(id===369319792)return [...points.slice(0,-2),268,-3011,282.5,-3021.5]
  return points
}
export function makePorts(g) {
  g.ports = ferryPoints.map(([name,a,b,type,main,partner=null,run,width,bearing], i) => {
    // The dock point is the water-side landing. Where the chart supplies
    // a gangway bearing, walk backwards from this point to the bank.
    const q=bearing==null?g.dock(a,b,true,1):{x:a-run*sin(bearing),z:b+run*cos(bearing),yaw:bearing},
      yaw = q.yaw,
      t = yaw + PI,
      s = sin(t),
      c = cos(t)
    const { x, z } = q
    const L=run??(type===0?19:32), W=width??(type===0?19:32)
    const point = (u, v) => ({ x: x + c * u - s * v, z: z + s * u + c * v, yaw })
    const local = (x1, z1) => ({ u: (x1 - x) * c + (z1 - z) * s, v: (z1 - z) * c - (x1 - x) * s })
    const height = (v) => mix(BASE + 0.216, 1.753, clamp((v - 1) / (L - 6.5), 0, 1))

    const port = {
      name,
      type,
      i,
      x,
      z,
      yaw,
      local,
      point,
      height,
      L,
      W,
      t,
      main,
      partner,
      boat: point(0, L + 19),
      dest: point(0, -15),
    }
    return port
  })
}
export function nearPort(g, x, z, limit = 54) {
  let best = null,
    d = limit
  for (let t of g.ports || []) {
    if(abs(x-t.x)>limit+t.L+t.W||abs(z-t.z)>limit+t.L+t.W)continue
    const { u, v } = t.local(x, z)
    const k=min(hypot(max(0,abs(u)-4.2),v-clamp(v,-2,t.L)),hypot(max(0,abs(u)-t.W),max(0,abs(v-t.L)-5.64)))
    if (k < d) {
      d = k
      best = { port: t, d: k, u, v }
    }
  }
  return best
}
export function onPier(g, x, z, r = 0.02) {
  if(x>9690&&x<9940&&z>-2180&&z<-1890){const h=mooring(g,x,z,r);if(h)return h}
  if(x>7160&&x<7390&&z>380&&z<566){const h=terraceFloor(g,x,z,r);if(h)return h}
  let t = nearPort(g, x, z, 55)
  if (t) {
    const { port: p, u, v } = t
    if (
      (v >= -7 - r && v <= p.L + r && abs(u) < 3.685 + r) ||
      (v >= p.L - 5.63 - r && v <= p.L + 5.63 + r && abs(u) <= p.W + r)
    ) {
      return { port: p, y: p.height(v) + 0.043, bridge: -1, wet: false, road: false }
    }
  }
  return null
}
