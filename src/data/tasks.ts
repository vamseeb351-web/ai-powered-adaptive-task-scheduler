export type TaskPriority = 'Easy' | 'Medium' | 'Hard'

export type TaskItemData = {
  id: string
  title: string
  description?: string
  priority?: TaskPriority
  due?: string
  time?: string
}

export type TaskSectionData = {
  title: string
  tasks: TaskItemData[]
}

export const initialTasks: TaskSectionData[] = [
  {
    title: 'Upcoming Deadlines',
    tasks: [
      { id: 'finalized-ui', title: 'Add finalized ui changes', priority: 'Medium', due: 'Due in 5 days' },
      { id: 'authentication-api', title: 'Build authentication API', priority: 'Hard', due: 'Due tomorrow' },
    ],
  },
  {
    title: 'General Tasks',
    tasks: [
      { id: 'dishes', title: 'Do Dishes', priority: 'Easy' },
      { id: 'optics', title: 'Learn about optics', priority: 'Medium' },
      { id: 'glossary', title: 'Do Glossary', priority: 'Easy' },
    ],
  },
  {
    title: 'Routines',
    tasks: [
      { id: 'exercise', title: 'Do Exercise', priority: 'Medium', time: '8:00AM - 9:00AM' },
      { id: 'read-book', title: 'Read Book', priority: 'Easy', time: '9:00PM - 10:00PM' },
    ],
  },
]
