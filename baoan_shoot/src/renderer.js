import { T, tex, mat, V, P, group, glow, capture, canvas, canvasTexture } from './kit.js'
import { TAU, clamp, random, mix } from './space.js'
const fullscreenVS = `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
function fx(vars, code) {
  const m = new T.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, { value: v }])),
    vertexShader: fullscreenVS,
    fragmentShader: code,
    depthTest: false,
    depthWrite: false,
  })
  return new T.Mesh(new T.PlaneGeometry(2, 2), m)
}
function sky() {
  const dome = new T.SphereGeometry(477, 40, 32)
  const material = new T.ShaderMaterial({
    uniforms: { sky: { value: tex.clouds }, drift: { value: 0 }, campus: { value: 0 } },
    side: T.BackSide,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec3 p;
 void main(){
 p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
 }`,
    fragmentShader: `varying vec3 p;uniform sampler2D sky;uniform float drift,campus;
 void main(){
   vec3 d=normalize(p);
   float angle=atan(d.z,d.x)/6.2831853+.5;
   float u=abs(fract(angle-.075+.211*campus+drift)*2.-1.);
   float v=clamp(asin(clamp(d.y,0.,1.))*mix(.823,.938,campus)+.021,.002,.996);
   vec3 col=texture2D(sky,vec2(u,v)).rgb;
   col=mix(col,mix(vec3(.032,.075,.211),vec3(.126,.157,.414),campus),smoothstep(.78,1.,v));
   col=mix(mix(vec3(.23,.24,.334),vec3(.62,.378,.331),campus),col,smoothstep(-.15,.1,d.y));
   if(campus>.5){
     float dist=distance(d,normalize(vec3(-.62,.204,-.76)));
     col+=vec3(1.,.452,.129)*(.18*exp(-dist*4.)+.61*exp(-dist*24.)+3.7*(1.-smoothstep(.024,.026,dist)));
   }
   gl_FragColor=vec4(col*1.2,1.);
 }`,
  })
  const shape = new T.Mesh(dome, material)
  shape.frustumCulled = false
  shape.renderOrder = -100
  return shape
}
function weather(scene) {
  const rnd = random(389),
    a = []
  for (let j = 0; j < 3400; j++) {
    const x = rnd(-16, 16),
      y = rnd(0, 15),
      z = rnd(-16, 16)
    a.push(x, y, z, x, y, z)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  const m = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, inside: { value: 0 }, campus: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying float alpha;uniform float time,inside,campus;
 void main(){
 vec3 p=position;
 float high=mod(float(gl_VertexID),2.);
 p.xz=mod(p.xz+16.-cameraPosition.xz+vec2(-2.12,.47)*time,32.)-16.+cameraPosition.xz;
 p.y=mod(p.y-time*(12.+mod(position.z,4.)),15.);
 float d=distance(cameraPosition,p);
 bool indoor=campus>.5 ? (abs(p.x)<36.&&p.z>20.&&p.z<53.&&p.y<25.) : (abs(p.x)<62.&&p.z< -24.&&p.z> -89.&&p.y<26.);
 if(indoor)d=128.;
 p+=vec3(.026,.18,.007)*high;
 alpha=mix(.09,.31,high)*smoothstep(1.3+inside,4.+inside,d)*(1.-smoothstep(8.,18.,d));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `varying float alpha;void main(){gl_FragColor=vec4(.43,.61,.83,alpha);}`,
  })
  const rain = new T.LineSegments(geo, m)
  rain.frustumCulled = false
  rain.renderOrder = 10
  rain.userData.noProbe = true
  scene.add(rain)
  return rain
}
export class Renderer {
  constructor(view, settings) {
    const renderer = new T.WebGLRenderer({
      canvas: view,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
      stencil: false,
    })
    this.gl = renderer
    renderer.info.autoReset = false
    this.scene = new T.Scene()
    this.scene.background = new T.Color(0x435270)
    this.scene.fog = new T.FogExp2(0x677995, 0.0048)
    const camera = (this.camera = new T.PerspectiveCamera(63, 1, 0.035, 640))
    camera.rotation.order = 'YXZ'
    this.scene.add(camera)
    this.settings = settings
    this.canHDR = !!renderer.extensions.get('EXT_color_buffer_float')
    this.fxaa = fx(
      {
        lens: null,
        focus: new T.Vector2(0.5, 0.5),
        bokeh: 0,
        look: 0,
        frame: null,
        shine: null,
        heat: 0,
        time: 0,
        aspect: 1,
        glow: 1,
        px: new T.Vector2(),
        power: 1,
      },
      `
     uniform sampler2D lens,frame,shine;uniform vec2 focus;uniform float bokeh,look;uniform float heat,time,aspect,glow,power;
     uniform vec2 px;varying vec2 st;
     float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
     vec3 aa(vec2 p){
       vec3 c=texture2D(frame,p).rgb;
       vec3 nw=texture2D(frame,p+px*vec2(-.75,.75)).rgb;
       vec3 ne=texture2D(frame,p+px*vec2(.75,.75)).rgb;
       vec3 sw=texture2D(frame,p+px*vec2(-.75,-.75)).rgb;
       vec3 se=texture2D(frame,p+px*vec2(.75,-.75)).rgb;
       float a=luma(nw),b=luma(ne),d=luma(sw),e=luma(se);
       float mn=min(min(a,b),min(d,e)),mx=max(max(a,b),max(d,e));
       if(mx-mn<max(.022,.155*mx))return c;
       vec2 dir=vec2(-((a+b)-(d+e)),(a+d)-(b+e));
       float reduction=max((a+b+d+e)*.035,.004);
       dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+reduction),-6.,6.)*px;
       vec3 m=.5*(texture2D(frame,p-dir*.166).rgb+texture2D(frame,p+dir*.166).rgb);
       vec3 n=m*.5+.25*(texture2D(frame,p-dir*.5).rgb+texture2D(frame,p+dir*.5).rgb);
       float l=luma(n);
       return mix(c,l<mn||l>mx?m:n,.81);
     }
     float linearZ(vec2 uv){
       float z=textureLod(lens,uv,0.).r;
       return .035*640./(640.*(1.-z)+.035*z);
     }
     vec3 iris(vec2 uv,vec3 sharp){
       float a=linearZ(focus);
       float z=linearZ(uv);
       float radius=clamp(abs(1.-a/max(.1,z))*bokeh*11.,0.,13.);
       if(radius<.39)return sharp;
       vec3 accum=sharp;
       float weight=1.;
       vec2 angle=vec2(1.,0.);
       for(int j=1;j<=26;j++){
          float r=sqrt(float(j)*.03846);
          angle=mat2(-.737369,.67549,-.67549,-.737369)*angle;
          vec2 p=uv+angle*r*radius*px;
          float dep=linearZ(p);
          vec3 color=textureLod(frame,p,0.).rgb;
          float add=(1.+1.7*smoothstep(.245,.79,luma(color)))*smoothstep(z*.12,z*.69,dep);
          accum+=color*add;weight+=add;
       }
       return mix(sharp,accum/weight,smoothstep(.39,1.45,radius));
     }
     void main(){
       vec2 uv=st;vec2 d=uv-.5;
       vec3 col=aa(uv);
       if(bokeh>.01)col=iris(uv,col);
       vec3 halo=texture2D(shine,uv).rgb;
       col=col*1.015+halo*.39*glow;
       col*=power;
       vec3 high=max(col-.53,0.);
       col=min(col,.53)+high/(1.+1.75*high);
       col=mix(vec3(luma(col)),col,1.068);
       col=max(vec3(0.),col);
       col=pow(col,vec3(1.036,1.014,1.011));
       col=col*vec3(.994,1.002,1.009)+vec3(.0018,.0021,.0042);
       col*=1.-.245*smoothstep(.095,.5,dot(d,d));
       col+=vec3(.24,.018,.003)*heat*smoothstep(.05,.47,dot(d,d));
       if(look>.5){
         float grey=luma(col);
         if(look<1.5)col=pow(col,vec3(.99,1.033,1.085))*vec3(1.11,1.,.90)+vec3(.012,.007,.005);
         else if(look<2.5)col=mix(vec3(grey),col,.77)*vec3(.76,.92,1.18)+vec3(.001,.009,.025);
         else col=vec3(pow(grey,1.19))*vec3(1.12,1.12,1.09);
       }
       vec3 encoded=mix(12.92*col,1.055*pow(col,vec3(.41667))-.055,step(vec3(.00313),col));
       float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(time*12.),vec2(.06711056,.00583715))))-.5;
       gl_FragColor=vec4(encoded+grain*.012,1.);
     }
   `
    )
    this.blur = fx(
      { frame: null, stepUV: new T.Vector2(), first: true },
      `
     uniform sampler2D frame;uniform vec2 stepUV;uniform bool first;varying vec2 st;
     vec3 sampleAt(vec2 p){
      vec3 c=texture2D(frame,p).rgb;
      return first?max(c-vec3(.34,.305,.29),0.):c;
     }
     void main(){
       vec3 col=sampleAt(st)*.19947;
       for(int i=1;i<6;i++){
         float x=float(i);vec2 u=stepUV*x;
         col+=.19947*exp(-x*x*.125)*(sampleAt(st+u)+sampleAt(st-u));
       }
       gl_FragColor=vec4(col,1.);
     }
   `
    )
    this.dummy = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.screen = new T.Scene()
    this.screen.add(this.blur, this.fxaa)
    this.score = 0
    this.skip = []
    this.auto = 1
  }
  environment() {
    this.clouds = sky()
    this.scene.add(this.clouds)
    this.hemi = new T.HemisphereLight(0xc3d7ff, 0xd3b2ac, 1.73)
    this.scene.add(this.hemi)
    this.key = new T.DirectionalLight(0xffc188, 1.84)
    this.key.position.set(-73, 64, -95)
    this.scene.add(this.key)
    this.rim = new T.DirectionalLight(0x9aceff, 0.91)
    this.rim.position.set(80, 15, 37)
    this.scene.add(this.rim)
    this.rain = weather(this.scene)
    this.skip.push(this.rain)
  }
  climate(id) {
    const warm = id === 'campus'
    this.campus = warm
    const u = this.clouds.material.uniforms
    u.campus.value = this.rain.material.uniforms.campus.value = +warm
    u.sky.value = warm ? tex.twilight || tex.clouds : tex.clouds
    this.scene.fog.color.setHex(warm ? 0xb399a1 : 0x677995)
    this.scene.fog.density = warm ? 0.00394 : 0.0048
    this.hemi.color.setHex(warm ? 0xd9e1ff : 0xc3d7ff)
    this.hemi.groundColor.setHex(warm ? 0xf9cbb1 : 0xd3b2ac)
    this.hemi.intensity = warm ? 1.86 : 1.73
    this.key.position.set(-73, warm ? 31 : 64, -95)
    this.key.color.setHex(warm ? 0xffbc77 : 0xffc188)
    this.key.intensity = warm ? 2.16 : 1.84
    this.rim.color.setHex(warm ? 0xabbdff : 0x9aceff)
    this.rim.intensity = warm ? 0.76 : 0.91
  }
  setup(avenue) {
    this.avenue = avenue
    this.resize()
    capture(this.scene, this.gl, this.campus ? V(-3, 3, 90) : V(-3, 2, 11))
    this.gl.setRenderTarget(null)
  }
  resize() {
    if (!this.avenue) return
    let w = innerWidth,
      h = innerHeight
    const { quality } = this.settings
    const cap = [0.8, 1.14, 1.45][quality],
      budget = [1.07e6, 2.3e6, 3.8e6][quality]
    const scale = Math.min(devicePixelRatio, cap, Math.sqrt(budget / (w * h))) * this.auto
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.gl.setSize(w, h, false)
    w = Math.max(2, Math.floor(w * scale))
    h = Math.max(2, Math.floor(h * scale))
    this.avenue.resize(w, h, [0.24, 0.48, 0.67][quality] * Math.sqrt(this.auto))
    for (const name of ['frame', 'bright', 'bright2']) if (this[name]) this[name].dispose()
    this.frame = new T.WebGLRenderTarget(w, h, {
      type: this.canHDR && quality > 0 ? T.HalfFloatType : T.UnsignedByteType,
      samples: quality === 2 && this.gl.capabilities.maxSamples >= 4 ? 4 : 0,
    })
    if (this.lens) {
      this.frame.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType)
      this.frame.depthTexture.format = T.DepthFormat
    }
    this.bw = Math.ceil(w / 4)
    this.bh = Math.ceil(h / 4)
    this.bright = new T.WebGLRenderTarget(this.bw, this.bh, { depthBuffer: false })
    this.bright2 = new T.WebGLRenderTarget(this.bw, this.bh, { depthBuffer: false })
    this.fxaa.material.uniforms.px.value.set(1 / w, 1 / h)
  }
  // Rear-view camera: render the scene to a small separate target without
  // rendering any camera-mounted meshes, the mirror itself or recursive reflections.
  rearView(t) {
    const c = this.rearCar,
      cp = this.cockpit
    if (!c || this.lens || !cp?.setMirror) return
    if (!this.settings.quality || this.auto < 0.78) {
      if (this.feed) {
        cp.setMirror(null)
        this.feed = false
      }
      return
    }
    if (!this.rear) {
      this.rear = new T.WebGLRenderTarget(440, 120)
      this.rearCam = new T.PerspectiveCamera(22, 11 / 3, 0.12, 345)
      this.lastRear = -1
    }
    if (t - this.lastRear < 0.095 && this.feed) return
    this.lastRear = t
    const cam = this.rearCam,
      gl = this.gl
    cam.position.set(c.x - Math.sin(c.yaw) * 1.26, 1.45, c.z + Math.cos(c.yaw) * 1.26)
    cam.rotation.set(-0.034, Math.PI - c.yaw, 0, 'YXZ')
    const v = this.camera.visible
    const reflect = this.avenue.uniforms.uMirror
    const orig = reflect.value
    reflect.value = 0
    this.camera.visible = false
    gl.setRenderTarget(this.rear)
    gl.render(this.scene, cam)
    this.camera.visible = v
    reflect.value = orig
    if (!this.feed) {
      cp.setMirror(this.rear.texture)
      this.feed = true
    }
  }
  draw(t, damage = 0) {
    const { gl, scene, camera, settings: s } = this
    if (!this.campus) {
      const height = this.onWheel ? Math.max(0, Math.min(1, (camera.position.y - 7) / 76)) : 0
      scene.fog.density = 0.0048 - 0.00215 * height
    }
    this.clouds.material.uniforms.drift.value = (t - 24) * 0.00036
    gl.info.reset()
    this.rain.material.uniforms.time.value = t
    const rain = this.campus ? s.campusRain : s.rain
    this.avenue.draw(gl, scene, camera, t, rain ? 1 : 0.65, s.quality > 0 && this.auto > 0.67, this.skip)
    this.rain.visible = !!rain
    this.rain.material.uniforms.inside.value = this.onWheel ? 2.65 : this.rearCar ? 1 : 0
    this.rearView(t)
    gl.setRenderTarget(this.frame)
    gl.render(scene, camera)
    const b = this.blur.material.uniforms
    this.fxaa.visible = false
    this.blur.visible = true
    if (s.quality > 0) {
      b.frame.value = this.frame.texture
      b.first.value = true
      b.stepUV.value.set(1.24 / this.bw, 0)
      gl.setRenderTarget(this.bright)
      gl.render(this.screen, this.dummy)
      b.frame.value = this.bright.texture
      b.first.value = false
      b.stepUV.value.set(0, 1.35 / this.bh)
      gl.setRenderTarget(this.bright2)
      gl.render(this.screen, this.dummy)
    }
    const u = this.fxaa.material.uniforms
    this.fxaa.visible = true
    this.blur.visible = false
    u.lens.value = this.frame.depthTexture || this.frame.texture
    u.bokeh.value = this.lens?.blur || 0
    u.look.value = this.lens?.look || 0
    if (this.lens) u.focus.value.set(this.lens.fx, this.lens.fy)
    u.frame.value = this.frame.texture
    u.heat.value = damage
    u.shine.value = this.bright2.texture
    u.time.value = t
    u.glow.value = s.quality > 0 ? 1 : 0
    u.power.value = s.brightness || 1
    gl.setRenderTarget(null)
    gl.render(this.screen, this.dummy)
  }
}
