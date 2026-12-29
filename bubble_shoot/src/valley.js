// 枫灯山谷 · A riverside training court at dusk. All the buildings,
// foliage and moving lanterns use the same low-poly palette as the toys.
import {
  T,
  PI,
  TAU,
  group,
  box,
  cyl,
  tube,
  rod,
  tor,
  ball,
  curve,
  custom,
  star,
  fuse,
  lights,
  canvasTex,
  rng,
} from './art.js'
import { current, BX, BZ, terrain } from './layout.js'
import { addStations } from './island.js'

const both = [-1, 1]
const vermilion = 0xe83430,
  wood = 0xa73531,
  plum = 0x622b41,
  darkest = 0x361e43,
  cream = 0xffebbb,
  gold = 0xffb427,
  tile = 0x2e4270,
  trim = 0x2a8590
const leafColors = [0xff5231, 0xf5303c, 0xff8a11, 0xf5c426, 0xff7967]

function dusk(scene, rnd, updates) {
  const shader = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 world;
      void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 world;
      void main(){
        vec3 d=normalize(world);
        float h = max(0.,d.y);
        vec3 col = mix(vec3(1.,.828,.525),vec3(1.,.505,.521),smoothstep(.03,.31,h));
        col = mix(col, vec3(.593,.334,.743),smoothstep(.23,.64,h));
        col = mix(col,vec3(.174,.184,.498),smoothstep(.54,.94,h));
        vec3 sun=normalize(vec3(.197,.301,-1.));
        float dist=distance(d,sun);
        col += vec3(.17,.22,.015)*exp(-max(0.,dist-.078)*6.);
        col=mix(col,vec3(1.,.984,.771),1.-smoothstep(.092,.094,dist));
        col+=vec3(.1,.056,.014)*exp(-abs(dist-.112)*510.);
        gl_FragColor=vec4(col,1.);
      }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(182, 48, 24), shader)
  sky.renderOrder = -9
  scene.add(sky)
  const water = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec3 world;
      void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: `varying vec3 world;
    uniform float time;
    void main(){
      vec2 p=world.xz;
      float wave=sin(.63*p.x+time)+.37*cos(p.x*2.1-time*.5);
      float d=sin(6.5*p.y+time*1.27+wave)*cos(1.76*p.y+.24*p.x-time*.74);
      float a=smoothstep(.57,.96,d);
      vec3 c=mix(vec3(.113,.674,.712),vec3(.488,.889,.822),a);
      c=mix(c,vec3(1.,.71,.526),.66*smoothstep(29.,73.,length(p)));
      c+=vec3(.47,.22,.16)*exp(-.115*abs(p.x+.2*p.y+wave))*smoothstep(0.,17.,-p.y);
      gl_FragColor=vec4(c,1.);
    }`,
  })
  const river = new T.Mesh(new T.PlaneGeometry(204, 204), water)
  river.position.y = -2.6
  river.rotation.x = -PI / 2
  scene.add(river)
  const clouds = group(scene)
  for (let i = 0; i < 26; i++) {
    const a = (TAU * i) / 26 + rnd() * 0.134,
      dist = 74 + rnd() * 19
    const base = group(clouds, Math.sin(a) * dist, 13 + rnd() * 27, Math.cos(a) * dist)
    base.rotation.y = a
    const size = 0.7 + rnd() * 1.04
    base.scale.setScalar(size)
    ball(base, 0xffd2ac, 0, 0, 0, 8.6, 0.51, 2.4, 11)
    for (let j = 0; j < 4; j++)
      ball(
        base,
        j % 2 ? 0xffc09d : 0xffe2b9,
        (j - 1.5) * 2.72,
        0.12 + rnd() * 0.75,
        0,
        1.64 + rnd() * 1.99,
        0.73 + rnd() * 1.63,
        1.33,
        10
      )
    ball(base, 0xffc196, 8, -1.17, -1, 4.32, 0.194, 1.56, 8)
  }
  for (let i = 0; i < 170; i++) {
    const a = rnd() * TAU,
      dist = 60 + rnd() * 18
    ball(
      clouds,
      0xfff3be,
      dist * Math.cos(a),
      29 + 60 * rnd(),
      dist * Math.sin(a),
      0.039 + 0.074 * rnd(),
      0.119,
      0.116,
      6
    )
  }
  fuse(clouds, 'flat', false, false)
  clouds.children[0].material = clouds.children[0].material.clone()
  clouds.children[0].material.fog = false
  updates.push((t) => {
    water.uniforms.time.value = t
    clouds.rotation.y = 0.0048 * t
  })
}

// Raised, gold-lined eaves. Use an octagonal profile per tier with a
// continuous sweep at the corners and ridge ribs following the curve.
function eave(g, x, y, z, w, d, h, peak = false) {
  const a = group(g, x, y, z)
  for (const s of both)
    for (const lateral of [false, true]) {
      const side = group(a)
      side.rotation.y = (s < 0 ? PI : 0) + (lateral ? PI / 2 : 0)
      const across = lateral ? d : w,
        along = lateral ? w : d
      function pos(u, v) {
        const b = 1 - 0.74 * v
        return [
          u * across * b,
          h * (0.66 * v * v + 0.34 * v) + 0.188 * h * (1 - v) * Math.pow(u, 4),
          along * b,
        ]
      }
      const n = 12,
        m = 5,
        coords = [],
        indices = []
      for (let k = 0; k <= m; k++)
        for (let i = 0; i <= n; i++) {
          const u = (i * 2) / n - 1,
            v = k / m
          const index = k * (n + 1) + i
          coords.push(...pos(u, v))
          if (i < n && k < m)
            indices.push(index, index + 1, index + n + 1, index + 1, index + n + 2, index + n + 1)
          if (k < m && i % 2 === 0)
            rod(
              side,
              i === 0 ? gold : trim,
              pos(u, v),
              pos(u, (k + 1) / m),
              i === 0 ? 0.093 : 0.05,
              i === 0 ? 0.093 : 0.044,
              6
            )
          if (k === 0 && i < n) {
            const aa = pos(u, 0),
              bb = pos(u + 2 / n, 0)
            rod(side, 0xffbd35, aa, bb, 0.095, 0.095, 6)
            aa[1] -= 0.132
            bb[1] -= 0.132
            rod(side, plum, aa, bb, 0.117, 0.117, 6)
          }
        }
      custom(side, tile, coords, indices)
      const tip = pos(-1, 0)
      rod(side, gold, tip, [tip[0] - 0.28, tip[1] + 0.485, tip[2] + 0.27], 0.168, 0.021, 7)
    }
  box(a, plum, 0, -0.108, 0, w * 1.82, 0.352, d * 1.826)
  box(a, vermilion, 0, -0.358, 0, w * 1.64, 0.193, d * 1.64)
  box(a, tile, 0, h * 0.98, 0, w * 0.52, 0.192, d * 0.52)
  if (peak) {
    box(a, gold, 0, h + 0.123, 0, w * 0.59, 0.132, d * 0.59)
    cyl(a, plum, 0, h + 0.56, 0, 0.22, 0.48, 0.76, 8)
    ball(a, gold, 0, h + 0.93, 0, 0.336, 0.421, 0.336, 10)
    cyl(a, gold, 0, h + 1.64, 0, 0.013, 0.133, 1.11, 9)
  }
}
function lantern(g, lit, x, y, z, r = 1, small = false) {
  // The lit paper and the lacquer caps are separate batches.
  ball(lit, 0xff5336, x, y, z, 0.67 * r, 0.771 * r, 0.67 * r, small ? 8 : 12)
  cyl(lit, 0xffb642, x, y, z, 0.682 * r, 0.682 * r, 0.234 * r, small ? 8 : 12)
  for (const s of both) {
    cyl(g, plum, x, y + 0.743 * r * s, z, 0.357 * r, 0.36 * r, 0.123 * r, 9)
    cyl(lit, gold, x, y + 0.664 * r * s, z, 0.397 * r, 0.397 * r, 0.064 * r, 9)
    if (!small) tor(g, 0xf78418, x, y + s * 0.349 * r, z, 0.592 * r, 0.028 * r, true, 12, 4)
  }
  cyl(g, 0xffac24, x, y - 1.115 * r, z, 0.041 * r, 0.114 * r, 0.684 * r, 7)
}
function pagoda(g, lit, x, z, scale, yaw, tiers) {
  const a = group(g, x, -0.069, z),
    glow = group(lit, x, -0.069, z)
  for (const v of [a, glow]) {
    v.rotation.y = yaw
    v.scale.setScalar(scale)
  }
  box(a, 0x6a6788, 0, -1.2, 0, 11.57, 3.6, 11.57)
  for (let i = 0; i < tiers; i++) {
    const y = 0.47 + i * 3.54,
      w = 4.46 - i * 0.449
    box(a, wood, 0, y + 1.52, 0, w * 1.61, 3.11, w * 1.61)
    box(a, darkest, 0, y + 0.1, 0, w * 1.973, 0.261, w * 1.973)
    for (let j = 0; j < 4; j++) {
      const panel = group(a),
        shine = group(glow)
      shine.rotation.y = panel.rotation.y = (j * PI) / 2
      box(shine, 0xffbc49, 0, y + 1.612, w * 0.816, w * 1.42, 1.863, 0.097)
      for (let k = -3; k <= 3; k++) {
        box(panel, wood, k * w * 0.226, y + 1.654, w * 0.84, 0.102, 2.19, 0.113)
        if (k % 3 === 0) cyl(panel, vermilion, k * w * 0.248, y + 1.55, w * 0.859, 0.157, 0.205, 2.97, 8)
      }
      for (const offset of [-0.57, 0.54])
        box(panel, plum, 0, y + 1.56 + offset, w * 0.844, w * 1.476, 0.089, 0.189)
      box(panel, gold, 0, y + 0.399, w * 0.882, w * 1.83, 0.074, 0.157)
      lantern(panel, shine, w * 1.047, y + 2.35, w * 1.041, 0.496, true)
    }
    eave(a, 0, y + 3.22, 0, w * 1.237, w * 1.237, i === tiers - 1 ? 2.89 : 1.87, i === tiers - 1)
  }
}

function maple(g, x, y, z, s, rnd, index) {
  const a = group(g, x, y, z)
  a.scale.setScalar(s)
  a.rotation.y = rnd() * TAU
  cyl(a, 0x643146, 0, 1.42, 0, 0.28, 0.459, 3.28, 8)
  for (let k = 0; k < 5; k++) {
    const t = k * 1.742,
      xx = 1.48 * Math.sin(t),
      zz = 1.48 * Math.cos(t),
      h = 3.62 + k * 0.318
    rod(a, 0x763247, [0, 1.62 + k * 0.145, 0], [xx, h, zz], 0.198, 0.127, 7)
    const c = leafColors[(index + Number(k % 3 === 1)) % leafColors.length]
    ball(a, c, xx, h, zz, 1.797 + rnd() * 0.36, 1.18 + rnd() * 0.46, 1.812, 9)
    ball(a, c, xx * 1.418, h - 0.39, zz * 1.418, 1.184, 0.826, 1.06, 8)
  }
  ball(a, leafColors[index], 0, 5.383, 0, 2.16, 1.751, 2.097, 10)
}

function court() {
  return canvasTex(BX * 96, BZ * 96, (c, w, h) => {
    const rnd = rng(8531)
    c.fillStyle = '#72a9ac'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    c.scale(48, 48)
    c.lineCap = 'round'
    c.lineJoin = 'round'
    for (let ix = -BX; ix < BX; ix += 4)
      for (let iz = -BZ; iz < BZ; iz += 2) {
        c.fillStyle = ['#a5dfd2', '#b6e5d2', '#aae1d4', '#b4e8d4'][(4 * rnd()) | 0]
        c.beginPath()
        c.roundRect(ix + 0.027, iz + 0.027, 3.948, 1.947, 0.151)
        c.fill()
        c.strokeStyle = '#d5f5df'
        c.lineWidth = 0.042
        c.beginPath()
        c.moveTo(ix + 0.09, iz + 1.78)
        c.lineTo(ix + 0.09, iz + 0.227)
        c.quadraticCurveTo(ix + 0.09, iz + 0.093, ix + 0.167, iz + 0.093)
        c.lineTo(ix + 3.72, iz + 0.093)
        c.stroke()
      }
    function disk(x, z, r, color, line = 0) {
      c.beginPath()
      c.arc(x, z, r, 0, TAU)
      c.strokeStyle = c.fillStyle = color
      if (line) {
        c.lineWidth = line
        c.stroke()
      } else c.fill()
    }
    function frame(margin, color, width) {
      c.strokeStyle = color
      c.lineWidth = width
      c.beginPath()
      c.roundRect(-BX + margin, -BZ + margin, w / 48 - 2 * margin, h / 48 - 2 * margin, 2)
      c.stroke()
    }
    frame(0.47, '#346978', 0.94)
    frame(0.73, '#ffc55c', 0.132)
    frame(1.38, '#fff1b0', 0.18)
    frame(1.17, '#5db6b1', 0.094)
    // Quarter-circle ripples, a ring of eight cloud motifs and twin koi.
    for (const r of [15.4, 15.96, 16.23]) disk(0, 0, r, '#fffcce9c', 0.13)
    for (let j = 0; j < 4; j++) {
      c.rotate(PI / 2)
      for (const s of both)
        for (let i = 0; i < 6; i++) {
          c.lineWidth = 0.089
          c.strokeStyle = '#ffffce9e'
          c.beginPath()
          c.arc(6.33 * s, 5.88, 3.74 + i * 0.345, 0.11, PI * 0.62)
          c.stroke()
        }
    }
    disk(0, 0, 5.85, '#267887')
    disk(0, 0, 5.69, '#ffedab')
    disk(0, 0, 5.49, '#e57148')
    disk(0, 0, 5.35, '#ffbd56')
    disk(0, 0, 5.21, '#189b9d')
    disk(0, 0, 4.55, '#fcf2c7')
    disk(0, 0, 4.32, '#4cc6ba')
    for (let j = 0; j < 8; j++) {
      c.rotate(PI / 4)
      c.strokeStyle = '#ffecaa'
      c.lineWidth = 0.09
      c.beginPath()
      c.moveTo(-1.25, 4.74)
      c.lineTo(-0.282, 4.74)
      c.lineTo(-0.282, 5.011)
      c.lineTo(0.219, 5.011)
      c.lineTo(0.219, 4.74)
      c.lineTo(1.25, 4.74)
      c.stroke()
      disk(0, 3.98, 0.093, '#fff8cf')
    }
    for (const s of both) {
      const shade = s < 0 ? '#ff7136' : '#fff7d0'
      c.rotate(PI)
      c.fillStyle = shade
      c.beginPath()
      c.moveTo(0, 3.61)
      c.bezierCurveTo(-1.24, 2.43, 0.14, 1.21, 1.58, 1.056)
      c.bezierCurveTo(3.063, 0.881, 3.17, -0.743, 2.47, -1.88)
      c.bezierCurveTo(2.31, -2.19, 1.41, -2.62, 1.04, -3.22)
      c.quadraticCurveTo(2.142, -3.063, 2.722, -2.562)
      c.quadraticCurveTo(3.486, -2.26, 3.664, -1.34)
      c.quadraticCurveTo(3.26, -1.71, 2.93, -1.6)
      c.bezierCurveTo(4.28, 0.722, 2.42, 3.956, 0, 3.61)
      c.fill()
      disk(0.215, 2.374, 0.184, '#3a4b5b')
      disk(0.142, 2.343, 0.072, 'white')
      disk(-0.893, 3.08, 0.241, '#fffdca', 0.06)
      disk(-1.585, 3.31, 0.141, '#fffdca', 0.05)
    }
    for (let j = 0; j < 290; j++) {
      const x = (rnd() - 0.5) * BX * 2,
        z = (rnd() - 0.5) * BZ * 2
      if (Math.hypot(x, z) < 6) continue
      c.save()
      c.translate(x, z)
      c.rotate(rnd() * TAU)
      c.fillStyle = ['#ff73239c', '#ffcf53c0', '#ff5e3b91'][j % 3]
      c.beginPath()
      for (let k = 0; k < 12; k++) {
        const r = k % 2 ? 0.068 : 0.153
        c.lineTo(Math.sin((k * PI) / 6) * r, Math.cos((k * PI) / 6) * r)
      }
      c.fill()
      c.restore()
    }
    for (const [x, z] of current.pads) disk(x, z, 1.61, '#f7ffcc', 0.115)
    for (const [x, z] of current.springs) disk(x, z, 1.76, '#ffe6a5', 0.139)
  })
}

function screen(g, x, z, width, depth, h, c) {
  const a = group(g, x, 0, z),
    w = Math.max(width, depth),
    d = Math.min(width, depth)
  if (depth > width) a.rotation.y = PI / 2
  box(a, c, 0, h * 0.5, 0, w - 0.082, h - 0.066, d - 0.059, 0.135)
  box(a, plum, 0, 0.135, 0, w, 0.272, d, 0.063)
  box(a, 0xffc455, 0, 0.283, 0, w - 0.075, 0.088, d, 0.021)
  box(a, 0x266078, 0, h - 0.135, 0, w, 0.274, d, 0.079)
  box(a, 0x66d0c5, 0, h - 0.032, 0, w - 0.17, 0.104, d - 0.05, 0.046)
  for (const s of both) {
    box(a, wood, s * (w / 2 - 0.19), h * 0.5, 0, 0.316, h - 0.046, d + 0.022, 0.087)
    box(a, gold, s * (w / 2 - 0.19), h - 0.228, 0, 0.337, 0.129, d + 0.062, 0.028)
    const f = group(a, 0, h * 0.5, 0)
    f.rotation.y = s < 0 ? PI : 0
    const offset = d / 2 + 0.011
    box(f, cream, 0, 0, offset, 0.545, 0.545, 0.037, 0.012).rotation.z = PI / 4
    tube(f, 0xbd443c, 0, 0, offset + 0.033, 0.191, 0.049, 10)
    star(f, gold, 0, 0, offset + 0.059, 0.152)
    for (const side of both) {
      const L = (w - 1.83) / 2
      if (L > 0)
        for (const dy of [-0.117, 0.117])
          box(f, cream, side * (0.466 + L / 2), dy, offset - 0.017, L, 0.061, 0.039)
    }
  }
}

function drum(g, x, z, h, c) {
  cyl(g, c, x, h * 0.5, z, 0.746, 0.746, h, 16)
  for (const s of both) {
    const y = h * 0.5 + s * (h * 0.5 - 0.129)
    cyl(g, plum, x, y, z, 0.787, 0.787, 0.225, 16)
    tor(g, gold, x, y, z, 0.779, 0.034, true, 16, 5)
    for (let j = 0; j < 10; j++) {
      const a = (TAU * j) / 10
      ball(g, gold, x + 0.771 * Math.sin(a), y, z + 0.771 * Math.cos(a), 0.071, 0.071, 0.071, 6)
    }
  }
  cyl(g, cream, x, h + 0.005, z, 0.761, 0.761, 0.045, 16)
  tor(g, vermilion, x, h + 0.027, z, 0.47, 0.034, true, 16, 5)
  const emblem = star(g, vermilion, x, h + 0.042, z, 0.361)
  emblem.rotation.x = -PI / 2
}
function ramp(g, s, j) {
  const a = group(g, (BX - 3) * s, 1, 9 * j)
  a.rotation.x = j * Math.atan(1 / 3)
  box(a, wood, 0, -0.311, 0, 6, 0.602, 6.324)
  for (let i = -5; i <= 5; i++)
    box(a, i % 2 ? 0xda6447 : 0xfc9563, 0, -0.023, i * 0.574, 5.91, 0.101, 0.548, 0.038)
  for (const k of both) {
    box(a, gold, k * 2.724, 0.023, 0, 0.188, 0.068, 6.29)
    for (let i = -1; i <= 1; i++)
      box(a, cream, k * 0.612, 0.069, i * 1.548, 0.208, 0.044, 1.689).rotation.y = k * j * 0.981
  }
}

function falls(g, lit, scene, x, z, turn, w, h, rnd, updates) {
  const cliff = group(g, x, -2.62, z),
    foam = group(lit, x, -2.62, z),
    flow = group(scene, x, -2.62, z)
  for (const a of [cliff, foam, flow]) a.rotation.y = turn
  for (let i = -4; i <= 4; i++) {
    const top = h + Math.max(0, Math.abs(i) - 1) * (1.94 + 1.73 * rnd())
    const zz = i % 2 === 0 ? 0 : -1.97
    const xx = i * w * 0.486
    cyl(
      cliff,
      [0x776487, 0x4d607f, 0x77619a][(i + 6) % 3],
      xx,
      top / 2 - 1,
      zz,
      w * 0.448,
      w * 0.56,
      top + 2,
      8
    )
    cyl(cliff, 0x479796, xx, top, zz, w * 0.459, w * 0.444, 0.81, 8)
    if (Math.abs(i) >= 2) maple(cliff, xx, top + 0.353, zz, 0.721 + rnd() * 0.384, rnd, (i + 6) % 4)
  }
  const streaks = [],
    sample = new T.Object3D()
  const sheets = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 52)
  flow.add(sheets)
  sheets.frustumCulled = false
  for (let i = -6; i <= 6; i++) {
    const xx = (i * w) / 12,
      zz = w * 0.619 + 0.224 * Math.sin(i * 3.6)
    box(foam, i % 2 ? 0x81eff6 : 0x3dd8ea, xx, h / 2, zz, w * 0.086, h + 0.271, 1.237)
    ball(foam, 0xc4fffc, xx, h, zz, w * 0.074, 0.611, 0.654, 8)
    ball(foam, 0xb0f8ee, xx, 0.264, zz + 1.76, 1.334, 1.251 + rnd(), 1.865, 8)
    for (let j = 0; j < 4; j++) {
      sheets.setColorAt(streaks.length, new T.Color(j % 2 ? 0xfffcde : 0xb3fdf7))
      streaks.push([
        xx + (0.49 - rnd()) * 0.37,
        zz + 0.625,
        0.049 + rnd() * 0.17,
        0.53 + rnd() * 1.971,
        rnd(),
      ])
    }
  }
  updates.push((t) => {
    streaks.forEach(([x, z, w, len, seed], i) => {
      sample.position.set(x, h * (1 - ((seed + t * 0.49) % 1)), z)
      sample.scale.set(w, len, 0.082)
      sample.updateMatrix()
      sheets.setMatrixAt(i, sample.matrix)
    })
    sheets.instanceMatrix.needsUpdate = true
  })
  const mist = group(scene, x, -2.62, z)
  mist.rotation.y = turn
  for (let i = 0; i < 34; i++)
    ball(
      mist,
      0xffffff,
      (rnd() - 0.5) * w * 1.26,
      rnd() * 2.47,
      w * 0.623 + 2 + rnd() * 0.8,
      0.332 + rnd() * 0.37,
      0.472 + rnd() * 0.46,
      0.63,
      7
    )
  fuse(mist, 'flat', false, false)
  updates.push((t) => {
    mist.position.y = -2.42 + Math.sin(t * 4.3) * 0.28
  })
}

function bridge(g, lit, x, z, angle, size = 1) {
  const a = group(g, x, -0.22, z),
    b = group(lit, x, -0.22, z)
  for (const t of [a, b]) {
    t.scale.setScalar(size)
    t.rotation.y = angle
  }
  const height = (i) => 3.47 - 0.026 * i * i
  for (let i = -12; i <= 12; i++) {
    const y = height(i)
    box(a, wood, i, y - 0.327, 0, 1.197, 0.69, 3.85).rotation.z = Math.atan(-i * 0.052)
    if (i % 2 === 0) {
      for (const s of both) {
        cyl(a, vermilion, i, y + 0.68, s * 1.79, 0.139, 0.184, 2.411, 8)
        ball(b, gold, i, y + 1.96, s * 1.79, 0.214, 0.287, 0.214, 7)
        if (i < 12)
          for (const offset of [0.287, 1.59])
            rod(
              a,
              vermilion,
              [i, y + offset, s * 1.79],
              [i + 2, height(i + 2) + offset, s * 1.79],
              0.125,
              0.13,
              7
            )
      }
    }
    if (i % 6 === 0) {
      for (const s of both) cyl(a, plum, i, y / 2 - 1.957, 1.31 * s, 0.24, 0.337, y + 4, 8)
      lantern(a, b, i, y + 2.617, 1.79, 0.74)
    }
  }
}

function gatehouse(g, lit, x, z, turn) {
  const a = group(g, x, 0, z),
    b = group(lit, x, 0, z)
  a.rotation.y = b.rotation.y = turn
  for (const s of both) {
    const px = 4.61 * s
    cyl(a, vermilion, px, 3.192, 0, 0.421, 0.58, 11.381, 12)
    cyl(a, 0x6b607d, px, -0.814, 0, 0.926, 1.247, 3.916, 8)
    for (const y of [1.18, 5.91, 7.18, 8.23]) cyl(a, gold, px, y, 0, 0.62, 0.63, 0.241, 12)
    lantern(a, b, 6.424 * s, 5.14, 0, 1.382)
    cyl(a, plum, 6.424 * s, 6.944, 0, 0.039, 0.042, 1.737, 8)
  }
  box(a, vermilion, 0, 6.66, 0, 14.014, 0.49, 0.65)
  box(a, wood, 0, 8.104, 0, 14.445, 1.269, 1.134)
  eave(a, 0, 8.879, 0, 8.159, 2.436, 1.891)
  box(a, gold, 0, 7.427, 0.728, 3.283, 2.48, 0.257, 0.115)
  box(a, tile, 0, 7.427, 0.926, 2.94, 2.093, 0.164, 0.071)
  star(b, 0xffdb6c, 0, 7.427, 1.183, 0.87)
}
function fallingLeaves(scene, rnd, updates) {
  const geometry = new T.ShapeGeometry(
    new T.Shape(
      [
        [0, 1],
        [0.29, 0.49],
        [0.731, 0.66],
        [0.639, 0.19],
        [1, -0.04],
        [0.446, -0.297],
        [0.588, -0.626],
        [0.041, -0.449],
        [0, -1],
        [-0.083, -0.421],
        [-0.587, -0.62],
        [-0.49, -0.263],
        [-1, -0.04],
        [-0.641, 0.148],
        [-0.75, 0.66],
        [-0.34, 0.49],
      ].map(([x, y]) => new T.Vector2(x, y))
    )
  )
  const leaves = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }), 92)
  const bits = []
  const dummy = new T.Object3D()
  for (let i = 0; i < leaves.count; i++) {
    bits.push([rnd() * 64, rnd() * 22, rnd() * 59, 0.047 + rnd() * 0.089, 1.04 + 0.91 * rnd()])
    leaves.setColorAt(i, new T.Color(leafColors[i % leafColors.length]))
  }
  leaves.frustumCulled = false
  scene.add(leaves)
  updates.push((t) => {
    bits.forEach(([x, y, z, s, v], i) => {
      const a = t * v + i
      dummy.position.set(
        ((x + t * 1.94) % 64) - 32,
        21.83 - ((y + t * v) % 22),
        z - 29 + Math.sin(a * 0.71) * 1.112
      )
      dummy.rotation.set(0.633 + Math.cos(a * 0.813), Math.sin(a * 1.323), a)
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      leaves.setMatrixAt(i, dummy.matrix)
    })
    leaves.instanceMatrix.needsUpdate = true
  })
}

export function createValley(scene) {
  const rnd = rng(149558),
    updates = []
  scene.fog = new T.FogExp2(0xffb38a, 0.0123)
  const sun = lights(scene, true)
  sun.color.set(0xffdfc1)
  sun.position.set(21, 34, -32)
  const land = group(scene),
    outer = group(scene),
    props = group(scene),
    details = group(scene),
    lit = group(scene),
    pillars = group(details)
  dusk(scene, rnd, updates)
  const floor = new T.Mesh(new T.PlaneGeometry(BX * 2, BZ * 2), new T.MeshLambertMaterial({ map: court() }))
  floor.rotation.x = -PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  box(land, 0x7d5b6a, 0, -1.839, 0, BX * 2, 3.43, BZ * 2, 0.39)
  box(land, wood, 0, -0.468, 0, BX * 2 + 0.28, 0.813, BZ * 2 + 0.33, 0.184)
  box(land, gold, 0, -0.257, 0, BX * 2 + 0.364, 0.128, BZ * 2 + 0.423)
  for (const s of both) {
    const x = s * (BX - 3)
    box(land, wood, x, 0.958, 0, 6, 1.912, 12, 0.117)
    box(land, gold, x, 1.62, 0, 6.047, 0.118, 11.954)
    for (let i = -6; i <= 6; i++)
      box(land, i % 2 ? 0xcd6242 : 0xf38b59, x, 1.939, i * 0.918, 5.986, 0.126, 0.893, 0.047)
    for (let k = -2; k <= 2; k++)
      star(land, cream, s * (BX - 6.03), 0.82, k * 2.368, 0.46).rotation.y = -PI * 0.5 * s
    for (const j of both) ramp(land, s, j)
    const post = (x, y, z) => {
      cyl(land, wood, x, y + 0.436, z, 0.159, 0.204, 1.111, 8)
      cyl(land, gold, x, y + 0.93, z, 0.183, 0.169, 0.106, 8)
      ball(land, gold, x, y + 1.102, z, 0.185, 0.223, 0.185, 8)
    }
    const fence = (a, b, offset) => {
      for (const y of [0.21, 0.749])
        rod(land, vermilion, [a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], 0.069, 0.069, 7)
      if (offset)
        for (const t of [0.25, 0.5, 0.75]) {
          const x = a[0] + (b[0] - a[0]) * t,
            z = a[2] + (b[2] - a[2]) * t
          box(land, wood, x, 0.48, z, 0.086, 0.58, 0.086)
        }
    }
    for (let i = -7; i <= 7; i++) {
      const xx = i * 3.981,
        zz = s * (BZ - 0.1)
      post(xx, 0, zz)
      if (i < 7) fence([xx, 0, zz], [xx + 3.981, 0, zz], true)
    }
    for (let i = -8; i <= 8; i++) {
      const xx = (BX - 0.105) * s,
        zz = i * 3,
        y = terrain(xx, zz)
      post(xx, y, zz)
      if (i < 8) fence([xx, y, zz], [xx, terrain(xx, zz + 3), zz + 3], false)
    }
  }
  for (const [x, z, w, d, h, base] of current.columns) {
    cyl(props, plum, x, base + 1, z, 0.287, 0.428, 2.37, 9)
    cyl(props, 0x526481, x, base + 0.275, z, 0.784, 0.811, 0.623, 8)
    cyl(props, gold, x, base + 2, z, 0.606, 0.547, 0.214, 8)
    lantern(props, pillars, x, base + (base ? 2.738 : 3.131), z, base ? 0.88 : 1.244)
    const top = base + (base ? 3.474 : 4.199)
    cyl(props, tile, x, top, z, 0.218, base ? 0.921 : 1.256, 0.514, 8)
    ball(props, gold, x, top + 0.34, z, 0.153, 0.237, 0.153, 8)
  }
  for (const args of current.walls) screen(props, ...args)
  for (const args of current.stacks) drum(props, ...args)
  addStations(land, details)
  // Layer two silhouettes of mountains beyond the river.
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 39; i++) {
      const a = (i * TAU) / 39 + j * 0.236,
        r = 67 + 22 * j + rnd() * 10
      const x = r * Math.sin(a),
        z = r * Math.cos(a)
      const valley = z < 0 && Math.abs(x + z * 0.198) < r * 0.229
      const h = (valley ? 6 : 10) + (valley ? 5 : 10 + 18 * j) * rnd()
      const w = 5.1 + rnd() * 5.167
      const col = [0x5a6187, 0x455a85, 0x625884, 0x505c87][i % 4]
      cyl(outer, col, x, h * 0.5 - 2.03, z, w * 0.53, w * 1.148, h + 4, 8)
      ball(outer, col, x, h - 0.139, z, w * 0.539, w * 0.654, w * 0.534, 9)
      ball(outer, 0x536a8d, x - w * 0.555, h * 0.66, z + 1.32, w * 0.695, w * 0.836, w * 0.718, 9)
      if (i % 3 === 1) ball(outer, 0xe2c6be, x, h * 0.69, z + 2, 10, 0.637, 3.116, 9)
    }
  pagoda(outer, lit, -13, -36, 1.244, 0.366, 4)
  pagoda(outer, lit, 36, -8, 1.033, -1.336, 3)
  pagoda(outer, lit, 9.6, 36, 1.061, PI + 0.479, 3)
  pagoda(outer, lit, -37, 15, 0.886, 1.876, 3)
  falls(outer, lit, scene, 20, -43, -0.43, 7.671, 11.48, rnd, updates)
  falls(outer, lit, scene, -47, -9, 1.176, 7.864, 9.674, rnd, updates)
  bridge(outer, lit, 3.3, -29, 0.077, 0.855)
  bridge(outer, lit, -32, 1, PI / 2, 1.051)
  gatehouse(outer, lit, -7.687, 30.732, PI + 0.129)
  gatehouse(outer, lit, 33.19, 10.55, -PI / 2 - 0.276)
  for (let k = 0; k < 28; k++) {
    const a = (k * TAU) / 28 + 0.04
    const x = Math.sin(a) * 40.6,
      z = Math.cos(a) * 34.79
    if (
      (Math.abs(z) > 25 && Math.abs(x) < 15) ||
      (x < -25 && Math.abs(z) < 14) ||
      (x > 26 && Math.abs(z) < 15)
    )
      continue
    cyl(outer, 0x72546e, x, -1.805, z, 4.649, 5.216, 3.511, 10)
    cyl(outer, 0x529d89, x, 0.081, z, 4.569, 4.774, 0.657, 10)
    maple(outer, x, 0.386, z, 1.16 + rnd() * 0.697, rnd, k % 5)
    maple(outer, x - 2.9, 0.341, z + 1.812, 0.68 + rnd() * 0.48, rnd, (k + 2) % 5)
  }
  // Lantern strands and festival lights drift independently of the static court.
  for (const s of both)
    for (const j of both) {
      const x = 26.72 * s,
        z = 25.95 * j
      const toX = 8.11 * s,
        toZ = 27.514 * j
      cyl(outer, wood, x, 4.53, z, 0.13, 0.201, 14.237, 8)
      cyl(outer, wood, toX, 2.583, toZ, 0.118, 0.163, 11.32, 8)
      const at = (t) => [x + (toX - x) * t, 11.59 - 3.411 * t - 1.933 * Math.sin(t * PI), z + (toZ - z) * t]
      curve(outer, plum, [at(0), at(0.25), at(0.5), at(0.75), at(1)], 0.038, 18, 5)
      for (let i = 0; i < 8; i++) {
        const [a, b, c] = at((i + 0.5) / 8)
        lantern(outer, lit, a, b - 0.518, c, i % 2 ? 0.582 : 0.69, true)
      }
    }
  for (let i = 0; i < 3; i++) {
    const fire = group(scene)
    for (let j = 0; j < 16; j++) {
      const a = (j * TAU) / 16 + i * 0.117,
        r = 38 + rnd() * 22,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        y = 7 + rnd() * 16
      cyl(fire, 0xffbf50, x, y, z, 0.556, 0.423, 1.269, 6)
      cyl(fire, 0xff7e34, x, y - 0.547, z, 0.442, 0.376, 0.231, 6)
      ball(fire, 0xffef67, x, y - 0.906, z, 0.181, 0.337, 0.18, 6)
    }
    fuse(fire, 'flat', false, false)
    updates.push((t) => {
      fire.position.y = Math.sin(0.492 * t + i * 1.65) * 1.08
      fire.rotation.y = 0.006 * (i + 1) * t
    })
  }
  fallingLeaves(scene, rnd, updates)
  fuse(land, 'dull', true)
  fuse(props, 'skin', true)
  fuse(outer, 'dull', false, false)
  fuse(lit, 'flat', false, false)
  fuse(pillars, 'flat', false, false)
  return {
    land,
    props,
    outer,
    details,
    update(t) {
      for (const update of updates) update(t)
    },
  }
}
