# 游戏实现

[科研组件](ui/Research.tsx)与[科研逻辑](simulation/research.ts)通过模拟指令连接。旧版存档沿用原键名，加载后迁移为 v2。

| 入口 | 职责 |
| --- | --- |
| [main.tsx](main.tsx) · [样式](style.css) | 时间控制、管理面板、阵营选择、事件与结算 |
| [simulation/game.ts](simulation/game.ts) | 纯状态变换、市场、发布和对手策略 |
| [simulation/save.ts](simulation/save.ts) | 存档版本和结构检查 |
| [ui/Map.tsx](ui/Map.tsx) · [ui/Logo.tsx](ui/Logo.tsx) | 地理底图、实验室标记、缩放和情报入口 |
| [内容](../content/labs.ts) | 阵营、技术路线、定价和事件 |

命令见[工程说明](../docs/engineering/README.md)。模拟层不依赖浏览器，批量对局和玩家共享同一套结算逻辑。
