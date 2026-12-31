import { useEffect, useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog'
import FocusTaskPicker from '../components/FocusTaskPicker'
import type { TaskItemData } from '../data/tasks'
import TaskSection from '../components/TaskSection'
import { useTasks } from '../components/TasksProvider'

export default function TasksPage({ onAddTask, onEdit, onStartFocus, openFocusPicker, onFocusPickerConsumed }: { onAddTask: () => void; onEdit: (task: TaskItemData) => void; onStartFocus: (task: TaskItemData, duration: number, mood: string) => Promise<void>; openFocusPicker: boolean; onFocusPickerConsumed: () => void }) {
  const { sections, tasks, updateTask, deleteTask, error, loading } = useTasks()
  const completedTasks = tasks.filter((task) => task.completed)
  const [pending, setPending] = useState<{ task: TaskItemData; action: 'toggle' | 'delete' } | null>(null)
  const [focusPickerOpen, setFocusPickerOpen] = useState(false)
  useEffect(() => {
    if (openFocusPicker) { setFocusPickerOpen(true); onFocusPickerConsumed() }
  }, [openFocusPicker, onFocusPickerConsumed])
  return <main className="mx-auto max-w-[1600px] pb-12 pl-9 pr-8 pt-[91px]">
    <header className="mb-8 flex items-start justify-between">
      <div>
        <h1 className="m-0 text-2xl font-normal leading-8">Your Tasks</h1>
        <p className="mb-0 mt-2 text-base text-[#e4e4e4]">Manage your tasks, set priorities, and keep moving forward</p>
      </div>
      <div className="flex flex-wrap justify-end gap-3"><button onClick={() => setFocusPickerOpen(true)} className="flex h-10 items-center gap-[10px] rounded-full border-0 bg-[#ff602d] px-[17px] text-sm text-[#111] transition-all hover:bg-[#ff8a5e] hover:shadow-[0_0_22px_rgba(255,96,45,0.42)]">Start Focus Session <span className="text-xl leading-[14px]">＋</span></button><button onClick={onAddTask} className="flex h-10 items-center gap-[10px] rounded-full border-0 bg-[#ff602d] px-[17px] text-sm text-[#111] transition-all hover:bg-[#ff8a5e] hover:shadow-[0_0_22px_rgba(255,96,45,0.42)]">Add Task <span className="text-xl leading-[14px]">＋</span></button></div>
    </header>
    <div className="flex flex-col gap-8">
      {loading && <p>Loading tasks…</p>}
      {error && <p role="alert" className="text-[#ff7777]">{error}</p>}
      {!loading && sections.map((section) => <TaskSection key={section.title} title={section.title} tasks={section.tasks} onToggle={(id) => { const task = section.tasks.find((item) => item.id === id); if (task) setPending({ task, action: 'toggle' }) }} onDelete={(id) => { const task = section.tasks.find((item) => item.id === id); if (task) setPending({ task, action: 'delete' }) }} onEdit={onEdit} />)}
      {!loading && completedTasks.length > 0 && <TaskSection title="Completed Tasks" tasks={completedTasks} completedView onToggle={() => undefined} onDelete={(id) => { const task = completedTasks.find((item) => item.id === id); if (task) setPending({ task, action: 'delete' }) }} onEdit={() => undefined} />}
    </div>
    {focusPickerOpen && <FocusTaskPicker tasks={tasks.filter((task) => !task.completed)} onClose={() => setFocusPickerOpen(false)} onStart={async (task, duration, mood) => { await onStartFocus(task, duration, mood); setFocusPickerOpen(false) }} />}
    {pending && <ConfirmDialog message={pending.action === 'delete' ? 'Delete this task?' : pending.task.completed ? 'Mark task as incomplete?' : 'Mark task as completed ?'} onCancel={() => setPending(null)} onConfirm={async () => { if (pending.action === 'delete') await deleteTask(pending.task.id); else await updateTask(pending.task.id, { completed: !pending.task.completed }) }} />}
  </main>
}
