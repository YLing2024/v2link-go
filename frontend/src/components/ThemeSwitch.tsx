/**
 * ThemeSwitch —— 顶栏常驻的主题三态切换（自动 / 亮色 / 暗色）。
 *
 * 文件职责：包装 antd Segmented，读写 `../theme` 的持久化状态；不自行落 DOM 主题，
 * 由 theme.ts 统一写 `<html data-theme>` 与 color-scheme。窄屏时由 Dashboard 收进抽屉，
 * props 不变。可访问性：Segmented 原生支持键盘左右切换与 aria-checked。
 */
import { Segmented } from 'antd'
import { useThemeMode, type ThemeMode } from '../theme'

/**
 * 主题三态分段控件。
 *
 * @param props.block 是否撑满父级宽度并纵向铺开（默认 false）；窄屏抽屉内传 true
 * @returns antd Segmented；选中项为当前持久化模式（auto | light | dark）
 */
export function ThemeSwitch({ block = false }: { block?: boolean }) {
  const { mode, setMode } = useThemeMode()
  return (
    <Segmented
      size="small"
      block={block}
      value={mode}
      onChange={(value) => setMode(value as ThemeMode)}
      options={[
        { label: '自动', value: 'auto' },
        { label: '亮色', value: 'light' },
        { label: '暗色', value: 'dark' },
      ]}
    />
  )
}
