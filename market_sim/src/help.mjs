import {cnDate,MODE_NAMES,SCENES} from './universe.mjs'
import {$,$$,icon,btn,n,cny,checked,selectOn,markets,esc} from './ui.mjs'
const link=(href,title)=>`<a href="${href}" rel="noopener noreferrer" target="_blank">${title} ${icon('external',13)}</a>`
const h=(title,body)=>`<section><h3>${title}</h3>${body}</section>`
const p=(...lines)=>lines.map(s=>'<p>'+s+'</p>').join('')
const step=(i,title,txt)=>`<div class="tutor-row"><span>${i}</span><div><b>${title}</b><p>${txt}</p></div></div>`
const play=()=>
  step('1','选择市场和起止日期','本金以人民币记账，A 股、美股、加密货币共用一个现金账户。可以只开一个市场，也可以同时开启。')+
  step('2','看盘、下单','点击名称或搜索代码选择标的。选「买入」，输入数量或按仓位比例下单。点「组合」可一次提交最多 6 笔市价买单，按当前可用资金的比例分别冻结预算。开盘上涨时可能减少实际买入量，价格下跌时不会超过展示的数量。')+
  step('3','推进交易日','点「下一天」或播放。市价单最早在下一根日线开盘时成交，休市会等到下次开市。订单可在「委托」撤回，成交后会出现在「持仓」和「成交」中。')+
  step('4','管理持仓','持仓里点「卖出」。也可以给已有持仓设置止盈止损，或预先设好定投和价格提醒。定投遇到休市会顺延，只使用当时可用的资金。')+
  step('5','结算与复盘','到期自动结算，也可提前结束。总资产包括现金、待结算美股卖出款和持仓市值，冻结买单仍属于现金。结算时不会强制卖出，未成交委托自动撤销。')+
  h('时间与存档',p('下一天会跳过所有已选市场都休市的日期，选择加密货币后周末也会推进。各地日线按相同日期合并，交易时区和盘中行情已简化。1 倍速每秒走一步。','游戏自动保存到浏览器的三个存档位之一，换电脑、换浏览器或更改本地文件路径可能读不到原存档。可以在存档列表里下载或导入本局的 JSON 文件。文件包含开局设置和操作记录，不含市场数据，须用同一行情版本打开。在收益日历中选择结束日前的日期，点「从这天另开一局」可保留原档，从当天收盘后重新决策。用「同局重玩」可以挑战同一份行情。未来模式也可点「随机编号」指定编号。同一开局日、市场情景和编号会生成相同走势。'))+
  h('快捷键',`<div class="key-list">${[['空格','播放 / 暂停'],['→','下一天'],['/','搜索'],['B / S','买入 / 卖出'],['F','全屏'],['Esc','收起或暂停']].map(([k,s])=>'<div><kbd>'+k+'</kbd>'+s+'</div>').join('')}</div>`)
const cost=()=>h('委托如何成交',p(
    '<b>市价</b>　按下个有报价的交易日开盘价，加模拟滑点。买入预先冻结估算支出，开盘跳空后资金不足会按最小单位减量，买不到一份就撤单。',
    '<b>限价</b>　买单最低价触及才执行，卖单最高价触及才执行。开盘有更优价则用更优价，计入滑点后不会突破限价。限价与触发单可选下一交易日有效或撤单前有效。',
    '<b>触发</b>　突破买入或跌破卖出后转为市价，跳空时按开盘价加滑点。止盈止损同时锁定一份持仓，开盘先触发的有效。若日内两边都触及且无法判定先后，按止损执行。',
    '<b>成交顺序</b>　按挂单顺序处理普通委托和组合买单，最后处理定投。不模拟盘口深度、排队、熔断和部分撮合。未开放做空、融资、杠杆和合约。'))+
  h('三个市场的游戏规则',p(
    '<b>A 股</b>　普通股票 100 股一手，零股可一次卖清。科创板 200 股起，按 1 股递增。模拟市价、触发单上限 5 万股，限价单上限 10 万股。收盘后下单，自然限制为最早下一交易日卖出。主板参考 ±10%，创业板从 2020.08.24 起参考 ±20%，科创板参考 ±20%（新上市前 5 个交易日除外）。一字涨停不买，一字跌停不卖，不模拟全部特殊情形。',
    '<b>场内基金</b>　国内 ETF 每手 100 份，精度 0.001 元，游戏中收佣金，不另收过户费与印花税。美国 ETF 仅按整份买卖，费用同美股。',
    '<b>美股</b>　按 1 股交易。游戏只允许使用已结算资金，卖出款在 2024.05.28 前按 T+2、之后按 T+1 个美股交易日结算。到账前计入总资产。',
    '<b>加密货币</b>　按美元计价的现货。每周 7 天，最小数量 0.000001 枚，最低成交额 ¥10，卖出可一次清仓。'))+
  h('模拟成本与汇率',p(
    'A 股双边佣金 0.025%，每笔最低 ¥5。双边过户费从 2022.04.29 起由 0.002% 变为 0.001%。卖出印花税从 2023.08.28 起由 0.1% 变为 0.05%。',
    '美股每股 $0.005，每笔最低 $0.99。加密货币双边各收 0.1%。美元资产成交自动换汇，另计 0.05% 汇兑成本。成交按前一日可用参考汇率，收盘估值按当日可用参考汇率。',
    '股票按不利方向滑点 0.02%，加密货币 0.05%，不超出当日高低价。开局关闭交易成本会同时取消这些费用和滑点。以上均为游戏参数，实际券商收费可能不同。'))+
  h('权益变动',p('按归档的除权息日调整持股与税前现金，零碎不足一股折算现金，并撤销该标的旧委托与价格提醒。分红按除息日入账，不复刻真实派付日、红利税及全部公司行为。持仓均价按原币成交价，浮动盈亏使用含买入费的人民币成本。'))
const study=()=>h('操作图表',p(
    '点击标的名称或信息按钮查看详情。图表顶部可切日、周、月以及折线。鼠标悬停或触碰查看该根数据。滚轮或双指缩放，拖动平移，双击或点瞄准图标回到最新。',
    '当日收盘不低于开盘时，K 线使用上涨色。列表中的涨跌幅则按上一交易日除权息后的参考价计算。默认红涨绿跌，设置中可以互换。',
    '<b>前复权</b>　用截至当前的除权息记录调整早期价格。切换为原始价可看当时的名义价格。周线和月线只统计到模拟当天，成交量按来源原值累加。',
    '<b>B / S</b>　买入与卖出标记。底部金点代表除权息，虚线可能表示成本、挂单、提醒或开局时间。标记可在设置中关闭。'))+
  h('指标',p(
    '<b>MA</b>　当前周期最近 5、10、20 根收盘价的简单均值。',
    '<b>MACD</b>　DIF 为 12 与 26 周期指数均线差，DEA 为 DIF 的 9 周期指数均线，柱为两者差值的两倍。',
    '<b>RSI</b>　使用 14 周期的 Wilder 平滑。历史长度不足时指标留空。加密货币副图显示美元成交额，股票显示成交股数。'))+
  h('看懂盈亏',p(
    '点击总资产查看收益曲线，点「当日盈亏」打开收益日历。每日贡献等于持仓市值变化，加上净卖出款、分红和零股折现，减去买入支出。基准在开局把本金均分到所选市场，再在每个市场内等权持有当时已报价的样本，股息再投，不含费用或整手限制。它是本局的对照组合。',
    '最大回撤按每日总资产相对之前最高点的最大跌幅计算。卖出胜率是有正已实现收益的卖出笔数占全部卖出笔数的比例。组合分析中可改用开局已有报价的单一标的作为持有基准，也可导出每日净值和成交 CSV。'))
function data(app){
  const {tape}=app
  const count=Object.values(tape.bars).reduce((n,arr)=>n+arr.length,0)
  return h('离线历史快照',p(
    `2020.01.01 至 ${cnDate(tape.last)} 可选区间，另含 2019 年起的看盘数据。收录 50 只 A 股、50 只美股、10 只 ETF 和 20 种加密货币，共 ${n(count,0)} 根日线，按标的各自起始日开放。游戏不联网更新价格。`,
    '历史快报只选取部分事件，可点出处核对。美国利率采用生效日期。公开数据经筛选、对齐、还原名义价格和取整，可能存在缺漏、修订与误差。样本有幸存者偏差。历史回放只供模拟娱乐，不构成投资建议，不能连接真实账户。'))+
    h('未来模拟',p('以开局当天为时间起点，沿用快照最后收盘价。若两者相隔多日，不补造中间行情。从次日开始，随机抽取历史同日的标准化涨跌幅，叠加市场、行业、个股和虚构消息冲击。开盘缺口、波动和成交量参照近期分布，加密货币另取周末样本。情景只改变分布，不保证涨跌方向。',
      '未来快报、价格与汇率均为虚构，不是预测。模拟期不生成新的分红或拆股。基金跟随模拟市场或样本组合，不复制指数成分。A 股 2027 年、美股 2027 至 2029 年按已整理的休市表，之后节假日近似处理。'))+
    h('行情数据与出处',p(
      'A 股　'+link('https://huggingface.co/datasets/yifishbossman/financial-analyst-data-lite','Qlib 日线')+' · '+link('https://huggingface.co/datasets/yifishbossman/financial-analyst-data-full','权益数据')+' · '+link('https://huggingface.co/datasets/AlphaDojo/dojo_stock_kline','AlphaDojo'),
      '境内 ETF　'+link('https://huggingface.co/datasets/neigezhu/china-etf-1min-ohlcv','neigezhu 分钟线聚合')+' · AlphaDojo',
      '美股与美国 ETF　'+link('https://huggingface.co/datasets/AmirTrader/YahooFinance','AmirTrader')+' · '+link('https://huggingface.co/datasets/defeatbeta/yahoo-finance-data','defeatbeta'),
      '加密货币　'+link('https://huggingface.co/datasets/AYUSHKHAIRE/crypto-historical-data','AYUSHKHAIRE 历史序列'),
      '汇率　'+link('https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html','欧洲央行欧元参考汇率')+'，用人民币与美元两条序列交叉换算，缺失日沿用上次发布值。',
      '规则参考　'+link('https://english.sse.com.cn/start/trading/mechanism/','上交所')+' · '+link('https://investor.szse.cn/knowledge/t20200721_579820.html','深交所')+' · '+link('https://www.investor.gov/introduction-investing/investing-basics/glossary/settling-securities-transactions-t1','SEC 结算')+' · '+link('https://www.nyse.com/trade/hours-calendars','NYSE 日历')
    ))+`<details><summary>数据版本、修改说明与许可证</summary><pre>${esc($('#notice-text').content.textContent)}</pre></details>`
}
const pages={play:['玩法',play],cost:['交易规则',cost],study:['看盘',study],data:['数据来源',data]}
export function openHelp(app,initial='play'){
  const body=`<div class="segments help-tabs">${Object.entries(pages).map(([k,[text]])=>btn('helpPage',text,'',`data-section="${k}"`)).join('')}</div><div class="doc"></div>`
  function show(key){
    selectOn(app.dialog,'.help-tabs [data-section]','section',key)
    $('.doc',app.dialog).innerHTML=pages[key][1](app)
    $('.modal-main',app.dialog).scrollTop=0
  }
  app.modal({title:icon('book',20)+'交易手册',size:'medium',body,back:'',action:(act,b)=>{if(act==='helpPage')show(b.dataset.section)}})
  show(initial)
}
export function openPreferences(app){
  const p=app.vault.prefs,e=app.desk.e,c=e.cfg
  const setting=(key,title,desc)=>`<label class="setting-row">
    <div><b>${title}</b><small>${desc}</small></div><span class="toggle"><input type="checkbox" data-pref="${key}"${checked(p[key])}><i></i></span></label>`
  const body=`<div class="pref-summary">
    <b>${MODE_NAMES[c.mode]}${e.m.sim?' · '+SCENES[c.scene]:''}</b> · ${markets(c.areas)}<br>
    ${cnDate(c.start)} — ${cnDate(c.end)} <br>
    本金 ${cny(c.initial,false,0)} · ${c.friction?'模拟交易成本':'无交易成本'}${e.m.sim?' · 情景编号 '+c.seed:''}
    </div>
    ${setting('redUp','红涨绿跌','关闭后使用绿涨红跌')}
    ${setting('markers','显示交易标记','图表显示买卖点、均价、提醒与条件单')}
    ${setting('autoPause','有交易时暂停播放','出现成交、撤单和除权息时暂停')}
    ${setting('newsPause','有市场快报时暂停',e.m.sim?'出现新的虚构事件时暂停播放':'回放到已收录的历史事件时暂停播放')}
    ${setting('sound','操作音效','下单、成交和价格提醒的短提示音')}
    <div class="settings-links">${btn('saveList',icon('save',15)+'存档','outline small')+btn('manual',icon('help',15)+'交易手册','outline small')+btn('full',icon('expand',16)+'全屏','outline small')}</div>`
  app.modal({title:'本局设置',body,back:'完成',action:act=>{
    if(act==='saveList')app.saves()
    if(act==='manual')app.help()
    if(act==='full')app.fullscreen()
  }})
  for(const input of $$('[data-pref]',app.dialog))input.onchange=()=>{
    p[input.dataset.pref]=input.checked
    app.settings()
    if(input.dataset.pref==='sound')app.sfx('accept')
    app.desk.chart.draw()
  }
}
