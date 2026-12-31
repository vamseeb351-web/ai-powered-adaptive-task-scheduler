import { useEffect, useState } from 'react'
import ActivityTable from '../components/AnalyticsActivityTable'
import AnalyticsStatCard from '../components/AnalyticsStatCard'
import HabitPatterns from '../components/HabitPatterns'
import ProductivityTrend from '../components/ProductivityTrend'
import TaskBreakdown from '../components/TaskBreakdown'
import Dropdown from '../components/Dropdown'
import { fetchAnalytics, type AnalyticsData, type AnalyticsRange } from '../data/analytics'

export default function AnalyticsPage() {
  const [range, setRange] = useState<AnalyticsRange>(7)
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [error, setError] = useState('')
  const ranges: AnalyticsRange[] = [7, 15, 30]

  useEffect(() => {
    const controller = new AbortController()
    setError('')
    void fetchAnalytics(range, controller.signal).then(setData).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to load analytics.')
    })
    return () => controller.abort()
  }, [range])

  useEffect(() => {
    if (!data || window.location.hash !== '#recent-activity') return
    window.requestAnimationFrame(() => document.getElementById('recent-activity')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }, [data])

  return <main className="mx-auto max-w-[1600px] pb-12 pl-9 pr-8 pt-[91px]">
    <header className="mb-6 flex items-center justify-between">
      <div><h1 className="m-0 text-2xl font-normal leading-8">Your Progress</h1><p className="mb-0 mt-1 text-base text-[#e4e4e4]">Here is the summary of overall data</p></div>
      <div className="w-[130px]"><Dropdown compact ariaLabel="Analytics date range" value={String(range)} options={ranges.map((option) => ({ value: String(option), label: `Last ${option} days` }))} onChange={(value) => setRange(Number(value) as AnalyticsRange)} /></div>
    </header>

    {error && <p role="alert" className="mb-4 text-sm text-[#ff7777]">{error}</p>}
    {!data && !error && <p role="status" className="mb-4 text-sm text-[#a1a1aa]">Loading analytics…</p>}
    {data && <>
      <section className="grid grid-cols-4 gap-6" aria-label="Progress summary">
        <AnalyticsStatCard icon="Today's progress.svg" title="Today’s progress" value={`${data.summary.total ? Math.round(data.summary.todayCompleted / data.summary.total * 100) : 0}%`} note={`• ${data.summary.todayCompleted}/${data.summary.total}`} noteType="orange" footer="Tasks completed today" />
        <AnalyticsStatCard icon="Streak.svg" title="Streak" value={`${data.summary.streak} days`} footer="Active days" />
        <AnalyticsStatCard icon="deadline.svg" title="Focus time" value="—" footer="No session data" />
        <AnalyticsStatCard icon="Task.svg" title="Completion Rate" value={`${data.summary.completionRate}%`} footer={`Last ${range} days`} />
      </section>

      <div className="mt-8"><ProductivityTrend data={data.trend} /></div>
      <div className="mt-5 grid grid-cols-[0.59fr_1fr] gap-6"><TaskBreakdown completed={data.summary.completed} pending={data.summary.pending} overdue={data.summary.overdue} total={data.summary.total} /><HabitPatterns /></div>
      <div className="mt-8"><ActivityTable tasks={data.recent} /></div>
    </>}
  </main>
}
