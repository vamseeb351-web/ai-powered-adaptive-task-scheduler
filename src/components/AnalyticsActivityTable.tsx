import { useState } from 'react'
import Pill from './Pill'

const rows = [
  { activity: 'Do Exercise', priority: 'Routine', tag: 'Medium', timestamp: '17:57, 20 Jul', status: 'Completed' },
  { activity: 'Do Laundry', priority: 'Routine', tag: 'Easy', timestamp: '17:58, 20 Jul', status: 'Completed' },
  { activity: 'Do Glossary', priority: 'None', tag: 'Easy', timestamp: '18:00, 20 Jul', status: 'Completed' },
  { activity: 'Add finalized ui changes', priority: 'Deadline', tag: 'Medium', timestamp: '18:00, 20 Jul', status: 'Completed' },
  { activity: 'Learn about optics', priority: 'None', tag: 'Medium', timestamp: '18:00, 20 Jul', status: 'Completed' },
  { activity: 'Do Dishes', priority: 'None', tag: 'Easy', timestamp: '18:00, 20 Jul', status: 'Completed' },
  { activity: 'For Hobbies', priority: 'Routine', tag: 'Easy', timestamp: '18:00, 20 Jul', status: 'Completed' },
  { activity: 'Study api', priority: 'Deadline', tag: 'Medium', timestamp: '----', status: 'Incomplete' },
  { activity: 'Build authentication API', priority: 'Deadline', tag: 'Hard', timestamp: '----', status: 'Incomplete' },
]

const priorityVariant = { Routine: 'Routine', Deadline: 'Deadline', None: 'None' } as const

export default function AnalyticsActivityTable() {
  const [search, setSearch] = useState('')
  const filteredRows = rows.filter((row) => row.activity.toLowerCase().includes(search.toLowerCase()))
  return <section className="min-h-[710px] rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(110deg,#202022_0%,#29292b_100%)] p-6">
    <header className="mb-5 flex items-center justify-between gap-5">
      <h2 className="m-0 whitespace-nowrap text-xl font-normal">Recent Activity</h2>
      <label className="flex h-9 w-[360px] max-w-[55%] items-center gap-2 rounded-full border border-[#29292b] bg-[#3b3b3d] px-4">
        <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4 shrink-0 fill-none stroke-[#eee] stroke-[1.6]"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
        <input value={search} onChange={(event) => setSearch(event.target.value)} className="w-full bg-transparent text-sm text-[#eee] outline-none placeholder:text-[#ddd]" placeholder="Search..." aria-label="Search activity" />
      </label>
    </header>
    <div className="overflow-hidden rounded-[16px] bg-[#222224]">
      <table className="w-full table-fixed border-collapse text-left">
        <thead className="h-12 bg-[#3a3a3c] text-lg font-normal">
          <tr><th className="w-[23%] px-[30px] font-normal">Activity</th><th className="w-[24%] px-4 font-normal">Priority</th><th className="w-[18%] px-4 font-normal">Tag</th><th className="w-[21%] px-4 font-normal">Timestamp</th><th className="w-[14%] px-4 font-normal">Status</th></tr>
        </thead>
        <tbody>
          {filteredRows.map((row) => <tr key={row.activity} className="h-[60px] text-sm">
            <td className="truncate px-[30px]">{row.activity}</td>
            <td className="px-4"><Pill variant={priorityVariant[row.priority as keyof typeof priorityVariant]}>{row.priority}</Pill></td>
            <td className="px-4"><Pill variant={row.tag as 'Easy' | 'Medium' | 'Hard'}>{row.tag}</Pill></td>
            <td className="whitespace-nowrap px-4">{row.timestamp}</td>
            <td className={`whitespace-nowrap px-4 ${row.status === 'Incomplete' ? 'text-[#ff343a]' : 'text-[#a6a6ac]'}`}>{row.status}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
  </section>
}
