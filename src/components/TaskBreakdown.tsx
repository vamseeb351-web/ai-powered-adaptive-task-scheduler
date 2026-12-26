import ProgressRing from './ProgressRing'

export default function TaskBreakdown({ completed, pending, overdue, total }: { completed: number; pending: number; overdue: number; total: number }) {
  const percent = (value: number) => total ? Math.round(value / total * 100) : 0
  return <section className="h-[268px] rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(110deg,#202022_0%,#29292b_100%)] p-6">
    <h2 className="m-0 text-xl font-normal">Task Breakdown</h2>
    <div className="mt-[18px] flex items-start justify-between gap-2">
      <ProgressRing value={completed} label="Completed" percent={percent(completed)} />
      <ProgressRing value={pending} label="Pending" percent={percent(pending)} />
      <ProgressRing value={overdue} label="Overdue" percent={percent(overdue)} />
    </div>
  </section>
}
