import { T, tex, V, canvas, canvasTexture, P } from './kit.js'
import { random, streets, TAU, clamp } from './space.js'
import { paintHarbor, seaFragment } from './harbor-ground.js'
const edge = 176,
  mapDepth = 472
const shader = (uniforms, vertexShader, fragmentShader, props = {}) =>
  new T.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
    vertexShader,
    fragmentShader,
    ...props,
  })
// Two channels of the city are painted independently: surface albedo with road markings,
// and a baked lighting field for all the doors, canopies, trees, and streetlights.
export class Avenue {
  constructor() {
    const c = (this.c = canvas(4096, 4096))
    c.scale(4096 / (2 * edge), 4096 / mapDepth)
    c.translate(edge, edge)
    const r = random(9821)
    const rect = (x, z, w, h, col) => {
      c.fillStyle = col
      c.fillRect(x - w / 2, z - h / 2, w, h)
    }
    rect(0, 0, 352, 352, '#85828a')
    for (let i = -175; i <= 175; i += 4)
      for (let j = -175; j <= 175; j += 3) {
        rect(i, j, 3.97, 2.97, r(0, 1) < 0.5 ? '#8b898f' : '#817f85')
        if (i % 24 === 1) rect(i, j, 0.33, 3, '#464657')
      }
    for (const [x, z, w, h] of [
      [-6, -2, 120, 34],
      [0, 70, 112, 58],
      [0, -96, 141, 8],
      [-58, -40, 9, 120],
      [61, -42, 10, 115],
    ]) {
      rect(x, z, w, h, '#a49d9a')
      for (let j = z - h / 2; j < z + h / 2; j += 4) rect(x, j, w, 0.2, '#756e72')
      for (let i = x - w / 2; i < x + w / 2; i += 7.2) rect(i, z, 0.15, h, '#756e72')
    }
    // Wide bands of differently cut granite fan out from the public sculpture.
    c.save()
    c.beginPath()
    c.rect(-66, -27, 133, 41)
    c.clip()
    for (let j = 5; j < 80; j += 6) {
      c.lineWidth = j % 3 === 2 ? 1.36 : 0.25
      c.strokeStyle = '#63616b'
      c.beginPath()
      c.arc(5, -1, j, 0, TAU)
      c.stroke()
      c.strokeStyle = '#d5c8ae'
      c.lineWidth = 0.24
      c.stroke()
    }
    c.restore()
    // Waterfront landscaping.
    for (const x of [-49, -31, 31, 49])
      for (const z of [56, 86]) {
        rect(x, z, 14.9, 15, '#3b5146')
      }
    const avenues = [...streets.z, 162]
    const lane = (o, half, vertical) => {
      c.save()
      if (vertical) {
        c.translate(o, 0)
        c.rotate(P)
      } else c.translate(0, o)
      const zs = vertical ? avenues : streets.x
      rect(0, 0, 356, half * 2 + 1.4, '#414555')
      rect(0, 0, 356, half * 2, '#474954')
      for (let i = -half + 1; i < half; i += 3.43) {
        const gr = c.createLinearGradient(0, i - 0.67, 0, i + 0.67)
        gr.addColorStop(0, '#20212c00')
        gr.addColorStop(0.5, '#181e2c64')
        gr.addColorStop(1, '#20212c00')
        rect(0, i, 356, 1.34, gr)
        rect(0, i + 1.56, 356, 0.51, '#252b3429')
      }
      for (let i = -170; i < 170; i += 0.92) {
        rect(i, -half - 0.15, 0.83, 0.34, '#999594')
        rect(i, half + 0.15, 0.83, 0.34, '#999594')
      }
      for (let side of [-1, 1]) {
        rect(0, side * 0.145, 358, 0.145, '#e4b469')
        rect(0, side * (half - 0.42), 358, 0.14, '#eee4ce')
        for (let i = -179; i < 179; i += 7.7) {
          for (let j = 1; j <= 2; j++) rect(i, (side * (half - 0.44) * j) / 3, 3, 0.156, '#e1ddd5')
          if (zs.some((s) => Math.abs(s - i) < 14)) continue
          if (i < -10 || i > 10) {
            const k = side * (half - 0.33)
            rect(i, k, 0.72, 0.58, '#19242f')
            for (let off = -0.29; off < 0.31; off += 0.145) rect(i + off, k, 0.05, 0.52, '#8c9090')
          }
        }
        rect(0, side * (half + 1.9), 358, 0.33, '#c29253')
        for (let i = -162; i < 163; i += 26) {
          const cy = side * (half * 0.29 + r(-0.6, 0.6))
          c.beginPath()
          c.arc(i, cy, 0.45, 0, TAU)
          c.fillStyle = '#2b3136'
          c.fill()
          c.strokeStyle = '#aa9884'
          c.lineWidth = 0.045
          c.stroke()
          for (let j = -0.3; j <= 0.3; j += 0.12) rect(i, cy + j, 0.58, 0.05, '#53505a')
        }
      }
      c.restore()
    }
    const half = (z) => (z === 26 ? 11.2 : z === 162 ? 8.5 : 9.1)
    streets.x.forEach((x) => lane(x, 10.3, true))
    avenues.forEach((z) => lane(z, half(z), false))
    const zebra = (x, z, h, vertical) => {
      c.save()
      c.translate(x, z)
      if (vertical) c.rotate(P)
      rect(0, 0, 4.22, h * 2, '#41434d')
      for (let j = -h + 0.5; j < h - 0.38; j += 0.91) rect(0, j, 3.73, 0.48, '#e0ded8')
      rect(-2.66, 0, 0.1, h * 2, '#dad7d2')
      rect(2.66, 0, 0.1, h * 2, '#dad7d2')
      c.restore()
    }
    for (const x of streets.x)
      for (const z of avenues) {
        const h = half(z)
        rect(x, z, 24.5, h * 2 + 3, '#444650')
        for (const sign of [-1, 1]) {
          zebra(x + sign * 13.2, z, h, false)
          if (z !== 162 || sign < 0) zebra(x, z + sign * (h + 3.1), 10.3, true)
          for (let dir = 0; dir < 2; dir++) {
            if (z === 162 && dir === 1 && sign > 0) continue
            c.save()
            c.translate(x, z)
            c.rotate((dir ? P : 0) + (sign > 0 ? Math.PI : 0))
            const x0 = -(dir ? h : 10.3) - 6.7,
              hh = dir ? 10.3 : h
            rect(x0, hh / 2, 0.35, hh - 0.46, '#eee9df')
            for (let j = 0; j < 3; j++) {
              c.save()
              c.translate(x0 - 8, ((j + 0.5) * (hh - 0.45)) / 3)
              rect(-0.75, 0, 3.25, 0.27, '#ebe5da')
              c.beginPath()
              c.moveTo(0.64, -0.57)
              c.lineTo(2.65, 0)
              c.lineTo(0.64, 0.57)
              c.lineTo(0.92, 0)
              c.closePath()
              c.fill()
              if (j !== 1) {
                const s = j === 2 ? 1 : -1
                rect(-1, s * 0.38, 0.25, 0.85, '#ebe5da')
                c.beginPath()
                c.moveTo(-1.55, 0.6 * s)
                c.lineTo(-1, 1.39 * s)
                c.lineTo(-0.48, 0.6 * s)
                c.fill()
              }
              c.restore()
            }
            c.restore()
          }
        }
      }
    zebra(-7, 26, 11.2, false)
    zebra(40, 26, 11.2, false)
    zebra(-78, -40, 10.3, true)
    zebra(82, -40, 10.3, true)
    zebra(0, 162, 8.5, false)
    zebra(-38, 162, 8.5, false)
    zebra(37, 162, 8.5, false)
    for (let i = 0; i < 3400; i++) {
      rect(r(-160, 160), r(-144, 144), r(0.1, 0.56), r(0.03, 0.17), r() < 0.6 ? '#140f1840' : '#ddd3c92b')
    }
    const l = (this.l = canvas(1536, 1536))
    l.scale(1536 / 352, 1536 / mapDepth)
    l.translate(edge, edge)
    l.fillStyle = '#2b3551'
    l.fillRect(-edge, -edge, 352, mapDepth)
    this.lights = []
    // Parts smaller than a pixel in the rough pavement reflection can
    // stay in the main view only. Campus uses draw without these lists.
    this.reflectionOmissions = []
    this.localReflections = []
    this.hiddenForMirror = []
    paintHarbor(this)
  }
  // Keep storefronts and lamps in the puddles at street level. Far above
  // them, a small reflection buffer only resolves the larger landmarks.
  localReflection(item, range, maxHeight) {
    this.localReflections.push({ item, range, maxHeight, bounds: new T.Box3().setFromObject(item) })
  }
  patch(c, x, z, w, d, color, alpha, mode = 'source-over', rot = 0) {
    c.save()
    c.translate(x, z)
    c.rotate(-rot)
    c.scale(w, d)
    c.globalAlpha = alpha
    c.globalCompositeOperation = mode
    let g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(0.45, color + '99')
    g.addColorStop(1, color + '00')
    c.fillStyle = g
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  glow(x, z, w, d, color, alpha = 0.5, rot = 0) {
    this.patch(this.l, x, z, w, d, color, alpha, 'lighter', rot)
  }
  shade(x, z, w, d, alpha = 0.61, rot = 0) {
    this.patch(this.c, x, z, w, d, '#141523', alpha, 'source-over', rot)
    this.patch(this.l, x, z, w, d, '#04050b', alpha, 'source-over', rot)
  }
  make(scene) {
    const base = canvasTexture(this.c),
      light = canvasTexture(this.l)
    base.anisotropy = 8
    const m = shader(
      {
        uBase: base,
        uLight: light,
        uDetail: tex.asphalt || tex.clouds,
        uHorizon: tex.clouds,
        uReflect: tex.clouds,
        uTransform: new T.Matrix4(),
        uTime: 0,
        uMirror: 1,
        uWeather: 1,
        uSize: 1,
      },
      `
    uniform mat4 uTransform;
    varying vec4 mirrorCoord;
    varying vec3 wp;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      wp=p.xyz;mirrorCoord=uTransform*p;
      gl_Position=projectionMatrix*viewMatrix*p;
      // Only distant horizon tiles use the last sliver of the depth range.
      // Preserve the normal depth equation throughout the playable streets.
      if(gl_Position.w>525.)gl_Position.z=min(gl_Position.z,gl_Position.w*.999997);
    }
  `,
      `
  varying vec4 mirrorCoord;
  varying vec3 wp;
  uniform sampler2D uBase,uLight,uDetail,uReflect,uHorizon;
  uniform float uTime,uMirror,uWeather,uSize;
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float value(vec2 p){
    vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
  }
  float stone(vec2 q){
    vec2 width=fwidth(q);
    vec2 l=abs(fract(q-.5)-.5)/max(width,vec2(.0001));
    return 1.-min(min(l.x,l.y),1.);
  }
  ${seaFragment}
  void main(){
    vec2 p=wp.xz;
    vec3 ray=cameraPosition-wp;float dist=length(ray);ray/=max(.001,dist);
    if(p.y>shoreline(p)){
      gl_FragColor=vec4(sea(p,ray,dist),1.);
      return;
    }
    if(abs(p.x)>160.3||p.y< -154.7){
      gl_FragColor=vec4(outskirts(p,dist,ray),1.);
      return;
    }
    vec2 uv=(p+176.)/vec2(352.,472.);uv.y=1.-uv.y;
    vec3 base=texture2D(uBase,uv).rgb;
    vec3 lights=texture2D(uLight,uv).rgb;
    float road=step(min(min(min(abs(p.x+78.),abs(p.x-82.))-10.3,abs(p.y-26.)-11.2),min(abs(p.y+108.),abs(p.y-110.))-9.1),.01);
    if(p.y>150.)road=(abs(p.y-162.)<8.5||(p.y<162.&&road>.5)||(abs(p.x-57.5)<15.65&&p.y<181.5&&p.y>169.))?1.:0.;
    bool atrium=abs(p.x)<20.7&&p.y<=-23.86&&p.y>=-89.1;
    vec2 tile=p*vec2(.87,1.51);
    tile.x+=step(.5,fract(tile.y*.5))*.5;
    if(p.y>246.){
      tile=vec2(p.x*.213,(p.y-245.925)/.339);
      tile.x+=hash(vec2(floor(tile.y),.51));
    }
    float line=stone(tile)*(1.-road)*(1.-smoothstep(14.,43.,dist));
    float tone=hash(floor(tile));
    float grit=texture2D(uDetail,p*.241).r;
    float grit2=texture2D(uDetail,p*.87).r;
    float puddleNoise=value(p*.21)*.65+value(p*.83)*.24+value(p*2.51)*.11;
    float water=smoothstep(.47,.64,puddleNoise+.14*(1.-road))*uWeather;
    float rough=(.12+.17*road)*(1.-water*.89);
    vec2 offset=vec2(grit-.096,grit2-.096)+.12*vec2(value(p*1.85)-.5,value(p*1.5+4.)-.5);
    float dp=dist*.019;
    if(dist<15.&&uWeather>.9){
      vec2 cell=p*1.68;
      float delay=hash(floor(cell));
      float phase=fract(uTime*1.35+delay);
      vec2 dv=fract(cell)-.5;
      offset+=dv*sin((length(dv)-phase*.4)*59.)*.095*(1.-phase)*(1.-smoothstep(.01,.16,abs(length(dv)-phase*.4)));
    }
    if(atrium){rough=.035;offset=vec2(grit-.096,grit2-.096)*.4;}
    float fres=pow(1.-clamp(ray.y,0.,1.),3.);
    vec2 distort=offset*(.0024+rough*.28)*vec2(.67,1.)/(1.+dp);
    vec2 st=clamp(mirrorCoord.xy/mirrorCoord.w*.5+.5+distort,vec2(.002),vec2(.998));
    vec3 reflectCol=texture2D(uReflect,st).rgb;
    if(uMirror>.5){
      vec2 sigma=vec2(.005,.025)*rough;
      reflectCol=reflectCol*.34+.165*(texture2D(uReflect,st+sigma).rgb+texture2D(uReflect,st-sigma).rgb+texture2D(uReflect,st+vec2(-sigma.x,sigma.y*.4)).rgb+texture2D(uReflect,st+vec2(sigma.x,-sigma.y*.4)).rgb);
    }else reflectCol=vec3(.102,.157,.228)+.44*lights;
    float fac=(.085+.21*water+.33*fres)*(.5+.5*uWeather)*mix(.84,1.,road);
    vec3 pigment=base*mix(.83+.32*tone,.67+min(grit, .32)*3.3,road);
    pigment*=clamp(.84+grit2*1.42,.52,1.31);
    vec3 color=pigment*(vec3(.30,.34,.46)+lights*.92)+lights*.158;
    color=mix(color,reflectCol,fac)*(1.-.47*line);
    if(p.y>246.){
      float fiber=value(vec2(p.x*.46,p.y*29.));
      color*=.835+fiber*.291;
      color+=vec3(.041,.021,.011);
    }
    if(atrium){
       vec2 uv2=vec2(p.x+p.y,p.x-p.y)*.397;
       float a=stone(uv2)*(1.-smoothstep(11.,39.,dist));
       float shade=hash(floor(uv2))*.07+grit*.22+.89;
       float radius=length((p-vec2(.1,-60.))*vec2(1.,.82));
       float ring=1.-smoothstep(.1,.14,abs(mod(radius+.31,6.)-.32));
       float border=step(5.72,abs(p.x))*(1.-smoothstep(5.72,6.07,abs(p.x)))*step(17.,abs(60.+p.y));
       vec3 marble=mix(vec3(.59,.523,.454),vec3(.19,.157,.133),max(border,ring));
       marble=marble*(.55+.39*lights)*shade*(1.-a*.4);
       color=mix(marble,reflectCol,.16+.29*fres);
    }
    float high=smoothstep(7.,65.,cameraPosition.y);
    float air=mix(smoothstep(100.,230.,dist),1.-exp(-pow(.00265*dist,2.)),high);
    color=mix(color,vec3(.153,.202,.297),air);
    gl_FragColor=vec4(color,1.);
  }`,
      { side: T.FrontSide }
    )
    // Space the outer rings increasingly far apart. At the top of the
    // wheel the last strip now meets the sky within a fraction of a degree.
    const terrain = new T.PlaneGeometry(7200, 7200, 36, 36)
    const pos = terrain.attributes.position
    const stretch = (x) => Math.sign(x) * (Math.abs(x) + 0.004 * Math.max(0, Math.abs(x) - 980) ** 2)
    for (let i = 0; i < pos.count; i++) pos.setXY(i, stretch(pos.getX(i)), stretch(pos.getY(i)))
    const plane = new T.Mesh(terrain, m)
    plane.rotation.x = -P
    plane.userData.noProbe = true
    scene.add(plane)
    this.ground = plane
    this.uniforms = m.uniforms
    this.mirror = new T.PerspectiveCamera()
  }
  resize(width, height, ratio) {
    if (this.rt) this.rt.dispose()
    this.rt = new T.WebGLRenderTarget(
      Math.max(64, Math.floor(width * ratio)),
      Math.max(40, Math.floor(height * ratio)),
      { minFilter: T.LinearFilter }
    )
    this.uniforms.uReflect.value = this.rt.texture
  }
  draw(renderer, scene, cam, time, weather, enabled, skip) {
    const r = this.mirror,
      u = this.uniforms
    u.uTime.value = time
    u.uWeather.value = weather
    u.uMirror.value = enabled ? 1 : 0
    if (!enabled) return
    cam.updateMatrixWorld()
    r.position.copy(cam.position)
    r.position.y *= -1
    const dir = cam.getWorldDirection(V())
    dir.y *= -1
    r.up.set(0, 1, 0).applyQuaternion(cam.quaternion)
    r.up.y *= -1
    r.lookAt(dir.add(r.position))
    r.projectionMatrix.copy(cam.projectionMatrix)
    r.projectionMatrixInverse.copy(cam.projectionMatrixInverse)
    r.updateMatrixWorld()
    u.uTransform.value.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse)
    this.ground.visible = false
    cam.visible = false
    for (const item of skip) item.visible = false
    const hidden = this.hiddenForMirror
    if (hidden) {
      for (const item of this.reflectionOmissions) {
        if (!item.visible) continue
        item.visible = false
        hidden.push(item)
      }
      for (const { item, bounds, range, maxHeight } of this.localReflections) {
        if (!item.visible) continue
        if (cam.position.y < maxHeight && bounds.distanceToPoint(cam.position) < range) continue
        item.visible = false
        hidden.push(item)
      }
    }
    try {
      renderer.setRenderTarget(this.rt)
      renderer.render(scene, r)
    } finally {
      this.ground.visible = true
      cam.visible = true
      for (const item of skip) item.visible = true
      if (hidden) {
        for (const item of hidden) item.visible = true
        hidden.length = 0
      }
    }
  }
}
