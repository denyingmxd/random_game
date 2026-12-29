// Virtual dollars, durations and account events are fictional game mechanics.
// No APIs, accounts, network connections or real-world purchases are involved.
export const inventory = {
  lite: {
    name: 'Codex 轻量版',
    short: 'Codex 轻量',
    icon: 'laptop',
    kind: 'ai',
    price: 20,
    days: 12,
    extra: 1,
    desc: '学习、实验、写论文收益 +1。',
    quip: '每次只问一个问题，连标点都精打细算。',
  },
  pro: {
    name: 'Codex 加速版',
    short: 'Codex 加速',
    icon: 'rocket',
    kind: 'ai',
    price: 100,
    days: 20,
    extra: 2,
    saved: 2,
    desc: '三项科研收益 +2，每次还省 2 精力。',
    quip: '它建了十七个 TODO，这次竟然真的逐条做完了。',
  },
  claude: {
    name: 'Claude 夜猫版',
    short: 'Claude 夜猫',
    icon: 'star',
    kind: 'ai',
    price: 50,
    days: 10,
    extra: 3,
    desc: '三项科研收益 +3。有 50% 概率在用满 3–6 天后触发封号剧情。',
    quip: '你说“可以帮我改个变量名吗”，它开始重构整个项目。',
  },
  gpu: {
    name: '租一张显卡',
    icon: 'chip',
    kind: 'gpu',
    price: 24,
    units: 3,
    desc: '接下来 3 次跑实验，每次实验 +3。',
    quip: '插上电的那一刻，机房里的冬天结束了。',
  },
  cup: {
    name: '浓缩咖啡',
    icon: 'cup',
    kind: 'snack',
    price: 10,
    delta: { power: 14 },
    desc: '立即恢复 14 点精力。',
    quip: '长长的训练日志突然变成了可读的文字。',
  },
  tin: {
    name: '橘子的小鱼干',
    icon: 'cat',
    kind: 'snack',
    price: 6,
    delta: { mood: 13 },
    desc: '立即恢复 13 点心情。',
    quip: '你买的是小鱼干，收到的是五分钟的呼噜声。',
  },
}
export const goods = Object.keys(inventory)
export const startMoney = 100
export const allowance = 20
export const nextPay = (day) => Math.ceil(day / 10) * 10 + 1
export function blocked(s, id) {
  if (!Object.hasOwn(inventory, id) || s.phase !== 'day' || s.pending) return '暂不可用'
  const a = inventory[id]
  if (s.ai?.id === id) return '使用中'
  if (id === 'claude' && s.blockUntil > s.day) return '冻结 ' + (s.blockUntil - s.day) + ' 天'
  if (a.kind === 'gpu' && s.cards > 0) return '还可用 ' + s.cards + ' 次'
  if (a.kind === 'snack') {
    if (s.snack === s.day) return '今日已买'
    if (Object.keys(a.delta).every((k) => s.stats[k] >= 100)) return '已满'
  }
  if (s.stats.cash < a.price) return '经费不足'
  return ''
}
export function buy(s, id) {
  if (blocked(s, id)) return false
  const item = inventory[id],
    delta = { cash: -item.price }
  const old = s.ai
  if (item.kind === 'ai') {
    if (old?.lock) delete s.agenda[old.lock]
    s.ai = { id, left: item.days }
    // Fix the result at purchase, never on opening an event or reloading a save.
    if (id === 'claude') {
      s.shopSeed = (Math.imul(1664525, s.shopSeed) + 1013904223) >>> 0
      const rand = s.shopSeed / 4294967296
      if (rand < 0.5) {
        const windows = [3, 4, 5, 6].map((n) => s.day + n).filter((d) => !s.agenda[d])
        const day = windows[Math.floor(rand * 2 * windows.length)]
        if (day && day <= 50) {
          s.ai.lock = day
          s.agenda[day] = 'locked'
        }
      }
    }
    // A single follow-up about the first assistant's output; leave all scheduled events in place.
    if (!s.aiStory) {
      const topic = { lite: 'phantom', pro: 'patch', claude: 'overfit' }[id]
      for (let day = s.day + 2; day < Math.min(50, s.day + item.days); day++) {
        if (!s.agenda[day]) {
          s.agenda[day] = topic
          s.aiStory = true
          break
        }
      }
    }
  } else if (item.kind === 'gpu') {
    s.cards = item.units
  } else {
    s.snack = s.day
    for (const k in item.delta) delta[k] = Math.min(item.delta[k], 100 - s.stats[k])
  }
  for (const key in delta) s.stats[key] += delta[key]
  s.log.push({ type: 'shop', day: s.day, id, title: item.name, body: item.quip, delta })
  return true
}
export function overnight(s, log) {
  if (s.ai && --s.ai.left <= 0) {
    log.note = inventory[s.ai.id].short + ' 到期'
    s.ai = null
  }
  const day = s.day + 1
  if (day <= 50 && day % 10 === 1) {
    s.stats.cash += allowance
    log.delta.cash = (log.delta.cash || 0) + allowance
    log.pay = allowance
  }
  if (s.ai?.lock === day) {
    s.ai = null
    s.blockUntil = day + 7
  }
}
export function ledger(s) {
  let spent = 0,
    earned = 0
  for (const e of s.log) {
    const v = e.delta.cash || 0
    if (v < 0) spent -= v
    else earned += v
  }
  return { spent, earned }
}
