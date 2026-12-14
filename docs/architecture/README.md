# 系统架构

使用[共享游戏与本机客户端](../decisions/0002-shared-client.md)。[源码索引](../../packages/README.md)列出模块。

```text
玩家输入 ──┐
          ├─ 行动指令 → 模拟引擎 → 状态与事件 → 界面、排名、动态
对手策略 ──┘               ↑   ↕
                      内容配置  存档
```

[3D 园区渲染](../decisions/0003-campus-rendering.md)按需加载，使用与地图相同的经营状态。动画、投影与模型资源在 renderer 内部处理，DOM HUD 提交指令。[自动巡览](../../packages/renderer/panorama.ts)在画面可见且开启动画时按帧更新当前镜头，只在跨过两处景点中点时切换说明。巡览不推进战役，不写入存档。

[演示录制](../../tools/capture.cjs)仅在未打包的桌面测试客户端使用独立分区。固定步长采集游戏自身的合成画面，音轨从乐谱另行生成。FFmpeg、录制工具与产物均不进入发布包。

[桌面试玩包](../decisions/0005-desktop-builds.md)装入同一份网页构建与本地协议入口。开发模式用独立分区运行自动操作。打包模式只提供固定的启动自检，检查游戏版本、园区、科技图谱和离线字形。平台和存档作用域保持不变。

## 实现边界

- 界面只提交行动并展示结果。对手从允许观察的信息做决策，双方共享规则。
- 将模拟与显示分离，尝试在无界面环境运行整局。输入相同的规则版本、内容版本、种子与操作序列，比较关键节点状态。
- [存档](../decisions/0004-versioned-campaign.md)记录版本及可恢复的模拟状态。加载旧存档时验证兼容性，无法迁移时保留原始文件。

[标准手柄适配](../../packages/platform/gamepad.ts)将按键和摇杆采样转换为命令。在[交互层](../../packages/game-client/navigation.ts)按画面区域、[控件几何](../../packages/ui/focus.ts)和焦点解释，复用按钮、滑杆、图表和镜头原有的处理路径。未连接、不可见或窗口失焦时停止轮询。输入模式不写入存档。

[市场与训练公式](../../packages/simulation/economy.ts)同时用于月结、经营预演和[区域竞价](../../packages/simulation/tenders.ts)。地区的容量与期限在[租赁规则](../../packages/simulation/leases.ts)中统一计算。估价与中标预演不读取密封报价。

[会话](../../packages/game-client/session.ts)以同一套指令驱动网页和桌面，平台适配负责本地存储，预留 iOS 接口。每次启动载入并校验自动档。旧 localStorage 只读迁入，手动存档位相互独立。恢复后暂停，未提供云同步。[存档文件](../../packages/persistence/portable.ts)由用户选择导入或导出，采用同一套迁移与校验逻辑。读取、预览和明确替换是独立步骤。

[本局成就](../../packages/simulation/medals.ts)在行动后检查首次达成条件，写入简短记录。Zustand 只在玩家操作产生新徽章时提示。读取、导入、预览或单纯计算预测都不会触发提示。

[声音](../../packages/game-client/sound.ts)使用用户交互后创建的单个 Web Audio 上下文。乐谱按音频时钟短程排程，复用六份按需合成的音色。切换地图和昼夜时保持小节位置，失焦或隐藏时清空短提示并暂停。主界面发送指令时对比前后状态选择一个[事件音型](../../packages/game-client/instruments.ts)。试算、载入与模拟器不调用音频接口，音频失败不阻止游戏。

[实战挑战](../../design/systems/challenges.md)在[会话层](../../packages/game-client/session.ts)复用同一套指令与计时，使用独立的内存状态。只允许战役会话绑定存档、自动保存与文件导入。挑战从[公开行动序列](../../packages/simulation/checkpoints.ts)得到起点，按经营状态[判定成绩](../../packages/simulation/challenges.ts)。[个人最佳](../../packages/persistence/records.ts)按关卡 ID 分键存放，每项只记录一个星数，存储不可用时在内存保留到刷新。局面和关卡索引都不写入原战役。

[发布会](../../packages/ui/Launch.tsx)用同一份只读开局状态比较两次发布指令。[推演](../../packages/simulation/launch.ts)仅在打开对应视图时执行，按训练比例缓存当次结果。真实月结、事件和发布逐次作用于两份独立的战役，界面仅保留每月摘要，拖动时间条不重复运行模拟。短暂经过发布页时延后加载[舞台](../../packages/renderer/KeynoteStage.tsx)。与面谈室共用[人物来源](../../packages/renderer/cast.ts)和[角色动作](../../packages/renderer/interviewModel.ts)，动态屏幕纹理随模型实例释放。推演和镜头不写入存档。

[实验台](../../packages/ui/Workbench.tsx)把临时投入留在面板中。[准备配置](../../packages/simulation/preparation.ts)是试算和实际操作共用的纯函数。应用时只派发一次 `prepare`，验证通过后才修改一份实验室状态。没有新的存档字段。[路线预估](../../packages/simulation/research.ts)使用一份独立的设备、租约与合约副本，按每个项目的开工顺序推算。日历与实验台复用这份结果。

[面谈室](../../packages/renderer/InterviewStage.tsx)和机房共用[可见性与降级处理](../../packages/renderer/SceneGuard.tsx)。室内场景在当前面板按需加载，人物按内容表编号单独取用，姿势由克隆节点驱动，原型网格保持只读。[面谈试算](../../packages/simulation/interview.ts)只引用已有竞聘、薪酬、算力和市场规则，交互层保留一份临时报价。确认时沿用原有操作和存档格式。

[机房视图](../../packages/renderer/hall.ts)从实际设备、当前选项、投运假设和楼层派生模型状态。图形层只切换节点和上色。[面板](../../packages/ui/Compute.tsx)经集群公式计算逐组吞吐，交互时复用原采购指令。真实算力与预计负载分别计算，浏览楼层、模型点选与放大不进入存档。
