/**
 * LinkDetailModal —— 单链接追溯视图：流量趋势 + 连接记录。
 *
 * 文件职责：按 24h / 7d / 30d 档位拉取流量曲线，按关键字 / offset 分页拉取连接记录；
 * 不改变查询参数、分页文案或按钮顺序。表格带 scroll.x，窄屏在容器内部横滑。
 * 可访问性：搜索框回车触发查询，图表容器有 role="img" 与中文 aria-label。
 */
import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Empty, Input, Space, Table, Typography } from 'antd'
import type { TableColumnsType } from 'antd'
import { linkConnections, linkTraffic } from '../api'
import type { ConnectionRecord, Link, TrafficPoint } from '../types'
import Modal from './Modal'
import TrafficChart from './TrafficChart'

type Range = { label: string; hours: number; bucket: 'hour' | 'day' }

const RANGES: Range[] = [
  { label: '24h', hours: 24, bucket: 'hour' },
  { label: '7d', hours: 24 * 7, bucket: 'day' },
  { label: '30d', hours: 24 * 30, bucket: 'day' },
]

/**
 * 链接详情弹窗。
 *
 * @param props.link 目标链接；标题优先显示备注，缺省显示 id
 * @param props.onClose 关闭弹窗回调
 * 副作用：打开即请求流量与第一页连接记录，切档 / 搜索 / 翻页触发相应查询。
 */
export function LinkDetailModal({
  link,
  onClose,
}: {
  link: Link
  onClose: () => void
}) {
  const [range, setRange] = useState<Range>(RANGES[0]!)
  const [points, setPoints] = useState<TrafficPoint[] | null>(null)
  const [chartErr, setChartErr] = useState('')

  const [conns, setConns] = useState<ConnectionRecord[]>([])
  const [connTotal, setConnTotal] = useState(0)
  const [offset, setOffset] = useState(0)
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [connLoading, setConnLoading] = useState(false)
  const [connErr, setConnErr] = useState('')
  const PAGE = 30

  useEffect(() => {
    let alive = true
    setPoints(null)
    setChartErr('')
    const to = Date.now()
    const from = to - range.hours * 3600_000
    linkTraffic(link.id, range.bucket, from, to)
      .then((d) => alive && setPoints(d))
      .catch((e) => alive && setChartErr((e as Error).message))
    return () => {
      alive = false
    }
  }, [link.id, range])

  useEffect(() => {
    let alive = true
    setConnLoading(true)
    setConnErr('')
    linkConnections(link.id, { q, offset, limit: PAGE })
      .then((p) => {
        if (!alive) return
        setConns(p.rows)
        setConnTotal(p.total)
      })
      .catch((e) => alive && setConnErr((e as Error).message))
      .finally(() => alive && setConnLoading(false))
    return () => {
      alive = false
    }
  }, [link.id, q, offset])

  const totalPages = Math.max(1, Math.ceil(connTotal / PAGE))
  const curPage = Math.floor(offset / PAGE) + 1

  const pageButtons = useMemo(() => {
    const lo = Math.max(1, curPage - 2)
    const hi = Math.min(totalPages, curPage + 2)
    const out: number[] = []
    for (let p = lo; p <= hi; p++) out.push(p)
    return out
  }, [curPage, totalPages])

  const columns: TableColumnsType<ConnectionRecord> = [
    {
      title: '时间',
      key: 'ts',
      render: (_, c) => <span className="mono">{formatTs(c.ts)}</span>,
    },
    {
      title: '目标',
      key: 'host',
      render: (_, c) => <span className="mono">{c.host || '—'}</span>,
    },
    {
      title: '端口',
      key: 'port',
      align: 'right',
      render: (_, c) => <span className="mono">{c.port ?? '—'}</span>,
    },
    {
      title: '用户',
      key: 'email',
      render: (_, c) => <span className="mono">{c.email}</span>,
    },
  ]

  return (
    <Modal title={`链接详情 · ${link.note || link.id}`} onClose={onClose} width={760}>
      <Space direction="vertical" size={22} style={{ width: '100%' }}>
        {/* A. 流量趋势 */}
        <div>
          <Space
            size={10}
            wrap
            align="center"
            style={{ width: '100%', justifyContent: 'space-between', marginBottom: 10 }}
          >
            <Typography.Text strong>流量趋势</Typography.Text>
            <Space size={8} wrap className="range-row">
              {RANGES.map((r) => (
                <Button
                  key={r.label}
                  autoInsertSpace={false}
                  size="small"
                  type={range.label === r.label ? 'primary' : 'default'}
                  onClick={() => {
                    setRange(r)
                    setPoints(null)
                  }}
                >
                  {r.label}
                </Button>
              ))}
            </Space>
          </Space>
          {chartErr ? (
            <Alert type="error" showIcon message={chartErr} />
          ) : points === null ? (
            <Typography.Text type="secondary">加载中…</Typography.Text>
          ) : points.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="该时间段暂无流量数据" />
          ) : (
            <TrafficChart points={points} />
          )}
        </div>

        {/* B. 连接记录 */}
        <div>
          <Space
            size={10}
            wrap
            align="center"
            style={{ width: '100%', justifyContent: 'space-between', marginBottom: 10 }}
          >
            <Typography.Text strong>连接记录</Typography.Text>
            <Space size={6} wrap className="touch-gap search-row">
              <Input
                size="small"
                className="conn-search-input"
                style={{ width: 200 }}
                placeholder="按域名搜索（如 google）"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setQ(searchInput.trim())
                    setOffset(0)
                  }
                }}
              />
              <Button
                autoInsertSpace={false}
                size="small"
                onClick={() => {
                  setQ(searchInput.trim())
                  setOffset(0)
                }}
              >
                搜索
              </Button>
              {q && (
                <Button
                  autoInsertSpace={false}
                  size="small"
                  type="text"
                  onClick={() => {
                    setQ('')
                    setSearchInput('')
                    setOffset(0)
                  }}
                >
                  清除
                </Button>
              )}
            </Space>
          </Space>
          {connErr ? (
            <Alert type="error" showIcon message={connErr} />
          ) : connLoading ? (
            <Typography.Text type="secondary">加载中…</Typography.Text>
          ) : conns.length === 0 ? (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="暂无连接记录（access log 采集启用后可见）"
            />
          ) : (
            <>
              <Table<ConnectionRecord>
                className="data-table"
                rowKey="id"
                size="small"
                columns={columns}
                dataSource={conns}
                pagination={false}
                scroll={{ x: 'max-content' }}
                sticky
              />
              <Space
                size={6}
                wrap
                className="touch-gap pager-row"
                style={{ marginTop: 12 }}
              >
                <Button
                  autoInsertSpace={false}
                  size="small"
                  disabled={offset <= 0}
                  onClick={() => setOffset(Math.max(0, offset - PAGE))}
                >
                  ← 上一页
                </Button>
                <Typography.Text type="secondary">
                  {connTotal} 条 · 第 {curPage}/{totalPages} 页
                </Typography.Text>
                {pageButtons.map((p) => (
                  <Button
                    key={p}
                    autoInsertSpace={false}
                    size="small"
                    type={p === curPage ? 'primary' : 'default'}
                    onClick={() => setOffset((p - 1) * PAGE)}
                  >
                    {p}
                  </Button>
                ))}
                <Button
                  autoInsertSpace={false}
                  size="small"
                  disabled={curPage >= totalPages}
                  onClick={() => setOffset(offset + PAGE)}
                >
                  下一页 →
                </Button>
              </Space>
            </>
          )}
        </div>
      </Space>
    </Modal>
  )
}

function formatTs(ts: number): string {
  const d = new Date(ts)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}
