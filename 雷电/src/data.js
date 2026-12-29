export const W = 640,
  H = 840,
  STEP = 1 / 120,
  TAU = Math.PI * 2
export const clamp = (v, l, h) => Math.max(l, Math.min(h, v))
export const pad = (n, d = 2) => String(Math.floor(n)).padStart(d, '0')
export const clock = (t) => Math.floor(t / 60) + ':' + pad(t % 60)
export const FIGHTERS = [
  {
    name: '赤隼',
    gun: '扇形扫射',
    no: '01',
    color: '#ff7056',
    beam: '#70ebff',
    speed: 388,
    armor: 0,
    desc: '散射覆盖两翼，低速时火力收拢。',
  },
  {
    name: '蓝梭',
    gun: '贯穿光束',
    no: '02',
    color: '#58caff',
    beam: '#81b4ff',
    speed: 425,
    armor: 0,
    desc: '双束激光贯穿整列敌机，机动性强。',
  },
  {
    name: '苍岳',
    gun: '追踪导弹',
    no: '03',
    color: '#61f7ad',
    beam: '#6dffbe',
    speed: 354,
    armor: 1,
    desc: '自动索敌导弹，额外一格装甲。',
  },
]
export const MODES = [
  {
    name: '休闲',
    hp: 7,
    stock: 3,
    rate: 0.8,
    pace: 0.78,
    power: 1.14,
    score: 0.75,
    desc: '弹速较慢，7 格起始装甲',
  },
  {
    name: '标准',
    hp: 5,
    stock: 2,
    rate: 1,
    pace: 1,
    power: 1,
    score: 1,
    desc: '5 格起始装甲，标准弹速',
  },
  {
    name: '王牌',
    hp: 3,
    stock: 2,
    rate: 1.14,
    pace: 1.17,
    power: 0.98,
    score: 1.5,
    desc: '高速弹幕，3 格起始装甲，得分 ×1.5',
  },
]
export const STAGES = [
  {
    name: '碧蓝群岛',
    time: 39,
    boss: '飓风双轮',
    hp: 3260,
    width: 264,
    tint: '#4ee4ff',
    part: [0.296, -0.01],
    tip: '优先打掉两侧旋翼，减少扇形弹。',
    goal: '击破巡逻机群，夺回岛屿上空。',
  },
  {
    name: '潮汐港湾',
    time: 43,
    boss: '重钳铁卫',
    hp: 5160,
    width: 302,
    tint: '#48efbe',
    part: [0.285, 0.23],
    tip: '红色瞄准线锁定后，向侧面闪避。',
    goal: '穿越港口封锁，摧毁重型炮舰。',
  },
  {
    name: '落日峡谷',
    time: 47,
    boss: '极光魔鳐',
    hp: 7070,
    width: 335,
    tint: '#ffb165',
    part: [0.285, 0.025],
    tip: '贴近两条激光之间的空隙，注意俯冲。',
    goal: '沿峡谷深入，突破隐形轰炸机群。',
  },
  {
    name: '夜幕电站',
    time: 51,
    boss: '蚀月甲虫',
    hp: 9300,
    width: 325,
    tint: '#c7a1ff',
    part: [0.29, 0.005],
    tip: '慢移穿过螺旋弹，躲开定点雷击。',
    goal: '穿过雷区，摧毁风暴发生器。',
  },
  {
    name: '破晓云海',
    time: 55,
    boss: '烬日天凰',
    hp: 13500,
    width: 412,
    tint: '#ffb593',
    part: [0.166, 0.015],
    tip: '第二形态会展开火翼，留一枚雷暴清场。',
    goal: '击落天凰，终结风暴。',
  },
]
export const TYPES = [
  { name: '侦察机', hp: 15, w: 43, h: 46, score: 120, vy: 167 },
  { name: '夜蝠', hp: 21, w: 59, h: 35, score: 160, vy: 197 },
  { name: '运载机', hp: 76, w: 89, h: 57, score: 440, vy: 81 },
  { name: '掠翼', hp: 39, w: 72, h: 43, score: 240, vy: 141 },
  { name: '炮艇', hp: 146, w: 92, h: 87, score: 660, vy: 70 },
  { name: '磁环', hp: 91, w: 70, h: 79, score: 520, vy: 71 },
]
export const PICK = {
  p: { name: '火力', color: '#58edff', label: 'P' },
  b: { name: '雷暴', color: '#ffcc47', label: 'B' },
  s: { name: '护盾', color: '#a6a9ff', label: 'S' },
  h: { name: '维修', color: '#58ff9d', label: '+' },
  star: { name: '星章', color: '#ffd347', label: '★' },
}
export const UP = {
  wing: { name: '双子僚机', desc: '左右各一架僚机，自动跟随射击。', icon: 'wing', color: '#67eaff' },
  plate: { name: '复合装甲', desc: '装甲上限 +2，立即修复 2 格。', icon: 'shield', color: '#5bffbb' },
  charge: { name: '引雷线圈', desc: '擦弹、击落获得的能量增加 55%。', icon: 'bolt', color: '#ffc04e' },
  fast: { name: '速射机匣', desc: '主炮射速提升 24%。', icon: 'burst', color: '#ffae56' },
  storm: {
    name: '雷暴扩容',
    desc: '每关额外补给 1 枚，雷暴伤害 +60%。',
    icon: 'bomb',
    color: '#88c7ff',
  },
  repair: {
    name: '自修复模块',
    desc: '每击落 25 架敌机，修复 1 格装甲。',
    icon: 'health',
    color: '#5cffc4',
  },
  focus: { name: '精密瞄具', desc: '低速移动时，主炮伤害提升 38%。', icon: 'focus', color: '#ffe86b' },
  over: {
    name: '超载延时',
    desc: '每次超载持续时间从 5 秒延至 8 秒。',
    icon: 'boost',
    color: '#dc9eff',
  },
  guard: {
    name: '能量屏障',
    desc: '每关获得一面护盾，抵挡一次伤害。',
    icon: 'shield',
    color: '#7dbaff',
  },
}
export const OFFERS = [
  ['wing', 'plate', 'charge'],
  ['fast', 'repair', 'storm'],
  ['over', 'focus', 'guard'],
]
export function offer(n, mods) {
  if (n < 3) return OFFERS[n]
  return OFFERS.map((line, i) => {
    const left = line.filter((x) => !mods.includes(x))
    return left[(i + (mods.includes('wing') ? 1 : 0)) % left.length]
  })
}
export const MAX_P = 6,
  MAX_B = 5
export const initial = (jet = 0, mode = 1) => ({
  jet,
  mode,
  stage: 0,
  score: 0,
  kills: 0,
  graze: 0,
  combo: 0,
  hit: 0,
  seconds: 0,
  retries: 0,
  parts: 0,
  power: 1,
  hp: MODES[mode].hp + FIGHTERS[jet].armor,
  bombs: MODES[mode].stock,
  mods: [],
  charge: 0,
  shield: false,
  repair: 0,
  medals: 0,
  seed: 458367 + jet * 87 + mode * 456,
})
export const armor = (r) => MODES[r.mode].hp + FIGHTERS[r.jet].armor + (r.mods.includes('plate') ? 2 : 0)
// 练习使用独立起点。仅模拟已完成的关间改装，不进入战役存档。
export function drillRun(jet, mode, stage, duel = false) {
  let r = initial(jet, mode)
  for (let n = 0; n < stage; n++) {
    const choices = offer(n, r.mods)
    r = nextStage(r, choices[[0, 1, 2, 0][n]])
  }
  r.power = duel ? MAX_P : Math.min(6, [1, 3, 4, 5, 6][stage])
  r.hp = armor(r)
  r.bombs = Math.min(3, r.bombs)
  return r
}
export function nextStage(run, id) {
  if (run.stage >= 4 || !offer(run.stage, run.mods).includes(id)) throw Error('Invalid upgrade')
  let r = { ...run, stage: run.stage + 1, mods: [...run.mods, id] }
  r.hp = Math.min(armor(r), r.hp + 1 + (id === 'plate' ? 2 : 0))
  r.bombs = Math.min(MAX_B, r.bombs + 1 + Number(r.mods.includes('storm')))
  r.shield = r.shield || r.mods.includes('guard')
  r.power = Math.min(MAX_P, Math.max(r.power, 1 + r.stage))
  r.charge = Math.min(99, r.charge)
  return r
}
export function validateRun(r) {
  if (r && typeof r === 'object' && r.medals === undefined) r.medals = 0
  if (!Number.isInteger(r?.medals) || r.medals < 0 || r.medals > 31) return false
  if (
    !r ||
    typeof r !== 'object' ||
    ![
      'mode',
      'jet',
      'stage',
      'power',
      'bombs',
      'hp',
      'repair',
      'seed',
      'score',
      'kills',
      'graze',
      'combo',
      'hit',
      'retries',
      'parts',
    ].every((k) => Number.isSafeInteger(r[k]) && r[k] >= 0 && r[k] < 1e12)
  )
    return false
  if (
    r.mode > 2 ||
    r.jet > 2 ||
    r.stage > 4 ||
    !Array.isArray(r.mods) ||
    r.mods.length !== r.stage ||
    typeof r.shield !== 'boolean'
  )
    return false
  if (!r.mods.every((x, i) => offer(i, r.mods.slice(0, i)).includes(x))) return false
  return (
    r.power >= 1 &&
    r.power <= MAX_P &&
    r.bombs <= MAX_B &&
    r.hp >= 1 &&
    r.hp <= armor(r) &&
    Number.isFinite(r.charge) &&
    r.charge >= 0 &&
    r.charge <= 100 &&
    Number.isFinite(r.seconds) &&
    r.seconds >= 0 &&
    r.seconds < 1e7
  )
}
