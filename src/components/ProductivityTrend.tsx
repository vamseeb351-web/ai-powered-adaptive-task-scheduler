const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const bars = [50, 82, 95, 138, 82, 124, 46]
const linePoints = '110,110 260,76 410,59 560,30 710,76 860,44 1010,122'

export default function ProductivityTrend() {
  return <section className="h-[316px] rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(110deg,#202022_0%,#29292b_100%)] px-6 pb-5 pt-6">
    <h2 className="m-0 text-xl font-normal">Productivity Trend</h2>
    <p className="mb-0 mt-1 text-sm text-[#e0e0e0]">Task completion each day</p>
    <svg className="mt-4 h-[208px] w-full overflow-visible" viewBox="0 0 1100 200" preserveAspectRatio="none" role="img" aria-label="Bar and line chart of task completion from Sunday to Saturday">
      <defs><linearGradient id="productivity-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ff6532" /><stop offset="58%" stopColor="#ff6532" /><stop offset="100%" stopColor="#ededed" /></linearGradient></defs>
      {[{ y: 30, label: '12' }, { y: 76, label: '8' }, { y: 122, label: '4' }, { y: 168, label: '0' }].map(({ y, label }) => <g key={label}>
        <line x1="28" x2="1090" y1={y} y2={y} stroke="#454547" strokeWidth="1" />
        <text x="0" y={y + 5} fill="#ededed" fontSize="14" fontFamily="inherit">{label}</text>
      </g>)}
      {bars.map((height, index) => <rect key={days[index]} x={55 + index * 150} y={168 - height} width="110" height={height} rx="9" fill="url(#productivity-bar)" />)}
      <polyline points={linePoints} fill="none" stroke="#f5f5f5" strokeWidth="1.1" />
      {linePoints.split(' ').map((point) => {
        const [cx, cy] = point.split(',').map(Number)
        return <circle key={point} cx={cx} cy={cy} r="5" fill="#f5f5f5" />
      })}
      {days.map((day, index) => <text key={day} x={110 + index * 150} y="196" fill="#ededed" fontSize="14" textAnchor="middle" fontFamily="inherit">{day}</text>)}
    </svg>
  </section>
}
