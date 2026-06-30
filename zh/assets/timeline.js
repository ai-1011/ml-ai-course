/* ============================================================
   AI 七十年 — 无限画布时间轴
   交互：拖拽平移 · 滚轮缩放（以光标为中心）· 点击节点看详解
        图例开关泳道 · 时代快速跳转 · 触屏单指拖/双指缩放
   ============================================================ */

const TL_CATEGORIES = [
  { key: '符号主义与早期 AI', color: '#9aa3b5' },
  { key: '经典机器学习',     color: '#f0b94d' },
  { key: '神经网络与深度学习', color: '#b8f04d' },
  { key: 'NLP 与大语言模型',  color: '#c792ea' },
  { key: '强化学习',         color: '#ef7b6d' },
  { key: '生成模型',         color: '#64b5f6' },
  { key: '智能体 Agent',     color: '#6fd7c8' },
];

/* y: 年份（可带小数微调横向位置）, c: 泳道, i: 重要度1-3, t: 标题, d: 详解 */
const TL_EVENTS = [
  // —— 符号主义与早期 AI ——
  { y: 1943, c: 0, i: 3, t: 'McCulloch-Pitts 神经元', d: '神经生理学家 McCulloch 与逻辑学家 Pitts 提出第一个神经元数学模型：输入加权求和后过阈值输出 0/1。证明了这种单元的网络可以计算任何逻辑函数——「神经元=计算单元」的思想由此开始，今天每个深度网络的神经元仍是它的直系后代（只是阈值换成了可导的激活函数）。' },
  { y: 1948, c: 0, i: 2, t: '香农信息论', d: '香农《通信的数学理论》创立信息论：用比特度量信息、用熵度量不确定性。少有人知的是，论文里香农亲手构造了按条件概率逐字母/逐词生成文本的 n-gram 模型——历史上第一个语言模型。「预测下一个符号」与「压缩」的等价性（第 7 章 LLM 压缩视角的源头）在这篇论文里已经写明，比 GPT 早了 70 年。' },
  { y: 1950, c: 0, i: 3, t: '图灵测试', d: '图灵在论文《Computing Machinery and Intelligence》中绕开「机器能否思考」的哲学泥潭，提出可操作的判据：若人类审讯者无法通过对话区分机器与人，则机器通过测试。2024 年后的前沿 LLM 在限定时长的图灵测试中已能稳定骗过多数人类评委。' },
  { y: 1956, c: 0, i: 3, t: '达特茅斯会议', d: 'McCarthy、Minsky、Shannon 等人在达特茅斯学院组织夏季研讨会，「Artificial Intelligence」一词正式诞生。提案书乐观地写道：「学习的每个方面……原则上都可以被精确描述，从而让机器模拟。」这场会议标志着 AI 作为独立学科的成立。' },
  { y: 1966, c: 0, i: 2, t: 'ELIZA 聊天程序', d: 'MIT 的 Weizenbaum 用模式匹配+模板替换写出第一个聊天机器人，扮演心理治疗师。它毫无理解能力，却让许多用户产生情感依赖——「ELIZA 效应」（人类倾向于高估对话系统的智能）至今仍是讨论 LLM 时的重要概念。' },
  { y: 1972, c: 0, i: 1, t: 'Prolog 语言', d: '基于一阶逻辑的编程语言，符号主义 AI 的代表工具：知识表示为事实与规则，推理交给统一的归结引擎。它代表了与「从数据学习」完全相反的路线：智能=逻辑推理。' },
  { y: 1980, c: 0, i: 2, t: '专家系统商业化', d: 'DEC 部署专家系统 XCON 配置计算机订单，每年节省千万美元，引爆 80 年代专家系统产业。本质是「if-then 规则库+推理机」。但规则靠人类专家手写，维护成本爆炸、无法处理规则之外的情形——这个根本缺陷直接导致了第二次 AI 寒冬，也反向论证了「从数据自动学习」的必要性。' },
  { y: 1997.0, c: 0, i: 2, t: '深蓝战胜卡斯帕罗夫', d: 'IBM 深蓝以 3.5:2.5 击败国际象棋世界冠军。注意：深蓝靠的是符号主义路线的暴力搜索（每秒 2 亿局面）+人工评估函数，没有任何学习。对比 19 年后靠自我对弈学习的 AlphaGo，两条路线的分野一目了然。' },

  // —— 经典机器学习 ——
  { y: 1959, c: 1, i: 2, t: 'Samuel 跳棋与「机器学习」一词', d: 'IBM 的 Arthur Samuel 写出能通过自我对弈不断变强的跳棋程序，并创造了「Machine Learning」这个词，定义为「不经显式编程而让计算机获得能力的研究领域」。它同时也是强化学习思想的最早雏形。' },
  { y: 1984, c: 1, i: 1, t: 'CART 决策树', d: 'Breiman 等人的《Classification and Regression Trees》系统化了决策树方法：用基尼不纯度/平方误差递归选择最优切分。可解释性极强，是后来随机森林与梯度提升的基石（第 2 章详讲）。' },
  { y: 1995, c: 1, i: 3, t: '支持向量机 SVM', d: 'Cortes 与 Vapnik 提出软间隔 SVM：最大化分类间隔等价于一个凸二次规划，配合核技巧可在无限维特征空间中工作而无需显式计算坐标。理论优美（统计学习理论/VC 维）、小数据表现强悍，统治了 1995-2012 年的机器学习。' },
  { y: 1997.6, c: 1, i: 1, t: 'AdaBoost', d: 'Freund & Schapire 证明：把一堆只比乱猜好一点的「弱学习器」按错误率加权组合，可以提升成任意强的学习器。Boosting 思想后来演化为梯度提升（GBDT/XGBoost），至今仍是表格数据之王。' },
  { y: 2001, c: 1, i: 2, t: '随机森林', d: 'Breiman 提出随机森林：Bagging（自助采样）+ 每次分裂只考虑随机特征子集，让几百棵互相去相关的决策树投票。几乎不用调参、不易过拟合，是「拿到数据先跑一个」的经典基线。' },
  { y: 2014.0, c: 1, i: 2, t: 'XGBoost', d: '陈天奇发布的梯度提升实现：二阶泰勒展开优化目标、正则化叶子权重、直方图加速与稀疏感知。横扫 Kaggle 竞赛多年，证明了在中小规模表格数据上树模型仍然吊打神经网络——这个结论 2026 年依然基本成立。' },

  // —— 神经网络与深度学习 ——
  { y: 1957, c: 2, i: 3, t: '感知机 Perceptron', d: 'Rosenblatt 提出感知机：第一个能从数据中「学习」权重的神经元模型，更新规则 w ← w + η(y-ŷ)x 正是你在第 1 章学的梯度更新的雏形。媒体狂热报道「能走路、说话、有意识的电子脑」——AI 第一次过度承诺。' },
  { y: 1969, c: 2, i: 2, t: '《Perceptrons》一书', d: 'Minsky 与 Papert 严格证明单层感知机连 XOR 都学不会（线性不可分），并悲观评估多层网络的训练前景。这本书抽干了神经网络研究的经费，连接主义进入十余年冰期——尽管解药（多层+反向传播）后来证明一直就在那里。' },
  { y: 1982, c: 2, i: 2, t: 'Hopfield 网络', d: '物理学家 Hopfield 用能量函数视角分析循环神经网络，证明其会收敛到能量极小点，可用作联想记忆。它把统计物理的工具引入神经网络研究，吸引大批物理学家入场。Hopfield 因此与 Hinton 分享 2024 年诺贝尔物理学奖。' },
  { y: 1986, c: 2, i: 3, t: '反向传播', d: 'Rumelhart、Hinton、Williams 在 Nature 发文，让反向传播（链式法则在分层网络上的高效实现，第 3 章完整推导）广为人知，多层网络从此可训练，直接回应了 1969 年的 XOR 批判。至今所有深度学习框架的 autograd 仍是这套算法。' },
  { y: 1989, c: 2, i: 3, t: '卷积神经网络 CNN', d: 'LeCun 在贝尔实验室用反向传播训练卷积网络识别手写邮编。卷积层把「平移不变性」直接编码进架构（归纳偏置），参数比全连接少几个数量级。其后续 LeNet-5 被美国银行用于支票识别——深度学习最早的大规模商用。' },
  { y: 1997.3, c: 2, i: 3, t: 'LSTM', d: 'Hochreiter 与 Schmidhuber 提出长短期记忆网络：用输入门/遗忘门/输出门控制的「细胞状态」让梯度可以跨数百时间步流动，缓解 RNN 的梯度消失（第 5 章推导）。在 Transformer 出现前，它统治了语音识别与机器翻译二十年。' },
  { y: 2006, c: 2, i: 2, t: '深度学习复兴', d: 'Hinton 提出用受限玻尔兹曼机逐层无监督预训练来初始化深层网络，并把这门手艺重新命名为「Deep Learning」。虽然逐层预训练技术本身很快被淘汰（ReLU+更好的初始化就够了），但它重新点燃了社区对深层网络的信心。' },
  { y: 2007, c: 2, i: 1, t: 'CUDA 发布', d: 'NVIDIA 把游戏显卡开放为通用并行计算设备。神经网络的核心运算（矩阵乘）恰好是 GPU 最擅长的形状——这场看似与 AI 无关的发布，补齐了「算法×数据×算力」三要素的最后一块。2012 年 AlexNet 用两块游戏卡训练夺冠后，NVIDIA 的命运从游戏公司改写为 AI 算力公司。' },
  { y: 2009, c: 2, i: 3, t: 'ImageNet 数据集', d: '李飞飞团队发布 1400 万张标注图像、2.2 万类别的数据集，并自 2010 年起举办 ILSVRC 竞赛。它证明了一个反共识判断：制约 AI 的不是算法而是数据规模。没有 ImageNet 就没有 2012 年的引爆点。' },
  { y: 2012, c: 2, i: 3, t: 'AlexNet 时刻', d: 'Hinton 的学生 Krizhevsky 用两块 GTX 580 训练的 8 层 CNN 在 ImageNet 上把错误率从 26% 砍到 15.3%，断崖式领先第二名。深度学习革命的奇点：算法（ReLU、Dropout）×数据（ImageNet）×算力（GPU/CUDA）三要素首次齐备。' },
  { y: 2014.8, c: 2, i: 2, t: 'Adam 优化器', d: 'Kingma & Ba 把动量（一阶矩）与自适应学习率（二阶矩）结合并加偏差修正。对超参数不敏感、开箱即用，至今（含其改进版 AdamW）仍是训练 LLM 的默认优化器。第 3 章逐项推导。' },
  { y: 2015.2, c: 2, i: 2, t: 'Batch Normalization', d: '对每个 mini-batch 的激活做标准化再缩放平移。它让损失面更平滑、允许大学习率、自带正则效果，使训练 50+ 层的网络成为日常。后续变体 LayerNorm/RMSNorm 是 Transformer 的标配组件。' },
  { y: 2015.9, c: 2, i: 3, t: 'ResNet 残差网络', d: '何恺明等人提出残差连接：让每层学习「修正量」F(x) 而非完整映射，恒等捷径给梯度开了高速公路，152 层网络一举夺冠 ImageNet。残差连接从此成为几乎所有深层架构（包括 Transformer）的必备结构。' },
  { y: 2016.7, c: 2, i: 2, t: 'PyTorch 发布', d: 'Facebook 开源动态图框架 PyTorch：define-by-run、原生 Python 调试体验，迅速赢得研究社区（此前 TensorFlow 1.x 的静态图写起来像受刑）。框架之争的胜负深刻影响了其后十年研究的迭代速度。' },
  { y: 2020.9, c: 2, i: 3, t: 'AlphaFold 2', d: 'DeepMind 用注意力架构把蛋白质结构预测做到接近实验精度，终结生物学 50 年悬案。深度学习第一次以「解决重大科学问题」的方式自证价值，Hassabis 与 Jumper 获 2024 年诺贝尔化学奖。' },
  { y: 2024.8, c: 2, i: 2, t: '诺贝尔奖之年', d: '物理学奖授予 Hopfield 与 Hinton（神经网络奠基），化学奖授予 AlphaFold 团队。学术建制以最高规格承认：深度学习已是基础科学的一部分。Hinton 领奖时的发言主题却是 AI 风险——耐人寻味的注脚。' },

  // —— NLP 与大语言模型 ——
  { y: 2013.0, c: 3, i: 2, t: 'word2vec 词向量', d: 'Mikolov 用「预测上下文」的浅层网络把词映射为稠密向量，著名的 king − man + woman ≈ queen 显示语义关系被编码为向量运算。「分布式表示」从此成为 NLP 的通用语言，也是第 10 章 Embedding 检索的源头。' },
  { y: 2014.6, c: 3, i: 2, t: 'Seq2Seq', d: 'Sutskever 等人用「编码器 LSTM 压缩输入序列 → 解码器 LSTM 生成输出序列」做机器翻译。瓶颈很明显：整句话被压进一个固定长度向量。这个瓶颈直接催生了注意力机制。' },
  { y: 2015.5, c: 3, i: 2, t: '注意力机制', d: 'Bahdanau 等人让解码器在生成每个词时「回头看」输入序列的所有位置并加权取用——固定向量瓶颈被打破。这是 Transformer 的思想火种：既然注意力这么好用，能不能只要注意力？（第 5 章推导）' },
  { y: 2017.5, c: 3, i: 3, t: 'Transformer', d: 'Google 八人组的《Attention Is All You Need》扔掉所有循环与卷积，只用自注意力+前馈层。训练可完全并行、长程依赖一步直达，scaling 性质极佳。2026 年回看：GPT、Claude、Gemini、扩散模型骨干、AlphaFold……全是它的子孙。本课程第 6 章逐行推导并从零实现。' },
  { y: 2018.4, c: 3, i: 2, t: 'GPT-1：生成式预训练', d: 'OpenAI 提出「先在海量无标签文本上做下一词预测预训练，再在下游任务微调」。1.17 亿参数不大，但路线意义重大：监督数据不再是瓶颈，互联网本身就是训练集。' },
  { y: 2018.8, c: 3, i: 3, t: 'BERT', d: 'Google 用双向 Transformer + 完形填空目标（MLM）预训练，在 11 项 NLP 任务上刷榜。其后三年「BERT+微调」是 NLP 工业界的标准范式，直到被「一个大模型+提示词」的 GPT 范式取代。' },
  { y: 2020.3, c: 3, i: 3, t: 'GPT-3 与上下文学习', d: '1750 亿参数（比 GPT-2 大 100 倍）带来质变：不更新任何权重，仅靠提示词里给几个示例就能完成新任务（in-context learning）。「规模本身会涌现新能力」从猜想变为观测事实，全球军备竞赛由此开始。' },
  { y: 2020.0, c: 3, i: 2, t: 'Scaling Laws', d: 'Kaplan 等人发现：损失随参数量、数据量、算力的幂律平滑下降，跨越七个数量级成立。AI 第一次有了可外推的「工程学定律」——投入多少算力能买到多少智能变得可预测，直接改变了投资逻辑。第 7 章含 Chinchilla 修正的完整推导。' },
  { y: 2022.2, c: 3, i: 3, t: 'InstructGPT / RLHF', d: 'OpenAI 用「SFT → 训练奖励模型 → PPO 强化学习」三步把 GPT-3 从「续写机器」调教成「听指令的助手」。对齐技术从论文变成产品的关键一步，第 8 章逐步推导整条管线。' },
  { y: 2022.9, c: 3, i: 3, t: 'ChatGPT', d: '2022 年 11 月 30 日上线，5 天 100 万用户、2 个月 1 亿月活，史上最快消费产品。技术上只是 GPT-3.5+RLHF+聊天界面，但它让全人类第一次亲手摸到大模型，AI 从研究议题变成社会议题。' },
  { y: 2023.2, c: 3, i: 3, t: 'GPT-4 与 LLaMA', d: '3 月 GPT-4 发布：多模态、专业考试达到人类前 10%，技术报告却不再披露架构细节——前沿研究进入闭源时代。同期 Meta 开源 LLaMA 权重，催生出庞大的开源生态（Alpaca、Vicuna、Mistral……），开闭源双轨格局确立。' },
  { y: 2024.7, c: 3, i: 3, t: 'o1：推理模型', d: 'OpenAI o1 用强化学习训练「先思考再回答」的长思维链，数学/编程能力跃升一个档次，并展示了新的 scaling 维度：测试时计算（思考越久越准）。「预训练 scaling 放缓后怎么办」有了第一个答案。' },
  { y: 2025.1, c: 3, i: 3, t: 'DeepSeek-R1', d: '中国团队以极低训练成本复现并开源推理模型，证明纯 RL（GRPO，无需过程监督）就能涌现反思与自我纠错行为。发布当周引发英伟达股价单日暴跌 17%——技术报告影响宏观市场的罕见时刻。开源与闭源的差距被大幅压缩。' },

  // —— 强化学习 ——
  { y: 1992, c: 4, i: 2, t: 'TD-Gammon', d: 'IBM 的 Tesauro 用时序差分学习+神经网络自我对弈训练西洋双陆棋程序，达到顶尖人类水平，还发现了人类未知的新开局策略。「自我对弈+价值函数逼近」的配方在 24 年后的 AlphaGo 身上大放异彩。' },
  { y: 2013.8, c: 4, i: 3, t: 'DQN：深度强化学习', d: 'DeepMind 用 CNN 直接从像素学玩 49 款 Atari 游戏，超过人类测试员水平。经验回放+目标网络两个工程技巧让「深度网络+Q 学习」首次稳定收敛。这篇论文直接促成 Google 6 亿美元收购 DeepMind。' },
  { y: 2016.2, c: 4, i: 3, t: 'AlphaGo', d: '4:1 战胜李世石。蒙特卡洛树搜索+策略/价值网络+自我对弈强化学习。第 37 手「肩冲」被职业棋手形容为「人类一万年也想不到的一手」——机器第一次在公认需要直觉的领域展示创造力。后继者 AlphaZero 不用任何人类棋谱，从零自学 40 天通杀围棋/国象/将棋。' },
  { y: 2017.7, c: 4, i: 2, t: 'PPO 算法', d: 'OpenAI 提出近端策略优化：用裁剪的目标函数限制每次策略更新的步幅，简单、稳定、对超参不敏感。它后来成为 RLHF 的默认算法——你每天用的对话模型背后都有它（第 8 章推导，含其继任者 GRPO）。' },

  // —— 生成模型 ——
  { y: 2013.9, c: 5, i: 2, t: 'VAE 变分自编码器', d: 'Kingma 提出用变分推断训练的生成模型：把数据编码为潜空间中的概率分布，再解码重建。重参数化技巧让采样操作可以反向传播。「潜空间」（本课程网站名字的出处）从此成为生成模型的核心词汇。' },
  { y: 2014.4, c: 5, i: 3, t: 'GAN 生成对抗网络', d: 'Goodfellow 提出让生成器与判别器互相博弈：生成器学造假、判别器学打假，纳什均衡处生成分布等于真实分布。此后五年它是图像生成的王者（StyleGAN 的人脸以假乱真），直到被训练更稳定的扩散模型取代。' },
  { y: 2020.6, c: 5, i: 3, t: 'DDPM 扩散模型', d: 'Ho 等人把「逐步加噪再学习逐步去噪」的扩散过程做到 SOTA 图像质量。训练目标本质上是预测噪声的回归问题，比 GAN 的对抗博弈稳定得多。Stable Diffusion、Midjourney、Sora 全部基于此框架（第 12 章推导）。' },
  { y: 2021.0, c: 5, i: 2, t: 'CLIP', d: 'OpenAI 用 4 亿图文对做对比学习，把图像和文本嵌入同一向量空间。零样本图像分类只需把类别名写成句子比相似度。它是连接视觉与语言的万能胶水：文生图模型的文本编码器、多模态 LLM 的视觉对齐都靠它。' },
  { y: 2022.7, c: 5, i: 3, t: 'Stable Diffusion 开源', d: '在压缩的潜空间（而非像素空间）做扩散，消费级显卡即可运行，且完全开源。文生图能力第一次落入每个人手中，AIGC 产业（与版权争议）同时爆发。' },
  { y: 2024.1, c: 5, i: 2, t: 'Sora 视频生成', d: 'OpenAI 展示分钟级、多镜头、物理大体合理的文生视频，架构是扩散+Transformer（DiT）作用于时空 patch。「视频生成模型是世界模拟器」的提法引发激辩：生成像素=理解物理吗？' },

  // —— 智能体 Agent ——
  { y: 2021.5, c: 6, i: 2, t: 'Codex 与 Copilot', d: 'OpenAI 把 GPT 在 GitHub 代码上继续训练得到 Codex，微软包装成 GitHub Copilot。「AI 写代码」从段子变成日常工具——也是后来 Agentic Coding 的胚胎：先学会写代码，才谈得上自主干活。' },
  { y: 2022.8, c: 6, i: 2, t: 'ReAct 范式', d: '「Reasoning + Acting」：让 LLM 交替输出思考（推理下一步该干嘛）和行动（调用工具、查搜索引擎），用观察结果修正后续推理。这个简单的提示词框架是几乎所有现代 Agent 循环的原型（第 11 章实现）。' },
  { y: 2023.3, c: 6, i: 2, t: 'AutoGPT 与工具调用', d: 'AutoGPT 让 GPT-4 自主拆解目标、循环执行，两周拿下 10 万 GitHub star——虽然实际成功率低得感人，但它点燃了 Agent 叙事。同年 6 月 OpenAI 上线原生 Function Calling，工具调用从提示词黑魔法变成 API 一等公民。' },
  { y: 2024.83, c: 6, i: 2, t: 'Computer Use', d: 'Anthropic 发布让 Claude 直接看屏幕截图、移动鼠标、敲键盘的能力——Agent 不再局限于预定义工具，而是把整个图形界面当作通用工具。可靠性尚不完美，但方向已经清晰：数字世界的一切皆可操作。' },
  { y: 2024.9, c: 6, i: 2, t: 'MCP 协议', d: 'Anthropic 开源 Model Context Protocol：Agent 与外部工具/数据源之间的标准化接口（类比 USB-C）。2025 年被各家广泛采纳，工具生态从「每家一套私有格式」走向互操作。第 11 章带你写一个 MCP server。' },
  { y: 2025.5, c: 6, i: 3, t: 'Agentic Coding 元年', d: 'Claude Code、Cursor 等工具让「描述任务→AI 自主改代码→跑测试→提 PR」成为千万开发者的日常。长时程任务（数小时自主工作）的可靠性大幅提升，软件工程的分工被实质性改写——你现在看的这门课程本身就是一个 Agent 迭代构建的。' },
  { y: 2026.2, c: 6, i: 2, t: '现在：长时程与多智能体', d: '前沿焦点：能连续工作数天的长时程 Agent、多 Agent 协作编排、记忆与上下文工程、可验证奖励的强化学习（RLVR）。时间轴到这里还没有结束——往右拖，空白处属于接下来的你。' },
];

const TL_ERAS = [
  { from: 1974, to: 1980.5, label: '第一次 AI 寒冬', color: 'rgba(100,140,220,0.07)' },
  { from: 1987, to: 1993.5, label: '第二次 AI 寒冬', color: 'rgba(100,140,220,0.07)' },
  { from: 2012, to: 2017.4, label: '深度学习革命', color: 'rgba(184,240,77,0.05)' },
  { from: 2017.4, to: 2022.8, label: 'Transformer 时代', color: 'rgba(199,146,234,0.05)' },
  { from: 2022.8, to: 2027.5, label: 'LLM 与 Agent 时代', color: 'rgba(111,215,200,0.06)' },
];

function initTimeline() {
  const canvas = document.getElementById('tl-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const detail = document.getElementById('tl-detail');
  const DPR = window.devicePixelRatio || 1;

  const LANE_H = 64, TOP = 56, BOTTOM = 34;
  const H = TOP + TL_CATEGORIES.length * LANE_H + BOTTOM;
  let W = 0;
  function size() {
    W = canvas.clientWidth;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  size();

  // 视图状态：pxPerYear 控制缩放，panX 控制平移（无限延伸）
  let pxPerYear = Math.max(6, (W - 60) / (2028 - 1940));
  const fitScale = pxPerYear;
  let panX = 30 + 1940 * pxPerYear; // 使 1940 年落在 x=30
  let hidden = new Set();           // 被图例关闭的泳道
  let hover = null, selected = null;
  let nodePos = [];                 // 每帧记录节点屏幕坐标用于命中检测

  const xOf = year => year * pxPerYear - (panX - 30) - 1940 * fitScale * 0 + 0; // 占位，下面重写
  function yearToX(year) { return year * pxPerYear - panX + 30; }
  function xToYear(x) { return (x - 30 + panX) / pxPerYear; }
  function laneY(c) { return TOP + c * LANE_H + LANE_H / 2; }

  // 初始：平移到使 1940 在左缘
  panX = 1940 * pxPerYear;

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const yearL = xToYear(0), yearR = xToYear(W);

    // 时代色带
    for (const era of TL_ERAS) {
      const x1 = yearToX(era.from), x2 = yearToX(era.to);
      if (x2 < 0 || x1 > W) continue;
      ctx.fillStyle = era.color;
      ctx.fillRect(x1, TOP - 18, x2 - x1, TL_CATEGORIES.length * LANE_H + 18);
      ctx.fillStyle = 'rgba(233,235,223,0.35)';
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(era.label, Math.max(x1 + 6, 6), TOP - 24);
    }

    // 年份网格（密度随缩放自适应；画布向两侧无限延伸）
    let stepY = 10;
    if (pxPerYear > 28) stepY = 5;
    if (pxPerYear > 70) stepY = 2;
    if (pxPerYear > 140) stepY = 1;
    const startYear = Math.floor(yearL / stepY) * stepY;
    ctx.font = '400 10.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (let yr = startYear; yr <= yearR + stepY; yr += stepY) {
      const x = yearToX(yr);
      ctx.strokeStyle = yr % 50 === 0 ? 'rgba(233,235,223,0.13)' : 'rgba(233,235,223,0.05)';
      ctx.beginPath(); ctx.moveTo(x, TOP - 10); ctx.lineTo(x, H - BOTTOM + 4); ctx.stroke();
      ctx.fillStyle = 'rgba(233,235,223,0.4)';
      ctx.fillText(String(yr), x, H - BOTTOM + 18);
    }

    // 泳道
    for (let c = 0; c < TL_CATEGORIES.length; c++) {
      const y = laneY(c);
      ctx.strokeStyle = hidden.has(c) ? 'rgba(233,235,223,0.03)' : 'rgba(233,235,223,0.08)';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      ctx.fillStyle = hidden.has(c) ? 'rgba(233,235,223,0.18)' : TL_CATEGORIES[c].color;
      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(TL_CATEGORIES[c].key, 8, y - LANE_H / 2 + 14);
    }

    // 事件节点
    nodePos = [];
    TL_EVENTS.forEach((ev, idx) => {
      if (hidden.has(ev.c)) return;
      const x = yearToX(ev.y);
      if (x < -60 || x > W + 60) return;
      const y = laneY(ev.c);
      const col = TL_CATEGORIES[ev.c].color;
      const r = ev.i === 3 ? 7.5 : ev.i === 2 ? 5.5 : 4;
      const isSel = selected === idx, isHov = hover === idx;
      nodePos.push({ idx, x, y, r: r + 5 });

      if (isSel || isHov) {
        ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2);
        ctx.fillStyle = col.replace(')', ',0.18)').replace('rgb', 'rgba').replace('#', '#');
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = isSel ? '#fff' : col;
      ctx.shadowColor = col; ctx.shadowBlur = isSel || isHov ? 14 : (ev.i === 3 ? 7 : 0);
      ctx.fill();
      ctx.shadowBlur = 0;

      // 标签：重要节点常显，次要节点放大后显
      const showLabel = ev.i === 3 || pxPerYear > 16 || isHov || isSel;
      if (showLabel) {
        const above = (idx % 2 === 0);
        ctx.font = (ev.i === 3 ? '600 ' : '400 ') + '11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isSel ? '#fff' : (isHov ? col : 'rgba(233,235,223,0.78)');
        ctx.fillText(ev.t, x, above ? y - r - 8 : y + r + 16);
      }
    });

    // 边缘提示
    ctx.fillStyle = 'rgba(233,235,223,0.25)';
    ctx.font = '400 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('拖动平移 · 滚轮缩放 · 点击节点看详解', W - 10, 14);
  }

  function pick(mx, my) {
    for (const n of nodePos) {
      if ((mx - n.x) ** 2 + (my - n.y) ** 2 <= n.r ** 2) return n.idx;
    }
    return null;
  }

  function showDetail(idx) {
    const ev = TL_EVENTS[idx];
    const cat = TL_CATEGORIES[ev.c];
    detail.innerHTML = `
      <div class="tl-d-head">
        <span class="tl-d-year">${Math.floor(ev.y)}</span>
        <span class="tl-d-cat" style="color:${cat.color};border-color:${cat.color}">${cat.key}</span>
      </div>
      <div class="tl-d-title">${ev.t}</div>
      <div class="tl-d-body">${ev.d}</div>`;
    detail.classList.add('show');
  }

  // —— 鼠标交互 ——
  let dragging = false, lastX = 0, moved = 0;
  canvas.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; moved = 0; });
  window.addEventListener('mouseup', () => { dragging = false; });
  window.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    if (dragging) {
      panX -= (e.clientX - lastX);
      moved += Math.abs(e.clientX - lastX);
      lastX = e.clientX;
      draw();
      return;
    }
    if (e.target === canvas) {
      const h = pick(e.clientX - rect.left, e.clientY - rect.top);
      if (h !== hover) { hover = h; canvas.style.cursor = h !== null ? 'pointer' : 'grab'; draw(); }
    }
  });
  canvas.addEventListener('click', e => {
    if (moved > 5) return; // 拖拽不算点击
    const rect = canvas.getBoundingClientRect();
    const h = pick(e.clientX - rect.left, e.clientY - rect.top);
    if (h !== null) { selected = h; showDetail(h); draw(); }
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const anchor = xToYear(mx);
    const k = Math.exp(-e.deltaY * 0.0016);
    pxPerYear = Math.min(Math.max(pxPerYear * k, fitScale * 0.4), 320);
    panX = anchor * pxPerYear - mx + 30;
    draw();
  }, { passive: false });

  // —— 触屏 ——
  let touches = null;
  canvas.addEventListener('touchstart', e => { touches = [...e.touches].map(t => t.clientX); }, { passive: true });
  canvas.addEventListener('touchmove', e => {
    const now = [...e.touches].map(t => t.clientX);
    if (touches && now.length === 1 && touches.length === 1) {
      panX -= (now[0] - touches[0]);
    } else if (touches && now.length === 2 && touches.length === 2) {
      const d0 = Math.abs(touches[1] - touches[0]), d1 = Math.abs(now[1] - now[0]);
      if (d0 > 0) {
        const mid = (now[0] + now[1]) / 2 - canvas.getBoundingClientRect().left;
        const anchor = xToYear(mid);
        pxPerYear = Math.min(Math.max(pxPerYear * (d1 / d0), fitScale * 0.4), 320);
        panX = anchor * pxPerYear - mid + 30;
      }
    }
    touches = now;
    draw();
    e.preventDefault();
  }, { passive: false });

  // —— 图例开关 ——
  const legend = document.getElementById('tl-legend');
  TL_CATEGORIES.forEach((cat, c) => {
    const chip = document.createElement('button');
    chip.className = 'tl-chip';
    chip.style.setProperty('--chip', cat.color);
    chip.textContent = cat.key;
    chip.addEventListener('click', () => {
      hidden.has(c) ? hidden.delete(c) : hidden.add(c);
      chip.classList.toggle('off', hidden.has(c));
      draw();
    });
    legend.appendChild(chip);
  });

  // —— 时代跳转（带缓动动画） ——
  let anim = null;
  function flyTo(yearCenter, scale) {
    const t0 = performance.now();
    const p0 = panX, s0 = pxPerYear;
    const s1 = scale, p1 = yearCenter * s1 - W / 2 + 30;
    cancelAnimationFrame(anim);
    (function tick(t) {
      const u = Math.min((t - t0) / 600, 1);
      const e = 1 - Math.pow(1 - u, 3); // ease-out cubic
      pxPerYear = s0 + (s1 - s0) * e;
      panX = p0 + (p1 - p0) * e;
      draw();
      if (u < 1) anim = requestAnimationFrame(tick);
    })(t0);
  }
  document.querySelectorAll('[data-tl-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [yr, sc] = btn.dataset.tlJump.split(',').map(Number);
      flyTo(yr, sc === 0 ? fitScale : sc);
    });
  });

  window.addEventListener('resize', () => { size(); draw(); });
  canvas.style.cursor = 'grab';
  draw();
}

document.addEventListener('DOMContentLoaded', initTimeline);
