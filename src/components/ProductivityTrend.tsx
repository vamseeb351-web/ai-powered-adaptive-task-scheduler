type TrendDay = { day: string; count: number }

export default function ProductivityTrend({ data }: { data: TrendDay[] }) {
  const days = data.map(({ day }) => new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`)))
  const labelStep = Math.max(1, Math.ceil(data.length / 7))
  const counts = data.map(({ count }) => count)
  const maxValue = Math.max(4, Math.ceil(Math.max(0, ...counts) / 4) * 4)
  const baseline = 168
  const top = 30
  const plotHeight = baseline - top
  const centers = data.map((_, index) => 110 + index * (900 / Math.max(1, data.length - 1)))
  const points = data.map(({ count }, index) => `${centers[index]},${baseline - (count / maxValue) * plotHeight}`).join(' ')
  const barWidth = Math.min(110, 900 / Math.max(1, data.length) * 0.72)
  const ticks = [0, 1, 2, 3].map((step) => ({ y: baseline - (plotHeight * step / 3), label: String(Math.round(maxValue * step / 3)) }))
  return <section className="h-[316px] rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(110deg,#202022_0%,#29292b_100%)] px-6 pb-5 pt-6">
    <h2 className="m-0 text-xl font-normal">Productivity Trend</h2>
    <p className="mb-0 mt-1 text-sm text-[#e0e0e0]">Task completion each day</p>
    <svg className="mt-4 h-[208px] w-full overflow-visible" viewBox="0 0 1100 200" preserveAspectRatio="none" role="img" aria-label="Bar and line chart of task completion from Sunday to Saturday">
      <defs><linearGradient id="productivity-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff6532" /><stop offset="58%" stopColor="#ff6532" /><stop offset="100%" stopColor="#ededed" /></linearGradient></defs>
      {ticks.map(({ y, label }, index) => <g key={`${index}-${label}`}>
        <line x1="28" x2="1090" y1={y} y2={y} stroke="#454547" strokeWidth="1" />
        <text x="0" y={y + 5} fill="#ededed" fontSize="14" fontFamily="inherit">{label}</text>
      </g>)}
      {counts.map((count, index) => {
        const height = count / maxValue * plotHeight
        return <rect key={`${data[index].day}-bar`} x={centers[index] - barWidth / 2} y={baseline - height} width={barWidth} height={height} rx="9" fill="url(#productivity-bar)" />
      })}
      <polyline points={points} fill="none" stroke="#f5f5f5" strokeWidth="1.1" />
      {data.map(({ day, count }, index) => {
        const point = `${centers[index]},${baseline - (count / maxValue) * plotHeight}`
        const [cx, cy] = point.split(',').map(Number)
        return <circle key={day} cx={cx} cy={cy} r="5" fill="#f5f5f5"><title>{`${day}: ${count} completed`}</title></circle>
      })}
      {days.map((day, index) => index % labelStep === 0 || index === days.length - 1 ? <text key={`${data[index].day}-label`} x={centers[index]} y="196" fill="#ededed" fontSize="14" textAnchor="middle" fontFamily="inherit">{data.length > 7 ? data[index].day.slice(5) : day}</text> : null)}
    </svg>
  </section>
}
