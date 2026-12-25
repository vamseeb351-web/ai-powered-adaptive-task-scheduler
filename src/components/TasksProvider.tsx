import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiMutation } from '../data/auth'
import { taskCategories, type TaskInput, type TaskItemData, type TaskSectionData } from '../data/tasks'

type TasksContextValue = {
  sections: TaskSectionData[]; tasks: TaskItemData[]; error: string; loading: boolean
  addTask: (task: TaskInput) => Promise<void>
  updateTask: (id: string, data: Partial<TaskInput> & { completed?: boolean }) => Promise<void>
  deleteTask: (id: string) => Promise<void>
}
const TasksContext = createContext<TasksContextValue | null>(null)

async function readResult(response: Response) {
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Unable to save tasks.')
  return result
}

export function TasksProvider({ children }: { children: ReactNode }) {
  const [tasks, setTasks] = useState<TaskItemData[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<{ text: string; id: number } | null>(null)
  const notify = (text: string) => setNotice({ text, id: Date.now() })
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 3000)
    return () => window.clearTimeout(timer)
  }, [notice])
  useEffect(() => {
    const controller = new AbortController()
    const load = () => { void fetch('/api/tasks', { signal: controller.signal, headers: { 'X-Time-Zone': Intl.DateTimeFormat().resolvedOptions().timeZone } }).then(async (response) => {
      if (response.status === 401) { setTasks([]); return }
      const result = await readResult(response)
      setTasks(result.tasks)
    }).catch(() => { if (!controller.signal.aborted) setError('Unable to load tasks.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) }) }
    const clear = () => { setTasks([]); setError('') }
    let midnight: number
    const scheduleMidnight = () => {
      const next = new Date(); next.setHours(24, 0, 0, 0)
      midnight = window.setTimeout(() => { load(); scheduleMidnight() }, Math.max(1000, next.getTime() - Date.now() + 100))
    }
    const onVisible = () => { if (document.visibilityState === 'visible') { load(); window.clearTimeout(midnight); scheduleMidnight() } }
    load()
    scheduleMidnight()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('saha:signed-in', load)
    window.addEventListener('saha:signed-out', clear)
    return () => { controller.abort(); window.clearTimeout(midnight); document.removeEventListener('visibilitychange', onVisible); window.removeEventListener('saha:signed-in', load); window.removeEventListener('saha:signed-out', clear) }
  }, [])
  const value = useMemo<TasksContextValue>(() => ({
    tasks, error, loading,
    sections: taskCategories.map((title) => ({ title, tasks: tasks.filter((task) => !task.completed && task.category === title) })),
    addTask: async (task) => {
      const result = await readResult(await apiMutation('tasks', task))
      setTasks((current) => [result.task, ...current]); setError(''); notify('Task added.')
    },
    updateTask: async (id, data) => {
      const response = await apiMutation(`tasks/${id}`, data, 'PATCH')
      const result = await readResult(response)
      setTasks((current) => current.map((task) => task.id === id ? result.task : task)); setError('')
      notify(typeof data.completed === 'boolean' ? data.completed ? 'Task marked as completed.' : 'Task marked as incomplete.' : 'Task updated.')
    },
    deleteTask: async (id) => {
      await readResult(await apiMutation(`tasks/${id}`, {}, 'DELETE'))
      setTasks((current) => current.filter((task) => task.id !== id)); setError(''); notify('Task deleted.')
    },
  }), [tasks, error, loading])
  return <TasksContext.Provider value={value}>{children}
    {notice && <div role="status" className="fixed bottom-6 right-6 z-[70] flex items-center gap-3 rounded-[12px] border border-[#ff875e] bg-[#ff6b35] px-5 py-3 text-sm font-medium text-black shadow-[0_0_22px_rgba(255,107,53,0.42),0_8px_28px_rgba(0,0,0,0.35)]"><span aria-hidden="true">✓</span>{notice.text}</div>}
  </TasksContext.Provider>
}

export function useTasks() {
  const context = useContext(TasksContext)
  if (!context) throw new Error('useTasks must be used within TasksProvider')
  return context
}
