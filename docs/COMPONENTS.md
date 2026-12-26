# 前端组件登记（COMPONENTS.md）

本文件登记 `frontend/src/components/` 下的可复用组件。

**说明**：本仓库前端已按 FlClash 风格统一改版（见 `docs/DESIGN.md`）。所有组件文件头均带
TSDoc：用途、props / 事件语义、使用要点与可访问性注意事项；后续新增或改动组件时必须
同一笔更新本表与文件头。

- 设计语言：FlClash 风格（浅色暖橙 `#F26B1D` / 深色亮蓝 `#4C8DFF`、柔和光斑、22px 大圆角卡片、
  胶囊控件、淡色激活态）。令牌唯一来源 `src/styles/tokens.css`（`--v2link-*`），
  antd 桥接 `src/antdTheme.ts`。
- 样式分区：`style.css` 入口按序 `@import` → `tokens.css` / `base.css` / `shell.css` / `themes.css`，
  再接项目局部类与响应式收口（窄屏固定列降级、触摸目标、字号下限）。
- 主题三态：自动 / 亮色 / 暗色，存 `localStorage.theme_mode`，由 `src/theme.ts` 驱动
  `<html data-theme>` 与 `color-scheme`。
- 窄屏 / 触摸适配：`（≤991px 或 pointer: coarse）` 下可见文本 ≥12px、主要操作 ≥44px、
  关闭 / 图标 ≥32px、表单控件 ≥44px、相邻目标间距 ≥8px；`≤900px` 固定列解除 sticky；
  390×844 下列表/审计/连接记录在表格容器内部横滑，页面无横向溢出。
- 不引入 Storybook；不引入新的图标 / UI / 路由 / 状态库（顶栏图标为内联 SVG）。
- 组件类型定义来自 `frontend/src/types.ts`（如 `Link`、`TrafficPoint`、`AuditRecord`）。

| 组件 | 用途 | 关键 props（默认值） | 最小示例 | 注意事项 |
|---|---|---|---|---|
| `Dashboard`（默认导出） | 主面板：顶栏、选择列表卡片、操作入口、地区状态条、弹窗与抽屉。 | 无 | `import Dashboard from './components/Dashboard'` | 承载页面级状态；窄屏顶栏操作收进右侧抽屉（`.app-drawer`）；行选择与删除/吊销/订阅逻辑保持既有契约；TSDoc 见文件头。 |
| `Login`（默认导出） | 内置账号登录页（builtin 模式），光斑背景 + 圆角登录卡片。 | `onSuccess: (name) => void` | `<Login onSuccess={setUser} />` | `sso` 模式下由外部决定不渲染；提交走 `/api/auth/login`；429 冷却倒计时不变。 |
| `CreateModal` | 新建链接弹窗（时长快捷档 / 绝对时刻 / 永久）。 | `onClose: () => void`、`onCreated: () => void` | `<CreateModal onClose={fn} onCreated={reload} />` | 导出 `QUICK_EXPIRY` 档位常量；创建优先级与后端一致（permanent > expiresAt > hours）；快捷档用 `.chip-row` 胶囊按钮。 |
| `CopyModal` | 复制 vless 链接 + 二维码展示（生成结果）。 | `link: Link`、`onClose: () => void` | `<CopyModal link={l} onClose={fn} />` | 节点名走 `alias → note → id` 回退；结果区 `.result-panel`，二维码 `.qr` 稳定白底，链接盒自动换行；剪贴板不可用回退手动选择。 |
| `ActModal` | 吊销 / 编辑过期时间操作弹窗。 | `link: Link`、`onClose: () => void`、`onDone: (updated: Link) => void` | `<ActModal link={l} onClose={fn} onDone={fn2} />` | 三选一语义（hours / expiresAt / permanent）与后端校验一致；二次确认文案不变。 |
| `LinkDetailModal` | 链接详情：流量趋势 + 连接记录。 | `link: Link`、`onClose: () => void` | `<LinkDetailModal link={l} onClose={fn} />` | 流量走 `/traffic`，连接分页走 `/connections`；表格带 `scroll.x` + `data-table` 类，搜索框窄屏占满换行，分页按钮胶囊化。 |
| `AuditModal` | 审计日志查看（分页，审计表）。 | `onClose: () => void` | `<AuditModal onClose={fn} />` | 行动 `action` 到状态的色值映射在本文件内维护；表格 `scroll.x` + `data-table` 类，窄屏容器内横滑。 |
| `ClashSubModal` | 生成 / 抓取 Clash 临时订阅（生成结果）。 | `linkIds: string[]`、`onClose: () => void` | `<ClashSubModal linkIds={ids} onClose={fn} />` | 订阅 token 即凭据；创建需鉴权，抓取免鉴权；结果区 `.result-panel`，按钮胶囊化，二维码白底。 |
| `TrafficChart`（默认导出） | ECharts 流量图入口（`React.lazy` 独立 chunk）。 | `points: TrafficPoint[]` | `<TrafficChart points={pts} />` | 仅负责懒加载与占位；颜色由实现从 `--v2link-*` 令牌读取。 |
| `TrafficChartImpl`（默认导出） | `TrafficChart` 的实际实现（被 lazy 加载）。 | `points: TrafficPoint[]` | 见 `TrafficChart.tsx` | 不直接引用；算法在 `lib/trafficChart.ts`（纯函数，有单测）；主线 `--v2link-accent`、上行线 `--v2link-chart-2`、面积渐变 22%→0；轴标签字号窄屏/触摸下 10→12px。 |
| `RegionProbeBar` | 底部地区连通性悬浮状态条。 | 无 | `<RegionProbeBar />` | 挂载拉取 `/api/regions/probes`，仅刷新相对时间；失败不致命；条内可横向滚动，不撑破页面。 |
| `ThemeSwitch` | 顶栏 / 抽屉主题三态切换（自动 / 亮色 / 暗色）。 | `block = false` | `<ThemeSwitch block />` | 胶囊 Segmented；三态存 `theme_mode`；窄屏收进抽屉但保持可见可点。 |
| `Modal`（默认导出） | 通用弹窗（antd Modal 薄封装）。 | `title: string`、`onClose: () => void`、`children: ReactNode`、`width = 420` | `<Modal title="标题" onClose={fn}>…</Modal>` | Esc / 遮罩关闭沿用 antd 默认；`footer=null`，按钮由调用方排布；弹窗圆角 22、遮罩模糊，窄屏 `max-width: calc(100vw - 32px)`。 |
