# 资产登记

`qa.playtest.033` · [八张实机截图](../../tests/playtests/v0.33/README.md)于 2026-12-16 在本项目 v0.33.0 的 macOS 桌面客户端采集。1024 × 640 JPEG，仅供记录测试情境，游戏不加载。界面和品牌标记沿用[原有来源与使用范围](campus.md)，见[第三方声明](../../public/THIRD-PARTY-NOTICES.txt)。

[离线中文字体](han.md) · `ui.han` 为无系统中文字形时的替代字体。

[海湾来信](bay.md#海湾来信) · `audio.bay` 为可选背景音乐，`audio.ui` 为事件与交互反馈。

[日历台钟](bay.md#日历台钟) · `campaign.calendar` 用于经营日历。

[战役徽章](bay.md#战役徽章) · `campaign.medals` 用于展柜和本局提示。

[实战挑战](stories.md#实战挑战) · `campaign.challenges` 用于选关、提示与挑战结算。

[模型发布会](stories.md#模型发布会) · `campaign.keynote` 为三维发布舞台、主持人与静态替代画面，复用 `people.cast`。

[战役场景](stories.md) · `campaign.plates` 用于经营决策和结算。

[十件科研展品](disciplines.md) · `research.disciplines` 用于科技树，`research.prototypes` 用于实验台交互。

[专家面谈](team.md#三维面谈室) · `people.cast` 与 `people.office` 用于面谈角色、办公室和前后景。

[十八位专家肖像](team.md) · `people.portraits` 用于招募与团队管理。

[区域租约](bay.md) · `compute.regions` 用于全球地图及竞价面板。

[机房剖面](bay.md#机房剖面) · `compute.hall` 提供交互模型与五种装机图。

[海湾园区、经营图标和音效](bay.md) · [首版场景、地图、字体及图标](campus.md)

`brand.icon` · 2026-12-14 自制，v0.26 使用科研圆顶和太阳。[轮廓脚本](../source/campus/observatory.py)同时供三维标牌与游戏图标使用。[导出脚本](../../tools/icons.ts)生成[网页图标](../../public/icon.svg)、 macOS、Windows 与 [Linux 图标](../runtime/game.png)，已用于网页与桌面版。

每份拟采用的素材复制下表登记，注明可核实的来源。首次需要程序加载时再确定清单格式。

| 字段 | 填写内容 |
| --- | --- |
| ID 与用途 | 稳定 ID、使用场景、负责的界面 |
| 来源 | 作者、原始链接或自制说明、获取日期 |
| 权利 | 授权证据、适用范围、署名要求、是否可公开分发 |
| AI 生成信息（如适用） | 实际模型和版本、生成参数、提示词记录、人工编辑 |
| 文件 | 可编辑源稿、导出版本和运行时相对路径 |
| 状态 | 草稿、待核实、已采用、已替换 |

未确认分发权限时仅登记可公开的来源信息。不得将带访问凭据的链接写入记录。
