import { useState } from 'react'
import Pill from './Pill'
import type { TaskItemData } from '../data/tasks'

export default function AnalyticsActivityTable({ tasks }: { tasks: TaskItemData[] }) {
  const [search, setSearch] = useState('')
  const rows = tasks.filter((task) => task.title.toLowerCase().includes(search.toLowerCase()))
  return <section id="recent-activity" className="min-h-[220px] scroll-mt-20 rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(110deg,#202022_0%,#29292b_100%)] p-6">
    <header className="mb-5 flex items-center justify-between gap-5">
      <h2 className="m-0 whitespace-nowrap text-xl font-normal">Recent Activity</h2>
      <input value={search} onChange={(event) => setSearch(event.target.value)} className="h-9 w-[360px] max-w-[55%] rounded-full bg-[#3b3b3d] px-4 text-sm outline-none placeholder:text-[#ddd]" placeholder="Search..." aria-label="Search activity" />
    </header>
    <div className="overflow-hidden rounded-[16px] bg-[#222224]"><table className="w-full table-fixed border-collapse text-left">
      <thead className="h-12 bg-[#3a3a3c] text-lg"><tr>{['Activity','Priority','Tag','Timestamp','Status'].map((label) => <th key={label} className="px-4 font-normal">{label}</th>)}</tr></thead>
      <tbody>{rows.map((task) => <tr key={task.id} className="h-[60px] text-sm">
        <td className="truncate px-4">{task.title}</td><td className="px-4"><Pill variant={task.category === 'Routines' ? 'Routine' : task.category === 'Upcoming Deadlines' ? 'Deadline' : 'None'}>{task.category === 'Routines' ? 'Routine' : task.category === 'Upcoming Deadlines' ? 'Deadline' : 'None'}</Pill></td>
        <td className="px-4">{task.priority && <Pill variant={task.priority}>{task.priority}</Pill>}</td>
        <td className="px-4">{task.completedAt ? new Date(task.completedAt).toLocaleString() : '----'}</td><td className={`px-4 ${task.completed ? 'text-[#a6a6ac]' : 'text-[#ff343a]'}`}>{task.completed ? 'Completed' : 'Incomplete'}</td>
      </tr>)}</tbody>
    </table>{rows.length === 0 && <p className="p-4 text-sm text-[#a1a1aa]">No tasks found.</p>}</div>
  </section>
}
