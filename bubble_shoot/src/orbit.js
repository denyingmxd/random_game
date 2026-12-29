import {
  T,
  TAU,
  PI,
  rng,
  p,
  group,
  solid,
  box,
  ball,
  cyl,
  tube,
  rod,
  tor,
  ring,
  poly,
  star,
  fuse,
  canvasTex,
  lights,
} from './art.js'
import { current, BX, BZ, terrain, pads, springs } from './layout.js'
import { addStations } from './island.js'
const white = 0xf3f6ff,
  steel = 0x94aede,
  dark = 0x252d60,
  night = 0x151942,
  amber = 0xffac25,
  aqua = 0x37eeff,
  coral = 0xff593e
const both = [-1, 1]
function planet(scene, x, y, z, r, tilt, gas = true) {
  const system = group(scene, x, y, z)
  system.rotation.order = 'ZXY'
  system.rotation.z = tilt
  system.rotation.x = 0.12
  const globe = new T.Mesh(
    new T.SphereGeometry(r, 64, 44),
    new T.ShaderMaterial({
      uniforms: { ocean: { value: gas ? 1 : 0 } },
      vertexShader: `varying vec3 pos; varying vec3 outward; varying vec3 eye;
      void main(){
        pos = normalize(position);
        vec4 p=modelViewMatrix*vec4(position,1.);
        outward=normalMatrix*normal;
        eye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `uniform float ocean; varying vec3 pos; varying vec3 outward; varying vec3 eye;
    void main(){
      vec3 q=normalize(pos);
      float bands=q.y+.028*sin(7.*q.x+3.*q.y+.92*sin(11.*q.z))+.008*sin(17.*q.z+7.*q.x);
      vec3 n=normalize(outward);
      float light=.5+.5*dot(n,normalize(vec3(-.63,.83,.63)));
      vec3 cold=mix(vec3(.165,.24,.78),vec3(.12,.89,1.),smoothstep(-.58,.57,bands));
      cold+=vec3(.02,.139,.045)*(smoothstep(.32,.38,sin(bands*24.25))+.39*sin(bands*68.1));
      cold=mix(cold,vec3(.92,.994,1.),(1.-smoothstep(.016,.12,abs(bands-.321)))*.56);
      vec3 warm=mix(vec3(.74,.15,.63),vec3(1.,.72,.38),light)+.018*sin(bands*38.);
      vec3 c=mix(warm,cold,ocean);
      c=mix(vec3(.192,.113,.49),c,smoothstep(.05,.803,light));
      float fres=pow(1.-clamp(dot(n,normalize(eye)),0.,1.),2.23);
      c+=fres*vec3(.57,.624,.557);
      gl_FragColor=vec4(c,1.);
    }`,
    })
  )
  system.add(globe)
  if (gas) {
    const disc = group(system)
    disc.rotation.x = -0.57
    for (const [distance, thick, color] of [
      [1.25, 0.036, 0xb6efff],
      [1.46, 0.15, 0xfff5cc],
      [1.534, 0.06, 0xffcc99],
      [1.591, 0.022, 0xffeedf],
      [1.76, 0.12, 0x9c9bff],
      [1.83, 0.013, 0xe3e1ff],
    ]) {
      const m = new T.MeshBasicMaterial({ color, side: T.DoubleSide, fog: false })
      ring(disc, m, 0, 0, 0, distance * r, thick * r, true, 128)
    }
  }
}
function firmament(scene, rnd, updates) {
  const dome = new T.Mesh(
    new T.SphereGeometry(190, 64, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 u; void main(){u=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 u;
    void main(){
      vec3 d=normalize(u);
      float h=max(0.,d.y);
      float a=atan(d.x,d.z);
      vec3 blue=mix(vec3(.32,.5,.995),vec3(.286,.156,.68),smoothstep(.0,.273,h));
      blue=mix(blue,vec3(.036,.055,.241),smoothstep(.21,.94,h));
      float h1=h-.32-.126*sin(3.*a+.6)-.017*cos(11.*a);
      float band=exp(-abs(h1)*9.);
      float wave=.5+.5*sin(7.*a+1.32*cos(19.*h+a*3.));
      vec3 c=blue+vec3(.29,.007,.067)*band*(.489+.5*wave);
      c+=vec3(.063,.134,.165)*pow(1.-abs(d.y),10.);
      c+=vec3(.27,.06,.036)*smoothstep(-.21,.016,d.y)*(1.-smoothstep(.0,.166,h));
      if(d.y<0.) c=mix(c,vec3(.071,.045,.267),smoothstep(.005,.4,-d.y));
      gl_FragColor=vec4(c,1.);
    }`,
    })
  )
  dome.renderOrder = -12
  scene.add(dome)
  const dots = [],
    colors = []
  const glints = group(scene)
  for (let i = 0; i < 3390; i++) {
    const a = TAU * rnd(),
      y = rnd() * 1.42 - 0.391,
      r = Math.sqrt(Math.max(0, 1 - y * y)),
      rad = 112 + rnd() * 19
    const x = r * Math.cos(a) * rad,
      z = r * Math.sin(a) * rad
    dots.push(x, y * rad, z)
    const b = 0.43 + rnd() * 0.57
    colors.push(b * 0.88, b * 0.98, b)
    if (i < 162) {
      const f = group(glints, x, y * rad, z)
      f.lookAt(0, 0, 0)
      const k = 0.07 + rnd() * 0.36
      const c = [0xd2fff7, 0xffed96, 0xfab7fa, 0xaae7ff][i % 4]
      ball(f, c, 0, 0, 0, k * 0.38, k * 0.38, k * 0.38, 7)
      box(f, c, 0, 0, 0, k * 0.143, k * 2.18, k * 0.08)
      box(f, c, 0, 0, 0, k * 1.67, k * 0.162, k * 0.08)
    }
  }
  const str = new T.BufferGeometry()
  str.setAttribute('position', new T.Float32BufferAttribute(dots, 3))
  str.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const stars = new T.Points(
    str,
    new T.PointsMaterial({ size: 1.58, sizeAttenuation: false, vertexColors: true, fog: false })
  )
  scene.add(stars)
  fuse(glints, 'flat', false, false)
  glints.children[0].material = glints.children[0].material.clone()
  glints.children[0].material.fog = false
  updates.push((t) => {
    stars.rotation.y = glints.rotation.y = t * 0.002
  })
  planet(scene, -28.4, 23.47, -78.6, 18.47, 0.344)
  planet(scene, 48, 22, 61, 11.11, -0.09, false)
  planet(scene, 49, 16, -64, 5.23, -0.09, false)
  // Slow tumbling asteroids outside the station.
  const belt = group(scene)
  for (let i = 0; i < 88; i++) {
    const a = (i * TAU) / 88,
      rad = 47 + rnd() * 25,
      r = 0.32 + rnd() ** 2 * 2.12
    const rock = solid(
      belt,
      new T.DodecahedronGeometry(r, 0),
      [0x8794f6, 0xc797fc, 0x6252b3][i % 3],
      Math.sin(a) * rad,
      13 + Math.sin(a * 3.1) * 9 + rnd() * 9,
      Math.cos(a) * rad,
      1.29,
      1,
      0.79
    )
    rock.rotation.set(rnd() * PI, rnd() * PI, rnd() * PI)
  }
  fuse(belt, 'dull', false, false)
  updates.push((t) => {
    belt.rotation.y = t * 0.0085
    belt.position.y = Math.sin(t * 0.28) * 0.7
  })
}
function deckTexture() {
  return canvasTex(BX * 96, BZ * 96, (c, w, h) => {
    c.translate(w / 2, h / 2)
    c.scale(48, 48)
    const path = (points, color, width, fill = false) => {
      c.beginPath()
      points.forEach(([x, z], i) => {
        if (!i) c.moveTo(x, z)
        else c.lineTo(x, z)
      })
      if (fill) {
        c.fillStyle = color
        c.fill()
      } else {
        c.strokeStyle = color
        c.lineWidth = width
        c.stroke()
      }
    }
    const arc = (x, z, r, color, width = 0, from = 0, to = TAU) => {
      c.beginPath()
      c.arc(x, z, r, from, to)
      if (width) {
        c.strokeStyle = color
        c.lineWidth = width
        c.stroke()
      } else {
        c.fillStyle = color
        c.fill()
      }
    }
    c.fillStyle = '#435895'
    c.fillRect(-BX, -BZ, 2 * BX, 2 * BZ)
    for (let i = -BX; i < BX; i += 4)
      for (let j = -BZ; j < BZ; j += 4) {
        const tint = ((i + j) / 4) % 2 === 0 ? '#b6d2f9' : '#aac8f2'
        const pts = [
          [i + 0.07, j + 0.3],
          [i + 0.31, j + 0.07],
          [i + 3.7, j + 0.07],
          [i + 3.93, j + 0.3],
          [i + 3.93, j + 3.7],
          [i + 3.7, j + 3.93],
          [i + 0.3, j + 3.93],
          [i + 0.07, j + 3.7],
          [i + 0.07, j + 0.3],
        ]
        path(pts, tint, 0, true)
        path(pts, '#e1f3ff', 0.055)
        for (const x of [i + 0.34, i + 3.66])
          for (const z of [j + 0.34, j + 3.66]) arc(x, z, 0.059, '#728cca')
        for (let k = 0; k < 6; k++)
          path(
            [
              [i + 1.49 + k * 0.175, j + 3.51],
              [i + 1.49 + k * 0.175, j + 3.69],
            ],
            '#728cca',
            0.083
          )
      }
    for (const j of both) {
      path(
        [
          [j * 20, -16.89],
          [j * 15, -16.89],
          [j * 10, -11.89],
          [j * 10, -4],
          [j * 5.99, 0],
          [j * 10, 4],
          [j * 10, 11.89],
          [j * 15, 16.89],
          [j * 20, 16.89],
        ],
        '#627fc9',
        1.137
      )
      for (const s of both) {
        const y = s * 16.33
        path(
          [
            [j * 15.7, y],
            [j * 6.17, y],
            [j * 1.7, s * 11.86],
            [j * 1.7, s * 5.96],
          ],
          '#eefaff',
          0.095
        )
        path(
          [
            [j * 15.6, s * 15.3],
            [j * 6.4, s * 15.3],
            [j * 3.35, s * 12.25],
          ],
          '#6687ce',
          0.214
        )
      }
    }
    for (const [x, z] of pads) arc(x, z, 1.65, '#167f9b', 0.2)
    for (const [x, z] of springs) arc(x, z, 1.78, '#7f6dcf', 0.24)
    for (const [r, col] of [
      [4.46, '#f6feff'],
      [4.24, '#4452a8'],
      [4.03, '#65f8ff'],
      [3.89, '#2f448f'],
      [3.17, '#5666b8'],
      [2.99, '#303c82'],
      [2.42, '#61f2ff'],
      [2.23, '#5866bf'],
    ])
      arc(0, 0, r, col)
    for (let j = 0; j < 36; j++) {
      const a = (j * TAU) / 36
      arc(0, 0, 3.57, j % 3 === 0 ? '#ffbb30' : '#ccf7ff', j % 3 === 0 ? 0.397 : 0.179, a + 0.025, a + 0.123)
    }
    path(
      Array.from({ length: 10 }, (_, i) => {
        const a = (i * PI) / 5,
          r = i % 2 ? 0.92 : 1.95
        return [Math.sin(a) * r, -Math.cos(a) * r]
      }),
      '#fffacc',
      0,
      true
    )
    c.lineJoin = 'round'
    for (const j of both)
      for (let i = 0; i < 4; i++) {
        const z = j * (6.27 + 1.949 * i)
        path(
          [
            [-0.62, z + 0.429 * j],
            [0, z],
            [0.62, z + 0.429 * j],
          ],
          '#f6fdff',
          0.203
        )
      }
  })
}
function bulkhead(g, lum, x, z, w, d, h, c) {
  const base = group(g, x, 0, z),
    trim = group(lum, x, 0, z)
  if (w < d) {
    const v = d
    d = w
    w = v
    base.rotation.y = trim.rotation.y = PI / 2
  }
  box(base, dark, 0, h * 0.5, 0, w - 0.02, h, d - 0.032, 0.146)
  box(base, steel, 0, 0.122, 0, w + 0.038, 0.231, d + 0.035, 0.086)
  box(base, white, 0, h - 0.147, 0, w, 0.291, d, 0.134, 2)
  box(base, c, 0, h - 0.097, 0, w * 0.53, 0.211, d + 0.024, 0.062)
  for (const s of both) {
    const f = group(base, 0, 0, (s * d) / 2)
    const l = group(trim, 0, 0, (s * d) / 2)
    f.rotation.y = l.rotation.y = s < 0 ? PI : 0
    box(f, 0x394d88, 0, h * 0.512, 0.023, w - 0.264, h - 0.474, 0.077, 0.038)
    box(f, c, 0, h * 0.521, 0.069, w * 0.556, h - 0.552, 0.069, 0.033)
    for (const j of both) {
      box(f, white, (w / 2 - 0.427) * j, h * 0.5, 0.032, 0.465, h - 0.134, 0.206, 0.078)
      box(f, night, (w / 2 - 0.427) * j, h * 0.472, 0.145, 0.227, h * 0.313, 0.054, 0.024)
      box(l, aqua, (w / 2 - 0.427) * j, h * 0.472, 0.179, 0.079, h * 0.216, 0.025)
      for (let i = 0; i < 3; i++)
        box(f, white, (0.772 + i * 0.172) * j, h * 0.52, 0.117, 0.079, 0.241, 0.026).rotation.z = -j * 0.48
    }
    tube(f, dark, 0, h * 0.52, 0.14, 0.367, 0.121, 8)
    star(l, 0xfff7ce, 0, h * 0.52, 0.217, 0.231)
  }
  for (const j of both) {
    box(base, c, w * 0.5 * j, h * 0.554, 0, 0.053, h * 0.441, d * 0.709, 0.024)
    box(trim, aqua, w * 0.507 * j, h * 0.554, 0, 0.053, 0.059, d * 0.543)
  }
}
function reactor(g, lum, x, z, h, c) {
  const a = group(g, x, 0, z),
    l = group(lum, x, 0, z)
  box(a, dark, 0, h * 0.5, 0, 1.427, h, 1.427, 0.164)
  box(a, c, 0, h * 0.505, 0, 1.466, h * 0.765, 1.466, 0.21)
  for (const i of [0, 1]) {
    const y = i === 0 ? 0.148 : h - 0.148
    box(a, steel, 0, y, 0, 1.56, 0.289, 1.56, 0.098)
    box(a, white, 0, y + 0.044, 0, 1.576, 0.121, 1.576, 0.054)
  }
  for (let i = 0; i < 4; i++) {
    const b = group(a),
      t = group(l)
    b.rotation.y = t.rotation.y = (i * PI) / 2
    box(b, night, 0, h * 0.5, 0.719, 1.186, h - 0.534, 0.104, 0.048)
    for (let j = -1; j < 2; j++)
      box(t, c, j * 0.283, h * 0.5, 0.786, 0.195, (h - 0.654) * (j === 0 ? 0.85 : 0.67), 0.041, 0.018)
  }
  cyl(a, dark, 0, h + 0.029, 0, 0.41, 0.436, 0.087, 8)
  tor(l, aqua, 0, h + 0.086, 0, 0.31, 0.041, true, 16, 5)
}
function tower(g, lum, x, z, k = 1) {
  const a = group(g, x, 0, z),
    l = group(lum, x, 0, z)
  a.scale.setScalar(k)
  l.scale.setScalar(k)
  cyl(a, dark, 0, 0.412, 0, 0.777, 0.965, 0.824, 8)
  cyl(a, steel, 0, 2.24, 0, 0.513, 0.781, 3.169, 8)
  for (let i = 0; i < 4; i++) {
    const s = group(a),
      t = group(l)
    s.rotation.y = t.rotation.y = PI * 0.5 * i
    box(s, dark, 0, 2.263, 0.582, 0.523, 2.345, 0.176, 0.084)
    box(t, aqua, 0, 2.463, 0.685, 0.183, 1.752, 0.053, 0.024)
  }
  cyl(a, dark, 0, 3.83, 0, 0.793, 0.539, 0.696, 8)
  cyl(a, amber, 0, 4.16, 0, 0.784, 0.811, 0.266, 8)
  ball(l, aqua, 0, 4.325, 0, 0.531, 0.295, 0.531)
}
function rocket(g, lum, x, z, k, yaw) {
  const a = group(g, x, -1, z),
    l = group(lum, x, -1, z)
  a.scale.setScalar(k)
  l.scale.setScalar(k)
  a.rotation.y = l.rotation.y = yaw
  cyl(a, dark, 0, 0.573, 0, 4.935, 5.442, 1.997, 24)
  tor(l, aqua, 0, 1.247, 0, 5.017, 0.138, true, 28)
  for (const s of both) {
    const b = group(a, s * 2.115, 1.85, 0)
    cyl(b, 0xb7d3ff, 0, 3, 0, 0.773, 0.819, 5.87)
    cyl(b, coral, 0, 6.724, 0, 0.127, 0.779, 1.647)
    ball(b, coral, 0, 7.52, 0, 0.144)
    cyl(b, amber, 0, 0.734, 0, 0.859, 0.868, 0.619)
    cyl(b, dark, 0, 0, 0, 0.599, 0.877, 0.721)
    const wing = group(a, 1.365 * s, 2.065, 0)
    wing.rotation.y = s > 0 ? 0 : PI
    poly(
      wing,
      coral,
      [
        [0, 3.985],
        [1.841, 1.466],
        [1.88, -0.131],
        [0, 0.958],
      ],
      0,
      0,
      -0.641,
      1.234,
      0.084
    )
  }
  cyl(a, 0x5c67ad, 0, 2.019, 0, 1.31, 1.639, 1.564)
  cyl(a, white, 0, 7.616, 0, 1.87, 1.655, 10.77, 32)
  cyl(a, coral, 0, 13.45, 0, 1.692, 1.879, 0.969, 32)
  cyl(a, 0xff6742, 0, 15.32, 0, 0.324, 1.711, 2.888, 32)
  ball(a, coral, 0, 16.698, 0, 0.365, 0.523, 0.366)
  cyl(a, amber, 0, 4.037, 0, 1.773, 1.749, 0.681, 32)
  for (const h of [3.112, 5.091, 11.723]) tor(a, steel, 0, h, 0, 1.669 + h * 0.016, 0.078, true, 28, 6)
  tube(a, dark, 0, 9.818, 1.746, 0.954, 0.371)
  tube(a, 0x307dd1, 0, 9.818, 1.982, 0.778, 0.178)
  tor(a, aqua, 0, 9.818, 2.092, 0.7, 0.076)
  ball(l, 0xc0fcff, -0.224, 10.047, 2.109, 0.277, 0.186, 0.042)
  star(a, p.orange, 0, 6.976, 1.764, 0.789)
  box(a, dark, -3.635, 8.26, -2.33, 1.024, 15.29, 1.139)
  for (let h = 3; h <= 15; h += 2.7) {
    box(a, steel, -3.629, h, -2.33, 1.143, 0.381, 1.333)
    box(a, steel, -1.866, h, -2.33, 3.23, 0.316, 0.589)
    box(l, 0xff8169, -3.656, h + 0.139, -1.61, 0.876, 0.284, 0.266)
  }
}
function dish(g, scene, x, z, k, updates) {
  const base = group(g, x, -0.47, z)
  base.scale.setScalar(k)
  cyl(base, dark, 0, 1, 0, 1.693, 2.323, 2.22, 12)
  cyl(base, white, 0, 3.36, 0, 0.579, 1.562, 3.471, 12)
  for (const h of [2.6, 4.919]) tor(base, amber, 0, h, 0, h === 2.6 ? 1.293 : 0.686, 0.125, true, 14)
  const dish = group(scene, x, k * 5, z)
  dish.scale.setScalar(k)
  const bowl = group(dish)
  bowl.rotation.x = 0.839
  cyl(bowl, white, 0, 0.76, 0, 3.42, 1.01, 1.537, 32)
  cyl(bowl, 0x8893cc, 0, 1.516, 0, 3.269, 3.303, 0.189, 32)
  tor(bowl, 0xcdfff8, 0, 1.586, 0, 3.311, 0.132, true, 36)
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3
    rod(bowl, dark, [Math.sin(a) * 2.791, 1.6, Math.cos(a) * 2.791], [0, 3.597, 0], 0.072)
  }
  cyl(bowl, amber, 0, 3.748, 0, 0.198, 0.345, 0.716)
  ball(bowl, coral, 0, 4.145, 0, 0.174)
  fuse(dish, 'gloss', false, false)
  updates.push((t) => {
    dish.rotation.y = Math.atan2(-x, -z) + Math.sin(t * 0.448 + x) * 0.87
  })
}
function station(g, l, x, z, yaw, scale) {
  const a = group(g, x, -1.426, z),
    strip = group(l, x, -1.426, z)
  a.rotation.y = strip.rotation.y = yaw
  a.scale.setScalar(scale)
  strip.scale.setScalar(scale)
  cyl(a, 0x485288, 0, 1, 0, 4.967, 5.293, 2.654, 16)
  cyl(a, white, 0, 3.272, 0, 4.681, 4.867, 2.27, 16)
  cyl(a, night, 0, 4.663, 0, 4.722, 4.681, 1.73, 16)
  cyl(a, white, 0, 5.744, 0, 4.229, 5.057, 0.895, 16)
  ball(a, 0x4e75c4, 0, 5.589, 0, 3.91, 2.784, 3.91)
  for (let i = 0; i < 16; i++) {
    const f = group(strip)
    f.rotation.y = (TAU * (i + 0.5)) / 16
    box(f, i % 4 === 0 ? 0xffef95 : 0x8ef9ff, 0, 4.674, 4.671, 1.381, 0.661, 0.058)
  }
  tor(strip, aqua, 0, 1.867, 0, 4.973, 0.112, true, 32, 6)
  box(a, dark, 0, 2.662, 4.97, 3.28, 3.688, 0.683, 0.287)
  box(a, steel, 0, 2.768, 5.234, 2.87, 3.359, 0.356, 0.154)
  box(a, night, 0, 2.787, 5.421, 0.067, 3.326, 0.069)
  for (const s of both) box(strip, amber, s * 1.451, 3.316, 5.395, 0.113, 1.799, 0.086)
  star(a, amber, 0, 5.941, 4.721, 0.837)
}
function solar(g) {
  for (const s of both) {
    box(g, steel, s * 3.54, 0, 0, 4.28, 0.305, 0.348)
    box(g, amber, s * 5.463, 0, 0, 5.755, 3.428, 0.132)
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j <= 1; j++)
        box(g, (i + j) % 2 ? 0x314996 : 0x324ecd, s * 5.463 + i * 1.075, j * 1.083, 0, 1.028, 1.033, 0.17)
  }
}
function satellite(scene, updates) {
  const a = group(scene)
  solar(a)
  cyl(a, white, 0, 0, 0, 1.421, 1.421, 3.24, 12)
  for (const s of both) {
    cyl(a, dark, 0, s * 1.612, 0, 1.462, 1.462, 0.383, 12)
    cyl(a, amber, 0, s * 0.79, 0, 1.455, 1.455, 0.166, 12)
  }
  tube(a, dark, 0, 0, 1.339, 0.769, 0.392)
  tube(a, aqua, 0, 0, 1.581, 0.427, 0.211)
  cyl(a, steel, 0, 2.237, 0, 1.074, 0.362, 0.883)
  rod(a, dark, [0, 2.5, 0], [0, 3.36, 0], 0.086)
  ball(a, coral, 0, 3.377, 0, 0.25)
  fuse(a, 'gloss', false, false)
  updates.push((t) => {
    const u = t * 0.081 - 3.056
    a.position.set(Math.sin(u) * 42, 15.86 + 3.5 * Math.sin(u * 2.9), Math.cos(u) * 43)
    a.rotation.set(0.291, PI + u, 0.294 + 0.228 * Math.cos(t * 0.27), 'YXZ')
  })
}
export function createOrbit(scene) {
  const rnd = rng(48622),
    updates = []
  scene.fog = new T.FogExp2(0xa39ce6, 0.0091)
  const sun = lights(scene, true)
  sun.color.set(0xfffaff)
  const land = group(scene),
    scenery = group(scene),
    outer = group(scenery),
    props = group(scene),
    details = group(scene),
    lum = group(scene),
    skyLum = group(scenery),
    inlay = group(details)
  firmament(scene, rnd, updates)
  // The distant landmarks and their animations retain their proportions.
  scenery.scale.set(BX / 22, 1.24, BZ / 18)
  const floor = new T.Mesh(
    new T.PlaneGeometry(2 * BX, 2 * BZ),
    new T.MeshLambertMaterial({ map: deckTexture() })
  )
  floor.rotation.x = -PI / 2
  floor.receiveShadow = true
  scene.add(floor)
  box(land, dark, 0, -1.016, 0, BX * 2 + 0.26, 1.922, BZ * 2 + 0.2, 0.389)
  box(land, steel, 0, -0.552, 0, BX * 2 + 0.38, 0.899, BZ * 2 + 0.326, 0.212)
  for (const s of both) {
    box(land, 0x5659a5, (BX - 3) * s, 0.981, 0, 6, 1.967, 11.99, 0.106)
    box(land, 0xc5d6fb, (BX - 3) * s, 1.82, 0, 6.02, 0.314, 12, 0.079)
    box(lum, aqua, (BX - 6) * s, 1.464, 0, 0.084, 0.127, 11.81)
    for (let i = -3; i <= 3; i++) {
      const y = i * 1.684
      box(land, steel, (BX - 3) * s, 1.971, y, 5.91, 0.052, 1.63)
      for (const j of both) box(land, white, (BX - 3 + 1.392 * j) * s, 1.99, y, 2.617, 0.031, 1.54)
      box(lum, aqua, (BX - 3) * s, 2.016, y, 0.13, 0.02, 1.05)
    }
    tower(props, inlay, (BX - 1.35) * s, 0, 0.681)
    for (const j of both) {
      const ramp = group(land, (BX - 3) * s, 1, 9 * j)
      ramp.rotation.x = j * Math.atan(1 / 3)
      box(ramp, 0x666fb3, 0, -0.304, 0, 6, 0.6, 6.324)
      for (let k = -5; k <= 5; k++)
        box(ramp, k % 2 ? 0x617dba : 0x829dd6, 0, -0.042, k * 0.574, 5.95, 0.114, 0.55)
      for (const side of both) {
        box(ramp, amber, side * 2.67, 0.017, 0, 0.288, 0.034, 6.311)
        for (let i = -1; i <= 1; i++)
          box(ramp, white, side * 0.548, 0.032, i * 1.446, 0.201, 0.057, 1.418).rotation.y = side * j * 0.916
      }
      tower(props, inlay, (BX - 1.3) * s, (BZ - 1.51) * j)
    }
    for (let k = -8; k <= 8; k++) {
      const x = (BX - 0.08) * s,
        z = k * 3,
        y = terrain(x, z)
      box(land, dark, x, y + 0.419, z, 0.284, 0.912, 0.294, 0.047)
      box(lum, aqua, x, y + 0.861, z, 0.238, 0.139, 0.255)
      if (k < 8) {
        rod(lum, 0x8cffff, [x, y + 0.651, z], [x, terrain(x, z + 3) + 0.651, z + 3], 0.054)
        rod(land, dark, [x, y + 0.219, z], [x, terrain(x, z + 3) + 0.219, z + 3], 0.073)
      }
    }
    for (let i = -7; i <= 7; i++) {
      const x = i * 3.992,
        z = s * (BZ - 0.084)
      box(land, dark, x, 0.378, z, 0.323, 0.93, 0.303, 0.053)
      box(lum, aqua, x, 0.842, z, 0.248, 0.134, 0.256)
    }
    box(lum, aqua, 0, 0.677, s * (BZ - 0.117), BX * 2 - 0.11, 0.085, 0.091)
    box(land, dark, 0, 0.227, s * (BZ - 0.117), BX * 2 - 0.11, 0.14, 0.108)
    for (let i = -2; i <= 2; i++) {
      const a = group(outer, 38 * s, 0.521, i * 13.9)
      a.rotation.y = (-s * PI) / 2
      a.rotation.x = -0.439
      solar(a)
      box(a, dark, 0, -1, 0, 3.93, 6.72, 1.682, 0.323)
    }
  }
  for (const args of current.walls) bulkhead(props, inlay, ...args)
  for (const args of current.stacks) reactor(props, inlay, ...args)
  addStations(land, details)
  // Each skyline landmark has a different silhouette to help navigation.
  rocket(outer, skyLum, 13.344, -25.7, 1.061, -0.394)
  rocket(outer, skyLum, -29, 11.76, 0.79, 1.431)
  station(outer, skyLum, -0.266, -28.688, 0, 1.102)
  station(outer, skyLum, 8.07, 27.617, PI, 0.974)
  station(outer, skyLum, 29.13, -6.667, -PI * 0.5, 1.067)
  station(outer, skyLum, -28.599, -9.647, PI * 0.5, 0.931)
  dish(outer, scenery, -14.3, -24, 1.13, updates)
  dish(outer, scenery, 27.43, 8.643, 0.943, updates)
  dish(outer, scenery, -7.17, 25.24, 1.59, updates)
  satellite(scene, updates)
  for (let i = 0; i < 27; i++) {
    const a = ((i + 0.13) * TAU) / 27
    const x = 37 * Math.sin(a),
      z = 36 * Math.cos(a),
      h = 3 + rnd() * 7
    const st = group(outer, x, 0, z)
    cyl(st, 0x5a6296, 0, h * 0.5 - 4, 0, 1.516, 2.039, h + 8, 8)
    cyl(st, white, 0, h + 0.254, 0, 1.623, 1.647, 0.606, 8)
    cyl(st, steel, 0, h + 1.638, 0, 0.088, 0.231, 2.365, 10)
    ball(skyLum, p.pink, x, h + 2.937, z, 0.187, 0.196, 0.187, 8)
    tor(skyLum, i % 2 ? aqua : amber, x, h - 0.934, z, 1.541, 0.089, true, 12, 5)
  }
  fuse(skyLum, 'flat', false, false)
  fuse(land, 'dull', true)
  fuse(props, 'skin', true)
  fuse(outer, 'dull', false, false)
  fuse(lum, 'flat', false, false)
  fuse(inlay, 'flat', false, false)
  return {
    land,
    props,
    outer,
    details,
    update(t) {
      for (const f of updates) f(t)
    },
  }
}
