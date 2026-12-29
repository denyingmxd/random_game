import * as T from 'three'
import { sin, cos, PI, max, min, clamp, distance, mix, smooth } from './geo.js'
import * as S from './shaders.js'

const value = (v) => ({ value: v })
const texture = (image, repeat = false) => {
  const tex = new T.Texture(image)
  tex.wrapS = T.RepeatWrapping
  tex.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
// Only signs are drawn as a text atlas. Vehicle bodies and monuments are 3-D.
export class Signs {
  constructor() {
    this.dict = new Map()
    this.c = document.createElement('canvas')
    this.c.width = this.c.height = 4096
    // Three compact strips leave the full-resolution portion for landmark
    // signs and clocks. The total still fits the original single texture.
    this.small = new Map()
    this.counts = [0, 0, 0]
    this.layout = [
      [1368, 144, 28, 28, 50],
      [2768, 96, 22, 42, 45],
      [3758, 128, 26, 32, 13],
    ]
    this.ctx = this.c.getContext('2d')
    this.tex = new T.CanvasTexture(this.c)
    this.tex.anisotropy = 4
    // Reserve a second sheet for district signs and wayfinding. UVs past
    // x=1 address this sheet, so all street objects stay in the same draw.
    const c = document.createElement('canvas')
    c.width=4096
    c.height=2048
    this.extra=c.getContext('2d')
    this.sheet=new T.CanvasTexture(c)
    this.sheet.anisotropy=4
    this.strips=new Map()
    this.used=0
    this.missed=[0,0,0]
    // Route vehicles are built on demand. Reserve their two plate slots
    // before optional storefronts fill the name atlas.
    for(const label of ['校 园','江 城'])this.plate(label,2,'#d29029','#16282a')
  }
  allocate(w,h,essential=false){
    let next=this.strips.get(h)
    if(!next || next.x+w>4096){
      if(this.used+h>(essential?2048:1748))return null
      next={x:0,y:this.used}
      this.used+=h
      this.strips.set(h,next)
    }
    const x=next.x,y=next.y
    next.x+=w
    this.sheet.needsUpdate=true
    return {x,y,box:[1+(x+1.5)/4096,1-(y+h-1.5)/2048,(w-3)/4096,(h-3)/2048]}
  }
  glyph(s,bg='#193848',color='#ffcf66'){
    const key=[s,bg,color].join('/')
    if(this.small.has(key))return this.small.get(key)
    const cell=this.allocate(48,48,true)
    if(!cell)return
    const c=this.extra
    c.fillStyle=bg;c.fillRect(cell.x,cell.y,48,48)
    c.textBaseline='middle';c.textAlign='center'
    c.fillStyle=color
    c.font='bold 34px Arial, "Microsoft Yahei",sans-serif'
    c.fillText(s,cell.x+24,cell.y+25.5,39)
    this.small.set(key,cell.box)
    return cell.box
  }
  plate(label, kind = 0, bg = '#10505a', color = '#fff') {
    const key = [kind, label, bg,color].join('|')
    if (this.small.has(key)) return this.small.get(key)
    const [top, w, h, cols, rows] = this.layout[kind],
      i = this.counts[kind]
    if(!label)return null
    const full=i>=cols*rows
    const pos=full?this.allocate(w,h):null
    if(full&&!pos){this.missed[kind]++;return null}
    this.counts[kind]++
    const x = full?pos.x:(i % cols) * w,
      y = full?pos.y:top + Math.floor(i / cols) * h,
      g = full?this.extra:this.ctx
    g.save()
    g.translate(x, y)
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillStyle = color
    g.font = 'bold ' + (h - 6) + 'px "Microsoft YaHei","PingFang SC",sans-serif'
    g.fillText(label, w * 0.5, h * 0.535, w - 8)
    g.restore()
    let box = pos?.box || [(x + 1.2) / 4096, 1 - (y + h - 1.2) / 4096, (w - 2.4) / 4096, (h - 2.4) / 4096]
    this.small.set(key, box)
    if(!full)this.tex.needsUpdate = true
    return box
  }
  // Two reserved rows on the existing atlas. These are original decorative
  // graphics for the displays, not claims about current tenants or events.
  poster(id) {
    if (!this.posters) this.posters = new Map()
    if (this.posters.has(id)) return this.posters.get(id)
    const g = this.ctx,
      index = this.posters.size,
      x = index * 153,
      y = 1224,
      w = 153,
      h = 144
    if (index >= 26) return this.get('江城印象')
    g.save()
    g.translate(x, y)
    g.beginPath()
    g.rect(0, 0, w, h)
    g.clip()
    const titles = [
      '冰 雪 世 界',
      '梦 想 乐 园',
      '东 湖 春 日',
      '江 城 之 夜',
      '珞 珈 初 夏',
      '城 市 之 光',
    ]
    const [a, b, c, d] = [
      ['#093b89', '#4bbee5', '#ddfaff', '#093577'],
      ['#6b1697', '#ee609a', '#ffcf78', '#541b7c'],
      ['#195a5d', '#a7bc97', '#ffe3a1', '#255b65'],
      ['#13256d', '#7157ac', '#ffc67a', '#212c66'],
      ['#254768', '#34b3ad', '#ebfce0', '#185e61'],
      ['#9c2e2f', '#db7f4d', '#fce980', '#862c3e'],
    ][id]
    const fill = g.createLinearGradient(0, 0, w, h)
    fill.addColorStop(0, a)
    fill.addColorStop(0.86, b)
    g.fillStyle = fill
    g.fillRect(0, 0, w, h)
    const dot = (u, v, r, color) => {
      g.fillStyle = color
      g.beginPath()
      g.arc(u, v, r, 0, PI * 2)
      g.fill()
    }
    const shape = (color, ...pts) => {
      g.fillStyle = color
      g.beginPath()
      for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1])
      g.closePath()
      g.fill()
    }
    dot(112, 78, 28, c)
    for (let k = 0; k < 26; k++)
      dot((k * 37) % 153, 53 + ((k * k * 11) % 53), k % 4 === 0 ? 1.2 : 0.65, '#ffffffaa')
    if (!id) {
      shape('#e6f5ff', -4, 102, 42, 65, 65, 87, 85, 52, 166, 123, 166, 151, -2, 151)
      shape('#84c7e4', -2, 109, 42, 65, 28, 96, 85, 52, 62, 100, 105, 71, 156, 112, 158, 140, -3, 146)
      shape('#3d74b0', -4, 114, 44, 95, 62, 106, 109, 85, 157, 117, 154, 151, -3, 144)
      shape('#d5f7ff', -1, 101, 32, 108, 134, 115, 154, 107, 161, 153, -5, 148)
      for (let i = 0; i < 12; i++) {
        const u = (i * 32) % 155,
          v = 131 + ((i * 7) % 9),
          t = ((i * 7) % 15) + 9
        shape(d, u - 6, v, u, v - t, u + 6, v)
      }
    } else if (id === 1) {
      g.strokeStyle = c
      g.lineWidth = 2
      g.beginPath()
      g.arc(94, 95, 38, 0, 2 * PI)
      g.stroke()
      for (let j = 0; j < 14; j++) {
        const t = (2 * PI * j) / 14
        const u = 94 + 38 * Math.cos(t),
          v = 95 + 38 * Math.sin(t)
        g.lineWidth = 0.86
        g.beginPath()
        g.moveTo(94, 95)
        g.lineTo(u, v)
        g.stroke()
        dot(u, v, 4.33, d)
        dot(u, v, 2.48, '#fff5c7')
      }
      shape(d, 72, 145, 94, 89, 116, 145, 111, 145, 94, 102, 77, 145)
      for (let k = 0; k < 4; k++) {
        const u = 5 + 13 * k,
          t = 67 + ((k * 27) % 47)
        g.fillStyle = d
        g.fillRect(u, t, 12, 75)
        shape(c, u - 3, t + 1, u + 6, t - 16, u + 15, t + 1)
      }
    } else if (id % 2) {
      for (let j = 0; j < 18; j++) {
        const u = 9 * j,
          t = 54 + ((j * 23) % 55)
        g.fillStyle = d
        g.fillRect(u, t, 7, 72)
        for (let k = t + 3; k < 116; k += 5) {
          g.fillStyle = c
          g.fillRect(u + 1, k, 2, 2)
        }
      }
      g.fillStyle = a
      g.fillRect(0, 117, w, 34)
      for (let j = 0; j < 17; j++) {
        g.fillStyle = j % 3 ? b : c
        g.fillRect((23 * j) % 129, 120 + ((7 * j) % 20), 8 + (j % 3) * 4, 1.5)
      }
    } else {
      for (let k = 0; k < 4; k++) {
        const height = 62 + k * 20
        g.fillStyle = k % 2 ? d : '#376b6a'
        g.beginPath()
        g.moveTo(0, 144)
        g.bezierCurveTo(39, height - 43, 91, height + 28, 157, height - 1)
        g.lineTo(156, 146)
        g.closePath()
        g.fill()
      }
      for (let k = 0; k < 19; k++)
        dot((k * 67) % 153, 71 + ((k * k * 7) % 65), (k % 3) + 1.5, k % 2 ? '#ffdfe2' : '#ffbda1')
    }
    g.fillStyle = '#fffbed'
    g.textAlign = 'center'
    g.font = 'bold 17px "Microsoft YaHei",sans-serif'
    g.fillText(titles[id], w / 2, 33, 130)
    g.font = '600 7px Arial'
    g.fillText(id === 0 ? 'SNOW  PARK' : id === 1 ? 'DREAM  CITY' : 'W U H A N', w / 2, 46)
    g.restore()
    const uv = [(x + 2) / 4096, 1 - (y + 142) / 4096, 149 / 4096, 140 / 4096]
    this.posters.set(id, uv)
    this.tex.needsUpdate = true
    return uv
  }
  get(text, bg = '#203643', fg = '#fff5df', style = '') {
    const key = [text, bg, fg, style].join('|')
    if (this.dict.has(key)) return this.dict.get(key)
    const full=this.dict.size>=238
    const pos=full?this.allocate(288,72,true):null
    if(full&&!pos)return this.plate(text, 2, bg, fg) || [0, 0, 0, 0]
    let id = this.dict.size,
      g = full?this.extra:this.ctx,
      w = 384,
      h = 96,
      x = full?pos.x:(id % 14) * 288,
      y = full?pos.y:Math.floor(id / 14) * 72
    g.save()
    g.translate(x, y)
    g.scale(0.75, 0.75)
    if (bg) {
      g.fillStyle = bg
      g.fillRect(0, 0, w, h)
      if (style === 'board' || style === 'old') {
        g.lineWidth = 3
        g.strokeStyle = fg
        g.strokeRect(10, 8, w - 20, h - 16)
        g.lineWidth = 1.3
        g.strokeRect(14, 12, w - 28, h - 24)
      }
    }
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = fg
    if (style === 'clock') {
      g.scale(4, 1)
      g.beginPath()
      g.fillStyle = '#fff7d7'
      g.arc(48, 48, 46, 0, 2 * PI)
      g.fill()
      g.translate(48, 48)
      for (let i = 0; i < 60; i++) {
        g.rotate(PI / 30)
        g.fillStyle = '#272429'
        g.fillRect(-0.82, 36, 1.64, i % 5 ? 3 : 7)
      }
      g.rotate(PI * 0.19)
      g.fillRect(-1.42, -34, 2.84, 37)
      g.rotate(-PI * 0.72)
      g.fillRect(-1.84, -26, 3.68, 30)
    } else {
      const ff =
        style === 'old'
          ? '"STXingkai","KaiTi","SimSun",serif'
          : style === 'serif'
            ? '"SimSun","Songti SC",serif'
            : '"Microsoft YaHei","PingFang SC",sans-serif'
      g.font = 'bold 64px ' + ff
      if (style === 'old') ((g.shadowColor = '#311700'), (g.shadowBlur = 3))
      g.fillText(text, 192, 53, 338)
    }
    g.restore()
    const uv = pos?.box || [(x + 1.5) / 4096, 1 - (y + 70.5) / 4096, 285 / 4096, 69 / 4096]
    this.dict.set(key, uv)
    if(!full)this.tex.needsUpdate = true
    return uv
  }
}
const shared = (u, vertexShader, fragmentShader, o = {}) =>
  new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, side: T.DoubleSide, ...o })
export const periods = [
  { name: '晴日', desc: '江面晴光', sun: [-0.67, 0.81, 0.36], fog: 1 / 4570, dawn: 0, night: 0 },
  { name: '落日', desc: '江城晚霞', sun: [-0.92, 0.116, 0.268], fog: 1 / 4530, dawn: 1, night: 0 },
  { name: '夜游', desc: '两江灯火', sun: [-0.84, 0.27, 0.32], fog: 1 / 5350, dawn: 0, night: 1 },
  { name: '清晨', desc: '东湖晨雾', sun: [0.986, 0.097, -0.327], fog: 1 / 3420, dawn: 0.56, night: 0 },
]
export class Render {
  constructor(canvas, images, o) {
    this.canvas = canvas
    this.opts = o
    this.scene = new T.Scene()
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
      preserveDrawingBuffer: false,
    })
    this.renderer.setClearColor(0x94b7cf)
    this.renderer.info.autoReset = false
    this.camera = new T.PerspectiveCamera(62, 1, 0.28, 24500)
    this.shadowCam = new T.OrthographicCamera(-280, 280, 280, -280, 2, 1770)
    this.mirrorCam = this.camera.clone()
    this.sun = new T.Vector3(-0.7, 0.8, 0.35).normalize()
    this.mirrorRT = new T.WebGLRenderTarget(560, 320, { depthBuffer: true })
    this.roadRT = new T.WebGLRenderTarget(400, 225, { depthBuffer: true })
    this.shRT = new T.WebGLRenderTarget(1536, 1536, {
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    })
    this.shRT.depthTexture = new T.DepthTexture(1536, 1536, T.UnsignedIntType)
    this.signs = new Signs()
    const u = (this.u = {
      focusPoint: value(new T.Vector4()),
      rain: value(o.rain ? 1 : 0),
      asphalt: value(null),
      roadMirror: value(0),
      roadMatrix: value(new T.Matrix4()),
      clipY: value(-1e4),
      streetY: value(0),
      sun: value(this.sun),
      clock: value(0),
      lightTime:value(0),
      night: value(0),
      dawn: value(0),
      mist: value(0.0002),
      signs: value(this.signs.tex),
      signSheet:value(this.signs.sheet),
      depthTex: value(this.shRT.depthTexture),
      shadowMatrix: value(new T.Matrix4()),
      useShadows: value(0),
      reflectionMatrix: value(new T.Matrix4()),
      reflectionTex: value(this.mirrorRT.texture),
      reflectActive: value(0),
      wake: value(new T.Vector4()),
      driver: value(new T.Vector4()),
      headlights: value(0),
    })
    for (let n in images) u[n] = value(texture(images[n], !['trees', 'spring', 'sky', 'dusk'].includes(n)))
    this.mat = shared(u, S.vert, S.frag)
    this.shMat = shared({ trees: u.trees, spring: u.spring }, S.shadeVert, S.shadeFrag, {
      colorWrite: false,
    })
    this.sky = new T.Mesh(
      new T.BoxGeometry(2, 2, 2),
      shared(u, S.skyVert, S.skyFrag, { depthWrite: false, side: T.BackSide }),
    )
    this.sky.frustumCulled = false
    this.sky.renderOrder = 25
    this.scene.add(this.sky)
    this.sea = new T.Mesh(new T.PlaneGeometry(76000, 76000), shared(u, S.waterVert, S.waterFrag))
    this.sea.rotation.x = -PI / 2
    this.sea.renderOrder = 12
    this.sea.frustumCulled = false
    this.scene.add(this.sea)
    this.lods = []
    this.shx = Infinity
    this.shz = 0
    this.counter = 0
    this.caps = {}
    this.draws = 0
    this.preset(o.quality ?? 1)
    this.period(o.time ?? 0, true)
    this.noShadow = []
    this.tasks = []
    this.clip = new T.Frustum()
    this.mat4 = new T.Matrix4()
  }
  // Link the city, sky and water programs while the CPU is still unpacking
  // geometry. The mirror passes use a different output colour space. Only
  // prepare shader variants here, never upload dummy meshes or sign atlases.
  prelink(){
    const r=this.renderer
    if(!r.extensions.has('KHR_parallel_shader_compile'))return
    const stage=new T.Scene(),geom=new T.BufferGeometry()
    const add=(mat,instances=false)=>{
      stage.add(new T.Mesh(geom,mat))
      if(instances)stage.add(new T.InstancedMesh(geom,mat,1))
    }
    add(this.mat,true)
    add(this.sky.material)
    const dest=r.getRenderTarget()
    try{
      r.setRenderTarget(this.mirrorRT)
      add(this.shMat,true)
      r.compile(stage,this.camera)
    }finally{
      r.setRenderTarget(dest)
    }
    stage.clear()
    add(this.mat,true)
    add(this.sky.material)
    add(this.sea.material)
    r.compile(stage,this.camera)
    r.getContext().flush()
  }
  // The water surface follows the geodata, including islands and holes.
  // A city-wide flat plane used to slice through underground roads inland.
  coastline(g) {
    const xyz = [], triangles = []
    const [x,z,X,Z] = g.bounds
    const water = g.data.water
    const rim = [[-38000,-38000,38000,-38000,38000,38000,-38000,38000],[x,z,x,Z,X,Z,X,z]]
    for (const p of [...water,rim]) {
      if (!p[0] || p[0].length < 6) continue
      const contours = p.filter((r)=>r.length>=6).map(r=>{
        const ring=[]
        for(let j=0;j<r.length;j+=2) ring.push(new T.Vector2(r[j], -r[j+1]))
        return ring
      })
      const start = xyz.length / 3
      const faces = T.ShapeUtils.triangulateShape(contours[0],contours.slice(1))
      for (const ring of contours) for (const v of ring) xyz.push(v.x,v.y,0)
      for (const f of faces) triangles.push(start+f[0],start+f[1],start+f[2])
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setIndex(triangles)
    this.sea.geometry.dispose()
    this.sea.geometry=geo
  }
  preset(n) {
    this.quality = n
    this.pixel = [0.76, 1, 1.26][n]
    // Replace both attachments together. Resizing just the colour texture
    // can leave an already sampled depth texture at its previous resolution.
    const side = [896, 1536, 2048][n]
    if (this.shRT.width !== side) {
      const next = new T.WebGLRenderTarget(side, side, {
        minFilter: T.NearestFilter,
        magFilter: T.NearestFilter,
      })
      next.depthTexture = new T.DepthTexture(side, side, T.UnsignedIntType)
      this.shRT.dispose()
      this.shRT = next
      this.u.depthTex.value = next.depthTexture
      this.u.useShadows.value = 0
    }
    this.shx = Infinity
    this.resize()
  }
  resize() {
    this.w = innerWidth || 1200
    this.h = innerHeight || 700
    this.camera.aspect = this.w / this.h
    this.camera.updateProjectionMatrix()
    this.px = Math.min(
      this.pixel * (window.devicePixelRatio || 1),
      Math.sqrt([1020000, 2030000, 3530000][this.quality] / (this.w * this.h)),
    )
    this.renderer.setPixelRatio(this.px)
    this.renderer.setSize(this.w, this.h, false)
    const k = [0.225, 0.375, 0.55][this.quality]
    this.mirrorRT.setSize(
      Math.max(160, Math.floor(this.w * this.px * k)),
      Math.max(100, Math.floor(this.h * this.px * k)),
    )
    this.roadRT.setSize(
      Math.max(160, Math.floor(this.w * this.px * k * 0.74)),
      Math.max(100, Math.floor(this.h * this.px * k * 0.74)),
    )
    this.u.roadMirror.value = 0
    this.u.reflectActive.value = 0
  }
  period(n, immediate = false) {
    this.time = n
    this.stage = periods[n]
    this.transition = immediate ? 0 : 1
    if (immediate) {
      this.light(1)
      this.u.reflectActive.value = 0
    }
  }
  light(k) {
    const f = this.stage,
      u = this.u
    this.sun.lerp(new T.Vector3(...f.sun).normalize(), k).normalize()
    for (let i of ['dawn', 'night']) u[i].value = mix(u[i].value, f[i], k)
    u.mist.value = mix(u.mist.value, f.fog, k)
    this.shx = Infinity
  }
  limit(obj, dist) {
    const b = obj.geometry.boundingSphere
    this.lods.push({ obj, x: b.center.x, z: b.center.z, r: b.radius, d: dist })
  }
  look(p, t, fov = 62) {
    const c = this.camera
    c.position.set(p.x, p.y, p.z)
    c.lookAt(t.x, t.y, t.z)
    const near = clamp(0.165 + Math.max(0, p.y - 10) * 0.008, 0.155, 4.5)
    if (Math.abs(c.fov - fov) > 0.01 || Math.abs(c.near - near) > 0.017) {
      c.fov = fov
      c.near = near
      c.updateProjectionMatrix()
    }
    c.updateMatrixWorld()
  }
  doShadow(x, z) {
    const u = this.u,
      r = this.renderer,
      sc = this.scene,
      c = this.shadowCam
    const low = this.quality === 0
    u.useShadows.value = u.night.value > 0.94 || this.camera.position.y > 460 || this.skipShadow ? 0 : 1
    if (u.useShadows.value < 0.5) return
    const step = low ? 68 : 34
    if (Math.abs(this.shx - x) < step && Math.abs(this.shz - z) < step) return
    this.shx = x
    this.shz = z
    let span = this.quality === 0 ? 152 : 242
    if (this.camera.position.y > 105) span = 370
    c.left = -span
    c.right = span
    c.top = span
    c.bottom = -span
    c.updateProjectionMatrix()
    let focus = new T.Vector3(x, 15, z)
    c.position.copy(focus).addScaledVector(this.sun, 970)
    c.lookAt(focus)
    c.updateMatrixWorld()
    u.shadowMatrix.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
    sc.overrideMaterial = this.shMat
    this.sea.visible = this.sky.visible = false
    const hidden = this.noShadow.filter((o) => o.visible)
    for (let o of hidden) o.visible = false
    r.setRenderTarget(this.shRT)
    r.render(sc, c)
    for (let o of hidden) o.visible = true
    this.sea.visible = this.sky.visible = true
    sc.overrideMaterial = null
    r.setRenderTarget(null)
  }
  reflect(road = false, ground = 0) {
    let { renderer: r, scene: scene, camera: cam, mirrorCam: c, u } = this
    c.copy(cam)
    const dir = cam.getWorldDirection(new T.Vector3()),
      up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion)
    c.position.y = ground * 2 - cam.position.y
    dir.y *= -1
    up.y *= -1
    c.up.copy(up)
    c.lookAt(c.position.clone().add(dir))
    c.updateMatrixWorld()
    c.fov = min(119, c.fov + 11)
    c.updateProjectionMatrix()
    let mat = road ? u.roadMatrix : u.reflectionMatrix
    mat.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
    if (road) {
      u.asphalt.value = null
      u.roadMirror.value = 0
      u.clipY.value = ground + 0.21
      u.streetY.value = ground
      c.far = 1150
      c.updateProjectionMatrix()
    }
    // Water mirrors must not see the riverbed side of tunnel ceilings and
    // piles when the reflected camera is far below the lake surface.
    if(!road)u.clipY.value=.012
    this.sea.visible = false
    const hidden = []
    for (let a of this.lods)
      if (a.obj.visible && !road && a.d < 520) {
        hidden.push(a.obj)
        a.obj.visible = false
      }
    if (this.sprinkles?.visible) {
      hidden.push(this.sprinkles)
      this.sprinkles.visible = false
    }
    r.setRenderTarget(road ? this.roadRT : this.mirrorRT)
    r.render(scene, c)
    r.setRenderTarget(null)
    for (let o of hidden) o.visible = true
    this.sea.visible = true
    if (road) {
      u.roadMirror.value = 1
      u.asphalt.value = this.roadRT.texture
      u.clipY.value = -1e4
    } else {u.clipY.value=-1e4;u.reflectActive.value=1}
  }
  render(dt, p, water = true) {
    this.aerostat?.(p)
    this.project?.(p,dt)
    const { renderer: r, camera: c, scene, u } = this
    r.info.reset()
    this.counter++
    if (this.transition > 0) {
      let last = this.transition
      this.transition = max(0, last - dt * 1.25)
      this.light(1 - this.transition / (last || 1))
    }
    u.clock.value += dt
    // Keep foliage out of the space swept by the trailing camera.
    const ahead = p.coach ? 5.26 : p.mode === 1 ? 1.53 : 0
    u.focusPoint.value.set(
      p.x + ahead * sin(p.yaw),
      p.y + (p.coach ? 2.32 : 1.46),
      p.z - ahead * cos(p.yaw),
      p.coach ? 3.8 : p.mode === 1 ? 2.58 : p.mode === 0 ? 1.13 : 0,
    )
    u.headlights.value = p.mode === 1 ? 57 : p.mode === 2 ? 85 : 0
    if (u.headlights.value) u.driver.value.set(p.x, p.y + (p.mode === 1 ? 0.71 : 1.15), p.z, p.yaw)
    if (p.mode === 2) u.wake.value.set(p.x, p.z, p.yaw, Math.abs(p.speed))
    else u.wake.value.w = 0
    const x = c.position.x,
      z = c.position.z,
      f = [0.73, 1, 1.21][this.quality],
      alt = c.position.y
    const base = this.stage.fog
    if (this.transition <= 0)
      u.mist.value = base / (f * 0.74 + 0.26) / clamp(1 + (alt - 50) * 0.00075, 1, 1.6)
    for (let a of this.lods) {
      let reach = (a.d > 1200 ? min(a.d * 1.85, a.d + max(0, alt - 45) * 2.85) : a.d) * f + a.r
      const d2=(x-a.x)**2+(z-a.z)**2
      a.obj.visible=d2<reach**2
      if(a.obj.visible&&a.obj.vegetation){
        const d=Math.sqrt(d2)-a.r
        a.obj.geometry.instanceCount=d<(2180+max(0,alt-45)*1.93)*f?a.obj.vegetation:Math.ceil(a.obj.vegetation/6)
      }
    }
    this.atmo?.step(c.position)
    this.roofs?.update(c.position)
    this.doShadow(p.x, p.z)
    // In rain keep the view stable as the camera crosses junctions.
    if (u.rain.value > 0.01 && p.mode < 2 && this.quality > 0 && alt < 120) {
      if (
        !u.roadMirror.value ||
        !u.reflectActive.value ||
        this.counter % 2 === 1 ||
        this.quality === 2 ||
        Math.abs(p.y - u.streetY.value) > 0.25
      )
        this.reflect(true, p.y)
    } else u.roadMirror.value = 0
    if (water && this.quality > 0 && alt < 420 && alt > 0.1) {
      if (!u.reflectActive.value || this.quality === 2 || this.counter % 2 === 0 || p.mode === 2)
        this.reflect()
    } else u.reflectActive.value = 0
    r.render(scene, c)
    this.draws = r.info.render.calls
    this.triangles = r.info.render.triangles
  }
}
