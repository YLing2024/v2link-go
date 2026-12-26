/**
 * Dashboard —— v2link 主面板：链接选择列表、顶栏操作、地区状态条与各功能弹窗入口。
 *
 * 文件职责：持有链接列表 / 勾选态 / 弹窗状态，所有数据读写仍走 `../api`，
 * 不在此层改变接口契约或交互文案。状态流：挂载刷新 → 渲染面板卡片 → 打开对应弹窗。
 * 不变量：勾选集合只保存当前列表内存在的 id，关闭弹窗不清空勾选；窄屏把顶栏操作收进抽屉。
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Alert, Button, Drawer, Empty, Layout, Space, Table, Tag, Typography } from 'antd'
import type { CheckboxProps, TableColumnsType, TableProps } from 'antd'
import { deleteLink, listLinks, logout, revokeLink } from '../api'
import { formatBytes, formatDateTime, formatExpiry, formatRemaining } from '../lib/format'
import type { Link } from '../types'
import { CreateModal } from './CreateModal'
import { CopyModal } from './CopyModal'
import { ActModal } from './ActModal'
import { LinkDetailModal } from './LinkDetailModal'
import { AuditModal } from './AuditModal'
import { ClashSubModal } from './ClashSubModal'
import { RegionProbeBar } from './RegionProbeBar'
import { ThemeSwitch } from './ThemeSwitch'

// 状态 -> 中文标签；颜色与语义见 STATUS_COLOR（成功 / 中性灰）。
const STATUS_LABEL: Record<Link['status'], string> = {
  active: '使用中',
  expired: '已过期',
  revoked: '已吊销',
}

// 状态色：使用中=成功绿；已过期 / 已吊销=中性灰（与原「灰点」语义一致）。
const STATUS_COLOR: Record<Link['status'], string> = {
  active: 'success',
  expired: 'default',
  revoked: 'default',
}

type ModalState =
  | { kind: 'create' }
  | { kind: 'copy'; link: Link }
  | { kind: 'extend'; link: Link }
  | { kind: 'detail'; link: Link }
  | { kind: 'audit' }
  | { kind: 'clash' }
  | null

/**
 * 顶栏按钮用内联 SVG 图标：不引入图标依赖，统一 currentColor / aria-hidden。
 * 仅作装饰，按钮的可访问名称仍由可见文案提供。
 */
function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg
      className="btn-glyph"
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

/**
 * 主面板组件（无 props）。
 *
 * 副作用：挂载后调用 `listLinks`，吊销 / 删除会写后端并在成功后刷新列表；
 * 行内操作与顶栏操作共用同一套状态与文案。可访问性：表格行选择复选框带
 * `aria-label="选择 <备注或 id>"`，窄屏菜单按钮打开右侧抽屉，所有操作保留文字标签。
 */
export default function Dashboard() {
  const [links, setLinks] = useState<Link[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState<ModalState>(null)
  const [busy, setBusy] = useState<string>('') // 正在操作的行 id
  const [navOpen, setNavOpen] = useState(false)
  // 多选态（Clash 订阅用）：Set 保持勾选顺序（JS Set 迭代 = 插入顺序）。
  // 只放 state、不塞进链接对象；关闭弹窗后保留勾选。
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const selectedIds = useMemo(() => [...selected], [selected])

  const refresh = useCallback(async () => {
    setError('')
    try {
      const data = await listLinks()
      setLinks(data)
      // 列表变化后收窄勾选：移除已删除的 id（删除功能会真正删掉链接，避免勾选计数失真）
      const ids = new Set(data.map((l) => l.id))
      setSelected((prev) => {
        const next = new Set([...prev].filter((id) => ids.has(id)))
        return next.size === prev.size ? prev : next
      })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  function applyUpdate(updated: Link) {
    setLinks((prev) => prev.map((l) => (l.id === updated.id ? updated : l)))
  }

  function selectAll() {
    setSelected(new Set(links.map((l) => l.id)))
  }

  async function doRevoke(link: Link) {
    if (!window.confirm(`吊销 ${link.note || link.id}？吊销后不可恢复。`)) return
    setBusy(link.id)
    try {
      applyUpdate(await revokeLink(link.id))
    } catch (e) {
      window.alert((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  async function doDelete(link: Link) {
    const name = link.alias || link.note || link.id
    const msg =
      link.status === 'active'
        ? `删除「${name}」？会同时断开其正在使用的连接，且不可恢复。`
        : `删除「${name}」？删除后不再出现在列表中。`
    if (!window.confirm(msg)) return
    setBusy(link.id)
    try {
      await deleteLink(link.id)
      await refresh()
    } catch (e) {
      window.alert((e as Error).message)
    } finally {
      setBusy('')
    }
  }

  // 顶栏操作：窄屏抽屉与宽屏内联共用同一组按钮（文案与状态完全一致）
  function renderActions(block: boolean) {
    return (
      <Space
        direction={block ? 'vertical' : 'horizontal'}
        size={block ? 8 : 8}
        wrap={!block}
        style={block ? { width: '100%' } : undefined}
      >
        <Button
          autoInsertSpace={false}
          block={block}
          icon={
            <Glyph>
              <path d="M20 12a8 8 0 1 1-2.34-5.66" />
              <path d="M20 4v5h-5" />
            </Glyph>
          }
          onClick={() => void refresh()}
          disabled={loading}
        >
          刷新
        </Button>
        <Button
          autoInsertSpace={false}
          block={block}
          icon={
            <Glyph>
              <path d="M7 4h10v16H7z" />
              <path d="M10 9h4M10 13h4M10 17h2" />
            </Glyph>
          }
          onClick={() => setModal({ kind: 'audit' })}
        >
          审计
        </Button>
        <Button
          autoInsertSpace={false}
          block={block}
          icon={
            <Glyph>
              <path d="M12 3 3 8l9 5 9-5-9-5Z" />
              <path d="M3 13l9 5 9-5" />
              <path d="M3 17l9 5 9-5" />
            </Glyph>
          }
          onClick={() => setModal({ kind: 'clash' })}
          disabled={selected.size === 0}
        >
          生成 Clash 订阅
        </Button>
        <Button
          autoInsertSpace={false}
          block={block}
          type="primary"
          icon={
            <Glyph>
              <path d="M12 5v14M5 12h14" />
            </Glyph>
          }
          onClick={() => setModal({ kind: 'create' })}
        >
          生成链接
        </Button>
        <Button
          autoInsertSpace={false}
          block={block}
          type="text"
          icon={
            <Glyph>
              <path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4" />
              <path d="M15 8l4 4-4 4M19 12H9" />
            </Glyph>
          }
          onClick={logout}
        >
          退出
        </Button>
      </Space>
    )
  }

  const columns: TableColumnsType<Link> = [
    {
      title: '备注',
      key: 'note',
      width: 280,
      render: (_, l) => (
        <>
          <span>{l.note || '—'}</span>
          <span className="mono cell-sub">{l.id}</span>
          {l.alias && <span className="mono cell-sub">别名：{l.alias}</span>}
        </>
      ),
    },
    {
      title: '状态',
      key: 'status',
      width: 100,
      render: (_, l) => <Tag color={STATUS_COLOR[l.status]}>{STATUS_LABEL[l.status]}</Tag>,
    },
    {
      title: '创建',
      key: 'createdAt',
      width: 170,
      render: (_, l) => <span className="mono">{formatDateTime(l.createdAt)}</span>,
    },
    {
      title: '过期时间',
      key: 'expiresAt',
      width: 190,
      render: (_, l) => (
        <>
          <span className="mono">{formatExpiry(l.expiresAt)}</span>
          <span className="mono cell-sub">{formatRemaining(l.expiresAt)}</span>
        </>
      ),
    },
    {
      title: '流量 ↓ / ↑',
      key: 'traffic',
      width: 180,
      align: 'right',
      render: (_, l) => (
        <span className="traffic-cell">
          <span className="down">↓ {formatBytes(l.downBytes)}</span>{' '}
          <span className="up">↑ {formatBytes(l.upBytes)}</span>
        </span>
      ),
    },
    {
      title: '操作',
      key: 'ops',
      width: 300,
      fixed: 'right',
      align: 'right',
      render: (_, l) => {
        const active = l.status === 'active'
        const isBusy = busy === l.id
        return (
          <Space size={4} className="touch-gap" wrap={false}>
            <Button
              autoInsertSpace={false}
              type="link"
              size="small"
              onClick={() => setModal({ kind: 'detail', link: l })}
            >
              详情
            </Button>
            <Button
              autoInsertSpace={false}
              type="link"
              size="small"
              onClick={() => setModal({ kind: 'copy', link: l })}
            >
              复制/二维码
            </Button>
            {active && (
              <>
                <Button
                  autoInsertSpace={false}
                  type="link"
                  size="small"
                  onClick={() => setModal({ kind: 'extend', link: l })}
                >
                  编辑
                </Button>
                <Button
                  autoInsertSpace={false}
                  type="link"
                  size="small"
                  danger
                  onClick={() => void doRevoke(l)}
                  disabled={isBusy}
                >
                  吊销
                </Button>
              </>
            )}
            <Button
              autoInsertSpace={false}
              type="link"
              size="small"
              danger
              onClick={() => void doDelete(l)}
              disabled={isBusy}
            >
              删除
            </Button>
          </Space>
        )
      },
    },
  ]

  const rowSelection: TableProps<Link>['rowSelection'] = {
    columnWidth: 48,
    selectedRowKeys: selectedIds,
    onChange: (keys) => setSelected(new Set(keys.map(String))),
    getCheckboxProps: (record) =>
      ({ 'aria-label': `选择 ${record.note || record.id}` }) as Partial<CheckboxProps>,
  }

  return (
    <Layout className="app-shell">
      <Layout.Header className="app-header">
        <div className="app-brand">
          <svg
            className="app-brand-mark"
            width="24"
            height="24"
            viewBox="0 0 512 512"
            aria-hidden="true"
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
          <Typography.Text strong className="app-brand-name">
            v2link
          </Typography.Text>
          <Typography.Text type="secondary" className="app-brand-sub">
            临时 VLESS 链接
          </Typography.Text>
        </div>

        <div className="app-actions">
          <ThemeSwitch />
          {renderActions(false)}
        </div>
        <div className="app-menu">
          <ThemeSwitch />
          <Button
            autoInsertSpace={false}
            icon={
              <Glyph>
                <path d="M4 7h16M4 12h16M4 17h16" />
              </Glyph>
            }
            onClick={() => setNavOpen(true)}
          >
            菜单
          </Button>
        </div>
      </Layout.Header>

      <Layout.Content className="app-content">
        {error && <Alert className="app-banner" type="error" showIcon message={error} />}

        <section className="panel-card">
          <Space className="app-toolbar" size={8} wrap>
            <Typography.Text type="secondary">已选 {selected.size} 项</Typography.Text>
            <Button
              autoInsertSpace={false}
              size="small"
              onClick={selectAll}
              disabled={links.length === 0}
            >
              全选
            </Button>
            <Button
              autoInsertSpace={false}
              size="small"
              onClick={() => setSelected(new Set())}
              disabled={selected.size === 0}
            >
              清空
            </Button>
          </Space>

          <Table<Link>
            className="link-table data-table"
            rowKey="id"
            columns={columns}
            dataSource={links}
            rowSelection={rowSelection}
            pagination={false}
            scroll={{ x: 'max-content' }}
            sticky={{ offsetHeader: 64 }}
            rowClassName={(l) => (l.status === 'active' ? '' : 'row-dim')}
            locale={{
              emptyText: loading ? (
                <span>加载中…</span>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无链接" />
              ),
            }}
          />
        </section>
      </Layout.Content>

      <RegionProbeBar />

      <Drawer
        title="v2link"
        className="app-drawer"
        placement="right"
        width={260}
        open={navOpen}
        onClose={() => setNavOpen(false)}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <ThemeSwitch block />
          {renderActions(true)}
        </Space>
      </Drawer>

      {modal?.kind === 'create' && (
        <CreateModal onClose={() => setModal(null)} onCreated={() => void refresh()} />
      )}
      {modal?.kind === 'copy' && <CopyModal link={modal.link} onClose={() => setModal(null)} />}
      {modal?.kind === 'extend' && (
        <ActModal link={modal.link} onClose={() => setModal(null)} onDone={applyUpdate} />
      )}
      {modal?.kind === 'detail' && (
        <LinkDetailModal link={modal.link} onClose={() => setModal(null)} />
      )}
      {modal?.kind === 'audit' && <AuditModal onClose={() => setModal(null)} />}
      {modal?.kind === 'clash' && (
        <ClashSubModal linkIds={selectedIds} onClose={() => setModal(null)} />
      )}
    </Layout>
  )
}
