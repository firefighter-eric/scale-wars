# 科研展品

`research.disciplines.01–10` · v0.7 已采用，2026-12-14。自制，随游戏分发。没有使用外部模型、图像、贴图或品牌标志。模型为虚构的展品，承担分支导航、搜索结果与技术详情的视觉识别。

[十个模型的源稿](../source/disciplines/build.py)与机房和肖像共用[几何工具](../source/campus/geometry.py)和[摄影棚](../source/campus/studio.py)。在 Blender 5.2.1 LTS 环境运行 `npm run art:disciplines`，重建本地 .cache/art/disciplines.blend、独立透明渲染和[十个 WebP](../runtime/disciplines/)。[导出脚本](../../tools/illustrations.ts)使用 Sharp 转码。

按[科技分支编号](../../content/tech.ts)加一取用文件编号。顺序独立于分支的显示排序。[自动测试](../../tests/atlas.test.ts)检查每个文件尺寸、透明通道、体积和唯一性。
