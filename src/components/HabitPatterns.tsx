import { assetPath } from './assetPath'

const moods = [
  { icon: 'Motivation.svg', percent: '68%', label: 'Motivated' },
  { icon: 'Focused.svg', percent: '43%', label: 'Motivated' },
  { icon: 'Low Battery.svg', percent: '45%', label: 'Low Energy' },
  { icon: 'Relaxed.svg', percent: '30%', label: 'Relaxed' },
]

function MoodPatterns() {
  return <article className="rounded-[16px] bg-[#39393b] p-3">
    <h3 className="mb-3 mt-0 text-sm font-normal">Mood Patterns</h3>
    <div className="grid grid-cols-2 gap-x-3 gap-y-3">
      {moods.map(({ icon, percent, label }) => <div key={icon} className="flex items-center gap-2">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#666668] p-3"><img className="h-full w-full brightness-0" src={assetPath(icon)} alt="" /></span>
        <span className="min-w-0"><strong className="block text-sm font-normal">{percent}</strong><small className="block whitespace-nowrap text-[10px]">{label}</small></span>
      </div>)}
    </div>
  </article>
}

function SessionDuration() {
  const sessions = [
    { time: '30m', place: '2nd', tileHeight: 'h-[52px]', bars: ['h-[5px]', 'h-[9px]', 'h-[14px]'], selected: false },
    { time: '15m', place: '1st', tileHeight: 'h-[72px]', bars: ['h-[11px]', 'h-[18px]', 'h-[26px]'], selected: true },
    { time: '10m', place: '3rd', tileHeight: 'h-[48px]', bars: ['h-[7px]', 'h-[10px]', 'h-[15px]'], selected: false },
  ]
  return <article className="rounded-[16px] bg-[#39393b] p-2.5">
    <h3 className="mb-2 mt-0 whitespace-nowrap text-center text-sm font-normal">Session Duration</h3>
    <div className="flex h-[72px] items-end justify-center gap-1">
      {sessions.map(({ time, place, tileHeight, bars, selected }) => <div key={time} aria-label={`${place} most productive session: ${time}`} className={`flex ${tileHeight} w-[42px] flex-col items-center justify-between rounded-[11px] px-1 pb-1.5 pt-2 shadow-[0_3px_8px_rgba(0,0,0,0.16)] ${selected ? 'bg-[#555557]' : 'bg-[#48484a]'}`}>
        <span className={`text-sm ${selected ? 'text-[#f1f1f1]' : 'text-[#bcbcc0]'}`}>{time}</span>
        <span className="flex h-7 items-end gap-[3px]">{bars.map((height, index) => <i key={index} className={`w-[5px] rounded-full ${height} ${selected ? 'bg-[#ff6532]' : 'bg-[#747477]'}`} />)}</span>
      </div>)}
    </div>
    <div className="mt-1 h-4 text-center text-[13px] leading-4 text-[#ff6532]">▲</div>
    <p className="mb-0 mt-0 whitespace-nowrap text-center text-xs">Most Productives</p>
  </article>
}

function SuggestionAcceptance() {
  const suggestions = [
    { count: 24, label: 'Easy', percent: 81 },
    { count: 21, label: 'Medium', percent: 74 },
    { count: 7, label: 'Hard', percent: 24 },
  ]
  return <article className="rounded-[16px] bg-[#39393b] p-3">
    <h3 className="mb-4 mt-0 whitespace-nowrap text-center text-sm font-normal">Suggestion Acceptance</h3>
    <div className="flex justify-between gap-1">
      {suggestions.map(({ count, label, percent }) => <div key={label} className="flex flex-col items-center">
        <svg viewBox="0 0 56 56" className="h-12 w-12" aria-label={`${count} ${label} suggestions accepted`} role="img">
          <circle cx="28" cy="28" r="24" fill="none" stroke="#555557" strokeWidth="5" />
          <circle cx="28" cy="28" r="24" fill="none" stroke="#ff6532" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${150 * percent / 100} 150`} transform="rotate(-90 28 28)" />
          <text x="28" y="33" textAnchor="middle" fill="#f4f4f4" fontSize="16" fontFamily="inherit">{count}</text>
        </svg>
        <span className="mt-2 text-[10px]">{label}</span>
      </div>)}
    </div>
  </article>
}

export default function HabitPatterns() {
  return <section className="h-[268px] rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(110deg,#202022_0%,#29292b_100%)] p-6">
    <h2 className="mb-[18px] mt-0 text-xl font-normal">Understand Your Habits</h2>
    <div className="grid h-[170px] grid-cols-[1.45fr_0.82fr_0.96fr] gap-[10px]">
      <MoodPatterns /><SessionDuration /><SuggestionAcceptance />
    </div>
  </section>
}
