# 路线图

当前版本 **v0.33 · AGI 终局**。可从 2017 年完成一场[单人战役](design/game/season-one.md)，也可以直接进入[六个实战挑战](design/systems/challenges.md)。逐版改动见[版本记录](CHANGELOG.md)。

## 现在可以体验什么

| 方向 | 可玩内容 | 验证重点 |
| --- | --- | --- |
| 全球竞赛 | [战役规则](design/systems/frontier.md) · 从首发、挖角和客户投标到四条获胜路线 | 在[终局翻盘](https://scale-wars.vercel.app/?challenge=duel)中能否预见同月平局，并找到不同的取胜路线 |
| 开局与竞争 | [两条开局引导、月历、发布会和复盘](design/systems/race.md)，追踪九家同行 | 能否解释一次落后，并借助推演改变下一次决策 |
| 科研 | [十个分支与实验台](design/systems/research.md)，路线排程和成果策略 | 能否读懂跨分支依赖、研究成本和完工时间 |
| 人才 | [专家面谈、季度竞聘与带教](design/systems/talent.md) | 玩家选择候选人与岗位时是否会考虑下一代模型 |
| 算力 | [机房投运预览、硬件订单和区域租约](design/systems/compute.md) | 能否发现电力与散热瓶颈，比较扩建和租用 |
| 画面与声音 | [昼夜园区](design/art/README.md)、[巡览与拍照](design/ui/README.md)、[原创配乐](assets/registry/bay.md#海湾来信) | [低负载与静态画质](docs/decisions/0003-campus-rendering.md)下能否看清经营变化 |
| 平台 | Web 与[桌面试玩包](docs/engineering/README.md#桌面试玩包)共用客户端，支持[跨端存档迁移](docs/decisions/0004-versioned-campaign.md) | 继续验证桌面硬件与实体手柄。iOS 仅保留平台接口 |

美术迭代可直接生成[可编辑的两套园区](docs/engineering/README.md#可编辑园区)和[实机演示](docs/engineering/README.md#实机演示)。这些文件独立于游戏安装包。

## 验证阶段

单人版已进入玩法验证。以下是里程碑及其评估方法，未承诺正式发行日期或平台。

| 阶段 | 要交付什么 | 何时可以进入下一阶段 |
| --- | --- | --- |
| 0 · 项目组织 | 目录、协作约定、设计与决策模板 | 能从空白会话找到当前问题和对应文件 |
| 1 · 产品方向 | [方向选择](docs/vision/questions.md)与一局游戏的描述 | 能说清玩家是谁、为什么会输、对手如何改变自己的决策 |
| 2 · 纸面试玩 | 核心循环、两种可行策略、一场可手算的竞争 | 试玩者能解释一次失利，并提出不同打法 |
| 3 · 表现与技术验证 | 关键界面草图、架构取舍、选型记录 | 确定首个平台和最小可玩范围，明确验证风险 |
| 4 · 可玩版本 | 可从开局玩到结算的一局游戏 | 有试玩记录，可定位问题并比较调整前后的结果 |

已先行实现第 4 阶段的可玩闭环，纸面假设和体验仍需真人验证。下一步根据[对局记录](tests/playtest.md)调整开局提示及市场和研发两条路线。
