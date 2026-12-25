export type TaskPriority = 'Easy' | 'Medium' | 'Hard'
export type TaskCategory = 'General Tasks' | 'Upcoming Deadlines' | 'Routines'
export type TaskInput = { title: string; description: string; priority?: TaskPriority; category: TaskCategory; deadline?: string; startTime?: string; endTime?: string }
export type TaskItemData = TaskInput & { id: string; completed: boolean; createdAt: string; completedAt?: string }
export type TaskSectionData = { title: TaskCategory; tasks: TaskItemData[] }

export const taskCategories: TaskCategory[] = ['Upcoming Deadlines', 'General Tasks', 'Routines']

export function deadlineLabel(value: string) {
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const due = new Date(`${value.slice(0, 10)}T00:00:00`)
  const days = Math.round((due.getTime() - today.getTime()) / 86400000)
  return days < 0 ? 'Overdue' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days} days`
}

export function timeLabel(value: string) {
  const [hourText, minute] = value.split(':')
  const hour = Number(hourText)
  return `${hour % 12 || 12}:${minute}${hour < 12 ? 'AM' : 'PM'}`
}
