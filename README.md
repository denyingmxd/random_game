# Random Game · 游戏厅

**[打开游戏厅 ↗](https://denyingmxd.github.io/random_game/)**　免费网页游戏合集，含模拟炒股、CVPR 科研模拟器、武汉 3D 漫游、四款动作游戏和澳门互动夜景。点作品名直接体验，无需注册，也可以下载单个 HTML 离线玩。

| 游戏 | 玩法 | 项目目录 |
| --- | --- | --- |
| [时光交易所](https://denyingmxd.github.io/random_game/market_sim/) | 自选日期回放真实历史行情，或从今天模拟未来。A 股、美股、加密货币共用一笔本金 | [market_sim](./market_sim/) |
| [澳门夜景 · 海上花火](https://denyingmxd.github.io/random_game/macau_nightime/) | 在老街和路氹间自由飞行，或看[穿城](https://denyingmxd.github.io/random_game/macau_nightime/macau-crossing.mp4)和[环绕](https://denyingmxd.github.io/random_game/macau_nightime/macau-night.mp4)视频 | [macau_nightime](./macau_nightime/) |
| [武汉漫游](https://denyingmxd.github.io/random_game/武汉漫游/) | 武大到黄鹤楼，或去南湖泛舟 | [武汉漫游](./武汉漫游/) |
| [泡泡大作战](https://denyingmxd.github.io/random_game/bubble_shoot/) | 五张地图，每张五关，可切换视角 | [bubble_shoot](./bubble_shoot/) |
| [截稿前夜](https://denyingmxd.github.io/random_game/cvpr_lab/) | 做实验、管经费，挑战 50 天投稿 CVPR | [cvpr_lab](./cvpr_lab/) |
| [果园守卫战](https://denyingmxd.github.io/random_game/2D割草/) | 战士、射手、法师任选，自动攻击，20 关 | [2D割草](./2D割草/) |
| [湾区夜巡](https://denyingmxd.github.io/random_game/baoan_shoot/) | 在宝安中心和港中深探索、驾驶与作战 | [baoan_shoot](./baoan_shoot/) |
| [雷电 · 破晓航线](https://denyingmxd.github.io/random_game/雷电/) | 选择战机，穿过五关弹幕，击败空中首领 | [雷电](./雷电/) |

[留言板](https://denyingmxd.github.io/random_game/#guestbook)可以直接写，昵称可留空。留言由 [FeedPulse](https://feed-pulse.com/free-comments-widget) 保存并公开展示。请勿留下个人隐私。

在大厅点「分享」，可以发送整个游戏厅或任一作品的链接。也可点[请我喝杯咖啡](https://denyingmxd.github.io/random_game/#support)自愿支持。所有作品均可免费体验。

## 离线玩

- 只想玩一款，在[游戏厅](https://denyingmxd.github.io/random_game/)点对应封面上的下载按钮，用 Chrome 打开下载的 HTML。每个作品都能单独运行。澳门夜景的两段 MP4 是另外提供的成片，运行 3D 场景无需下载视频。
- 想保留全部游戏，点本仓库的 **Code → Download ZIP**，解压后打开根目录的 `index.html`。也能直接打开某个游戏目录里的 `index.html`。
- 进度由浏览器在本机保存。换设备、清除站点数据或从网页版切到本地文件时，进度可能不会跟随。

## 访问统计

[查看近 30 天统计](https://librecounter.org/denyingmxd.github.io/show?days=30)。网页版使用 [LibreCounter](https://librecounter.org/) 记录页面打开次数、来源类别、设备和大致国家或地区。汇总数据公开，站长看不到访客的原始 IP。离线打开不计数，网页版可在大厅底部「统计与隐私」中关闭统计。

在 Windows 上双击根目录的 `查看访问统计.cmd`，可按今天、近 7 天、近 30 天查看中文报表。需要 Node.js 22 或更新版本。没有 Node.js 时打开在线统计页。也可在仓库根目录运行 `node stats/report.mjs`，再打开本机生成的 `stats/latest.html`。每次运行都会刷新数据，生成的报表不会提交到 Git。

每天首访数根据浏览器保存的上次访问日期估算，以 UTC 为准。多日数据是每天首访数之和。同一人换设备或清除数据后可能会重复计算，屏蔽统计也会导致漏计。页面浏览量包含大厅和作品，作品打开次数不含大厅。视频直链没有计数。

## 开发

每个游戏独立构建。在对应目录安装 Node.js 依赖后执行 `npm run build` 生成单文件，`npm test` 运行该游戏的基础测试。直接游玩无需安装依赖。 在根目录运行 `node stats/check.mjs` 可离线检查统计逻辑与报表。

### 搜索与站点地图

网页版用目录地址作为每个作品的主网址，离线版直接打开同目录的 `index.html`。新增作品时，在源模板中填写标题、摘要和玩法说明，更新大厅入口和 [sitemap.xml](./sitemap.xml)。仅在页面内容实质变化时更新该页的 `lastmod`。打包后在仓库根目录运行 `node tools/check-search.mjs`，离线核对主网址、玩法文字、封面、结构化数据和下载链接。

[games-sitemap.txt](./games-sitemap.txt) 只列出作品页，方便在 Google Search Console 里单独查看作品的收录情况。新增或调整作品时，请同步更新这份清单，每行一个完整的目录网址。上面的检查脚本会对照 XML 地图和游戏大厅核对两份清单。

根目录下文件名为 32 位十六进制字符串的 `.txt` 是 [IndexNow 公开验证文件](https://www.indexnow.org/documentation)。它只用于本站的 `/random_game/` 路径。游戏和检查脚本都不会自动提交网址。

[时光交易所的行情来源与模拟规则](./market_sim/data/README.md) · [武汉漫游的地图数据与署名](./武汉漫游/README.md) · [还原范围和精度说明](./武汉漫游/地图核对.md)。第三方库、字体及数据保留各自的授权说明。
