import { T, V, P, Kit, loft } from './kit.js'
import { random } from './space.js'
import { white, warm, pearl, dark, sides } from './harbor-detail.js'
import { portHills } from './harbor-vista.js'

const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos
const warmBulb = new T.Color(2.18, 1.364, 0.561)

// Forty-two flush jets. Position depends on launch time: changes in nozzle
// pressure travel up through the jet while older droplets fall ballistically.
// Spray, fine mist and the thin stream cores share a single clock.
const sprayVS = `
  uniform float clock;
  varying vec3 tint;
  varying float strength,fringe;
  void main(){
    float i=position.x;
    float s=sign(position.z);
    float side=.5+.5*s;
    float jitter=fract(position.y*517.381+s*.137+i*.87);
    float seed=fract(position.y*24.531+i*.68);
    float age=fract(position.y+clock/3.04)*3.04;
    #ifdef CORE
      age=position.y*3.04;
    #endif
    float start=clock-age;
    float wave=.5+.5*sin(i*.654+start*2.872);
    float fan=.5+.5*sin(start*1.033+.545*abs(i)+s);
    float breath=.5+.5*sin(.713*start);
    float crest=pow(.5+.5*cos(start*1.711-.46*abs(i)),2.);
    float nozzle=4.84+3.91*wave+2.97*crest+1.25*fan;
    float peak=1.-smoothstep(.3,9.8,abs(i));
    nozzle+=side*peak*(2.292*breath+.386);
    nozzle=mix(nozzle,4.178+2.89*fan,.28*(1.-side));
    float vx=.49*sin(start*.973+.378*i)+s*.417*fan;
    float vz=-s*(1.16+.962*wave);
    #ifndef CORE
      float spread=.8*pow(seed,4.)+.066;
      vx+=spread*(jitter-.5)*2.37;
      vz+=spread*(fract(seed*21.687)-.5)*1.526;
      nozzle*=.951+.09*fract(seed*5.471);
    #endif
    vec3 p=vec3(i*2.11+vx*age,nozzle*age-4.905*age*age,1.57*s+vz*age);
    float height=p.y;
    p.y=max(.02,height);
    vec4 mv=modelViewMatrix*vec4(p,1.);
    float sweep=.5+.5*sin(i*.251+s*.42-clock*.84);
    float phase=.5+.5*cos(.317*clock+.25*i);
    vec3 cold=mix(vec3(.104,.456,1.52),vec3(.132,1.059,1.33),sweep);
    vec3 amber=mix(vec3(1.373,.087,.335),vec3(1.425,.899,.189),sweep);
    vec3 col=mix(cold,amber,smoothstep(.241,.883,phase));
    col=mix(col,vec3(.858,.962,1.),.104+.39*smoothstep(1.,8.7,height));
    tint=col;
    strength=(1.-smoothstep(63.,151.,-mv.z))*smoothstep(-.031,.076,height);
    #ifdef CORE
      // The stream's cross section flares and softens as the water falls.
      fringe=(abs(position.z)-1.5)*2.;
      float breadth=.068+.158*age+.029*sin(height*8.3+clock*4.71);
      mv.x+=fringe*max(.025,breadth);
      strength*=.745*(1.-smoothstep(.056,1.16,age));
    #else
      float mist=step(.784,seed);
      fringe=mist;
      strength*=(.48+.437*jitter)*(1.-.468*smoothstep(.12,1.194,age));
      strength*=mix(1.,.088,mist);
      float size=mix(14.8+14.6*seed,123.+135.*jitter,mist);
      gl_PointSize=clamp(size*projectionMatrix[1][1]/max(1.,-mv.z),1.12,14.+32.*mist);
      if(height<0.)gl_PointSize=0.;
    #endif
    gl_Position=projectionMatrix*mv;
  }`
function fountain(scene, street) {
  const time = { value: 0 },
    k = new Kit(),
    rnd = random(34658)
  const sprays = [],
    lines = [],
    indices = []
  for (let i = -10; i <= 10; i++)
    for (const s of sides) {
      const x = 2.11 * i,
        z = s * 1.57
      k.cyl(x, 0.014, z, 0.211, 0.23, 0.025, 0x657179, 'metal', 12)
      k.cyl(x, 0.031, z, 0.162, 0.164, 0.009, 0x192639, 'solid', 12)
      k.cyl(x, 0.042, z, 0.096, 0.096, 0.018, i % 3 ? 0x79d1ff : 0xd3a7ff, 'light', 10)
      k.plane(x, 0.059, z, 1.46, 1.46, i % 3 ? 0x238cd1 : 0x805db8, 'glow', 0, -P)
      k.plane(x, 0.217, z, 1.103, 1.253, i % 3 ? 0x469bd2 : 0xb170e4, 'glow')
      for (let j = 0; j < 276; j++) sprays.push(i, (j + rnd()) / 276, s)
      for (let j = 0; j <= 31; j++) {
        const offset = lines.length / 3
        lines.push(i, j / 77, s, i, j / 77, 2 * s)
        if (j) indices.push(offset - 2, offset - 1, offset, offset - 1, offset + 1, offset)
      }
    }
  const park = k.build(scene, 13, 0, 241.72)
  park.name = '光影水秀 • Fountain Show'
  for (const isCore of [false, true]) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(isCore ? lines : sprays, 3))
    if (isCore) geo.setIndex(indices)
    geo.boundingSphere = new T.Sphere(V(0, 4.62, 0), 26.93)
    const material = new T.ShaderMaterial({
      uniforms: { clock: time },
      defines: isCore ? { CORE: 1 } : {},
      vertexShader: sprayVS,
      fragmentShader: `
        varying float strength,fringe;
        varying vec3 tint;
        void main(){
          float alpha=strength;
          #ifdef CORE
            alpha*=1.-smoothstep(.057,1.,abs(fringe));
          #else
            vec2 uv=gl_PointCoord-.5;
            alpha*=1.-smoothstep(.019,.244,dot(uv,uv));
          #endif
          gl_FragColor=vec4(tint,alpha);
        }`,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    })
    const spray = isCore ? new T.Mesh(geo, material) : new T.Points(geo, material)
    spray.renderOrder = 5
    spray.userData.noProbe = true
    park.add(spray)
  }
  for (const s of sides) street.glow(13, 241.72 + s * 1.57, 23.39, 1.425, '#417deb', 0.446)
  return (t, p) => {
    time.value = t
    park.visible = p.z > 75
  }
}

// A twin-deck harbour launch and its wash share the same position formula
// with the sea shader. Its lights appear in the normal planar reflection.
function launch(scene) {
  const k = new Kit()
  const hull = (rows, c) => k.mesh(loft(rows, 12, 'z', 0.481), 0, 0, 0, c)
  hull(
    [
      [-11.4, 0, 0, 0, 0.56],
      [-11.38, 2.623, 0.92, 0, 0.414],
      [-8.59, 2.85, 0.991, 0, 0.439],
      [5.734, 2.912, 1.113, 0, 0.482],
      [9.491, 2.001, 1.286, 0, 0.554],
      [12.671, 0.064, 1.322, 0, 0.716],
    ],
    0x182638
  )
  hull(
    [
      [-11.451, 0, 0, 0, 1.372],
      [-11.42, 2.72, 0.109, 0, 1.37],
      [6.343, 2.823, 0.141, 0, 1.537],
      [9.491, 2.002, 0.135, 0, 1.797],
      [12.672, 0.042, 0.119, 0, 2.059],
    ],
    0xd89458
  )
  k.box(0, 1.543, -1.11, 5.335, 0.294, 20.756, pearl)
  for (const [deck, y, w, d, z] of [
    [0, 2.632, 4.697, 15.49, -1.292],
    [1, 4.419, 4.167, 9.662, -0.432],
  ]) {
    k.box(0, y, z, w, 1.825, d, 0xd0c6b5)
    k.box(0, y + 0.02, z, w + 0.034, 1.173, d + 0.074, 0x1b3444)
    k.box(0, y + 0.93, z, w + 0.604, 0.189, d + 0.531, 0xe9e0d4)
    for (const s of sides) {
      const n = deck === 0 ? 11 : 7
      for (let i = 0; i < n; i++) {
        const v = (i - (n - 1) * 0.5) * 1.323 + z
        k.box(
          (w * 0.5 + 0.041) * s,
          y + 0.079,
          v,
          0.054,
          0.832,
          1.097,
          i % 4 === 1 ? 0x465660 : i % 3 === 1 ? 0xffcf88 : 0xffe7ae,
          'light'
        )
      }
      k.box((w * 0.5 + 0.031) * s, y + 0.799, z, 0.074, 0.062, d - 0.316, warm, 'light')
      k.box(s * 1.028, y + 0.141, z + d * 0.5 + 0.051, 1.668, 0.757, 0.062, 0x61869a)
      k.box(s * 1.028, y - 0.456, z + d * 0.5 + 0.051, 1.671, 0.145, 0.071, warmBulb, 'light')
      k.plane((w * 0.5 + 0.06) * s, y + 0.268, z, d * 1.026, 3.047, 0x936737, 'glow', s * P)
    }
  }
  for (const s of sides) {
    k.box(s * 2.656, 2.569, -10.28, 0.096, 2.023, 0.09, pearl)
    k.box(s * 2.673, 2.425, -2.132, 0.072, 0.063, 18.427, white)
    k.box(s * 2.21, 5.527, 4.259, 0.236, 0.148, 0.179, s < 0 ? 0xff3522 : 0x24fda2, 'light')
    k.plane(s * 2.241, 5.546, 4.194, 2.153, 1.342, s < 0 ? 0x961216 : 0x157654, 'glow', P)
    k.cyl(s * 1.036, 5.668, -3.802, 0.293, 0.362, 0.635, steelGrey, 'solid', 7)
    k.cyl(s * 1.036, 6.034, -3.802, 0.325, 0.331, 0.141, warm, 'solid', 7)
    k.box(s * 0.989, 5.479, 4.622, 0.471, 0.192, 0.117, white, 'light')
  }
  k.cyl(0, 6.558, 1.528, 0.068, 0.132, 2.593, pearl, 'solid', 6)
  k.box(0, 7.207, 1.528, 1.389, 0.087, 0.103, pearl)
  k.box(0, 7.912, 1.528, 0.162, 0.157, 0.156, warmBulb, 'light')
  k.plane(0, 7.918, 1.528, 2.695, 2.695, 0xbc925e, 'glow', P)
  k.box(0, 1.917, -10.48, 5.341, 0.521, 2.042, 0x334050)
  const boat = k.build(scene)
  boat.name = '海上巴士 • Harbour launch'
  return (t, p) => {
    boat.visible = p.z > 42
    boat.position.set(((t * 2.65 + 212) % 666) - 333, 0.089 * sin(1.476 * t), 333.8)
    boat.rotation.set(0.011 * sin(0.938 * t), P, 0.019 * cos(1.233 * t), 'YXZ')
  }
}
const steelGrey = 0x454b57
function gantry(k, x, z, a) {
  k.local(x, 0, z, a, () => {
    const rust = 0x854e42,
      ink = 0x303947
    for (const s of sides) {
      for (const b of sides) {
        k.rod([s * 4.72, 1, b * 5.03], [s * 2.871, 19.467, b * 3.473], 0.547, rust, 'solid', 5, 0.718)
        k.rod([s * 4.72, 1, b * 4.766], [s * 2.543, 16.476, -b * 3.172], 0.172, ink, 'solid', 5)
      }
      k.box(0, 18.044, s * 3.322, 6.718, 0.667, 0.773, rust)
      k.box(s * 2.601, 19.11, -7.329, 0.492, 0.769, 34.317, rust)
      k.rod([s * 2.489, 18.937, -4.099], [s * 2.362, 27.006, 0.015], 0.389, rust, 'solid', 5)
      k.rod([s * 2.489, 18.937, 4.102], [s * 2.362, 27.006, 0.015], 0.389, rust, 'solid', 5)
      k.rod([s * 2.448, 19.034, 8.872], [s * 2.362, 27.006, 0.015], 0.081, ink, 'solid', 4)
      k.rod([s * 2.448, 19.034, -23.728], [s * 2.362, 27.006, 0.015], 0.113, ink, 'solid', 4)
      k.rod([s * 2.448, 19.034, -14.994], [s * 2.362, 27.006, 0.015], 0.094, ink, 'solid', 4)
    }
    k.box(0, 19.91, 7.973, 5.538, 2.798, 4.141, 0x533c39)
    k.box(0, 19.846, -23.457, 5.713, 0.387, 0.757, rust)
    k.box(0, 27.07, 0, 5.57, 0.427, 0.629, rust)
    k.box(0, 27.692, 0, 0.57, 0.483, 0.57, 0xff3f24, 'light')
    k.box(0, 19.226, -24.447, 0.553, 0.42, 0.516, 0xffdd91, 'light')
    k.plane(0, 27.49, -0.41, 5.692, 5.692, 0xb91d0c, 'glow')
  })
}
function horizon(scene) {
  const k = new Kit(),
    rnd = random(11675)
  portHills(k, rnd)
  for (const s of sides) {
    k.box(243 * s, 0.814, 438, 354, 2.292, 19.2, 0x333b4a)
    for (let j = 0; j < 45; j++) {
      const x = s * (73 + j * 7.251),
        height = rnd(2.1, 9.42)
      k.box(x, height * 0.5, 437, rnd(4.5, 10.12), height, rnd(4.35, 12.91), rnd() < 0.66 ? 0x343947 : 0x524945)
      if (j % 6 === 1) k.cyl(x, height + 1.11, 438, 1.629, 1.629, 2.224, 0x6c727d, 'solid', 7)
      const light = j % 5 ? 0xffc877 : 0x7ccef4
      k.plane(x, 2.376, 428.174, rnd(0.46, 1.567), rnd(0.307, 0.666), light, 'light', pi)
      k.plane(x, 2.419, 428.116, 5.17, 3.185, j % 5 ? 0xc08e4e : 0x578faf, 'glow')
    }
    for (let j = 0; j < 5; j++) {
      const x = s * (107 + j * 47.12 + rnd(-15, 15))
      gantry(k, x, 429.441, rnd(0.586, 1.25) * s)
    }
    for (let j = 0; j < 3; j++) {
      const x = s * (23 + j * 60),
        z = rnd(304, 323)
      k.cyl(x, 0.477, z, 0.463, 0.941, 1.154, 0xae4e34, 'solid', 7)
      k.cyl(x, 1.411, z, 0.073, 0.108, 1.105, 0x534439, 'solid', 6)
      k.cyl(x, 2.059, z, 0.178, 0.178, 0.225, s < 0 ? 0xef5341 : 0x35fcb9, 'light', 6)
      k.plane(x, 2.059, z, 2.398, 2.298, s < 0 ? 0x982819 : 0x156644, 'glow')
    }
    // Cargo vessels moored beyond the launch route.
    const x = s * 91,
      z = 389 + s * 16
    k.local(x, 0, z, s * 0.183, () => {
      k.box(0, 2.16, 0, 55.1, 4.636, 9.484, 0x2c3140)
      k.box(0, 1.13, 0, 55.14, 0.237, 9.539, 0x843425)
      for (let i = 0; i < 8; i++) {
        const u = (i - 3.5) * 5.377 - 3.518
        k.box(u, 5.419, 0, 5.238, 2.563, 8.344, i % 3 ? 0x345463 : 0x7c4036)
        if (i % 5) k.box(u, 7.521, 0, 5.238, 1.644, 8.344, i % 2 ? 0x7a6353 : 0x754337)
        k.box(u, 4.333, -4.769, 0.394, 0.21, 0.236, warmBulb, 'light')
      }
      k.box(21.357, 8.472, 0, 6.81, 8.427, 7.727, 0xa7a5a3)
      k.box(21.357, 11.283, 0, 7.42, 1.328, 8.108, dark)
      k.box(21.357, 11.358, -4.181, 6.899, 0.42, 0.106, warm, 'light')
      k.box(23.274, 13.581, 0, 1.069, 3.271, 1.764, 0x743a36)
      k.box(23.274, 15.34, 0, 0.411, 0.413, 0.373, 0xff5e31, 'light')
    })
  }
  const bay = k.build(scene)
  bay.name = '港口远景 • Outer harbour'
  return bay
}

function seawall(scene, space, street) {
  const k = new Kit(),
    z = 269.42
  // A continuous low sill and four slender stainless cables leave a clear
  // view of the open water. Rail posts line up with the reflected beacons.
  k.box(0, 0.102, z, 335, 0.206, 0.578, 0x4b4647)
  k.box(0, 0.156, z - 0.296, 335, 0.048, 0.035, 0xffce8b, 'light')
  k.box(0, 0.213, z, 335, 0.066, 0.635, 0x636064, 'metal')
  k.box(0, 1.138, z, 335, 0.124, 0.175, 0x604536)
  for (const y of [0.362, 0.548, 0.734, 0.92, 1.06]) k.box(0, y, z, 335, 0.025, 0.029, 0x9ca4ac, 'metal')
  space.add(0, z, 335, 0.584, 1.197, 0, 'rail')
  for (let i = -40; i <= 40; i++) {
    const x = 1.2 + i * 4
    k.box(x, 0.648, z, 0.094, 0.944, 0.147, 0x86919d, 'metal')
    k.box(x, 0.282, z, 0.267, 0.139, 0.256, steelGrey)
    k.box(x, 1.169, z, 0.176, 0.134, 0.211, 0x818285, 'metal')
    k.box(x, 1.116, z - 0.106, 0.129, 0.039, 0.047, warmBulb, 'light')
    k.plane(x, 1.066, z - 0.151, 1.49, 1.575, 0x996533, 'glow')
    street.glow(x, z - 1.264, 1.959, 3.707, '#ffb66e', 0.569)
    const u = x + 2
    k.box(u, 0.638, z, 0.071, 0.911, 0.077, 0x636c77, 'metal')
    if (i % 12 === 0) {
      k.box(x, 0.793, z - 0.164, 0.337, 0.378, 0.157, 0x283f51)
      k.ring(x, 0.814, z - 0.311, 0.347, 0.087, 0xdb512c, 'solid', 0, 0, 24)
      for (let j = 0; j < 4; j++) {
        const a = j * P + pi / 4
        k.box(
          x + cos(a) * 0.347,
          0.814 + sin(a) * 0.347,
          z - 0.312,
          0.177,
          0.111,
          0.174,
          pearl,
          'solid',
          0,
          0,
          a
        )
      }
    }
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 24.635 + 0.92
    if (i === 0) continue
    k.local(x, 0, 266.21, 0.173 * sin(i * 3.7), () => {
      k.cyl(0, 0.056, 0, 0.253, 0.321, 0.108, 0x293948, 'solid', 9)
      k.cyl(0, 0.707, 0, 0.069, 0.093, 1.321, 0x637080, 'metal', 8)
      k.cyl(0, 1.374, 0, 0.154, 0.176, 0.23, steelGrey, 'solid', 8)
      k.box(0, 1.574, 0, 0.439, 0.281, 0.497, 0xafb7bb, 'metal', 0, -0.126)
      for (const s of sides) {
        k.cyl(s * 0.118, 1.613, 0.243, 0.086, 0.082, 0.168, dark, 'solid', 7, P - 0.127)
        k.cyl(s * 0.118, 1.624, 0.338, 0.059, 0.059, 0.064, 0x2d4055, 'glass', 7, P - 0.127)
        k.cyl(s * 0.081, 1.534, -0.294, 0.063, 0.072, 0.171, dark, 'solid', 7, P - 0.127)
      }
      k.box(0, 1.139, -0.111, 0.159, 0.209, 0.031, 0x17505f)
      k.box(0, 1.223, -0.133, 0.107, 0.041, 0.012, 0x7ae9e3, 'light')
    })
    space.add(x, 266.21, 0.527, 0.562, 1.71, 0, 'scope')
    street.shade(x, 266.21, 0.94, 0.833, 0.549)
  }
  const rail = k.build(scene)
  rail.name = '海风栈道 • Seafront walk'
  street.localReflection(rail, 94, 33)
  return rail
}

export function harborWater(scene, space, street) {
  const jets = fountain(scene, street)
  const horizonBand = horizon(scene)
  const ferry = launch(scene)
  const rail = seawall(scene, space, street)
  return (t, p) => {
    jets(t, p)
    ferry(t, p)
    horizonBand.visible = p.z > -5
    rail.visible = p.z > 54
  }
}
