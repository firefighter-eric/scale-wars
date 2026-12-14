# 海湾园区

2026-12-14 · 自制，v0.4 已采用。全部几何、顶点配色、岸线、HUD 图标和交互音由项目脚本生成，无外部模型、纹理或录音。楼体使用游戏自有标记，场景不对应真实地址。品牌标记和首版实验室插画的来源另见[既有记录](campus.md)。

| ID | 来源与使用 |
| --- | --- |
| campus.bay | [建模脚本](../source/campus/build.py)和[后处理](../../tools/campus.ts)生成 [GLB](../runtime/campus.glb)，供园区与镜头交互使用 |
| campus.poster | 同一工程的 Cycles 正交渲染导出为 [WebP](../runtime/campus.webp)，加载中或关闭 3D 时显示，不代表动态机柜数量 |
| campus.posterVariants | v0.13 自制，沿用上述 Blender 工程。横屏[夜景](../runtime/campus-night.webp)和竖屏[日景](../runtime/campus-tall.webp)、[夜景](../runtime/campus-night-tall.webp)，支持离线使用。材质、补光和构图仅用于静态图 |
| campus.shore | [海岸轮廓](../source/campus/coast.py)计算[水深纹理](../runtime/shore.png)，用于着色器中的浅海与泡沫 |
| hud.dock | [矢量绘制](../../packages/ui/DockArt.tsx)，六个经营入口，前四个也用于建筑标签 |
| audio.ui | [Web Audio 合成](../../packages/game-client/sound.ts)，首次交互启用，设置中可关闭 |

使用 Blender 5.2.1 LTS，执行 `npm run art:campus`，可通过 BLENDER_BIN 指定可执行文件。仓库保留程序源稿与游戏需要的运行时资产。便于查看和手工探索的 .blend 在 .cache/art 中，重建会改写它。材质和几何见[网格工具](../source/campus/geometry.py)、[园区建筑](../source/campus/campus.py)。

以米为绘制单位，Blender Z 向上，glTF Y 向上。模型包含可独立切换的 Bank0 至 Bank3、风机 Rotor、冷却风扇 Chiller、通勤车 Shuttle 与其他独立节点。量化只影响网格，父级锚点保持不变。压缩前、解码后均经 glTF Validator 检查。自动预算以模型检查脚本及[资产测试](../../tests/renderer.test.ts)为准。

v0.26 将总部标牌改为[观测站](../source/campus/observatory.py)轮廓。正面使用阵营灯色，侧面恢复窗格。园区模型含 120,144 个三角形，压缩后 1,762,076 字节。静态横竖屏日夜渲染和使用同一标牌的场景同步导出。

## 日历台钟

2026-12-14 · v0.18，自制 `campaign.calendar`。纸页、支架、装订环和指针钟均由[模型脚本](../source/calendar/build.py)生成，无外部模型或图片。执行 `npm run art:calendar` 可重建 .cache/art/calendar-1.blend 和[透明插图](../runtime/calendar/calendar-1.webp)。用于日历标题区，可随游戏分发。

## 机房剖面

2026-12-14 · `compute.hall` 已用于算力中心。自制机房、冷却器、工程师与管线，可随游戏分发，未使用第三方模型或图像。参见[场景源稿](../source/hall/build.py)、[灯光与相机](../source/campus/studio.py)及[导出脚本](../../tools/illustrations.ts)。

v0.17 使用同一源稿导出[机房模型](../runtime/hall/hall.glb)与[静态机房图](../runtime/hall/)，无需外部素材。运行 `npm run art:hall` 重建，并保留 .cache/art/hall.blend。独立节点保留两台风扇和四组机柜的轴心、供电模块、冷却阀、安装架和待投运货箱。五张透明 WebP 对应单间的零至四组设备。实时与静态图共用正交镜头和[点选区域](../../packages/renderer/hall.ts)。

## 园区扩建

2026-12-14 · v0.10，`campus.bay` 增加[同源网格](../source/campus/expansion.py)。Gallery 为总部斜撑层，Library 为木格栅层，Survey 为圆形科研层，BladeDeck 为机房层。每个只存一套几何，第二层在运行时共享。另有抛物面天线 Dish、塔吊 Construction、吊臂 Jib、吊索 Cables 与货箱 Delivery。预览图按开局规格隐藏扩建和施工构件。通过[装配与驱动](../../packages/renderer/model.ts)在读档时恢复。

## 区域租约

2026-12-14 · v0.11，`compute.regions` 为三套自制 Blender 机房。雪山风电、滨海交换、城市通信均为游戏设定，未使用实景图片或第三方模型。自制场景可随游戏分发。地图底图按[原有记录](campus.md)署名。

运行 `npm run art:regions` 可从[建模脚本](../source/regions/build.py)、[灯光](../source/campus/studio.py)和[导出工具](../../tools/illustrations.ts)生成 .cache/art/regions.blend，并重建[三幅透明 WebP](../runtime/regions/)。[地图](../../packages/ui/LeaseMap.tsx)和[竞价面板](../../packages/ui/Tenders.tsx)共用渲染图。

## 战役徽章

2026-12-14 · v0.15，`campaign.medals` 为四组十六枚自制徽章。几何、金属边缘、珐琅色与图案由 [Blender 脚本](../source/medals/build.py)生成，未引用第三方图案、纹理或商标，可随游戏分发。

运行 `npm run art:medals` 生成本地 .cache/art/medals.blend 和[十六张透明图](../runtime/medals/)，每张为 324 × 324 WebP。由[内容表](../../content/medals.ts)的 art 指定编号。[展柜和临时提示](../../packages/ui/MedalRoom.tsx)共用一套素材。

## 海湾来信

2026-12-14 · v0.16，`audio.bay` 与 `audio.ui` 为自制音乐和音效。使用[原创乐谱](../../content/score.ts)、[合成乐器](../../packages/game-client/instruments.ts)和 [Web Audio 播放器](../../packages/game-client/sound.ts)。无第三方歌曲、音色库或采样，可随项目分发。

32 小节，84 BPM。三种配器为晴湾、星潮和长波，分别对应日间、夜间与全球地图。背景音乐按需启用。六种单声道音色在本地以 24 kHz 合成，使用音高变换、左右声像和一次延迟混合。事件提示音独立于配乐音量。执行 `npm run audio:preview` 可生成约 91 秒的双声道试听 WAV。

## 可编辑的海湾园区

2026-12-14 · `campus.studio` 使用同一套原始网格、[昼夜光源](../source/campus/dusk.py)与[游戏内运动](../../packages/renderer/model.ts)。[取样工具](../../tools/studio.ts)读取开局和扩建战役，每秒取八个关键帧，写入建模缓存。[Blender 脚本](../source/campus/tour.py)将轴心从 Y 向上转换为 Z 向上，以每秒 24 帧还原五处镜头。两个场景的相机回到原构图，车船和吊钩仍按实际时间前进。离线水面使用程序纹理，和实时材质略有差异。

运行 [art:studio](../../docs/engineering/README.md#可编辑园区) 在本地生成可编辑的 .blend。两套场景的物体与材质均在文件内。运行时无需下载或读取此工程。[工程校验与海报导出](../source/campus/review.py)在新进程中打开工程。加上 `-- --posters` 可分别导出日间开局和夜间扩建的 4K PNG，不写入源文件路径。

## 海湾巡览演示

2026-12-14 · `campus.reel`。以本项目的实时园区、界面及室内模型录制，片头与片尾叠加游戏标记和文字。游戏中的品牌与标记沿用各自的来源和范围。配乐从《海湾来信》的日景、地图、夜景各取八小节，并按剧情加入游戏提示音。无外部影片、配音或采样。

[分镜与交互](../../tools/desktop-reel.cjs)由游戏画面生成 14 章实机演示，使用[中文解说字幕与重新编排的原声](../../tools/reel.ts)。按[工程说明](../../docs/engineering/README.md#实机演示)生成本地 MP4，不随网页或桌面包分发。
