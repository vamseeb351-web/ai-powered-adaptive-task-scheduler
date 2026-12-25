import TaskRow from './TaskRow'
import type { TaskItemData } from '../data/tasks'

type TaskSectionProps = {
  title: string
  tasks: TaskItemData[]
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onEdit: (task: TaskItemData) => void
  completedView?: boolean
}

export default function TaskSection({ title, tasks, onToggle, onDelete, onEdit, completedView = false }: TaskSectionProps) {
  return <section className="rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(110deg,#202022_0%,#29292b_100%)] px-6 py-7">
    <h2 className="mb-5 mt-0 text-xl font-normal">{title}</h2>
    <div className="flex flex-col gap-4">
      {tasks.map((task) => <TaskRow key={task.id} task={task} completed={task.completed} onToggle={onToggle} onDelete={onDelete} onEdit={onEdit} completedView={completedView} />)}
    </div>
  </section>
}
