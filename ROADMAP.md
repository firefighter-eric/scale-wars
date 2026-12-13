# 路线图

v0.4 的[海湾总部](design/art/README.md)提供正交 3D、昼夜与全球地图切换。v0.5 加入[机房经营](design/systems/compute.md)。v0.6 加入[人才竞争](design/systems/talent.md)。v0.7 引入[科技图谱与路线规划](design/systems/research.md)。v0.8 补齐[决策预演与对局复盘](design/systems/race.md)。v0.9 提供[发布预估、追踪和对手比较](design/ui/README.md)。v0.10 让经营成果改变[园区建筑与设备](design/art/README.md)，可以巡览并保存照片。v0.11 加入[区域算力竞价](design/systems/compute.md)。v0.12 支持[跨端导入和导出战役](docs/decisions/0004-versioned-campaign.md)。v0.13 完善[低负载渲染与静态画质](docs/decisions/0003-campus-rendering.md)。v0.14 加入[键盘和标准手柄操作](design/ui/README.md)。v0.15 新增[战役里程碑](design/systems/race.md#战役里程碑)。v0.16 加入[原创配乐与游戏反馈](assets/registry/bay.md#海湾来信)。v0.17 加入[交互机房与投运预览](design/systems/compute.md#机房特写)。v0.18 加入[经营日历与按月暂停](design/systems/race.md#经营日历)。v0.19 加入[三维面谈室和岗位比较](design/systems/talent.md#专家面谈)。v0.20 加入[科研实验台](design/systems/research.md#科研实验台)及逐项工期推演。v0.21 加入[两条开局引导](design/systems/race.md#开局指南)与小屏倍速切换。v0.22 加入[三维发布会和双线推演](design/systems/race.md#模型发布会)。v0.23 加入[五个实战挑战与独立星级](design/systems/challenges.md)。v0.24 提供[桌面试玩压缩包与离线字体](docs/engineering/README.md#桌面试玩包)。Web 和桌面版共用客户端，iOS 只预留平台边界。

已完成[单人 Web 试玩版](design/game/season-one.md)，进入首轮玩法验证。以下是里程碑及其评估方法，未承诺正式发行日期或平台。

| 阶段 | 要交付什么 | 何时可以进入下一阶段 |
| --- | --- | --- |
| 0 · 项目组织 | 目录、协作约定、设计与决策模板 | 能从空白会话找到当前问题和对应文件 |
| 1 · 产品方向 | [方向选择](docs/vision/questions.md)与一局游戏的描述 | 能说清玩家是谁、为什么会输、对手如何改变自己的决策 |
| 2 · 纸面试玩 | 核心循环、两种可行策略、一场可手算的竞争 | 试玩者能解释一次失利，并提出不同打法 |
| 3 · 表现与技术验证 | 关键界面草图、架构取舍、选型记录 | 确定首个平台和最小可玩范围，明确验证风险 |
| 4 · 可玩版本 | 可从开局玩到结算的一局游戏 | 有试玩记录，可定位问题并比较调整前后的结果 |

已先行实现第 4 阶段的可玩闭环，纸面假设和体验仍需真人验证。下一步根据[对局记录](tests/playtest.md)调整开局提示及市场和研发两条路线。
