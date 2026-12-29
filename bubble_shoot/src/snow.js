// Aurora village sits around an ice rink. All gameplay geometry is built from
// layout.js. Outside scenery can be hidden or simplified without changing play.
import {
  T,
  PI,
  TAU,
  p,
  rng,
  group,
  box,
  cyl,
  ball,
  star,
  tube,
  tor,
  poly,
  rod,
  canvasTex,
  fuse,
  lights,
} from './art.js'
import { BX, BZ, terrain, current } from './layout.js'
import { addStations } from './island.js'

const navy = 0x25386b,
  indigo = 0x4a5193,
  red = 0xe22e4b,
  scarlet = 0xff3457,
  gold = 0xffb22e,
  milk = 0xfff1bf,
  snow = 0xf2fbff,
  powder = 0xc3e6ff,
  frost = 0x86cdff,
  blue = 0x155ac6,
  wood = 0x77314b,
  bark = 0x532952,
  teal = 0x139d9c,
  spruce = 0x137d87,
  both = [-1, 1]

function aurora(scene, random, animate) {
  const time = { value: 0 }
  const sky = new T.Mesh(
    new T.SphereGeometry(190, 52, 26),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { clock: time },
      vertexShader: `varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
      fragmentShader: `uniform float clock;
    varying vec3 ray;
    float smoothBand(float dy,float falloff){
      return smoothstep(-.032,.001,dy)*exp(-max(0.,dy)*falloff);
    }
    void main(){
      vec3 d=normalize(ray);
      float a=atan(d.x,-d.z),h=d.y+0.003;
      float t=clock*.125;
      vec3 col=mix(vec3(.995,.637,.832),vec3(.309,.256,.706),smoothstep(-.078,.301,h));
      col=mix(col,vec3(.027,.044,.237),smoothstep(.16,.83,h));
      float k=.324+.062*sin(a*4.+t)+.092*cos(a*2.-.41*t)+.026*sin(9.*a-.7*t)+.008*cos(a*18.+t);
      float wisps=.865+.073*sin(54.*a-2.7*t)+.054*sin(144.*a+1.41*t)+.037*cos(224.*a+1.21*t);
      float fade=1.-smoothstep(.7,.92,h);
      float r=smoothBand(h-k,7.)*fade*wisps;
      vec3 hue=mix(vec3(.198,1.,.776),vec3(.147,.614,1.),.5+.5*cos(5.*a+.717*t));
      col=mix(col,hue,min(.913,r*1.22))+.119*r;
      float pink=smoothBand(h-k-.144-.091*cos(5.*a-t),10.2)*(.55+.4*sin(4.*a-.813*t))*fade*wisps;
      col+=pink*vec3(.49,.155,.4);
      float wave=smoothBand(h-.191+.052*cos(6.*a+.662*t)+.053*sin(2.*a-.9*t),11.)*wisps;
      col+=vec3(.005,.291,.35)*wave;
      vec3 moon=normalize(vec3(-.509,.406,-1.));
      float f=distance(d,moon);
      col+=vec3(.335,.273,.182)*exp(-f*9.);
      float disk=1.-smoothstep(.073,.075,f);
      float shade=smoothstep(.056,.058,distance(d,normalize(moon+vec3(.029,.027,.002))));
      col=mix(col,vec3(1.,.992,.751),disk*(.32+.68*shade));
      gl_FragColor=vec4(col,1.);
    }`,
    })
  )
  scene.add(sky)
  sky.renderOrder = -120
  const lights = group(scene)
  for (let i = 0; i < 504; i++) {
    const a = TAU * random(),
      h = 0.141 + 0.859 * random(),
      r = 149 * Math.sqrt(1 - h * h)
    const x = Math.sin(a) * r,
      y = h * 149,
      z = -Math.cos(a) * r
    const s = 0.072 + random() ** 3 * 0.229
    if (i % 12 === 3) {
      const point = group(lights, x, y, z)
      point.lookAt(0, 0, 0)
      box(point, milk, 0, 0, 0, 0.213, 1.467, 0.137)
      box(point, snow, 0, 0, 0, 1.079, 0.199, 0.132)
      box(point, milk, 0, 0, 0, 0.426, 0.426, 0.182).rotation.z = 0.78
    } else box(lights, i % 5 ? 0xcdfcff : milk, x, y, z, s, s, s)
  }
  fuse(lights, 'flat', false, false)
  const noMist = lights.children[0].material.clone()
  noMist.fog = false
  lights.children[0].material = noMist
  animate.push((t) => {
    time.value = t
  })
}

// One instanced pass for all snow. Keep individual flakes tiny near the
// camera so that they cannot be mistaken for incoming paint.
function snowflakes(scene, rnd, animate) {
  const n = 620
  const flakes = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: 0xf3ffff,
      transparent: true,
      opacity: 0.794,
      depthWrite: false,
    }),
    n
  )
  scene.add(flakes)
  flakes.frustumCulled = false
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const seeds = Array.from({ length: n }, () => [
    (rnd() - 0.5) * 77,
    rnd() * 20,
    (rnd() - 0.5) * 68,
    0.646 + rnd() * 1.534,
    0.013 + 0.033 * rnd(),
  ])
  const m = new T.Matrix4()
  animate.push((t) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z, s, r] = seeds[i]
      const h = 19.8 - ((t * s + y) % 20)
      m.makeScale(r, r * 1.38, r).setPosition(
        x + Math.cos(y * 0.546 + t * 0.81),
        h,
        z + 1.8 * Math.sin(x + t * 0.336)
      )
      flakes.setMatrixAt(i, m)
    }
    flakes.instanceMatrix.needsUpdate = true
  })
}
function rink() {
  const r = rng(62734)
  return canvasTex(BX * 96, BZ * 96, (c, w, h) => {
    c.translate(w / 2, h / 2)
    c.scale(48, 48)
    const ice = c.createLinearGradient(-13, -23, 8, 25)
    ice.addColorStop(0, '#7fb0ee')
    ice.addColorStop(0.35, '#83d4ff')
    ice.addColorStop(0.54, '#89d2fd')
    ice.addColorStop(0.72, '#96dafa')
    ice.addColorStop(1, '#74adf2')
    c.fillStyle = ice
    c.fillRect(-BX, -BZ, BX * 2, BZ * 2)
    const path = (pts, width, color, loop = false) => {
      c.beginPath()
      c.moveTo(...pts[0])
      for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i])
      if (loop) c.closePath()
      c.lineWidth = width
      c.strokeStyle = color
      c.stroke()
    }
    const ring = (x, z, R, color, bw) => {
      c.strokeStyle = color
      c.lineWidth = bw
      c.beginPath()
      c.arc(x, z, R, 0, TAU)
      c.stroke()
    }
    c.lineCap = 'round'
    c.lineJoin = 'round'
    // Faint skate cuts, streaked highlights and buried facets.
    for (let i = 0; i < 157; i++) {
      const x = 60 * r() - 30,
        z = 52 * r() - 26,
        v = 0.41 + r() * 4
      c.beginPath()
      c.moveTo(x, z)
      c.lineTo(x + v, z - 1.721 * v)
      c.lineTo(x + 0.238 * v, z - 1.7 * v)
      c.fillStyle = i % 3 ? '#e5ffff19' : '#6883c928'
      c.fill()
    }
    for (let i = 0; i < 1134; i++) {
      const x = 2 * BX * r() - BX,
        z = 2 * BZ * r() - BZ
      c.strokeStyle = i % 3 ? '#e2ffff41' : '#ffffff68'
      c.lineWidth = 0.012 + 0.018 * r()
      c.beginPath()
      const a = r() * TAU
      c.arc(x, z, 0.565 + 10 * r(), a, a + 0.056 + 0.279 * r())
      c.stroke()
    }
    function crystal(x, z, r, opacity) {
      c.save()
      c.globalAlpha = opacity
      c.translate(x, z)
      c.scale(r, r)
      for (let i = 0; i < 6; i++) {
        path(
          [
            [0, 0.02],
            [0, 0.965],
          ],
          0.083,
          '#faffff'
        )
        path(
          [
            [-0.234, 0.791],
            [0, 0.56],
            [0.234, 0.791],
          ],
          0.074,
          '#faffff'
        )
        path(
          [
            [-0.176, 0.309],
            [0, 0.469],
            [0.176, 0.309],
          ],
          0.052,
          '#faffff'
        )
        c.rotate(PI / 3)
      }
      c.restore()
    }
    c.lineWidth = 0.279
    c.strokeStyle = '#e8ffffab'
    c.beginPath()
    c.roundRect(-26.9, -22.9, 53.8, 45.8, 4.225)
    c.stroke()
    const team = ['#3e75db', '#fc6874']
    for (const [i, s] of both.entries()) {
      let col = team[i] + '99'
      path(
        [
          [-21.36, s * 10.05],
          [21.36, s * 10.05],
        ],
        0.223,
        col
      )
      path(
        [
          [-21.36, s * 10.33],
          [21.36, s * 10.33],
        ],
        0.079,
        '#ffffffa5'
      )
      for (const u of both) {
        ring(12.72 * u, s * 12.66, 4.56, col, 0.144)
        ring(12.72 * u, s * 12.66, 4.26, '#ffffff99', 0.079)
        crystal(20.36 * u, s * 13.55, 1.634, 0.56)
        crystal(7.49 * u, s * 20.1, 1.594, 0.676)
      }
      path(
        [
          [s * 4.79, 0],
          [s * 21.1, 0],
        ],
        0.172,
        '#e4628c90'
      )
    }
    for (const x of [-19.75, 19.75]) {
      crystal(x, 0, 3.36, 0.61)
      ring(x, 0, 3.561, '#f3ffff9c', 0.131)
    }
    c.fillStyle = '#5d9bebae'
    c.beginPath()
    c.arc(0, 0, 4.634, 0, TAU)
    c.fill()
    ring(0, 0, 4.65, '#5485dc', 0.245)
    ring(0, 0, 4.39, '#f6ffff', 0.152)
    c.setLineDash([0.472, 0.322])
    ring(0, 0, 3.971, '#f3ffffba', 0.134)
    c.setLineDash([])
    crystal(0, 0, 3.527, 0.857)
    // Coloured light pools below the ice forts.
    for (const [x, z, xs, zs] of current.walls) {
      c.fillStyle = '#42379b37'
      c.beginPath()
      c.roundRect(x - xs * 0.5 - 0.24, z - zs * 0.5 - 0.23, xs + 0.48, zs + 0.46, 0.375)
      c.fill()
    }
  })
}

// Each fort has a coloured padded lower edge and a cap of packed snow.
// The playable cover height is exactly the height of that cap.
function wall(props, x, z, w, d, h, tint) {
  const a = group(props, x, 0, z)
  if (d > w) {
    a.rotation.y = PI * 0.5
    ;[w, d] = [d, w]
  }
  box(a, navy, 0, 0.109, 0, w, 0.224, d, 0.086)
  box(a, tint, 0, h * 0.478, 0, w - 0.019, h - 0.169, d - 0.058, 0.137)
  box(a, 0x80d4ff, 0, h * 0.566, 0, w - 0.044, h * 0.432, d, 0.12)
  const n = Math.max(2, Math.ceil(w / 1.349)),
    v = (w - 0.046) / n
  for (let i = 0; i < n; i++) {
    const xx = v * (i - (n - 1) * 0.5)
    box(a, i % 2 ? 0xbbeaff : 0xa3e4ff, xx, h * 0.597, 0, v - 0.029, h * 0.384, d + 0.015, 0.079)
    for (const s of both) {
      const b = group(a, xx, h * 0.511, s * (d * 0.5 + 0.014))
      b.rotation.y = s > 0 ? 0 : PI
      box(b, 0xd5fcff, -v * 0.223, h * 0.047, 0, 0.097, h * 0.242, 0.024).rotation.z = -0.49
      box(b, 0xf3ffff, -v * 0.084, h * 0.083, 0, 0.046, h * 0.15, 0.028).rotation.z = -0.49
    }
  }
  for (const s of both) {
    const xx = s * (w * 0.5 - 0.194)
    box(a, tint, xx, h * 0.558, 0, 0.321, h * 0.728, d + 0.11, 0.053)
    box(a, milk, xx, h * 0.344, 0, 0.331, 0.089, d + 0.115, 0.022)
    box(a, 0x295a98, 0, h * 0.238, s * d * 0.497, w - 0.383, 0.077, 0.033)
    const badge = group(a, 0, h * 0.552, s * (d * 0.5 + 0.051))
    badge.rotation.y = s > 0 ? 0 : PI
    tube(badge, navy, 0, 0, 0, 0.373, 0.053, 8)
    tube(badge, tint, 0, 0, 0.033, 0.334, 0.054, 8)
    star(badge, milk, 0, 0, 0.064, 0.24)
  }
  box(a, tint, 0, h - 0.261, 0, w + 0.044, 0.179, d + 0.061, 0.042)
  box(a, snow, 0, h - 0.105, 0, w + 0.091, 0.21, d + 0.115, 0.096)
  for (let i = 0; i < n; i++) {
    const xx = v * (i - (n - 1) * 0.5)
    for (const s of both)
      ball(
        a,
        snow,
        xx,
        h - 0.161,
        s * (d * 0.5 - 0.031),
        v * 0.322,
        0.117 + 0.115 * Math.abs(Math.sin(xx + z + s)),
        0.113,
        8
      )
  }
}
function parcel(props, x, z, h, c) {
  const a = group(props, x, 0, z)
  box(a, navy, 0, 0.073, 0, 1.545, 0.153, 1.54, 0.054)
  box(a, c, 0, h * 0.441, 0, 1.461, 0.842 * h, 1.461, 0.102)
  box(a, 0xffb422, 0, h * 0.433, 0, 1.493, 0.838 * h, 0.268, 0.058)
  box(a, 0xffe656, 0, h * 0.433, 0, 0.272, 0.849 * h, 1.493, 0.048)
  box(a, c, 0, h - 0.273, 0, 1.554, 0.275, 1.554, 0.073)
  box(a, milk, 0, h - 0.378, 0, 1.555, 0.045, 1.556, 0.014)
  box(a, snow, 0, h - 0.096, 0, 1.558, 0.197, 1.56, 0.087)
  for (let i = 0; i < 4; i++) {
    const b = group(a)
    b.rotation.y = i * PI * 0.5
    tube(b, 0xf3fcff, 0, h * 0.433, 0.762, 0.239, 0.048, 12)
    star(b, c, 0, h * 0.433, 0.792, 0.197)
  }
}
function lamp(props, lit, x, z, w, d, h, base) {
  const a = group(props, x, base, z)
  const r = Math.min(w, d) * 0.5
  cyl(a, navy, 0, 0.316, 0, r * 0.916, r, 0.706, 8)
  cyl(a, frost, 0, 0.666, 0, r * 0.869, r * 0.943, 0.146, 8)
  cyl(a, navy, 0, h * 0.445, 0, 0.177, 0.278, h * 0.669, 10)
  for (let i = 1; i < 4; i++)
    cyl(a, red, 0, 0.66 + i * (h - 0.9) * 0.138, 0, 0.286 - i * 0.016, 0.315 - i * 0.016, 0.156, 10)
  cyl(a, navy, 0, h - 0.998, 0, r * 0.95, r * 0.543, 0.291, 8)
  cyl(lit, 0xffeb82, x, base + h - 0.641, z, r * 0.857, r * 0.71, 0.696, 8)
  for (const s of both)
    for (const j of both)
      rod(
        a,
        wood,
        [s * r * 0.486, h - 0.925, j * r * 0.486],
        [s * r * 0.558, h - 0.233, j * r * 0.558],
        0.044,
        0.044,
        6
      )
  cyl(a, red, 0, h - 0.243, 0, r * 0.477, r * 1.074, 0.281, 8)
  cyl(a, snow, 0, h - 0.131, 0, 0.064, r * 1.036, 0.29, 8)
}
function deck(land, s) {
  const x = s * (BX - 3)
  box(land, navy, x, 0.871, 0, 6.009, 1.881, 12, 0.079)
  box(land, teal, x, 1.586, 0, 6.024, 0.414, 12, 0.037)
  box(land, snow, x, 1.886, 0, 6, 0.228, 12, 0.082)
  for (let j = -2; j <= 2; j++) {
    box(land, frost, x, 2, j * 2.361, 5.46, 0.014, 2.208, 0.005)
    const badge = group(land, s * (BX - 6.018), 0.843, j * 2.36)
    badge.rotation.y = (-s * PI) / 2
    tube(badge, blue, 0, 0, 0, 0.574, 0.084, 8)
    star(badge, p.mint, 0, 0, 0.074, 0.405)
  }
  for (const j of both) {
    const ramp = group(land, x, 1, j * 9)
    ramp.rotation.x = j * Math.atan(1 / 3)
    const len = Math.sqrt(40)
    box(ramp, navy, 0, -0.518, 0, 6, 1.017, len, 0.078)
    box(ramp, 0x63b6ff, 0, -0.091, 0, 5.99, 0.179, len, 0.034)
    for (const l of both) {
      box(ramp, snow, 2.736 * l, -0.02, 0, 0.399, 0.056, len, 0.015)
      box(ramp, teal, 2.452 * l, -0.016, 0, 0.082, 0.062, len)
      for (let k = -1; k <= 1; k++)
        box(ramp, 0xefffff, 0.664 * l, 0.017, k * 1.561, 1.724, 0.02, 0.319).rotation.y = -0.541 * l * j
    }
  }
}
function perimeter(land, lit, s) {
  // Low rink boards follow each ramp and stay outside the centre of play.
  function board(x, y, z, len, hor, i, angle) {
    const a = group(land, x, y, z)
    a.rotation.set(angle, hor ? 0 : PI * 0.5, 0, 'XYZ')
    box(a, 0x5a7abc, 0, 0.423, 0, len, 0.886, 0.278)
    box(a, powder, 0, 0.425, 0, len - 0.042, 0.724, 0.304)
    box(a, i % 2 ? red : blue, 0, 0.89, 0, len, 0.135, 0.341)
    box(a, snow, 0, 0.987, 0, len, 0.079, 0.333)
    for (const sign of both)
      box(a, i % 2 ? scarlet : 0x208df4, 0, 0.524, 0.153 * sign, len - 0.416, 0.119, 0.019)
    cyl(a, navy, -len * 0.5, 0.516, 0, 0.11, 0.127, 1.062, 8)
  }
  for (let i = -7; i < 7; i++) board(4 * i + 2, 0, s * (BZ + 0.025), 4, true, i, 0)
  for (let i = -8; i < 8; i++) {
    const x = s * (BX + 0.015),
      z = i * 3 + 1.5,
      y = terrain(x, z),
      onSlope = Math.abs(z) > 6 && Math.abs(z) < 12
    board(x, y, z, onSlope ? Math.sqrt(10) : 3, false, i, onSlope ? Math.sign(z) * Math.atan(1 / 3) : 0)
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 6.72
    cyl(land, navy, x, 1.089, s * (BZ + 0.27), 0.064, 0.113, 2.542, 8)
    ball(lit, i % 2 ? milk : 0xff7a7b, x, 2.369, s * (BZ + 0.271), 0.131, 0.157, 0.131, 8)
    if (i >= 4) continue
    let last
    for (let j = 0; j <= 8; j++) {
      const f = j / 8,
        xx = x + f * 6.72,
        y = 2.211 - 0.448 * Math.sin(f * PI),
        zz = s * (BZ + 0.27)
      if (last) rod(land, navy, last, [xx, y, zz], 0.021, 0.021, 5)
      last = [xx, y, zz]
      if (j > 0 && j < 8)
        ball(lit, [0xffe475, 0xff666a, 0x6dfff1][j % 3], xx, y - 0.071, zz, 0.056, 0.087, 0.056, 8)
    }
  }
}

function fir(g, lit, x, y, z, h, ornaments = false) {
  const a = group(g, x, y, z)
  a.scale.setScalar(h)
  cyl(a, wood, 0, 0.182, 0, 0.034, 0.047, 0.427, 7)
  for (let i = 0; i < 3; i++) {
    const r = 0.263 - 0.054 * i,
      pos = 0.352 + i * 0.223,
      q = i === 2 ? 0.025 : 0.034
    cyl(a, i === 1 ? 0x13768b : spruce, 0, pos, 0, q, r, 0.377, 8)
    cyl(a, i === 2 ? snow : powder, 0, pos + 0.052, 0, 0, r * 1.019, 0.363, 8)
    if (ornaments)
      for (let j = 0; j < 7; j++) {
        const angle = (TAU * j) / 7 + i * 1.321
        ball(
          lit,
          [0xffbe39, 0xff4d5c, 0x40fbff][(i + j) % 3],
          x + Math.sin(angle) * r * h * 0.978,
          y + (pos - 0.122) * h,
          z + Math.cos(angle) * r * h * 0.978,
          0.139,
          0.155,
          0.137,
          7
        )
      }
  }
  if (ornaments) {
    const top = group(lit, x, y + 0.999 * h, z)
    top.rotation.y = Math.atan2(-x, -z)
    star(top, p.yellow, 0, 0, 0, 0.071 * h)
  }
}
function mountains(g, rnd) {
  // The mountains stay low in the north, keeping the lights visible above town.
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 33; i++) {
      const angle = (TAU * (i + 0.54 * j)) / 33,
        D = 64 + j * 22 + rnd() * 5
      const x = D * Math.sin(angle),
        z = D * Math.cos(angle)
      const k = z < 0 && Math.abs(x) < 39 ? 0.639 : 1
      const w = 9 + rnd() * 12,
        H = (8 + rnd() * 13 + j * 10) * k
      const a = group(g, x, -6, z)
      a.rotation.y = rnd() * 2
      a.scale.set(1, 1, 0.854)
      const y = H + 6
      cyl(a, [0x5c65a9, 0x4269a9, 0x62549d, 0x4b89b4][i % 4], 0, y * 0.5, 0, 0.08, w, y, 7)
      const u = 0.33 + rnd() * 0.143
      cyl(a, i % 2 ? powder : 0xa5b9ef, 0, y * (1 - 0.5 * u), 0, 0.046, w * u * 1.037, y * u + 0.61, 7)
      for (let b = 0; b < 7; b += 2) {
        const q = group(a)
        q.rotation.y = (b * TAU) / 7
        const flake = group(q, 0, y * (1 - u), w * u)
        flake.rotation.x = -Math.atan2(w, y)
        cyl(flake, powder, 0, -0.351, 0, w * 0.076, 0.012, 1.537, 4)
      }
    }
}
function snowman(g, x, y, z, r, angle) {
  const a = group(g, x, y, z)
  a.rotation.y = angle
  a.scale.setScalar(r)
  ball(a, snow, 0, 0.737, 0, 0.92, 0.848, 0.902, 15)
  ball(a, snow, 0, 1.806, 0, 0.76, 0.69, 0.743, 15)
  for (const s of both) {
    ball(a, navy, s * 0.243, 1.919, 0.699, 0.064, 0.098, 0.047, 10)
    ball(a, p.pink, s * 0.429, 1.705, 0.59, 0.094, 0.058, 0.042, 10)
    rod(a, bark, [s * 0.623, 0.876, 0], [s * 1.38, 1.392, 0.191], 0.069, 0.057, 7)
    rod(a, bark, [s * 1.236, 1.289, 0.153], [s * 1.262, 1.562, 0.163], 0.059, 0.043, 7)
    ball(a, red, s * 1.387, 1.406, 0.198, 0.153, 0.162, 0.164, 9)
  }
  for (let k = 0; k < 3; k++) ball(a, navy, 0, 0.456 + k * 0.28, 0.872, 0.07, 0.071, 0.058, 9)
  rod(a, 0xff7919, [0, 1.777, 0.661], [0.072, 1.748, 1.165], 0.153, 0.005, 9)
  tor(a, red, 0, 1.324, 0, 0.669, 0.117, true, 17)
  box(a, red, 0.394, 1.099, 0.666, 0.199, 0.584, 0.149, 0.034).rotation.z = 0.226
  const hat = group(a, -0.122, 2.297, 0.013)
  hat.rotation.z = 0.147
  cyl(hat, red, 0, 0.198, 0, 0.39, 0.572, 0.521, 12)
  cyl(hat, snow, 0, 0.079, 0, 0.583, 0.596, 0.163, 13)
  ball(hat, p.yellow, -0.134, 0.514, 0.021, 0.18, 0.157, 0.169, 10)
}
function cabin(outer, lit, x, z, theta, scale, tint, id) {
  const a = group(outer, x, -0.971, z),
    b = group(lit, x, -0.971, z)
  for (const m of [a, b]) {
    m.rotation.y = theta
    m.scale.setScalar(scale)
  }
  // Gabled end, deep eaves and wooden beams.
  box(a, bark, 0, 2.2, 0, 6.34, 4.363, 5.05)
  box(a, tint, 0, 2.371, 0, 6.367, 3.894, 5.074)
  poly(
    a,
    tint,
    [
      [-3.142, 0],
      [0, 2.28],
      [3.142, 0],
    ],
    0,
    4.288,
    -2.51,
    5.019,
    0.01
  )
  for (const s of both) {
    box(a, wood, s * 2.96, 2.225, 0, 0.318, 4.452, 5.191)
    box(a, wood, s * 1.01, 2.275, 2.53, 0.131, 4.465, 0.26)
    const r = group(a, s * 1.779, 5.172, 0)
    r.rotation.z = -0.617 * s
    box(r, bark, 0, -0.026, 0, 4.607, 0.339, 6.174)
    box(r, snow, 0, 0.233, 0, 4.742, 0.319, 6.314, 0.136)
    for (let k = 0; k < 6; k++) {
      ball(r, snow, (k - 2.5) * 0.753, 0.109, 3.071, 0.469, k % 2 ? 0.186 : 0.267, 0.21, 7)
      cyl(r, powder, (k - 2.47) * 0.781, -0.126, 3.053, 0.115, 0.004, k % 2 ? 0.415 : 0.715, 5)
    }
    for (let k = 0; k < 5; k++)
      ball(b, milk, s * (0.53 + k * 0.693), 6.134 - k * 0.491, 3.136, 0.099, 0.112, 0.101, 8)
  }
  for (const y of [1.198, 3.996]) box(a, wood, 0, y, 0, 6.499, 0.189, 5.254)
  // The yellow panes are in a separate material to keep them lit in shadow.
  function windowAt(x, y, z, angle) {
    const w = group(a, x, y, z),
      v = group(b, x, y, z)
    w.rotation.y = v.rotation.y = angle
    box(w, bark, 0, 0, 0, 1.382, 1.632, 0.199)
    box(v, id % 3 ? 0xffd260 : 0xffe595, 0, 0, 0.137, 1.162, 1.427, 0.064)
    box(w, wood, 0, 0, 0.185, 1.24, 0.099, 0.092)
    box(w, wood, 0, 0, 0.186, 0.088, 1.478, 0.095)
    box(w, snow, 0, -0.824, 0.145, 1.541, 0.11, 0.317)
  }
  for (const s of both) {
    windowAt(s * 1.968, 2.681, 2.561, 0)
    for (const u of both) windowAt(s * 3.174, 2.681, u * 1.113, s * PI * 0.5)
  }
  tube(a, bark, 0, 5.003, 2.568, 0.637, 0.202, 12)
  tube(b, gold, 0, 5.003, 2.713, 0.467, 0.095, 12)
  box(a, wood, 0, 1.923, 2.594, 1.374, 3.461, 0.193)
  box(b, 0xffd366, 0, 2.744, 2.712, 0.858, 1.008, 0.086)
  box(a, wood, 0, 2.736, 2.766, 0.082, 1.123, 0.078)
  star(b, p.yellow, 0, 3.829, 2.974, 0.271)
  box(a, wood, 1.945, 5.469, -0.542, 0.857, 3.083, 1.004)
  box(a, powder, 1.945, 6.983, -0.542, 1.05, 0.252, 1.189, 0.072)
  ball(a, powder, 0, 0.713, 0, 4.677, 0.529, 4.237, 10)
}
function clocktower(outer, lit, x, z) {
  const a = group(outer, x, 0, z),
    b = group(lit, x, 0, z)
  a.rotation.y = b.rotation.y = 0.236
  box(a, indigo, 0, 4.965, 0, 4.803, 10.435, 4.801)
  box(a, red, 0, 5.371, 0, 4.392, 9.811, 4.917)
  for (let j = 0; j < 4; j++) {
    const face = group(a),
      glow = group(b)
    face.rotation.y = glow.rotation.y = (j * PI) / 2
    box(face, wood, 0, 9.082, 2.427, 4.787, 4.666, 0.397)
    tube(face, gold, 0, 9.015, 2.732, 1.918, 0.311, 24)
    tube(glow, milk, 0, 9.015, 2.938, 1.73, 0.114, 24)
    for (let i = 0; i < 12; i++) {
      const hour = group(face, 0, 9.015, 3.064)
      hour.rotation.z = (i * PI) / 6
      box(hour, navy, 0, 1.46, 0, i % 3 ? 0.073 : 0.124, i % 3 ? 0.18 : 0.303, 0.119)
    }
    for (const s of both) {
      const hand = group(face, 0, 9.015, 3.103)
      hand.rotation.z = s * 0.983
      const len = s < 0 ? 1.234 : 0.873
      box(hand, navy, 0, len * 0.5, 0, 0.142, len, 0.14)
      box(glow, 0xffb347, s * 0.903, 4.201, 2.486, 0.82, 2.466, 0.228)
      box(face, bark, s * 0.903, 4.252, 2.646, 0.106, 2.564, 0.068)
    }
    ball(face, red, 0, 9.015, 3.13, 0.171, 0.182, 0.116, 9)
  }
  for (const y of [2.269, 6.421, 11.37]) {
    box(a, bark, 0, y, 0, 5.874, 0.389, 5.873)
    box(a, snow, 0, y + 0.24, 0, 5.992, 0.274, 5.99, 0.122)
  }
  cyl(a, 0x184993, 0, 13.96, 0, 0.167, 4.328, 4.963, 4).rotation.y = PI / 4
  cyl(a, powder, 0, 14.438, 0, 0.089, 3.753, 4.539, 4).rotation.y = PI / 4
  cyl(a, gold, 0, 16.82, 0, 0.061, 0.109, 1.981, 10)
  star(b, p.yellow, 0, 17.862, 0, 1.175)
  star(b, milk, 0, 17.862, 0.073, 0.748)
}

function tramway(scene, outer, animate) {
  const y = (x) => 12.66 + 0.148 * x + 0.00283 * x * x
  for (const x of [-39, 39]) {
    const h = y(x)
    cyl(outer, indigo, x, h * 0.5, -28, 0.327, 0.641, h, 9)
    box(outer, navy, x, h, -28, 1.36, 0.457, 4.77)
    box(outer, snow, x, h + 0.241, -28, 1.395, 0.187, 4.81)
  }
  for (const s of both) {
    const z = -28 + s * 1.882
    for (let i = -11; i < 11; i++) {
      const x = i * 4
      rod(outer, navy, [x, y(x), z], [x + 4, y(x + 4), z], 0.054, 0.054, 7)
    }
    const gondola = group(scene)
    const tint = s > 0 ? red : blue
    box(gondola, navy, 0, -0.086, 0, 1.26, 0.332, 0.512, 0.083)
    cyl(gondola, navy, 0, -0.728, 0, 0.102, 0.101, 1.551, 8)
    box(gondola, tint, 0, -2.6, 0, 3.75, 2.75, 2.77, 0.472, 2)
    box(gondola, 0x243959, 0, -2.412, 0, 3.77, 1.806, 2.834, 0.326)
    for (const f of both) {
      for (let j = -1; j <= 1; j++) {
        box(gondola, j === 0 ? 0x7ccff4 : 0x5ea5e3, j * 1.057, -2.345, 1.428 * f, 0.952, 1.183, 0.116, 0.047)
        box(gondola, 0xa0f4ff, j * 1.057 - 0.119, -2.31, 1.487 * f, 0.146, 1.047, 0.029).rotation.z = -0.392
      }
      box(gondola, powder, 0, -3.43, f * 1.388, 3.179, 0.193, 0.089)
      box(gondola, gold, f * 1.849, -3.284, 0, 0.112, 0.301, 0.626, 0.05)
    }
    box(gondola, snow, 0, -1.287, 0, 3.913, 0.342, 2.934, 0.153)
    fuse(gondola, 'gloss', false, false)
    animate.push((t) => {
      const x = 38.674 * Math.sin(0.082 * t + (s > 0 ? 0.416 : PI + 0.416))
      gondola.position.set(x, y(x), z)
      gondola.rotation.z = 0.039 * Math.sin(t * 1.65 + s)
    })
  }
}
function decorations(scene, outer, lit, rnd, animate) {
  mountains(outer, rnd)
  box(outer, 0x94ace9, 0, -2.38, 0, 148, 3.36, 148)
  for (let i = 0; i < 83; i++) {
    const a = (i * TAU) / 83,
      d = 49 + rnd() * 13,
      x = d * Math.cos(a),
      z = d * Math.sin(a)
    const h = 0.7 + rnd() * 4.08
    ball(outer, i % 2 ? 0xb6c7ed : 0xd9e9ff, x, -1.077, z, 9, h + 1, 9, 8)
    fir(outer, lit, x, h - 0.774, z, 3.29 + rnd() * 6.615)
  }
  for (const s of both) {
    for (let i = -3; i <= 3; i++) {
      const x = i * 9.31,
        z = s * (31.9 + 2 * rnd())
      if (!(i === -1 && s < 0))
        cabin(
          outer,
          lit,
          x,
          z,
          s > 0 ? PI - 0.216 : 0.147,
          1.135 + rnd() * 0.384,
          [teal, 0xff7359, 0xffa645, 0x954bc7, red, 0x478bd2, scarlet][3 + i],
          i + 4
        )
      if (i < 3) fir(outer, lit, x + 4.3, -0.79, z - s * 4.394, 5.56 + 3.217 * rnd(), i % 2 === 0)
    }
    for (let j = -2; j <= 2; j++) {
      const z = j * 10.985,
        x = s * (36.565 + rnd() * 3)
      cabin(
        outer,
        lit,
        x,
        z,
        -s * (PI * 0.5 - 0.097),
        1.386 + rnd() * 0.161,
        [0xf97b4d, 0x259be4, 0xcc61bc, 0xdb3a46, teal][j + 2],
        j + 2
      )
      fir(outer, lit, x - s * 4.473, -0.776, z + 4.351, 5.917 + rnd() * 5.872, j % 2 === 0)
      if (j % 2) snowman(outer, s * 31.379, -0.087, z, 1.15, -s * 1.58)
    }
    for (let j = -8; j <= 8; j++) {
      ball(outer, snow, j * 3.761, -0.589, s * (26.239 + rnd()), 3.269, 0.872 + rnd() * 0.682, 1.741, 8)
      ball(outer, powder, s * (30.174 + rnd()), -0.39, j * 3.31, 1.792, 0.896 + rnd() * 0.483, 3.711, 8)
    }
    for (const k of both) {
      fir(outer, lit, s * 27.873, -0.571, k * 26.421, 10.921, true)
      snowman(outer, s * 12.641, 0.023, k * 26.617, 1.36, -s * 0.42 + (k > 0 ? PI : 0))
    }
  }
  clocktower(outer, lit, -9.14, -33.1)
  tramway(scene, outer, animate)
}
export function createSnow(scene) {
  const rnd = rng(100913),
    animate = []
  scene.fog = new T.FogExp2(0xb49cec, 0.0121)
  const sun = lights(scene, true)
  sun.position.set(-24, 37, 27)
  sun.color.set(0xffece0)
  const land = group(scene),
    props = group(scene),
    details = group(scene),
    outer = group(scene),
    lit = group(scene),
    windows = group(details)
  aurora(scene, rnd, animate)
  const floor = new T.Mesh(new T.PlaneGeometry(2 * BX, 2 * BZ), new T.MeshLambertMaterial({ map: rink() }))
  floor.rotation.x = -PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  box(land, navy, 0, -0.724, 0, 2 * BX + 1, 1.369, 2 * BZ + 1, 0.124)
  for (const s of both) {
    deck(land, s)
    perimeter(land, lit, s)
  }
  for (const o of current.walls) wall(props, ...o)
  for (const o of current.stacks) parcel(props, ...o)
  for (const o of current.columns) lamp(props, windows, ...o)
  addStations(land, details)
  decorations(scene, outer, lit, rnd, animate)
  snowflakes(scene, rnd, animate)
  fuse(land, 'dull', true)
  fuse(props, 'skin', true)
  fuse(windows, 'flat', false, false)
  fuse(outer, 'dull', false, false)
  fuse(lit, 'flat', false, false)
  return {
    land,
    props,
    details,
    outer,
    update(t) {
      for (const f of animate) f(t)
    },
  }
}
