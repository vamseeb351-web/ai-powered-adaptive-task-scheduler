import { useState } from 'react'
import type { TaskItemData } from '../data/tasks'
import Dropdown from './Dropdown'

export default function FocusTaskPicker({ tasks, onStart, onClose }: { tasks: TaskItemData[]; onStart: (task: TaskItemData, duration: number, mood: string) => Promise<void>; onClose: () => void }) {
  const [taskId, setTaskId] = useState(tasks[0]?.id ?? '')
  const [duration, setDuration] = useState(25)
  const [mood, setMood] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const start = async () => {
    const task = tasks.find((item) => item.id === taskId)
    if (!task) return
    setBusy(true); setError('')
    try { await onStart(task, duration, mood) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to start a focus session.') }
    finally { setBusy(false) }
  }

  return <div className="fixed inset-0 z-[60] grid place-items-center bg-black/75 p-4 backdrop-blur-[2px]" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section role="dialog" aria-modal="true" aria-labelledby="focus-picker-title" className="w-full max-w-[520px] rounded-[18px] border border-[#3a3a3c] bg-[linear-gradient(115deg,#222224,#303032)] p-6 shadow-[0_24px_70px_rgba(0,0,0,0.6)]">
      <header className="mb-5 flex items-center justify-between"><h2 id="focus-picker-title" className="m-0 text-xl font-normal">Start Focus Session</h2><button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-lg text-xl text-[#ddd] hover:bg-white/10" aria-label="Close">×</button></header>
      {tasks.length ? <>
        <label className="grid gap-2 text-sm text-[#dedee0]">Choose a task<Dropdown ariaLabel="Choose a task" value={taskId} onChange={setTaskId} options={tasks.map((task) => ({ value: task.id, label: task.title }))} /></label>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="grid gap-2 text-sm text-[#dedee0]">Duration<Dropdown ariaLabel="Session duration" value={String(duration)} onChange={(value) => setDuration(Number(value))} options={[15, 25, 30, 45, 60, 90, 120].map((item) => ({ value: String(item), label: `${item} minutes` }))} /></label>
          <label className="grid gap-2 text-sm text-[#dedee0]">Mood <span className="sr-only">optional</span><Dropdown ariaLabel="Session mood" value={mood} onChange={setMood} options={[{ value: '', label: 'No mood' }, ...['Motivated', 'Focused', 'Low Energy', 'Relaxed'].map((item) => ({ value: item, label: item }))]} /></label>
        </div>
        {error && <p role="alert" className="mt-4 text-sm text-[#ff9999]">{error}</p>}
        <button disabled={busy} onClick={() => void start()} className="mt-6 h-12 w-full rounded-[12px] bg-[#ff602d] text-base font-medium text-black transition hover:bg-[#ff8a5e] disabled:opacity-60">{busy ? 'Starting…' : 'Start Focus Session'}</button>
      </> : <><p className="text-sm text-[#aaaab0]">There are no active tasks to focus on. Add a task first.</p><button onClick={onClose} className="mt-4 rounded-[10px] border border-[#48484a] bg-[#333335] px-4 py-2 text-sm">Close</button></>}
    </section>
  </div>
}
