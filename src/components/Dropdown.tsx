import { useState, type KeyboardEvent, type FocusEvent } from 'react'

export type DropdownOption = { value: string; label: string }

export default function Dropdown({ value, options, onChange, ariaLabel, compact = false, buttonClassName = '', optionClassName = '', maxHeight = 'max-h-52' }: {
  value: string
  options: DropdownOption[]
  onChange: (value: string) => void
  ariaLabel: string
  compact?: boolean
  buttonClassName?: string
  optionClassName?: string
  maxHeight?: string
}) {
  const [open, setOpen] = useState(false)
  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false)
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') setOpen(false)
  }

  return <div className={`relative ${open ? 'z-30' : 'z-0'}`} onBlur={handleBlur} onKeyDown={handleKeyDown}>
    <button type="button" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((current) => !current)} className={`flex ${compact ? 'h-[34px] px-3 text-[11px]' : 'h-11 px-4 text-sm'} w-full items-center justify-between whitespace-nowrap border border-[#3a3a3c] bg-[#222224] text-left text-[#eee] shadow-[inset_0_1px_3px_rgba(255,255,255,0.08)] transition-colors hover:border-[#555558] ${compact ? open ? 'rounded-t-[18px] rounded-b-none' : 'rounded-full' : open ? 'rounded-t-[12px] rounded-b-none' : 'rounded-[10px]'} ${buttonClassName}`}>
      <span className="min-w-0 truncate pr-3">{options.find((option) => option.value === value)?.label ?? ''}</span>
      <svg viewBox="0 0 10 6" aria-hidden="true" className={`h-[6px] w-[10px] shrink-0 fill-[#ddd] transition-transform ${open ? 'rotate-180' : ''}`}><path d="M0 0h10L5 6z" /></svg>
    </button>
    {open && <div role="listbox" aria-label={ariaLabel} className={`accent-scrollbar absolute left-0 right-0 top-full ${maxHeight} overflow-y-auto rounded-b-[12px] border border-t-0 border-[#3a3a3c] bg-[#222224] shadow-[0_8px_16px_rgba(0,0,0,0.4)]`}>
      {options.filter((option) => option.value !== value).map((option) => <button key={option.value || 'empty'} type="button" role="option" aria-selected={false} onClick={() => { onChange(option.value); setOpen(false) }} className={`block ${compact ? 'min-h-8 px-3 text-[11px]' : 'min-h-10 px-4 text-sm'} w-full whitespace-nowrap border-t border-[#38383a] bg-[#222224] py-2 text-left text-[#A1A1AA] transition-colors hover:bg-[#3b3b3d] hover:text-[#eee] ${optionClassName}`}>{option.label}</button>)}
    </div>}
  </div>
}
