/**
 * CopyModal —— 复制 vless 链接 + 二维码展示。
 *
 * 文件职责：按 alias → note → id 回退生成节点名与 vless URI，用 qrcode 生成 dataURL，
 * 并提供复制按钮（剪贴板不可用时回退 prompt）。不改变链接生成 / 复制语义。
 * 可访问性：二维码 img 有 alt，复制结果用按钮文案切换提示。
 */
import { useEffect, useState } from 'react'
import { Button, Space, Typography } from 'antd'
import QRCode from 'qrcode'
import Modal from './Modal'
import { displayAlias, vlessLink } from '../lib/vless'
import type { Link } from '../types'

/**
 * 链接二维码与复制弹窗。
 *
 * @param props.link 目标链接记录；节点名按 alias → note → id 回退
 * @param props.onClose 关闭弹窗回调
 */
export function CopyModal({ link, onClose }: { link: Link; onClose: () => void }) {
  const name = displayAlias(link)
  const uri = vlessLink(link.uuid, undefined, undefined, name)
  const [qr, setQr] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    QRCode.toDataURL(uri, { margin: 1, width: 260 })
      .then((url) => setQr(url))
      .catch(() => setQr(''))
  }, [uri])

  async function copy() {
    try {
      await navigator.clipboard.writeText(uri)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // 剪贴板不可用（非 https 等）：回退提示手动复制
      window.prompt('复制链接', uri)
    }
  }

  return (
    <Modal title="链接详情" onClose={onClose} width={340}>
      <Space
        direction="vertical"
        size={14}
        align="center"
        className="result-panel"
        style={{ width: '100%' }}
      >
        {qr ? <img src={qr} alt="二维码" className="qr" /> : <div className="qr qr-empty">…</div>}
        <div className="vless-uri">{uri}</div>
        <Typography.Text type="secondary">
          {link.alias
            ? `节点名：${name}`
            : `节点名：${name}（未设别名，回退${link.note ? '备注' : '链接 ID'}）`}
        </Typography.Text>
        <Button autoInsertSpace={false} type="primary" block onClick={copy}>
          {copied ? '已复制' : '复制链接'}
        </Button>
      </Space>
    </Modal>
  )
}
