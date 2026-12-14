# 战役场景

`campaign.plates.01–06` · 2026-12-14 自制，v0.8 已采用。六组原创几何模型分别表现训练台、全球服务、金库、发布会、会议室与奖杯。随游戏分发，未引入外部模型或贴图。

[模型与镜头](../source/stories/build.py)复用[几何工具](../source/campus/geometry.py)和[摄影棚](../source/campus/studio.py)。在 Blender 5.2.1 LTS 环境运行 `npm run art:stories` 渲染，[导出脚本](../../tools/illustrations.ts)生成[透明 WebP](../runtime/stories/)。[界面映射](../../packages/ui/DecisionKit.tsx)按序号取用。[自动测试](../../tests/campaign.test.ts)检查唯一性、透明通道和 768×524 尺寸。

## 模型发布会

`campaign.keynote` · 2026-12-14 自制，v0.22 已采用。舞台、灯架、扬声器、观众、主持人与摄影机由[模型脚本](../source/keynote/build.py)在 Blender 5.2.1 LTS 生成。无外部网格或贴图。签约专家复用[面谈人物](team.md#三维面谈室)，按需载入单个人物。阵营名与数据来自当前战役，现场[屏幕](../../packages/renderer/pressScreen.ts)按玩家选择排版。

运行 `npm run art:keynote` 重建[舞台](../runtime/keynote/stage.glb)与[静态图](../runtime/keynote/keynote-1.webp)。压缩模型 287,628 字节，32,826 个三角形，16 次基础绘制，glTF 校验没有警告或错误。静态图 1072 × 664，69,462 字节。模型与图片可随游戏分发。静态图使用通用屏幕与研发团队代表，不冒充当前受聘人物。旧版发布会插画继续用于竞赛复盘。

## 实战挑战

`campaign.challenges.01–05` · 2026-12-14 自制，v0.23 已采用。由[场景脚本](../source/challenges/build.py)用 Blender 5.2.1 LTS 建模，使用 Cycles 渲染。[季末签约](../runtime/challenges/challenges-1.webp)复用[凯的角色构件](../source/portraits/build.py)。[机房过载](../runtime/challenges/challenges-2.webp)、[混合专家](../runtime/challenges/challenges-3.webp)、[抢占市场](../runtime/challenges/challenges-4.webp)与[最后的发布](../runtime/challenges/challenges-5.webp)均为独立微缩场景。未使用外部网格或纹理，可随本游戏分发。

`campaign.challenges.06` · 2026-12-15 自制，v0.33 已采用。[终局翻盘](../runtime/challenges/challenges-6.webp)以双表盘、双启动键与四枚计数片表现最后四个月的竞速。使用同一脚本和摄影棚，无外部网格或贴图。

运行 `npm run art:challenges` 生成六张透明 WebP，每张 904 × 688，总计 290,376 字节。附加 `-- --last` 仅渲染和导出第六张。列表、目标与结算共用同一组插画，选关不创建额外的 WebGL 场景。
