# 各平台入口

- [Web](web/main.tsx) 启动共享游戏，Vite 将网页打包进根目录 dist。Vercel 和桌面客户端读取同样的产物。
- [桌面](desktop/main.cjs) 使用 Electron 安全上下文。本地自定义协议仅在游戏包内解析文件，游戏界面无法直接访问 Node。macOS、Windows 与 Linux 由[打包程序](../tools/desktop.ts)输出到 output/desktop。[发行检查](../tools/distribution.ts)生成试玩压缩包，在重新解压的副本上验证平台和资源。未关联 Steam App ID 或发行账号。
- iOS 仅预留 [Platform 接口](../packages/platform/index.ts)、可替换存储、触感回调与触摸布局。后续可在 apps/mobile 引入 Capacitor。

构建和验证见[工程说明](../docs/engineering/README.md)。模拟存档在本机按来源和应用隔离。
