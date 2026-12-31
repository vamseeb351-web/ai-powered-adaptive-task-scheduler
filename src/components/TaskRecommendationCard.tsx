import { useState } from 'react'
import type { TaskItemData } from '../data/tasks'
import Pill from './Pill'

function detailLabel(task: TaskItemData) {
  return task.category === 'Routines' ? 'Routine' : task.category === 'Upcoming Deadlines' ? 'Deadline' : 'Task'
}

export default function TaskRecommendationCard({ recommendations, onStart, onBrowse }: { recommendations: TaskItemData[]; onStart: (task: TaskItemData) => void; onBrowse: () => void }) {
  const [selectedId, setSelectedId] = useState(recommendations[0]?.id ?? '')
  const [alternativeOpen, setAlternativeOpen] = useState(false)
  const selected = recommendations.find((task) => task.id === selectedId) ?? recommendations[0]
  const alternative = recommendations.find((task) => task.id !== selected?.id)
  if (!selected) return null
  return <div className="mt-5">
    <article className="rounded-[16px] border border-[#454547] bg-[linear-gradient(115deg,#39393b_0%,#606062_100%)] p-4 text-[#f4f4f4]">
      <span className="inline-flex -translate-y-7 rounded-full bg-[#ff602d] px-4 py-2 text-xs font-medium text-[#111]">{selected.id === recommendations[0]?.id ? 'Recommended' : 'Selected'}</span>
      <h3 className="-mt-5 mb-2 text-[28px] font-normal leading-tight">{selected.title}</h3>
      <div className="flex flex-wrap items-center gap-2">
        <Pill variant={detailLabel(selected) === 'Routine' ? 'Routine' : detailLabel(selected) === 'Deadline' ? 'Deadline' : 'None'}>{detailLabel(selected)}</Pill>
        {selected.priority && <Pill variant={selected.priority}>{selected.priority}</Pill>}
        {selected.startTime && selected.endTime && <Pill variant="time">{selected.startTime.slice(0, 5)} - {selected.endTime.slice(0, 5)}</Pill>}
      </div>
      <button type="button" aria-expanded={alternativeOpen} onClick={() => setAlternativeOpen((open) => !open)} className="mt-5 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-[#f0f0f0] transition hover:bg-black/10"><span className="flex items-center gap-2"><span aria-hidden="true">⟳</span> Alternative</span><svg viewBox="0 0 10 6" aria-hidden="true" className={`h-[6px] w-[10px] fill-[#ddd] transition-transform ${alternativeOpen ? 'rotate-180' : ''}`}><path d="M0 0h10L5 6z" /></svg></button>
      {alternativeOpen && (alternative ? <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[#424244] bg-[#303032]/70 px-3 py-3">
        <div className="min-w-0"><h4 className="m-0 truncate text-sm font-normal">{alternative.title}</h4><div className="mt-2 flex flex-wrap gap-2">{alternative.priority && <Pill variant={alternative.priority}>{alternative.priority}</Pill>}{alternative.startTime && alternative.endTime && <Pill variant="time">{alternative.startTime.slice(0, 5)} - {alternative.endTime.slice(0, 5)}</Pill>}</div></div>
        <button type="button" onClick={() => setSelectedId(alternative.id)} className="shrink-0 rounded-lg px-3 py-2 text-xs text-[#c4c4ca] transition hover:bg-white/10 hover:text-white">Choose</button>
      </div> : <p className="mb-2 mt-0 text-sm text-[#aaaab0]">No second task matches this session yet.</p>)}
      <div className="mt-5 flex items-center gap-3 text-xs text-[#d0d0d3]"><span className="h-px flex-1 bg-[#747477]" /><span>or</span><span className="h-px flex-1 bg-[#747477]" /></div>
      <button type="button" onClick={onBrowse} className="mt-3 flex items-center gap-3 text-sm text-[#f1f1f1] transition hover:text-[#ffb294]">Browse Tasks to complete <span aria-hidden="true" className="text-lg">→</span></button>
    </article>
    <button type="button" onClick={() => onStart(selected)} className="mt-4 h-[50px] w-full rounded-[13px] bg-[#ff602d] text-lg font-medium text-black transition hover:bg-[#ff8a5e] hover:shadow-[0_0_20px_rgba(255,96,45,0.38)]">Start Focus Session</button>
  </div>
}
