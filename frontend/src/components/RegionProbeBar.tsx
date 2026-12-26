/**
 * RegionProbeBar —— 底部全球连通性监控条（地区连通性监控）。
 *
 * 文件职责：挂载时拉取一次 `GET /api/regions/probes` 并每分钟刷新「N 分钟前」时间戳；
 * 每个地区渲染为带 Tooltip 的胶囊 Tag，颜色阈值由 `../lib/regionProbe` 决定。
 * 不变量：页面停留期间不轮询探测数据本身；失败不阻塞主面板，只在条内显示错误文本。
 * 可访问性：每个 Tag 有可见名称与延迟文本，Tooltip 补充完整状态，颜色不是唯一语义。
 */
import { useEffect, useState } from 'react'
import { Space, Tag, Tooltip, Typography } from 'antd'
import { regionProbes } from '../api'
import { formatRelative } from '../lib/format'
import { probeLabel, toneLabel, toneOf, type RegionTone } from '../lib/regionProbe'
import type { RegionProbeSnapshot } from '../types'

const TICK_MS = 60_000 // 页面停留时每分钟刷新一次「N 分钟前」显示

// 绿=正常 <300ms；金=偏慢 300~800ms；红=失败/不可达（阈值由 toneOf 判定）。
const TONE_COLOR: Record<RegionTone, string> = {
  green: 'success',
  yellow: 'warning',
  red: 'error',
}

/**
 * 底部地区连通性状态条（无 props）。
 * 副作用：挂载时请求一次探测快照并启动 60s 文本刷新定时器，卸载时清理。
 */
export function RegionProbeBar() {
  const [snap, setSnap] = useState<RegionProbeSnapshot | null>(null)
  const [err, setErr] = useState('')
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    let alive = true
    setErr('')
    regionProbes()
      .then((d) => alive && setSnap(d))
      .catch((e) => alive && setErr((e as Error).message))
    const t = setInterval(() => alive && setNow(Date.now()), TICK_MS)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [])

  const probes = snap?.probes ?? []
  const updatedAt = snap?.updatedAt ?? 0

  return (
    <footer className="regionbar">
      <Typography.Text type="secondary" className="regionbar-title">
        地区连通性
      </Typography.Text>
      {err ? (
        <Typography.Text type="danger">{err}</Typography.Text>
      ) : probes.length === 0 ? (
        <Typography.Text type="secondary">加载中…</Typography.Text>
      ) : (
        <Space size={8}>
          {probes.map((p) => {
            const tone = toneOf(p)
            return (
              <Tooltip
                key={p.key}
                title={`${p.flag} ${p.name} · ${toneLabel(tone)}${p.rttMs !== null ? ` · ${p.rttMs}ms` : ''}${p.error ? ` · ${p.error}` : ''}`}
              >
                <Tag color={TONE_COLOR[tone]}>
                  {p.flag} {p.name} <span className="mono">{probeLabel(p)}</span>
                </Tag>
              </Tooltip>
            )
          })}
        </Space>
      )}
      <Typography.Text type="secondary" className="regionbar-ts">
        {updatedAt ? `${formatRelative(updatedAt, now)}更新` : '尚未探测'}
      </Typography.Text>
    </footer>
  )
}
