// The sample universe is fixed. A ticker becomes tradable only with its first real bar.
export const AREAS = {
  cn: {name:'A 股', short:'A 股', currency:'CNY', sign:'¥', unit:'股', icon:'shanghai'},
  us: {name:'美股', short:'美股', currency:'USD', sign:'$', unit:'股', icon:'nyc'},
  coin: {name:'加密货币', short:'加密', currency:'USD', sign:'$', unit:'枚', icon:'bitcoin'}
}
export const KEYS = Object.keys(AREAS)
export const SECTORS = {
  food:['消费','#e7a04d'],ev:['汽车','#3bb1ef'],energy:['能源','#50c39d'],power:['电力','#2fbfae'],
  health:['医疗','#ef7998'],tech:['科技','#8c96f9'],chip:['芯片','#a27ff3'],biz:['金融','#598ae5'],
  net:['互联网','#609eed'],ind:['工业','#c59a6f'],materials:['资源','#e4a958'],house:['家电','#39accb'],
  retail:['零售','#f48f69'],btc:['数字货币','#efa342'],chain:['公链','#798ee7'],alt:['应用代币','#55bdb2'],
  index:['指数基金','#7ea9ef'],bond:['债券基金','#8ecabe'],metal:['贵金属','#efbb61']
}
const DEFS = {
  cn:[
    ['002594','比亚迪','ev','byd'],
    ['600519','贵州茅台','food','maotai gzmt'],
    ['300750','宁德时代','energy','catl ndsd'],
    ['601318','中国平安','biz','zgpa'],
    ['600036','招商银行','biz','zsyh cmb 招行'],
    ['000001','平安银行','biz','payh'],
    ['600900','长江电力','power','cjdl'],
    ['601398','工商银行','biz','icbc gsyh 工行'],
    ['601857','中国石油','energy','zgsy 中石油'],
    ['600028','中国石化','energy','zgsh 中石化'],
    ['601899','紫金矿业','materials','zjky 黄金'],
    ['000333','美的集团','house','midea mdjt'],
    ['000651','格力电器','house','gree gldq'],
    ['603259','药明康德','health','ymkd wuxi'],
    ['300059','东方财富','biz','dfcf 东财'],
    ['000858','五粮液','food','wly'],
    ['601888','中国中免','retail','zgzm'],
    ['002475','立讯精密','tech','lxjm'],
    ['002415','海康威视','tech','hkws'],
    ['000063','中兴通讯','tech','zte zxtx'],
    ['600276','恒瑞医药','health','hryy'],
    ['300308','中际旭创','tech','zjxc 光模块'],
    ['300502','新易盛','tech','xys 光模块'],
    ['002230','科大讯飞','tech','kdxf ai'],
    ['601138','工业富联','tech','gyfl 富士康'],
    ['600887','伊利股份','food','ylgf'],
    ['601088','中国神华','energy','zgsh 煤炭'],
    ['600309','万华化学','materials','whhx'],
    ['600585','海螺水泥','materials','hlsn'],
    ['002714','牧原股份','food','mygf'],
    ['002466','天齐锂业','materials','tqly'],
    ['600111','北方稀土','materials','bfxt'],
    ['000725','京东方Ａ','tech','jdf boe 京东方A'],
    ['600031','三一重工','ind','syzg'],
    ['603986','兆易创新','chip','zycx'],
    ['601012','隆基绿能','energy','ljln 光伏'],
    ['600104','上汽集团','ev','sqjt'],
    ['688256','寒武纪','chip','cambricon hwj ai'],
    ['688981','中芯国际','chip','smic zxgj'],
    ['688041','海光信息','chip','hygon hgxx'],
    ['688008','澜起科技','chip','montage lqkj'],
    ['688012','中微公司','chip','amec zwgs'],
    ['688111','金山办公','tech','wps jsbg'],
    ['601127','赛力斯','ev','seres sls 小康股份'],
    ['300274','阳光电源','energy','sungrow ygdy'],
    ['601919','中远海控','ind','cosco zyhk'],
    ['300760','迈瑞医疗','health','mindray mryl'],
    ['300033','同花顺','biz','ths ifind'],
    ['601288','农业银行','biz','农行 abc nyyh'],
    ['600050','中国联通','net','unicom zglt'],
    ['510300','沪深300ETF','index','沪深 hs300 300etf 华泰柏瑞'],
    ['510050','上证50ETF','index','上证 sse50 华夏'],
    ['510500','中证500ETF','index','中证 zz500 南方'],
    ['159915','创业板ETF','index','易方达 创业板指 cyb'],
    ['588000','科创50ETF','index','科创板 kechuang 华夏 kc50']
  ],
  us:[
    ['NVDA','英伟达','chip','nvidia ywd 黄仁勋'],
    ['AAPL','苹果','tech','apple pg'],
    ['TSLA','特斯拉','ev','tesla tsl'],
    ['MSFT','微软','tech','microsoft wr'],
    ['AMZN','亚马逊','net','amazon'],
    ['GOOGL','谷歌','net','alphabet google'],
    ['META','Meta','net','脸书 facebook'],
    ['AMD','超微半导体','chip','超威'],
    ['AVGO','博通','chip','broadcom'],
    ['NFLX','奈飞','net','netflix 网飞'],
    ['TSM','台积电','chip','tsmc'],
    ['PLTR','Palantir','tech','帕兰提尔'],
    ['KO','可口可乐','food','cola coke'],
    ['MCD','麦当劳','food','mcdonalds'],
    ['WMT','沃尔玛','retail','walmart'],
    ['JPM','摩根大通','biz','morgan chase'],
    ['V','Visa','biz','维萨'],
    ['BRK-B','伯克希尔 B','biz','巴菲特 berkshire brk.b'],
    ['XOM','埃克森美孚','energy','exxon'],
    ['JNJ','强生','health','johnson'],
    ['INTC','英特尔','chip','intel'],
    ['DIS','迪士尼','net','disney'],
    ['BA','波音','ind','boeing'],
    ['BABA','阿里巴巴','net','alibaba'],
    ['JD','京东','net','jingdong'],
    ['PDD','拼多多','net','temu'],
    ['MU','美光科技','chip','micron'],
    ['COST','开市客','retail','costco'],
    ['NKE','耐克','retail','nike'],
    ['UBER','优步','net','uber'],
    ['SBUX','星巴克','food','starbucks'],
    ['LLY','礼来','health','lilly'],
    ['ORCL','甲骨文','tech','oracle'],
    ['MSTR','Strategy','tech','微策略 microstrategy'],
    ['CAT','卡特彼勒','ind','caterpillar'],
    ['GS','高盛','biz','goldman sachs'],
    ['COIN','Coinbase','biz','加密交易所'],
    ['ARM','Arm','chip','arm holdings 安谋'],
    ['ADBE','Adobe','tech','奥多比'],
    ['HOOD','Robinhood','biz','罗宾汉'],
    ['GME','游戏驿站','retail','gamestop'],
    ['NIO','蔚来','ev','蔚来汽车'],
    ['LI','理想汽车','ev','li auto'],
    ['XPEV','小鹏汽车','ev','xpeng'],
    ['BIDU','百度','net','baidu'],
    ['ABNB','爱彼迎','net','airbnb'],
    ['CRCL','Circle','biz','usdc 圆环'],
    ['SMCI','超微电脑','tech','supermicro'],
    ['SNOW','Snowflake','tech','雪花'],
    ['CSCO','思科','tech','cisco'],
    ['SPY','标普500','index','sp500 s&p 500 标普 etf spdr'],
    ['QQQ','纳斯达克100','index','纳指 纳斯达克 nasdaq 100 美股科技 etf invesco'],
    ['DIA','道琼斯','index','dow jones djia 道指 etf spdr'],
    ['GLD','黄金ETF','metal','gold spdr 黄金'],
    ['TLT','长期美债','bond','债券 treasury etf 20年国债 ishares']
  ],
  coin:[
    ['BTC','比特币','btc','bitcoin 大饼'],
    ['ETH','以太坊','chain','ethereum 以太币'],
    ['SOL','Solana','chain','索拉纳'],
    ['BNB','币安币','btc','binance'],
    ['XRP','瑞波币','btc','ripple'],
    ['ADA','艾达币','chain','cardano'],
    ['DOGE','狗狗币','alt','dogecoin'],
    ['LINK','Chainlink','alt','预言机'],
    ['LTC','莱特币','btc','litecoin'],
    ['BCH','比特现金','btc','bitcoin cash'],
    ['AVAX','Avalanche','chain','雪崩'],
    ['DOT','波卡','chain','polkadot'],
    ['TRX','波场','chain','tron'],
    ['ETC','以太经典','chain','ethereum classic'],
    ['XLM','恒星币','btc','stellar'],
    ['ATOM','Cosmos','chain','阿童木'],
    ['ALGO','Algorand','chain','阿尔戈兰德'],
    ['SAND','The Sandbox','alt','沙盒'],
    ['XMR','门罗币','btc','monero'],
    ['XTZ','Tezos','chain','特所思']
  ]
}
export const ASSETS = KEYS.flatMap(area => DEFS[area].map(([id,name,sector,aliases])=>{
  const cn=area==='cn',coin=area==='coin',gem=cn && id.startsWith('3')
  const star=cn&&id.startsWith('688'),fund=['index','metal','bond'].includes(sector)
  const cnFund=cn&&fund, sh=cn&&['6','5'].includes(id[0])
  const exchange = cn ? (fund?(sh?'沪市 ETF':'深市 ETF'):star?'科创板':gem?'创业板':sh?'沪市主板':'深市主板') : coin?'现货 · 美元':fund?'美国 ETF':'美国市场'
  const step=cn&&!star?100:coin ? 0.000001:1
  return {id,name,sector,area,exchange,gem,star,coin,cn,fund,cnFund,sign:AREAS[area].sign,unit:fund?'份':AREAS[area].unit,
    color:SECTORS[sector][1], industry:SECTORS[sector][0], step,min:star?200:step,precision:cnFund?3:coin?6:2,
    search:[id,name,exchange,aliases,SECTORS[sector][0],fund?'etf 基金':'',cn?(sh?'sh':'sz')+id:''].join(' ').toLowerCase()}
}))
export const UNIVERSE=Object.fromEntries(ASSETS.map(a=>[a.id,a]))
export const DEFAULT_STARS=['002594','600519','300750','NVDA','AAPL','TSLA','BTC','ETH','SOL','601398','MSFT','AMD','601899','DOGE','300308']
export const SCENES={cycle:'随机周期',bull:'景气扩张',bear:'经济收缩',storm:'高波动'}
export const MODE_NAMES={history:'历史回放',future:'未来模拟'}
export const KIND_NAMES={market:'市价',limit:'限价',stop:'触发',guard:'止盈止损',plan:'定投'}
export const SIDE_NAMES={buy:'买入',sell:'卖出'}
export const clamp=(value,min,max)=>Math.min(max,Math.max(min,value))
export const DAY=86400000
export const dayOf=iso=>Math.floor(Date.parse(iso+'T00:00:00Z')/DAY)
export const isoDay=day=>new Date(day*DAY).toISOString().slice(0,10)
export const cnDate=day=>isoDay(day).replaceAll('-','.')
export const weekday=d=>((d+4)%7+7)%7
export const weekName=d=>'周'+'日一二三四五六'[weekday(d)]
export const shanghaiToday=()=>Math.floor((Date.now()+8*3600000)/DAY)
export const tick=(n,asset=null)=>{
  const k=asset===true?1e6:asset?.cnFund?1000:asset?.coin?1e6:100
  return Math.round(n*k+1e-8)/k
}
export const money=n=>Math.round((n+Number.EPSILON)*100)/100
export const units=x=>Math.round(x*1e6)/1e6
export const cnBand=(s,day)=>s.star||s.id==='588000'||((s.gem||s.id==='159915')&&day>=dayOf('2020-08-24')) ? .20 : .10
export const maxQty=(a,kind)=>a.star?(kind==='limit'?100000:50000):1e13
