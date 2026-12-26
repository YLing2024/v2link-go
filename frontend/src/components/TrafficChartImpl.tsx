/**
 * TrafficChartImpl —— 流量折线 ECharts 实现（被 TrafficChart 懒加载）。
 *
 * 文件职责：按需注册 ECharts 模块，读取 `--v2link-*` 令牌绘制主色折线 / 青绿上行线、
 * 22%→0 面积渐变与圆角 tooltip，主题切换时重设 option。不引入整包 echarts。
 * 不变量：不把颜色写死在 option 里；ECharts 画在 canvas 上无法解析 var()，故运行时读取令牌。
 */
import { useEffect, useMemo, useRef } from 'react'
import * as echarts from 'echarts/core'
import { LineChart } from 'echarts/charts'
import type { LineSeriesOption } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
} from 'echarts/components'
import type {
  GridComponentOption,
  TooltipComponentOption,
  LegendComponentOption,
  DataZoomComponentOption,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import { formatBytes } from '../lib/format'
import { maxVal } from '../lib/trafficChart'
import { useThemeMode } from '../theme'
import type { TrafficPoint } from '../types'

echarts.use([
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer,
])

type EChartsOption = echarts.ComposeOption<
  | LineSeriesOption
  | GridComponentOption
  | TooltipComponentOption
  | LegendComponentOption
  | DataZoomComponentOption
>

// 与 style.css 的响应式命中条件一致：窄屏或触摸设备。
const COARSE_QUERY = '(max-width: 991px), (pointer: coarse)'

// 轴标签字号：桌面 10px；窄屏 / 触摸提到 12px（可见文本 ≥12px）。
function axisFontSize(): number {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 10
  return window.matchMedia(COARSE_QUERY).matches ? 12 : 10
}

interface ThemeColors {
  text?: string
  sub?: string
  line?: string
  second?: string
  grid?: string
  surface?: string
}

// 从容器解析 tokens.css 的 --v2link-* 变量；缺失返回 undefined，交由 ECharts 默认（不写死浅色值）。
function readColors(el: HTMLElement): ThemeColors {
  const style = getComputedStyle(el)
  const pick = (name: string): string | undefined =>
    style.getPropertyValue(name).trim() || undefined
  return {
    text: pick('--v2link-text'),
    sub: pick('--v2link-text-2'),
    line: pick('--v2link-accent'),
    second: pick('--v2link-chart-2'),
    grid: pick('--v2link-line'),
    surface: pick('--v2link-surface'),
  }
}

// 把令牌里的 #rgb / #rrggbb 转成带透明度的 rgba，用于面积渐变（22%→0）；非 hex 原样返回。
function withAlpha(color: string | undefined, alpha: number): string {
  if (!color) return 'transparent'
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim())
  if (!match) return color
  const hex = match[1]!
  const full =
    hex.length === 3
      ? hex
          .split('')
          .map((c) => c + c)
          .join('')
      : hex
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function tickLabel(ts: number): string {
  const d = new Date(ts)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:00`
}

function buildOption(points: TrafficPoint[], c: ThemeColors, labelSize: number): EChartsOption {
  const hasUp = points.some((p) => p.up > 0)
  const bytes = (value: unknown) => formatBytes(Number(value))
  const downArea = c.line
    ? new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: withAlpha(c.line, 0.22) },
        { offset: 1, color: withAlpha(c.line, 0) },
      ])
    : undefined

  return {
    grid: { left: 8, right: 12, top: 28, bottom: 22, containLabel: true },
    legend: {
      top: 0,
      right: 0,
      itemWidth: 12,
      itemHeight: 8,
      textStyle: { color: c.text },
      data: hasUp ? ['下行', '上行'] : ['下行'],
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: c.surface,
      borderColor: c.grid,
      borderWidth: 1,
      textStyle: { color: c.text },
      extraCssText:
        'border-radius: var(--v2link-radius-control); box-shadow: var(--v2link-shadow-lg);',
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: points.map((p) => tickLabel(p.ts)),
      axisTick: { show: false },
      axisLine: { lineStyle: { color: c.grid } },
      axisLabel: { color: c.sub, fontSize: labelSize, hideOverlap: true },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: c.grid } },
      axisLabel: { color: c.sub, fontSize: labelSize, formatter: (v: number) => formatBytes(v) },
    },
    dataZoom: [{ type: 'inside' }],
    series: [
      {
        name: '下行',
        type: 'line',
        smooth: false,
        symbol: 'none',
        data: points.map((p) => p.down),
        lineStyle: { color: c.line, width: 1.8 },
        itemStyle: { color: c.line },
        areaStyle: downArea ? { color: downArea } : undefined,
        tooltip: { valueFormatter: bytes },
      },
      ...(hasUp
        ? [
            {
              name: '上行',
              type: 'line' as const,
              smooth: false,
              symbol: 'none',
              data: points.map((p) => p.up),
              lineStyle: { color: c.second, width: 1.2 },
              itemStyle: { color: c.second },
              tooltip: { valueFormatter: bytes },
            },
          ]
        : []),
    ],
  }
}

function formatChart(n: number): string {
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(1)} GB`
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(1)} MB`
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${n} B`
}

/**
 * 流量折线实现（被 TrafficChart 懒加载，不直接引用）。
 *
 * @param props.points 流量桶点；峰值标记仅在 max > 0 时展示
 */
export default function TrafficChart({ points }: { points: TrafficPoint[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.ECharts | null>(null)
  const { resolved } = useThemeMode()
  const peak = useMemo(() => maxVal(points), [points])

  // 初始化 + 尺寸跟随 + 卸载销毁
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const chart = echarts.init(el)
    chartRef.current = chart
    const ro = new ResizeObserver(() => chart.resize())
    ro.observe(el)
    return () => {
      ro.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  // 数据或主题变化时重设 option（颜色重新从令牌读取）；窄屏/触摸断点变化时同步轴标签字号
  useEffect(() => {
    const chart = chartRef.current
    const el = ref.current
    if (!chart || !el) return
    const apply = () => chart.setOption(buildOption(points, readColors(el), axisFontSize()), true)
    apply()
    const mql = typeof window.matchMedia === 'function' ? window.matchMedia(COARSE_QUERY) : null
    mql?.addEventListener('change', apply)
    return () => mql?.removeEventListener('change', apply)
  }, [points, resolved])

  return (
    <div className="traffic-chart">
      <div ref={ref} className="traffic-chart-canvas" role="img" aria-label="流量趋势" />
      {peak > 0 && <span className="chart-peak">峰值 ↓ {formatChart(peak)}</span>}
    </div>
  )
}
