# 科研展品

`research.disciplines.01–10` · v0.7 已采用，2026-12-14。自制，随游戏分发。没有使用外部模型、图像、贴图或品牌标志。模型为虚构的展品，承担分支导航、搜索结果与技术详情的视觉识别。

[十个模型的源稿](../source/disciplines/build.py)与机房和肖像共用[几何工具](../source/campus/geometry.py)和[摄影棚](../source/campus/studio.py)。在 Blender 5.2.1 LTS 环境运行 `npm run art:disciplines`，重建本地 .cache/art/disciplines.blend、独立透明渲染和[十个 WebP](../runtime/disciplines/)。[导出脚本](../../tools/illustrations.ts)使用 Sharp 转码。

按[科技分支编号](../../content/tech.ts)加一取用文件编号。顺序独立于分支的显示排序。[自动测试](../../tests/atlas.test.ts)检查每个文件尺寸、透明通道、体积和唯一性。

## 三维展品

`research.prototypes.01–10` · v0.20 已采用，2026-12-14。[科研实验台](../../packages/ui/Workbench.tsx)使用与缩略图相同的原创造型和颜色。可随游戏分发。

执行 `npm run art:prototypes`。同一个 Blender 脚本按实际转轴分开风扇、载板、镜头、托盘和其他零件，生成[十份压缩网格](../runtime/prototypes/)。运行时仅为当前分支加载一份。组件拥有独立材质，[拆解动作](../../packages/renderer/prototypeModel.ts)仅修改克隆节点。关闭动画后手动旋转和拆解仍可用。图形不可用时沿用透明 WebP，保留经营操作。

[校验](../../tests/workbench.test.ts)解码所有展品，检查旋转与拆解时顶点是否出框，以及复位后的轴心。静态插图使用独立导出命令，不批量加载模型。
