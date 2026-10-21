import TaskSection from '../components/TaskSection'
import { useTasks } from '../components/TasksProvider'

export default function TasksPage({ onAddTask }: { onAddTask: () => void }) {
  const { sections, completedIds, toggleTask, deleteTask } = useTasks()
  return <main className="mx-auto max-w-[1600px] pb-12 pl-9 pr-8 pt-[91px]">
    <header className="mb-8 flex items-start justify-between">
      <div>
        <h1 className="m-0 text-2xl font-normal leading-8">Your Tasks</h1>
        <p className="mb-0 mt-2 text-base text-[#e4e4e4]">Manage your tasks, set priorities, and keep moving forward</p>
      </div>
      <button onClick={onAddTask} className="flex h-10 items-center gap-[10px] rounded-full border-0 bg-[#ff602d] px-[17px] text-sm text-[#111] transition-all hover:bg-[#ff8a5e] hover:shadow-[0_0_22px_rgba(255,96,45,0.42)]">Add Task <span className="text-xl leading-[14px]">＋</span></button>
    </header>
    <div className="flex flex-col gap-8">
      {sections.map((section) => <TaskSection key={section.title} title={section.title} tasks={section.tasks} completedIds={completedIds} onToggle={toggleTask} onDelete={deleteTask} />)}
    </div>
  </main>
}
