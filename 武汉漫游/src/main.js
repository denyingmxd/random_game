import {parking}from './parking.js'
import {islands}from './island-scene.js'
import {Raycaster} from 'three'
import {lingbo} from './lingbo.js'
import {cinnabar} from './rouge.js'
import { lakeside } from './lakeside.js'
import { citySites } from './citysites.js'
import { overpasses } from './overpasses.js'
import { Roofs } from './roofs.js'
import { Atmosphere } from './atmosphere.js'
import { groves } from './groves.js'
import { Explorer, options as settings } from './explorer.js'
import { bridges } from './bridges.js'
import { temples } from './temples.js'
import { skyline } from './skyline.js'
import { places } from './places.js'
import { quarters } from './quarters.js'
import { waterfront } from './waterfront.js'
import { riverparks } from './riverparks.js'
import { Geo } from './geo.js'
import { Render } from './render.js'
import { elevated } from './viaduct.js'
import { terrain, streets, metropolis } from './urban.js'
const $ = (s) => document.querySelector(s)
const afterPaint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 3)))
async function progress(text, d) {
  $('#load p').textContent = text
  $('#load i').style.setProperty('--loaded', d + '%')
  await afterPaint()
}
async function readDB(key = '#db') {
  const string = atob($(key).textContent.trim())
  const a = new Uint8Array(string.length)
  for (let i = 0; i < a.length; i++) a[i] = string.charCodeAt(i)
  const stream = new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))
  if (key !== '#seeds') return new Response(stream).json()
  return new Uint32Array(await new Response(stream).arrayBuffer())
}
async function media() {
  const files = JSON.parse($('#assets').textContent)
  const images = {}
  await Promise.all(
    Object.entries(files).map(async ([id, url]) => {
      if (!url.startsWith('data:image/')) return
      const image = new Image()
      image.src = url
      await image.decode()
      images[id] = image
    }),
  )
  return images
}
async function boot() {
  const t = performance.now(),
    states = []
  const stage = async (s, d) => {
    states.push([s, Math.round(performance.now() - t)])
    await progress(s, d)
  }
  await stage('正在展开武汉地图', 6)
  const [db, images, seeds, fabric] = await Promise.all([
    readDB(),
    media(),
    readDB('#seeds'),
    readDB('#fabric'),
  ])
  db.fabric = fabric
  const options = settings()
  const r = new Render($('#world'), images, options)
  r.prelink()
  await stage('连接长江与汉江', 19)
  const g = new Geo(db)
  await stage('绘制两江四岸', 31)
  r.coastline(g)
  terrain(r, g)
  parking(r,g)
  await stage('铺设街道与步道', 45)
  streets(r, g)
  overpasses(r, g)
  lakeside(r, g)
  lingbo(r,g)
  await stage('还原三镇天际线', 62)
  elevated(r,g)
  metropolis(r, g)
  citySites(r, g)
  bridges(r, g)
  temples(r, g)
  islands(r,g)
  skyline(r, g)
  places(r, g)
  cinnabar(r,g)
  quarters(r, g)
  waterfront(r, g)
  riverparks(r, g)
  await stage('栽种行道树与沿江绿带', 78)
  groves(r, g, seeds)
  r.atmo = new Atmosphere(r, g)
  r.roofs = new Roofs(r, g)
  await stage('准备江城之旅', 91)
  const app = new Explorer(r, g, options)
  if(__QA__)states.push(['交互准备',Math.round(performance.now()-t)])
  if(__QA__){
    const hooks=[]
    const probe=(o,n)=>{
      const f=o[n]
      if(!f)return
      hooks.push(()=>{o[n]=f})
      o[n]=function(...a){
        const v=f.apply(this,a)
        states.push([n, Math.round(performance.now()-t)])
        return v
      }
    }
    for(const k of ['dressing','life','contact'])probe(app[k],'update')
    for(const k of ['doShadow','reflect'])probe(r,k)
    probe(r.renderer,'render')
    app.launch()
    for(const reset of hooks)reset()
  }else app.launch()
  states.push(['完毕', Math.round(performance.now() - t)])
  if (__QA__) {
    let { u, fleet, life, sites, tours } = app
    const freeze = () => {
      app.debugStop = true
      $('#ui').hidden = true
      fleet.root.visible = false
    }
    const view = (p, t, tm = 0, fov = 60) => {
      freeze()
      r.period(tm, true)
      r.u.reflectActive.value = 0
      const q = { mode: 3, speed: 0, yaw: 0, ...p }
      life.update(0.016, q, true)
      app.contact.update(q, life, false)
      app.dressing.update(q, true)
      r.look(p, t, fov)
      r.render(0.016, q, true)
    }
    const pick=(x=.5,y=.5)=>{
      const ray=new Raycaster(),items=[]
      ray.setFromCamera({x:x*2-1,y:1-y*2},r.camera)
      r.scene.traverseVisible(o=>{if(o.isMesh&&!o.isInstancedMesh&&!o.geometry.isInstancedBufferGeometry)items.push(o)})
      const names=new Set()
      return ray.intersectObjects(items,false).filter(q=>{if(names.has(q.object.name))return false; names.add(q.object.name);return true})
        .slice(0,8).map(q=>[q.object.name,...q.point.toArray().map(n=>Math.round(n*10)*.1)])
    }
    window.__whTest = { pick,app, r, g, u, view, freeze, fleet, life, sites, tours, states, options }
  }
}
boot().catch((e) => {
  console.error(e.stack || e.message || e)
  $('#load').hidden = false
  $('#load p').textContent = '载入失败，请用支持 WebGL 2 的新版 Chrome 打开完整文件'
})
