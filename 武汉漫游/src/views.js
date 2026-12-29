// Saved compositions use ordinary world locations, vehicles and tour clocks.
// The shipped thumbnails are photographs rendered with these same settings.
export const views = [
  {
    id: 'rivers',
    name: '一桥飞架',
    info: '汉阳 · 空中看龟蛇两山',
    fly: [-1819, 333, 604, 0, -1000],
    aim: 0.182,
  },
  {
    id: 'light',
    name: '两江灯影',
    info: '武昌江岸 · 夜间游船',
    tour: 15,
    at: 0.225,
    t: 2,
    turn: -1.2,
    aim: 0.144,
  },
  { id: 'sakura', name: '樱园春色', info: '武昌 · 武汉大学老斋舍', site: 56, v: 1, aim: -.22 },
  { id: 'deck', name: '轮渡晚霞', info: '武中线 · 上层甲板', tour: 16, at: 0.54, t: 1, v: 1, turn: -0.85 },
  { id: 'guishan', name: '龟山日落', info: '汉阳 · 电视塔观景台', site: 32, look: true, turn: 0.14, t: 1 },
  { id: 'bridge', name: '驶过鹦鹉洲', info: '长江 · 悬索桥上', tour: 5, at: 0.233, turn: 0.065 },
  { id: 'clock', name: '江汉关钟楼', info: '汉口 · 沿江大道', site: 18, v: 1, aim: -.21 },
  { id: 'crane', name: '黄鹤楼前', info: '武昌 · 蛇山', site: 0 },
  { id: 'riverbank', name: '汉口江滩', info: '汉口 · 灯火与江风', site: 21, t: 2 },
  { id: 'snacks', name: '户部巷夜市', info: '武昌 · 小吃街', site: 1, t: 2 },
  { id: 'hankou', name: '江城细雨', info: '汉口 · 江汉路步行街', site: 19, rain: true },
  { id: 'east', name: '东湖清晨', info: '东湖 · 水上日出', tour: 3, at: 0.321, t: 3 },
  { id: 'red', name: '老城巴士', info: '汉口 · 三镇穿行巴士', tour: '三镇穿行巴士', at: .115, turn: .75, t: 1 },
  { id: 'pavilion', name: '晴川夕照', info: '汉阳 · 晴川阁', site: 31, t: 1 },
  {
    id: 'nightdrive',
    name: '雨夜过江',
    info: '武汉长江大桥 · 驾驶座',
    tour: 4,
    at: 0.295,
    v: 1,
    t: 2,
    rain: true,
  },
  {
    id: 'towers',
    name: '南湖双塔',
    info: '民大 · 船上望双塔',
    fly: [9026, 0, 6706, 9242, 6702, 2],
    aim: -0.036,
    t: 1,
  },
  {
    id: 'north',
    name: '柳岸慢行',
    info: '南湖 · 北岸绿道',
    tour: 22,
    at: 0.437,
    turn: 0.21,
    aim: 0.174,
    v: 1,
  },
  {
    id: 'dream',
    name: '金色屋顶',
    info: '宝通寺 · 俯瞰武商梦时代',
    fly: [4160, 285, 1725, 4345, 2102],
    aim: 0.478,
  },
  { id: 'arch', name: '武大牌坊', info: '汉林广场 · 珞珈山路', site: 11, v: 1, aim: -0.145 },
  { id: 'flight', name: '飞越三镇', info: '汉口 · 空中巡航', tour: 8, at: 0.285, turn: 0.51 },
  { id: 'moon', name: '花窗映鹤楼', info: '司门口 · 胭脂浮岛', site: '黄鹤楼红墙', look: true, t: 2 },
  { id: 'lingbo', name: '栈桥初日', info: '武昌 · 凌波门外', tour: '凌波门看日出', at: .3, t: 3, v: 1, aim: .21 },
  { id: 'bund', name: '红砖转角', info: '汉口 · 巴公房子', site: '巴公房子', t: 1, v: 1 },
  { id: 'balloon', name: '湖岛之上', info: '东湖 · 观光氦气球', site: '东湖彩旦', look: true, aim: .66, t: 0 },
  { id: 'library', name: '檐上青瓦', info: '武汉大学 · 老图书馆', site: '武大老图书馆', v: 1, aim: -.333 },
  { id: 'track', name: '跑道尽头', info: '武汉大学 · 老工学院', site: '武大行政楼', v: 1, aim: -.185 },
  { id: 'wanlin', name: '悬岩之下', info: '武汉大学 · 万林艺术博物馆', site: '万林艺术博物馆', v: 1, aim: -.115 },
  { id: 'cinema', name: '周五的露天电影', info: '武汉大学 · 梅园小操场', site: '梅园小操场', look: true, t: 2 },
  { id: 'sand', name: '帐篷与沙滩', info: '东湖 · 湖心岛', site: '东湖沙滩', t: 1, v: 1 },
  { id: 'yachts', name: '船帆点点', info: '东湖 · 帆船基地', site: '东湖帆船基地', v: 1, t: 0 },
  { id: 'aerostat', name: '彩旦升空', info: '东湖 · 湖中道', fly: [9321, 0, -2400, 9286, -2431, 0], aim: -.285, v: 1 },
  { id: 'lakesail', name: '驶向磨山', info: '东湖 · 游船甲板', tour: '湖光阁到磨山', at: .534, t: 3, v: 1, turn: .45 },
  { id: 'iron', name: '龟山东门', info: '汉阳 · 铁门关', fly: [-1056, 0, -919, -1052.73, -966, 0], t: 1, v: 1, aim: -.207 },
  { id: 'garden', name: '听雨入园', info: '汉阳 · 禹稷行宫', site: '禹稷行宫', rain: true, v: 1, aim: -.065, turn: .32 },
  { id: 'riverside', name: '晴川望江', info: '汉阳 · 晴川阁东侧', fly: [-927, 0, -948, -721, -766, 0], t: 1, v: 1, aim: .165 },
  { id: 'lane', name: '灯下里分', info: '汉口 · 大巴公内院', tour: '走进大巴公', at: .67, t: 2, v: 1 },
  { id: 'memorial', name: '鄱阳街上', info: '汉口 · 八七会议会址', site: '八七会议会址', v: 1, aim: -.237 },
  { id: 'bicycle', name: '追风南湖', info: '南湖 · 沿水骑行', tour: '南湖慢骑', at: .461, t: 0, turn: .34 },
  { id: 'span', name: '车过天兴洲', info: '青山 · 公铁两用桥', tour: '天兴洲长江大桥', at: .846, aim: .107 },
  { id: 'galaxy', name: '光谷星河', info: '光谷广场 · 俯瞰转盘', fly: [9859, 124, 4768, 9944, 4613], aim: .814, t: 2, lens: true, zoom: .54 },
  { id: 'galaxydrive', name: '七道飞虹', info: '光谷 · 驶过转盘', tour: '夜绕光谷转盘', at: .4, t: 1, aim: -.005, turn: -1.226 },
  { id: 'winding', name: '湖心穿行', info: '东湖 · 骑行绿道', tour: '骑过湖心', at: .585, t: 1 },

]
const collections={
  校园:'sakura arch library track wanlin cinema',
  湖畔:'east towers north lingbo balloon sand yachts aerostat lakesail bicycle winding',
  街巷:'galaxy galaxydrive clock crane snacks hankou red moon bund iron garden lane memorial',
  江桥:'rivers light deck guishan bridge riverbank pavilion nightdrive dream flight riverside span',
  暮夜:'galaxy galaxydrive light deck guishan riverbank snacks nightdrive towers moon bund cinema sand iron riverside lane winding'
}
export const albums=['全部',...Object.keys(collections)]
export function inAlbum(v, name) {
  return !collections[name]||collections[name].split(' ').includes(v.id)
}
const pick=(list,key)=>typeof key==='string'?list.find(q=>q.name===key):list[key]
export function visit(app, i) {
  const v = views[i]
  if (!v) return
  const { r, u, options, tours, sites } = app,
    t = v.t || 0
  const tour = v.tour == null ? null : pick(tours, v.tour)
  if (v.tour != null && !tour) {
    app.toast('这条路线暂时无法通行')
    return
  }
  app.map.a.setPin(null)
  app.play()
  if (tour) {
    u.route(tour)
    u.seek(v.at)
    u.parked = true
    u.speed = 0
  } else if (v.fly) {
    const [x, y, z, xx, zz, m = 3] = v.fly
    u.moveTo(m, x, z, Math.atan2(xx - x, z - zz), y)
  } else {
    const s = pick(sites, v.site)
    u.moveTo(s.mode, s.dest.x, s.dest.z, s.dest.yaw)
    if (v.look && s.tower) {
      u.observe(s.tower)
      if (s.tower.balloon) {
        u.lookout.seconds = 14
        u.y = u.camY = 154.45
      }
    }
    else u.aim = s.aim ?? u.aim
  }
  u.view = v.v || 0
  if(v.lens)u.toggleLens()
  if(v.zoom)u.zoom=v.zoom
  if (v.aim != null) u.aim = v.aim
  if (v.turn) u.rotate(v.turn, 0)
  u.grace = tour ? 60 : 12
  options.time = t
  options.rain = !!v.rain
  r.u.rain.value = options.rain ? 1 : 0
  r.u.roadMirror.value = 0
  r.period(t, true)
  app.modeChanged()
  app.renderSettings()
  app.save()
  const prompt = v.lens&&!options.touch?'滚轮变焦 · K 拍照 · O 退出':options.touch
    ? tour
      ? '点上方播放继续观光'
      : '拖动环看'
    : tour
      ? 'J 继续观光 · K 拍照'
      : 'K 拍照 · 拖动环看'
  app.toast(v.name + ' · ' + (u.lookout?.cinema?'J 暂停 · Y 下一张 · E 离座':prompt), 2520)
}
