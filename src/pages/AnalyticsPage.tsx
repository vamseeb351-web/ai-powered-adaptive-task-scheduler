import { useState, type FocusEvent, type KeyboardEvent } from 'react'
import ActivityTable from '../components/AnalyticsActivityTable'
import AnalyticsStatCard from '../components/AnalyticsStatCard'
import HabitPatterns from '../components/HabitPatterns'
import InsightsPanel from '../components/InsightsPanel'
import ProductivityTrend from '../components/ProductivityTrend'
import TaskBreakdown from '../components/TaskBreakdown'

export default function AnalyticsPage() {
  const [range, setRange] = useState('Last 7 days')
  const [rangeOpen, setRangeOpen] = useState(false)
  const ranges = ['Last 7 days', 'Last 15 days', 'Last 30 days']

  const handleRangeBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setRangeOpen(false)
  }
  const handleRangeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') setRangeOpen(false)
  }

  return <main className="mx-auto max-w-[1600px] pb-12 pl-9 pr-8 pt-[91px]">
    <header className="mb-6 flex items-center justify-between">
      <div><h1 className="m-0 text-2xl font-normal leading-8">Your Progress</h1><p className="mb-0 mt-1 text-base text-[#e4e4e4]">Here is the summary of overall data</p></div>
      <div className="relative z-10 w-[106px]" onBlur={handleRangeBlur} onKeyDown={handleRangeKeyDown}>
        <button type="button" aria-label="Analytics date range" aria-haspopup="listbox" aria-expanded={rangeOpen} onClick={() => setRangeOpen((open) => !open)} className={`flex h-[34px] w-full items-center justify-between whitespace-nowrap border border-[#3a3a3c] bg-[#222224] px-2.5 text-[11px] text-[#eee] shadow-[inset_0_1px_3px_rgba(255,255,255,0.08)] ${rangeOpen ? 'rounded-t-[18px] rounded-b-none' : 'rounded-full'}`}>
          <span className="whitespace-nowrap">{range}</span><svg viewBox="0 0 10 6" aria-hidden="true" className={`h-[6px] w-[10px] shrink-0 fill-[#ddd] transition-transform ${rangeOpen ? 'rotate-180' : ''}`}><path d="M0 0h10L5 6z" /></svg>
        </button>
        {rangeOpen && <div role="listbox" aria-label="Choose analytics date range" className="absolute left-0 right-0 top-full overflow-hidden rounded-b-[18px] border border-t-0 border-[#3a3a3c] bg-[#222224] shadow-[0_8px_16px_rgba(0,0,0,0.35)]">
          {ranges.filter((option) => option !== range).map((option) => <button key={option} type="button" role="option" aria-selected={false} onClick={() => { setRange(option); setRangeOpen(false) }} className="h-8 w-full whitespace-nowrap border-t border-[#38383a] bg-[#222224] px-3 text-left text-[11px] text-[#A1A1AA] transition-colors hover:bg-[#3b3b3d] hover:text-[#f2f2f2]">{option}</button>)}
        </div>}
      </div>
    </header>

    <section className="grid grid-cols-4 gap-6" aria-label="Progress summary">
      <AnalyticsStatCard icon="Today's progress.svg" title="Today’s progress" value="60%" note="• 6/10" noteType="orange" footer="Tasks completed" />
      <AnalyticsStatCard icon="Streak.svg" title="Streak" value="12 days" note="+6 ↑" noteType="green" footer="Active days" />
      <AnalyticsStatCard icon="deadline.svg" title="Focus time" value="6h 20m" footer="Focus duration" />
      <AnalyticsStatCard icon="Task.svg" title="Completion Rate" value="89%" footer="Success rate" />
    </section>

    <div className="mt-8"><ProductivityTrend /></div>
    <div className="mt-5 grid grid-cols-[0.59fr_1fr] gap-6"><TaskBreakdown /><HabitPatterns /></div>
    <div className="mt-8"><InsightsPanel /></div>
    <div className="mt-8"><ActivityTable /></div>
  </main>
}
