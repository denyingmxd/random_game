import { W } from './data.js'
// 所有时间都是从本关开始起算的秒数，后续每关引入新的攻击方式。
export function formation(stage) {
  const list = []
  const add = (t, type, x, path = 'drop', sign = 1, supply = '', param = 0) =>
    list.push({ t, type, x, path, sign, supply, param })
  function delta(t, x = 320, n = 5, dx = 73, type = 0) {
    for (let i = 0; i < n; i++) {
      let d = i - (n - 1) / 2
      add(t + Math.abs(d) * 0.21, type, x + dx * d, 'wave', Math.sign(d) || 1, '', d === 0 ? 0 : 24)
    }
  }
  function flank(t, s = 1, count = 5, type = 1) {
    for (let i = 0; i < count; i++) add(t + 0.285 * i, type, s > 0 ? -32 : W + 32, 'swoop', s, '', i)
  }
  function ribbon(t, s = 1, n = 6, x = 320, type = 0) {
    for (let i = 0; i < n; i++)
      add(t + 0.27 * i, type, x, 'ribbon', s, '', Math.min(185, Math.min(x, W - x) - 40))
  }
  function crossing(t, n = 4, type = 1) {
    flank(t, 1, n, type)
    flank(t + 0.32, -1, n, type)
  }
  function freight(t, x = 320, what = 'p', s = 1) {
    add(t, 2, x, 'cruise', s, what)
  }
  function wing(t, n = 5, type = 3) {
    for (let i = 0; i < n; i++)
      add(t + (i % 2) * 0.38, type, ((i + 1) * W) / (n + 1), 'diver', i % 2 === 0 ? 1 : -1)
  }
  function escort(t, x = 320, item = 'p', type = 0) {
    freight(t, x, item)
    for (let d of [-1, 1])
      for (let i = 1; i <= 2; i++) add(t + 0.2 * i, type, x + 68 * d * i, 'wave', d, '', 22)
  }
  function fort(t, x, s = 1, type = 4, item = '') {
    add(t, type, x, 'hold', s, item)
  }
  function twins(t, type = 4) {
    fort(t, 152, 1, type)
    fort(t + 0.64, W - 152, -1, type)
  }
  if (stage === 0) {
    delta(0.9)
    escort(3.7, 320)
    ribbon(6, 1, 6, 202)
    ribbon(7.4, -1, 6, 438)
    freight(10.2, 260, 's', -1)
    flank(11.6, 1)
    flank(13.3, -1)
    delta(15.75, 221)
    delta(17.5, 410)
    escort(19.75, 338, 'p')
    crossing(22.3)
    delta(24.8, 320, 7, 75)
    freight(27, 405, 'b', -1)
    ribbon(28.3, 1, 7, 320, 1)
    delta(31, 235)
    delta(32.5, 411)
    escort(34.2, 312, 'h', 1)
  } else if (stage === 1) {
    crossing(0.7)
    escort(3, 292)
    wing(5, 4)
    ribbon(7, 1, 7, 383)
    fort(9, 180, 1, 4, 's')
    flank(10, -1, 6)
    delta(12, 380)
    wing(14, 5)
    escort(16, 422, 'b', 1)
    crossing(18.6)
    ribbon(20.6, -1, 6, 238)
    twins(22)
    delta(23, 320)
    flank(25.2, -1)
    flank(26.7, 1)
    freight(28, 365, 'p')
    wing(29.5)
    ribbon(31.8, -1, 6)
    crossing(34, 5)
    fort(35.5, 300, 1, 4, 'h')
    delta(37.6, 320, 7)
  } else if (stage === 2) {
    wing(0.7, 6)
    ribbon(2, 1, 7, 225)
    freight(3.6, 430, 'p', -1)
    flank(5.7, -1, 6, 3)
    fort(7.6, 296, 1, 5, 's')
    delta(9)
    flank(10.3, 1, 6)
    twins(12.6)
    ribbon(14, 1, 7, 320, 1)
    wing(16, 4)
    escort(18, 271, 'h')
    crossing(20.6, 5, 3)
    freight(22.3, 355, 'p')
    twins(24, 5)
    delta(25.4)
    flank(27.5, 1, 7)
    flank(28, -1, 6)
    fort(30.8, 394, -1, 4, 'b')
    wing(32.4)
    ribbon(34.3, -1, 7, 230)
    ribbon(35.5, 1, 6, 435)
    escort(37.6, 310, 's', 3)
    delta(40, 215)
    delta(41.7, 404)
  } else if (stage === 3) {
    twins(0.7, 5)
    crossing(2.2)
    escort(4.5, 302, 'p')
    wing(6.6, 4)
    fort(8.8, 450, -1, 4, 's')
    ribbon(9.8, -1, 7, 226, 1)
    delta(12, 374)
    wing(14.5, 6)
    crossing(16, 5, 3)
    escort(17.6, 330, 'b', 1)
    twins(20, 4)
    fort(21.3, 296, 1, 5)
    ribbon(23, 1)
    flank(25, -1, 7)
    flank(26.4, 1, 7)
    freight(28.1, 240, 'h')
    delta(29.6, 320, 7, 68, 3)
    twins(31.5, 5)
    wing(33, 6, 1)
    ribbon(35.3, -1, 8, 394, 1)
    escort(37.8, 248, 's')
    crossing(39.4, 5)
    fort(41.6, 362, -1, 4, 'b')
    wing(43.2, 5)
    delta(45.4, 320, 7)
  } else {
    crossing(0.8, 5, 3)
    delta(2.4)
    escort(4.5, 336, 's', 1)
    wing(6.6, 6)
    twins(8)
    ribbon(9.3, 1, 8)
    crossing(11.1)
    freight(12.8, 250, 'b')
    fort(14.4, 240, -1, 5)
    fort(15.3, 466, -1, 4)
    delta(16.8, 320, 7, 70, 3)
    ribbon(18.7, 1, 8, 239, 1)
    ribbon(19.6, -1, 8, 411, 1)
    escort(21.4, 328, 'h', 3)
    crossing(23, 5, 3)
    twins(25.3, 5)
    delta(27, 320, 7)
    flank(28.6, 1, 6)
    freight(30.3, 418, 'p', -1)
    wing(31.5)
    twins(33)
    fort(34.6, 320, 1, 5, 's')
    ribbon(36.4, -1, 7)
    wing(37.8, 6)
    crossing(39.5, 5, 3)
    escort(41, 283, 'h', 1)
    twins(43, 5)
    delta(44.4)
    crossing(46.6, 5)
    escort(48.9, 329, 'b', 3)
  }
  return list.sort((a, b) => a.t - b.t)
}
