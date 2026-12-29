// A fictional retelling. Only the player's own progress unlocks a discovery.
export const chapters = [
  {
    title: 'CNN 新手',
    idea: 0,
    exp: 0,
    story: '你连卷积核是什么都不知道，却想让电脑学会认猫。打开第一篇论文吧。',
    theory: '我想让电脑认出橘子。第一件事，弄清楚什么叫卷积。',
    test: '先分清训练集和验证集，再让程序读进第一批图片。',
    tasks: ['学卷积', '试跑代码'],
    name: '我的第一本 CNN 笔记',
  },
  {
    title: '学会卷积',
    idea: 15,
    exp: 0,
    story: '小窗口在图片上滑动，猫耳朵的边缘一点点显现出来。原来这就是卷积！',
    theory: '同一组卷积核在不同位置寻找局部图案，堆叠多层可以组合出更复杂的特征。',
    test: '先从一小批 ImageNet 图片开始。能不能让网络记住这几张图片？',
    tasks: ['学 CNN', '搭小网络'],
    name: '用卷积网络做图像分类',
  },
  {
    title: '第一版 CNN',
    idea: 22,
    exp: 12,
    story: '第一版 CNN 跑通了，橘子终于被认成猫。现在试试叠更多层？',
    theory: '用卷积层提取特征，最后预测类别。直觉上，加深网络也许能认出更难的图片。',
    test: '记下浅层 CNN 的训练误差和验证准确率，作为后续比较的起点。',
    tasks: ['读文献', '加深网络'],
    name: '网络越深，分类越准吗？',
  },
  {
    title: '发现退化',
    idea: 30,
    exp: 26,
    story: '奇怪，层数翻倍，连训练误差都更高了。这个现象不能只用过拟合解释。',
    theory: '如果新加的层能原样传递输入，深网至少可以表示浅网的解。为什么训练时反而找不到它？',
    test: '控制训练条件，对比普通的 18 层和 34 层 CNN。更深的一组训练误差反而更高。',
    tasks: ['分析退化', '复现实验'],
    name: '加深 CNN 后的退化现象',
  },
  {
    title: '想到捷径',
    idea: 43,
    exp: 38,
    story: '如果不逼新层学会复制输入呢？绕过卷积层，把原来的 x 直接加回来试试！',
    theory: '令卷积层学习目标变换与输入的差 F(x) = H(x) − x。再用一条捷径把 x 加回来。',
    test: '在输入输出形状相同的两层卷积外接一条恒等捷径，比较有无捷径时的训练表现。',
    tasks: ['推导残差', '验证捷径'],
    name: '让卷积层只学需要改变的部分',
  },
  {
    title: '残差模块',
    idea: 54,
    exp: 51,
    story: '捷径奏效了！当卷积分支学到接近零的修正，输入就能被保留。把这种模块堆起来吧。',
    theory: '把两层卷积和一条捷径组成一个残差模块，核心计算是 F(x) + x。分辨率或通道数变化时先对齐维度。',
    test: '在相同深度下关闭捷径做消融。加入捷径后，深层网络的训练误差降了下来。',
    tasks: ['改进模块', '堆叠模块'],
    name: '用残差模块训练更深的 CNN',
  },
  {
    title: '发明 ResNet',
    idea: 65,
    exp: 65,
    story: '一摞残差模块在 ImageNet 上跑通了！你给它起名 Residual Network，简称 ResNet。',
    theory:
      'ResNet 通过捷径连接堆叠残差模块。本文以两层卷积为例，模块先求 F(x) + x，再做激活。需要时用投影对齐维度。',
    test: '在 ImageNet 上对比 18 层和 34 层的普通 CNN 与 ResNet。捷径缓解了这组实验中的退化，验证准确率也得到改善。',
    tasks: ['完善方法', '补消融'],
    name: 'ResNet · 用深度残差学习做图像分类',
  },
]
export const FINAL = chapters.length - 1
export function rank(stats) {
  let i = 0
  for (const { idea, exp } of chapters.slice(1)) {
    if (stats.idea < idea || stats.exp < exp) break
    i++
  }
  return i
}
export function nextGoal(stats) {
  const next = chapters[rank(stats) + 1]
  if (!next) return 'ResNet 已诞生。别忘了写完论文，再补一组消融。'
  const need = []
  if (stats.idea < next.idea) need.push('创新 ' + next.idea)
  if (stats.exp < next.exp) need.push('实验 ' + next.exp)
  return '下一步需要' + need.join('、') + '。'
}
export function contribution(stats) {
  return chapters[rank(stats)]
}
export function markDiscovery(s, before, entry) {
  const now = rank(s.stats)
  if (now > before) {
    entry.firstDiscovery = before + 1
    entry.discovery = now
    s.highlight = before + 1
  }
}
export function researchLine(level, index, count) {
  if (index === 0 || index === 1) {
    const topics = [
      [
        [
          '你把 3 × 3 的格子画在纸上，在猫耳朵上滑了一遍。',
          '卷积核在各处共享参数。你在这句话下面画了两道线。',
        ],
        [
          '第一批图片读进来了，猫的耳朵是绿色的。原来通道顺序反了。',
          '修好数据加载器。现在至少能看懂输入张量的形状了。',
        ],
      ],
      [
        ['学完激活函数，突然明白为什么一叠线性层不够。', '读了一章反向传播，笔记上全是向左的箭头。'],
        ['写好卷积、激活、池化和分类头。第一批预测还不如猜。', '调小学习率，损失曲线终于开始往下走了。'],
      ],
      [
        [
          '如果一层能找到边缘，很多层会不会看出一整只猫？',
          '你记下了一个简单的问题。多加几层，效果就一定更好吗？',
        ],
        ['把浅层 CNN 加深。打印出来的网络结构占了三屏。', '用同样的数据再跑一组。深网的训练曲线有点不对劲。'],
      ],
      [
        [
          '验证集变差可能是过拟合，可这次连训练集也没学好。',
          '假如多出来的层什么都不改，深网应该能模仿浅网。',
        ],
        ['重新核对学习率和增强策略，两组训练曲线还是分开了。', '换了随机种子，更深的普通网络仍然更难训练。'],
      ],
      [
        ['目标是 H(x)，已知输入是 x。要不要只学两者的差？', '纸上的箭头绕过两层卷积，终点画了个小加号。'],
        [
          '在两个同尺寸张量之间加上捷径。两个分支终于能相加了。',
          '打开捷径后，训练误差开始下降。先别急，再复现一次。',
        ],
      ],
      [
        [
          '通道数变化时没法直接加。你画了一个 1 × 1 投影。',
          '给重复出现的捷径和卷积分支起了个名字，叫残差模块。',
        ],
        [
          '把模块一层层堆起来训练。日志这回没有卡在最初的误差上。',
          '关闭捷径重跑一次。终于看清了这个加号的作用。',
        ],
      ],
      [
        ['把残差函数和目标映射分别标在方法图上，逻辑更顺了。', '把恒等捷径与投影捷径的区别写进笔记。'],
        ['补了一组同深度消融，专门验证捷径的贡献。', '给 ResNet 统计了参数量和推理开销，表格又宽了一列。'],
      ],
    ]
    if (count < 2) return topics[level][index][count]
  }
  return null
}
