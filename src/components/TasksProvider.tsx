import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { initialTasks, type TaskItemData, type TaskSectionData } from '../data/tasks'

type NewTask = Omit<TaskItemData, 'id'> & { category: string }
type TasksContextValue = {
  sections: TaskSectionData[]
  completedIds: Set<string>
  addTask: (task: NewTask) => void
  toggleTask: (id: string) => void
  deleteTask: (id: string) => void
}

const TasksContext = createContext<TasksContextValue | null>(null)

export function TasksProvider({ children }: { children: ReactNode }) {
  const [sections, setSections] = useState(initialTasks)
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set())

  const value = useMemo<TasksContextValue>(() => ({
    sections,
    completedIds,
    addTask: (task) => {
      const { category, ...taskData } = task
      const item: TaskItemData = { ...taskData, id: crypto.randomUUID() }
      setSections((current) => current.map((section) => section.title === category ? { ...section, tasks: [...section.tasks, item] } : section))
    },
    toggleTask: (id) => setCompletedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    }),
    deleteTask: (id) => setSections((current) => current.map((section) => ({ ...section, tasks: section.tasks.filter((task) => task.id !== id) }))),
  }), [sections, completedIds])

  return <TasksContext.Provider value={value}>{children}</TasksContext.Provider>
}

export function useTasks() {
  const context = useContext(TasksContext)
  if (!context) throw new Error('useTasks must be used within TasksProvider')
  return context
}
