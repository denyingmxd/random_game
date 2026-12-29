import {dayOf} from './universe.mjs'

// A sparse historical timeline. Only changes, no future calendar. Numbers in basis
// points. The US dates below are the effective dates in the Fed operations table.
const usSource='https://www.federalreserve.gov/monetarypolicy/openmarket.htm'
const cnSource='https://www.bankofchina.com/fimarkets/lilv/fd32/201310/t20131031_2591219.html'
const federalFunds=[
  ["2020-03-04",-50,100],
  ["2020-03-16",-100,0],
  ["2022-03-17",25,25],
  ["2022-05-05",50,75],
  ["2022-06-16",75,150],
  ["2022-07-28",75,225],
  ["2022-09-22",75,300],
  ["2022-11-03",75,375],
  ["2022-12-15",50,425],
  ["2023-02-02",25,450],
  ["2023-03-23",25,475],
  ["2023-05-04",25,500],
  ["2023-07-27",25,525],
  ["2024-09-19",-50,475],
  ["2024-11-08",-25,450],
  ["2024-12-19",-25,425],
  ["2025-09-18",-25,400],
  ["2025-10-30",-25,375],
  ["2025-12-11",-25,350],
  ["2026-09-17",25,375],
  ["2026-12-10",25,400]
]
const chinaLpr=[
  ["2020-02-20",405,475],
  ["2020-04-20",385,465],
  ["2021-12-20",380,465],
  ["2022-01-20",370,460],
  ["2022-05-20",370,445],
  ["2022-08-22",365,430],
  ["2023-06-20",355,420],
  ["2023-08-21",345,420],
  ["2024-02-20",345,395],
  ["2024-07-22",335,385],
  ["2024-10-21",310,360],
  ["2025-05-20",300,350]
]

const facts=[
  ['2020-03-11','global','新冠疫情进入全球大流行阶段','世界卫生组织在当天的媒体通报会上将新冠疫情描述为全球大流行。','世界卫生组织','https://www.who.int/news-room/speeches/item/who-director-general-s-opening-remarks-at-the-media-briefing-on-covid-19---11-march-2020'],
  ['2020-08-24','cn','创业板交易规则调整','创业板存量股票日涨跌幅限制调整为 20%，部分相关 ETF 同步调整。','深交所','https://investor.szse.cn/knowledge/t20200729_580056.html'],
  ['2020-11-16','cn','首批科创 50 ETF 上市交易','本局从今天收盘起可查看华夏科创 50 ETF（588000）的报价。','上交所','https://www.sse.com.cn/disclosure/fund/announcement/c/2020-11-15/588000_20201116_1.pdf'],
  ['2020-12-01','coin','以太坊信标链启动','信标链开始运行，为以太坊引入权益证明共识。','以太坊','https://ethereum.org/roadmap/beacon-chain/'],
  ['2021-01-29','us','美国证监会关注个股剧烈波动','监管机构表示正在跟踪近期的异常行情，也将审查券商限制交易的做法。','美国证监会','https://www.sec.gov/newsroom/speeches-statements/joint-statement-market-volatility-2021-01-29'],
  ['2022-04-29','cn','股票交易过户费下调','沪深 A 股过户费调整为按成交金额的 0.01‰ 双向收取。','上海金融监管资讯','https://jrj.sh.gov.cn/SCDT197/20220429/f715759a877b4158812eb6df70ccb49e.html'],
  ['2022-09-15','coin','以太坊完成合并','以太坊主网与信标链合并，主网共识由工作量证明转为权益证明。','以太坊','https://ethereum.org/roadmap/merge/'],
  ['2022-12-13','coin','美国证监会起诉 FTX 联合创始人','美国证监会提起民事诉讼，指控其欺骗交易平台的股权投资人。','美国证监会','https://www.sec.gov/newsroom/press-releases/2022-219'],
  ['2023-03-10','us','硅谷银行被关闭','加州金融监管部门关闭硅谷银行，由美国联邦存款保险公司接管。','美国联邦存款保险公司','https://www.fdic.gov/bank-failures/bridge-transfer-agreement-silicon-valley-bank-santa-clara-ca.pdf#page=2'],
  ['2023-03-28','coin','以太坊公布主网升级安排','开发团队计划在 4 月 12 日激活 Shapella 升级，开放验证者提取质押资金。','以太坊基金会','https://blog.ethereum.org/2023/03/28/shapella-mainnet-announcement'],
  ['2023-05-24','us','英伟达公布季度业绩','英伟达披露本财季收入 71.9 亿美元，下一财季的收入指引中值为 110 亿美元。','英伟达','https://investor.nvidia.com/news/press-release-details/2023/NVIDIA-Announces-Financial-Results-for-First-Quarter-Fiscal-2024/default.aspx'],
  ['2023-08-28','cn','证券交易印花税减半','本局 A 股卖出印花税从成交金额的 0.1% 降至 0.05%。','国家税务总局','https://fgk.chinatax.gov.cn/zcfgk/c102416/c5211343/content.html'],
  ['2024-01-10','coin','美国批准现货比特币交易所交易产品','美国证监会批准若干现货比特币交易所交易产品上市交易的相关规则变更。','美国证监会','https://www.sec.gov/newsroom/speeches-statements/gensler-statement-spot-bitcoin-011023'],
  ['2024-05-23','coin','以太币现货产品的交易所规则获批','美国证监会批准多家交易所提交的以太币现货交易所交易产品规则变更。','美国证监会','https://www.sec.gov/rule-release/34-100224'],
  ['2024-05-28','us','美国证券结算周期缩短','大部分适用证券从 T+2 转为 T+1。本局的美股卖出款也从今天起按新周期结算。','美国证监会','https://www.investor.gov/introduction-investing/investing-basics/glossary/settling-securities-transactions-t1'],
  ['2024-06-10','us','英伟达按拆股后价格交易','每 1 股拆成 10 股。对比图表的原始价和前复权价，看看持仓成本的变化。','英伟达','https://investor.nvidia.com/news/press-release-details/2024/NVIDIA-Announces-Financial-Results-for-First-Quarter-Fiscal-2025/'],
  ['2024-09-24','cn','央行介绍两项支持股市的工具','发布会上介绍了证券、基金、保险公司互换便利，以及支持回购和增持的专项再贷款。','上海金融监管资讯','https://jrj.sh.gov.cn/SCDT197/20240930/b1217f2b3aa14228b859c6e62dfcaee9.html'],
  ['2024-10-18','cn','股票回购增持再贷款设立','三部门发文，鼓励银行为符合条件的上市公司回购和主要股东增持提供贷款。','中国证监会','https://www.csrc.gov.cn/csrc/c100028/c7513040/content.shtml'],
  ['2025-01-20','global','DeepSeek 发布 R1','DeepSeek 发布推理模型 R1，公开了模型权重与技术报告。','DeepSeek','https://api-docs.deepseek.com/news/news250120/'],
  ['2025-07-22','cn','比亚迪公布 A 股分派安排','每 10 股现金红利 39.74 元（税前），另送 8 股并转增 12 股。可以在除权日核对股数和总市值。','比亚迪公告','https://static.cninfo.com.cn/finalpage/2025-07-22/1224237000.PDF']
]
const rate=x=>(x/100).toFixed(2)+'%'
const lpr2020={'2020-02-20':'20200220/1540218','2020-04-20':'20200420/1605377'}
export function bulletins(cfg) {
  const update={}
  const put=(date,impact,title,detail,source,url)=>{
    const d=dayOf(date)
    if(d>cfg.end || impact!=='global'&&!cfg.areas.includes(impact))return
    update[d]={title,detail,source,url,impact}
  }
  for(const [date,delta,lower]of federalFunds){
    put(date,'global',`美国联邦基金利率目标区间${delta>0?'上调':'下调'} ${Math.abs(delta)} 个基点`,
      `新目标区间 ${rate(lower)} 至 ${rate(lower+25)} 今日生效。`,'美联储',usSource)
  }
  for(const [date,short,long]of chinaLpr){
    const url=lpr2020[date]?'https://www.chinamoney.com.cn/chinese/rdgz/'+lpr2020[date]+'.html':cnSource
    put(date,'cn','贷款市场报价利率调整',`一年期 LPR 报 ${rate(short)}，五年期以上 LPR 报 ${rate(long)}。`,lpr2020[date]?'中国货币网':'中国银行',url)
  }
  for(const fact of facts)put(...fact)
  return update
}
