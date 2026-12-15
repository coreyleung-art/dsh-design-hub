# HarmonyOS / HarmonyOS NEXT 设计规范、设计引擎与设计资源调研报告

> 项目：设计中枢移动端规范升级（Design Hub）　调研员：research-harmony  
> 访问日期：2026-12-15（Asia/Shanghai）　生成时间：2026-12-15T19:36:18+08:00  
> 机器可读交付：[harmony.json](./harmony.json)（合法 JSON；含 199 个令牌条目、38 个来源、7 个引擎/框架、34 条交互规则、8 个原创模板、14 项未确认/冲突项）。本报告与 JSON 配套，逐条原始名、原始值、单位、范围、证据、再分发判定以 JSON 为准。

---

## 1. 执行摘要

1. **可立即纳入规范库的核心数值证据充分**：8vp 基础网格（更小控件可对齐 4vp）；窗口宽度 4/8/12 列栅格（断点 600vp、840vp，栅格最大使用宽度 2220vp）；系统通用圆角 4/8/16/20/32vp；手机主力触控热区**推荐 48vp×48vp、必须不小于 40vp×40vp**；浅色正文推荐 >4.5:1、深色正文推荐 >5:1；14 种手机排版样式与 1 种穿戴专用样式；系统默认色与深色主题色值；动效时长、曲线、底栏、列表、半模态尺寸矩阵。
2. **原生特色在“材质/光感”与“一多窗口”**：HarmonyOS Design 有明显的空间层次、光感与窗口自适应体系。标题栏/底部页签的模糊背板、渐变模糊层（32vp/16vp）、1px 边界分割线、沉浸光感 5 档枚举及场景推荐、半模态在不同设备上的多档尺寸，是区别于 iOS/Android 的专有语义层。
3. **字号、间距不能机械套用单一网格**：间距同时存在 8vp/4vp 主网格与 2vp 主次文本微间距；排版表单位为 vp，ArkUI `fontSize` 默认单位是 fp；官方建议文本字号随系统设置缩放。Design Hub 需要允许“小型微间距例外”并把文字缩放适配作为独立验收项。
4. **三处必须谨慎的冲突/缺口**：
   - **页面背景色深色值冲突**：色彩文档正文说深色下 Primary/Secondary 背景“默认都为黑色”，但同页全量表却给出 `background_primary` Dark `#ffe5e5e5`、`background_secondary` Dark `#ff191a1c`。不能据此生成正式 `bg` 暗色令牌。
   - **字号口径张力**：排版表 `Caption_M` 在手机为 10vp，而通用 UX 体验标准推荐手机/折叠/平板文本不小于 12vp。模板默认使用 `Caption_L=12vp`，不将 10vp 用作关键说明。
   - **阴影/模糊数值缺口**：现行设计文档给出材质建议与场景枚举，但未给可直接复用的当前版浮层阴影、blur radius、opacity 数值。旧版归档的阴影数值已排除，不写入令牌。
5. **引擎与许可**：ArkTS 声明式开发是首选；DevEco Studio 6.1.1(24) 是专有 IDE/SDK 套件；OpenHarmony `arkui_ace_engine` 经两处仓库 API 与 LICENSE 原文核验为 **Apache-2.0**；`harmonyos/samples`、`applications_app_samples` 为 Apache-2.0；`openharmony/docs` 元数据显示 CC-BY-4.0。官方设计资源、HarmonyOS Sans 字体文件、Symbol 图标导出物与 HDS 资源的再分发许可**未核实**，一律不打包。三方 Flutter/RN 鸿蒙适配仓库分别显示 BSD-3-Clause/MIT，但均为社区适配而非上游官方支持。
6. **原创模板目录**：已给出 onboarding、sign-in、home/tabs、list-detail、settings、bottom sheet、checkout、feedback 八个原创模板的结构、所需令牌与合规注意点；不复刻官方页面、字体、图标或截图。

---

## 2. 方法、证据等级与版本口径

- 主要使用 `web_search` 定位官方页面，再用 `web_fetch` 抓取华为开发者文档。华为文档页面为前端动态渲染，直接抓取 HTML 只返回“文档中心”；页面 HTML 的 `alternate text/markdown` 暴露了官方 `.md` 正文地址，因此设计页面均以**官方 `.md` 正文**核验数值（JSON 中 `sources[].fetchedUrl` 保留实际抓取地址）。
- 安全区、颜色等页面正文过长时，用只读脚本从已抓取正文中抽取原始表格字段，未改动任何官方内容。官方页面上的 `#ff...` 色值保留 ARGB 原始大小写。
- 仓库与许可：Gitee API `/api/v5/repos/<owner>/<repo>`、GitHub API `/repos/...`、官方 raw LICENSE/README、AtomGit/GitCode 仓库页面。未进行代码克隆、编译或真机测试。
- 证据等级：
  - **A｜官方设计文档明确值**：官方现行设计/体验文档正文直接读到；本报告 199 个令牌全部属此类（`evidenceType="官方设计文档明确值"`）。其中 `vp` 单位为原表明示或按同页示例上下文判定，已在 `notes` 说明。
  - **B｜官方文档/仓库元数据**：版本、引擎能力、许可证等，来自官方工具文档、版本说明、仓库 API 与 LICENSE。
  - **C｜推断/提案**：跨端语义映射、模板组合、Design Hub 的槽位对齐；JSON 中集中放在 `crossPlatformMapping`、`templates`、`integrationRecommendations`，明确标注为提案，不混入官方令牌。
- **版本口径**：当前访问到的设计页标题/说明以 HarmonyOS NEXT 或 HarmonyOS Design 在线版为主，多数未标注具体 API 版本；本报告按“访问日在线文档快照”记录，不把它们说成某一 API 的冻结规范。仅底部页签明确提到 HarmonyOS 6.1 后分为平铺/悬浮；色彩表还给出独立的智能穿戴 Token 表（本报告只整合通用主表，未混用穿戴值）。旧版归档页面（V1 等）的数值未纳入。
- 搜索索引摘要只作为发现线索。唯二保留的“索引摘要、未直接抓正文”之处：ArkUI-X 概览文字（GitHub blob 直连超时，仓库元数据由 GitHub API 核实；索引摘要与官方 org 一致）；设计资源门户中的 Sketch/PIX 列表（动态页面正文未抓到，仅 meta 描述和标题已核验）。这些在 JSON 中显式标注了证据限制。

---

## 3. 官方设计规范发现

### 3.1 单位、网格、断点与安全区

**单位**（S01、S18、S26）：`vp` 为虚拟像素，随屏幕密度缩放以保持视觉体量一致；`fp` 默认 `1fp=1vp`，用户放大字体后 `1fp=1vp×scale`；ArkUI 长度入参默认单位 vp，而 `Text.fontSize` 默认单位是 fp，`px` 是物理像素、不随字体缩放。官方设计排版表却把文字尺寸列成 vp，这是设计文档与开发 API 的口径差，导出到 ArkTS 时应使用 fp/系统字号资源并真机验证（见 U08）。

**8vp 网格**（S01）：以 8vp 为基本单位规划元素尺寸、位置、对齐；更小控件（如图标）可对齐 4vp 子网格。移动优先：先保证最小屏内容/功能/布局完整，再向更大比例延展；避免固定像素布局，善用弹性、Blank、媒体查询、流式排版。

**窗口栅格与断点**（S01）：

| 应用窗口水平宽度 | 列数 | 列宽算法 |
|---|---|---|
| 0 ≤ w < 600vp | 4 Columns | 由窗口宽度扣除 margins/gutters 自动计算 |
| 600 ≤ w < 840vp | 8 Columns | 同上 |
| w ≥ 840vp | 12 Columns | 同上；栅格内容区最大使用宽度 2220vp，超出后左右留白 |

文档列出的栅格定义（后三条与宽度的逐项绑定原文没有逐一贴标签，按顺序是推断，数值本身明确）：

| 定义（原文顺序） | 类型 | 列数 | margin | gutter |
|---|---|---|---|---|
| 1 | 通用型 | 4 | 16vp | 8vp |
| 1 | 宽松型 | 4 | 16vp | 16vp |
| 2 | — | 8 | 24vp | 12vp |
| 3 | — | 12 | 32vp | 16vp |
| 4 | — | 12 | 32vp | 20vp |

要点：断点以**应用窗口宽度和宽高比**为参照，不是设备物理宽；分屏/多窗采用分屏后的窗口尺寸。设计还区分横向断点（窗口宽度）与纵向断点（宽高比，表示横向/方形/纵向比例窗口），但本次抓取正文未给纵向断点的完整数值表。标题栏文档 S11 另述 `Navigation Auto` 在窗口宽度 ≥600vp 时用 Split、<600vp 用 Stack。

**安全区**（S01、S09）：
- 安全区保证内容不被硬件挖孔、圆角、状态栏/导航条等截断或遮挡；手机默认避让顶部信号栏、底部导航条安全区与两侧 margin，键盘出现时预留空间；折叠屏避免在折痕/转轴区放关键信息；平板、穿戴按设备形态适配。
- 底部导航条：底部固定控件、输入键盘、底部悬浮按钮需向上抬高；可滚动内容可绘制到导航条下方，但滚到底时最后一项功能不可被挡住；弹出框/半模态要向上避让。
- 挖孔区：若重要信息/交互（底部/顶部页签、工具栏、标题栏、搜索框、输入框、按钮、关键文本等）与挖孔遮挡，必须局部避让；无可滚动内容、悬浮类控件等未遮挡时不必避让，也不能为避让造成不对称的大面积留白。
- **系统安全区高度是动态的，设计文档的屏幕边缘留白不是安全区高度**，实现时应调用系统安全区/避让能力，`extendSafeArea`/`expandSafeArea` 属开发实现话题。

**多设备屏幕边缘间隔 margin**（S02）：

| 设备 | 左右两侧 | 顶部 | 底部 |
|---|---|---|---|
| 手机 | 16vp | 36vp | 28vp |
| 折叠屏 | 24vp | 36vp | 28vp |
| 平板 | 32vp | 36vp | 28vp |
| 智慧屏 | 48vp | 27vp | 27vp |
| 穿戴 | 26vp | 20vp | 20vp |
| PC | 40vp | /（未给） | /（未给） |
| 智能座舱 | 48vp | /（未给） | /（未给） |

注意：设备形态定义的屏幕边缘 margin 与按窗口宽度算出的栅格 margin 可能不同（如折叠屏边缘规范 24vp，而其窄窗口下栅格 margin 可能按 <600vp 得 16vp）；实现前应明确以设备形态还是窗口栅格为准，并在具体断点/截图验收。

### 3.2 间距与圆角

**间距原则**（S02）：优先使用固定基数的倍数（如 4vp、8vp 体系）；按层级区分大小（层级越高/独立性越强间距越大）；同类元素一致；屏幕边缘固定安全边距。官方同时给出 2vp 的文本微间距，这是“4/8vp 体系”的明确微调例外，不宜把 2vp/6vp/10vp 扩散到卡片与控件大间距。

**系统间隔 Token**（S02，原表表头仅“数值”，单位按同页间距示例的 vp 计）：`Padding_level0=0`、`level1=2`、`level2=4`、`level3=6`、`level4=8`、`level5=10`、`level6=12`、`level7=14`、`level8=16`、`level9=18`、`level10=20`、`level11=22`、`level12=24`、`level13=26`、`level16=32`、`level17=34`、`level18=36`、`level19=38`、`level20=40`、`level21=42`、`level22=44`、`level23=46`、`level25=50`、`level26=52`、`level27=54`、`level28=56`、`level29=58`、`level30=60`、`level32=64`、`level33=66`、`level34=68`、`level35=70`、`level36=72`。JSON 选取 11 个核心档位（0/2/4/8/12/16/20/24/32/40/64）。注意原表没有 `level24` 等缺档，未擅自补齐 48。

**泛手机语义间距示例**（S02）：卡片间 12vp；有明显边界的控件上下/左右较大间隔 16vp；无明显边界普通间隔 8vp；主次文本上下间隔 2vp、左右间隔 8vp。

**圆角**（S03）：同层级/同类控件半径统一；半径与视觉/功能层级正相关，顶层浮层 > 小控件。

| 场景 | 半径 | 说明 |
|---|---|---|
| 系统超小圆角 | 4vp | 标签、角标、小型状态标识、迷你图标背景 |
| 系统小圆角 | 8vp | 图片、图标、小容器、列表内模块、基础功能控件 |
| 系统通用圆角 | 16vp | 通知卡片、普通卡片、内容容器、中型功能面板 |
| 系统大圆角 | 20vp | 按钮、菜单、选项卡、功能入口、高频交互控件 |
| 系统超大圆角 | 32vp | 半模态、大型弹出框、顶层浮层、重点展示容器 |

系统圆角 Token 全量：`corner_radius_none=0`、`level1=2`、`level2=4`、`level3=6`、`level4=8`、`level5=10`、`level6=12`、`level7=14`、`level8=16`、`level9=18`、`level10=20`、`level11=22`、`level12=24`、`level13=26`、`level16=32`、`level18=36`。JSON 选入 8 个核心档位并保留原始名。

### 3.3 字体与排版

- **HarmonyOS Sans（鸿蒙黑体）**是系统默认无衬线字体，支持简繁中文及拉丁、希腊、西里尔、阿拉伯语系等；官方列出的字重名称：**Thin、UltraLight、Light、Regular、Medium、SemiBold、Bold、Heavy、Black**（可变字体连续轴）。**没有给出这些名称到 100–900 数值的映射**，也未在正文提供可再分发的字体许可（见 U05、U07）。
- 官方文本应用表（S06；官方列名 `Size (phone)`/`Size (PC)`/`Size (watch)`，表中单位写 vp；ArkUI fontSize 默认 fp，见 U08）：

| 层级/原始名 | 字重 | Phone | PC | Watch |
|---|---|---:|---:|---:|
| Display_L | Light | 56vp | 54vp | 56vp |
| Display_M | Light | 48vp | 46vp | 48vp |
| Display_S | Light | 38vp | 36vp | 38vp |
| Title_L | Bold | 30vp | 28vp | 30vp |
| Title_M | Bold | 24vp | 22vp | 24vp |
| Title_S | Bold | 20vp | 18vp | 20vp |
| Subtitle_L | Medium | 18vp | 16vp | 18vp |
| Subtitle_M | Medium | 16vp | 14vp | 16vp |
| Subtitle_S | Medium | 14vp | 12vp | 14vp |
| Body_L | Medium | 16vp | 14vp | 16vp |
| Body_M | Regular | 14vp | 14vp | 14vp |
| Body_S | Regular | 12vp | 14vp | 12vp |
| Caption_L | Medium | 12vp | 12vp | 12vp |
| Caption_M | Medium | 10vp | 9vp | 10vp |
| Caption_S | Medium | —（不适用） | —（不适用） | 8vp |

- 官方排版体验要求：确保最小可读字号、适当对比度、字体风格一致、简洁层级、支持系统大字体；并给出标点避头尾、行尾悬挂、中英文混排空格、孤字、音节换行等排印规范（S06 图片较多，本 JSON 不尝试把示意图转为数值）。
- 通用 UX 文本最小字号（S09）：手机/折叠/平板推荐 ≥12vp、必须 ≥8vp；电脑推荐 ≥14vp、必须 ≥10vp；智慧屏推荐 ≥16vp、必须 ≥14vp（正文建议 22–26vp）；穿戴推荐 ≥13vp、必须 ≥10vp。该文档同样用 vp 表述文本大小。`Caption_M=10vp` 手机说明文本与“推荐 ≥12vp”不一致，模板应避免把 10vp 用于关键说明。

### 3.4 色彩、语义 Token 与深色模式

**架构**（S04）：三层——基础 Token（primary/on_primary/brand/container/background 等）→ 语义 Token（文本/图标/组件/交互事件）→ 控件 Token（comp_* 等）。基础色通过 alpha 派生出多个层级；主题色 Brand 可被应用定制，并影响引用 brand 的组件。`onPrimary` 仅用于强调色/图片之上，不能放在常规一级背景上。反色文本/图标 `font_on_*` 在深浅模式都使用高亮色。界面背景色原则上不允许带透明度。默认主题以宇宙蓝为高亮、雪域灰为背景；文档强调为所有人群设计并保障可读性。

**通用主表（Light/Dark）原始 ARGB**（S04；完整 25 项及原始名在 JSON）：

| 原始名 | Light | Dark |
|---|---|---|
| brand | `#ff0a59f7` | `#ff317af7` |
| warning | `#ffe84026` | `#ffd94838` |
| alert | `#ffed6f21` | `#ffdb6b42` |
| confirm | `#ff64bb5c` | `#ff5ba854` |
| font_primary | `#e5000000` | `#e5ffffff` |
| font_secondary | `#99000000` | `#99ffffff` |
| font_tertiary | `#66000000` | `#66ffffff` |
| font_fourth | `#33000000` | `#33ffffff` |
| font_emphasize | `#ff0a59f7` | `#ff317af7` |
| font_on_primary | `#ffffffff` | `#ffffffff` |
| comp_background_primary | `#ffffffff` | `#ff202224` |
| comp_background_secondary | `#19000000` | `#19ffffff` |
| comp_background_tertiary | `#0c000000` | `#0cffffff` |
| comp_background_gray | `#fff1f3f5` | `#ffe5e5ea` |
| comp_background_emphasize | `#ff0a59f7` | `#ff317af7` |
| comp_background_focus | `#fff1f3f5` | `#ff000000` |
| comp_emphasize_secondary | `#330a59f7` | `#33317af7` |
| comp_emphasize_tertiary | `#190a59f7` | `#19317af7` |
| comp_divider | `#33000000` | `#33ffffff` |
| interactive_hover | `#0c000000` | `#0cffffff` |
| interactive_pressed | `#19000000` | `#19ffffff` |
| interactive_click | `#19000000` | `#19ffffff` |
| interactive_focus | `#ff0a59f7` | `#ff317af7` |
| interactive_active | `#ff0a59f7` | `#ff317af7` |
| interactive_select | `#330A59F7` | `#33317AF7` |

- 原始值是 ARGB（前两位 alpha）。例如 brand 规范化 RGB 为 `#0A59F7`/`#317AF7`；`font_primary` 的 alpha E5≈89.8%，不是纯黑/纯白。`font_secondary` alpha 0x99=60%，`font_tertiary` 0x66=40%，`font_fourth` 0x33=20%；这些默认令牌不自动等于所有背景上的 WCAG AA，尤其三级/四级文字不可作关键正文。
- **冲突记录**：同页全量表给出 `background_primary` Light `#ffffffff` / Dark `#ffe5e5e5`，`background_secondary` Light `#fff1f3f5` / Dark `#ff191a1c`；正文却写“深色模式下，Primary 与 Secondary 对应的背景色默认都为黑色（background_primary的Dark资源）”。表与正文无法同时按字面一致，故不把这两个语义写入 tokens，列入 U01。
- 正文还提及 `comp_background_list_card`、`interactive_disable` 等名称，但本次抓取的全量表找不到对应行/值 → U09，不编造。
- 另有**智能穿戴 Token 全量表**，多处与通用主表不同（如 brand Dark `#ff1f71ff`、font_secondary Dark `#A9ffffff`、icon_secondary 等）。本次 JSON 的 color 类只取通用主表；若扩展到穿戴，应另立 profile，不能混用。

**深色模式可读性/舒适性**（S05、S09）：
- 浅色非大字号正文推荐 >4.5:1；**深色非大字号主要文本推荐 >5:1**；大字号（原文：17fp 或 15fp 以上粗体）、辅助文本、功能性图标推荐 >3:1；低于 1.9:1 不建议。主要可交互控件背板与背景建议 ≥2.2:1；S04 又概括系统默认色保障最小 3:1（语境不同，需要按具体控件和实际合成底色核验）。
- 深色舒适性：文字慎用 >17.6:1 的高对比度（>17.6 列为不合格；15.7–17.6 为一般，推荐优秀区间更低）；小图片/图标背板建议 ≤15.7:1；避免在深色模式使用大面积高亮白色图片/背景，避免黑白页面跳转。
- 区分状态/相邻色：ΔEuv ≥20，色盲模拟后仍需 ≥20；不要仅靠颜色表达状态。
- 应用必须支持深色模式；深浅使用同名 Token 不同值，语义色相/含义保持一致，层级通过明度与表面色分层。

### 3.5 材质、模糊与阴影

**沉浸光感**（S16、S10、S12、S11）：
- 设计定位为控件与内容重叠时的空间分层/光学介质效果，含渐变模糊、折射、透射、光晕、按压光感；用户可选择强档/均衡档（默认）/弱档，系统按设备算力与用户设置自动映射，应用只需定义一次，不应分别硬编码三档。
- 沉浸光感提供从 `Ultra_Thin` 到 `Ultra_Thick` 共 **5 个层级枚举值**；正文逐项写了 `ULTRA_THIN`（顶部悬浮，配渐变模糊）、`THIN`（底部悬浮，配渐变颜色蒙层）、`THICK`（不常驻/任意位置弹出）、`ULTRA_THICK`（半模态/弹出框等大面积内容）。中间档名称未逐一拼写，不臆造。
- S12 明确说明底部页签展示的强档沉浸效果图**并非组件默认效果**；S27 按钮页同样注明强档示意非默认。
- 使用沉浸光感样式的半模态内，如含复杂卡片容器，S10 建议卡片背景不透明度 <60%；并要求关闭按钮也采用沉浸光感效果；有标题栏时建议同步使用。
- HDS 的导航/页签等扩展组件默认带模糊背板、渐变模糊、动态反色；标题栏模糊背板下边缘/底部页签模糊背板上边缘默认带 **1px 分割线**（注意原文单位 px，不是 vp）；标题栏渐变模糊层较底边高 **32vp**，底部页签渐变颜色层建议较底部内容顶边高 **16vp**，蒙层颜色与页面背景一致；S12 提到 ArkUI 基础 Tabs 实现时 `barOverlap=true`、`barBackgroundBlurStyle` 与透明 `barBackgroundColor` 搭配。
- **未确认**：官方正文未公布可当 token 的 blur radius、saturation、opacity、折射/高光数值；HDS 沉浸视效与沉浸光感材质在模拟器不支持（S19），不能以模拟器截图反推。当前版浮层阴影数值也未在本次核验到，旧版归档数值不采用（U03、U04）；`motion.fast` 之外的 `shadow.overlay` 公开槽位因此暂缺。

### 3.6 动效

**时长与区域/复杂度**（S08，ms）：

| 场景示例 | 时长 |
|---|---:|
| 简单动画：仅颜色变化 | 100ms |
| 复杂动画：旋转动画 | 300ms |
| 小范围运动：开关图标 | 150ms |
| 局部范围：删除一条列表项 | 200ms |
| 全屏范围：打开一张图片 | 350ms |

60FPS 下 1 帧 = 16.67ms；交互类动效与移动设备 60Hz 刷新一致可呈现最佳稳定度（S08）。

**交互标准要求**（S09）：
- 全屏页面转场时长下限：设备对角线 <8.5 英寸 ≥200ms；8.5–12 英寸 ≥250ms；>12 英寸 ≥300ms。是**下限**，不是推荐总时长。
- 长按手势接触 500ms（400–650ms 可调）；双击间隔 70–400ms；避免与屏幕边缘、指关节、三指及以上系统手势冲突。
- 启动页：有内容填充的全屏停留建议 ≤3s；全黑/全白空白启动页建议 ≤300ms。
- 转场语义：层级转场左右平移（手机/折叠/平板/穿戴；电脑/大屏/穿戴可淡入淡出）；手机新建页面上下位移；编辑页面淡入淡出；搜索优先共享元素；共享容器/共享元素保持连续；成组元素可错峰；曲线优先弹簧；除特殊目的外不得单帧硬切；滚动要跟手、边界有反馈、离手惯性减速。

**贝塞尔曲线**（S08）：
- 标准：`cubic-bezier(0.40,0.00,0.20,1.00)`，用于图片缩放、Tab 切换、Switch 等始终在视线内的运动；其他标准类型 `(0.20,0.00,0.10,1.00)`、`(0.33,0.00,0.67,1.00)`。
- 减速：`cubic-bezier(0.00,0.00,0.40,1.00)`，用于弹框出现等新进入视线的物体；其他 `(0.00,0.00,0.20,1.00)`、`(0.00,0.00,0.00,1.00)`。
- 加速：用于退场（窗口出场、卡片删除等）；本次抓取正文未给该主曲线的数值 → 不编造。
- 弹性曲线：`interpolatingSpring` 由 Stiffness、Damping、Mass、Velocity 决定；`springMotion/responsiveSpringMotion` 由 Response、DampingFraction、overlapDuration 决定；官方换算示例 `interpolatingSpring(Stiffness=128, Damping=12, Mass=1, Velocity=0)` ↔ `springMotion(Response=0.555, DampingFraction=0.53)`；弹性曲线支持打断继承速度、自然时长，适用于跟手运动/列表滚动/翻页/手势退出，微动效可小面积多次振荡。示例不是所有场景的默认值。

### 3.7 无障碍与适老化

- **触控目标**（S09）：手机/平板/折叠屏主要交互元素或控件热区 **≥48vp×48vp（推荐）**，**不得 <40vp×40vp（必须）**；智能穿戴推荐 46vp×46vp、必须 ≥40vp×40vp；电脑键鼠热区 ≥5mm、触屏 ≥7mm；智慧屏指向遥控器光标热区推荐 ≥4cm、必须 ≥2.5cm。触控热区可与视觉尺寸分离，用外层容器扩大命中区域。
- **可滑动控件高度**：手机/折叠屏主要交互滑动控件高度 ≥屏高 20%。
- **对比度**：见 3.4；正文浅色 >4.5:1、深色 >5:1，图标/标题/大字号 >3:1，控件背板 ≥2.2:1，深色慎用 >17.6:1，小图标背板 ≤15.7:1。
- **字体大小与缩放**：见 3.3 与 S25。关怀模式“放大显示”7 档：字体大小 1/1.15/1.3/1.45/1.75/2.0/3.2 倍；字重 1/1/1.1/1.1/1.25/1.25/1.25 倍。系统使用 **1.75 倍及以上**大字体时，页面布局不得错乱、组件不得叠加、文字不得截断；图标/图片不随字体放大；不重要的文本可不跟随或限最大字号；可把左右布局改为上下布局；优先用已适配的系统组件。官方明确“当前默认应用不跟随系统字体变化”，应用要跟随需配置 `fontSizeScale=followSystem` 与 `fontSizeMaxScale`（需跟随系统最大应调至 1.75，部分组件 `maxFontScale` 可到 2；系统档位可到 3.2）。固定行高/定高按钮是主要风险。
- **屏幕朗读**（S24）：焦点浏览顺序自上而下、从左到右；仅可见组件可聚焦；可视界面有且仅有 1 个焦点；新页面/新弹窗默认聚焦首个元素；焦点热区不可过小或遮挡其他节点。播报顺序：组件状态 → 文本内容 → 组件类型 → 操作提示；`accessibilityText` 只写核心文本，不重复状态/类型/新手提示；自定义点击组件设置 `accessibilityRole(BUTTON)`；状态变化可 `accessibilityChecked`/`accessibilitySelected`；动态变化用 `announceForAccessibility`；用 `accessibilityGroup(true)` 合并语义相关的多节点；必要时通过 `accessibilityNextFocusId` 调整顺序，避免死循环/漏焦。
- **图标绘制**（S15）：标准网格 24×24vp，主题物主要落在 22×22vp 蓝色区；常用描边 1.5vp、圆头端点、断口 1.3vp、外圆角 3vp、内圆角 1.5vp；复杂形状可细调为 1.3vp；面性角标大小 8vp；SymbolGlyph 图标尺寸默认跟随 fontSize；`MULTIPLE_OPACITY` 第一层 100%、第二层 50%。这些是系统风图标绘制标准，不应直接套用于所有第三方品牌图标。

### 3.8 关键组件与交互模式

#### 3.8.1 按钮（S27；S09）

- 层级：强调按钮 > 普通/填充按钮 > 文字按钮。强调按钮用于弹框、页面底部等主操作（保存、支付、订阅、安装）；普通按钮有清晰背板；文字按钮减少干扰，弹框/内容区操作使用强调蓝；删除、重置、取消编辑、停止等严重后果且不可逆操作使用红色警告色。
- 状态：强调/普通/文字按钮都可含等待态；上传/下载可包含下载、等待、下载中、暂停、重试、完成等；加载很快或多个连续跳转时优先用按钮等待态，减少弹框闪现与复杂度。
- 规格：所有按钮有 `NORMAL`、`SMALL` 两档，对应设计规范普通按钮与小按钮（**具体高度数值只在图片中，正文未给 → U02**）。按钮应使用控件子样式（`ButtonStyleMode`、`ButtonRole` 等）而不是逐按钮硬编码参数；电脑端使用更小圆角体现设备风格。
- 响应式：手机竖屏 3 个以上按钮上下排列；横屏双按钮左右布局，间距 12vp，总宽与 448vp 齐平；单按钮最大扩展宽度 448vp；在最大宽 480vp 的半模态内两侧各留 16vp，按钮宽 448vp；折叠屏/平板/大屏保持最大宽度 448vp，不随屏幕无限拉宽；窗口化场景按容器宽度扣两侧 16vp 后上限 448vp。
- 沉浸光感：按钮悬浮常驻于页面之上时建议适配；彩色按钮推荐使用沉浸光感 `MartialColor` 接口而非直接 `BackgroundColor`（官方原文术语），避免效果被覆盖；明显强档示意图不是默认效果。

#### 3.8.2 华为账号开放登录按钮（S28，品牌专有）

这是**唯一核验到完整数值的登录按钮规范**，但只适用于【华为账号一键登录】/【华为账号登录】品牌组件，不是通用业务按钮规范：
- 按钮高度范围 **28vp–60vp**；文字大小为按钮高度的 **30%–50%**（四舍五入取整），且不超过 **12fp–30fp** 区间；按钮宽度 **≥150vp**；文字与按钮内安全边距 **≥16vp**；与屏幕安全间距 **≥16vp**；手机/平板/电脑默认全圆角、可配置；深色模式自动适配（直接调用官方按钮时）；大字体文字最大放大 **3.2 倍**，圆角不变，带标志+文本样式下 Logo 不随字体放大；标志+文本间距 4–16vp；图标按钮宽高比 1:1，纯标志高度为按钮高度 40%–64% 且 ≥16vp×16vp；不得裁剪 Logo、不得自创华为 Logo；固定颜色组合只能使用官方提供的。
- 使用原则：仅在用户感受到价值后请其登录，不得未了解基础功能就强制登录/注册（行业法规要求除外）；用户有权拒绝，需清晰取消/拒绝选项；再次提示只在用户表现出授权意向时；使用华为账号登录时作为首个登录页；一键登录按钮为首个登录选项，其他方式在其下方；页面必须展示匿名手机号、“华为账号绑定号码”固定文案、一键登录按钮、可查看的隐私与用户协议；按钮颜色与背景有对比度，按钮内文字居中。

#### 3.8.3 标题栏与返回（S11；S09）

- 所有界面都可执行系统返回；除一级界面外所有全屏页面须有返回/关闭/取消按钮（全屏沉浸、穿戴圆屏例外）；一级页标题栏左侧不出现返回（Mini 默认返回需 `hideBackButton` 隐藏）；非一级页面需有明确返回或关闭，防止丢失导航路线。
- 默认单行高度 **56vp**，强调型 **112vp**；`Free` 随滑动动态缩小，`Mini`/`Full` 固定；手机横屏布局与竖屏一致，紧贴屏幕顶部高度 56vp。
- 一级页用于突出标题时通常用强调型；图形化展示为主时用普通型；支持单/双行；编辑页通常左关闭右确认，大量文本编辑时可用返回；抽屉型在大屏为分栏、手机为侧边遮罩层，配合 `SideBarContainer`。
- 右侧只放与当前页相关的操作，过多收入“更多”菜单；电脑普通标题栏右侧最多同时 3 个图标（含菜单），标题使用更小字体并去掉圆形底板。标题栏默认背景延伸到状态栏，可通过 `expandSafeArea` 实现避让；优先使用 Navigation/Title、NavDestination、HdsNavigation/HdsNavDestination。

#### 3.8.4 底部页签（S12）

- HarmonyOS 6.1 后分为**平铺式**（撑满底部/侧边，适配炫彩透光模糊材质，默认高度 **48vp**）与**悬浮式**（悬浮页面之上，适配沉浸光感，默认高度 **56vp**，居中胶囊容器统一高 56vp）。两者默认图标 **24×24vp**。
- 典型 3–5 个同等重要互斥模块；原文“一般情况选择 4 个以下页签数量，针对特征性运营设计可用 4+1 模式（四个基础功能页签+一个运营性页签）”；避免过多页签造成认知负担与命中区过小。激活态需明确（品牌高亮、Symbol 弹跳动效等），未激活弱化；标签 2–4 字，英文/多语言尽量一个词；点击当前页签回到顶部或指定位置。
- 必须避让系统底部导航条；平铺式整体高度扩展至导航条区域，但按键热区与导航条热区独立；文字在平铺式左右布局（横屏）从 10vp 放大到 12vp 以协调；悬浮页签区域滑动不支持横滑切页（避免手势冲突）；平板横屏可用侧边竖状页签（文中给出 840vp 以下底部、840vp 以上侧边的动态规则）。
- 悬浮居中布局宽度自适应而非写死：≥5 个 Tabs 最大 360vp；4 个最大 328vp；2–3 个固定宽度：窗口 <600vp 时 3 个 248vp、2 个 168vp；≥600vp 时 3 个 272vp、2 个 184vp；≥1440vp 时 2–3 个 Tabs 视觉体量过小，不建议底部页签形式；平板建议整体放大 1.15 倍。
- 模糊背板默认带 1px 分割线、提亮压暗、渐变显隐；悬浮式支持居中/左右/上下布局与 MiniBar；iPad/平板横屏左右布局等细节见 S12。

#### 3.8.5 列表（S13）

- 结构清晰：同界面/同分组统一间距、对齐、样式；用字号、颜色、粗细区分一级/二级/三级文本；次要信息更小字号/灰色或作辅助文本在下方；内容过杂时可分组并使用子标题（`Subheader`）；不要强制将不同结构/布局列表塞入同一分组。
- 状态必须定义：悬浮态、点击态、选中态、不可用态、获焦态，有明显视觉变化（颜色变化、勾选等），并保留可访问反馈。
- 响应式：小屏单列或隐藏次要信息，大屏可改分栏；横向拉伸时左右元素对齐一致。列表行高：**效率型**（纯文本/纯文本+图标）通用 48/56/64/72/96vp；**内容型**（图片+文本）通用 64/72/80/96/120vp（手机，特殊可增减）。右侧元素与中间内容间隔 **12vp**。
- 左侧元素（手机）：Badge 8×8vp；系统图标 16×16/24×24vp；头像 40/48/56vp；应用图标 48/56/64vp；1:1 预览图 48/56/72/96vp；16:9 预览图最长边 96vp；3:4/13:18 等小尺寸默认高 64vp、大尺寸 96vp。
- 横滑列表（`swipeAction`）：操作区宽度 ≤ 列表宽度一半，最多 3–4 个操作，图标明确；滑动阈值通常为操作区宽度 1/2；操作应核心少量，可用长按上下文菜单补充。

#### 3.8.6 半模态面板 / Bottom Sheet（S10）

- 类型：模态型（自带遮罩、不能与下层交互）、非模态型（无遮罩、可与下层同时交互）；应允许点击外部或关闭按钮关闭；功能操作尽量简化，不制造复杂流程。
- 设备形态：直板手机默认底部面板（竖屏多档位，横屏简化）；折叠机展开态与平板默认居中面板（>600vp 设备断点以上转为窗口模式）；电脑默认跟手面板（箭头自动指向触发位置），可切换居中。电脑最大高度始终为窗口高度 90%。
- 档位：默认中档 **Medium = 60% 屏幕/窗口高度**；Large = 屏幕/窗口高度 − 信号栏高度 − **8vp**（与信号栏留 8vp，横屏距顶部 8vp 安全间距）；Free 可完全自定义/内容自适应。手机横屏最大宽度 **480vp**。
- 平板/折叠展开态窗口：默认高 **560vp**、宽 **480vp**、带蒙层；最小高 **320vp**，最大高为屏幕短边 **90%**；在更大屏可用 Popup 容器，默认宽 **400vp**、高规则同半模态，尖角与目标保持 **8vp**。
- 手势优先级：内容区在顶部时上滑优先扩档，无档可扩再滚动内容；下滑优先收档，无档可收可关闭；中间位置优先滚内容；底部位置继续上滑仅回弹。标题区短滑切相邻档、长滑跨档切最大/关闭。
- 跳转：同一面板内多级页面标题栏左显层级信息，内容自右向左刷新，返回手势逐级回退直到关闭整个面板，关闭按钮直接关闭整个面板；多重面板从底部弹新面板，返回/关闭先处理上层（LIFO），再下层。建议同级用多级标题栏减少层级，跨级若弹多个不同高度面板可能造成上一级盖不住下一级，建议统一高度或默认最大比例。
- 视觉：自带标题区、关闭按钮、拖拽条，设计内容时须避让这些固定结构；颜色与应用一致；可用标题栏沉浸光感，关闭按钮也要沉浸光感；标题单行/双行视觉规格在图中，本次未得数值；开发指导为 `bindSheet` / `bindSheetCover` / `Navigation`，优先 HDS 组件而非自绘假手势。

#### 3.8.7 隐私、权限与登录时机（S14；S28）

- 原则：数据最小化、透明可控；仅在触发对应业务场景时申请；用户尚未使用功能前不得提前申请；高敏感数据：位置、相机、麦克风、图片与视频、通讯录。不建议两个以上连续弹框。
- 授权方式：按钮式授权控件（如“保持选中后获取”类临时授权，不用弹框）、选择式授权控件（图库/文件/相机/联系人等，无需弹框授权）；弹框授权用于长期/后台场景。拒绝后不得闪退/强制退出/反复弹框；再次触发时可引导去设置；应用市场上架会按隐私规则校验。
- 权限说明文案：清晰准确、简洁易懂，强调获权后的用户用途而非技术术语/权限内容；正例“用于扫码拍照和添加好友”“用于提供手机扫码和部分网页需要的上传图片功能”；反例“用于使用摄像头”“用于获取您的位置信息”。
- 登录：只在有价值时请求；给用户拒绝/取消；使用华为账号时的顺序与协议要求见 3.8.2；隐私协议与用户协议必须可查看。通用登录页模板属原创，不宣称官方规范。

---

## 4. 拟整合令牌清单概览（199 项，完整字段见 JSON）

所有 entries 均含 `id`、`originalName`、`value`、`unit`、`scope`、`evidenceType`、`evidence`、`sourceIds`、`redistributable`、`notes`。`redistributable=true` 只指数值事实可在注明出处后进入规范库，不是对官方文档/素材的再分发许可。

| 分类 | 数量 | 已纳入核心内容（节选） |
|---|---:|---|
| layout | 19 | 8vp 基础/4vp 子网格；4/8/12列与断点；5 组栅格 margin/gutter；最大使用宽度 2220vp |
| spacing | 29 | 11 个 Padding_level 档位；7 个设备水平/3 个移动设备上下面边缘间距；泛手机 5 条语义间距（12/16/8/2/8vp） |
| radius | 8 | none、2、4、8、12、16、20、32vp（原始名 corner_radius_*） |
| typography | 17 | HarmonyOS Sans、9 个字重名称、手机 14 个样式 + 穿戴 Caption_S（含 PC/Watch 数值与字重） |
| color | 25 | 通用主表 Light/Dark 语义色（brand、warning/alert/confirm、font_*、comp_background_*、comp_emphasize_*、comp_divider、interactive_*） |
| motion | 15 | 5 个场景时长、3 个全屏转场下限、长按 500ms、4 条贝塞尔曲线、2 组等价弹簧参数示例 |
| material | 10 | 5 档层级数、4 个场景枚举、默认均衡档、1px 分割线、32vp/16vp 渐变范围、半模态卡片 <60% 建议 |
| icon | 8 | 24/22vp 网格、1.5vp 描边、1.3vp 断口、外 3/内 1.5vp 圆角、8vp 角标、Symbol 分层 100/50% |
| components | 40 | 通用按钮响应式（448/12/16vp、NORMAL/SMALL）；华为账号品牌按钮 6 项；标题栏 56/112vp 与 3 图标上限；底部页签高度/宽度/图标 9 项；列表 6 项；半模态 12 项 |
| accessibility | 28 | 7 项对比度/色差阈值；8 项触控热区；8 项最小字号；滑动控件20%；大字号定义；关怀模式 7 档字体大小与字重；1.75 倍布局阈值 |

> 本批令牌全部来自“官方设计文档明确值”。本次未将 OpenHarmony 源码常量纳入令牌，因为设计文档已足够且避免把开源实现默认值误当 HarmonyOS 商业版全部行为；ArkUI 官方 FAQ/概述的单位与适老化规则以交互规则与未确认项记录。

---

## 5. 引擎、开发工具、开源仓库与许可

| 名称 | 类型 | 版本/核验事实 | 许可/可再分发 | 优势与限制 |
|---|---|---|---|---|
| ArkUI（方舟UI框架） | 声明式 UI 框架 | 新应用推荐 ArkTS 声明式；兼容 JS 类 Web；Stage 模型为主推；内置布局、组件、动画、交互、无障碍、主题换肤 | 开源仓 `arkui_ace_engine` Apache-2.0；HarmonyOS SDK 专有 | 组件/动画/多端能力强；HDS/模拟器有差异；开源仓不自动覆盖商业 SDK |
| ArkTS | 开发语言 | 基于 TypeScript 生态扩展，声明式 UI、状态管理、渲染控制 | 未确认（各仓未逐一核验）；SDK 专有 | 与 ArkUI/DevEco 深度配套；非标准 TS 零改动迁移假设不成立 |
| DevEco Studio | IDE/工具链 | 6.1.1(24) API Release 2026/05/26；DevEco 6.1.1 Release Patch **6.1.1.460**（2026/11/20）；SDK Ohos_sdk_public 6.1.1.125 (API 24) | 专有（用户协议/SDK 许可）；未确认可再分发 | 多端实时预览、模拟器、Hvigor、Profiler、AppAnalyzer、CodeGenie；部分功能仅中国境内，模拟器≠真机 |
| UI Design Kit（HDS） | 官方扩展组件库 | HdsNavigation/HdsNavDestination、HdsSideBar/HdsSideMenu、HdsTabs、HdsSnackBar、HdsActionBar、HdsListItem、MultiWindowEntryInAPP、HdsColorPicker；点光源/流光/按压阴影/沉浸材质 | 专有/随 SDK；未核实独立开源或素材再分发 | 最贴近 HarmonyOS Design 的高端观感；仅中国境内；沉浸视效仅 Phone/Tablet 且模拟器不支持；部分 API 限制 |
| ArkUI-X | 官方跨平台框架 | 复用 ArkUI/ArkTS；DevEco 提供 `[ArkUI-X]Empty Ability/Library/Native C++` 模板 | 主要 Apache-2.0，各仓 LICENSE 为准；文档仓元数据 CC-BY-4.0 | 同源易保风格一致；各平台能力矩阵、兼容性、三方插件未核验 |
| Flutter OpenHarmony 适配 | 社区维护的跨端适配 SDK/Engine | 仓库 **CPF-Flutter/flutter_flutter**（AtomGit），观察默认分支 `oh-3.35.7-release`；旧 openharmony-tpc 地址 Gitee API 404 | 页面标识 **BSD-3-Clause** | 复用 Flutter 技术与插件思路；非 Google 上游官方承诺；插件/Engine/兼容/许可随依赖分别核实 |
| React Native OpenHarmony 适配（RNOH） | 社区维护的跨端适配 | 当前 **CPF-RN/ohos_react_native**（GitCode/AtomGit 页面），`main`；Gitee 旧镜像 `openharmony-sig/ohos_react_native` 仍可经 API 访问 | **MIT**（当前页面；Gitee API 旧镜像也是 MIT） | 复用 RN/JS 团队能力；非 Meta 上游官方支持；版本矩阵、原生模块与最新 API 24 兼容未验证 |

**开源仓库细目**：
- `openharmony/arkui_ace_engine`（[Gitee](https://gitee.com/openharmony/arkui_ace_engine)）：Gitee API 与 GitHub API 均为 Apache-2.0；LICENSE 原文为标准 Apache License 2.0；README 说明其为 OpenHarmony UI 开发框架，含声明式与类 Web 范式。可商用/修改/再分发，需遵守 Apache-2.0 的许可证/版权/修改声明/NOTICE 条款；商标不随许可授予。
- `openharmony/docs`（[Gitee](https://gitee.com/openharmony/docs)）：元数据 CC-BY-4.0（需署名）；文档仓可能含不同许可的代码/图片/第三方资料，逐文件核对。
- `openharmony/applications_app_samples`（[Gitee](https://gitee.com/openharmony/applications_app_samples)）：Gitee API Apache-2.0；OpenHarmony SDK 应用示例；README 可见“其他材料/代码 Apache-2.0”及测试材料另行协议的历史提示，复制单个示例时仍应看所在目录 LICENSE/NOTICE。
- `harmonyos/samples`（[Gitee](https://gitee.com/harmonyos/samples)）：Gitee API Apache-2.0；含 `CompleteApps`、`MultiDeviceAppDev`、`HarmonyOS_NEXT`、`AccessibilityService` 等目录，可作为结构/API 学习入口。另有 `harmonyos_samples/sample_in_harmonyos`（HMOS代码工坊，Gitee API Apache-2.0），本次仅元数据核验，未逐个审阅其内第三方资源。
- **官方预置工程模板**（S23）：Empty Ability、Native C++、[CloudDev]Empty Ability、[Lite]Empty Ability、[Lite] Native C++、Flexible Layout Ability、Embeddable Ability、[ArkUI-X]Empty Ability、[ArkUI-X]Library、[ArkUI-X]Native C++。它们是 DevEco 的工程脚手架，不等于 UI 页面模板；模板内第三方代码/素材许可需逐项确认，Template Market 仅中国境内。

**官方设计资源**：
- [HarmonyOS 设计资源门户](https://developer.huawei.com/consumer/cn/design/resource/)：已核验标题和 meta 描述——“不断更新的鸿蒙设计资源库，包含图标、色彩、文字、音效等丰富的资源，并且提供多种效率组件和界面模版”。搜索索引摘要显示其含“设计组件（手机/折叠屏/平板/电脑）Sketch/PIX”及系统能力特征资源；页面为动态渲染，本次未下载验证包内容、版本和许可。**不能用论坛答复替代法律条款；不把资源包、截图或官方页面收入 Design Hub 再分发。**
- [HarmonyOS Symbol 图标库](https://developer.huawei.com/consumer/cn/design/harmonyos-symbol/)：官方文档 S15 指定的图标资源名查询/下载入口；在 HarmonyOS 应用中用 `SymbolGlyph`/`SymbolSpan` 引用系统符号是受支持开发方式。导出 SVG/PNG/字体的再分发边界未核实。
- HarmonyOS Sans：S07 页面提供字体资源下载与可变字重等说明；文件许可正文未核实（U05），不打包。

---

## 6. 跨端令牌扩展与 iOS / Android / Flutter 语义映射（提案，非官方）

Design Hub 的 12 语义槽位可增加 `platform: harmonyos` profile；下表 `harmonyTokenIds` 已写入 JSON `crossPlatformMapping.semanticSlots`。iOS/Android/Flutter 列仅为语义角色建议，具体名称/数值需按各自平台版本核实后落地。

| 通用槽位 | HarmonyOS 映射提案 | iOS / Android / Flutter 语义对应（提案） | 置信度/说明 |
|---|---|---|---|
| bg | 未确认：`background_primary/secondary` 深色值冲突；临时用 `comp.background_primary`（#FFFFFF/#202224）并标 provisional | systemBackground / Material surface·background / ColorScheme.surface | partial；正式值待核 |
| surface | `comp.background_primary`；层级用 `comp.background_secondary/tertiary`；强调表面用 `comp.background_emphasize` | secondarySystemBackground / colorSurface·surfaceContainer / ColorScheme.surfaceContainer 等 | 映射提案 |
| fg | `font.primary`（#E5000000/#E5FFFFFF） | label / colorOnSurface / ColorScheme.onSurface | 映射提案 |
| fg.muted | `font.secondary`（60% 黑/白）；三级以下不作正文 | secondaryLabel / colorOnSurfaceVariant / onSurfaceVariant | 需验证实际底色对比度 |
| border | `comp.divider`（20% 黑/白）；模糊背板用内置 1px 分割线 | separator / colorOutlineVariant / outlineVariant | 映射提案 |
| brand | `brand` (#FF0A59F7/#FF317AF7，可换肤)；高亮文本/焦点跟随 brand | tintColor / colorPrimary / ColorScheme.primary | 不要把默认亮蓝当客户品牌色 |
| radius.md | `corner_radius_level8=16vp`（通用卡片/内容容器）；按钮/菜单 20vp、半模态 32vp、图标 8vp、标签 4vp | 各端应用自定义圆角令牌，不假设等值 | 数值官方明确；槽位对齐是推断 |
| space.md | `Padding_level8=16vp`（中等区块/有边界控件）；紧 8、卡片间 12、文本微调 2 | 各端自定义 spacing token / Material 栅格 | 槽位对齐是推断 |
| font.sans | HarmonyOS Sans（系统默认；不携带字体文件） | iOS 系统字体 / Android 系统默认字体 / Flutter 按平台配置 | 字体文件许可未确认 |
| text.md | 默认 `Body_M=14vp Regular`；长文/阅读用 `Body_L=16vp Medium`；说明用 Caption_L 12vp | Dynamic Type body / Material bodyMedium / TextTheme.bodyMedium 等 | 官方表单位 vp，实现 fp 待验证 |
| shadow.overlay | **未确认**，无当前版数值令牌；以 tonal surface/border/HDS 原生效果替代直至补齐证据 | 各端自定义阴影/ elevation / BoxShadow | unconfirmed；禁止编造 |
| motion.fast | 局部反馈 150ms（开关图标示例）+标准曲线；纯颜色 100ms | 各端动效方案/自定义 AnimationDuration | 映射提案；页面转场下限另计 |

**HarmonyOS 专有扩展层（建议作为 `harmonyosNative` 单独输出，不强行映射到 12 槽位）**：
- 交互叠加态：`interactive_hover/pressed/focus/active/select`（alpha 叠加语义）。
- 窗口栅格断点与最大宽：600/840vp 与 2220vp；按应用窗口宽决定 4/8/12 列。
- 触控热区双阈值：推荐 48vp、必须 40vp（通用 44px 不足以表达）。
- 材质能力层：`material.immersive.*` 的 4 个场景枚举、5 档枚举数、默认均衡档；HDS 模糊材质/渐变范围/1px 分割线；设为可选主题层并带回退。
- 半模态设备矩阵：手机 60%/Large−8vp、横屏 480vp；平板默认 480×560vp、min320vp、max短边90%；电脑窗口高90%；Popup 400vp/8vp。跨端组件映射时不要把 Harmony 平板窗口化形态硬塞进手机底部弹层。
- 图标绘制规范：24/22vp 网格、1.5vp 圆头描边、1.3vp 断口、3/1.5vp 圆角、8vp 角标、Symbol 层透明度 100/50%。
- 关怀模式：1.75× 布局门槛、最高 3.2× 字号档位与字重档位。
- 品牌专有层：`huaweiAccount.button.*` 只在接入华为账号时启用，不纳入通用按钮令牌集。

---

## 7. 可原创模板目录（8 个）

模板为**原创信息架构与组件组合**；不复刻官方 UI 套件、截图、字体文件、图标文件、插画或品牌 Logo。所需令牌均引用 JSON 中已定义的 IDs，具体数组见 `templates[].requiredTokens`。

| 模板 ID / 名称 | 关键模式（patterns） | 核心令牌与设计注意 | 官方依据/原创边界 |
|---|---|---|---|
| `harmony-original-onboarding` 首次启动引导 | 最多 3 个价值页、跳过/下一步、非颜色进度、底部安全区主按钮、隐私同意前置 | bg/primary/secondary/brand/on_primary；Title_L、Body_M、Caption_L；radius20；padding 8/12；手机边距 16/28vp；热区 48/40；150ms+标准曲线；1.75× 可纵向重排 | 原创内容；隐私/权限原则据 S14，动效/字体据 S06/S07/S08/S09 |
| `harmony-original-sign-in` 登录 | 手机/邮箱+密码或 OTP、可查看协议勾选、行内错误+错误摘要、密码显示切换、其他登录方式；可选华为账号按钮 | 表面/文字/brand/warning/divider/focus；Title_L/M、Body_M/S、Caption_L；按钮 radius20；间距 8/12/16、按钮上限 448vp、间距 12vp、内边距 16vp；热区 48/40 | 通用登录是原创组合，**没有核实通用登录官方完整规范**；华为账号登录另按 S28 品牌层，不得混用 |
| `harmony-original-home-tabs` 首页/页签 | 顶栏、信息流/卡片、3–5 个底部页签、选中多信号、≥840vp 可选侧边导航、内容滚动至底栏下方、避让导航条 | 表面层级/文字/brand/divider；Title_M/S、Body_M、Caption_L；radius8/16/20；padding4/6/8；断点600/840；页签48/56vp高、图标24vp；热区48/40；150ms | 页签数量/状态/高度/宽度据 S12；安全区/导航条据 S09；模板布局原创；HDS 可选并受地区/设备限制 |
| `harmony-original-list-detail` 列表-详情 | 搜索、分组、头像/图标+双行文本+尾部附件、≤半宽横滑操作、响应式单列↔分栏、标题栏与详情操作 | 文字三级/brand/warning/divider；Title_S、Body_L/M、Caption_L；radius8/16；间距4/6/8/12；效率型行高48–96vp、内容型64–120vp；右侧 gap12vp；头像40/48/56vp；Badge8vp；横滑≤50%；断点600/840 | 行高/图标/横滑据 S13；分栏阈值参考 S11 Navigation Auto（≥600vp Split为组件行为）；组合原创 |
| `harmony-original-settings` 设置 | 分组偏好列表、左图标+标签+尾部值/开关/箭头、危险操作确认、子页返回、权限管理入口 | 表面/文字/brand/divider/warning/interactive.focus·pressed；Title_S、Body_L/M、Caption_L；radius8/16；padding4/6/8与卡片gap12；效率型行高；右侧gap12；Badge8vp；热区48/40；1.75×布局 | 原创设置页，由列表/按钮/隐私/适老化规范组合；不复刻系统设置；权限拒绝不得阻断无关功能（S14） |
| `harmony-original-bottom-sheet` 底部弹层/半模态 | 模态/非模态、中/大/自定档、拖拽条+关闭、面板内多级导航、多重面板后进先出、键盘/导航条避让 | 表面/文字/brand/divider/interactive.hover·pressed；Title_M、Body_M、Caption_L；radius32/20；padding6/8/12；手机60%、Large公式−8vp、横屏480vp；平板>600vp转窗口、480×560vp、min320vp、max短边90%；电脑窗口90%；Popup400vp/箭头8vp；1px分割线；减速曲线；热区48/40 | 尺寸/手势/返回据 S10、S11、S12、S16；优先系统 bindSheet/HdsNavigation；不自行伪造错误手势；沉浸材质可选+回退 |
| `harmony-original-checkout` 结算 | 订单摘要、地址/配送、支付方式、价格明细、底部固定支付栏、处理中/成功/失败、风险确认 | 表面/文字/高亮/brand/on_primary/warning/confirm/divider；Title_M/S、Body_L/M/S、Caption_L；radius8/20/32；padding4/6/8/12、控件gap16；按钮最大448vp、间距12vp、内边距16vp；纯色动效100ms或局部150ms+标准曲线；热区48/40 | 原创电商模板；不复制第三方支付 Logo；平台支付/合规/第三方 SDK 许可不在本次范围；金额数字等宽特性需另核验 |
| `harmony-original-feedback` 反馈与状态 | 空态、加载、行内错误、成功确认、Toast/Snackbar、危险确认对话框、离线重试 | 表面/文字/brand/warning/alert/confirm/divider；Title_S、Body_M/S、Caption_L；radius8/16/20；padding4/8/12；热区48；局部150ms/纯色100ms、标准/减速曲线 | 原创状态规范；状态必须“图标+标题+文案/操作”，不能只变颜色；可用 HDS SnackBar/ActionBar（需核验支持）；reduced-motion 为 Design Hub 质量基线，非 HarmonyOS 官方明文 |

> 说明：模板主要按已验证的**手机档**书写，同时在有明确证据的组件上保留平板/折叠/PC 规则（尤其半模态、底部页签、按钮响应式）。模板里的 reduced-motion、协议默认不勾选、错误摘要等属于 Design Hub 通用可访问性基线，不冒充 HarmonyOS 官方强制条款。

---

## 8. 未确认项、冲突与缺口（对应 JSON `unconfirmed`）

| ID | 项目 | 状态 | 说明与下一步 |
|---|---|---|---|
| U01 | `background_primary/secondary` 深色值 | 冲突 | 正文称二者深色默认都“黑色”，全量表却给 `#ffe5e5e5`/`#ff191a1c`。核对官方系统资源/API或真机采样后再设正式 bg；当前勿写入导出。 |
| U02 | 通用按钮数字高度/内边距/胶囊圆角 | 未确认 | S27 仅有 NORMAL/SMALL 枚举、最大宽 448vp、按钮间距 12vp、半模态内边距 16vp；高度只在图片中。华为账号按钮 28–60vp 不可外推。查 ArkUI Button 默认值/样式规范。 |
| U03 | 当前版浮层阴影 `shadow.overlay` | 未确认 | 未在现行设计文档取得数值；归档 V1 数值不用。查当前阴影/ArkUI/HDS 默认主题。 |
| U04 | blur radius、saturation、opacity 等材质参数 | 未确认 | 只有 5 档枚举、场景推荐、1px/32vp/16vp 等范围；无具体模糊/透明数值。需 API 文档+真机验收；先以能力枚举表达。 |
| U05 | HarmonyOS Sans 字体许可 | 未确认 | 官方页提供下载/字重，但未取得一手许可正文；论坛说法不采纳为判定。不打包字体文件。 |
| U06 | 设计资源、Symbol 导出物、HDS 资源再分发 | 未确认 | 门户、Symbol、HDS 可访问/可下载不等于可再分发；论坛答复非许可条款。取得正式条款前不收集素材。 |
| U07 | HarmonyOS Sans 的 CSS 数值字重映射 | 未确认 | 仅名称无 100–900；查字体元数据/官方指南，Web 映射标为派生。 |
| U08 | 排版表 vp 与 ArkUI fontSize 默认 fp 的统一 | 未确认 | S06 用 vp，S26 明确 fontSize 默认 fp。用 DevEco 验证系统字号资源 `$r('sys.float.Body_M')` 等并记录映射；代码用 fp/资源。 |
| U09 | `comp_background_list_card`、`interactive_disable` 数值 | 未确认 | 正文出现名称，全量表未找到对应值；不编造，查主题资源定义。 |
| U10 | 通用登录/设置/结算/反馈的官方专用模板 | 未确认 | 仅核实到华为账号品牌登录规范及基础组件规范；本次模板为原创组合。 |
| U11 | Caption_M 10vp 与最小推荐 12vp | 口径冲突 | S06 列 10vp 手机说明文本，S09 推荐 ≥12vp（最低≥8）。模板默认 Caption_L 12vp；若用 10vp 需边界说明+真机可读性测试。 |
| U12 | 归档旧版值适用性 | 已排除 | 旧字体/阴影等 V1 页面标注归档不再维护，不纳入 tokens。 |
| U13 | Flutter/RN 适配与 API 24/6.1.1 兼容 | 未确认 | 仅核验仓库页面/许可/分支；需锁定 commit/tag，做最小构建、真机与许可审计。 |
| U14 | DevEco Studio/SDK/HDS 再分发 | 未确认 | 非开源专有分发；不将安装包/提取组件纳入公开可再分发物。 |

**其他风险提示**：
- 搜索索引到官方开发文档摘要称“从 API 26.0.0 开始 ArkUI 新增沉浸光感”，但本次未抓取该开发页正文，且与新版 SDK 版本号体系的关系未核验，不把它写成确定的版本门槛；采用 HDS/沉浸材质前须查所持 SDK 的 API 可用性并真机验收。
- 设计规范页面会持续更新；本次为 2026-12-15 快照。实施/导出前应重访来源并记录版本/日期。
- 默认语义色不是自动通过 WCAG 的保证，尤其 40%/20% alpha 的文字/图标、2.2:1 控件边界与深色 >17.6:1 的“过高也刺眼”上限需要实际合成底色计算。
- HDS 仅中国境内、部分视效仅 Phone/Tablet 且模拟器不可用；产品面向其他地区或需要模拟器验收时不要把 HDS 沉浸视效作为唯一呈现路径。

---

## 9. 对 Design Hub 的落地建议

1. 新增 `harmonyos` 平台 profile（先手机，再折叠/平板/PC/穿戴），保留独立 token 命名空间，不覆盖 iOS/Android 基线。
2. 校验规则：移动端主要触控热区 `≥48vp` 推荐，`<48` warning、`<40` error；最小字号手机推荐 12vp / 绝对 8vp；正文对比度浅色 ≥4.5:1、深色建议 ≥5:1；深色白字避免 >17.6:1；状态不仅靠颜色（ΔEuv 与形状/文案线索共同考虑）。
3. 增加安全区/窗口适配校验：窗口宽度而非设备型号驱动列数；检查标题栏/底部页签/半模态与底部导航条、键盘、挖孔避让；分屏、横屏、折叠态纳入验收。
4. 增加 1.75× 大字体适配场景（含 2.0×/3.2×压力测试）：含文本的按钮、列表项、页签不得写死单行高度；可横向转纵向；图标不随字体放大；不把不必要的信息截断。
5. 12 槽位映射先采用本文提案；`bg` 暗色和 `shadow.overlay` 保持空缺/待确认，不让 `design_export` 生成看似精确但无证据的值。
6. 把沉浸光感/HDS 材质作为能力分级主题包：保留默认不透明回退、地区/设备/模拟器降级；品牌登录按钮独立成 `huaweiAccount` 组件层。
7. 模板按第 7 节目录产出原创原型；只引用令牌 ID，不复制官方源文件；在模板说明保留“非官方模板、组合依据、未确认项”声明。
8. 版本治理：每个 token 记录 sourceIds、官方 URL/抓取 URL、访问日、原文名与证据类型；官方更新时重新抓取 `.md` 正文并对比，不沿用缓存或二手博客数值。

---

## 10. 来源清单（全部访问于 2026-12-15）

### 10.1 官方设计文档（HarmonyOS Design）

- **S01** [布局基础](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/design-layout-basics-0000001795579413)（抓取 [.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/design-layout-basics-0000001795579413.md)）
- **S02** [间隔参数](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/interval-parameter-0000002562577161)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/interval-parameter-0000002562577161.md)）
- **S03** [圆角参数](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/corner-radius-parameter-0000002556468705)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/corner-radius-parameter-0000002556468705.md)）
- **S04** [色彩](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/color-0000001776857164)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/color-0000001776857164.md)）
- **S05** [深色模式](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/dark-mode-0000001823255497)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/dark-mode-0000001823255497.md)）
- **S06** [文本排版](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/typography-0000002622688363)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/typography-0000002622688363.md)）
- **S07** [鸿蒙黑体 HarmonyOS Sans](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/font-0000001828772001)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/font-0000001828772001.md)）
- **S08** [动效属性](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/animation-attributes-0000001797117229)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/animation-attributes-0000001797117229.md)）
- **S09** [通用应用 UX 体验标准](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/ux-guidelines-general-0000001760708152)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/ux-guidelines-general-0000001760708152.md)）
- **S10** [半模态面板](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/bindsheet-0000001956852753)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/bindsheet-0000001956852753.md)）
- **S11** [标题栏](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/titlebar-0000001929628982)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/titlebar-0000001929628982.md)）
- **S12** [底部页签](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/bottomtab-0000001956787789)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/bottomtab-0000001956787789.md)）
- **S13** [列表](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/list-0000001929853910)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/list-0000001929853910.md)）
- **S14** [隐私](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/privacy-0000001929972682)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/privacy-0000001929972682.md)）
- **S15** [HarmonyOS Symbol](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/system-icons-0000001929854962)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/system-icons-0000001929854962.md)）
- **S16** [沉浸光感](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/immersivelight-0000002612101053)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/immersivelight-0000002612101053.md)）
- **S27** [按钮](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/button-0000001929683228)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/button-0000001929683228.md)）
- **S28** [华为账号开放登录](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/id-0000001880001344)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-ux-design/id-0000001880001344.md)；品牌专有组件规范）

### 10.2 官方开发/工具/版本文档

- **S17** [ArkUI简介](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/arkui-overview)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/arkui-overview.md)）
- **S18** [UI开发（ArkTS声明式开发范式）概述](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/arkts-ui-development-overview)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/arkts-ui-development-overview.md)）
- **S19** [UI Design Kit简介](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/ui-design-introduction)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/ui-design-introduction.md)）
- **S20** [开发准备](https://developer.huawei.com/consumer/cn/doc/doccenter-getting-started/start-overview)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-getting-started/start-overview.md)）
- **S21** [DevEco Studio 工具概述](https://developer.huawei.com/consumer/cn/doc/doccenter-deveco-studio/ide-tools-overview)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-deveco-studio/ide-tools-overview.md)）
- **S22** [版本概览 6.1.1(24)](https://developer.huawei.com/consumer/cn/doc/doccenter-release-notes/overview-611)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-release-notes/overview-611.md)）
- **S23** [工程模板介绍](https://developer.huawei.com/consumer/cn/doc/doccenter-deveco-studio/ide-template)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-deveco-studio/ide-template.md)）
- **S24** [无障碍开发指导](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/arkts-universal-attributes-accessibility)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/arkts-universal-attributes-accessibility.md)）
- **S25** [支持适老化](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/arkui-support-for-aging-adaptation)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-capabilities/arkui-support-for-aging-adaptation.md)）
- **S26** [如何设置Text的字体，可以不受系统设置里显示字体大小的影响（FAQ）](https://developer.huawei.com/consumer/cn/doc/doccenter-dev-faq/faqs-arkui-248)（[.md](https://developer.huawei.com/consumer/cn/doc/doccenter-dev-faq/faqs-arkui-248.md)）

### 10.3 仓库、设计资源与跨端框架

- **S29** [OpenHarmony arkui_ace_engine（Gitee）](https://gitee.com/openharmony/arkui_ace_engine)；核验：[Gitee API](https://gitee.com/api/v5/repos/openharmony/arkui_ace_engine)、[GitHub API](https://api.github.com/repos/openharmony/arkui_ace_engine)、[LICENSE](https://raw.githubusercontent.com/openharmony/arkui_ace_engine/master/LICENSE)、[README_zh](https://raw.githubusercontent.com/openharmony/arkui_ace_engine/master/README_zh.md)。Apache-2.0。
- **S30** [OpenHarmony docs（Gitee）](https://gitee.com/openharmony/docs)；核验：[Gitee API](https://gitee.com/api/v5/repos/openharmony/docs)、[GitHub API](https://api.github.com/repos/openharmony/docs)。元数据 CC-BY-4.0。
- **S31** [OpenHarmony applications_app_samples（Gitee）](https://gitee.com/openharmony/applications_app_samples)；核验：[Gitee API](https://gitee.com/api/v5/repos/openharmony/applications_app_samples)。Apache-2.0。
- **S32** [HarmonyOS Samples（Gitee）](https://gitee.com/harmonyos/samples)；核验：[Gitee API](https://gitee.com/api/v5/repos/harmonyos/samples)；[HarmonyOS_NEXT 索引](https://gitee.com/harmonyos/samples/tree/master/HarmonyOS_NEXT)。Apache-2.0。
- **S33** [ArkUI-X概览（GitHub arkui-x/docs）](https://github.com/arkui-x/docs/blob/master/zh-cn/ArkUI-X-Overview-zh.md)；核验：[GitHub API](https://api.github.com/repos/arkui-x/docs)。官方索引摘要：主要遵循 Apache-2.0，各仓 LICENSE 为准，三方软件遵从原许可；文档仓元数据 CC-BY-4.0。
- **S34** [CPF-Flutter/flutter_flutter（AtomGit）](https://atomgit.com/CPF-Flutter/flutter_flutter)。页面标识 BSD-3-Clause；观察分支 `oh-3.35.7-release`。
- **S35** [CPF-RN/ohos_react_native（GitCode，原 openharmony-sig 地址重定向）](https://gitcode.com/CPF-RN/ohos_react_native)。页面标识 MIT；观察分支 `main`。
- **S36** [openharmony-sig/ohos_react_native（Gitee 旧镜像）](https://gitee.com/openharmony-sig/ohos_react_native)；核验：[Gitee API](https://gitee.com/api/v5/repos/openharmony-sig/ohos_react_native)。MIT。
- **S37** [HarmonyOS 设计资源门户](https://developer.huawei.com/consumer/cn/design/resource/)。核验：页面标题与 meta 描述；动态正文未抓取，未下载素材。
- **S38** [HarmonyOS Symbol 图标库](https://developer.huawei.com/consumer/cn/design/harmonyos-symbol/)。核验：页面标题；由 S15 官方文档引用。

> 未列为一级来源的搜索索引：旧版归档字体/阴影页、论坛/博客/问答站点的二手说法（例如论坛对字体许可、Symbol 商用、沉浸光感 API 26 的论述）仅用于发现问题，不作为数值或再分发判定依据，也未写入 tokens。

---

## 11. 交付验证与许可声明

- 交付文件仅写入 `D:\dsh-tools\research\harmony.md` 与 `D:\dsh-tools\research\harmony.json`，未修改其他文件。
- 已用 Node：`JSON.parse` 通过；tokens 共 199 条（layout 19、spacing 29、radius 8、typography 17、color 25、motion 15、material 10、icon 8、components 40、accessibility 28）；sources 38；engines 7；interactions 34；templates 8；unconfirmed 14。校验了必需字段、sourceIds 引用、tokens 全局唯一 ID、evidenceType 取值、templates 的 requiredTokens 与映射引用，错误数 0。
- 本报告是设计/工程调研，不构成法律意见。数值事实可引用但请保留来源；字体、图标、设计资源、SDK 及第三方框架代码的许可应以其原始许可文本和法务复核为准。
