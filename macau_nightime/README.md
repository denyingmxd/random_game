# 澳门夜景 · 海上花火

[进入互动夜景](https://denyingmxd.github.io/random_game/macau_nightime/) · [从老街出发](https://denyingmxd.github.io/random_game/macau_nightime/?journey=1) · [32 秒穿城视频](https://denyingmxd.github.io/random_game/macau_nightime/macau-crossing.mp4) · [12 秒环绕视频](https://denyingmxd.github.io/random_game/macau_nightime/macau-night.mp4)

![跨海大桥、灯火和海面上空的烟花](./cover.png)

点「一镜到底」从半岛老街出发，穿过骑楼和夜市，回望大三巴，再跟着车流驶上跨海大桥，最后俯瞰路氹的铁塔、喷泉与 8 字摩天轮。两段视频均为无声版本。

## 操作

| 按键或手势 | 作用 |
| --- | --- |
| J | 开始或重播一镜到底 |
| 1–5 | 依次查看大三巴、新葡京、旅游塔、路氹、老街与内港 |
| 拖动、滚轮、右键拖动 | 旋转、缩放、平移。触屏可双指缩放和平移 |
| F | 切换自由漫游。拖动转头，WASD 移动，Q/E 升降，Shift 加速 |
| 空格、R、Home | 暂停或继续、恢复自动环绕、从头播放 |

支持 WebGL 2 的 Chrome 可直接打开 `index.html`，单文件已包含 Three.js，手机推荐横屏。这个微缩场景为了构图调整了地标位置、比例和桥形。建筑没有室内和碰撞体，车辆、行人与船只沿预设路径移动。

## 重新构建

使用 Node.js 20 或更新版本，在本目录运行以下命令。

```sh
npm ci
npm run build
npm test
```

`macau-night.html` 是可编辑的源码，直接打开源码时会从 jsDelivr 加载 Three.js。构建脚本将锁定版本的 [Three.js](https://github.com/mrdoob/three.js) 和 MIT 许可嵌入 `index.html`，检查脚本核对输出与两段成片。

原始视频导出脚本需要 Chrome、FFmpeg 和本地依赖。`node crossing.cjs film` 渲染长镜头，`node capture.cjs film` 渲染环绕，都会覆盖相应的同名 MP4。原视频设置为渲染宽度环境变量 `W=3072`，输出 1024 × 512、30 fps 的 H.264。
