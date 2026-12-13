# 游戏实现

当前没有运行时代码。按[候选架构](../docs/architecture/README.md)，首次实现时可按以下职责拆分。

| 模块 | 职责 |
| --- | --- |
| simulation/ | 规则、时间推进、合法行动与结算 |
| opponents/ | 根据可见信息生成对手行动 |
| ui/ · rendering/ · audio/ | 收集输入、展现状态、播放反馈 |
| persistence/ | 存档、版本识别与迁移 |
| app/ | 加载内容，连接输入、模拟与表现 |

确认模块边界后在此补充真实入口和依赖方向，命令统一见[工程说明](../docs/engineering/README.md)。
