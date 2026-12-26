# v2link 前端设计语言（FlClash 风格）

> 本文档是 `frontend/` 的视觉规范。唯一色值 / 圆角 / 阴影来源是 `src/styles/tokens.css`
> （CSS 变量以 `--v2link-` 为前缀）；antd 主题桥接在 `src/antdTheme.ts`。其它 CSS 与组件
> 一律引用 `var(--v2link-*)`，不再引入颜色 / 圆角 / 阴影字面值。

## 1. 设计原则

- **柔和光斑背景**：浅色为灰白底 + 左上薄荷绿 / 右上淡紫 / 左下蜜桃色静态径向渐变；
  深色为深灰底 + 低透明度蓝绿 / 靛紫 / 暖橙光晕。光斑只做静态层，不做动画。
- **大圆角卡片**：主面板、登录卡片、弹窗、抽屉使用 22px 圆角、无硬边框、轻投影；
  内嵌块（工具条、输入底、结果链接盒、图表容器）用 `surface-2` 圆角 16。
- **胶囊控件**：主题三态 Segmented、快捷时长 / 档位 / 分页 / 顶栏按钮、标签、地区状态条
  使用胶囊圆角；输入框与普通按钮 12px 圆角；主按钮为强调色底 + `on-accent` 深字。
- **双主题**：浅色强调色暖橙 `#F26B1D`，深色强调色亮蓝 `#4C8DFF`；语义色为淡底 + 深字，
  颜色不是唯一语义，状态同时有文字。
- **通透顶栏**：顶栏透明 / 半透明模糊、无硬底边；窄屏隐藏顶栏操作按钮，改由「菜单」按钮
  打开右侧抽屉承载同一组操作与主题切换，不隐藏导航入口。
- **图标与淡色激活态**：顶栏操作使用内联 SVG 图标（不引入图标库），选中态用强调色 /
  强调色淡底表达；表格固定列在窄屏解除 sticky，避免遮挡前序列。
- **窄屏不横向溢出**：内容卡片、工具条、弹窗、表格滚动容器都限制在视口内；390×844 下列表
  与审计 / 连接记录表格在容器内部横滑；搜索框与工具条可换行。
- **轻动效**：150–180ms `ease`；`prefers-reduced-motion` 下全局关闭过渡与动画。

## 2. 主题机制

- 三态偏好：`auto`（跟随系统 `prefers-color-scheme`）/ `light` / `dark`，持久化在
  `localStorage.theme_mode`，逻辑在 `src/theme.ts`；`useThemeMode()` 暴露 `mode`、`resolved`、`setMode`。
- 首屏防闪白：`index.html` 内联脚本先按记忆值 + 系统偏好写 `<html data-theme>` 与
  `color-scheme`；`theme.ts` 启动后同步 DOM 与订阅者。
- CSS 令牌：`:root` 为浅色默认；`html[data-theme='dark']` 覆盖深色；
  `@media (prefers-color-scheme: dark)` 下 `html:not([data-theme='light'])` 覆盖「系统暗色且
  未手动设亮色」。
- antd：`src/main.tsx` 通过 `ConfigProvider` 传入 `buildAntdTheme(resolved)`，开启
  `cssVar: { key: 'v2link' }` 并使用 default / dark 算法；`src/antdTheme.ts` 把调色板映射到
  `colorPrimary`、`colorBgContainer`、`colorText`、`colorBorder`、语义色、圆角（12 / 22 / 10 / 8）、
  `controlHeight: 38`、阴影等 token。不修改 `colorTextLightSolid`，浅色主按钮深字由
  `themes.css` 的 `.ant-btn-primary` 用 `--v2link-on-accent` 覆盖。
- ECharts 画在 canvas 上无法解析 `var()`：`TrafficChartImpl.tsx` 运行时用 `getComputedStyle`
  读取 `--v2link-*` 令牌，主题切换时重设 option；主色为 `--v2link-accent`，第二色为
  `--v2link-chart-2`，面积渐变 22%→0。

## 3. 令牌表

### 3.1 颜色

| 变量 | 浅色 | 深色 | 用途 |
|---|---|---|---|
| `--v2link-bg` | `#F3F5F9` | `#14161A` | 页面底色 |
| `--v2link-blob-mint` | `rgba(208, 240, 230, 0.9)` | `rgba(40, 120, 110, 0.22)` | 背景光斑 1 |
| `--v2link-blob-lav` | `rgba(228, 219, 252, 0.8)` | `rgba(86, 70, 160, 0.26)` | 背景光斑 2 |
| `--v2link-blob-peach` | `rgba(252, 228, 208, 0.8)` | `rgba(140, 80, 40, 0.2)` | 背景光斑 3 |
| `--v2link-surface` | `#FFFFFF` | `#22242A` | 卡片 / 顶栏 / 弹窗主表面 |
| `--v2link-surface-2` | `#F1F3F8` | `#2B2E36` | 内嵌块 / 输入底 / 结果链接盒 |
| `--v2link-surface-3` | `#E8EBF2` | `#353945` | hover 底 / 轨道 |
| `--v2link-text` | `#1B1F26` | `#F2F4F8` | 主文字 |
| `--v2link-text-2` | `#6A7381` | `#A7AEBC` | 次级文字 / 副标题 |
| `--v2link-text-3` | `#9AA2AE` | `#7A8290` | 三级文字 / 占位 / 表头 |
| `--v2link-line` | `#E8ECF2` | `rgba(255, 255, 255, 0.08)` | 分隔线 |
| `--v2link-accent` | `#F26B1D` | `#4C8DFF` | 强调色 |
| `--v2link-accent-hover` | `#E45F13` | `#6A9EFF` | 强调色 hover |
| `--v2link-accent-active` | `#C2410C` | `#79A7FF` | 强调色 active |
| `--v2link-accent-strong` | `#C2410C` | `#79A7FF` | 白/深底上的强调文字 |
| `--v2link-accent-soft` | `#FFF0E4` | `rgba(76, 141, 255, 0.16)` | 强调色淡底 |
| `--v2link-on-accent` | `#2A1404` | `#FFFFFF` | 强调底上的文字 |
| `--v2link-success` / `--v2link-success-soft` | `#16A34A` / `#E6F6EC` | `#34D399` / `rgba(52, 211, 153, 0.14)` | 成功 |
| `--v2link-warning` / `--v2link-warning-soft` | `#C2740B` / `#FEF3D8` | `#FBBF24` / `rgba(251, 191, 36, 0.14)` | 警告 |
| `--v2link-error` / `--v2link-error-soft` | `#DC2626` / `#FDECEC` | `#F87171` / `rgba(248, 113, 113, 0.14)` | 错误 |
| `--v2link-chart-2` | `#2BB6A8` | `#37C2B4` | 流量图上行线 |
| `--v2link-mask` | `rgba(20, 30, 46, 0.28)` | `rgba(0, 0, 0, 0.5)` | 浮层遮罩 |
| `--v2link-shadow` | `0 10px 30px rgba(20,30,46,.06), 0 1px 2px rgba(20,30,46,.04)` | `0 14px 36px rgba(0,0,0,.35)` | 卡片阴影 |
| `--v2link-shadow-lg` | `0 18px 46px rgba(20,30,46,.12)` | `0 22px 60px rgba(0,0,0,.55)` | 浮层阴影 |
| `--v2link-qr-bg` | `#FFFFFF` | `#FFFFFF` | 二维码稳定白底（深色主题不反转） |

### 3.2 形状 / 间距 / 字体 / 动效

| 变量 | 值 | 说明 |
|---|---|---|
| `--v2link-radius-card` / `--v2link-radius-tile` / `--v2link-radius-control` / `--v2link-radius-pill` | `22px` / `16px` / `12px` / `999px` | 卡片 / 内嵌块 / 输入按钮 / 胶囊 |
| `--v2link-gap-card` / `--v2link-gap-section` | `16px` / `24px` | 卡片间距 / 区块间距 |
| `--v2link-content-padding` | `24px 30px 32px`（窄屏 `16px 16px 96px`） | 内容区桌面内边距 |
| `--v2link-card-padding` | `20px`（窄屏 `14px`） | 卡片内边距 |
| `--v2link-font-body` | Inter + 系统字体栈 | 正文 |
| `--v2link-font-display` | Inter Tight + Inter + 系统字体栈 | 标题 / 品牌 |
| `--v2link-font-mono` | JetBrains Mono + 等宽字体栈 | id / 时间 / 流量数字 |
| `--v2link-dur-fast` / `--v2link-dur` / `--v2link-ease` | `150ms` / `180ms` / `ease` | 过渡节奏 |

当前仓库未包含自托管字体文件；字体栈优先声明 Inter / Inter Tight / JetBrains Mono，
缺失时回退系统字体。标题 17–30px / 650 紧字距；数字统一 `tabular-nums`。

## 4. 样式分区与加载顺序

`src/styles/style.css` 是入口，先 `@import` 分区再放项目局部类与响应式收口：

1. `tokens.css`（设计令牌唯一真源：浅色 / 深色 / 跟随系统）
2. `base.css`（重置、滚动条、选区、原生焦点圈、reduced-motion）
3. `shell.css`（光斑背景、顶栏品牌与操作、菜单抽屉、内容区、登录页、底部地区条）
4. `themes.css`（antd 组件全局基调：卡片 / Segmented / 输入 / 按钮 / 表格 / 弹窗 / 抽屉 / 浮层 / Tag / Alert / 开关等）
5. `style.css` 局部段（`.mono`、`.panel-card`、表格副行与流量数字、二维码 / 结果链接盒、流量图容器、窄屏固定列降级、响应式块）

组件视觉落点：

- **顶栏**：`.app-header` + `.app-brand` / `.app-actions` / `.app-menu`；`ThemeSwitch` 为胶囊 Segmented；
  操作按钮带内联 SVG 图标。
- **主面板 / 选择列表**：`.app-content` 内 `.panel-card` 包裹 `.app-toolbar` 与 `Table.link-table`；
  表格无竖线、表头透明、行 hover `surface-2`、操作列桌面 `fixed: 'right'`。
- **生成结果**：`CopyModal` / `ClashSubModal` 的 `.result-panel` 内二维码 `.qr`（白底圆角 16）
  与 `.vless-uri`（`surface-2` 圆角 12、`overflow-wrap: anywhere`）。
- **审计 / 连接表**：`AuditModal` / `LinkDetailModal` 的 `Table.data-table` + `.pager-row` 胶囊按钮，
  表格 `scroll.x` 内部横滑。
- **弹窗 / 抽屉**：圆角 22、表面色、`shadow-lg`、模糊遮罩、`max-width: calc(100vw - 32px)`；
  窄屏抽屉保留右侧 22px 圆角。
- **登录页**：光斑背景 + 居中 22px 圆角卡片 + 胶囊输入与主按钮。
- **底部地区条**：悬浮胶囊条，`overflow-x: auto` 内部横滑。

## 5. 响应式与可访问性

- 断点：`（≤991px 或 pointer: coarse）` 提升可见文本到 ≥12px、触摸目标 ≥44px、输入 ≥44px、
  Space 间距 ≥8px；`≤767px` 顶栏操作收进抽屉、内容内边距 16、结果搜索框占满换行；
  `≤900px` 表格固定列 `position: static` 且隐藏 sticky 阴影，避免操作列遮挡前序列。
- `prefers-reduced-motion: reduce` 下全局缩短动画与过渡。
- 正文 / 次级文字 / 强调底文字按 WCAG AA 选色：浅色橙底用 `--v2link-on-accent` 深字。
- 图标仅为装饰（`aria-hidden`），按钮可访问名称保留可见文案；二维码有 `alt`，
  图表容器 `role="img"` + `aria-label`；状态标签同时有文字，不只靠颜色。

## 6. 测试

- `src/components/responsive.test.tsx`：表格横滑结构、字号 / 触摸目标响应式规则。
- `src/components/design.test.ts`：令牌浅深取值、antd 主题桥接、主题三态落 DOM、窄屏固定列降级规则。
- `docs/COMPONENTS.md` 登记每个可复用组件；改动组件时同步补文件头 TSDoc 与登记行。
