// Self-contained runs. Each starts at round 1 with a fresh build.
// Indices 0/1/2/3 mean ground, airborne, heavy and boss in the renderer,
// radar and spawner. The cast and attack rules belong to the selected world.
const units = (rows) =>
  rows.map(([name, hp, r, height, scale, speed, reward, tint, style, top]) => ({
    name,
    hp,
    r,
    height,
    scale,
    speed,
    reward,
    tint,
    style,
    top,
  }))
export const campaigns = [
  {
    name: '阳光海湾',
    hint: '跳过红色震荡波',
    special: '海浪震击',
    victory: '海湾守住了！',
    enemies: units([
      ['拳套兔', 63, 0.7, 0.88, 0.605, 2.47, 100, '#ff4781', 'boxer', 2.36],
      ['飞行鸭', 77, 0.77, 2.9, 0.637, 2.02, 150, '#ffac27', 'duck', 1.83],
      ['铁钳蟹', 195, 1.016, 1.05, 0.815, 1.73, 260, '#ad68ff', 'crab', 1.83],
      ['鸭霸船长', 4700, 2.17, 2.73, 1.973, 1.42, 3500, '#ffba26', 'captain', 2.27],
    ]),
    waves: [
      ['0000100', '000010001', '0000100010'],
      ['0010100010', '0010010101010', '0100101010010011'],
      ['0012010102010', '010220101200101200', '0102201012001012001021'],
      ['2010120100210010', '200121001210200120101', '2010122012100121022010201'],
      ['3', '3', '3'],
    ],
    patterns: ['slam', 'fan', 'wheel', 'slam', 'wheel', 'fan'],
    supports: [
      [0, 1, 0],
      [1, 0, 2, 0],
    ],
  },
  {
    name: '糖果嘉年华',
    hint: '离开粉色落点，躲开糖果雨',
    special: '缤纷糖果雨',
    victory: '嘉年华开张啦！',
    enemies: units([
      ['果冻团', 57, 0.69, 0.86, 0.65, 2.78, 100, '#ff5796', 'jelly', 1.97],
      ['蜜糖蜂', 75, 0.74, 3.1, 0.65, 2.36, 150, '#ffb225', 'bee', 1.7],
      ['曲奇卫士', 207, 1, 1.24, 0.872, 1.58, 270, '#eb8b46', 'cookie', 1.81],
      ['蛋糕大王', 4580, 2.03, 2.61, 1.89, 1.54, 3500, '#ff547d', 'cake', 2.49],
    ]),
    waves: [
      ['01000010', '0100010010', '01001010010'],
      ['0020001010', '0020100010200', '0020100100201001'],
      ['00101200120010', '010102010020010120', '0101200012011012021000'],
      ['2001020012100100', '201200101002200101200', '20120120012001001220010120'],
      ['3', '3', '3'],
    ],
    patterns: ['rain', 'sugar', 'rain', 'slam', 'sugar', 'rain', 'sugar'],
    supports: [
      [0, 0, 1],
      [2, 0, 0, 1],
    ],
  },
  {
    name: '星环基地',
    hint: '离开红色光路，或躲进掩体',
    special: '星轨激光',
    victory: '星环恢复供电！',
    enemies: units([
      ['电光狐', 61, 0.69, 0.91, 0.635, 2.62, 100, '#27d3db', 'fox', 2.04],
      ['飞碟怪', 81, 0.819, 3.08, 0.696, 2.95, 160, '#a1ef4f', 'ufo', 1.82],
      ['磁轨炮', 185, 0.97, 1.12, 0.86, 1.48, 270, '#ff7b37', 'tank', 1.68],
      ['星环领主', 4800, 2.07, 2.76, 1.86, 1.77, 3500, '#ac7aff', 'orion', 2.23],
    ]),
    waves: [
      ['0010010', '001001001', '0010010100'],
      ['0100120001', '0100200101200', '0100201001201010'],
      ['0012001020100', '00120200110102100', '00120102101020120010'],
      ['201001201020010', '21001200102010201200', '210120010201021001201021'],
      ['3', '3', '3'],
    ],
    patterns: ['laser', 'orbit', 'laser', 'wheel', 'orbit', 'laser'],
    supports: [
      [1, 0, 0],
      [0, 2, 1, 0],
    ],
  },
  {
    name: '枫灯山谷',
    hint: '避开扇形龙息，冲到龙王身侧',
    special: '熔金龙息',
    victory: '山谷的灯又亮了！',
    enemies: units([
      ['竹叶狸', 65, 0.72, 0.91, 0.641, 2.61, 110, '#f38642', 'tanuki', 2.05],
      ['灯笼精', 73, 0.76, 3.03, 0.647, 2.48, 160, '#ff5173', 'lantern', 1.91],
      ['战鼓熊', 202, 1.01, 1.15, 0.855, 1.61, 275, '#5288ff', 'drummer', 1.94],
      ['赤焰龙王', 4750, 2.12, 2.74, 1.89, 1.655, 3600, '#f86530', 'dragon', 2.38],
    ]),
    waves: [
      ['0010001', '001010000', '0010100100'],
      ['0100200010', '0102010010010', '0102010010010201'],
      ['0201001002100', '02010010120101020', '020100101201010201012'],
      ['2010102001210010', '20101020012100101200', '2010102001210010120012101'],
      ['3', '3', '3'],
    ],
    patterns: ['breath', 'petals', 'wheel', 'breath', 'slam', 'petals'],
    supports: [
      [1, 0, 0],
      [2, 0, 1, 0],
    ],
  },
  {
    name: '极光雪镇',
    hint: '离开条纹区域，跳过冒出的冰刺',
    special: '冰川裂隙',
    victory: '极光照亮了雪镇！',
    enemies: units([
      ['滑雪企鹅', 66, 0.695, 0.885, 0.643, 2.48, 110, '#3fafff', 'penguin', 2.171],
      ['雪鸮', 79, 0.77, 3.03, 0.678, 2.54, 155, '#48e7e1', 'owl', 1.95],
      ['冰甲牛', 213, 1.031, 1.126, 0.888, 1.62, 280, '#f48755', 'yak', 1.86],
      ['极地熊王', 4920, 2.14, 2.749, 1.919, 1.55, 3550, '#31a2ff', 'polar', 2.536],
    ]),
    waves: [
      ['01000100', '010001001', '0100100001'],
      ['0012010100', '0010201002010', '0100201010020101'],
      ['0012001200101', '01020010201012010', '020100101200122010100'],
      ['2100201010200100', '20101020010210102010', '2010102001021010201012020'],
      ['3', '3', '3'],
    ],
    patterns: ['fissure', 'flake', 'slam', 'fissure', 'wheel', 'flake'],
    supports: [
      [0, 1, 1],
      [2, 0, 0, 1],
    ],
  },
]
export const stageCount = campaigns[0].waves.length
export const stageNumbers = Array.from({ length: stageCount }, (_, i) => i + 1)
// Integer tenths are comparable across sessions. The clock only advances
// during gameplay. Failed attempts count when using a checkpoint.
export const tenths = (game) => Math.round(game.time * 10)
export function raceTime(value) {
  const pad = (v) => String(v).padStart(2, '0')
  return pad(Math.floor(value / 600)) + ':' + pad(Math.floor(value / 10) % 60) + '.' + (value % 10)
}
export function betterTime(a, b) {
  if (!b) return a || 0
  return a ? Math.min(a, b) : b
}
export const blankRecords = () =>
  campaigns.map(() => ({ best: 0, cleared: 0, passed: 0, medals: 0, times: [0, 0, 0] }))
export function readRecords(value) {
  const records = blankRecords()
  for (const [i, record] of records.entries()) {
    const saved = value?.[i]
    if (!saved) continue
    if (Number.isSafeInteger(saved.best) && saved.best > 0) record.best = saved.best
    if (Number.isInteger(saved.cleared)) record.cleared = saved.cleared & 7
    if (Number.isInteger(saved.medals)) record.medals = saved.medals & 7
    for (let j = 0; j < 3; j++) {
      const t = saved.times?.[j]
      if (record.cleared & (1 << j) && Number.isSafeInteger(t) && t > 0 && t < 3600000) record.times[j] = t
    }
    if (record.cleared) record.passed = stageCount
    else if (Number.isInteger(saved.passed) && saved.passed > 0 && saved.passed < stageCount)
      record.passed = saved.passed
  }
  return records
}
export function updateRecord(records, game) {
  const record = records[game.map]
  const best = Math.max(record.best, game.score)
  const won = game.phase === 'won'
  const passed = Math.max(record.passed, won ? stageCount : Math.min(stageCount - 1, game.passed))
  const cleared = won ? record.cleared | (1 << game.settings.level) : record.cleared
  const medals = record.medals | game.medals
  const level = game.settings.level
  const previous = record.times[level]
  const time = won ? betterTime(previous, tenths(game)) : previous
  if (
    best === record.best &&
    cleared === record.cleared &&
    passed === record.passed &&
    medals === record.medals &&
    time === previous
  )
    return false
  record.times[level] = time
  Object.assign(record, { best, passed, cleared, medals })
  return true
}
