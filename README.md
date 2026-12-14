# Scale Wars

经营一家前沿 AI 实验室，在模型研发、商业化和同行竞争之间做选择。

**v0.33 · AGI 终局** · 从 2017 年开始，执掌十个真实品牌阵营中的一家，与九家同行竞逐 AGI 验证、开放生态、普惠算力和市场主导。能力、时间、资金和事件均为平行时间线的游戏参数。

新战役默认开启[全球竞赛](design/systems/frontier.md)。在总部按 F 看第一代首发还差几个月，按 I 查看行业变化，按 V 查看胜利条件、追踪路线与终局行动。点左上角实验室可改选经典战役。经典存档保留原规则，旧全球竞赛存档会[自动升级](docs/decisions/0004-versioned-campaign.md)。

[在线试玩](https://scale-wars.vercel.app/) · [操作说明](design/ui/README.md)

![海湾实验室园区](assets/runtime/campus.webp)

模型发布、技术突破、团队扩编和机柜投运都会改变总部外观。按 P 暂停经营，按 R 自动巡览五处景观，按 H 隐藏界面。拖动接手镜头，轻点恢复界面。可以查看扩建条件，拍摄日景或夜景。点楼体或标签管理园区。拖动旋转，滚轮或双指缩放，Home 复位。G 切换全球地图。设置里可以选择画质、音效和动画。界面默认跟随园区昼夜变化，也可独立固定为暖白或炭灰。关闭动画后仍能操作镜头，静止画面按需重绘。静态画质提供横竖屏日夜视图，建筑标签可直接进入经营面板。

想听背景音乐，在游戏设置中打开「背景音乐」。日景、夜景和全球地图共用一首[原创配乐](assets/registry/bay.md#海湾来信)，编曲随视图改变。按右侧喇叭可以一键静音。

按 C 或点时间旁的日历查看[未来十二个月](design/systems/race.md#经营日历)，选定停下来的月份。比如一月下单、研究和报价后，选三月核对竞聘，修改意向后再看四月签约结果。

## 先玩一关

直接试试[终局翻盘](https://scale-wars.vercel.app/?challenge=duel)。Mistral AI 只剩四个月，DeepSeek 的模型能力领先，欧洲又要开标。该把仅有的一次终局行动用在哪里？

按 J 打开[实战挑战](design/systems/challenges.md)，或直接选择一关。点目标可以展开三星条件。原战役会暂停，挑战只保存本机最高星级。

[季末签约](https://scale-wars.vercel.app/?challenge=offer) · [机房过载](https://scale-wars.vercel.app/?challenge=power) · [混合专家](https://scale-wars.vercel.app/?challenge=moe) · [抢占市场](https://scale-wars.vercel.app/?challenge=market) · [最后的发布](https://scale-wars.vercel.app/?challenge=launch)

## 从 Transformer 开始

第一次玩可以按 `?` 查看开局指南，也能从决胜路线进入。在「技术优先」与「市场优先」间比较项目、设备、专家和训练配置。点任一项进入对应面板，每笔支出由你确认。指南里的播放键会在首次发布后暂停。已有日历计划时，优先按计划执行。

在「人才招募」直接扩招研究员，或向专家递交签约意向。点肖像上的「面谈」了解偏好、对照同行报价和岗位收益。填好建议价后返回招募页确认，季度签约后可选择专项、带教和续约。见[人才与合同](design/systems/talent.md)。

在「算力中心」直接点机柜、变电站或冷却塔，放大后可对照每组设备的有效吞吐，点「投运预览」检查扩容后能否满速运行。留意供电与散热，盲目加速会降低有效算力。点击锁定机型可以跳到对应研究。见[集群运营](design/systems/compute.md)。

在全球地图点「区域租约」，也可以从算力中心进入。比较雷克雅未克、新加坡和圣保罗的机房。估算租期内的增收、发布提速与现金，再决定是否和同行[竞价](design/systems/compute.md)。

在「科技树」检索十个分支的 125 项技术。开局点击「混合专家 MoE」规划路线。系统会排好七项前置和 MoE 本身，共八项。设置保留现金，按空格推进。点详情页的「实验台」，旋转、拆解展品，比较扩招、功耗、短租与带教分工对整条路线的影响。模型研发提供十种模型方案。查看[路线规划、成果策略与成本](design/systems/research.md)。

在全球竞赛的「模型工坊」准备语料和盲测，决定提前发布轻量版，还是投入时间提升可靠性。发布日揭晓五项评测，新的效率和授权条件会改变[客户投标](design/systems/frontier.md#全球扩张)的胜负。在经典战役的[发布会](design/systems/race.md#模型发布会)则可切换「18 月推演」，比较两种发布策略与不同训练占比。

点奖杯或地图上的实验室标记，比较下一代模型的发布时间与市场份额。追踪一个对手，在它发布时暂停。通过「预演配置」试算抢先发布所需的最低训练占比。详见[竞赛情报](design/systems/race.md)。

按 M 或通过「竞赛指南」打开[里程碑展柜](design/systems/race.md#战役里程碑)。挑选想达成的目标，如完成专家带教或建成无降频的千卡阵列，可以直接跳转到对应的经营面板。

## 运行

使用 Node.js 24.2+ 与 npm，依次运行以下命令。打开终端输出的本地地址。

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

离线试玩可运行 `npm run standalone` 生成 `output/Scale-Wars.html`，再用 Chrome 打开。离线文件与本地网址的存档相互独立。

桌面版在 macOS 上运行 `npm run desktop:dist -- all` 生成 macOS、Windows、Linux 三个压缩包与 SHA-256 校验表，见[打包说明](docs/engineering/README.md#桌面试玩包)。解压完整目录，按包内 PLAY.txt 启动。当前用于离线试玩，尚未上架 Steam。

需要可编辑的开局与扩建场景，运行 `npm run art:studio` 生成[带动画的 Blender 工程](docs/engineering/README.md#可编辑园区)。运行 `npm run art:studio -- --posters` 可同时渲染两张 4K 海报。

要生成带中文字幕、章节和原声的实机演示，先执行 `npm run build`，再按[录制说明](docs/engineering/README.md#实机演示)执行 `npm run desktop:reel`。

在「游戏设置」中导出当前战役，在另一台设备或另一版本点「导入存档」，核对预览再确认。手动档和音效等设置留在原设备。用 `npm run sample` 生成两个可导入的 Meta AI 存档。导入将替换自动档，想保留当前局时先手动保存。

- `output/Scale-Wars-Campus.json` 从 2021 年 5 月开始，观察已扩建的园区，接手正在施工的机房。
- `output/Scale-Wars-Launch.json` 从 2022 年 4 月的 Llama-6 发布会开始，看看开源是否会让 GLM 抢先过线。

默认执掌 OpenAI。点击左上角的实验室名称可以选择阵营、资金条件和种子。按空格开始或暂停，点日期或按句号键单步推进。在「模型研发」预演算力和模型组合，在「竞赛目标」查看行动建议。结算后拖动曲线复盘，沿用种子重玩。设置中提供三个手动存档位，新局只替换自动档。进度保存在各设备本机。

可用方向键和 Enter 操作。标准手柄的左右肩键轮换经营入口，A 确认，B 返回，Y 暂停或继续，X 切换地图。巡览中 Y 切换自动镜头，X 隐藏或恢复界面。详情见[操作表](design/ui/README.md)。

网页和 Electron 桌面包共用同一套游戏，iOS 暂时只预留接口。见[平台入口](apps/README.md)和[构建命令](docs/engineering/README.md)。

[玩法与后续构想](design/game/season-one.md) · [验证结果](tests/playtest.md) · [工程命令](docs/engineering/README.md)

## 从哪里开始

- 想了解游戏，先读[产品方向](docs/vision/README.md)，再看[一段试玩设想](design/game/README.md)。
- 想参与讨论，查看[待决策问题](docs/vision/questions.md)和[路线图](ROADMAP.md)。
- 想修改仓库，从[文档索引](docs/README.md)和[协作说明](AGENTS.md)进入。

## 仓库地图

| 路径 | 内容 |
| --- | --- |
| [docs/](docs/README.md) | 产品方向、工程说明、架构和决策记录 |
| [design/](design/README.md) | 玩法规则、玩家体验、交互与美术方向 |
| [content/](content/README.md) | 实验室、科技、事件、数值及本地化数据 |
| [assets/](assets/README.md) | 可编辑素材、运行时资源和来源记录 |
| [apps/](apps/README.md) | Web 和桌面入口 |
| [packages/](packages/README.md) | 游戏实现及模块边界 |
| [tests/](tests/README.md) · [tools/](tools/README.md) | 验收、模拟、数据校验与生产工具 |
| [agents/](agents/README.md) · [.agents/skills/](.agents/skills/README.md) | 角色、工作流程、模板与可复用技能 |

[版本记录](CHANGELOG.md) · [架构决策索引](docs/decisions/README.md)
