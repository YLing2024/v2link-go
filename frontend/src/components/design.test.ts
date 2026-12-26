/**
 * FlClash 设计规范回归测试：令牌唯一真源、antd 主题桥接、主题三态落 DOM、
 * 窄屏固定列降级与关键布局约束。纯静态断言 + 少量 DOM，不依赖真实浏览器布局。
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import process from 'node:process'
import { afterEach, describe, expect, it } from 'vitest'
import { buildAntdTheme } from '../antdTheme'
import { getThemeMode, resolveTheme, setThemeMode, systemTheme } from '../theme'

const stylesDir = resolve(process.cwd(), 'src/styles')
const readStyle = (name: string): string => readFileSync(resolve(stylesDir, name), 'utf8')

const tokens = readStyle('tokens.css')
const base = readStyle('base.css')
const shell = readStyle('shell.css')
const themes = readStyle('themes.css')
const style = readStyle('style.css')

// jsdom 下没有可用的 localStorage（Node 也提示未提供 --localstorage-file），
// 用内存实现替代，验证主题三态持久化逻辑本身。
const memory = new Map<string, string>()
const memoryStorage: Storage = {
  get length() {
    return memory.size
  },
  clear: () => memory.clear(),
  getItem: (key) => memory.get(key) ?? null,
  key: (index) => [...memory.keys()][index] ?? null,
  removeItem: (key) => {
    memory.delete(key)
  },
  setItem: (key, value) => {
    memory.set(key, String(value))
  },
}
Object.defineProperty(window, 'localStorage', { configurable: true, value: memoryStorage })

/** 取指定媒体查询头的完整块内容（括号配平；找不到即失败）。 */
function mediaBlock(css: string, header: string): string {
  const start = css.indexOf(header)
  expect(start, `存在 ${header}`).toBeGreaterThan(-1)
  const open = css.indexOf('{', start)
  let depth = 0
  for (let i = open; i < css.length; i++) {
    if (css[i] === '{') depth++
    else if (css[i] === '}') {
      depth--
      if (depth === 0) return css.slice(open + 1, i)
    }
  }
  throw new Error(`${header} 括号不配平`)
}

describe('设计令牌（tokens.css）', () => {
  it('浅色 / 深色强调色、表面、圆角与阴影符合 FlClash 规范', () => {
    const light = /:root\s*\{([\s\S]*?)\n\}/.exec(tokens)?.[1] ?? ''
    const dark = /html\[data-theme='dark'\]\s*\{([\s\S]*?)\n\}/.exec(tokens)?.[1] ?? ''
    expect(light).toContain('--v2link-accent: #f26b1d;')
    expect(light).toContain('--v2link-on-accent: #2a1404;')
    expect(light).toContain('--v2link-bg: #f3f5f9;')
    expect(light).toContain('--v2link-radius-card: 22px;')
    expect(light).toContain('--v2link-radius-tile: 16px;')
    expect(light).toContain('--v2link-radius-control: 12px;')
    expect(light).toContain('--v2link-radius-pill: 999px;')
    expect(light).toContain('--v2link-blob-mint:')
    expect(light).toContain('--v2link-shadow: 0 10px 30px rgba(20, 30, 46, 0.06)')
    expect(dark).toContain('--v2link-accent: #4c8dff;')
    expect(dark).toContain('--v2link-bg: #14161a;')
    expect(dark).toContain('--v2link-surface: #22242a;')
    expect(dark).toContain('--v2link-on-accent: #ffffff;')
    expect(dark).toContain('--v2link-shadow: 0 14px 36px rgba(0, 0, 0, 0.35);')
  })

  it('保留系统暗色跟随且不覆盖显式亮色', () => {
    const auto = mediaBlock(tokens, '@media (prefers-color-scheme: dark)')
    expect(auto).toContain("html:not([data-theme='light'])")
    expect(auto).toContain('--v2link-accent: #4c8dff;')
  })

  it('其它样式文件不出现字面色值（旧默认主色 / hex）', () => {
    for (const [name, css] of Object.entries({ base, shell, themes, style })) {
      expect(css, `${name} 不应残留旧默认主色`).not.toMatch(/#1677ff/i)
      expect(css, `${name} 的颜色应引用 --v2link-* 令牌`).not.toMatch(/#[0-9a-f]{3,6}\b/i)
    }
  })
})

describe('antd 主题桥接（antdTheme.ts）', () => {
  it('浅色映射到暖橙令牌与 12 / 22 圆角，并保留 cssVar key=v2link', () => {
    const cfg = buildAntdTheme('light')
    expect(cfg.token?.colorPrimary).toBe('#f26b1d')
    expect(cfg.token?.colorPrimaryActive).toBe('#c2410c')
    expect(cfg.token?.colorBgContainer).toBe('#ffffff')
    expect(cfg.token?.colorBgLayout).toBe('transparent')
    expect(cfg.token?.borderRadius).toBe(12)
    expect(cfg.token?.borderRadiusLG).toBe(22)
    expect(cfg.cssVar).toEqual({ key: 'v2link' })
  })

  it('深色映射到亮蓝令牌与深色表面', () => {
    const cfg = buildAntdTheme('dark')
    expect(cfg.token?.colorPrimary).toBe('#4c8dff')
    expect(cfg.token?.colorPrimaryHover).toBe('#6a9eff')
    expect(cfg.token?.colorBgContainer).toBe('#22242a')
    expect(cfg.token?.colorBgLayout).toBe('transparent')
    expect(cfg.token?.colorText).toBe('#f2f4f8')
  })
})

describe('主题三态（自动 / 亮色 / 暗色）', () => {
  afterEach(() => {
    setThemeMode('auto')
    memory.clear()
  })

  it('setThemeMode 持久化并写入 html data-theme / color-scheme', () => {
    setThemeMode('dark')
    expect(getThemeMode()).toBe('dark')
    expect(window.localStorage.getItem('theme_mode')).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')

    setThemeMode('light')
    expect(getThemeMode()).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(document.documentElement.style.colorScheme).toBe('light')

    setThemeMode('auto')
    expect(getThemeMode()).toBe('auto')
    expect(document.documentElement.getAttribute('data-theme')).toBe(
      resolveTheme('auto') === 'dark' ? 'dark' : 'light',
    )
    expect(resolveTheme('auto')).toBe(systemTheme())
  })
})

describe('外壳与组件视觉约束', () => {
  it('光斑背景与顶栏使用令牌，窄屏操作收进菜单按钮', () => {
    expect(shell).toContain('radial-gradient(520px 420px at 8% 6%, var(--v2link-blob-mint)')
    expect(shell).toContain('background: color-mix(in srgb, var(--v2link-bg) 84%, transparent);')
    expect(shell).toContain('border-bottom: 0;')
    const narrow = mediaBlock(shell, '@media (max-width: 767px)')
    expect(narrow).toMatch(/\.app-actions\s*\{[^}]*display:\s*none/)
    expect(narrow).toMatch(/\.app-menu\s*\{[^}]*display:\s*inline-flex/)
    expect(narrow).toMatch(/\.regionbar\s*\{[^}]*left:\s*10px/)
  })

  it('卡片、表格、弹窗、结果区使用统一圆角与令牌', () => {
    expect(style).toMatch(/\.panel-card\s*\{[^}]*border-radius:\s*var\(--v2link-radius-card\)/)
    expect(themes).toMatch(
      /\.ant-modal \.ant-modal-content\s*\{[^}]*border-radius:\s*var\(--v2link-radius-card\)/,
    )
    expect(themes).toMatch(/\.ant-modal\s*\{[^}]*max-width:\s*calc\(100vw - 32px\)/)
    expect(themes).toMatch(
      /\.ant-table-tbody > tr\.ant-table-row:hover > td[^{]*\{[^}]*background:\s*var\(--v2link-surface-2\)/,
    )
    expect(themes).toMatch(
      /\.ant-segmented \.ant-segmented-item-selected[\s\S]*?background:\s*var\(--v2link-accent\)/,
    )
    expect(style).toMatch(/\.qr\s*\{[^}]*max-width:\s*100%/)
    expect(style).toMatch(/\.qr\s*\{[^}]*background:\s*var\(--v2link-qr-bg\)/)
    expect(style).toMatch(/\.vless-uri\s*\{[^}]*overflow-wrap:\s*anywhere/)
    expect(style).toMatch(
      /\.result-panel \.ant-btn\s*\{[^}]*border-radius:\s*var\(--v2link-radius-pill\)/,
    )
  })

  it('窄屏固定列解除 sticky 且隐藏阴影，避免遮挡前序列', () => {
    const fixed = mediaBlock(style, '@media (max-width: 900px)')
    expect(fixed).toMatch(/\.ant-table-cell-fix-left[\s\S]*?\.ant-table-cell-fix-right/)
    expect(fixed).toContain('position: static !important;')
    expect(fixed).toContain('box-shadow: none !important;')
    expect(fixed).toContain('display: none !important;')
    // 桌面仍为固定列保留不透明表面，避免横向滚动时文字叠加
    expect(themes).toMatch(
      /\.ant-table-cell-fix-right\s*\{[^}]*background:\s*var\(--v2link-surface\)/,
    )
  })

  it('工具条与搜索结果在窄屏可换行/占满，不撑破页面', () => {
    const narrow = mediaBlock(style, '@media (max-width: 767px)')
    expect(narrow).toMatch(/\.app-toolbar\.ant-space\s*\{[^}]*flex-wrap:\s*wrap/)
    expect(narrow).toMatch(/\.search-row\.ant-space\s*\{[^}]*width:\s*100%/)
    expect(narrow).toMatch(/\.conn-search-input\s*\{[^}]*width:\s*100% !important/)
    expect(themes).toMatch(/\.ant-table-wrapper\s*\{[^}]*max-width:\s*100%/)
  })
})
