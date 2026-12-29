export const W = 1280,
  H = 720
export const FIELD = { x: 44, y: 100, right: 1236, bottom: 627 }
export const MAX_LEVEL = 20,
  MAX_WAVE = 20
export const ROLES = {
  blade: {
    name: '战士',
    title: '小熊猫',
    color: '#ff7651',
    accent: '#9d3225',
    ink: '#772312',
    light: '#fff0d7',
    icon: 'sword',
    tag: '近战 · 横扫',
    base: '第三击回旋斩',
    move: '旋风斩',
    desc: '挥剑横扫，每三击环斩一圈',
    power: '持续旋转斩击，期间减伤 70%',
    hp: 165,
    dmg: 32,
    range: 146,
    cd: 0.53,
    speed: 240,
    def: 16,
    ultCD: 11,
  },
  bow: {
    name: '射手',
    title: '白兔',
    color: '#77cf69',
    accent: '#247343',
    ink: '#17482c',
    light: '#f0ffd8',
    icon: 'bow',
    tag: '远程 · 连射',
    base: '第四箭散射',
    move: '暴雨箭',
    desc: '快速射击，每四箭扇形连发',
    power: '向四周射出三轮穿透箭',
    hp: 110,
    dmg: 19,
    range: 460,
    cd: 0.267,
    speed: 262,
    def: 3,
    ultCD: 12,
  },
  orb: {
    name: '法师',
    title: '灰猫',
    color: '#b886fa',
    accent: '#7043a6',
    ink: '#472375',
    light: '#f9e9ff',
    icon: 'staff',
    tag: '魔法 · 爆破',
    base: '法球范围爆炸',
    move: '流星雨',
    desc: '法球命中后爆炸，减速周围敌人',
    power: '锁定怪群，连续落下六颗陨星',
    hp: 125,
    dmg: 30,
    range: 353,
    cd: 0.6,
    speed: 231,
    def: 6,
    ultCD: 12.5,
  },
}
export const ID_LIST = Object.keys(ROLES)
export const ZONES = ['蜜苹果园', '向阳花田', '枫糖山谷', '月光林地']
export const zoneOf = (n) => Math.floor((n - 1) / 5)
export const BOSSES = { 5: '铁角甲虫王', 10: '金冠蜂后', 15: '毒菇大长老', 20: '荆棘树王' }
export const CRESTS = { 5: 'scarab', 10: 'queen', 15: 'fungus', 20: 'treant' }
export const SWARMS = ['apple', 'sunny', 'acorn', 'berry']
export const MOB = {
  apple: { hp: 0.5, r: 13, v: 1.25, hit: 0.63, color: '#ff6245', name: '坏苹果' },
  sunny: { hp: 0.46, r: 13, v: 1.34, hit: 0.67, color: '#ffbd2b', name: '捣蛋葵' },
  acorn: { hp: 0.59, r: 13, v: 1.2, hit: 0.74, color: '#da8042', name: '栗子球' },
  berry: { hp: 0.44, r: 13, v: 1.39, hit: 0.65, color: '#7a98ff', name: '月光莓' },
  bud: { hp: 1, r: 17, v: 1, hit: 1, color: '#8bd64f', name: '豆芽怪' },
  bee: { hp: 0.68, r: 14, v: 1.53, hit: 0.83, color: '#ffbc31', name: '胡蜂' },
  beetle: { hp: 2.25, r: 23, v: 0.72, hit: 1.2, color: '#8652af', name: '铁甲虫' },
  cap: { hp: 1.13, r: 17, v: 0.87, hit: 0.95, color: '#ff634f', name: '弹弹菇' },
  boar: { hp: 1.65, r: 20, v: 1, hit: 1.25, color: '#d67b45', name: '野栗猪' },
  moth: { hp: 1.32, r: 17, v: 1.16, hit: 1, color: '#7ae6ff', name: '月影蛾' },
  scarab: { hp: 1, r: 48, v: 0.75, hit: 1.7, color: '#b583ec', name: BOSSES[5] },
  queen: { hp: 1, r: 45, v: 0.85, hit: 1.65, color: '#ffbe3c', name: BOSSES[10] },
  fungus: { hp: 1, r: 49, v: 0.66, hit: 1.8, color: '#fe6852', name: BOSSES[15] },
  treant: { hp: 1, r: 57, v: 0.68, hit: 1.9, color: '#d6ed62', name: BOSSES[20] },
}
// 每行依次为出场数、首批到末批的秒数、普通怪池（精英与果实群另计，重复字母增加权重）。
export const WAVES = [
  [29, 13, 'ggggg'],
  [36, 15, 'gggggb'],
  [44, 16, 'ggggbbb'],
  [52, 17, 'gggtbb'],
  [46, 15, 'ggggttb'],
  [62, 18, 'gggggbbts'],
  [72, 19, 'gggbbbtts'],
  [79, 20, 'gggggbttss'],
  [88, 20, 'gggggbbtsp'],
  [75, 19, 'ggggbbbbts'],
  [94, 21, 'gggggtbsp'],
  [102, 22, 'gggggttsbp'],
  [112, 22, 'gggggbtbpps'],
  [119, 23, 'ggggbbtsps'],
  [94, 21, 'gggggtbsps'],
  [127, 23, 'ggggggtbsmp'],
  [135, 24, 'gggggbbtspmm'],
  [148, 25, 'gggggttsbmp'],
  [155, 26, 'gggggttbspmm'],
  [119, 28, 'gggggbtbspm'],
]
export const SPECIES = { g: 'bud', b: 'bee', t: 'beetle', s: 'cap', p: 'boar', m: 'moth' }
export const ELITE_HP = { 5: 1460, 10: 3290, 15: 6120, 20: 18300 }
export const SKILLS = {
  orbit: ['star', '环星守护', '增加一颗绕身攻击的星星'],
  storm: ['zap', '闪电链', '每 3 秒电击最多 3 个目标，升阶增加威力和目标'],
  friend: ['bee', '蜜蜂搭档', '招来一只会自动射击的小蜜蜂'],
  frost: ['snow', '冰霜新星', '每 6 秒冰冻周围怪物，升阶扩大范围和伤害'],
  blaze: ['fire', '余烬', '普攻附带额外 30% 持续灼伤'],
  cactus: ['thorn', '尖刺护体', '受伤时向四周反击，额外护甲 +5'],
  rocket: ['meteor', '星火坠落', '每 4 秒额外落下 1 颗小陨石'],
  trap: ['bomb', '闪避陷阱', '冲刺时留下爆炸陷阱，冲刺冷却缩短 12%'],
  strong: ['fist', '大力果', '攻击力 +18%'],
  fast: ['wind', '轻快节拍', '攻击速度 +17%'],
  crit: ['target', '瞄准要害', '暴击率 +9%，暴击造成双倍伤害'],
  heart: ['heart', '生命萌芽', '最大生命 +24，立即回复 24 点'],
  regen: ['leaf', '春风拂面', '每 5 秒回复最大生命的 3%'],
  swift: ['wing', '灵巧步法', '移动速度 +9%，闪避率 +4%'],
  haste: ['hour', '能量涌动', '职业大招冷却缩短 13%'],
  drain: ['drop', '甘露吸取', '每击败 8 只怪回复 4 点生命'],
  fury: ['crown', '猎王手', '对精英和最终首领的伤害 +28%'],
  edge: ['sword', '剑气纵横', '每次回旋斩额外发出一圈剑气', 'blade'],
  ranger: ['bow', '分裂箭', '每次射击多一支侧箭，造成 60% 伤害', 'bow'],
  double: ['staff', '星月回响', '法球爆炸后再造成一次 45% 伤害', 'orb'],
  fort: ['shield', '铁壁横扫', '横扫范围 +12%，护甲 +8', 'blade'],
  pin: ['arrow', '破甲箭', '每支箭额外穿透 1 个敌人，攻击力 +8%', 'bow'],
  nova: ['moon', '星云扩散', '法球爆炸半径 +18%，攻击速度 +6%', 'orb'],
}
// 图标、名称、每星属性、金币价格、可用职业
export const ITEMS = {
  sword: ['sword', '赤焰阔剑', '攻击 +25% · 范围 +10%', 38, 'blade'],
  bow: ['bow', '风语长弓', '攻击 +20% · 攻速 +12%', 38, 'bow'],
  staff: ['staff', '月牙魔杖', '攻击 +22% · 爆炸半径 +14%', 38, 'orb'],
  glove: ['fist', '拳击手套', '攻击 +17% · 暴击 +4%', 29],
  leaf: ['wind', '薄荷发带', '攻击速度 +22%', 28],
  vest: ['shield', '橡木甲', '护甲 +15 · 生命 +12', 26],
  shoe: ['boot', '疾风靴', '移速 +12% · 闪避 +4%', 23],
  fruit: ['heart', '红苹果', '生命 +30 · 每 5 秒回血 2%', 24],
  glass: ['target', '鹰眼镜', '暴击 +12% · 范围 +6%', 25],
  clock: ['hour', '怀表', '大招冷却缩短 10% · 攻速 +10%', 31],
  fang: ['drop', '血色尖牙', '击中回血 +1.5%，每秒至多 2 点', 38],
  charm: ['star', '星光挂件', '增加一颗环绕攻击的星星', 35],
  mine: ['bomb', '爆裂松果', '每 5 次击杀引爆一颗松果，升星增强', 33],
  bee: ['bee', '蜂蜜罐', '增加一只会射击的蜜蜂', 36],
  stone: ['gem', '日耀宝石', '攻击 +12% · 攻速 +12% · 暴击 +5%', 40],
  ribbon: ['wing', '彩虹丝带', '冲刺冷却缩短 15% · 攻击 +10%', 24],
  mint: ['coin', '黄金种子', '下一关起每关金币 +8 · 生命 +12', 24],
}
export const TIPS = [
  '移动时也会自动攻击。靠近射程内的怪物就能出招。',
  '红色预警出现时，按空格冲刺可以短暂无敌。',
  '买入相同装备会自动合成，最多升至三星。',
  '金币会在清场时自动回收，放心走位。',
  '用鼠标点地移动，按住左键可以一直跟随。',
  '按 1、2、3 随时切换战斗速度。',
  '暂停时可以查看装备、技能和当前属性。',
]
export const fmtTime = (sec) => Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0')
export const clamp = (v, min, max) => Math.max(min, Math.min(v, max))
export function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}
export function stats(run) {
  const b = ROLES[run.role],
    l = run.level - 1
  const g = (id) => run.gear[id] || 0,
    k = (id) => run.skills[id] || 0
  const atk =
    1 +
    l * 0.059 +
    0.25 * g('sword') +
    0.2 * g('bow') +
    0.22 * g('staff') +
    0.17 * g('glove') +
    0.12 * g('stone') +
    0.1 * g('ribbon') +
    0.18 * k('strong') +
    0.08 * k('pin')
  const rate =
    1 +
    g('leaf') * 0.22 +
    g('bow') * 0.12 +
    g('clock') * 0.1 +
    g('stone') * 0.12 +
    k('fast') * 0.17 +
    k('nova') * 0.06
  const def = b.def + 15 * g('vest') + 5 * k('cactus') + 8 * k('fort')
  const attack = Math.round(b.dmg * atk)
  return {
    hp: b.hp + 4 * l + 30 * g('fruit') + 12 * g('vest') + 12 * g('mint') + 24 * k('heart'),
    dmg: attack,
    def,
    speed: Math.round(b.speed * (1 + 0.12 * g('shoe') + 0.09 * k('swift'))),
    resist: def / (100 + def),
    dodge: g('shoe') * 0.04 + k('swift') * 0.04,
    range: Math.round(b.range * (1 + g('glass') * 0.06 + g('sword') * 0.1 + k('fort') * 0.12)),
    blast: 91 * (1 + g('staff') * 0.14 + k('nova') * 0.18),
    cd: b.cd / rate,
    crit: 0.06 + g('glass') * 0.12 + g('stone') * 0.05 + g('glove') * 0.04 + k('crit') * 0.09,
    dash: 2.8 * Math.max(0.32, 1 - 0.15 * g('ribbon') - 0.12 * k('trap')),
    ult: b.ultCD * (1 - 0.13 * k('haste') - 0.1 * g('clock')),
    bees: g('bee') + k('friend'),
    stars: g('charm') + k('orbit'),
    steal: 0.015 * g('fang'),
    regen: 0.03 * k('regen') + 0.02 * g('fruit'),
    potency: Math.round((attack * 25) / b.dmg),
  }
}
