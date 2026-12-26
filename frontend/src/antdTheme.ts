/**
 * v2link 的 antd 主题桥接：把 FlClash 调色板映射到 antd token。
 *
 * 文件职责：为 ConfigProvider 提供浅色 / 深色两套 ThemeConfig，并保留 cssVar
 * （key='v2link'）以便自定义样式继续读取 --ant-* 变量。颜色字面值只允许出现在
 * 本文件与 src/styles/tokens.css；两者数值必须一一对应（design 测试会校验）。
 * 不修改 colorTextLightSolid：主按钮上的深色文字由 themes.css 的 .ant-btn-primary 覆盖，
 * 避免误伤 antd 其它实心反白组件。
 */
import { theme, type ThemeConfig } from 'antd'
import type { ResolvedTheme } from './theme'

/** 单套主题的调色板；字段与 tokens.css 的 --v2link-* 令牌一一对应。 */
interface V2linkPalette {
  accent: string
  accentHover: string
  accentActive: string
  accentStrong: string
  accentSoft: string
  onAccent: string
  surface: string
  surface2: string
  surface3: string
  text: string
  text2: string
  text3: string
  line: string
  success: string
  successSoft: string
  warning: string
  warningSoft: string
  error: string
  errorSoft: string
  mask: string
  shadow: string
  shadowLg: string
}

const LIGHT: V2linkPalette = {
  accent: '#f26b1d',
  accentHover: '#e45f13',
  accentActive: '#c2410c',
  accentStrong: '#c2410c',
  accentSoft: '#fff0e4',
  onAccent: '#2a1404',
  surface: '#ffffff',
  surface2: '#f1f3f8',
  surface3: '#e8ebf2',
  text: '#1b1f26',
  text2: '#6a7381',
  text3: '#9aa2ae',
  line: '#e8ecf2',
  success: '#16a34a',
  successSoft: '#e6f6ec',
  warning: '#c2740b',
  warningSoft: '#fef3d8',
  error: '#dc2626',
  errorSoft: '#fdecec',
  mask: 'rgba(20, 30, 46, 0.28)',
  shadow: '0 10px 30px rgba(20, 30, 46, 0.06), 0 1px 2px rgba(20, 30, 46, 0.04)',
  shadowLg: '0 18px 46px rgba(20, 30, 46, 0.12)',
}

const DARK: V2linkPalette = {
  accent: '#4c8dff',
  accentHover: '#6a9eff',
  accentActive: '#79a7ff',
  accentStrong: '#79a7ff',
  accentSoft: 'rgba(76, 141, 255, 0.16)',
  onAccent: '#ffffff',
  surface: '#22242a',
  surface2: '#2b2e36',
  surface3: '#353945',
  text: '#f2f4f8',
  text2: '#a7aebc',
  text3: '#7a8290',
  line: 'rgba(255, 255, 255, 0.08)',
  success: '#34d399',
  successSoft: 'rgba(52, 211, 153, 0.14)',
  warning: '#fbbf24',
  warningSoft: 'rgba(251, 191, 36, 0.14)',
  error: '#f87171',
  errorSoft: 'rgba(248, 113, 113, 0.14)',
  mask: 'rgba(0, 0, 0, 0.5)',
  shadow: '0 14px 36px rgba(0, 0, 0, 0.35)',
  shadowLg: '0 22px 60px rgba(0, 0, 0, 0.55)',
}

/**
 * 按解析后的主题生成 antd ConfigProvider 配置。
 *
 * 前置条件：`mode` 必须是 theme.ts 解析后的 'light' | 'dark'（auto 已解析）。
 * 副作用：无；返回新对象。并发语义：纯函数，可并发调用。
 *
 * @param mode 实际生效的主题（light / dark）
 * @returns antd ThemeConfig：default/dark 算法 + 映射后的设计令牌 + cssVar key='v2link'
 */
export function buildAntdTheme(mode: ResolvedTheme): ThemeConfig {
  const palette = mode === 'dark' ? DARK : LIGHT
  return {
    algorithm: mode === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    cssVar: { key: 'v2link' },
    token: {
      colorPrimary: palette.accent,
      colorPrimaryHover: palette.accentHover,
      colorPrimaryActive: palette.accentActive,
      colorPrimaryBg: palette.accentSoft,
      colorPrimaryBorder: palette.accent,
      colorPrimaryText: palette.accentStrong,
      colorLink: palette.accentStrong,
      colorLinkHover: palette.accent,
      colorLinkActive: palette.accentActive,
      colorBgContainer: palette.surface,
      colorBgElevated: palette.surface,
      colorBgLayout: 'transparent',
      colorBgMask: palette.mask,
      colorText: palette.text,
      colorTextSecondary: palette.text2,
      colorTextTertiary: palette.text3,
      colorTextQuaternary: palette.text3,
      colorBorder: palette.line,
      colorBorderSecondary: palette.line,
      colorSplit: palette.line,
      colorFill: palette.surface2,
      colorFillSecondary: palette.surface2,
      colorFillTertiary: palette.surface2,
      colorFillQuaternary: palette.surface3,
      colorFillAlter: palette.surface2,
      colorSuccess: palette.success,
      colorSuccessBg: palette.successSoft,
      colorSuccessBorder: palette.success,
      colorWarning: palette.warning,
      colorWarningBg: palette.warningSoft,
      colorWarningBorder: palette.warning,
      colorError: palette.error,
      colorErrorBg: palette.errorSoft,
      colorErrorBorder: palette.error,
      colorInfo: palette.accent,
      colorInfoBg: palette.accentSoft,
      colorInfoBorder: palette.accent,
      borderRadius: 12,
      borderRadiusLG: 22,
      borderRadiusSM: 10,
      borderRadiusXS: 8,
      controlHeight: 38,
      boxShadow: palette.shadow,
      boxShadowSecondary: palette.shadowLg,
    },
  }
}
