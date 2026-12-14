type ProgressRingProps = { value: number; label: string; percent: number; size?: number }

export default function ProgressRing({ value, label, percent, size = 112 }: ProgressRingProps) {
  const circumference = 2 * Math.PI * 43
  return <div className="flex flex-col items-center">
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label={`${value} ${label.toLowerCase()}`} role="img" className="overflow-visible">
      <circle cx="50" cy="50" r="43" fill="none" stroke="#424244" strokeWidth="9" />
      <circle cx="50" cy="50" r="43" fill="none" stroke="#ff642f" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${circumference * percent / 100} ${circumference}`} transform="rotate(-90 50 50)" />
      <text x="50" y="61" textAnchor="middle" fill="#f4f4f4" fontSize="30" fontFamily="inherit">{value}</text>
    </svg>
    <span className="mt-2 text-sm">{label}</span>
  </div>
}
