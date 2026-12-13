# 战役场景

`campaign.plates.01–06` · 2026-12-14 自制，v0.8 已采用。六组原创几何模型分别表现训练台、全球服务、金库、发布会、会议室与奖杯。随游戏分发，未引入外部模型或贴图。

[模型与镜头](../source/stories/build.py)复用[几何工具](../source/campus/geometry.py)和[摄影棚](../source/campus/studio.py)。在 Blender 5.2.1 LTS 环境运行 `npm run art:stories` 渲染，[导出脚本](../../tools/illustrations.ts)生成[透明 WebP](../runtime/stories/)。[界面映射](../../packages/ui/DecisionKit.tsx)按序号取用。[自动测试](../../tests/campaign.test.ts)检查唯一性、透明通道和 768×524 尺寸。
