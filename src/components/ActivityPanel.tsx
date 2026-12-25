import { useTasks } from './TasksProvider'
import Pill from './Pill'

function relativeTime(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000))
  return minutes < 1 ? 'Just now' : minutes < 60 ? `${minutes} min ago` : minutes < 1440 ? `${Math.floor(minutes / 60)} hr ago` : `${Math.floor(minutes / 1440)} days ago`
}

export default function ActivityPanel() {
  const { tasks } = useTasks()
  const completed = tasks.filter((task) => task.completed).sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')).slice(0, 7)
  return <section className="relative min-h-[612px] rounded-[20px] border border-[#3a3a3c] bg-[#222224] px-6 pb-6 pt-8">
    <header className="flex items-center justify-between"><h3 className="m-0 text-xl font-normal">Recent Activity</h3></header>
    {completed.length === 0 ? <p className="mt-9 text-sm text-[#a1a1aa]">No completed tasks yet.</p> : <div className="relative ml-[18px] mt-9">
      <div aria-hidden="true" className="activity-track absolute left-0 top-0 h-full w-[2px]" />
      {completed.map((task) => <div key={task.id} className="relative flex min-h-[50px] items-center gap-[10px] pl-[22px] text-sm">
        <span aria-hidden="true" className="absolute left-[-6px] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-[#ff602d]" />
        <span className="font-bold">✓</span><span>{task.title}</span>
        {task.completedAt && <small className="text-[11px] text-[#a4a4a8]">{relativeTime(task.completedAt)}</small>}
        {task.category !== 'General Tasks' && <Pill variant={task.category === 'Routines' ? 'Routine' : 'Deadline'}>{task.category === 'Routines' ? 'Routine' : 'Deadline'}</Pill>}
      </div>)}
    </div>}
  </section>
}
