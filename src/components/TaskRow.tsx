import Pill from './Pill'
import { deadlineLabel, timeLabel, type TaskItemData } from '../data/tasks'

type TaskRowProps = {
  task: TaskItemData
  completed: boolean
  onToggle: (id: string) => void
  onDelete: (id: string) => void
  onEdit: (task: TaskItemData) => void
  completedView?: boolean
}

function CalendarIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3 w-3 fill-none stroke-current stroke-[1.5]"><rect x="2" y="3.5" width="12" height="10" rx="1.5" /><path d="M5 2v3M11 2v3M2 6.5h12" /></svg>
}

function ClockIcon() {
  return <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3 w-3 fill-none stroke-current stroke-[1.5]"><circle cx="8" cy="8" r="6" /><path d="M8 4.5V8l2.5 1.5" /></svg>
}

function EditIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-[1.8]"><path d="m12.7 3.2 4.1 4.1M3 17l3.8-.8L17 6a2.1 2.1 0 0 0-3-3L3.8 14.2 3 17Z" /></svg>
}

function DeleteIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true" className="h-5 w-5 fill-none stroke-current stroke-[1.8]"><path d="M3 5h14M7 5V3h6v2m-8 0 1 12h8l1-12M8 8v6m4-6v6" /></svg>
}

export default function TaskRow({ task, completed, onToggle, onDelete, onEdit, completedView = false }: TaskRowProps) {
  return <article className="flex min-h-[81px] items-center justify-between rounded-[17px] border border-[#3a3a3c] bg-[linear-gradient(105deg,#262628_0%,#4a4a4c_100%)] px-4 py-3">
    <div className="min-w-0">
      <h3 className={`m-0 text-[15px] font-normal ${completed ? 'text-[#aaa] line-through' : 'text-[#f1f1f1]'}`}>{task.title}</h3>
      <div className="mt-[7px] flex flex-wrap items-center gap-2">
        {task.priority && <Pill variant={task.priority}>{task.priority}</Pill>}
        {task.deadline && <Pill variant="due"><CalendarIcon />{deadlineLabel(task.deadline)}</Pill>}
        {task.startTime && task.endTime && <Pill variant="time"><ClockIcon />{timeLabel(task.startTime)} - {timeLabel(task.endTime)}</Pill>}
      </div>
    </div>
    <div className="ml-4 flex shrink-0 items-center gap-7">
      {!completedView && <>
      <button className={`h-[18px] w-[18px] rounded-[4px] border bg-transparent ${completed ? 'border-[#ff602d] bg-[#ff602d] text-[#161616]' : 'border-[#a2a2a8]'}`} aria-label={completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}`} onClick={() => onToggle(task.id)}>
        {completed && <svg viewBox="0 0 16 16" aria-hidden="true" className="h-full w-full fill-none stroke-current stroke-2"><path d="m3 8 3 3 7-7" /></svg>}
      </button>
      <button className="text-[#a3a3ad]" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}><EditIcon /></button>
      </>}
      <button className="text-[#ff2433]" aria-label={`Delete ${task.title}`} onClick={() => onDelete(task.id)}><DeleteIcon /></button>
    </div>
  </article>
}
