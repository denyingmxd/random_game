# 时光交易所 · 行情与撮合说明

[回到玩法说明](../README.md) · [标的及原始版本清单](../tools/inputs.json) · [数据署名和许可](./NOTICES.txt) · [生成程序](../tools/prepare.py)

## 行情覆盖

本版归档截止 **2026 年 12 月 28 日**。玩家可从 2020 年 1 月 1 日起选择开局日期。可玩区间有 234,932 根日线，另保留 2019 年 1 月 2 日起的 29,016 根日线，用于在开局前绘制 K 线和计算指标。全库有 2,046 个人民币兑美元参考汇率观测日。

| 样本 | 标的数 | 归档日线数，含开局前 | 权益变动记录日，按标的计 |
| --- | ---: | ---: | ---: |
| 沪深股票 | 50 | 94,715 | 468 |
| 境内 ETF | 5 | 9,236 | 20 |
| 美国上市股票，含部分中概股 | 50 | 94,117 | 743 |
| 美国 ETF | 5 | 10,040 | 256 |
| 加密货币美元现货序列 | 20 | 55,840 | 0 |
| 合计 | 130 | 263,948 | 1,487 |

整个可玩区间中，A 股样本有 1,694 个交易日，美股样本有 1,756 个交易日，加密货币有 2,554 个自然日。期间共记录 1,318 个标的权益变动日。上市较晚、停牌或源数据缺漏时，单只标的的记录数会更少。

## 数据来源与转换

各仓库固定到[清单](../tools/inputs.json)中的提交版本。以下数据均经过筛选、合并及数值取整。供应商未参与游戏制作。可在游戏内通过「交易手册 → 数据来源」查看署名、修改记录和许可证。

- **沪深股票**　2019 至 2024 年使用 [financial-analyst-data-lite](https://huggingface.co/datasets/yifishbossman/financial-analyst-data-lite) 的未复权行情与 [financial-analyst-data-full](https://huggingface.co/datasets/yifishbossman/financial-analyst-data-full) 的分红送转记录。2025 年起接入 [AlphaDojo](https://huggingface.co/datasets/AlphaDojo/dojo_stock_kline)，按累计因子反推名义价格，精确到分。对照每个时期的涨跌幅限制检查拼接。2019 年的两次配股只用于计算图上的参考价，可交易期间没有引入配股认购机制。
- **境内 ETF**　将 [neigezhu 的分钟行情](https://huggingface.co/datasets/neigezhu/china-etf-1min-ohlcv) 按日期聚合为开、高、低、收和成交量，至 2026 年 8 月 20 日。与 AlphaDojo 检查四价重合后续接，保留三位小数。510500 在 2022 年 8 月 29 日的份额折算单独处理。159915 在 2021 年 2 月 8 日的零量占位记录未用于成交。
- **美股**　主要报价取自 [AmirTrader/YahooFinance](https://huggingface.co/datasets/AmirTrader/YahooFinance)。2019 年的图表数据、派息和拆股资料取自 [defeatbeta/yahoo-finance-data](https://huggingface.co/datasets/defeatbeta/yahoo-finance-data)，对重叠期的收盘价与成交量做交叉检查。按拆股因子的逆序累积结果把历史报价、股数与分红恢复为当时单位，处理部分因精度而记为零的小额派息。2025 年 TSM 和 BABA 的三条缺失派息参考[台积公司股利表](https://investor.tsmc.com/english/dividends)和[阿里巴巴业绩公告第 4 页](https://data.alibabagroup.com/ecms-files/1508664153/4d2e719f-fc24-4acb-a85d-f22bc4e5f5e4/March%20Quarter%202025%20Results.pdf#page=4)补入。
- **美国 ETF**　报价与派息主要取自 [defeatbeta](https://huggingface.co/datasets/defeatbeta/yahoo-finance-data)。QQQ 后段用 AlphaDojo 续接，使用三百多个重叠交易日核对名义收盘价。SPY、QQQ、DIA 是基金报价。选择这些标的作基准时，按基金的总回报计算。
- **加密货币**　取自 [AYUSHKHAIRE/crypto-historical-data](https://huggingface.co/datasets/AYUSHKHAIRE/crypto-historical-data) 的美元序列，最多保留六位小数，成交量字段为美元计价成交额。AVAX 剔除两条与连续区间相隔数十天的孤立记录，从 2020 年 9 月 22 日开始。
- **汇率**　使用[欧洲央行欧元参考汇率](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html)。每天用每欧元的人民币数除以每欧元的美元数，得到每美元折合的人民币数。未发布日沿用最近可用值。开盘撮合用前一日已知汇率，收盘估值用截至当日的参考汇率。
- **快报**　历史模式包含 53 条按日期整理的事件摘要，每条都有出处。涵盖[美联储利率调整](https://www.federalreserve.gov/monetarypolicy/openmarket.htm)、[中国 LPR](https://www.bankofchina.com/fimarkets/lilv/fd32/201310/t20131031_2591219.html)、[英伟达拆股](https://investor.nvidia.com/news/press-release-details/2024/NVIDIA-Announces-Financial-Results-for-First-Quarter-Fiscal-2025/)、[比亚迪权益分派](https://static.cninfo.com.cn/finalpage/2025-07-22/1224237000.PDF)等。美国利率取生效日。快报不会再次改变历史价格。[完整事件清单](../src/bulletins.mjs)给出了日期和各自来源。

## 游戏规则和限度

所有订单在收盘后提交，不能在已看完的 K 线中成交。各市场按当地日期标签合并，跳过没有任何选中市场开市的日期。美国、内地、加密货币的时区差和盘中顺序做了简化。

- 市价按下一根可交易日线开盘撮合。限价买单要求当日最低价不高于限价，卖单反向，遇到更有利的开盘价时采用开盘价。触发单在越过门槛后按触发价或跳空后的开盘价撮合。止盈止损在开盘已触及时先按开盘处理，否则同日日内触及两端按止损执行。[订单类型参考](https://www.investor.gov/introduction-investing/investing-basics/how-stock-markets-work/types-orders)
- 先处理到期结算与除权息，再按挂单顺序撮合，最后执行定投和提醒。组合买单按比例冻结独立预算，数量受最小单位、费用和可用现金限制。遇跳空超出预算会缩量或撤单。
- A 股主板通常按 100 股下单，科创板至少 200 股，之后每次可加 1 股。科创板模拟市价每笔上限 5 万股、限价 10 万股。股票最早下一交易日卖出。按板块和交易日期区分 10% 与 20% 限制，科创板新股前 5 个交易日单独处理。一字涨停不买，一字跌停不卖。境内股票 ETF 每手 100 份。参考[上交所交易机制](https://english.sse.com.cn/start/trading/mechanism/)、[上交所 ETF 问答](https://www.sse.com.cn/assortment/fund/etf/question/)和[深交所创业板涨跌幅说明](https://investor.szse.cn/knowledge/t20200729_580056.html)。
- 美股按整股交易。游戏里卖出款在 2024 年 5 月 28 日前按 T+2，此后按 T+1 个美股交易日转入可用余额。期间计入总资产，到账时不会重复确认利润。参考[美国投资者教育网站的结算说明](https://www.investor.gov/introduction-investing/investing-basics/glossary/settling-securities-transactions-t1)。
- 加密货币每天都有交易，数量最小为 0.000001 枚，最低成交额折合人民币 10 元，可一次清仓。全部市场均为现金买入，未模拟杠杆、卖空、合约、盘口深度和排队情况。

### 成本与权益

下表为可关闭的**游戏参数**。实际账户费率、税务、结算和汇兑安排可能不同。

| 类别 | 模拟方式 |
| --- | --- |
| A 股 | 双边佣金 0.025%，最低 5 元。双边过户费从 2022 年 4 月 29 日起由 0.002% 改为 0.001%。卖出印花税从 2023 年 8 月 28 日起由 0.1% 改为 0.05%。[过户费变更](https://jrj.sh.gov.cn/SCDT197/20220429/f715759a877b4158812eb6df70ccb49e.html) · [印花税调整](https://fgk.chinatax.gov.cn/zcfgk/c102416/c5211343/content.html) |
| 境内 ETF | 沿用 A 股佣金，免过户费与印花税 |
| 美股及美国 ETF | 每股或每份 0.005 美元，最低 0.99 美元 |
| 加密货币 | 每边 0.1% |
| 汇兑及滑点 | 美元资产另计 0.05% 汇兑成本。股票和 ETF 模拟滑点 0.02%，加密货币 0.05%，不越过当日高低价或委托限价 |

权益变动按归档的除权息日计入税前现金及股数，不重演真实派付时间、红利税或全部公司行为。股份折算产生的零碎份额以参考价折现。为避免旧价格意外触发，除权息时撤销相关未成交委托与旧提醒，按金额定投仍保留。

前复权仅用模拟日期及以前的已知调整因子。基准默认把本金均分至已选市场，再等分给开局时已报价的样本，假定允许零碎份额、分红再投且不计费用。也可选单一标的或现金作为对照。每日盈亏为相邻两个自然日的总资产差额，包含汇率变化。最大回撤以每日总资产相对之前峰值的最大降幅计算。

## 未来模拟

从开局日收盘后推进。开局日按北京时间取当天与快照截止日中较晚的日期。基准价沿用快照末值，两者相隔多日时不补造缺失历史。

- [校准模块](../src/calibration.mjs)根据每个标的最近 240 根日线估算波动、跳空幅度、影线和成交量中位数。抽取过去最多 420 个共同交易日的同步标准化收益向量，另用最多 156 个周末样本估计加密货币表现。
- [情景模块](../src/market.mjs)加入随机市场周期、板块与个体扰动、流动性变化、汇率变化和虚构快报。指数基金参考样本组合，未逐只还原指数成分。模拟期不生成新的分红或拆股。
- 同一个版本中，开局日期、情景和编号相同即可重现走势。市场开关只影响可交易范围和快报筛选，玩家下单不会影响市场价格。
- 历史模式直接使用已归档的交易日。模拟期的 A 股 2027 年和美股 2027 至 2029 年参考[上交所休市安排](https://www.sse.com.cn/disclosure/dealinstruc/closed/c/c_20261224_10842072.shtml)和[纽约证券交易所日历](https://www.nyse.com/trade/hours-calendars)，更远日期按简化规则估计。

样本经过人工选择，存在幸存者偏差。第三方历史数据可能存在缺漏、过去数据被修订、四舍五入或成交量口径差异。档案没有按当时公布顺序收集全部历史版本。回放结果只供体验，未来情景是随机生成的虚构路径，不用于实际投资。

## 可选的数据重建

普通构建直接使用本目录的压缩档案。只有准备重新整理行情时，才需要从公开数据源下载较大的中间文件。命令在 `market_sim` 下运行。

```sh
python -m pip install -r tools/requirements.txt
python tools/fetch.py
python tools/prepare.py
npm run build
npm test
npm run test:browser
```

默认缓存位于 `.cache/`，两个 Python 命令也可以指定同一目录作为第一个参数。应使用空目录或只包含当前快照的缓存。下载器利用 Parquet 行组只取选中的美股和 ETF。归档程序检查日期顺序、首尾、正价格和成交量、最高最低价、跨库衔接及公司行为。欧洲央行的完整历史压缩包会更新，程序只截取指定日期。数据源修订和压缩库版本可能影响再次构建的字节内容。

替换行情时同时更新 [inputs.json](../tools/inputs.json)、来源说明、覆盖与抽查测试，并在 [exchange.mjs](../src/exchange.mjs) 中变更 `TAPE_EDITION`，避免用不同数据继续旧局。重放规则改变时也应变更版本。
