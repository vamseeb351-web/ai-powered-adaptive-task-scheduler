import { assetPath } from './assetPath'

const insights = [
  { icon: 'deadline.svg', title: 'Short Sessions Add Up', description: 'You completed more tasks during 15-minute sessions this week' },
  { icon: 'mood.svg', title: 'Mood Snapshot', description: 'Your week leaned towards Focused, with 42% of your sessions starting in this mood' },
  { icon: 'Alternative.svg', title: 'Alternative Worked Better', description: 'You completed alternative suggestions more often than your main recommendations' },
]

function BulbIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 fill-none stroke-current stroke-[1.7]"><path d="M9 18h6m-5 3h4m-2-20a7 7 0 0 0-4 12c.8.6 1.2 1.3 1.3 2h5.4c.1-.7.5-1.4 1.3-2A7 7 0 0 0 12 1Z" /><path d="M12 4v2m-6 3 2 1m10-1-2 1" /></svg>
}

export default function InsightsPanel() {
  return <section className="rounded-[20px] border border-[#777779] bg-[linear-gradient(110deg,#39393b_0%,#4a4a4c_54%,#3a3a3c_100%)] p-6 ring-1 ring-inset ring-white/10 shadow-[0_0_0_1px_rgba(255,255,255,0.16),0_0_6px_rgba(225,225,225,0.28),0_0_14px_rgba(225,225,225,0.08),0_0_22px_rgba(255,107,53,0.24)]">
    <h2 className="mb-5 mt-0 flex items-center gap-2 text-lg font-normal text-[#ff8259]"><BulbIcon />Insights from Saha</h2>
    <div className="grid grid-cols-3 gap-6">
      {insights.map(({ icon, title, description }) => <article key={title} className="min-h-[180px] rounded-[16px] bg-[linear-gradient(110deg,#1b1b1d_0%,#242426_10%)] p-6">
        <span className="grid h-10 w-10 place-items-center rounded-lg border border-[#777779] bg-[linear-gradient(145deg,#505052_0%,#373739_10%)] p-2 ring-1 ring-inset ring-white/10 shadow-[inset_0_0_8px_rgba(255,255,255,0.24),0_0_8px_rgba(255,255,255,0.28),0_0_16px_rgba(255,115,75,0.14)]"><img className="h-full w-full object-contain" src={assetPath(icon)} alt="" /></span>
        <h3 className="mb-2 mt-3 text-xl font-normal">{title}</h3>
        <p className="m-0 text-sm leading-[1.55] text-[#aaaab0]">{description}</p>
      </article>)}
    </div>
  </section>
}
