// Draw one question per topic. Adjacent attempts share no questions,
// and neither "all true" nor "all false" is ever an answer key.
const topics = [
  [
    'ImageNet',
    [
      [
        true,
        'ImageNet 是一个带有类别标注的大型图像数据集。',
        'ImageNet 收集了大量图片，并用类别标签描述图片内容，可用于训练图像分类器。',
      ],
      [
        false,
        'ImageNet 是一种卷积神经网络，和 ResNet 属于同一类模型。',
        'ImageNet 是数据集。ResNet 才是可以在这个数据集上训练的网络。',
      ],
      [
        true,
        '在经典的 ImageNet 千类分类任务中，模型需要从 1,000 个类别中预测图片的类别。',
        '常用的 ILSVRC 2012 图像分类任务选取了 1,000 类。完整的 ImageNet 还有更多类别。',
      ],
      [
        false,
        '在 ImageNet 分类中，只要正确类别排进了前五名，Top-1 就算答对。',
        'Top-1 要求第一名就是正确类别。前五名里有正确类别是 Top-5 的判定标准。',
      ],
      [
        true,
        '同一份 ImageNet 数据可以用来训练 CNN，也可以用来训练视觉 Transformer。',
        '数据集提供图片和标签，并不限定模型的网络结构。',
      ],
      [
        false,
        '把 ImageNet 验证集也用于训练后，仍能用它公平评估模型对新图片的表现。',
        '训练见过的图片不能再代表未见数据。应把评估数据和训练样本分开。',
      ],
    ],
  ],
  [
    'CNN',
    [
      [
        true,
        '在标准卷积层里，同一个卷积核会在图像的不同位置共享权重。',
        '同一组权重滑过不同位置，因此能在不同地方检测相似的局部特征。',
      ],
      [
        false,
        '一个 3 × 3 的卷积核，每次只查看一个像素位置。',
        '普通 3 × 3 卷积在每个输入通道上覆盖九个空间位置。',
      ],
      [
        true,
        '卷积网络的浅层可以学会检测边缘和纹理。',
        '浅层卷积能提取局部特征，深层再把它们组合成更复杂的形状。',
      ],
      [
        false,
        '给 CNN 增加卷积层，一定会让它在测试集上的准确率提高。',
        '网络加深也可能遇到优化困难或过拟合。测试准确率没有必然的提升。',
      ],
      [
        true,
        'ResNet 的典型残差块会把分支输出与捷径分支的输出相加。',
        '维度相同时可写成 F(x) + x。捷径让信息能够跨层传递。',
      ],
      [false, '最大池化会计算窗口中所有数值的平均值。', '最大池化取窗口内的最大值。计算平均值的是平均池化。'],
    ],
  ],
  [
    'Transformer',
    [
      [
        true,
        '自注意力可以让相距很远的两个图像块交换信息。',
        '在全局自注意力中，一个图像块可以按相关程度汇总其他图像块的信息。',
      ],
      [
        false,
        'Transformer 只能处理文字，不能用于图像分类。',
        'Vision Transformer（ViT）把图像切成小块并编码为序列，就能用于图像分类。',
      ],
      [
        true,
        '标准的 Vision Transformer 会先把输入图像切成多个小块。',
        '每个小块被映射成一个向量，再和位置信息一起送入 Transformer。',
      ],
      [
        false,
        '标准 Transformer 的核心模块中没有注意力机制。',
        '多头注意力是 Transformer 的核心模块之一，能建立序列元素之间的联系。',
      ],
      [
        true,
        '位置编码能为 Transformer 提供序列中元素的位置信息。',
        '例如，ViT 可以用位置向量标记每个图像块原来所在的位置。',
      ],
      [
        false,
        '在自注意力里，每个元素对其他所有元素的关注权重必须完全相同。',
        '注意力会根据相关程度分配权重，因此不同元素受到的关注可以不同。',
      ],
    ],
  ],
]
export const passMark = 2
export class Exam {
  constructor(previous, random = Math.random) {
    const key = 1 + Math.floor(random() * 6)
    this.paper = topics.map(([topic, bank], i) => {
      const choices = bank.filter(
        ([truth, text]) => truth === Boolean(key & (1 << i)) && text !== previous?.paper[i].text
      )
      const [truth, text, why] = choices[Math.floor(random() * choices.length)]
      return { topic, text, why, truth, answer: null }
    })
    this.index = 0
  }
  get question() {
    return this.paper[this.index]
  }
  get finished() {
    return this.index === this.paper.length
  }
  get score() {
    return this.paper.filter((q) => q.answer === q.truth).length
  }
  get passed() {
    return this.finished && this.score >= passMark
  }
  answer(value) {
    if (typeof value !== 'boolean' || this.finished || this.question.answer !== null) return false
    this.question.answer = value
    return true
  }
  next() {
    if (this.finished || this.question.answer === null) return false
    this.index++
    return true
  }
}
