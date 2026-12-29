import { Directory, categoryIcon } from './directory.js'
import { scenicWalk } from './cycling.js'
import { BusCatalog } from './bus-panel.js'
import { BusNetwork } from './bus-network.js'
import { Planner } from './planner.js'
import {Album} from './album.js'
import { views, visit, albums, inAlbum } from './views.js'
import { Atlas } from './atlas.js'
import { Navigator } from './navigation.js'
import { RailCatalog } from './rail-panel.js'
import { RailNetwork } from './rail.js'
import { driveBridge, nearbyWalk, journeys } from './journeys.js'
import { roadTrip, busTrips } from './roadtrip.js'
import { PI, abs, clamp, sin, cos, hypot, level, angle, meters, distance, max, min } from './geo.js'
import { esc, button } from './panels.js'
import { icon } from './icons.js'
import { modes } from './pilot.js'
const $ = (q) => document.querySelector(q),
  all = (q) => document.querySelectorAll(q)
// Local names and common abbreviations can also be entered in the search box.
const aliases = {
  武汉长江大桥: ['一桥', '长江一桥', '长江大桥', '武汉大桥', '龟蛇两山'],
  江汉桥: ['江汉一桥'],
  晴川桥: ['彩虹桥'],
  武汉长江二桥: ['二桥'],
  知音桥: ['江汉二桥'],
  汉口水塔: ['水塔街'],
  鹦鹉洲长江大桥: ['鹦鹉洲大桥'],
  湖北省博物馆: ['省博', '曾侯乙编钟', '湖北博物馆'],
  武大樱花大道: ['武汉大学', '樱园', '珞珈山'],
  武大老斋舍: ['武汉大学', '樱花城堡'],
  武汉大学图书馆: ['武大'],
  武汉大学牌坊: ['武大', '珞珈山'],
  汉口江滩: ['江滩公园', '沿江大道'],
  中华路1号码头:['武中线','中华路码头','轮渡'],
  中华路2号码头:['黄鹤楼码头','晴川','江汉揽胜'],
  中华路3号码头:['汉阳门码头'],
  晴川码头:['江汉揽胜','汉阳'],
  行吟阁码头:['东湖游船','梅园码头'],
  武汉关码头: ['武中线', '江汉关码头', '轮渡'],
  江汉关: ['钟楼', '江汉关博物馆'],
  红楼: ['武昌起义军政府旧址', '武昌起义纪念馆', '辛亥革命', '首义广场'],
  辛亥革命博物院: ['首义广场', '辛亥革命博物馆'],
  东湖听涛: ['听涛景区', '行吟阁'],
  琴台大剧院: ['月湖'],
  琴台美术馆: ['月湖'],
  古琴台: ['月湖', '伯牙台'],
  龟山电视塔: ['龟山公园'],
  黄鹤楼: ['蛇山', '黄鹤楼公园'],
  黄鹤楼红墙:['红墙花窗','司门口红墙','钟意武汉','网红墙','hongqiang'],
  胭脂浮岛:['红墙','司门口观景台','yan zhifu dao'],
  武昌站: ['武昌火车站'],
  武汉站: ['武汉火车站', '高铁站'],
  汉口站: ['汉口火车站'],
  光谷广场: ['光谷', '鲁巷', '星河'],
  东湖游船: ['东湖码头', '东湖游船码头'],
}
const kindIcon = {
  楼阁: 'hill',
  高楼: 'hill',
  桥梁: 'bridge',
  码头: 'ship',
  江滩: 'sun',
  老街: 'walk',
  校园: 'walk',
  建筑: 'house',
  地图选点: 'pin',
  道路: 'car',
}
const signature = (v) => v.name + '@' + Math.round(v.x) + ',' + Math.round(v.z)
export class MapPanel {
  constructor(app) {
    this.app = app
    this.g = app.g
    this.p = app.u
    this.a = new Atlas(app.g, app.sites)
    this.nav = new Navigator(app.g)
    this.poi = app.sites
    this.dir = this.a.dir = new Directory(app.g, app.sites, aliases)
    this.rail = this.a.rail = new RailNetwork(app.g,this.dir,this.nav)
    this.buses = new BusNetwork(app.g,this.dir,this.nav)
    this.busCatalog = new BusCatalog(this)
    this.railCatalog = new RailCatalog(this)
    this.planner = new Planner(this)
    this.category = '全部'
    this.near = false
    this.limit = 70
    this.a.names = true
    this.a.metro = false
    this.tab = 'poi'
    this.area = '全部'
    this.search = ''
    this.items = this.poi
    this.tours = app.tours = journeys(app.g, busTrips(app.g, this.nav, this.poi))
    this.stars = app.options.stars
    this.views = views
    this.personal=new Album(app)
    this.thumbs = JSON.parse($('#postcards').textContent)
    this.chosen = null
    this.preview = null
    this.bind()
  }
  open(tab = 'poi', near = false) {
    const a = this.a
    a.frame(this.p, near)
    this.tab = tab
    this.tripType='全部'
    this.album='全部'
    this.personal.removing=null
    this.zone=this.a.zone=null
    this.area = this.category = '全部'
    this.near = false
    this.a.plan = this.a.planPoint = null
    if(tab==='bus'){
      this.busCatalog.enter(this.busSite)
      this.busSite=null
      return
    }
    if(tab==='rail'){
      this.railCatalog.enter(this.railSite)
      this.railSite=null
      return
    }
    if (tab === 'plan') {
      this.planner.open()
      return
    }
    $('#search').value = this.search = ''
    this.clear()
    this.list()
    if (tab === 'view') {
      this.clear()
      a.frame(this.p, false)
    } else if(tab==='poi'&&this.p.sailPass){
      a.plan=this.p.sailPass.q
      const b=a.plan.route.path.box
      const k=min((a.width-121)/max(b.X-b.x,226),(a.height-144)/max(b.Z-b.z,226))
      a.focus(b.cx,b.cz,clamp(k/a.allFit,1,72))
      this.redraw()
    } else if(tab==='poi' && (this.p.ride||this.p.bus)){
      const r=this.p.ride||this.p.bus
      a.plan=r.plan
      const b=r.leg.path.box
      const k=min((a.width-105)/max(b.X-b.x,225),(a.height-126)/max(b.Z-b.z,225))
      a.focus(b.cx,b.cz,clamp(k/a.allFit,1,65))
      this.redraw()
    } else if (tab === 'tour') this.select(this.tours.find((t) => t === this.p.tour) || this.tours[0])
    else if (a.waypoint) {
      const q = a.waypoint,
        b = a.autoRoad?.path.box
      const x0 = min(this.p.x, q.x, b?.x ?? Infinity),
        x1 = max(this.p.x, q.x, b?.X ?? -Infinity)
      const z0 = min(this.p.z, q.z, b?.z ?? Infinity),
        z1 = max(this.p.z, q.z, b?.Z ?? -Infinity)
      const s = min((a.width * 0.86) / max(465, x1 - x0), (a.height * 0.56) / max(465, z1 - z0))
      a.focus((x1 + x0) * 0.5, (z1 + z0) * 0.5, clamp(s / a.allFit, 1, 44))
      a.z += (a.height * 0.12) / a.scale
      this.select(q, false)
    } else if (!near) {
      const p = this.p,
        regional = this.app.active && (p.mode < 3 || abs(p.x) > 4600 || abs(p.z + 1850) > 3800)
      if (regional) a.focus(p.x, p.z, p.mode === 1 ? 5 : p.mode === 2 ? 3.82 : 2.15)
      else a.focus(-37, -1850, 1.69)
      a.render(p)
    }
  }
  clear() {
    this.preview = null
    this.chosen = null
    this.a.selected = null
    this.a.tourPath = null
    this.a.plan = this.a.planPoint = null
    this.a.railFocus=null
    this.a.busPreview=null
    this.a.planning = this.tab === 'plan'
    $('#detail').hidden = true
    this.redraw()
  }
  redraw(fast = false) {
    const a = this.a,
      p = this.p
    if (this.preview) {
      const q = Object.create(p)
      q.tour = this.preview
      q.progress = 0
      let wp = a.waypoint
      a.waypoint = null
      a.render(q, fast)
      a.waypoint = wp
    } else a.render(p, fast)
  }
  originHere() {
    const p = this.p
    if(p.bus)return this.dir.resolve(p.bus.current.site)
    if(p.ride)return this.dir.resolve(p.ride.doorSite)
    return this.poi.find((q) => q.access && distance(q.dest, p) < 28)
  }
  result(v, zoom = true) {
    if (this.tab === 'plan') return this.planner.pick(v)
    this.select(v, zoom)
  }
  scope(zone,filter='全部'){
    this.tab='poi'
    this.planner.input()
    this.zone=zone
    this.zoneFilter=filter
    this.clear()
    const a=this.a
    if(zone){
      const b=zone.area
      const k=min((a.width-88)/max(130,b.X-b.x),(a.height-119)/max(130,b.Z-b.z))
      a.focus(b.cx,b.cz,clamp(k/a.allFit,1,97))
    }
    this.list()
    this.redraw()
  }
  zoneItems(zone){
    const list=[...zone.list]
    const field=this.zoneFilter
    if(field==='出入口')return list.filter(v=>v.kind==='出入口')
    if(field==='餐饮')return list.filter(v=>v.cat==='餐饮'||/食堂|餐厅|餐饮|食府/.test(v.name))
    if(field==='游览')return list.filter(v=>['地标','公园','人文'].includes(v.cat))
    if(field==='停车')return list.filter(v=>/停车|充电站/.test(v.kind+v.name))
    const rank=v=>v.rank+(v.kind==='出入口'?25:0)+(v.estate?16:0)
    return list.sort((a,b)=>rank(b)-rank(a))
  }
  list(reset = true) {
    const query = this.search.trim(),
      tab = this.tab
    for (const b of all('#tabs button')) b.classList.toggle('selected', b.dataset.act === 'maptab:' + tab)
    for (const b of all('#areas button'))
      b.classList.toggle('selected', b.dataset.act === 'area:' + this.area)
    const planning = tab === 'plan'
    if(tab!=='poi')this.zone=null
    const zone=this.a.zone=this.zone
    $('#areas').hidden=!!zone
    $('#scopeRow').hidden=!zone
    if(zone){
      const format=k=>'<button class="'+(this.zoneFilter===k?'selected':'')+'" data-act="zoneFilter:'+k+'">'+k+'</button>'
      $('#scopeRow').innerHTML='<button class="zoneBack" data-act="zoneClose" title="返回全部地点">'+icon('close',13)+'<span>'+esc(zone.parent.name)+'</span></button>'+
        ['全部','出入口','餐饮','游览','停车'].map(format).join('')
    }
    if(tab==='poi'&&this.p.sailPass)this.a.plan=this.p.sailPass.q
    const followTrain=tab==='poi'&&this.p.ride
    const followBus=tab==='poi'&&this.p.bus
    if(followTrain||followBus)this.a.plan=(followTrain||followBus).plan
    this.a.bikeView=tab==='plan'?this.planner.walk==='bike':tab==='tour'?this.tripType==='骑行'||this.preview?.bike:tab==='poi'&&!!this.p.bike
    this.a.railView=tab==='rail'||(planning&&this.planner.metro)||!!followTrain
    if(tab!=='rail')this.a.railFocus=null
    $('#layers [data-act="layer:metro"]').setAttribute('aria-pressed',String(this.a.metro||this.a.railView))
    $('#planner').hidden = !planning
    if (planning) this.planner.header()
    else $('#search').placeholder = zone?'在选定范围内搜索':'地点、路口、拼音或经纬度'
    $('#finder').hidden = tab !== 'poi' && !(planning && this.planner.edit)
    $('#category').value = this.category
    $('#filters button').classList.toggle('selected', this.near)
    this.a.cat = tab === 'poi' || (planning && this.planner.edit) ? this.category : '全部'
    this.a.matches = null
    this.a.planning = planning
    $('#catalog').classList.toggle('planning', planning)
    const catalog = $('#sitelist')
    catalog.classList.toggle('album', tab === 'view')
    $('.panelnote span').textContent =
      tab === 'view' ? '点图前往取景处，时段和天气也会同步切换' : '点击地点或任意地图位置，选择前往方式'
    if (planning) {
      $('.panelnote span').textContent = this.planner.edit
        ? '在搜索结果或地图上选择起终点'
        : '游戏内路线 · 虚线为直线接驳'
      if(this.planner.water)$('.panelnote span').textContent='蓝色航线 · 绿色步行 · 虚线接驳'
      if(this.planner.walk==='bike')$('.panelnote span').textContent='绿色自行车道 · 蓝色骑行 · 橙色推行'
      if (!this.planner.edit) {
        this.items = []
        catalog.innerHTML = this.planner.details()
        if (reset) catalog.scrollTop = 0
        return
      }
    }
    if(tab==='bus'){
      this.busCatalog.list(catalog)
      if(reset)catalog.scrollTop=0
      return
    }
    if(tab==='rail'){
      this.railCatalog.list(catalog)
      if(reset)catalog.scrollTop=0
      return
    }
    if (tab === 'view') {
      this.items = []
      const tags=[...albums,'我的'].map(a=>'<button class="'+(this.album===a?'selected':'')+'" data-act="album:'+a+'">'+a+'</button>').join('')
      const bar='<div class="busChips photoChips">'+tags+'</div>'
      if(this.album==='我的'){
        $('.panelnote span').textContent='点照片返回机位，点地图查看位置'
        catalog.innerHTML=bar+this.personal.html()
        if(reset)catalog.scrollTop=0
        return
      }
      catalog.innerHTML = bar+views
        .map(
          ({ id, name, info }, i) => !inAlbum(views[i],this.album)?'':
            `<button data-act="viewpoint:${i}" title="前往${name}">${this.thumbs[id] ? '<img alt="" src="' + this.thumbs[id] + '">' : ''}<span><strong>${name}</strong><small>${info}</small></span></button>`,
        )
        .join('')
      if (reset) catalog.scrollTop = 0
      return
    }
    let items = []
    if (reset) this.limit = 70
    let prefix = '',
      suffix = ''
    if (tab === 'poi' || planning) {
      const results = this.dir.search(query, this.area, this.category, this.p, this.near,zone?this.zoneItems(zone):null)
      this.total = results.length
      items = results.slice(0, this.limit)
      $('#matches').textContent = results.length.toLocaleString('zh-CN') + ' 条'
      if (planning && !query && !this.near && this.category === '全部' && this.area === '全部')
        prefix = this.planner.suggestions()
      if (results.length > this.limit)
        suffix =
          '<button class="morelist" data-act="more">再看 ' +
          min(70, results.length - this.limit) +
          ' 条</button>'
      if(query||zone)this.a.matches=results.slice(0,240)
      if(zone){
        prefix='<button class="zoneTitle" data-act="zoneHome">'+icon('map',16)+'<span>'+esc(zone.parent.name)+'</span><em>全览</em></button>'
        $('.panelnote span').textContent='圈内地点按地图位置归类 · 门的位置可能有偏差'
      }else if(!results.length&&/^\s*\d{2,3}\.\d+/.test(query)){
        prefix='<div class="empty">请输入图内的 WGS84 经纬度<br>如 30.5471, 114.2970</div>'
      }
    } else if (tab === 'tour'){
      const type=t=>t.bike?'骑行':t.mode===0?'步行':t.mode===1?'公路':t.mode===2?'水上':'空中'
      const categories=['全部','步行','骑行','公路','水上','空中']
      items=this.tours.filter(t=>this.tripType==='全部'||type(t)===this.tripType)
      prefix='<div class="busChips tourFilters">'+categories.map(k=>'<button data-act="tripType:'+k+'" class="'+(this.tripType===k?'selected':'')+'">'+k+'</button>').join('')+'</div>'
      $('.panelnote span').textContent=items.length+' 条观光路线 · 途中可接管或切换视角'
    }
    else items = this.stars.map((t) => this.dir.restore(t))
    this.items = items
    const box = $('#sitelist')
    box.innerHTML =
      prefix +
      (items
        .map((v, i) => {
          const trip = tab === 'tour',
            n = trip
              ? v.coach
                ? 'bus'
                : v.bike?'bike':modes[v.mode].icon
              : kindIcon[v.kind] || categoryIcon[v.cat] || 'pin'
          const title = trip
            ? v.desc
            : v.area +
              ' · ' +
              v.kind +
              (v.note && v.kind !== '道路' ? ' · ' + v.note : v.address ? ' · ' + v.address : '')
          const matching = trip
            ? this.preview === v
            : this.chosen && signature(this.chosen) === signature(v)
          return `<button data-act="choose:${i}" class="${matching ? 'selected' : ''}"><i>${icon(n, 18)}</i><span><strong>${esc(v.name)}</strong><small>${esc(title)}</small></span><em>${meters(trip ? v.len : distance(this.p, v))}</em></button>`
        })
        .join('') ||
        `<div class="empty">${tab === 'star' ? '还没有收藏。<br>选中一个地方，点击星标即可保存。' : '暂时没有找到，试试道路名、拼音或调整分类。'}</div>`) +
      suffix
    if(followTrain||followBus){
      const r=followTrain||followBus
      box.insertAdjacentHTML('afterbegin','<button class="backRide tripLink" data-act="back">'+icon(followBus?'bus':'metro',15)+'<span>返回'+(followBus?'公交':'列车')+' · '+esc(r.line.label)+'<small>'+esc(r.standing?r.current.name:'下一站 '+r.next.name)+'  →  '+esc(r.leg.to.name)+'</small></span></button>')
    }
    if (reset) box.scrollTop = 0
  }
  select(v, zoom = true) {
    if (!v) return
    this.dir.resolve(v)
    const a = this.a,
      trip = !!v.path
    this.preview = trip ? v : null
    this.chosen = trip ? null : v
    a.selected = trip ? null : v
    let top = window.innerWidth <= 620 ? 0.17 : 0.135
    if (zoom) {
      if (trip) {
        const b = v.path.box,
          ratio = min(a.width / (b.X - b.x + 750), (a.height * 0.68) / (b.Z - b.z + 750))
        a.focus(b.cx, b.cz, clamp(ratio / a.allFit, 1, 20))
        a.z += (top * a.height) / a.scale
      } else {
        a.focus(
          v.x,
          v.z,
          max(
            a.zoom,
            v.bridge
              ? 3.5
              : v.osm && v.cat !== '地标'
                ? min(50, 0.61 / a.allFit)
                : min(26, 0.37 / a.allFit),
          ),
        )
        a.z += (top * a.height) / a.scale
      }
    }
    this.detail()
    this.list(false)
    this.redraw()
  }
  // Nearby courtyards often share one vehicle access road. Look for a
  // real footpath instead of offering an impossible 10 m car journey.
  quickWalk(v){
    const u=this.p
    const here=u.bus||u.ride?this.originHere()?.dest:u
    if(!here||v.bridge||v.mode!==0||here===u&&(u.mode!==0||u.lookout||u.bridge>=0))return null
    const d=distance(here,v.dest)
    if(d<2||d>260)return null
    const old=this.footPreview
    if(old&&old.place===v&&old.x===here.x&&old.z===here.z&&old.y===here.y)return old.trip
    let trip=nearbyWalk(this.g,here,v)
    if(!trip){
      const point={x:here.x,z:here.z,y:here.y,bridge:here.bridge}
      const {ride,route}=scenicWalk(this.g,this.nav,{dest:point},v,true)
      if(ride&&route.fromGap<2&&route.toGap<2&&ride.len<d*2.25+42)
        trip={...ride,destination:v,guided:true}
    }
    this.footPreview={x:here.x,z:here.z,y:here.y,place:v,trip}
    return trip
  }
  detail() {
    const v = this.preview || this.chosen
    if (!v) return
    const trip = !!v.path,
      d = $('#detail')
    let favo = !trip && this.stars.some((t) => signature(t) === signature(v))
    const tag = trip
      ? '沿途观光 · ' + (v.coach ? '巴士' : v.liner ? (v.liner.lake?'游船':'轮渡') : v.bike?'骑行':modes[v.mode].name) + ' · ' + meters(v.len)
      : v.area + ' · ' + v.kind + ' · 距你 ' + meters(distance(this.p, v))
    const zone=!trip&&this.dir.grounds(v)
    const byFoot = !trip && this.quickWalk(v)
    let actions = trip
      ? `<button data-act="depart" class="go">${icon('play', 15)} 开始观光</button>`
      : `
    <button data-act="jump" class="go">${icon(modes[v.mode].icon, 17)}${v.bridge ? '驾车上桥' : '到这里'}</button>
    ${v.cat==='公交'&&this.busCatalog.match(v,110)?'<button class="go" data-act="busAt">'+icon('bus',16)+' 公交乘车</button>':''}
    ${this.rail.identify(v)?'<button class="go" data-act="railAt">'+icon('metro',16)+' 地铁乘车</button>':''}
    ${zone?'<button class="scopeButton" data-act="zone">'+icon('map',16)+(zone.school?' 校内地点':' 范围内地点')+' '+zone.list.length+'</button>':''}
    ${v.bridge ? `<button data-act="jumpRev">从对岸出发</button><button data-act="bridgeWalk">桥上步行</button>` : ''}
    ${!v.bridge && v.mode < 2 && distance(v.dest, this.p) > 4 ? '<button data-act="taxi">' + (byFoot ? '走过去' : '开车去') + '</button>' : ''}
    ${v.tower ? ' <button data-act="see">'+(v.tower.cinema?'入座观影':v.tower.photo?'花窗取景':v.tower.balloon?'搭乘气球':'登高远眺')+'</button>' : ''}
    ${v.bridge ? ' <button data-act="auto">自动过桥</button>' : '<button data-act="aerial">空中看</button>'}
    ${!v.bridge && v.mode < 2 ? '<button data-act="routeTo" class="routeTo">' + icon('route', 16) + ' 路线</button><button data-act="routeFrom">从这里出发</button>' : ''}
    <button data-act="pin">${icon('route', 16)} 标记路线</button>`
    d.innerHTML = `<article><div><div class="tag">${esc(tag)}</div><h3>${esc(v.name)}</h3><div class="sub">${esc(v.desc)}</div>${trip ? '' : '<div class="geoinfo">' + esc([this.dir.coord(v), this.dir.nearestBuilding(v)].filter(Boolean).join(' · ')) + '</div>'}</div>
   <nav>${trip ? '' : button('favorite', 'star', favo ? '取消收藏' : '收藏地点', favo ? 'saved' : '', 19)}${button('clear', 'close', '关闭详情', '', 17)}</nav>
   </article><aside>${actions}</aside>`
    d.hidden = false
  }
  favorite() {
    const v = this.chosen
    if (!v) return
    let id = this.stars.findIndex((t) => signature(t) === signature(v))
    if (id < 0) {
      const { x, z, name, area, dest, mode, desc, kind } = v
      this.stars.unshift({
        x,
        z,
        name,
        area,
        dest: { x: dest.x, z: dest.z, yaw: dest.yaw },
        mode,
        desc,
        kind,
      })
      if (this.stars.length > 60) this.stars.pop()
      this.app.toast('已收藏 · ' + v.name)
    } else {
      this.stars.splice(id, 1)
      this.app.toast('已取消收藏')
    }
    this.app.save()
    this.list(false)
    this.detail()
  }
  reroute() {
    const a = this.a,
      q = a.waypoint
    if (!q) return
    const u = this.p
    if (q.mode === 2 || u.mode > 1) {
      a.autoRoad = null
      return
    }
    a.autoRoad = this.nav.find(u.mode === 1 ? this.originHere() || u : u, q, u.bike?'bike':u.mode === 0)
  }
  place(action) {
    let v = this.chosen,
      p = this.p,
      a = this.a
    if (action === 'depart' && this.preview) {
      a.setPin(null)
      this.app.play()
      p.route(this.preview)
      if (this.preview.time !== undefined) this.app.setPeriod(this.preview.time)
      this.app.modeChanged()
      return
    }
    if (!v) return
    this.dir.resolve(v)
    if (action === 'taxi') {
      const trip = this.quickWalk(v) || roadTrip(this.g, this.nav, this.originHere() || p, v)
      if (!trip) {
        this.app.toast(
          distance(p, v.dest) < 55
            ? '目的地就在附近，可以直接步行'
            : '未找到连通的车道，可以直接选「到这里」',
        )
        return
      }
      a.setPin(null)
      this.app.play()
      p.route(trip)
      this.app.modeChanged()
      return
    }
    if (action === 'pin') {
      if(p.ride||p.bus)p.reset(0,this.originHere().dest)
      p.connect=p.sailPass=null
      p.cancel(true)
      a.setPin(v.bridge ? { ...v, dest: v.bridge.place(v.bridge.focus, 0) } : v)
      this.reroute()
      this.app.play()
      this.app.toast(a.autoRoad ? '已在小地图标出道路路线' : '已标出目的地方向')
      return
    }
    this.app.play()
    a.setPin(null)
    if (action === 'auto') {
      p.route(driveBridge(this.g, v.bridge.i))
      this.app.modeChanged()
      return
    } else if (action === 'aerial') {
      const n = v.tower ? min(666, v.tower.y + 77) : 145
      const yaw = v.dest.yaw ?? 0
      const d = v.tower ? max(222, n * 1.26) : 273
      p.moveTo(3, v.x - sin(yaw) * d, v.z + cos(yaw) * d, yaw, n)
      p.aim = 0.45
    } else if (v.bridge) {
      if (action === 'bridgeWalk') {
        const b = v.bridge,
          q = b.place(b.focus - b.len * 0.081, -(b.w * 0.5 - 1.395))
        q.y += 0.169
        p.reset(0, q)
        p.aim = 0.106
      } else if (action === 'jumpRev') {
        const b = v.bridge,
          q = b.place(b.len - 21, -(b.w - 5.3) * 0.25)
        q.yaw += PI
        p.reset(1, q)
      } else p.reset(1, v.dest)
    } else {
      p.moveTo(v.mode, v.dest.x, v.dest.z, v.dest.yaw)
      if (action === 'see' && v.tower) p.observe(v.tower)
      if (v.aim != null && action !== 'see') {
        p.aim = v.aim
        p.grace = 10
      }
    }
    this.app.modeChanged()
    if (!p.lookout) this.app.toast(v.name + ' · ' + p.config.hint)
  }
  handle(action, arg) {
    let a = this.a
    if(action==='zone'||action==='zoneHome'||action==='zoneClose'||action==='zoneFilter'){
      const zone=action==='zone'?this.dir.grounds(this.chosen):action==='zoneClose'?null:this.zone
      this.scope(zone,action==='zoneFilter'?arg:'全部')
      return
    }
    if(action==='maptab' && arg==='bus'){
      this.busCatalog.enter(this.chosen)
      return
    }
    if(this.busCatalog.handle(action,arg))return
    if(action==='maptab' && arg==='rail'){
      this.railCatalog.enter(this.chosen)
      return
    }
    if(this.railCatalog.handle(action,arg))return
    if (action === 'layer') {
      if(arg==='metro' && a.railView){
        if(this.tab==='rail')this.handle('maptab','poi')
        else this.app.toast(this.p.ride?'乘车途中自动显示线路':'地铁路线已显示 · 可切换驾车或步行')
        return
      }
      a[arg] = !a[arg]
      $('#layers [data-act="layer:' + arg + '"]').setAttribute('aria-pressed', String(a[arg]))
      this.redraw()
      return
    }
    if (action === 'routeTo' || action === 'routeFrom') {
      this.planner.open(this.chosen, action === 'routeTo' ? 'to' : 'from')
      return
    }
    if (this.tab === 'plan' && this.planner.handle(action, arg)) return
    if(this.tab==='view'&&this.personal.handle(action,arg))return
    if(action==='album'){
      this.personal.removing=null
      this.album=arg
      this.list()
      return
    }
    if(action==='tripType'){
      this.tripType=arg
      this.clear()
      this.list()
      this.select(this.items[0])
      return
    }
    if (action === 'maptab') {
      if (arg === 'plan') {
        this.planner.open(this.chosen)
        return
      }
      this.planner.input()
      this.tab = arg
      this.tripType='全部'
      this.zone=null
      this.clear()
      this.list()
      if (arg === 'tour') this.select(this.tours[0])
      else this.redraw()
    } else if (action === 'viewpoint') visit(this.app, +arg)
    else if (action === 'area') {
      this.area = arg
      this.clear()
      this.list()
    } else if (action === 'nearby') {
      this.near = !this.near
      this.list()
      if (this.near&&!this.zone) a.frame(this.p, true)
      this.redraw()
    } else if (action === 'more') {
      const y = $('#sitelist').scrollTop
      this.limit += 70
      this.list(false)
      $('#sitelist').scrollTop = y
    } else if (action === 'choose') this.result(this.items[+arg])
    else if (action === 'locate' || action === 'fit') {
      if (this.tab !== 'plan' && this.tab !== 'rail' && this.tab!=='bus') this.clear()
      a.frame(this.p, action === 'locate')
    } else if (action === 'clear') {
      this.clear()
      this.list(false)
    } else if (action === 'in' || action === 'out') {
      a.zoomTo(a.width / 2, a.height / 2, action === 'in' ? 1.56 : 0.64)
      this.redraw()
    } else if (action === 'favorite') this.favorite()
    else if (
      ['jump', 'jumpRev', 'bridgeWalk', 'auto', 'see', 'aerial', 'depart', 'pin', 'taxi'].includes(action)
    )
      this.place(action)
  }
  bind() {
    const a = this.a,
      c = a.big,
      points = new Map()
    let drag = null,
      pinch = 0,
      frame = 0,
      timer
    const pt = (e) => {
      let r = c.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const change = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0
          if (this.app.state === 'map') this.redraw(true)
        })
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (this.app.state === 'map') this.redraw()
      }, 126)
    }
    c.onwheel = (e) => {
      e.preventDefault()
      let { x, y } = pt(e)
      a.zoomTo(x, y, Math.exp(-clamp(e.deltaY, -200, 200) * 0.0026))
      change()
    }
    c.onpointerdown = (e) => {
      if (e.button > 0) return
      c.setPointerCapture(e.pointerId)
      const q = pt(e)
      points.set(e.pointerId, q)
      if (points.size === 1) drag = { ...q, sx: q.x, sy: q.y, tap: true }
      else {
        const [l, r] = [...points.values()]
        pinch = hypot(r.x - l.x, r.y - l.y)
        if (drag) drag.tap = false
      }
    }
    c.onpointermove = (e) => {
      if (!points.has(e.pointerId) || !drag) return
      let q = pt(e)
      points.set(e.pointerId, q)
      if (points.size > 1) {
        const [l, r] = [...points.values()],
          d = hypot(r.x - l.x, r.y - l.y)
        if (pinch > 2 && d > 2) a.zoomTo((r.x + l.x) / 2, (r.y + l.y) / 2, d / pinch)
        pinch = d
        drag.tap = false
      } else {
        if (hypot(q.x - drag.sx, q.y - drag.sy) > 4) {
          drag.tap = false
          c.classList.add('drag')
        }
        if (!drag.tap) a.pan(q.x - drag.x, q.y - drag.y)
      }
      drag.x = q.x
      drag.y = q.y
      change()
    }
    c.onpointerup = c.onpointercancel = (e) => {
      if (!points.delete(e.pointerId) || !drag) return
      if (points.size) {
        Object.assign(drag, [...points.values()][0])
        return
      }
      if (drag.tap && e.type === 'pointerup') {
        let q = pt(e),
          v = a.at(q.x, q.y)
        if (v) {
          if (this.tab === 'plan' || this.tab==='rail'||this.tab==='bus') {
            if(this.tab==='bus')this.busCatalog.pick(v)
            else if(this.tab==='rail')this.railCatalog.pick(v)
            else this.planner.pick(v)
            c.classList.remove('drag')
            drag = null
            return
          }
          if (this.tab !== 'poi') {
            this.tab = 'poi'
            this.list()
          }
          this.select(v, false)
          if (q.y > a.height * 0.64) {
            a.z = v.z + (a.height * 0.135) / a.scale
            this.redraw()
          }
        }
      }
      c.classList.remove('drag')
      drag = null
    }
    $('#category').onchange = (e) => {
      this.category = e.target.value
      this.clear()
      this.list()
      this.redraw()
    }
    $('#search').oninput = (e) => {
      this.search = e.target.value
      this.list()
      clearTimeout(this.inputDraw)
      this.inputDraw = setTimeout(() => {
        if (this.app.state === 'map') this.redraw()
      }, 120)
    }
    $('#search').onkeydown = (e) => {
      if (e.key === 'Enter' && !e.isComposing && this.items.length) {
        this.result(this.items[0])
        e.target.blur()
      }
    }
  }
}
