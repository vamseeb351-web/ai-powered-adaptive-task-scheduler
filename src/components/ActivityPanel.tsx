import { useTasks } from './TasksProvider'
import Pill from './Pill'

function elapsedTime(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000))
  return minutes < 1 ? 'Just now' : minutes < 60 ? `${minutes} min ago` : minutes < 1440 ? `${Math.floor(minutes / 60)} hr ago` : `${Math.floor(minutes / 1440)} days ago`
}

function DoneIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 fill-none stroke-current stroke-[1.8]" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11.1V12a8 8 0 1 1-4.7-7.3" /><path d="m8.8 11.4 3 3L21 5.5" /></svg>
}

export default function ActivityPanel({ onSeeDetails }: { onSeeDetails: () => void }) {
  const { tasks } = useTasks()
  const completedTasks = tasks.filter((task) => task.completed).sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  const completed = completedTasks.slice(0, 7)
  return <section className="relative min-h-[612px] overflow-hidden rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(115deg,#202022_0%,#29292b_100%)] px-6 pb-6 pt-8">
    <header className="flex items-center justify-between gap-4"><h3 className="m-0 text-xl font-normal">Recent Activity</h3><button type="button" onClick={onSeeDetails} className="flex shrink-0 items-center gap-3 text-sm text-[#eee] transition hover:text-[#ff9a76]">see details <span aria-hidden="true" className="text-xl leading-none">→</span></button></header>
    <div className="relative mt-9 pl-[60px]">
      <div aria-hidden="true" className="activity-track absolute bottom-[-390px] left-[23px] top-[42px] w-[2px]" />
      <span className="absolute left-0 top-0 grid h-12 w-12 place-items-center rounded-full bg-[#ff602d] text-[#171719] shadow-[0_0_20px_rgba(255,96,45,0.42)]"><DoneIcon /></span>
      <p className="m-0 flex h-12 items-center text-base">({completedTasks.length}/{tasks.length}) Done</p>
      <div className="mt-5 flex flex-col gap-0">
        {completed.length === 0 ? <p className="m-0 py-3 text-sm text-[#a1a1aa]">No completed tasks yet.</p> : completed.map((task) => <div key={task.id} className="relative flex min-h-[50px] items-center gap-2 pl-0 text-sm">
          <span aria-hidden="true" className="absolute left-[-43px] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-[#ff602d]" />
          <span aria-hidden="true" className="font-bold">✓</span><span className="truncate">{task.title}</span>
          {task.completedAt && <small className="shrink-0 text-[11px] text-[#a4a4a8]">{elapsedTime(task.completedAt)}</small>}
          {task.category !== 'General Tasks' && <Pill variant={task.category === 'Routines' ? 'Routine' : 'Deadline'}>{task.category === 'Routines' ? 'Routine' : 'Deadline'}</Pill>}
        </div>)}
      </div>
    </div>
  </section>
}
