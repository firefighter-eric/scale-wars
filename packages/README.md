# 共享游戏模块

| 路径 | 职责 |
| --- | --- |
| [simulation](simulation/game.ts) · [科技](simulation/research.ts) · [集群](simulation/compute.ts) · [市场](simulation/economy.ts) · [竞价](simulation/tenders.ts) · [人才](simulation/talent.ts) · [面谈试算](simulation/interview.ts) · [科研试算](simulation/workbench.ts) · [对手分析](simulation/competition.ts) · [日程](simulation/calendar.ts) · [开局](simulation/opening.ts) · [发布推演](simulation/launch.ts) · [挑战](simulation/challenges.ts) · [关卡起点](simulation/checkpoints.ts) | 市场、科研、发布和对手策略，纯函数结算 |
| [game-client](game-client/App.tsx) · [会话](game-client/session.ts) · [导航](game-client/navigation.ts) | 单一游戏状态、时间控制、操作与存档协调 |
| [ui](ui/Map.tsx) · [开局指南](ui/Start.tsx) · [科技面板](ui/Research.tsx) · [实验台](ui/Workbench.tsx) · [租赁预演](ui/Tenders.tsx) · [竞赛情报](ui/Intelligence.tsx) · [里程碑](ui/MedalRoom.tsx) · [经营日历](ui/Calendar.tsx) · [面谈](ui/Interview.tsx) · [发布会](ui/Launch.tsx) · [双线推演](ui/Rehearsal.tsx) · [挑战关卡](ui/Challenges.tsx) | 展示模拟结果，提交玩家指令 |
| [renderer](renderer/Scene.tsx) · [镜头](renderer/rig.ts) · [扩建](renderer/development.ts) · [展品](renderer/PrototypeStage.tsx) · [机房](renderer/HallStage.tsx) · [面谈室](renderer/InterviewStage.tsx) · [发布舞台](renderer/KeynoteStage.tsx) | 园区、岸线、灯光、设备与交通，仅读取经营状态 |
| [persistence](persistence/archive.ts) · [存档校验](simulation/save.ts) · [文件传递](persistence/portable.ts) · [关卡星级](persistence/records.ts) | 互相独立的自动档与手动档、串行写入、跨版本验证 |
| [platform](platform/index.ts) · [标准手柄](platform/gamepad.ts) | 浏览器及桌面数据库、输入设备适配，预留 iOS 存储与反馈接口 |

[内容表](../content/README.md)只有稳定的游戏数据。[应用](../apps/README.md)共用一个客户端。模拟层禁止访问浏览器、React、设备、计时器和文件系统。
