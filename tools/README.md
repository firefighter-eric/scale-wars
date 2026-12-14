# 开发工具

[打包](desktop.ts)生成可运行目录。[分发](distribution.ts)压缩、重新解压并启动主机对应的版本。[内容核查](bundle.ts)核对架构和网页资源，见[工程说明](../docs/engineering/README.md#桌面试玩包)。[中文字体](fonts.ts)按源码生成字形清单，只在有新字时重建。

[桌面试玩](desktop-smoke.cjs)通过未打包客户端内的临时存储分区操作游戏。用 `npm run desktop:test` 验证日常操作和存读档，用 `npm run desktop:campaign` 启动[完整战役](desktop-campaign.cjs)。`npm run desktop:competition` 运行[对手追踪与情报验证](desktop-competition.cjs)。`npm run desktop:campus` 使用[模拟行动](campus-fixture.ts)生成施工中的后期存档，随后调用[园区检查](desktop-campus.cjs)。`npm run desktop:tenders` 验证[区域竞标](desktop-tenders.cjs)和地图控件。`npm run desktop:portable` 验证[文件存档](desktop-portable.cjs)的真实下载和重新导入。`npm run desktop:render` 执行[绘制与画质检查](desktop-render.cjs)。`npm run desktop:controls` 用[键盘和模拟手柄](desktop-controls.cjs)走到战役结算。均读取 dist，断言失败会中止，截图保存在 output/qa。

[工程导出](studio.ts)从已发布的园区网格读取运动轴心。由游戏规则重放两个状态，计算镜头与物体变换，交给 [Blender](../assets/source/campus/tour.py) 还原为可编辑的关键帧。[校验](../assets/source/campus/review.py)使用重新打开的工程逐一对照所有采样点，支持同时导出两张 4K 海报。

[自动巡览](desktop-panorama.cjs)使用 `npm run desktop:panorama -- --cycle` 检查完整航线、操作与控件边界。[演示脚本](desktop-reel.cjs)按[乐谱和字幕](reel.ts)控制游戏，由[录制器](capture.cjs)输出预览或视频。见[录制说明](../docs/engineering/README.md#实机演示)。

执行 `npm run simulate` 调用[批量模拟](simulate.ts)，输出固定策略统计。[路线模拟](routes.ts)由 `npm run simulate:routes -- 1` 启动。参数 0–3 选择成果策略。按十家实验室、八个种子对各第六阶段技术进行独立首月规划试验，输出到终端，不写入存档。

[实战挑战检查](desktop-challenges.cjs)使用 `npm run desktop:challenges`。追加 `-- --fast` 跳过尺寸检查，追加 `-- --layout` 单独检查五关在各个窗口的操作范围、合成画面和进程内存。扩建与发布会样例也使用[关卡起点](../packages/simulation/checkpoints.ts)。

[发布会检查](desktop-launch.cjs)用 `npm run desktop:launch` 运行。生成[发布抉择存档](launch-fixture.ts)，分别以商业和开源策略实际操作到结算，比较两种结果。

[开局检查](desktop-guide.cjs)用 `npm run desktop:guide` 运行。追加 `-- --brands` 让十个品牌分别经过多种尺寸，检查名称、时钟和资源热区。追加 `-- --inputs --han` 在十种窗口用内置字体核对两套按键表。

[实验台检查](desktop-bench.cjs)使用 `npm run desktop:bench`。追加 `-- --gallery` 遍历十个分支，保存组装与拆解两种视图。追加 `-- --mentor` 签约林澜、转带教、从实验台调回专项。

[面谈检查](desktop-interview.cjs)使用 `npm run desktop:interview` 运行。追加 `-- --cast` 时，使用 1、2、11、155、43 五个开局种子遍历全部 18 位专家，进入可互动的面谈室并截图。

[日历检查](desktop-calendar.cjs)用 `npm run desktop:calendar` 运行。检查短横屏与窄屏控件，四倍速推进时的中断、继续和目标清除。

[机房检查](desktop-hall.cjs)使用 `npm run desktop:hall` 运行，覆盖新建第二间机房和后期跨房置换。[模型工具](glb.ts)由园区、科研展品、面谈室与机房重建命令调用，压缩前后校验几何、绘制预算和节点轴心，输出运行时 GLB。

[试听混音](score.ts)通过 `npm run audio:preview` 导出 output/Scale-Wars-Bay.wav。重用游戏曲谱、合成器和声像，归一化后在结尾淡出。游戏不会加载此文件。[桌面音效检查](desktop-audio.cjs)在静音的独立分区模拟焦点变化并采样混音。

[桌面展柜检查](desktop-medals.cjs)通过 `npm run desktop:medals` 运行。使用扩建示例档和独立测试存档，检查到货、重载、徽章时间、图片和窄屏操作，截图写入 output/qa。

[租约模拟](simulate-tenders.ts)复用相同行动策略。用 `npm run simulate:tenders` 比较整期签约，用 `npm run simulate:tenders -- --timed` 限制为中后期且能提前发布时择机签约。输出胜负、月份、结余资金和实际成交统计。

按实际需要添加 `simulation/` 批量对局、`assets/` 资源转换、`content/` 内容校验和 `docs/` 文档检查工具。每个工具说明输入、输出、运行命令、失败条件及是否改写源文件。

可复现报告包含代码版本、内容版本、种子范围和策略配置。临时输出放在根目录 `output/`，评审所需的结论写入相应设计或 PR。
