# 系统设计索引

[SYS-FRONTIER · 全球竞赛](frontier.md) 记录新战役与经典规则的差异。

[SYS-TALENT · 人才市场和团队](talent.md) · v0.6 已实现。

[SYS-RESEARCH · 科技树与技术扩散](research.md) · v0.7 已实现十个分支、125 项技术与自动立项。

已实现 [SYS-COMPETITION · 竞赛系统](race.md)，含[战役里程碑](race.md#战役里程碑)。

[SYS-CHALLENGES · 实战挑战](challenges.md) · v0.33 包含五个经典局面和一个全球竞赛残局。

每个系统用一个稳定 ID 和一份[系统说明](../../agents/templates/system-design.md)。初期从同一个[续约场景](../game/README.md)检查三个问题。

| 候选系统 | 玩家需要理解什么 | 关联 |
| --- | --- | --- |
| [SYS-COMPUTE](compute.md) · v0.11 机房经营与区域租约 | 给推理多分一份算力，训练将延迟多久？ | 研发进度和服务容量 |
| SYS-FINANCE | 没有下一笔合同，现金还能支撑多久？ | 客户、成本和融资 |
| SYS-COMPETITION | 对手发布了什么，哪些信息仍保密？ | 可见情报和市场反应 |

这些问题用于拆分设计工作。形成独立规格后将 ID 链接到对应文件。参数值统一由[内容目录](../../content/README.md)维护。
