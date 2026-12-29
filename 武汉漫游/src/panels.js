import { icon, seal } from './icons.js'
import { modes } from './pilot.js'
import { periods } from './render.js'
export const timeIcons = ['sun', 'dusk', 'moon', 'mist']
export const esc = (s) =>
  String(s).replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[c],
  )
export const button = (id, name, title, extra = '', sz = 20) =>
  `<button type="button" data-act="${id}" class="icon ${extra}" title="${title}" aria-label="${title}">${icon(name, sz)}</button>`
const top = (play = false) => `<div class="actions">
 ${
   play
     ? `<button class="with time" data-act="time" title="切换时段 T">${icon('sun', 19)} 晴日</button>
 ${button('labels', 'pin', '显示或隐藏地标名 L', 'labelToggle')}
 ${button('view', 'eye', '切换视角 V', 'views')}
 ${button('photo', 'camera', '保存风景照片 K', 'pics')}`
     : ''
 }
 ${button('sound', 'sound', '环境声 N', 'audio')}
 ${button('settings', 'gear', '设置与操作 H', 'controls')}
 ${button('full', 'full', '全屏 F', 'maximise')}
</div>`
export const starts = [
  ['heli', '空中俯瞰', '龟山 · 长江大桥'],
  ['car', '驾车过江', '汉阳往武昌'],
  ['ship', '两江游船', '沿长江看三镇'],
  ['walk', '步行登楼', '黄鹤楼公园'],
]
const copyright = `<span class="attribution">© OpenStreetMap contributors · ODbL 1.0</span>`
export function layout(last) {
  return `
 <section id="home">
   <div class="cover"></div>
   <div class="mast">
    <div class="homebrand">${seal}<div><strong>江城</strong><span>W U H A N</span></div></div>
    ${top()}
   </div>
   <div id="hero">
    <div class="eyebrow"><i></i> 两江三镇 <span> / </span> 自由漫游</div>
    <h1>武汉漫游<sup>江<br>城</sup></h1>
    <p>从武昌到汉口，再过汉江去汉阳。</p>
    <div class="row">
      <button class="primary" data-act="start" id="start">开始漫游 ${icon('arrow', 23)}</button>
      <button class="outline" data-act="map">${icon('map')} 打开地图</button>
    </div>
    <button id="continue" data-act="resume" ${last ? '' : 'hidden'}>${icon('undo', 16)} 继续上次漫游 <span></span></button>
   </div>
   <div class="itinerary"><div class="caption">选 择 起 点</div><div class="origins">
   ${starts
     .map(
       ([id, title, desc], i) => `<button data-act="origin:${i}" class="origin ${i === 0 ? 'active' : ''}">
     ${icon(id, 25)}<span>${title}<small>${desc}</small></span></button>`,
     )
     .join('')}
   </div></div>
   <div class="place-caption">${icon('pin', 17)}<span>长江大桥 <b>·</b> 龟山</span></div>
   <button class="homecredit" data-act="about">${copyright}</button>
 </section>
 <section id="hud" hidden>
  <div id="beacons" hidden></div>
  <div class="mast">
   <button id="location" data-act="map" title="打开地图 M">${icon('map', 24)}
    <span><small id="district">武汉</small><strong id="road">长江</strong></span><kbd>M</kbd>
   </button>
   ${top(true)}
  </div>
  <div class="tracking" hidden>
   <span class="routeicon"><svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 1L21 22 12 17 3 22Z"/></svg></span>
   <button id="pauseTrip" data-act="park" title="暂停观光 J" aria-label="暂停观光">${icon('pause', 15)}</button>
   <div class="routeCore">
    <span id="routeTitle"></span><small id="guide"></small>
    <input id="progress" type="range" value="0" min="0" step="1" max="10000" title="拖动以跳到沿途任意位置" aria-label="观光进度">
   </div>
   <button id="followPin" hidden data-act="park" title="沿路线自动前进 J">自动前进</button>
   <button id="pace" data-act="pace" title="观光倍速 X" aria-label="切换观光倍速">1×</button>
   <button data-act="stop" aria-label="停止观光或取消标记">${icon('close', 17)}</button>
  </div>
  <button id="radar" data-act="map" title="地图与观光路线 M">
   <canvas id="mini" width="276" height="276"></canvas>
   <span>${icon('map', 14)} 地图</span>
  </button>
  <button id="alongStop" data-act="nextStop" hidden title="跳到下一个沿途地点并停车看景 Y">
    <span><small id="stopLabel"></small><b id="stopTitle"></b></span><em>看景 <kbd>Y</kbd></em>
  </button>
  <button id="event" class="primary" data-act="observe" hidden></button>
  <div id="mode-row">
   <div id="travelmodes">
    ${modes.map(({ name, icon: i }, n) => `<button data-act="travel:${n}" aria-label="${name}" title="${name} ${n + 1}">${icon(i, 22)}<b>${name}</b><kbd>${n + 1}</kbd></button>`).join('')}
    <button data-act="cycle" aria-label="骑行" title="骑行 8">${icon('bike',22)}<b>骑行</b><kbd>8</kbd></button>
   </div>
   <div class="tips" id="hint"></div>
  </div>
  <aside id="instrument">
   <div id="streetInfo" hidden>
     <span id="signSpeed" hidden title="游戏道路限速"></span>
     <span id="signalPreview" hidden><i></i><b id="signalMeters"></b><em id="signalSeconds"></em></span>
   </div>
   <div class="altitude" hidden>高度 <b id="alt">0</b> m</div>
   <div id="velocity"><b id="speed">0</b> <span>km/h</span></div>
   <div class="gauge"><i></i></div>
  </aside>
  <button class="credit" data-act="about">${copyright}</button>
  <button id="trainBtn" data-act="metro" title="地铁漫游 6">${icon('metro',17)} 地铁 <kbd>6</kbd></button>
  <button id="busBtn" data-act="buses" title="公交漫游 7">${icon('bus',17)} 公交 <kbd>7</kbd></button>
  <div id="trainHud" hidden></div>
  <button id="tourBtn" data-act="tours">${icon('route', 18)} 观光路线</button>
  <div id="touchpad">
    <div id="joystick"><i></i></div>
    <div class="touchbtns">
      <button id="lift" data-hold="rise">${icon('up', 22)}</button>
      <button id="sink" data-hold="sink">${icon('down', 22)}</button>
      <button data-hold="boost">加速</button>
      <button id="bell" data-act="bell" hidden>响铃</button>
      <button id="brake" data-hold="brake">停车</button>
    </div>
  </div>
 </section>
 <section id="atlas" hidden aria-label="武汉地图">
  <aside id="catalog">
   <header><div><span class="mapkicker">WUHAN</span><h2>漫游地图</h2></div>${button('back', 'close', '返回漫游 Esc')}</header>
   <div id="tabs">
    <button data-act="maptab:poi">地点</button><button data-act="maptab:plan">路线</button><button data-act="maptab:tour">观光</button>
    <button data-act="maptab:rail">地铁</button><button data-act="maptab:bus">公交</button><button data-act="maptab:view">取景</button><button data-act="maptab:star">收藏</button>
   </div>
   <div id="planner" hidden></div>
   <div id="finder"><label>${icon('search', 18)}<input type="search" maxlength="72" placeholder="搜地点、道路、地铁或拼音" aria-label="搜索地点、道路、地铁或拼音" spellcheck="false" autocomplete="off" id="search"></label>
    <div id="scopeRow" hidden></div>
    <div id="areas">
     ${['全部', '武昌', '汉口', '汉阳', '桥梁'].map((v) => `<button data-act="area:${v}">${v}</button>`).join('')}
    </div>
    <div id="filters"><select id="category" title="地点分类" aria-label="地点分类">${['全部', '地标', '地铁', '公交', '人文', '公园', '教育', '医疗', '商业', '餐饮', '社区', '出行', '住宿', '服务', '建筑', '道路'].map((t) => '<option value="' + t + '">' + (t === '全部' ? '全部分类' : t) + '</option>').join('')}</select><button data-act="nearby">${icon('locate', 13)} 离我近</button><span id="matches"></span></div>
   </div>
   <div id="sitelist"></div>
   <div class="panelnote">${icon('pin', 15)}<span>点击地点或任意地图位置，选择前往方式</span></div>
  </aside>
  <div id="cartography">
   <canvas id="chart" aria-label="武汉三镇地图，支持点击选点和滚轮缩放"></canvas>
   <div class="chartleg"><span>${icon('compass', 17)} 上北下南</span><span>拖动平移 · 滚轮缩放</span></div>
   <div id="layers"><button data-act="layer:metro" aria-pressed="false" title="地铁线路与车站"><i>M</i>地铁</button><button data-act="layer:names" aria-pressed="true" title="显示附近地点">${icon('pin', 14)}地名</button></div>
   <div id="tools">
     ${button('back', 'close', '关闭地图 M', 'dismiss')}
     ${button('locate', 'locate', '我的位置')}
     ${button('fit', 'map', '查看全图')}
     ${button('in', 'plus', '放大') + button('out', 'minus', '缩小')}
   </div>
   <div id="detail" hidden></div>
   <button class="chartcredit" data-act="about">${copyright}</button>
  </div>
 </section>
 <section class="scrim" id="settings" hidden>
   <div class="dialog">
    <header><h2>漫游设置</h2>${button('back', 'close', '关闭设置 Esc')}</header>
    <div id="prefs"></div>
    <div class="binding">
      <h3>自由操控</h3>
      <div>
       <span><kbd>W A S D</kbd> 移动和转向</span><span><kbd>拖动</kbd> 环看 <kbd>滚轮</kbd> 远近</span>
       <span><kbd>↑ ↓ ← →</kbd> 调整镜头</span><span><kbd>Shift</kbd> 加速或奔跑</span>
       <span><kbd>Q</kbd> 降低 <kbd>E</kbd> 升高</span><span><kbd>空格</kbd> 跳跃、刹车或悬停</span>
       <span><kbd>1 – 5</kbd> 步行、驾车、船与飞行</span><span><kbd>R</kbd> 回正或回到路上</span>
       <span><kbd>6</kbd> 地铁 <kbd>7</kbd> 公交 <kbd>8</kbd> 骑行</span><span><kbd>Q</kbd> 车铃 <kbd>E</kbd> 上下车或互动</span>
       <span><kbd>J</kbd> 暂停或跟随 <kbd>X</kbd> 倍速</span><span><kbd>Y</kbd> 下一站或下个看景点</span>
       <span><kbd>O</kbd> 风景镜头 <kbd>U</kbd> 存机位</span><span><kbd>I</kbd> 打开取景页，重访机位</span>
       <span><kbd>M</kbd> 地图 <kbd>G</kbd> 观光 <kbd>H</kbd> 设置</span><span><kbd>V</kbd> 视角 <kbd>T</kbd> 时段</span>
       <span><kbd>L</kbd> 地标名 <kbd>C</kbd> 回正视角</span><span><kbd>N</kbd> 声音 <kbd>B</kbd> 细雨</span>
       <span><kbd>P</kbd> 隐藏界面 <kbd>K</kbd> 拍照</span><span><kbd>F</kbd> 全屏 <kbd>Esc</kbd> 暂停</span>
      </div>
      <p>按 M 打开地图，输入地点或拼音。点「路线」选起终点，比较驾车、步行、骑行、地铁、公交和乘船。试试「武大牌坊 → 黄鹤楼」。自动驾驶时按 Y 停车看景，按 J 继续。抵达停车点按 E 下车，跟蓝线走，或按 J 自动走到楼前。</p>
      <p>观光时可以拖动进度条。按 WASD 接管，按 Z 开关驾车转向辅助，路口自行转弯。想留住景色，按 K 下载照片，或按 U 保存机位，再从「取景 → 我的」重访。</p>
    </div>
    <footer><button data-act="home" class="outline">${icon('house', 17)} 首页</button><button data-act="about" class="subtle">数据与说明</button><button class="primary" data-act="back">返回 ${icon('arrow', 18)}</button></footer>
   </div>
 </section>
 <section class="scrim" id="about" hidden>
  <div class="dialog prose"><header><h2>关于武汉漫游 · 3.0</h2>${button('back', 'close', '关闭说明 Esc')}</header>
   <p>一段没有任务的武汉之旅。范围约 28.9 × 27.1 公里，覆盖三镇核心区、东湖和南湖一带。道路与地名取自 2026 年 12 月的开放地图快照。建筑按两套公开轮廓搭建，部分地标单独绘制。楼高混合地图标注、楼层推算和模型估算，外观、山坡、树木、轮渡与车流都有艺术化处理。</p>
   <p>地图上的虚线表示直线接驳。分段路线的「推定」表示部分路段按相邻道路补全路名。路况、单行线、转弯限制、立交与建筑通行均有简化。地铁、公交和轮渡可乘坐体验，班次、车速、接驳及部分线路经过简化。仅用于游戏，请勿用于实际交通导航。</p>
   <h3>地图资料</h3>
   <p>© OpenStreetMap contributors，使用 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> 开放地图数据。原始湖北数据来自 <a href="https://download.geofabrik.de/asia/china/hubei/" target="_blank" rel="noopener noreferrer">Geofabrik</a>。内置改编数据库依 <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer">ODbL 1.0</a> 开放，可在下方直接导出。</p>
   <p>补充建筑数据来自 <a href="https://zenodo.org/records/18595960" target="_blank" rel="noopener noreferrer">CBMF · Yue Zheng 等</a>（<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>），楼高参考 <a href="https://doi.org/10.5281/zenodo.11397014" target="_blank" rel="noopener noreferrer">3D-GloBFP</a> 和 <a href="https://zenodo.org/records/7824061" target="_blank" rel="noopener noreferrer">CNBH-10m · Wanben Wu 等</a>（2020 年估计值，CC BY 4.0）。已做区域裁切、投影、局部配准、去重、轮廓简化、道路避让与楼高采样融合。</p>
   <p>地形参考 <a href="https://github.com/tilezen/joerd/blob/master/docs/data-sources.md" target="_blank" rel="noopener noreferrer">Mapzen Terrain Tiles · Skadi</a>（NASA / USGS SRTM 等），仅展示选定山体的相对起伏。岸线与桥面高度采用游戏标高。</p>
   <p>桥梁及地标参考武汉市政府、武昌区政府和湖北省住建厅公开资料。3D 渲染使用 Three.js（MIT）。视觉纹理与环境音由 AI 辅助制作。网页离线可用，外部资料链接仅在点击时打开。</p>
   <p>个人机位、地点收藏、设置和上次位置仅保存在当前浏览器。分享 HTML 不会携带你的记录。</p>
   <footer><button class="outline" data-act="data">导出地图数据</button><button class="outline" data-act="fabric">补充建筑</button><button class="primary" data-act="back">返回</button></footer>
  </div>
 </section>
 <div class="toast" hidden role="status"></div>
 `
}
export const prefs = (o) => `
<div class="setting"><b>时段</b><div>${periods.map((v, i) => `<button data-act="period:${i}" class="${o.time === i ? 'selected' : ''}">${icon(o.rain ? 'rain' : timeIcons[i], 17)}${o.rain ? ['白天', '傍晚', '夜游', '清晨'][i] : v.name}</button>`).join('')}</div></div>
<div class="setting"><b>画质</b><div>${['流畅', '均衡', '精致'].map((v, i) => `<button data-act="quality:${i}" class="${o.quality === i ? 'selected' : ''}">${v}</button>`).join('')}</div></div>
<div class="setting switches">${[
  ['life', '车流与行人'],
  ['sound', '环境声'],
  ['rain', '江城细雨'],
  ['assist', '转向辅助'],
  ['signals', '自动驾驶等灯'],
  ['labels', '地标名'],
  ['touch', '触屏操控'],
]
  .map(([key, v]) => `<button data-act="toggle:${key}" aria-pressed="${!!o[key]}"><i></i>${v}</button>`)
  .join('')}</div>
`
