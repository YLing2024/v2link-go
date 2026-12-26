/**
 * TrafficChart —— 流量折线入口（ECharts 实现走 React.lazy 独立 chunk）。
 *
 * 只负责懒加载与占位空态；props 与下游 TrafficChartImpl 保持一致。
 * 不引入图表库之外的新依赖，加载失败由 Suspense 边界外的业务兜底。
 */
import { lazy, Suspense } from 'react'
import type { TrafficPoint } from '../types'

const TrafficChartImpl = lazy(() => import('./TrafficChartImpl'))

/**
 * 流量折线图（懒加载包装）。
 *
 * @param props.points 流量桶点；空数组由父组件提前渲染空态，本组件仍可安全渲染
 */
export default function TrafficChart({ points }: { points: TrafficPoint[] }) {
  return (
    <Suspense fallback={<div className="chart-empty">加载中…</div>}>
      <TrafficChartImpl points={points} />
    </Suspense>
  )
}
