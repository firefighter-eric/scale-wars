# 工程与技术栈

使用 Node.js 24.2+、npm workspaces、TypeScript、React、Vite 与 Zustand。存储采用 Zod 和 Dexie。版本以根目录 [package.json](../../package.json) 和锁文件为准。[实时园区](../decisions/0003-campus-rendering.md)使用 Three.js、React Three Fiber 与 Drei。平台选型见 [ADR-0002](../decisions/0002-shared-client.md)。

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 按锁文件安装依赖 |
| `npm run dev -- --host 127.0.0.1` | 启动本地试玩 |
| `npm run check` | Node 测试、类型检查和生产构建 |
| `npm run simulate` | 用固定策略与种子比较对局 |
| `npm run simulate:tenders` | 比较两种路线、三个区域与三档报价。加 `-- --timed` 限制为中后期有望提前发布的时机 |
| `npm run simulate:routes -- 1` | 比较第六阶段目标。以 0、1、2、3 分别指定保密、论文、开源、授权 |
| `npm run format` | 格式化源码 |
| `npm run standalone` | 将脚本、样式、地图、图像和字体打包进单个 HTML |
| `npm run preview` | 本地预览已生成的 dist |
| `npm run qa:web` | 本机创建一次性试玩地址，用已登录的 Chrome 打开它，验证打包后的游戏 |
| `npm run desktop:run` | 构建并启动桌面客户端 |
| `npm run desktop:test` | 使用已构建的 dist，在原生桌面客户端中验证交互并截图，写入 output/qa |
| `npm run desktop:campaign` | 在桌面版操作真实界面，完整打完两局，验证两类结局与复盘。先构建 dist |
| `npm run desktop:competition` | 桌面客户端中验证排名、追踪、抢发、地图互动及强制发布时重载 |
| `npm run desktop:competition -- --map` | 验证 18 种窗口布局中地图标记、标签和缩放控件的点击位置 |
| `npm run desktop:tenders` | 验证区域机房、地图控件、单次开价、归还、读档与失标后的行动 |
| `npm run sample` | 按游戏规则生成可导入的 `output/Scale-Wars-Campus.json` 扩建局和 `output/Scale-Wars-Launch.json` 发布会 |
| `npm run desktop:challenges` | 验证五关满星、失败与重试、分享链接、页面重载与战役隔离。追加 `-- --layout` 逐关检查不同窗口下的合成画面 |
| `npm run desktop:launch` | 验证发布会、同行估算、两条时间线和两次实战结局 |
| `npm run desktop:guide` | 走完开局指引并检查实际扣费和首次发布暂停。追加 `-- --brands` 遍历阵营与窗口 |
| `npm run desktop:bench` | 实测投入试算、应用、立项、降级与读档。追加 `-- --gallery` 检查十个展品，`-- --mentor` 验证已签专家回到专项 |
| `npm run desktop:interview` | 验证面谈、竞聘、切换分工与静态画质。追加 `-- --cast` 在五场开局中逐个检查所有角色 |
| `npm run desktop:calendar` | 验证按月暂停、途中决策、经营跳转与会话重置 |
| `npm run desktop:hall` | 在桌面实测设备点选、置换和跨房建设，对照投运预览与实际负载 |
| `npm run desktop:audio` | 在静音的桌面测试窗口中采样真实 Web Audio 输出并检查焦点和重载，先构建 dist |
| `npm run audio:preview` | 在本地生成日景、夜景、地图和尾声的立体声试听文件 |
| `npm run desktop:medals` | 在桌面打开、重载、导入和检查里程碑，先构建 dist |
| `npm run desktop:controls` | 通过原生按键事件和测试窗口内的模拟手柄操作游戏直至结算，先构建 dist |
| `npm run desktop:render` | 用已构建的 dist 统计绘制调用，测试镜头与静态画质、上下文中断与恢复 |
| `npm run desktop:portable` | 从网页共用的文件格式导入桌面战役，验证写出、回读、替换与取消。先构建 dist |
| `npm run desktop:campus` | 在独立测试分区加载后期战役，检查楼层变化、镜头、PNG 生成和控件遮挡，先构建 dist |
| `npm run desktop:pack` | 构建本机桌面包，追加 `-- win32`、`-- linux` 指定目标 |
| `npm run desktop:dist -- all` | 在 Mac 生成三份试玩压缩包并解压校验，见下文 |
| `npm run art:fonts` | 重新收集汉字与标点，生成[离线字体](../../assets/registry/han.md)。需要 npm 和 uv |
| `npm run art:campus` | 从 Blender 源稿重建园区、校验 GLB 与生成预览，见[资源登记](../../assets/registry/bay.md) |
| `npm run art:challenges` | 用 Blender 重建[五件关卡模型](../../assets/registry/stories.md#实战挑战)和透明插画 |
| `npm run art:keynote` | 生成[模型发布会](../../assets/registry/stories.md#模型发布会)的舞台和静态图 |
| `npm run art:interview` | 生成[面谈角色与场景](../../assets/registry/team.md#三维面谈室)的三维模型和静态图层 |
| `npm run art:calendar` | 从 Blender 重建日历台钟插图 |
| `npm run art:hall` | 用 Blender、glTF Transform 和 Sharp 生成机房模型与五种装机状态的透明渲染 |
| `npm run art:portraits` | 渲染并转换[专家肖像](../../assets/registry/team.md) |
| `npm run art:prototypes` | 从同一批科研展品重建十个独立 GLB，保留活动部件的原点 |
| `npm run art:disciplines` | 渲染[十个分支展品](../../assets/registry/disciplines.md) |
| `npm run art:medals` | 渲染[十六枚战役徽章](../../assets/registry/bay.md#战役徽章) |
| `npm run art:regions` | 渲染[三处区域机房](../../assets/registry/bay.md) |
| `npm run art:stories` | 重建[六幅战役场景](../../assets/registry/stories.md) |
| `npm run icons` | 从原创矢量标记重新导出桌面图标 |

首次运行桌面版如缺少 Electron 二进制文件，运行 `node node_modules/electron/install.js`。应用产物保存在忽略目录 output。

## 桌面试玩包

在 macOS 上运行 `npm run desktop:dist -- all`。使用系统 zip、unzip、tar、plutil、codesign，首次打包需要取得目标 Electron 运行时。若只要一个包，将 all 换成 darwin、win32 或 linux。直接运行 `npm run desktop:pack` 可以跳过分发检查，保留可运行目录。

Apple Silicon 构建机上输出以下文件。其他平台构建和验收边界见 [ADR-0005](../decisions/0005-desktop-builds.md)。

| output 下的文件 | 用法 |
| --- | --- |
| `Scale-Wars-版本-macos-arm64.zip` | 解压后打开 Scale Wars.app。仅作本机验收，未经开发者证书签名和公证 |
| `Scale-Wars-版本-windows-x64.zip` | 解压完整目录，打开 Scale Wars.exe。保留 resources、locales 和动态库 |
| `Scale-Wars-版本-linux-x64.tar.gz` | 解压后运行目录中的 `./scale-wars`，保留执行权限 |
| `Scale-Wars-版本-SHA256.txt` | 在 output 目录中运行 `shasum -a 256 -c 文件名`，用于检测传输差异。指定单个目标时文件名附带目标名 |

[验包](../../tools/bundle.ts)逐项核对构建目录与 app.asar、系统架构、图标及版本。[分发工具](../../tools/distribution.ts)比较压缩前与解压后的每个文件、可执行位、符号链接，并在对应主机用 `--verify-installation` 打开内存分区，核对版本、3D 或替代视图、科技树和字形。测试版不带 Steamworks、商店账号、更新器或 Steam 云存档。独立设备间用 JSON 存档迁移。

## 如何升级

1. 确认升级动机与兼容范围，先保留一个可比较的测试或存档样本。影响平台、架构或存档时写 [ADR](../decisions/README.md)。
2. 将依赖声明、锁文件、必要迁移和工程说明放在同一个 PR。依赖版本以声明及锁文件为准。
3. 对比升级前后的构建、固定对局和旧存档加载结果，记录差异、未测项与回退方式。发布时更新[版本记录](../../CHANGELOG.md)。
