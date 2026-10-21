import { useState, type FormEvent, type MouseEvent } from 'react'
import type { TaskPriority } from '../data/tasks'

type Schedule = 'deadline' | 'routine' | 'none' | null
type AddTaskValues = {
  title: string
  description: string
  priority?: TaskPriority
  category: string
  due?: string
  time?: string
}

function defaultDeadline() {
  const date = new Date()
  date.setDate(date.getDate() + 7)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function displayTime(value: string) {
  const [hourText, minute] = value.split(':')
  const hour = Number(hourText)
  return `${hour % 12 || 12}:${minute}${hour < 12 ? 'AM' : 'PM'}`
}

function dateLabel(value: string) {
  const due = new Date(`${value}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const days = Math.round((due.getTime() - today.getTime()) / 86400000)
  if (days === 0) return 'Due today'
  if (days === 1) return 'Due tomorrow'
  if (days > 1) return `Due in ${days} days`
  return 'Overdue'
}

function XIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-[2]"><path d="m4 4 12 12M16 4 4 16" /></svg>
}

function NoneIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-[1.7]"><circle cx="10" cy="10" r="7.5" /><path d="m5 5 10 10" /></svg>
}

function CalendarIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-[1.7]"><rect x="2.5" y="4" width="15" height="13" rx="2" /><path d="M6 2.5v3M14 2.5v3M2.5 8h15" /></svg>
}

function RoutineIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-[1.5]"><circle cx="10" cy="10" r="3.5" /><path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4m9.2 9.2L16 16m0-12-1.4 1.4m-9.2 9.2L4 16" /></svg>
}

function ClockIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true" className="h-4 w-4 fill-none stroke-current stroke-[1.7]"><circle cx="10" cy="10" r="7.5" /><path d="M10 5v5l3 2" /></svg>
}

const timeOptions = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`)

export default function AddTaskModal({ onClose, onSave }: { onClose: () => void; onSave: (task: AddTaskValues) => void }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [tag, setTag] = useState<TaskPriority | null>(null)
  const [schedule, setSchedule] = useState<Schedule>(null)
  const [deadline, setDeadline] = useState(defaultDeadline)
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('22:00')

  const dismissOnBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose()
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const category = schedule === 'deadline' ? 'Upcoming Deadlines' : schedule === 'routine' ? 'Routines' : 'General Tasks'
    onSave({
      title: title.trim(),
      description: description.trim(),
      priority: tag ?? undefined,
      category,
      due: schedule === 'deadline' ? dateLabel(deadline) : undefined,
      time: schedule === 'routine' ? `${displayTime(startTime)} - ${displayTime(endTime)}` : undefined,
    })
    onClose()
  }

  const choiceClass = (active: boolean) => `inline-flex h-[42px] items-center justify-center gap-2 rounded-[11px] border px-3 text-base transition-colors ${active ? 'border-[#ff602d] text-[#ff602d]' : 'border-[#424244] text-[#f0f0f0] hover:border-[#737376]'}`
  const timeSelectClass = 'scheme-dark h-[42px] w-full appearance-none rounded-[11px] border border-[#555557] bg-[#3a3a3c] pl-10 pr-9 text-sm text-[#f2f2f2] outline-none focus:border-[#ff602d]'

  return <div className="fixed inset-0 z-50 flex min-h-full items-start justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-[2px] sm:items-center" onMouseDown={dismissOnBackdrop}>
    <section role="dialog" aria-modal="true" aria-labelledby="add-task-title" className="my-auto w-full max-w-[514px] rounded-2xl border border-[#303032] bg-[linear-gradient(115deg,#252527_0%,#2c2c2e_55%,#242426_100%)] px-5 pb-[44px] pt-6 shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
      <header className="mb-7 flex items-center justify-between">
        <h2 id="add-task-title" className="m-0 text-lg font-medium">Add New Task</h2>
        <button onClick={onClose} aria-label="Close add task form" className="grid h-8 w-8 place-items-center rounded-md text-[#f3f3f3] transition-colors hover:bg-white/10"><XIcon /></button>
      </header>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-[18px]">
          <label className="grid gap-2 text-sm">Title
            <input required autoFocus value={title} onChange={(event) => setTitle(event.target.value)} className="h-[42px] rounded-[11px] border border-[#555557] bg-[#3a3a3c] px-3 text-base text-[#f2f2f2] outline-none focus:border-[#ff602d]" />
          </label>
          <label className="grid gap-2 text-sm">Description
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} className="h-24 resize-none rounded-[11px] border border-[#555557] bg-[#3a3a3c] p-3 text-base text-[#f2f2f2] outline-none focus:border-[#ff602d]" />
          </label>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2 text-sm">Select tag</legend>
            <div className="flex gap-3">
              {(['Easy', 'Medium', 'Hard'] as TaskPriority[]).map((value) => <button type="button" key={value} aria-pressed={tag === value} onClick={() => setTag(tag === value ? null : value)} className={choiceClass(tag === value)}>{value}</button>)}
            </div>
          </fieldset>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2 text-sm">Select Priority</legend>
            <div className="flex flex-wrap gap-3">
              <button type="button" aria-pressed={schedule === 'none'} onClick={() => setSchedule(schedule === 'none' ? null : 'none')} className={choiceClass(schedule === 'none')}><NoneIcon />None</button>
              <button type="button" aria-pressed={schedule === 'deadline'} onClick={() => setSchedule(schedule === 'deadline' ? null : 'deadline')} className={choiceClass(schedule === 'deadline')}><CalendarIcon />Deadline</button>
              <button type="button" aria-pressed={schedule === 'routine'} onClick={() => setSchedule(schedule === 'routine' ? null : 'routine')} className={choiceClass(schedule === 'routine')}><RoutineIcon />Routine</button>
            </div>
          </fieldset>

          {schedule === 'deadline' && <label className="mt-1 grid gap-2 text-sm">Add Deadline Date
            <span className="relative block">
              <span className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-[#dedede]"><CalendarIcon /></span>
              <input type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} className="scheme-dark h-[42px] w-full rounded-[11px] border border-[#555557] bg-[#3a3a3c] pl-10 pr-3 text-sm text-[#f2f2f2] outline-none focus:border-[#ff602d]" />
            </span>
          </label>}

          {schedule === 'routine' && <fieldset className="mt-1 m-0 border-0 p-0">
            <legend className="mb-3 text-sm">Add Routine</legend>
            <div className="grid grid-cols-2 gap-3">
              <label className="grid gap-2 text-xs text-[#dedede]">Start Time
                <span className="relative"><span className="pointer-events-none absolute left-3 top-[13px] z-10 text-[#dedede]"><ClockIcon /></span><select value={startTime} onChange={(event) => setStartTime(event.target.value)} className={timeSelectClass}>{timeOptions.map((time) => <option key={time} value={time}>{displayTime(time)}</option>)}</select><span className="pointer-events-none absolute right-3 top-[17px] h-2 w-2 rotate-45 border-b-2 border-r-2 border-[#dedede]" /></span>
              </label>
              <label className="grid gap-2 text-xs text-[#dedede]">End Time
                <span className="relative"><span className="pointer-events-none absolute left-3 top-[13px] z-10 text-[#dedede]"><ClockIcon /></span><select value={endTime} onChange={(event) => setEndTime(event.target.value)} className={timeSelectClass}>{timeOptions.map((time) => <option key={time} value={time}>{displayTime(time)}</option>)}</select><span className="pointer-events-none absolute right-3 top-[17px] h-2 w-2 rotate-45 border-b-2 border-r-2 border-[#dedede]" /></span>
              </label>
            </div>
          </fieldset>}
        </div>
        <button type="submit" className="mt-11 h-[46px] w-full rounded-[11px] border-0 bg-[#ff602d] text-base font-medium text-black transition-all hover:bg-[#ff8a5e] hover:shadow-[0_0_22px_rgba(255,96,45,0.42)]">Save</button>
      </form>
    </section>
  </div>
}
