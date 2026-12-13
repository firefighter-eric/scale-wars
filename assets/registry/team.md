# 专家肖像

`people.portraits.01–18` · v0.6 已采用，2026-12-14。用于人才市场、在职专家和团队管理。十八个角色均为原创，允许随项目分发。未使用照片、扫描、真人肖像或第三方角色模型。

- [人物造型与材质](../source/portraits/build.py)定义面部轮廓、发型、服装、眼镜和配件。与机房共用[摄影棚](../source/campus/studio.py)和[几何工具](../source/campus/geometry.py)。[角色内容表](../../content/talent.ts)以 art 序号选择肖像。
- 用 Blender 5.2.1 LTS 运行 `npm run art:portraits`。源工程生成在本地 .cache/art/portraits.blend。重建会改写这个文件。每人使用正交相机独立渲染，随后[转成透明 WebP](../../tools/illustrations.ts)，[导出文件](../runtime/portraits/)随网页、离线和桌面包一起交付。
- 自动测试检查尺寸、透明度、体积、唯一性和角色对应关系。交互验收检查小头像的轮廓、肩部裁切、材质穿插和深色背景对比度。
