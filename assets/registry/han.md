# 离线中文字体

`ui.han` · 2026-12-14，v0.24 采用。用在网页、单文件和桌面端的中文字体回退。保留系统苹方与微软雅黑优先级。与 Space Grotesk 配合。

- 字形来自 [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 的常规、粗体两款静态字体。使用 npm 的 [@expo-google-fonts/noto-sans-sc 0.4.4](https://www.npmjs.com/package/@expo-google-fonts/noto-sans-sc/v/0.4.4)，仅提取字体及包内 LICENSE_FONT。原始署名为 Adobe 2014–2021。派生文件重命名为 Scale Wars Han，随包提供完整 [SIL OFL 1.1](../../public/Scale-Wars-Han-OFL.txt)。
- [整理字符](../../tools/fonts.ts)后按 SHA-512 校验源包。[生成脚本](../source/fonts/build.py)使用 FontTools 裁剪并重命名，按解码后的字形映射检查缺字，输出 [400](../runtime/fonts/han-400.woff2) 与 [700](../runtime/fonts/han-700.woff2) 两个 WOFF2。字符与哈希见[字形清单](han.json)。无 AI 生成字体。
- v0.25 更新操作指南后重新生成字形，在按键表内检查新加入的「焦」和「鼠」。
- 只有新增字符时才需要运行 `npm run art:fonts`。该命令使用 npm 和 uv，源包放在忽略的缓存目录。普通构建直接读取已登记文件。[测试](../../tests/fonts.test.ts)检查正文、字重与许可。旧的未用字可在下一次重建时移除。
- 字体子集覆盖本版固定文案。引入外部名称、本地化包或自由文本前需要重新评估。
