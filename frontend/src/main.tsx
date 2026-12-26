import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App as AntdApp, ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import App from './App'
import { useThemeMode } from './theme'
import { buildAntdTheme } from './antdTheme'
import './styles/style.css'

// 根组件：antd ConfigProvider（中文 locale；主题令牌由 antdTheme.ts 统一映射，
// 浅色暖橙 / 深色亮蓝跟随解析后的明暗切换；cssVar.key='v2link' 与 body.v2link 对齐）。
function Root() {
  const { resolved } = useThemeMode()
  return (
    <ConfigProvider
      locale={zhCN}
      button={{ autoInsertSpace: false }}
      theme={buildAntdTheme(resolved)}
    >
      <AntdApp>
        <App />
      </AntdApp>
    </ConfigProvider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
