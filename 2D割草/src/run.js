import { ITEMS, SKILLS, ROLES, MAX_WAVE, MAX_LEVEL, stats, rng } from './data.js'
export const SAVE_KEY = 'orchard.guardians.run.v1',
  PROFILE_KEY = 'orchard.guardians.player.v1'
export const copy = (x) => JSON.parse(JSON.stringify(x))
export function createRun(role, seed = (Math.random() * 4294967296) >>> 0) {
  return {
    role,
    seed,
    wave: 1,
    level: 1,
    hp: ROLES[role].hp,
    coins: 0,
    gear: {},
    skills: {},
    kills: 0,
    elite: 0,
    time: 0,
    earned: 0,
    damage: 0,
    shop: null,
  }
}
export function validateRun(r) {
  if (
    !r ||
    !Object.hasOwn(ROLES, r.role) ||
    !Number.isInteger(r.wave) ||
    r.wave < 1 ||
    r.wave > MAX_WAVE ||
    !Number.isInteger(r.level) ||
    r.level !== (r.shop ? r.wave + 1 : r.wave) ||
    r.level > MAX_LEVEL
  )
    return false
  if (!Number.isFinite(r.time) || r.time < 0) return false
  for (const field of ['hp', 'kills', 'elite', 'coins', 'seed', 'earned', 'damage'])
    if (!Number.isSafeInteger(r[field]) || r[field] < 0) return false
  const valid = (collection, id) => {
    if (typeof id !== 'string' || !Object.hasOwn(collection, id)) return false
    const role = collection[id][collection === ITEMS ? 4 : 3]
    return !role || role === r.role
  }
  for (const [collection, book] of [
    [r.gear, ITEMS],
    [r.skills, SKILLS],
  ]) {
    if (
      !collection ||
      Array.isArray(collection) ||
      typeof collection !== 'object' ||
      !Object.entries(collection).every(
        ([id, v]) => valid(book, id) && Number.isInteger(v) && v > 0 && v <= 3
      )
    )
      return false
  }
  if (Object.keys(r.gear).length > 6 || !r.hp || r.hp > stats(r).hp) return false
  if (r.shop) {
    const { choices, stock, selection, rerolls, reward, healed, ate } = r.shop
    if (
      !Number.isSafeInteger(reward) ||
      reward < 0 ||
      !Number.isSafeInteger(healed) ||
      healed < 0 ||
      typeof ate !== 'boolean'
    )
      return false
    if (
      !Array.isArray(choices) ||
      choices.length !== 3 ||
      !choices.every((x) => valid(SKILLS, x)) ||
      !Array.isArray(stock) ||
      stock.length !== 4 ||
      !stock.every((x) => x === null || valid(ITEMS, x))
    )
      return false
    if (new Set(choices).size !== choices.length) return false
    if (selection !== null && (!choices.includes(selection) || !r.skills[selection])) return false
    if (selection === null && choices.some((id) => r.skills[id] >= 3)) return false
    if (!Number.isSafeInteger(rerolls) || rerolls < 0 || rerolls > 999) return false
  }
  return true
}
function choose(rand, list, weight = () => 1) {
  let n = rand() * list.reduce((s, x) => s + weight(x), 0)
  return list.find((x) => (n -= weight(x)) <= 0) ?? list.at(-1)
}
export function inventory(run) {
  const random = rng((run.seed + run.wave * 83003 + run.shop.rerolls * 170483) >>> 0)
  const pool = Object.keys(ITEMS).filter(
    (id) => (!ITEMS[id][4] || ITEMS[id][4] === run.role) && (run.gear[id] || 0) < 3
  )
  const result = []
  const available = Object.keys(run.gear).filter((id) => pool.includes(id))
  if (available.length && random() < 0.71) result.push(choose(random, available))
  else if (run.wave === 1 || run.wave % 5 === 0) {
    const own = pool.find((id) => ITEMS[id][4])
    if (own) result.push(own)
  }
  while (result.length < 4)
    result.push(
      choose(
        random,
        pool.filter((x) => !result.includes(x)),
        (id) => (run.gear[id] ? 1.9 : 1)
      )
    )
  return result
}
export function camp(run, reward) {
  if (run.shop || run.wave >= MAX_WAVE) return
  const before = stats(run)
  const random = rng(run.seed + run.wave * 303071)
  const choices = []
  const pool = Object.keys(SKILLS).filter(
    (id) => (!SKILLS[id][3] || SKILLS[id][3] === run.role) && (run.skills[id] || 0) < 3
  )
  const signature = pool.filter((id) => SKILLS[id][3])
  if (signature.length && (run.wave === 1 || run.wave % 5 === 0)) choices.push(choose(random, signature))
  if (!choices.length) {
    const flashy = pool.filter((x) =>
      ['storm', 'rocket', 'orbit', 'frost', 'friend', 'blaze', 'edge', 'double', 'ranger'].includes(x)
    )
    if (flashy.length && random() < 0.69) choices.push(choose(random, flashy))
  }
  while (choices.length < 3)
    choices.push(
      choose(
        random,
        pool.filter((id) => !choices.includes(id)),
        (id) => (run.skills[id] ? 1.35 : 1)
      )
    )
  run.level = Math.min(MAX_LEVEL, run.level + 1)
  const now = stats(run),
    heal = Math.round(now.hp * (run.wave % 5 === 0 ? 0.45 : 0.19)) + now.hp - before.hp
  const actual = Math.min(now.hp - run.hp, heal)
  run.hp += actual
  run.shop = { choices, selection: null, rerolls: 0, stock: [], reward, healed: actual, ate: false }
  run.shop.stock = inventory(run)
}
export function learn(r, id) {
  const s = r.shop
  if (!s || s.selection || !s.choices.includes(id) || r.skills[id] >= 3) return false
  const hp = stats(r).hp
  s.selection = id
  r.skills[id] = (r.skills[id] || 0) + 1
  r.hp += stats(r).hp - hp
  return true
}
export function priceOf(r, id) {
  return r.wave === 1 && ITEMS[id][4] ? 24 : ITEMS[id][3]
}
export function canBuy(r, index) {
  const s = r.shop,
    id = s?.stock[index]
  if (!id) return '已售出'
  if (!s.selection) return '请先选择技能'
  if (r.gear[id] >= 3) return '已满星'
  if (!r.gear[id] && Object.keys(r.gear).length >= 6) return '装备栏已满'
  if (r.coins < priceOf(r, id)) return '金币不足'
  return ''
}
export function purchase(r, index) {
  if (canBuy(r, index)) return false
  const id = r.shop.stock[index]
  const hp = stats(r).hp
  r.coins -= priceOf(r, id)
  r.gear[id] = (r.gear[id] || 0) + 1
  r.hp += stats(r).hp - hp
  r.shop.stock[index] = null
  return true
}
export const sellValue = (r, id) => Math.floor(ITEMS[id][3] * 0.6 * r.gear[id])
export function sell(r, id) {
  if (!r.shop?.selection || !r.gear[id]) return false
  r.coins += sellValue(r, id)
  delete r.gear[id]
  r.hp = Math.min(r.hp, stats(r).hp)
  return true
}
// 在临时副本中先完成出售和买入。余额不足或商店已改变时不动玩家的物品。
export function exchangePlan(r, index, id) {
  if (!r.shop?.selection || !r.gear[id] || canBuy(r, index) !== '装备栏已满') return null
  const temp = copy(r)
  const gain = sellValue(temp, id)
  const cost = priceOf(temp, temp.shop.stock[index])
  if (!sell(temp, id) || !purchase(temp, index)) return { gain, cost, after: null }
  const afterMax = stats(temp).hp,
    beforeMax = stats(r).hp
  temp.hp = Math.min(afterMax, r.hp + Math.max(0, afterMax - beforeMax))
  return { gain, cost, after: temp }
}
export function exchange(r, index, id) {
  const plan = exchangePlan(r, index, id)
  if (!plan?.after) return false
  Object.assign(r, plan.after)
  return true
}
export const rerollCost = (r) => 4 + r.shop.rerolls * 3
export function reroll(r) {
  if (!r.shop?.selection || r.coins < rerollCost(r)) return false
  r.coins -= rerollCost(r)
  r.shop.rerolls++
  r.shop.stock = inventory(r)
  return true
}
export const MEAL_COST = 9
export function meal(r) {
  if (!r.shop?.selection || r.shop.ate || r.coins < MEAL_COST || r.hp >= stats(r).hp) return false
  const max = stats(r).hp
  r.coins -= MEAL_COST
  r.hp = Math.min(max, r.hp + Math.ceil(max * 0.45))
  r.shop.ate = true
  return true
}
export function proceed(r) {
  if (!r.shop?.selection || r.wave >= MAX_WAVE) return false
  r.shop = null
  r.wave++
  return true
}
