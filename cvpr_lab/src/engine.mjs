import { chapters, rank, researchLine, markDiscovery, FINAL } from './journey.mjs'
import { inventory, overnight, startMoney } from './shop.mjs'
import { events, calendar, effects } from './events.mjs'
export { effects, events }
export const DAYS = 50
export const INITIAL = Object.freeze({ cash: startMoney, power: 85, mood: 72, idea: 8, exp: 0, write: 0 })
export const SAVE = 'paper-eve-cvpr-v2'
export const LEGACY_SAVE = 'paper-eve-cvpr-v1'
export const NOTES = 'paper-eve-shelf-v1'
export const AUDIO = 'paper-eve-audio-v1'
export const paper = ['idea', 'exp', 'write']
export const names = { power: '精力', cash: '经费', mood: '心情', idea: '创新', exp: '实验', write: '写作' }
export const locations = {
  locked: '被锁的工位',
  shop: '科研小卖部',
  finance: '财务办公室',
  repair: '硬件工作间',
  lab: '视觉实验室',
  server: '计算中心',
  desk: '论文工位',
  office: '组会室',
  park: '湖畔小路',
  library: '图书馆',
  dorm: '研究生宿舍',
  court: '校园球场',
  dinner: '校门口的小店',
}
export const manuscript = (s) => chapters[rank(s.stats)].name
export const stages = ['选题笔记', '方法草稿', '实验报告', '论文初稿', '投稿版本']
export const weekday = (d) => ['周一', '周二', '周三', '周四', '周五', '周六', '周日'][(d - 1) % 7]
const limit = (n) => Math.max(0, Math.min(n, 100))
const sum = (a) => a.reduce((x, y) => x + y, 0)
export const average = (s) => Math.round(sum(paper.map((k) => s.stats[k])) / 3)
export const weakest = (s) => paper.reduce((m, k) => (s.stats[k] < s.stats[m] ? k : m), 'idea')
export function stage(s) {
  const { idea, exp, write } = s.stats
  return Math.min(idea, exp, write) >= 70
    ? 4
    : Math.min(idea, exp, write) >= 35
      ? 3
      : exp >= 20
        ? 2
        : idea >= 20
          ? 1
          : 0
}
export function newRun(seed = Date.now()) {
  let value = seed >>> 0
  function rand() {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0
    return value / 4294967296
  }
  const agenda = calendar(rand)
  return {
    v: 1,
    topic: 'cnn-story',
    id: String(seed),
    day: 1,
    phase: 'day',
    scene: 'lab',
    agenda,
    ai: null,
    shopSeed: (seed ^ 0xae316e23) >>> 0,
    blockUntil: 0,
    cards: 0,
    snack: 0,
    contract: 0,
    stats: { ...INITIAL },
    buff: {},
    meet: 0,
    log: [],
    pending: null,
    judges: paper.map(() => Math.round((rand() - 0.5) * 16)),
    result: null,
  }
}
export function valid(s) {
  if (
    !(
      s &&
      s.v === 1 &&
      typeof s.id === 'string' &&
      Number.isInteger(s.day) &&
      s.day >= 1 &&
      s.day <= DAYS &&
      ['day', 'review', 'end'].includes(s.phase) &&
      Object.hasOwn(locations, s.scene) &&
      (s.pending === null || Object.hasOwn(events, s.pending)) &&
      s.agenda &&
      Array.isArray(s.judges) &&
      s.judges.length === 3 &&
      s.judges.every((n) => Number.isInteger(n) && Math.abs(n) <= 8) &&
      s.buff &&
      Object.keys(s.buff).every(
        (k) => Object.hasOwn(effects, k) && Number.isInteger(s.buff[k]) && s.buff[k] > 0 && s.buff[k] <= 5
      ) &&
      Number.isInteger(s.blockUntil) &&
      Number.isInteger(s.contract) &&
      Number.isInteger(s.snack) &&
      Number.isInteger(s.cards) &&
      s.cards >= 0 &&
      s.cards <= 3 &&
      Number.isInteger(s.shopSeed) &&
      (s.ai === null ||
        (s.ai &&
          Object.hasOwn(inventory, s.ai.id) &&
          inventory[s.ai.id].kind === 'ai' &&
          Number.isInteger(s.ai.left) &&
          s.ai.left > 0 &&
          s.ai.left <= 20)) &&
      s.stats &&
      Object.keys(names).every(
        (k) =>
          Number.isInteger(s.stats[k]) && (k === 'cash' ? s.stats[k] >= 0 : limit(s.stats[k]) === s.stats[k])
      ) &&
      Object.values(s.agenda).every((k) => Object.hasOwn(events, k)) &&
      Array.isArray(s.log) &&
      Number.isInteger(s.meet)
    )
  )
    return false
  if (
    (s.highlight !== undefined &&
      (!Number.isInteger(s.highlight) || s.highlight < 0 || s.highlight > FINAL)) ||
    s.log.length > 300 ||
    !s.log.every(
      (e) =>
        e &&
        ['event', 'act', 'shop'].includes(e.type) &&
        Number.isInteger(e.day) &&
        e.day > 0 &&
        e.day <= s.day &&
        typeof e.title === 'string' &&
        typeof e.body === 'string' &&
        typeof e.id === 'string' &&
        e.delta &&
        Object.entries(e.delta).every(([k, v]) => Object.hasOwn(names, k) && Number.isInteger(v))
    )
  )
    return false
  const played = s.log.filter((e) => e.type === 'act').length
  if (s.phase === 'day' ? played !== s.day - 1 || s.result : played !== DAYS || s.day !== DAYS || s.pending)
    return false
  return (
    s.phase !== 'end' ||
    (s.result &&
      (s.result.response === null || paper.includes(s.result.response)) &&
      typeof s.result.accept === 'boolean' &&
      typeof s.result.body === 'string' &&
      Number.isInteger(s.result.support) &&
      Number.isInteger(s.result.score))
  )
}
export function changes(stats, delta) {
  const result = {}
  for (const k in delta) {
    const change = k === 'cash' ? Math.max(-stats.cash, delta[k]) : limit(stats[k] + delta[k]) - stats[k]
    if (change) result[k] = change
  }
  return result
}
function apply(s, delta) {
  const out = changes(s.stats, delta)
  for (const k in out) s.stats[k] += out[k]
  return out
}
export const actions = [
  { id: 'read', label: '读文献', icon: 'book', scene: 'library', cost: 13, mood: -5, key: 'idea' },
  { id: 'experiment', label: '跑实验', icon: 'chip', scene: 'server', cost: 18, mood: -7, key: 'exp' },
  { id: 'draft', label: '写论文', icon: 'pen', scene: 'desk', cost: 14, mood: -6, key: 'write' },
  { id: 'meet', label: '组内讨论', icon: 'chat', scene: 'office', cost: 9, mood: 7 },
  { id: 'ball', label: '去打球', icon: 'ball', scene: 'court', cost: -9, mood: 26 },
  { id: 'rest', label: '好好睡觉', icon: 'moon', scene: 'dorm', cost: -33, mood: 4 },
  { id: 'gig', label: '帮同学修代码', icon: 'chip', scene: 'repair', cost: 9, mood: -5, cash: 30 },
]
export const moodBonus = (v) => (v >= 80 ? 1 : v < 35 ? -2 : 0)
export function predict(s, index) {
  const a = actions[index],
    { power, idea, exp, mood } = s.stats,
    b = s.buff
  const ai = a.key && s.ai ? inventory[s.ai.id] : null
  const cost = a.cost - (a.cost > 0 && b.coffee ? 5 : 0) - (ai?.saved || 0)
  let reason = '',
    note = '',
    gain = 0,
    key = a.key
  if (a.id === 'gig') {
    note = '帮同学修代码赚 30 美元，花 1 天'
    if (s.contract > s.day) reason = s.contract - s.day + ' 天后再接'
  } else if (a.id === 'meet') {
    if (s.meet > s.day) reason = s.meet - s.day + ' 天后可约'
    key = weakest(s)
    gain = 4
    note = '补最弱的一项，间隔 4 天'
  } else if (key === 'idea') {
    gain = 5 + (b.focus ? 2 : 0)
    note = '找到新的研究思路'
  } else if (key === 'exp') {
    gain = (idea >= 25 ? 6 : 4) + (b.gpu ? 2 : 0) - (b.slow ? 3 : 0)
    note = idea < 25 ? '创新达到 25 后实验更有效' : '验证方法，补充对照'
  } else if (key === 'write') {
    gain = (Math.min(idea, exp) >= 25 ? 6 : 4) + (b.edit ? 2 : 0)
    note = Math.min(idea, exp) < 25 ? '创新和实验到 25 后写得更快' : '整理证据，打磨表达'
  } else if (a.id === 'rest') note = b.cold ? '立即结束感冒' : '大幅恢复精力'
  else note = '恢复心情和少量精力'
  let delta = {}
  if (key) {
    const polish = s.stats[key] >= 90 ? 3 : s.stats[key] >= 80 ? 2 : s.stats[key] >= 55 ? 1 : 0
    gain =
      Math.max(1, gain - polish + (a.id === 'meet' ? 0 : moodBonus(mood)) - (b.cold ? 3 : 0)) +
      (ai?.extra || 0) +
      (a.key === 'exp' && s.cards > 0 ? 3 : 0)
    delta[key] = gain
    if (polish) note += ' · 精修收益 −' + polish
    if (ai) note += ' · ' + ai.short + ' +' + ai.extra
    if (a.key === 'exp' && s.cards) note += ' · 租用显卡 +3'
    if (s.stats[key] >= 100) reason = names[key] + '已满'
  }
  if (!reason && cost > power) reason = '精力不足'
  if (a.cash) delta.cash = a.cash
  delta.power = -cost
  delta.mood = a.mood + (b.happy ? 5 : 0)
  const change = changes(s.stats, delta)
  if (!reason && !Object.keys(change).length && !b.cold) note = '状态已满，可继续休息'
  const label = chapters[rank(s.stats)].tasks[index] || a.label
  return { ...a, label, key, change, delta, reason, note }
}
export function answerEvent(s, index) {
  if (s.phase !== 'day' || !s.pending || ![0, 1].includes(index)) return false
  const id = s.pending,
    event = events[id],
    o = event.options[index]
  if ((o.delta.cash || 0) < -s.stats.cash) return false
  const before = rank(s.stats)
  const delta = apply(s, o.delta)
  if (o.buff) for (let key in o.buff) s.buff[key] = Math.max(s.buff[key] || 0, o.buff[key])
  if (o.next) {
    const [ref, after] = o.next
    let day = s.day + after
    while (s.agenda[day]) day++
    if (day <= DAYS) s.agenda[day] = ref
  }
  s.pending = null
  s.scene = event.scene
  s.log.push({
    type: 'event',
    day: s.day,
    id,
    index,
    delta,
    title: event.name + ' · ' + o.title,
    body: o.reply,
  })
  markDiscovery(s, before, s.log.at(-1))
  return true
}
const lines = {
  gig: [
    '找了半天，代码没坏，只是他跑错了环境。',
    '把路径从“我的电脑”换成了他的电脑，一切正常。',
    '原来 bug 就是上次你亲手写的那一行。',
    '修完旧问题，顺手写了两个测试。终于敢关电脑了。',
  ],
  read: [
    '把卷积输出的尺寸逐层写在纸上，总算跟上了图里的箭头。',
    '把相近的工作摊开看，才发现它们都绕开了同一个问题。',
    '今天搞清了池化的作用。橘子睡醒了，你还在画框。',
    '整理了三篇关于深层网络训练的文章，找到一个没试过的思路。',
    '如果把猫的花纹换成老虎的，分类器会听轮廓还是听纹理？',
    '一篇旧论文里不起眼的脚注，居然解释了昨天的疑问。',
    '沿着一段公式推到最后，删掉了一个多余的假设。',
    '读了三篇失败分析，记下了两个能验证的新猜想。',
    '把三个研究问题压成一个，题目也顺了很多。',
    '合上最后一篇论文。今天搞清了该和哪种方法比较。',
  ],
  experiment: [
    '第一批预测出来了。分类器看着橘子，信心十足地选了面包。',
    '把两次分类的错题并排放好，看看哪些错误是偶然的。',
    '固定其余参数，只改动一个模块。这次差异看得很清楚。',
    '换一个初始化方案，观察头几个周期的训练误差。',
    '换一批鸟类样本做检查。连你自己也分不清其中的两种。',
    '固定训练预算，分别测试深浅不同的卷积网络。',
    '结果刚好跑完。又多了一组可以复核的完整实验。',
    '把三次训练的误差画到一起，终于敢给表格加上误差棒了。',
    '最难的一组逆光样例也跑完了，失败案例值得单列一栏。',
    '检查显存和速度。现在不仅能讲精度，也能讲代价。',
  ],
  draft: [
    '从一行很笨的摘要开始。总之，空白文档被打败了。',
    '把一整段背景压成两句，问题反而更清楚了。',
    '画好第一张图。左边是橘子的照片，右边是模型猜出的类别。',
    '给方法里每个变量补了定义，终于不用反复向前翻页了。',
    '删掉了“显而易见”。如果真这么明显，就画出来吧。',
    '把一组长图换成局部放大，细节终于看得见了。',
    '补完实验设置，任何人都能照着这页检查配置。',
    '把失败案例放进正文，写清方法的适用范围。',
    '修好跨页的表格后，正文居然空出了三行。',
    '标题里的一个动词改了五遍。这回可以一口气读完了。',
  ],
  meet: [
    '你在白板前卡壳的地方，正是下一步该补的地方。',
    '小乔问了个朴素的问题。大家顺着它讨论了半个小时。',
    '组会超时了十分钟。离开时，你兜里多了一张写满建议的便签。',
    '师兄说，把最担心被问到的问题先写出来。还真有用。',
  ],
  ball: [
    '汗水打湿了球衣。那条总也降不下去的曲线，暂时不想了。',
    '最后一个三分球弹框而出。没关系，明天还有机会。',
    '晚霞把球场染成了橘色。回去路上买了一瓶冰汽水。',
    '今天当了一回助攻王。阿杰说，传得好也算贡献。',
  ],
  rest: [
    '把笔记本合上，一觉睡到自然醒。橘子比你还晚起。',
    '屋檐下的雨声很轻。这一觉，没有梦到报错。',
    '关掉闹钟，手机也翻过去。世界安静了整整一晚。',
    '醒来时还记得梦里的公式。看了两眼，还是算了。',
    '好好吃了早饭。昨天卡住的地方，今天好像没那么吓人。',
  ],
}
// Old saves can keep their decisions and all numeric deltas when the story changes.
export function updateStory(s) {
  if (s.topic === 'cnn-story') return false
  const counts = {}
  const running = { ...INITIAL }
  for (const e of s.log) {
    const before = rank(running)
    for (const [k, v] of Object.entries(e.delta)) running[k] += v
    if (rank(running) > before) {
      e.firstDiscovery = before + 1
      e.discovery = rank(running)
    }
    if (e.type === 'act') {
      const a = actions[e.index],
        line = lines[e.id]
      if (!a || !line) continue
      counts[e.id] = counts[e.id] || 0
      e.title = chapters[before].tasks[e.index] || a.label
      e.level = before
      e.body = researchLine(before, e.index, counts[e.id]) || line[counts[e.id] % line.length]
      counts[e.id]++
    } else if (e.type === 'event') {
      const event = events[e.id],
        option = event?.options?.[e.index]
      if (!option) continue
      e.title = event.name + ' · ' + option.title
      e.body = option.reply
    }
  }
  if (s.result) {
    s.result.body = s.result.accept
      ? s.result.oral
        ? '你的 ImageNet 分类论文入选了口头报告。'
        : '你的 ImageNet 分类论文已被接收。请准备最终稿！'
      : '这次投稿未通过。下一版可以优先加强' + names[weakest(s)] + '。'
  }
  s.topic = 'cnn-story'
  return true
}
export function act(s, index) {
  if (s.phase !== 'day' || s.pending || !Number.isInteger(index) || !actions[index]) return false
  const a = predict(s, index)
  if (a.reason) return false
  const before = rank(s.stats)
  const delta = apply(s, a.delta)
  if (a.id === 'meet') s.meet = s.day + 4
  if (a.id === 'gig') s.contract = s.day + 5
  if (a.key === 'exp' && s.cards > 0) s.cards--
  const healed = a.id === 'rest' && s.buff.cold
  if (healed) delete s.buff.cold
  for (const k in s.buff) if (--s.buff[k] <= 0) delete s.buff[k]
  const count = s.log.filter((e) => e.type === 'act' && e.id === a.id).length
  let body = healed ? '暖和的被窝和充足的睡眠救了你。感冒好了！' : lines[a.id][count % lines[a.id].length]
  body =
    researchLine(
      before,
      index,
      s.log.filter((e) => e.type === 'act' && e.index === index && e.level === before).length
    ) || body
  if (s.ai && index < 3 && count % 4 === 2 && before > 1) {
    const text = {
      lite: [
        '为了省额度，你把三篇摘要塞进一个问题。结果先学会了概括。',
        '它算了半天，最后提醒你“也许先按一下回车”。',
        '今天的最后一次提问留给了摘要。答完，额度也刚好见底。',
      ],
      pro: [
        '文献按假设分成了五堆。最快的一次整理，最慢的一次阅读。',
        '它写测试的速度比你念出文件名还快。你仔细核对了每一项。',
        '它把“显著地大幅提升”改成“略有提升”。这次同意。',
      ],
      claude: [
        '它一口气列了八个研究方向。你决定先把眼前这一个做完。',
        '讲到第三页时，你发现它解释的是旧代码。好在脚本能复用。',
        '与它辩论了三轮后，你更喜欢自己写的第一版。',
      ],
    }
    body = text[s.ai.id][index]
  }
  s.log.push({ type: 'act', day: s.day, id: a.id, index, title: a.label, body, delta, level: before })
  markDiscovery(s, before, s.log.at(-1))
  s.scene = a.scene
  overnight(s, s.log.at(-1))
  if (s.day === DAYS) {
    s.phase = 'review'
    return true
  }
  s.day++
  s.pending = s.agenda[s.day] || null
  return true
}
export function hint(s) {
  const { power, mood, idea, exp, write } = s.stats
  const weak = weakest(s)
  if (s.day === 50) return '最后一次行动！今天结束后，论文会自动提交。'
  if (s.buff.cold) return '感冒中，科研收益降低。睡一觉可以提前恢复。'
  if (power < 13) return '精力快用完了。睡觉能恢复 33 点精力。'
  if (mood < 35) return '心情低落会影响效率。去球场跑一跑吧。'
  if (Math.min(idea, exp, write) === 100) return '论文已经打磨到满分了。剩下的时间，照顾好自己吧。'
  if (s.day >= 44) return '最后几天，把精力留给' + names[weak] + '吧。'
  if (idea < 25) return '创新达到 25 后，跑实验的收益会提高。'
  if (exp < 25) return '实验也达到 25 后，写论文会更顺手。'
  if (s.buff.gpu && exp < 100) return '专用算力已到位，正好补几组对照实验。'
  if (s.buff.edit && write < 100) return '趁着同门的批注还在，把文章改一轮吧。'
  if (mood >= 80) return '今天状态不错，学习、实验和写论文收益 +1。'
  return '目前最弱的是' + names[weak] + '。三项都达到 80 是个好目标。'
}

// These thresholds are narrative game rules, not a model of any real conference.
const replies = [
  [
    ['说明研究问题', '我们关心普通卷积网络加深后出现的退化。初稿中我们还没有给出完整的解决方案。'],
    ['解释退化现象', '在相同的训练设置下，深层网络连训练误差也更高。我们会把它和过拟合区分开来。'],
    ['解释残差学习', '普通模块直接拟合目标变换 H(x)，我们让卷积分支学习 H(x) − x，通过一条捷径把 x 加回去。'],
    [
      '回应恒等映射',
      '输入输出维度相同时，捷径直接传递输入。若目标接近恒等映射，卷积分支只需学一个接近零的残差。',
    ],
  ],
  [
    ['交代现有证据', '现有结果仅支持初步观察。我们会收窄结论，不把未经验证的改进写成普遍规律。'],
    ['核对训练设置', '已有结果可以排除部分训练差异，但还缺充分的重复实验。我们会在文中明确这一限制。'],
    [
      '对齐训练预算',
      '普通网络和残差网络采用一致的训练轮数、分辨率与数据增强。我们还在相同深度下比较有无捷径的差异。',
    ],
    ['补充捷径消融', '固定卷积层和训练策略，只移除捷径。在较深的对照网络上，移除捷径后训练误差明显回升。'],
  ],
  [
    [
      '补充核心定义',
      '训练误差反映网络拟合训练样本的情况，验证准确率衡量未见样本上的分类表现。我们将分开标注。',
    ],
    ['统一图表术语', '图中的深层网络就是表中的 34 层 CNN。我们会统一命名并补上训练设置。'],
    ['解释图中加号', '加号表示逐元素相加。若尺寸或通道数不一致，我们会先通过投影对齐快捷分支和卷积分支。'],
    [
      '明确方法局限',
      '捷径可以缓解深层网络的训练困难，但不能保证加深一定提高验证准确率。我们会单列这个局限。',
    ],
  ],
]
const reviews = [
  {
    title: '方法与创新',
    messages: [
      '文中还没把研究问题讲清楚。为什么要把已有的 CNN 继续加深？',
      '请解释深层模型的表现下降是训练退化还是过拟合。',
      '方法有意思。卷积分支究竟在学习什么，它和普通网络有何区别？',
      '残差学习很有启发性。为什么恒等捷径可能使深层网络更容易训练？',
    ],
  },
  {
    title: '实验与证据',
    messages: [
      '缺少 ImageNet 上的有效对照。我无法判断分类精度是否真的提高了。',
      '请提供不同网络的训练设置和重复实验，排除训练策略带来的影响。',
      '深浅网络的对比有价值。请说明普通网络和残差网络的训练预算是否一致。',
      '实验覆盖很全面。能否进一步说明单独移除捷径会发生什么？',
    ],
  },
  {
    title: '写作与表达',
    messages: [
      '请在图表中区分训练误差和验证准确率，目前容易引起误读。',
      '摘要给出了结论，但是方法图和实验表中的几个术语没有对上。',
      '图中的加号具体是什么操作？当特征图尺寸变化时如何处理？',
      '图表清楚，叙述紧凑。建议在结尾说明增加深度是否一定有效。',
    ],
  },
]
export function review(s, response = null) {
  return reviews.map((info, i) => {
    const key = paper[i],
      v = s.stats[key]
    const base =
      0.55 * v + 0.25 * s.stats[paper[(i + 1) % 3]] + 0.2 * s.stats[paper[(i + 2) % 3]] + s.judges[i]
    const available = v >= 72 ? 7 : v >= 55 ? 5 : v >= 35 ? 3 : 1
    const gain = key === response ? available : 0
    const value = Math.round(base) + gain
    const rating = value >= 95 ? 6 : value >= 85 ? 5 : value >= 79 ? 4 : value >= 67 ? 3 : value >= 52 ? 2 : 1
    let tier = v >= 85 ? 3 : v >= 65 ? 2 : v >= 38 ? 1 : 0
    if (rank(s.stats) < 5) tier = Math.min(tier, rank(s.stats) < 2 ? 0 : 1)
    const [responseTitle, responseText] = replies[i][tier]
    return {
      key,
      ...info,
      response: responseTitle,
      responseText,
      comment: info.messages[tier],
      gain,
      available,
      rating,
      label: ['', '强烈拒稿', '拒稿', '偏拒稿', '偏接收', '接收', '强烈接收'][rating],
      positive: rating >= 4,
    }
  })
}
// The day-50 verdict and the final letter use exactly the same voting rules.
// A rebuttal is optional. Without one, the initial votes stand.
export function verdict(s, key = null) {
  const ballots = review(s, key)
  const support = ballots.filter((r) => r.positive).length
  const weak = weakest(s)
  const invented = rank(s.stats) === FINAL
  const complete = invented && s.stats.write >= 45
  const accept = complete && support >= 2
  const score = sum(ballots.map((r) => r.rating))
  const oral = accept && score === 18 && Math.min(...paper.map((k) => s.stats[k])) >= 88
  const advice = {
    idea: '先把加深网络后出现的退化现象解释清楚，再推敲新模块的设计。',
    exp: '补上相同训练条件下的深浅网络对比，并用消融验证方法的作用。',
    write: '把问题、方法和证据串起来，给最关键的结果配一张清楚的图。',
  }
  const cause = !invented
    ? '研究停在「' + chapters[rank(s.stats)].title + '」，还没做出完整的新网络。'
    : !complete
      ? '稿件尚未完成，' + names[weak] + '未到 45。'
      : !accept
        ? '支持接收的审稿人不足两位。'
        : ''
  const body = accept
    ? oral
      ? '你发明的 ResNet 获得三位审稿人的最高评价，入选 CVPR 口头报告！'
      : '你从学卷积开始，一步步发明了 ResNet。它在 ImageNet 上的表现说服了审稿人！'
    : cause + advice[weak]
  return { response: key, support, accept, oral, complete, score, body }
}
export function decide(s, key = null) {
  if (s.phase !== 'review' || (key !== null && !paper.includes(key))) return false
  s.result = verdict(s, key)
  s.phase = 'end'
  return true
}
// Rebuild each evening from actual clamped journal deltas, without storing another save.
export function timeline(s) {
  let stats = { ...INITIAL }
  const points = [{ day: 0, stats, actions: [] }]
  for (const entry of s.log) {
    stats = { ...stats }
    for (const [key, amount] of Object.entries(entry.delta)) stats[key] += amount
    const current = points[entry.day] || { day: entry.day, actions: [] }
    current.stats = stats
    current.actions.push(entry.title)
    points[entry.day] = current
  }
  return points
}
export function memory(s) {
  const entries = s.log
  const number = (id) => entries.filter((o) => o.id === id).length
  const spent = entries
    .filter((o) => o.type === 'shop' && inventory[o.id].kind === 'ai')
    .reduce((sum, e) => sum - e.delta.cash, 0)
  const job = number('gig')
  const food = number('tin')
  const cats = entries.some((o) => o.id === 'cat')
  const comments = []
  if (number('locked')) comments.push('账号被锁过 ' + number('locked') + ' 次，幸好本地的笔记不会过期。')
  if (food >= 3) comments.push('橘子一共吃了 ' + food + ' 包小鱼干。它坚信自己是共同一作。')
  if (job >= 2) comments.push('帮同学修了 ' + job + ' 次代码，赚到 $' + 30 * job + '。大家开始叫你老师了。')
  if (number('cup') >= 4) comments.push('咖啡喝了 ' + number('cup') + ' 杯。你的血液里应该还剩一点水。')
  if (number('rest') >= 22) comments.push('睡了 ' + number('rest') + ' 天。也许你写的应该是一篇睡眠研究。')
  if (number('ball') >= 12) comments.push('出现在球场 ' + number('ball') + ' 次，球友比审稿人更了解你。')
  if (spent > 0) comments.push('订阅 AI 共花了 $' + spent + '。最难的那道题，还是得自己想。')
  if (!spent && s.phase === 'end') comments.push('没花一分钱订 AI。这篇稿子的每个字，都由你和键盘负责。')
  if (number('meet') >= 5) comments.push('主动约了 ' + number('meet') + ' 次讨论，组里的白板笔都快写没了。')
  if (cats) comments.push('橘子还记得它按过的那 127 个回车。')
  if (!comments.length) comments.push('实验室的灯又亮了。每一次选择，都会留在这条曲线上。')
  return comments.slice(0, 2).join('')
}
export function counts(s) {
  const total = (id) => s.log.filter((o) => o.type === 'act' && o.id === id).length
  const daysOff = total('ball') + total('rest')
  return {
    work: s.log.filter((o) => o.type === 'act').length - daysOff - total('gig'),
    rest: daysOff,
    gig: total('gig'),
    events: s.log.filter((o) => o.type === 'event').length,
  }
}
export function badge(s) {
  const n = counts(s)
  const at = (id) => s.log.filter((o) => o.type === 'act' && o.id === id).length
  if (s.result?.oral) return '全场焦点'
  if (n.gig >= 5) return '实验室技术支持'
  if (s.log.some((e) => e.id === 'locked') && s.result?.accept) return '封号也能中稿'
  if (at('rest') >= 30) return '睡眠研究员'
  if (at('ball') >= 20) return '球场常驻嘉宾'
  if (n.rest >= 18 && s.result?.accept) return '松弛感大师'
  if (s.log.filter((o) => o.id === 'tin').length >= 4) return '橘猫赞助人'
  if (s.result?.accept && !s.log.some((o) => o.type === 'shop' && inventory[o.id].kind === 'ai'))
    return '纯手工出品'
  if (at('meet') >= 9) return '组会发言人'
  if (s.result?.accept && s.stats.mood >= 85) return '快乐科研人'
  if (s.result?.accept) return '截稿幸存者'
  return { idea: '文献收藏家', exp: '机房守夜人', write: '排版艺术家' }[
    paper.reduce((k, v) => (s.stats[k] >= s.stats[v] ? k : v))
  ]
}
