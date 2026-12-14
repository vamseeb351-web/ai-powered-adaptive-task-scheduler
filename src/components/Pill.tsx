import type { ReactNode } from 'react'

type PillVariant = 'Easy' | 'Medium' | 'Hard' | 'None' | 'due' | 'Routine' | 'Deadline' | 'time'

const variants: Record<PillVariant, string> = {
  Easy: 'bg-[#173922] text-[#19c65a]',
  Medium: 'bg-[#4b2b20] text-[#ff653b]',
  Hard: 'bg-[#4e2025] text-[#ff3942]',
  None: 'bg-[#414143] text-[#a7a7ad]',
  due: 'bg-[#572326] text-[#ff555c]',
  Routine: 'bg-[#29215d] text-[#7063ff]',
  Deadline: 'bg-[#582326] text-[#ff565c]',
  time: 'bg-[#29215d] text-[#7063ff]',
}

export default function Pill({ variant, children }: { variant: PillVariant; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-[5px] rounded-full px-3 py-1 text-[11px] font-medium leading-[1.1] tracking-[0.03em] ${variants[variant]}`}>{children}</span>
}
