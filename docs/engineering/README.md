# 工程与技术栈

v0.1 使用 Node.js 24.2+、npm、TypeScript、React、Vite 和 Canvas/SVG。依赖版本以根目录 package.json 和 package-lock.json 为准。选择依据见 [ADR-0001](../decisions/0001-web-simulation.md)。

| 命令 | 用途 |
| --- | --- |
| `npm ci` | 按锁文件安装依赖 |
| `npm run dev -- --host 127.0.0.1` | 启动本地试玩 |
| `npm run check` | Node 测试、类型检查和生产构建 |
| `npm run simulate` | 用固定策略与种子比较对局 |
| `npm run format` | 格式化源码 |
| `npm run standalone` | 将脚本、样式、地图、图像和字体打包进单个 HTML |
| `npm run preview` | 本地预览已生成的 dist |

## 如何升级

1. 确认升级动机与兼容范围，先保留一个可比较的测试或存档样本。影响平台、架构或存档时写 [ADR](../decisions/README.md)。
2. 将依赖声明、锁文件、必要迁移和工程说明放在同一个 PR。依赖版本以声明及锁文件为准。
3. 对比升级前后的构建、固定对局和旧存档加载结果，记录差异、未测项与回退方式。发布时更新[版本记录](../../CHANGELOG.md)。
