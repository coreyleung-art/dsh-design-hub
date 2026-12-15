# 移动规范真实验收记录 · 2026-12-15

对应版本：设计中心 `2.31.0` 验收，发现的导出问题修复后发布 `2.31.1`。验收目标是把“导出文件存在”推进到“页面可交互、原生工具链可编译”。

## 1. Web「移动规范」页人工点检

方式：在实际运行的 DSH 桌面窗口中打开「设计中心」→「移动规范」标签页，通过可访问控件操作并查看真实渲染。

| 检查 | 结果 |
|---|---|
| 「移动规范」Tab 可进入并渲染标题、包版本与三端按钮 | 通过 |
| 切换 iOS / Android / HarmonyOS，平台档案、12 槽置信度与引擎内容随之更新 | 通过（三端均实际切换） |
| 三端令牌数为 63 / 115 / 63，令牌包版本 `2026.12.1` | 通过 |
| 在 HarmonyOS 下选择「登录与注册」模板 | 通过；页面显示身份/验证流程、状态、A11y、当前平台适配与逐项解析令牌 |
| 模板解析令牌含 `color.fgMuted = #00000099`、`color.on.brand = #FFFFFF` 等证据状态 | 通过 |

发现的可改进点（不阻塞本版本发布）：平台概览里的许可/引擎说明和未确认项文字较长，在 1282×821 窗口中信息密度偏高；后续可把引擎详情、未确认项做成可折叠区，并把原始证据状态码本地化。本次没有把“页面可用”夸大为自动化视觉回归通过——浏览器截图服务仍受本机 Chrome headless 环境限制。

截图证据保存在本机验收目录（`acceptance-2026-12-15/web-mobile-ios.png`、`web-mobile-harmonyos.png`、`web-mobile-harmonyos-template.png`），因截图中包含桌面侧栏会话信息，不提交到公开仓库。

## 2. 原生工具链真实验收

验收脚本：`node scripts/native-acceptance.mjs --out <dir>`。实际使用的工具链：

- Android SDK build-tools **35.0.0** 的 `aapt2`（2.19-11948202）与 `platforms/android-36/android.jar`。
- HarmonyOS Command Line Tools **26.0.1.450**：hvigor **6.26.22**、SDK API **26**、HarmonyOS 6 工具链，Node 运行时由环境脚本提供。
- JDK 17 仅用于本机环境检查；本验收不运行 Gradle / 应用逻辑，只编译资源与 ArkTS。
- `swiftc` **未安装**，因此 iOS 输出只做了自动化结构检查，没有伪称编译通过。

| 检查 | 实际结果 |
|---|---|
| 三端移动包导出（DTCG/CSS/Swift/Android XML/ArkTS） | 每端 11 个文件，全部由 `exportMobileTokens` 生成 |
| Android `aapt2 compile` + `aapt2 link`：Android 档案导出的 XML | 通过；APK 资源包 8,743 bytes；115 个 `pilot_*` 资源符号 |
| Android `aapt2`：iOS 档案导出的 Android XML | 通过；5,423 bytes；63 个 `pilot_*` 资源 |
| Android `aapt2`：HarmonyOS 档案导出的 Android XML | 通过；5,291 bytes；63 个 `pilot_*` 资源 |
| Android 资源实际解析 | 存在 `color/pilot_color_brand`、`dimen/pilot_touch_target_min`、`dimen/pilot_space_md` 等；含 alpha 的颜色已转换为 `#AARRGGBB` |
| HarmonyOS `hvigor assembleHap`：严格 ArkTS + Resource 编译 + Packing | **BUILD SUCCESSFUL**；生成未签名 HAP `29,379 bytes`；真实引用 `designTokens.color/text/space/radius/touch` 与 `$r('app.color.pilot_color_brand')` |
| Swift `swiftc` 编译 | **跳过**：本机无 Swift 工具链；仅做生成物结构断言 |

> 说明：HarmonyOS 验收工程为脚本生成的最小 Stage 工程（非官方模板复制），仅用于验证导出代码的资源/类型语法，不代表已在真机运行；HAP 未签名，无设备安装步骤。

## 3. 真实编译发现并修复的问题

1. **原生颜色通道顺序错误（会静默改变透明度）**
   - DTCG/CSS 使用 `#RRGGBBAA`；Android 资源与 ArkUI `ResourceColor` 使用 `#AARRGGBB`。
   - 旧导出把 `font_primary = #000000E5` 原样写入 Android XML / ArkTS；语法可编译，但在原生端会被解释为 alpha `00` 的透明色或错误颜色。
   - 修复：新增仅在原生导出边界使用的 `argbHex`；Android `values` / `values-night`、HarmonyOS `DesignTokens.ets` 与 `color.json` 输出 ARGB；DTCG/CSS/Swift 保持并注明 RGBA。`font_primary` 浅色现为 `#E5000000`、深色为 `#E5FFFFFF`；iOS `secondaryLabel` 在 Android XML 中为 `#993C3C43`。
2. **严格 ArkTS 不接受的导出写法**
   - 首次 `hvigor` 编译返回 14 个错误：`as const` 不支持（`arkts-no-as-const`）和未类型化对象字面量（`arkts-no-untyped-obj-literals`）。
   - 修复：`DesignTokens.ets` 改为显式 `interface` 定义各分组类型 + 每个分组常量显式类型注解 + 根 `designTokens: MobileDesignTokens`。保持调用方式 `designTokens.color.brand` 不变。
3. 回归覆盖：`tests/mobile.test.mjs` 增加 ARGB/RGBA 顺序、严格 ArkTS 接口、DTCG 节点无丢失等断言，当前 **156 项检查通过**。

## 4. 复现方式

```powershell
# 1) 常规验证
node scripts/verify.mjs

# 2) 原生验收（有工具链时）
#    Android: 设置 ANDROID_HOME 指向包含 build-tools 与 platforms 的 SDK
#    HarmonyOS: 先加载自带的环境脚本，使 hvigorw 与 DEVECO_SDK_HOME 可用
node scripts/native-acceptance.mjs --out D:\acceptance\mobile-native
```

脚本会生成 `exports/<platform>/…`、Android APK、HarmonyOS 工程与 `entry-default-unsigned.hap`、构建日志及 `native-acceptance-report.json`。缺少工具链的检查标记为 `SKIP`，不会被计为通过。`npm run test:native` 为同一入口。

## 5. 仍未验证的范围

- iOS Swift 真实编译（需 macOS/Xcode 或本机安装 Swift 工具链）；Swift 常量目前只有结构检查。
- 三端真机/模拟器上的实际渲染、系统字体缩放、动态色、安全区与手势体验；编译通过不等于运行体验通过。
- Web 面板截图自动化回归（本机 headless Chrome 环境依赖问题仍未解决）与移动 Tab 的信息密度优化。
- HarmonyOS `vp` 官方排版表到 ArkUI `fp` 运行时的字号换算、Android 动态色在真实设备上的最终 hex；这些仍按调研记录保留为需真机复核项。
