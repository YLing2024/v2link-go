/**
 * Modal —— 通用弹窗：对 antd Modal 的薄封装。
 *
 * 文件职责：统一弹窗行为与外观入口（圆角、遮罩、Esc / 点击遮罩关闭），
 * 不渲染默认底部按钮，动作按钮由调用方通过 children 自行排布。
 * 可访问性：保留 antd 的焦点陷阱、Esc 关闭与关闭按钮 aria-label。
 */
import { Modal as AntdModal } from 'antd'

/**
 * 通用弹窗组件。
 *
 * @param props.title 弹窗标题（必填）
 * @param props.onClose 关闭回调（Esc、遮罩、右上角关闭按钮共用）
 * @param props.children 弹窗正文；动作按钮由调用方排布
 * @param props.width 弹窗宽度（默认 420；窄屏由样式约束在视口内）
 * @returns antd Modal；打开即挂载（open），关闭后销毁内容（destroyOnHidden）
 */
export default function Modal({
  title,
  onClose,
  children,
  width = 420,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
  width?: number
}) {
  return (
    <AntdModal
      title={title}
      open
      onCancel={onClose}
      footer={null}
      width={width}
      keyboard
      maskClosable
      destroyOnHidden
    >
      {children}
    </AntdModal>
  )
}
