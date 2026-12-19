import ProgressRing from './ProgressRing'

export default function TaskBreakdown() {
  return <section className="h-[268px] rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(110deg,#202022_0%,#29292b_100%)] p-6">
    <h2 className="m-0 text-xl font-normal">Task Breakdown</h2>
    <div className="mt-[18px] flex items-start justify-between gap-2">
      <ProgressRing value={24} label="Completed" percent={76} />
      <ProgressRing value={5} label="Pending" percent={76} />
      <ProgressRing value={2} label="Overdue" percent={24} />
    </div>
  </section>
}
