# Random Game · 游戏厅

**[打开游戏厅 ↗](https://denyingmxd.github.io/random_game/)**　六个独立的单人游戏。点游戏名直接玩，推荐使用电脑 Chrome。

| 游戏 | 玩法 | 项目目录 |
| --- | --- | --- |
| [武汉漫游](https://denyingmxd.github.io/random_game/武汉漫游/) | 武大到黄鹤楼，或去南湖泛舟 | [武汉漫游](./武汉漫游/) |
| [泡泡大作战](https://denyingmxd.github.io/random_game/bubble_shoot/) | 五张地图，每张五关，可切换视角 | [bubble_shoot](./bubble_shoot/) |
| [截稿前夜](https://denyingmxd.github.io/random_game/cvpr_lab/) | 做实验、管经费，挑战 50 天投稿 CVPR | [cvpr_lab](./cvpr_lab/) |
| [果园守卫战](https://denyingmxd.github.io/random_game/2D割草/) | 战士、射手、法师任选，自动攻击，20 关 | [2D割草](./2D割草/) |
| [湾区夜巡](https://denyingmxd.github.io/random_game/baoan_shoot/) | 在宝安中心和港中深探索、驾驶与作战 | [baoan_shoot](./baoan_shoot/) |
| [雷电 · 破晓航线](https://denyingmxd.github.io/random_game/雷电/) | 选择战机，穿过五关弹幕，击败空中首领 | [雷电](./雷电/) |

在大厅点「分享」，可以发送整个游戏厅或任一游戏的链接。也可以点[请我喝杯咖啡](https://denyingmxd.github.io/random_game/#support)自愿支持这个项目。所有游戏均可免费游玩。

## 离线玩

- 只想玩一款，在[游戏厅](https://denyingmxd.github.io/random_game/)点对应封面上的下载按钮，用 Chrome 打开下载的 HTML。每款游戏的代码、画面和声音都包含在自己的文件里。
- 想保留全部游戏，点本仓库的 **Code → Download ZIP**，解压后打开根目录的 `index.html`。也能直接打开某个游戏目录里的 `index.html`。
- 进度由浏览器在本机保存。换设备、清除站点数据或从网页版切到本地文件时，进度可能不会跟随。

## 开发

每个游戏独立构建。在对应目录安装 Node.js 依赖后执行 `npm run build` 生成单文件，`npm test` 运行该游戏的基础测试。直接游玩无需安装依赖。

[武汉漫游的地图数据与署名](./武汉漫游/README.md) · [还原范围和精度说明](./武汉漫游/地图核对.md)。第三方库、字体及数据保留各自的授权说明。
