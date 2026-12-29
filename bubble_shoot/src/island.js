import {
  T,
  PI,
  TAU,
  rng,
  p,
  group,
  box,
  ball,
  cyl,
  tube,
  rod,
  tor,
  ring,
  curve,
  star,
  custom,
  poly,
  solid,
  fuse,
  canvasTex,
  shadow,
  lights,
} from './art.js'

import { BX, BZ, terrain, pads, obstructions, springs, current } from './layout.js'
function floorMap() {
  return canvasTex(BX * 100, BZ * 100, (c, w, h) => {
    const rand = rng(856)
    c.fillStyle = '#efd094'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 23000; i++) {
      let x = rand() * w,
        y = rand() * h
      c.fillStyle = ['#cd854233', '#fff6b875', '#e0a7534a', '#fff7d368'][i % 4]
      c.beginPath()
      c.ellipse(x, y, rand() * 5 + 0.7, rand() * 3 + 0.5, rand() * 3, 0, TAU)
      c.fill()
    }
    c.translate(w / 2, h / 2)
    c.scale(50, 50)
    function circle(x, y, r, color, width = 0, start = 0, end = TAU) {
      c.beginPath()
      c.arc(x, y, r, start, end)
      c.fillStyle = c.strokeStyle = color
      c.lineWidth = width
      if (width) c.stroke()
      else c.fill()
    }
    for (let i = 0; i < 138; i++) {
      const x = (rand() - 0.5) * 43,
        y = (rand() - 0.5) * 35
      for (let k = 0; k < 3; k++)
        circle(x + rand() * 0.5, y + rand() * 0.5, 0.024 + rand() * 0.043, k === 0 ? '#fcefbb' : '#deaa62')
    }
    function rounded(x, y, w, h, r, fill, stroke, width) {
      c.beginPath()
      c.roundRect(x, y, w, h, r)
      if (fill) {
        c.fillStyle = fill
        c.fill()
      }
      if (stroke) {
        c.strokeStyle = stroke
        c.lineWidth = width
        c.stroke()
      }
    }
    rounded(-27.7, -23.7, 55.4, 47.4, 2, null, '#ef9e53', 0.6)
    rounded(-27.1, -23.1, 54.2, 46.2, 1.7, null, '#fff9db', 0.14)
    c.setLineDash([0.65, 0.45])
    rounded(-26.7, -22.7, 53.4, 45.4, 1.5, null, '#fff9db', 0.1)
    c.setLineDash([])
    const snow = '#fff6d6'
    for (let i = 0; i < 4; i++) {
      c.rotate(PI / 2)
      let length = i % 2 ? BZ - 1 : BX - 1
      c.fillStyle = snow
      c.fillRect(-0.05, 4.5, 0.1, length - 4.5)
      c.setLineDash([0.52, 0.4])
      for (let s of [-1, 1]) {
        c.strokeStyle = snow
        c.lineWidth = 0.1
        c.beginPath()
        c.moveTo(s * 4.8, 4)
        c.lineTo(s * 4.8, length)
        c.stroke()
      }
      c.setLineDash([])
      for (let j = 0; j < 3; j++) {
        let z = length - 1.2 - j * 0.68
        c.beginPath()
        c.moveTo(-1, z + 0.36)
        c.lineTo(0, z - 0.12)
        c.lineTo(1, z + 0.36)
        c.lineJoin = 'round'
        c.lineCap = 'round'
        c.lineWidth = 0.25
        c.strokeStyle = snow
        c.stroke()
      }
    }
    circle(0, 0, 4.9, snow, 0.12)
    circle(0, 0, 4.48, snow, 0.29)
    circle(0, 0, 4.22, '#fa9954')
    for (let i = 0; i < 32; i++)
      circle(0, 0, 4.04, i % 2 ? '#ffe089' : '#fffce5', 0.29, (i / 32) * TAU, ((i + 1) / 32) * TAU)
    circle(0, 0, 3.73, '#fff7cf')
    circle(0, 0, 3.48, '#46d5db')
    circle(0, 0, 3.22, '#21b9d2')
    for (let i = 0; i < 12; i++) {
      c.rotate(PI / 6)
      c.fillStyle = '#49ccd8'
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(-0.33, 3.2)
      c.lineTo(0.33, 3.2)
      c.fill()
    }
    c.save()
    c.rotate(-0.18)
    c.strokeStyle = '#12619b'
    c.lineJoin = 'round'
    c.lineWidth = 0.29
    c.fillStyle = '#ffcf27'
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      let a = (i * PI) / 5,
        r = i % 2 ? 1.38 : 2.55
      c.lineTo(Math.sin(a) * r, -Math.cos(a) * r)
    }
    c.closePath()
    c.stroke()
    c.fill()
    circle(-0.51, -0.21, 0.17, '#155586')
    circle(0.51, -0.21, 0.17, '#155586')
    circle(0, 0.02, 0.35, '#155586', 0.14, 0.1, PI - 0.1)
    c.restore()
    for (const [x, z] of pads) {
      circle(x, z, 1.9, snow, 0.08)
      circle(x, z, 1.65, '#ffa35b', 0.2)
    }
  })
}
function skyAndOcean(scene, rnd) {
  const sky = new T.Mesh(
    new T.SphereGeometry(194, 48, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vPos;
  void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 vPos;
  void main(){
    vec3 d=normalize(vPos);
    float h=max(0.,d.y);
    vec3 low=vec3(0.85,0.989,1.0);
    vec3 mid=vec3(0.20,0.81,1.);
    vec3 top=vec3(0.035,0.47,.96);
    vec3 col=mix(low,mid,smoothstep(0.,.33,h));
    col=mix(col,top,smoothstep(.21,.87,h));
    col+=vec3(.34,.16,.04)*pow(max(0.,dot(d,normalize(vec3(-.45,.59,-1.)))),6.);
    gl_FragColor=vec4(col,1.);
  }`,
    })
  )
  sky.renderOrder = -10
  scene.add(sky)
  const time = { value: 0 }
  const ocean = new T.Mesh(
    new T.PlaneGeometry(230, 230),
    new T.ShaderMaterial({
      uniforms: { t: time },
      vertexShader: `varying vec3 pos;
  void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float t;varying vec3 pos;
   float noise(vec2 q){return fract(sin(dot(q,vec2(17.37,53.103)))*1253.123);}
   void main(){
    vec2 p=pos.xz;
    float dist=length(p);
    float a=sin(p.x*1.1+sin(p.y*1.2+t)+t)*sin(p.y*3.+t*.82)+sin(p.y+t*.8);
    vec3 c=mix(vec3(.09,.86,.84),vec3(.04,.61,.93),smoothstep(20.,52.,dist+.9*a));
    c+=.026*a;
    vec2 q=vec2(p.x*.44+.4*sin(p.y*1.1+t),p.y*2.4+t*.32);
    float n=noise(floor(q));
    float s=1.-smoothstep(.16,.4,length((fract(q)-.5)*vec2(1.,2.6)));
    c+=vec3(.68,.37,.22)*s*step(.68,n)*(.4+.6*sin(n*35.+t*2.));
    float b=max(abs(p.x)-${BX}.,abs(p.y)-${BZ}.)+.18*a;
    c=mix(c,vec3(.84,1.,1.),(1.-smoothstep(.35,.75,b))+.67*(1.-smoothstep(.04,.12,abs(b-1.05))));
    gl_FragColor=vec4(mix(c,vec3(.83,.965,1.),smoothstep(56.,117.,dist)),1.);
   }`,
    })
  )
  ocean.position.y = -1.2
  ocean.rotation.x = -PI / 2
  scene.add(ocean)
  const clouds = group(scene)
  for (let i = 0; i < 37; i++) {
    let a = (TAU * (i + rnd() * 0.4)) / 37,
      d = 80 + rnd() * 24,
      h = 6 + rnd() * 35
    let cl = group(clouds, Math.sin(a) * d, h, Math.cos(a) * d)
    cl.rotation.y = a
    cl.scale.setScalar(0.54 + rnd() * 1.22)
    ball(cl, 0xe6fcff, 0, -0.5, 0, 8, 1.65, 2.4, 12)
    for (let j = -2; j <= 2; j++)
      ball(
        cl,
        0xfffefe,
        j * 2.73,
        rnd() * 1.3,
        0,
        2.2 + rnd() * 1.5,
        1.55 + rnd() * 2.9 * (1 - Math.abs(j) * 0.23),
        2.9,
        12
      )
  }
  fuse(clouds, 'dull', false, false)
  const far = group(scene)
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24 + rnd() * 0.07,
      d = 55 + rnd() * 21
    const isle = group(far, Math.sin(a) * d, -1.4, Math.cos(a) * d)
    isle.rotation.y = a
    const scale = 0.66 + rnd() * 0.96
    isle.scale.set(scale, scale, scale)
    ball(isle, 0xffe3a0, 0, 0, 0, 8, 0.9, 5, 12)
    const h = rnd() * 11 + 2
    for (let j = -1; j <= 1; j++) {
      let y = h * (1 - 0.4 * Math.abs(j)),
        x = j * 3
      ball(isle, 0x3dbb9f, x, 0, 0, 3, y, 2.9, 12)
      ball(isle, 0x8cdb6e, x, y * 0.61, 0, 2.6, y * 0.52, 2.58, 12)
    }
  }
  fuse(far, 'dull', false, false)
  return (t) => {
    time.value = t
    clouds.rotation.y = 0.002 * t
  }
}
function palm(parent, x, y, z, h, rot = 0) {
  let g = group(parent, x, y, z)
  g.rotation.y = rot
  let a = [0, 0, 0],
    s = h / 6
  g.scale.setScalar(s)
  const trunk = [0xb86039, 0xd67b3c, 0xe5934b]
  for (let i = 1; i <= 8; i++) {
    let f = i / 8,
      b = [f * f * 1.4, 6 * f, 0]
    rod(g, trunk[i % 3 === 0 ? 2 : 1], a, b, 0.32 - 0.1 * f, 0.43 - 0.1 * f, 9)
    rod(g, trunk[0], a, [a[0] + (b[0] - a[0]) * 0.18, a[1] + 0.13, 0], 0.327 - 0.1 * f, 0.35 - 0.1 * f, 9)
    a = b
  }
  const crown = group(g, ...a)
  const greens = [0x17b472, 0x4ed758, 0x91df37, 0x18c380, 0x77dc36]
  for (let i = 0; i < 12; i++) {
    let top = i >= 7,
      L = top ? 2.8 : 3.7,
      w = top ? 0.58 : 0.73
    const frond = group(crown)
    frond.rotation.y = i * 2.399
    frond.rotation.x = (top ? -0.52 : 0) + 0.07 * Math.sin(i * 2.64)
    let verts = [],
      idx = []
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        wide = w * Math.pow(Math.sin(PI * t), 0.73) * (j === 5 || j === 8 ? 0.56 : 1),
        ht = Math.sin(t * PI) * 1.18 - t * (top ? 0.45 : 1.15)
      verts.push(-wide, ht - 0.29 * wide, t * L, 0, ht + 0.1 * wide, t * L, wide, ht - 0.35 * wide, t * L)
      if (j !== 10) {
        let k = j * 3
        for (let o = k; o < k + 2; o++) idx.push(o, o + 3, o + 1, o + 1, o + 3, o + 4)
      }
    }
    custom(frond, greens[(i + 2) % 5], verts, idx)
    custom(frond, greens[i % 5], verts, idx.slice().reverse())
  }
  for (let i = 0; i < 3; i++) {
    let a = i * 2.094
    ball(crown, 0x964328, 0.45 * Math.sin(a), -0.27, Math.cos(a) * 0.45, 0.39, 0.54, 0.4, 10)
  }
  return g
}
function flowers(g, x, y, z, k = 1) {
  const a = group(g, x, y, z)
  a.scale.setScalar(k)
  for (let i = 0; i < 9; i++) {
    let b = group(a)
    b.rotation.y = i * 2.39
    let leaf = ball(b, [0x6cce42, 0x24ba72, 0x99e32e][i % 3], 0, 0.3, 0.52, 0.29, 0.23, 0.77, 9)
    leaf.rotation.x = -0.18 - (i % 4) * 0.22
  }
  for (let i = 0; i < 3; i++) {
    let f = group(a, Math.cos(i * 2.09) * 0.58, i === 0 ? 1 : 0.54, Math.sin(i * 2.09) * 0.58)
    f.rotation.set(-0.74, i * 2.09, 0.2)
    for (let j = 0; j < 5; j++)
      ball(
        f,
        [0xff6757, 0xfffdee, 0xffad00][i],
        0.145 * Math.sin((j * TAU) / 5),
        0.145 * Math.cos((j * TAU) / 5),
        0,
        0.12,
        0.12,
        0.09,
        7
      )
    ball(f, p.yellow, 0, 0, 0.055, 0.105, 0.1, 0.1, 7)
  }
}
function umbrella(parent, x, y, z, color, s = 1) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(s)
  cyl(g, 0xffe2a0, 0, 1.55, 0, 0.05, 0.064, 3.1, 12)
  ball(g, p.orange, 0, 3.19, 0, 0.13)
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12,
      b = ((i + 1) * TAU) / 12
    const pts = [0, 3.15, 0]
    for (let [r, h] of [
      [1.07, 2.93],
      [1.9, 2.44],
      [1.9, 2.28],
    ]) {
      pts.push(r * Math.cos(a), h, r * Math.sin(a), r * Math.cos(b), h, r * Math.sin(b))
    }
    const idx = [0, 2, 1, 1, 2, 3, 3, 2, 4, 3, 4, 5, 5, 4, 6]
    custom(g, i % 2 ? color : p.white, pts, idx)
    custom(g, i % 2 ? 0xf4c981 : color, pts, idx.slice().reverse())
  }
}
function cabin(g, x, z, rot, tint, id) {
  const a = group(g, x, -0.55, z)
  a.rotation.y = rot
  const trim = [0xdd4a38, 0x047aaf, 0xf8881e][id % 3]
  box(a, tint, 0, 1.85, 0, 6, 3.9, 4, 0.11)
  for (let j = 0; j < 10; j++) box(a, trim, 0, j * 0.39, 2.01, 5.86, 0.033, 0.026)
  box(a, 0x224272, 0, 2.19, 2.07, 4.6, 1.93, 0.12, 0.1)
  box(a, 0x4687a2, 0, 2.37, 2.13, 4.26, 1.23, 0.055)
  box(a, p.white, 0, 1.38, 2.35, 5, 0.22, 0.93, 0.06)
  for (const s of [-1, 1]) {
    box(a, p.white, s * 2.83, 1.9, 2, 0.28, 3.9, 0.28, 0.065)
    const cap = box(a, trim, 0, 4.35, s * 1.18, 6.55, 0.25, 2.88, 0.11)
    cap.rotation.x = 0.42 * s
    box(a, p.white, 0, 3.8, s * 2.51, 6.7, 0.27, 0.28, 0.1)
  }
  for (let j = -4; j <= 4; j++) {
    const c = j % 2 === 0 ? tint : p.white
    let l = box(a, c, j * 0.59, 3.24, 2.52, 0.6, 0.14, 1.33, 0.04)
    l.rotation.x = 0.48
    box(a, c, j * 0.59, 2.825, 3.085, 0.593, 0.45, 0.17, 0.09)
  }
  for (let j = -2; j <= 2; j++) {
    let g = group(a, j * 0.72, 1.5, 2.4)
    cyl(g, [p.yellow, p.rose, p.mint, p.orange, p.sky][j + 2], 0, 0.22, 0, 0.155, 0.116, 0.44, 10)
    cyl(g, p.white, 0, 0.455, 0, 0.17, 0.175, 0.05, 10)
    rod(g, p.red, [0, 0.45, 0], [0.09, 0.68, 0], 0.02)
  }
  const badge = group(a, 0, 4.8, 0.76)
  tube(badge, p.white, 0, 0, 0, 1, 0.3, 26)
  tube(badge, trim, 0, 0, 0.17, 0.87, 0.14)
  star(badge, p.yellow, 0, 0.02, 0.27, 0.65)
}
function lighthouse(base, scene, x, z) {
  const g = group(base, x, -1.4, z)
  ball(g, 0xffdb92, 0, 0, 0, 7.6, 1.54, 6.6)
  ball(g, 0x76d852, 0, 0.65, 0, 6, 1.48, 5.75)
  for (let i = 0; i < 5; i++) {
    cyl(g, i % 2 ? p.red : p.white, 0, 3.5 + i * 3, 0, 2.54 - 0.23 * (i + 1), 2.54 - 0.23 * i, 3.04, 24)
    if (i % 2 === 0) {
      tube(g, p.cobalt, 0, 3.64 + 3 * i, 2.39 - 0.23 * i, 0.48, 0.29)
      tube(g, p.sky, 0, 3.64 + 3 * i, 2.55 - 0.23 * i, 0.35, 0.065)
    }
  }
  cyl(g, p.red, 0, 17.12, 0, 2.24, 2.11, 0.43)
  cyl(g, p.ink, 0, 17.45, 0, 1.72, 1.97, 0.26)
  for (let i = 0; i < 14; i++)
    rod(
      g,
      p.white,
      [2 * Math.cos((i * TAU) / 14), 17.2, 2 * Math.sin((i * TAU) / 14)],
      [2 * Math.cos((i * TAU) / 14), 18.12, 2 * Math.sin((i * TAU) / 14)],
      0.062
    )
  tor(g, p.white, 0, 18.1, 0, 2, 0.09, true)
  cyl(g, 0xffef96, 0, 18.83, 0, 1.27, 1.27, 2.54)
  for (let i = 0; i < 8; i++)
    cyl(g, p.ink, 1.3 * Math.cos((i * PI) / 4), 18.81, 1.3 * Math.sin((i * PI) / 4), 0.11, 0.11, 2.45, 8)
  cyl(g, p.red, 0, 20.12, 0, 1.98, 1.97, 0.44)
  cyl(g, p.red, 0, 20.92, 0, 0.25, 1.95, 1.35)
  ball(g, p.orange, 0, 21.54, 0, 0.35)
  cyl(g, p.white, 0, 22.6, 0, 0.065, 0.078, 2.21)
  poly(
    g,
    p.red,
    [
      [0, 0],
      [2.1, 0.62],
      [0, 1.2],
    ],
    0,
    22.42,
    0,
    0.04
  )
  for (let i = 0; i < 4; i++)
    palm(g, Math.sin(1.6 * i) * 4.3, 1.2, Math.cos(i * 1.6) * 4.3, 4 + i * 0.86, 1.4 + i)
}
function ferris(g, scene, x, z) {
  const a = group(g, x, 0, z)
  a.rotation.y = -0.38
  const post = group(scene, x, 10, z)
  post.rotation.y = -0.38
  const rim = group(post),
    buckets = []
  const cols = [p.red, p.yellow, p.teal, p.blue, p.pink, p.orange]
  for (let s of [-1, 1]) {
    box(a, p.cobalt, 0, -0.36, 0, 11, 1.3, 5.1, 0.28)
    for (let j of [-1, 1]) {
      rod(a, p.white, [s * 4.7, 0, j * 1.9], [0, 10, j * 1.12], 0.54, 0.33, 12)
      rod(a, p.red, [s * 4.7, 0, j * 1.9], [s * 3.05, 3.51, j * 1.64], 0.56, 0.49, 12)
    }
    tor(rim, p.red, 0, 0, 0.69 * s, 8.1, 0.18, false, 64, 8)
    tor(rim, p.white, 0, 0, 0.69 * s, 7.48, 0.126, false, 64, 8)
  }
  for (let i = 0; i < 12; i++) {
    let a = (i * TAU) / 12,
      c = Math.cos(a) * 8.12,
      s = Math.sin(a) * 8.12
    rod(rim, p.white, [0, 0, 0], [c, s, 0], 0.11, 0.115, 8)
    tube(rim, p.cream, c, s, 0, 0.13, 2.56)
    const b = group(post, c, s, 0)
    cyl(b, cols[i % 6], 0, -1.45, 0, 1.05, 0.78, 0.85, 12)
    cyl(b, 0x5ed3ed, 0, -0.64, 0, 0.9, 0.91, 0.9, 12)
    cyl(b, cols[i % 6], 0, -0.18, 0, 0.68, 1.06, 0.45, 12)
    for (let j of [-1, 1]) box(b, p.white, j * 0.48, -0.68, 0.72, 0.13, 1, 0.13)
    tor(b, p.white, 0, -1.11, 0, 1, 0.068, true, 12, 6)
    fuse(b, 'skin', false, false)
    buckets.push(b)
  }
  tube(rim, p.orange, 0, 0, 0, 1.8, 3.95)
  tube(rim, p.yellow, 0, 0, 2, 1.62, 0.23)
  star(rim, p.white, 0, 0, 2.24, 1.29)
  fuse(rim, 'dull', false, false)
  return (t) => {
    rim.rotation.z = t * 0.091
    buckets.forEach((b, i) => {
      let a = (i * TAU) / 12 + t * 0.091
      b.position.set(Math.cos(a) * 8.12, Math.sin(a) * 8.12, 0)
      b.rotation.z = Math.sin(t * 1.45 + i) * 0.08
    })
  }
}

function bunting(g, from, to, n, drop) {
  const pts = [],
    colors = [p.red, p.yellow, p.mint, p.orange, p.sky, p.pink]
  for (let i = 0; i <= n; i++) {
    let t = i / n,
      x = from[0] + (to[0] - from[0]) * t,
      y = from[1] + (to[1] - from[1]) * t - drop * Math.sin(t * PI),
      z = from[2] + (to[2] - from[2]) * t
    if (i > 0) {
      const [a, b, c] = pts[i - 1],
        s = (x - a) * 0.084
      const coords = [a + s, b, c, x - s, y, z, (a + x) * 0.5, (b + y) * 0.5 - 1, (c + z) * 0.5 + 0.15]
      custom(g, colors[i % 6], coords, [0, 2, 1])
      custom(g, colors[i % 6], coords, [0, 1, 2])
    }
    pts.push([x, y, z])
  }
  curve(g, 0x61453d, pts, 0.036, n, 6)
}
function sailboat(g, x, z, rot, col) {
  const a = group(g, x, -1.17, z)
  a.rotation.y = rot
  ball(a, 0xe4442b, 0, 0.14, 0, 3.15, 0.66, 1.27)
  ball(a, p.white, 0, 0.45, 0, 3.37, 0.54, 1.32)
  cyl(a, 0x97553c, 0, 3.47, 0, 0.067, 0.14, 6.58)
  poly(
    a,
    col,
    [
      [0.1, 6.6],
      [0.1, 1.2],
      [3.13, 1.2],
    ],
    0,
    0,
    0
  )
  poly(
    a,
    p.white,
    [
      [-0.1, 5.56],
      [-0.1, 1.2],
      [-2.8, 1.2],
    ],
    0,
    0,
    0
  )
  poly(
    a,
    p.yellow,
    [
      [0, 6.7],
      [1.45, 6.4],
      [0, 6.09],
    ],
    0,
    0,
    0
  )
}
function beachball(g, x, y, z, r, rot) {
  let a = group(g, x, y, z)
  a.rotation.set(0.73, rot, 0.45, 'YXZ')
  for (let i = 0; i < 8; i++)
    solid(
      a,
      new T.SphereGeometry(r, 5, 14, (i * PI) / 4, PI / 4 + 0.001),
      [p.red, p.white, p.yellow, p.white, p.teal, p.white, p.blue, p.white][i]
    )
  cyl(a, p.white, 0, r * 0.96, 0, r * 0.21, r * 0.26, r * 0.08, 14)
}
function lifering(g, x, y, z, rot = 0, s = 1) {
  const v = group(g, x, y, z)
  v.rotation.y = rot
  v.scale.setScalar(s)
  for (let i = 0; i < 8; i++) {
    const ring = tor(v, i % 2 ? p.white : 0xff531d, 0, 0, 0, 0.49, 0.178, false, 6, 10, PI / 4 + 0.004)
    ring.rotation.z = (i * PI) / 4 + 0.39
  }
}
function cover(g, x, z, w, d, h, color) {
  let a = group(g, x, 0, z)
  if (w < d) {
    ;[w, d] = [d, w]
    a.rotation.y = PI / 2
  }
  box(a, 0x29436b, 0, 0.13, 0, w - 0.2, 0.25, d - 0.16, 0.105)
  box(a, color, 0, h * 0.5 + 0.06, 0, w, h - 0.07, d, 0.255, 2)
  box(a, p.white, 0, 0.4, 0, w - 0.028, 0.17, d + 0.018, 0.073)
  for (let s of [-1, 1]) {
    let face = group(a, 0, 0, d * 0.5 * s)
    if (s < 0) face.rotation.y = PI
    for (let j of [-1, 1]) {
      box(face, p.white, j * (w * 0.5 - 0.503), h * 0.56, 0, 0.18, h * 0.515, 0.022, 0.009).rotation.z =
        -0.13 * j
    }
    if (w > 3) {
      tube(face, p.white, 0, h * 0.56, 0, 0.42, 0.07, 24)
      star(face, color, 0, h * 0.566, 0.04, 0.33)
      for (let j of [-1, 1])
        for (let k = 0; k < 2; k++) {
          let chevron = group(face, j * (0.96 + k * 0.43), h * 0.56, 0)
          for (let dir of [-1, 1])
            box(chevron, p.white, 0, 0.09 * dir, 0.012, 0.31, 0.12, 0.048, 0.019).rotation.z = -dir * j * 0.77
        }
    } else {
      tube(face, p.cream, 0, h * 0.54, 0, 0.337, 0.052)
      star(face, color, 0, h * 0.54, 0.04, 0.259)
    }
  }
  for (let s of [-1, 1]) box(a, p.white, s * (w * 0.5 - 0.4), h + 0.002, 0, 0.15, 0.025, d * 0.64, 0.012)
}
function barrel(g, x, z, h, c) {
  cyl(g, c, x, h * 0.5, z, 0.74, 0.74, h, 18)
  for (let a of [0.15, 0.5, 0.85]) tor(g, a === 0.5 ? p.white : p.ink, x, h * a, z, 0.749, 0.058, true, 18, 6)
  cyl(g, p.white, x, h, z, 0.645, 0.645, 0.02, 18)
  cyl(g, c, x, h + 0.027, z, 0.41, 0.41, 0.04, 18)
}
function ramp(g, sx, sz) {
  const rd = group(g, (BX - 3) * sx, 1, 9 * sz),
    length = Math.sqrt(40)
  rd.rotation.x = sz * Math.atan(1 / 3)
  box(rd, 0xce7445, 0, -0.34, 0, 6, 0.66, length)
  for (let i = 0; i < 12; i++)
    box(
      rd,
      [0xf6b961, 0xf3ad51, 0xfacd72][i % 3],
      0,
      -0.042,
      ((i - 5.5) * length) / 12,
      6,
      0.088,
      length / 12 - 0.022,
      0.024
    )
  for (let i of [-1, 1]) box(rd, p.white, i * 2.46, 0.021, 0, 0.091, 0.022, length - 0.12)
  for (let j = -1; j <= 1; j++)
    for (let s of [-1, 1])
      box(rd, 0xfff6cd, 0.47 * s, 0.025, j * 0.8, 0.23, 0.032, 1.19).rotation.y = sz * s * 0.91
}
function balloon(g, scene, x, y, z, color, i) {
  const a = group(scene, x, y, z)
  ball(a, color, 0, 0, 0, 2.55, 2.88, 2.55, 20)
  tor(a, 0xffebae, 0, -0.28, 0, 2.52, 0.11, true, 32, 6)
  cyl(a, color, 0, -2.65, 0, 1.25, 0.69, 1)
  cyl(a, p.cream, 0, -3.22, 0, 0.75, 0.68, 0.19)
  cyl(a, 0xc16e3c, 0, -4.46, 0, 0.69, 0.52, 0.91)
  for (let s of [-1, 1])
    for (let b of [-1, 1]) rod(a, p.cream, [s * 0.36, -4.09, b * 0.36], [s * 0.46, -3.21, b * 0.46], 0.046)
  star(a, p.white, 0, 0.17, 2.51, 0.95)
  fuse(a, 'skin', false, false)
  return (t) => {
    a.position.y = y + Math.sin(t * 0.44 + i) * 0.55
    a.rotation.z = Math.sin(t * 0.62 + i * 2) * 0.045
    a.position.x = x + Math.sin(t * 0.16) * 2
  }
}
export function createIsland(scene) {
  const rnd = rng(8964),
    updates = [skyAndOcean(scene, rnd)]
  scene.fog = new T.FogExp2(0xc1f5ff, 0.0128)
  lights(scene, true)
  const land = group(scene),
    scenery = group(scene),
    outer = group(scenery),
    props = group(scene),
    details = group(scene)
  // The distant landmarks and their animations retain their proportions.
  scenery.scale.set(BX / 22, 1.24, BZ / 18)
  const floor = new T.Mesh(
    new T.PlaneGeometry(BX * 2, BZ * 2),
    new T.MeshLambertMaterial({ map: floorMap() })
  )
  floor.rotation.x = -PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  box(land, 0xd88845, 0, -1.03, 0, BX * 2, 2, BZ * 2, 0.58)
  box(land, 0xfca64f, 0, -0.49, 0, BX * 2 + 0.15, 0.71, BZ * 2 + 0.15, 0.3)
  // The two raised side lanes have sloping entrances at both ends.
  for (let s of [-1, 1]) {
    box(land, 0xff934b, s * (BX - 3), 0.91, 0, 6, 2, 12, 0.18)
    for (let i = -11; i <= 11; i++)
      box(
        land,
        [0xffc878, 0xffb762, 0xffd481][(i + 12) % 3],
        s * (BX - 3),
        1.93,
        (i * 12) / 23,
        6,
        0.14,
        0.506,
        0.026
      )
    box(land, p.white, s * (BX - 6), 1.72, 0, 0.088, 0.17, 11.86)
    for (let pz of [-1, 1]) {
      ramp(land, s, pz)
      lifering(land, (BX - 6.09) * s, 1, pz * 3.4, -PI * 0.5 * s, 0.93)
    }
    for (let x = -BX; x <= BX; x += 4) {
      const z = s * (BZ - 0.06)
      cyl(props, 0x996041, x, 0.46, z, 0.15, 0.17, 1.19, 10)
      cyl(props, p.white, x, 0.99, z, 0.179, 0.179, 0.19, 10)
      if (x < BX)
        curve(
          props,
          0xfff1b3,
          [
            [x, 0.8, z],
            [x + 2, 0.46, z],
            [x + 4, 0.8, z],
          ],
          0.052,
          8,
          5
        )
      if (Math.abs(x) === 8) lifering(props, x, 0.83, z - 0.15 * s, s > 0 ? PI : 0)
    }
    for (let z = -BZ; z <= BZ; z += 3) {
      const x = (BX - 0.1) * s,
        y = terrain(x, z),
        y2 = terrain(x, z + 3)
      cyl(props, 0x996041, x, y + 0.41, z, 0.14, 0.18, 1.1, 10)
      cyl(props, p.white, x, y + 0.94, z, 0.172, 0.172, 0.18, 10)
      if (z < BZ)
        curve(
          props,
          0xfff1b3,
          [
            [x, y + 0.77, z],
            [x, (y + y2) / 2 + 0.48, z + 1.5],
            [x, y2 + 0.77, z + 3],
          ],
          0.044,
          7,
          6
        )
    }
    for (let j of [-1, 1]) {
      const x = (BX - 1) * s,
        z = (BZ - 2) * j
      palm(props, x, 0, z, 5.8 + rnd() * 1.43, -s * 1.42)
      flowers(props, x, 0, z, 1.22)
      beachball(props, x - 0.84 * s, 0.56, z - 0.79 * j, 0.57, rnd() * 3)
      umbrella(outer, s * 25.3, -0.25, j * 6.4, j === s ? p.red : p.teal, 1.49)
      for (let k = -1; k <= 1; k++) {
        const ax = 25 * s,
          az = j * 14 + 3.5 * k
        ball(outer, 0xffdd8b, ax, -1.32, az, 4.1, 1.2, 4.1, 14)
        if (k !== 0) palm(outer, ax, -0.36, az, 4.5 + rnd() * 4, j * s * k)
        flowers(outer, ax, -0.46, az, 1.43)
      }
      for (let k = 0; k < 5; k++) flowers(outer, s * (10 + k * 2.35), -0.56, j * 18.85, 1.23)
    }
  }
  // Beach obstacles are spaced to leave straight sight lines down the middle.
  for (const args of current.walls) cover(props, ...args)
  for (const args of current.stacks) barrel(props, ...args)
  for (let s of [-1, 1]) {
    umbrella(props, (BX - 1.37) * s, 2, -0.75 * s, s === 1 ? p.red : p.yellow, 1.23)
    beachball(props, s * (BX - 1.26), 2.54, 1.0 * s, 0.54, s * 0.87)
    flowers(props, (BX - 0.8) * s, 2, -2.06 * s, 1.1)
    for (let j of [-1, 1]) {
      umbrella(outer, 10 * s, -0.31, j * 20.3, s === j ? p.blue : p.red, 1.14)
      palm(outer, 14 * s, -0.5, 19.86 * j, 6.15 + rnd() * 2, -s * 0.82)
    }
  }
  addStations(land, details)
  lighthouse(outer, scenery, -3.5, -33)
  updates.push(ferris(outer, scenery, 14, -28))
  cabin(outer, -11.7, -23, 0.36, 0xff584d, 0)
  cabin(outer, 12.35, -23.5, -0.28, 0xff9433, 2)
  cabin(outer, 7.8, 23.5, PI + 0.27, 0x21c4e9, 1)
  cabin(outer, -10, 23.44, PI - 0.4, 0xff6753, 0)
  cabin(outer, -28, 0, PI / 2, 0xff9626, 2)
  cabin(outer, 28, 0, -PI / 2, 0x17d0b9, 1)
  for (let j of [-1, 1]) {
    for (let s of [-1, 1]) {
      cyl(outer, p.cream, s * 19, 4.32, j * 19.12, 0.087, 0.14, 10.5, 10)
      ball(outer, p.orange, s * 19, 9.62, j * 19.12, 0.21)
      bunting(outer, [s * 19, 9.39, j * 19.12], [s * 5.8, 6.94, j * 20.2], 11, 1.51)
      cyl(outer, p.white, s * 5.8, 2.66, j * 20.2, 0.061, 0.076, 8.55, 9)
      ball(outer, p.yellow, s * 5.8, 7.07, j * 20.2, 0.152)
    }
  }
  for (let i = 0; i < 10; i++) {
    let a = (i * PI) / 5 + 0.34
    sailboat(outer, Math.sin(a) * 41, Math.cos(a) * 38, a + 0.68, [p.red, p.blue, p.yellow, p.orange][i % 4])
  }
  for (let [i, b] of [
    [0, [28, 17, -36, p.rose]],
    [1, [-22, 14, -31, p.orange]],
    [2, [18, 16, 36, p.red]],
    [3, [-28, 11, 29, p.teal]],
    [4, [42, 12, 4, p.yellow]],
  ])
    updates.push(balloon(outer, scenery, ...b, i))
  // Tiny gulls and the occasional wind-up plane trace the skyline.
  const flock = group(scene)
  for (let i = 0; i < 15; i++) {
    let a = rnd() * TAU,
      r = 24 + rnd() * 28
    const b = group(flock, r * Math.cos(a), 8 + rnd() * 11, r * Math.sin(a))
    b.rotation.y = -a + 0.71
    ball(b, p.white, 0, 0, 0, 0.17, 0.16, 0.52, 9)
    for (let j of [-1, 1]) {
      rod(b, p.white, [0, 0, 0], [j * 0.67, 0.26, 0.03], 0.136, 0.09, 6)
      rod(b, p.white, [j * 0.67, 0.26, 0.03], [j * 1.16, 0.17, 0.06], 0.09, 0.013, 6)
    }
  }
  fuse(flock, 'flat', false, false)
  updates.push((t) => {
    flock.rotation.y = t * 0.048
  })
  fuse(land, 'dull', true)
  fuse(props, 'skin', true)
  fuse(outer, 'dull', false, false)
  return {
    update(t) {
      for (let f of updates) f(t)
    },
    land,
    props,
    outer,
    details,
  }
}

export function addStations(land, details) {
  for (const o of obstructions)
    shadow(details, o.x, o.base + 0.023, o.z, o.w * 0.94 + 0.22, o.d * 0.92 + 0.28, 0.34)
  for (let [x, z] of pads) {
    cyl(land, p.ink, x, 0.055, z, 1.22, 1.32, 0.17, 26)
    cyl(land, p.teal, x, 0.154, z, 1.12, 1.12, 0.084, 26)
    tor(land, p.white, x, 0.199, z, 1.02, 0.062, true, 24, 6)
    for (let i of [0, 1]) box(land, p.white, x, 0.205, z, i ? 0.32 : 1.22, 0.045, i ? 1.22 : 0.32, 0.022)
  }
  for (const [x, z] of springs) {
    cyl(land, p.ink, x, 0.038, z, 1.33, 1.42, 0.103, 32)
    cyl(land, p.orange, x, 0.093, z, 1.29, 1.32, 0.096, 32)
    cyl(land, 0x196ae4, x, 0.127, z, 1.03, 1.09, 0.09, 32)
    tor(land, p.yellow, x, 0.147, z, 1.18, 0.086, true, 32, 7)
    for (let i = -1; i <= 1; i++)
      for (let s of [-1, 1]) {
        const a = box(
          land,
          i === -1 ? p.white : p.yellow,
          x + 0.242 * s,
          0.192,
          z + 0.044 + i * 0.39,
          0.13,
          0.048,
          0.674,
          0.021
        )
        a.rotation.y = s * 0.923
      }
  }
}
