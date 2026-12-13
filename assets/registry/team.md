# 专家肖像

`people.portraits.01–18` · v0.6 已采用，2026-12-14。用于人才市场、在职专家和团队管理。十八个角色均为原创，允许随项目分发。未使用照片、扫描、真人肖像或第三方角色模型。

- [人物造型与材质](../source/portraits/build.py)定义面部轮廓、发型、服装、眼镜和配件。与机房共用[摄影棚](../source/campus/studio.py)和[几何工具](../source/campus/geometry.py)。[角色内容表](../../content/talent.ts)以 art 序号选择肖像。
- 用 Blender 5.2.1 LTS 运行 `npm run art:portraits`。源工程生成在本地 .cache/art/portraits.blend。重建会改写这个文件。每人使用正交相机独立渲染，随后[转成透明 WebP](../../tools/illustrations.ts)，[导出文件](../runtime/portraits/)随网页、离线和桌面包一起交付。
- 自动测试检查尺寸、透明度、体积、唯一性和角色对应关系。交互验收检查小头像的轮廓、肩部裁切、材质穿插和深色背景对比度。

## 三维面谈室

`people.cast.01–18` 和 `people.office` · v0.19 已采用，2026-12-14。角色沿用同一套原创肖像方案，办公室、家具、窗景与游戏标志均由本项目制作，可随游戏分发。每人独立下载，共用面谈场景。

- 运行 `npm run art:interview`。Blender 5.2.1 LTS 根据[角色脚本](../source/portraits/build.py)分别导出躯干、头部与眼睛节点，根据[布景脚本](../source/interview/build.py)生成办公室、窗景和透明桌面。源文件与中间产物留在本地 .cache/art/。输出[角色模型](../runtime/cast/)和[室内模型与前后景](../runtime/interview/)。
- [模型转换](../../tools/glb.ts)保留轴心，将顶点颜色与 Meshopt 压缩打入 GLB。网页和桌面端的[场景组装](../../packages/renderer/interviewModel.ts)把眼睛附回头部，转头、眨眼、点头时保持相对位置。关闭实时渲染时沿用已有透明肖像与两层布景。
- [人物校验](../../tests/interview.test.ts)检查每个模型的压缩大小、唯一性、层级、眨眼和原型复用。验收时检查眼镜、耳机和发型是否跟随动作，以及日夜照明、低画质和失去图形上下文后操作是否可继续。
