# SYS-CHALLENGES · 实战挑战

v0.23 上线首批挑战，v0.33 加入终局翻盘。前五个挑战沿用[经典规则](race.md)，第六个挑战采用[全球竞赛](frontier.md)。可直接试玩任意一关，关卡与难度是当前版本的设计选择。

## 玩家决策

- [季末签约](https://scale-wars.vercel.app/?challenge=offer)从 OpenAI 开始。面谈时发现同分会落选，应该加多少签约金，才能兼顾签约和余款？
- [机房过载](https://scale-wars.vercel.app/?challenge=power)从 DeepSeek 开始。先修变电站还是冷却塔？临时节能、改变定价或融资会如何影响投运时机与成绩？
- [混合专家](https://scale-wars.vercel.app/?challenge=moe)从 Google DeepMind 开始。比较现有团队和不同扩招规模的工期、工资与余款，再决定是否扩招。
- [抢占市场](https://scale-wars.vercel.app/?challenge=market)从 Meta AI 的扩建园区开始。降价能提高份额，过低的价格会影响现金目标。每次发布和同行调价后都要检查下月的预计份额。
- [最后的发布](https://scale-wars.vercel.app/?challenge=launch)从 Llama-6 发布会开始。先比较开源对 GLM 的影响，再权衡训练提速和推理收入。推演只作参考，发布后仍需自行修改配置。

- [终局翻盘](https://scale-wars.vercel.app/?challenge=duel)用[普通输入记录](../../content/frontier/duel.ts)从 Mistral AI 标准开局重放至 2021 年 8 月。只剩四个月，DeepSeek 的验证与两条经营路线预计同月达标。同月先比较模型能力。公开挑战和欧洲招标都可以改变结算结果，最高星还要满足交付路线和扣除融资后的现金目标。

## 规则与反馈

[关卡表](../../content/challenges.ts)定义开始月、期限、主目标、两项附加目标与提示。[起点](../../packages/simulation/checkpoints.ts)通过同样的玩家指令从 2017 年推到指定月份，可以用相同局面反复尝试。阵营参与时期、模型、人事和财务均属游戏设定。

在关卡卡片点主目标可展开三星条件。开局后自动打开相应面板，仍可使用其他部门。按 J 查看剩余月份、实际进度和提示，可以返回原战役或重新尝试。发生必须处理的发布或事件时，先处理决策再判定当月成绩。战役已终局时直接按胜负判定。

[结算](../../packages/simulation/challenges.ts)要求按期实现主目标、维持非负现金且没有输掉战役。满足时得一星，每项附加目标独立加一星，最多三星。现金附加目标会扣除融资所得。市场连续月份看实际月结，结算后同行的调价影响下一月。机房只计已投运的自有卡数，临时算力和节能运行无法达标。

## 存档与验收

进入挑战会暂停战役。挑战使用独立的内存会话，禁止读写战役槽位。退出后原战役保持暂停。刷新会结束本轮挑战。每个关卡只存本机最佳星级，后续失败不降星。存储不可用时仍可游玩，记录在刷新后失效。网页上的挑战链接只预选关卡，由玩家确认开局。

[规则测试](../../tests/challenges.test.ts)与[决胜测试](../../tests/finale.test.ts)覆盖所有关卡的三星与失败路径、截止月、实际市场份额、最高分和存档隔离。[经典关卡试玩](../../tools/desktop-challenges.cjs)与[终局试玩](../../tools/desktop-finale.cjs)覆盖从选关到返回战役的整条路径。真人首次尝试的耗时与难度仍待验证。
