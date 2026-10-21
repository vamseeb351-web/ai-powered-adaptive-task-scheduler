import Pill from './Pill'

const activities: { task: string; ago: string; tag?: 'Routine' | 'Deadline' }[] = [
  { task: 'Do Exercise', ago: '5 min ago', tag: 'Routine' },
  { task: 'Do Laundry', ago: '55 min ago' },
  { task: 'Do Glossary', ago: '1 hr ago' },
  { task: 'Add finalized ui changes', ago: '3 hrs ago', tag: 'Deadline' },
  { task: 'Learn about optics', ago: '5 hrs ago' },
  { task: 'Do Dishes', ago: '6 hrs ago' },
  { task: 'For Hobbies', ago: '8 hrs ago' },
]

export default function ActivityPanel() {
  return <section className="relative min-h-[612px] rounded-[20px] border border-[#3a3a3c] bg-[#222224] px-6 pb-6 pt-8">
    <header className="flex items-center justify-between">
      <h3 className="m-0 text-xl font-normal">Recent Activity</h3>
      <button className="border-0 bg-transparent text-sm text-[#eee]">see details <span className="ml-2 text-xl">→</span></button>
    </header>
    <div className="mt-9">
      <div className="flex h-9 items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-[#ff602d] text-xl text-[#171719] shadow-[0_0_18px_rgba(255,96,45,0.28)]" aria-label="Current set complete">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-none stroke-current stroke-[2]">
            <circle cx="12" cy="12" r="8.5" /><path d="m8.5 12 2.2 2.2 4.8-5" />
          </svg>
        </span>
        <p className="m-0 text-sm">(7/10) Done</p>
      </div>
      <div className="relative ml-[18px] mt-1">
        <div aria-hidden="true" className="activity-track absolute left-0 top-0 h-[428px] w-[2px]" />
        {activities.map(({ task, ago, tag }) => <div key={task} className="relative flex h-[50px] items-center gap-[10px] pl-[22px] text-sm">
          <span aria-hidden="true" className="absolute left-[-6px] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full bg-[#ff602d]" />
          <span className="font-bold">✓</span><span className="whitespace-nowrap">{task}</span>
          <small className="ml-1 whitespace-nowrap text-[11px] text-[#a4a4a8]">{ago}</small>
          {tag && <Pill variant={tag}>{tag}</Pill>}
        </div>)}
      </div>
    </div>
  </section>
}
