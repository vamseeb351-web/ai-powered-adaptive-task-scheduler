import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import type { TaskCategory, TaskInput, TaskItemData, TaskPriority } from '../data/tasks'
import { timeLabel } from '../data/tasks'
import Dropdown from './Dropdown'

type Schedule = 'deadline' | 'routine' | 'none'

function defaultDeadline() {
  const date = new Date()
  date.setDate(date.getDate() + 7)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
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

const timeOptions = Array.from({ length: 288 }, (_, index) => `${String(Math.floor(index / 12)).padStart(2, '0')}:${String((index % 12) * 5).padStart(2, '0')}`)
const displayTime = timeLabel
const timeDropdownOptions = timeOptions.map((time) => ({ value: time, label: displayTime(time) }))

function timeAfterDuration(start: string, duration: number) {
  const [hours, minutes] = start.split(':').map(Number)
  const total = (hours * 60 + minutes + duration) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export default function AddTaskModal({ onClose, onSave, task }: { onClose: () => void; onSave: (task: TaskInput) => Promise<void>; task?: TaskItemData }) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [tag, setTag] = useState<TaskPriority | null>(task?.priority ?? null)
  const [schedule, setSchedule] = useState<Schedule>(task?.category === 'Upcoming Deadlines' ? 'deadline' : task?.category === 'Routines' ? 'routine' : 'none')
  const [deadline, setDeadline] = useState(task?.deadline ?? defaultDeadline())
  const [startTime, setStartTime] = useState(task?.startTime?.slice(0, 5) ?? '08:00')
  const startTimeRef = useRef(startTime)
  const [endTime, setEndTime] = useState(task?.endTime?.slice(0, 5) ?? '22:00')
  const [defaultDuration, setDefaultDuration] = useState(25)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (task) return
    const controller = new AbortController()
    void fetch('/api/settings', { credentials: 'same-origin', signal: controller.signal }).then((response) => response.ok ? response.json() : null).then((result) => {
      const duration = Number(result?.preferences?.defaultTaskDuration)
      if (Number.isInteger(duration) && duration >= 5 && duration <= 240) {
        setDefaultDuration(duration)
        setEndTime((current) => current === '22:00' ? timeAfterDuration(startTimeRef.current, duration) : current)
      }
    }).catch(() => undefined)
    return () => controller.abort()
  }, [task])

  const dismissOnBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!tag) { setError('Choose Easy, Medium, or Hard before saving.'); return }
    const category: TaskCategory = schedule === 'deadline' ? 'Upcoming Deadlines' : schedule === 'routine' ? 'Routines' : 'General Tasks'
    setBusy(true); setError('')
    try { await onSave({
      title: title.trim(),
      description: description.trim(),
      priority: tag,
      category,
      deadline: schedule === 'deadline' ? deadline : undefined,
      startTime: schedule === 'routine' ? startTime : undefined,
      endTime: schedule === 'routine' ? endTime : undefined,
    }); onClose() } catch (err) { setError(err instanceof Error ? err.message : 'Unable to save task.') } finally { setBusy(false) }
  }

  const choiceClass = (active: boolean) => `inline-flex h-[42px] items-center justify-center gap-2 rounded-[11px] border px-3 text-base transition-colors ${active ? 'border-[#ff602d] text-[#ff602d]' : 'border-[#424244] text-[#f0f0f0] hover:border-[#737376]'}`
  return <div className="fixed inset-0 z-50 flex min-h-full items-start justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-[2px] sm:items-center" onMouseDown={dismissOnBackdrop}>
    <section role="dialog" aria-modal="true" aria-labelledby="add-task-title" className="my-auto w-full max-w-[514px] rounded-2xl border border-[#303032] bg-[linear-gradient(115deg,#252527_0%,#2c2c2e_55%,#242426_100%)] px-5 pb-[44px] pt-6 shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
      <header className="mb-7 flex items-center justify-between">
        <h2 id="add-task-title" className="m-0 text-lg font-medium">{task ? 'Edit Task' : 'Add New Task'}</h2>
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
            <legend className="mb-2 text-sm">Select tag <b className="text-[#ff5555]">*</b><span className="ml-2 text-xs text-[#a1a1aa]">Required</span></legend>
            <div className="flex gap-3">
              {(['Easy', 'Medium', 'Hard'] as TaskPriority[]).map((value) => <button type="button" key={value} aria-pressed={tag === value} onClick={() => setTag(tag === value ? null : value)} className={choiceClass(tag === value)}>{value}</button>)}
            </div>
          </fieldset>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2 flex items-center gap-2 text-sm"><span>Select Priority</span><small className="text-xs text-[#a1a1aa]">(Optional, defaults to None)</small></legend>
            <div className="flex flex-wrap gap-3">
              <button type="button" aria-pressed={schedule === 'none'} onClick={() => setSchedule('none')} className={choiceClass(schedule === 'none')}><NoneIcon />None</button>
              <button type="button" aria-pressed={schedule === 'deadline'} onClick={() => setSchedule(schedule === 'deadline' ? 'none' : 'deadline')} className={choiceClass(schedule === 'deadline')}><CalendarIcon />Deadline</button>
              <button type="button" aria-pressed={schedule === 'routine'} onClick={() => setSchedule(schedule === 'routine' ? 'none' : 'routine')} className={choiceClass(schedule === 'routine')}><RoutineIcon />Routine</button>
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
                <Dropdown ariaLabel="Routine start time" value={startTime} onChange={(value) => { startTimeRef.current = value; setStartTime(value); setEndTime(timeAfterDuration(value, defaultDuration)) }} options={timeDropdownOptions} />
              </label>
              <label className="grid gap-2 text-xs text-[#dedede]">End Time
                <Dropdown ariaLabel="Routine end time" value={endTime} onChange={setEndTime} options={timeDropdownOptions} />
              </label>
            </div>
          </fieldset>}
        </div>
        {error && <p role="alert" className="mt-3 text-sm text-[#ff7777]">{error}</p>}
        <button type="submit" disabled={busy} className="mt-11 h-[46px] w-full rounded-[11px] border-0 bg-[#ff602d] text-base font-medium text-black transition-all hover:bg-[#ff8a5e] disabled:opacity-60">{busy ? 'Saving…' : 'Save'}</button>
      </form>
    </section>
  </div>
}
