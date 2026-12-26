import type { TaskItemData } from './tasks'

export type AnalyticsRange = 7 | 15 | 30
export type AnalyticsData = {
  range: AnalyticsRange
  summary: { total: number; completed: number; todayCompleted: number; pending: number; overdue: number; completionRate: number; streak: number }
  trend: { day: string; count: number }[]
  recent: TaskItemData[]
}

export async function fetchAnalytics(range: AnalyticsRange, signal?: AbortSignal): Promise<AnalyticsData> {
  const response = await fetch(`/api/analytics?range=${range}`, {
    credentials: 'same-origin',
    signal,
    headers: { 'X-Time-Zone': Intl.DateTimeFormat().resolvedOptions().timeZone },
  })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Unable to load analytics.')
  return result as AnalyticsData
}
