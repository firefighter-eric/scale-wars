# 验证策略

[v0.33 桌面试玩复盘](playtests/v0.33/README.md)记录四局标准竞赛与「终局翻盘」的选择、结算和重试动机。按版本查找自动验证与平台检查，见[验证记录](playtest.md)。

存档迁移和故障恢复见[存储测试](storage.test.ts)，本地文件读写见[便携档测试](portable.test.ts)，跨平台操作检查见[工程命令](../docs/engineering/README.md)。

[验包测试](bundle.test.ts)验证版本、非预期脚本、内容与声明。[字体检查](fonts.test.ts)核对当前文字覆盖与字形清单。在完成构建后用 `npm run desktop:test -- --han` 强制使用内置中文字体，或 `npm run desktop:challenges -- --han --fast` 复测五个经典关卡。桌面实际打包见[运行说明](../docs/engineering/README.md#桌面试玩包)。

运行 `npm run desktop:campaign` 验证完整战役与复盘，先构建生产包。核对[预演和时间序列](campaign.test.ts)的规则测试。

[竞赛情报](competition.test.ts)覆盖五项排名、发布时机、价格战和动态检索。运行 `npm run desktop:competition` 补充操作检查。

[园区测试](campus.test.ts)解码真实模型，检查叠层与吊车净空。运行 `npm run desktop:campus` 复测实际巡览与导出。用 `npm run desktop:panorama -- --cycle` 实测五处景点、隐藏界面后的手动接管和 16 种视口。[渲染测试](renderer.test.ts)核对海报尺寸、屋顶投影和镜头输入。`npm run desktop:render` 检查三档画质和手动关闭动画的开销。

[实战挑战测试](challenges.test.ts)用固定种子验证入场、最高星、超期、不同策略、内存隔离与月结记录。运行 `npm run desktop:challenges` 验证五次实际通关和退出后战役存档不变。追加 `-- --layout` 执行六关的多尺寸画面与操作检查。

运行 `npm run desktop:finale` 验证[全球竞赛终局](finale.test.ts)的四条胜利路线、落败与重赛。第六关通过真实对局重放，分别检查未行动、公开挑战、挑战后追加投标三种结果。运行 `npm run simulate:frontier -- 3 --check` 对照固定策略并逐动作验证存取。

[发布会测试](launch.test.ts)核对 40 场首次发布、九家同行预测、两种选择的后续结算和会场取景。运行 `npm run desktop:launch` 验证互动舞台、月份滑杆、发布时机与两次实际结局。

[开局测试](opening.test.ts)用实际支出对照引导中的余款、报价和撤回。运行 `npm run desktop:guide` 检查直达面板、逐笔确认、首次发布与暂停，追加 `-- --brands` 检查十个阵营的状态栏，`-- --inputs` 核对键盘、鼠标和标准手柄的按键表。

[实验台测试](workbench.test.ts)对照所有阵营与技术的立项结果，覆盖提速方案、签约调岗、投运、到期和三维模型。运行 `npm run desktop:bench` 检查配置流程，追加 `-- --mentor` 或 `-- --gallery` 检查调岗或十件展品。

[面谈测试](interview.test.ts)逐档比较 180 组阵营与专家组合、合约截止时的成长与结业、角色轴心和动作隔离。桌面用 `npm run desktop:interview` 验证报价与分工，追加 `-- --cast` 验证所有模型。

[日历测试](calendar.test.ts)对比投运、研究、续约和竞聘实际月份，检查提前供货、预估标签和终局边界。运行 `npm run desktop:calendar` 验证日历筛选、自动暂停与跨存档清除。

[机房特写测试](hall.test.ts)检查分组算力总和、工程与投运状态、正交投影与实际 GLB 净空。`npm run desktop:hall` 使用原生点按进入变电站、散热与机柜，在交付后对照预览值。

[音乐测试](audio.test.ts)覆盖乐句循环、波形、立体声混音峰值、事件优先级和演示章节与字幕的时序。运行 `npm run desktop:audio` 验证实际音频图、音量保存和不可用回退。

[里程碑测试](medals.test.ts)从多局实战收集所有徽章。运行 `npm run desktop:medals` 测试弹奖、展柜和跳转。

[操作测试](controls.test.ts)检查方向选择、摇杆阈值和连发逻辑。运行 `npm run desktop:controls` 验证桌面键盘和模拟手柄直至结算。

[区域竞价](tenders.test.ts)检查预估、报价、到期、对手预算、图像和迁移。可用 `npm run desktop:tenders` 验证地图与合同，`npm run simulate:tenders` 比较策略。

当前使用 [Node 测试](game.test.ts) 和 [Chrome 试玩](playtest.md)。运行 `npm run check` 和 `npm run simulate`。后续可按下列职责拆分。

| 位置 | 要验证的问题 |
| --- | --- |
| unit/ | 单条规则是否符合边界条件，例如分配算力不能超过可用总量 |
| integration/ | 暂停训练能否正确影响推理容量和交付时间 |
| simulation/ | 同版本、种子及操作能否重放，多种对手是否改变结果 |
| e2e/ | 从开局、保存、恢复到结算能否完成 |
| fixtures/ | 固定对局、异常输入和旧版本存档样本 |

[试玩报告](../agents/templates/playtest-report.md)记录玩家感受与复现条件。自动对局结果与玩家判断分别记录。
