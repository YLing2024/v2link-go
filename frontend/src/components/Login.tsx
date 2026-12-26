/**
 * Login —— 内置账号登录页（AUTH_MODE=builtin）。
 *
 * 文件职责：渲染居中卡片登录表单，提交走 `../api` 的 `login`，处理 429 冷却倒计时；
 * 不改变会话 cookie、错误文案或认证语义。不变量：表单字段仅账号 / 口令，禁用态由
 * `loading || cooldown > 0` 或空输入决定。
 */
import { useEffect, useState } from 'react'
import { Alert, Button, Form, Input, Typography } from 'antd'
import { ApiError, login } from '../api'

interface LoginForm {
  username: string
  password: string
}

/**
 * 登录页组件。
 *
 * @param props.onSuccess 登录成功后回调，参数为后端返回的用户名
 * 使用要点：仅在 builtin 模式下由 App 渲染；表单用 antd Form，错误用 Alert 内联展示。
 * 可访问性：输入框带 autocomplete，主按钮 loading 期间禁用，冷却倒计时文本完整可读。
 */
export default function Login({ onSuccess }: { onSuccess: (name: string) => void }) {
  const [form] = Form.useForm<LoginForm>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const username = Form.useWatch('username', form)
  const password = Form.useWatch('password', form)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => setCooldown((s) => (s > 0 ? s - 1 : 0)), 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  async function submit(values: LoginForm) {
    if (loading || cooldown > 0) return
    setError('')
    setLoading(true)
    try {
      const user = await login(values.username.trim(), values.password)
      onSuccess(user.name)
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setCooldown(err.retryAfter && err.retryAfter > 0 ? err.retryAfter : 60)
        setError('尝试过于频繁')
      } else {
        setError((err as Error).message || '登录失败')
      }
    } finally {
      setLoading(false)
    }
  }

  const blocked = loading || cooldown > 0

  return (
    <div className="login-screen">
      <div className="login-card">
        <Typography.Title level={3} className="login-logo">
          <svg
            className="app-brand-mark"
            width="26"
            height="26"
            viewBox="0 0 512 512"
            aria-hidden="true"
            style={{ marginRight: 8, verticalAlign: '-4px' }}
          >
            <rect
              x="128"
              y="196"
              width="150"
              height="120"
              rx="60"
              fill="none"
              stroke="currentColor"
              strokeWidth="28"
              transform="rotate(-20 203 256)"
            />
            <rect
              x="234"
              y="196"
              width="150"
              height="120"
              rx="60"
              fill="none"
              stroke="var(--v2link-accent)"
              strokeWidth="28"
              transform="rotate(-20 309 256)"
            />
          </svg>
          v2link
        </Typography.Title>
        <Typography.Text type="secondary">临时 VLESS 链接</Typography.Text>
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          className="login-form"
          onFinish={submit}
        >
          {error && (
            <Alert
              className="login-error"
              type="error"
              showIcon
              message={cooldown > 0 ? `尝试过于频繁，请 ${cooldown} 秒后再试` : error}
            />
          )}
          <Form.Item label="账号" name="username">
            <Input autoComplete="username" autoFocus disabled={blocked} />
          </Form.Item>
          <Form.Item label="口令" name="password">
            <Input.Password autoComplete="current-password" disabled={blocked} />
          </Form.Item>
          <Button
            autoInsertSpace={false}
            type="primary"
            htmlType="submit"
            block
            loading={loading}
            disabled={blocked || !username?.trim() || !password}
          >
            {loading ? '登录中…' : '登录'}
          </Button>
        </Form>
      </div>
    </div>
  )
}
