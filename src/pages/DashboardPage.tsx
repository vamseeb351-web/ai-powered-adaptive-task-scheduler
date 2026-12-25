import { useState } from 'react'
import ActivityPanel from '../components/ActivityPanel'
import MoodCard from '../components/MoodCard'
import StatCard from '../components/StatCard'
import { useTasks } from '../components/TasksProvider'

const moods = [
  { icon: 'Motivation.svg', title: 'Highly motivated', subtitle: 'Ready for a challenge' },
  { icon: 'Focused.svg', title: 'Focused', subtitle: 'Deep concentration' },
  { icon: 'Low Battery.svg', title: 'Low Energy', subtitle: 'Keep it light' },
  { icon: 'Relaxed.svg', title: 'Relaxed', subtitle: 'Take it easy' },
]

export default function DashboardPage({ onAddTask }: { onAddTask: () => void }) {
  const [mood, setMood] = useState('')
  const [duration, setDuration] = useState('')
  const { tasks } = useTasks()
  const today = new Date().toDateString()
  const completedToday = tasks.filter((task) => task.completedAt && new Date(task.completedAt).toDateString() === today).length
  const activeDays = new Set(tasks.filter((task) => task.completedAt).map((task) => new Date(task.completedAt!).toDateString()))
  const cursor = new Date()
  if (!activeDays.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (activeDays.has(cursor.toDateString())) { streak++; cursor.setDate(cursor.getDate() - 1) }
  const percent = tasks.length ? Math.round(completedToday / tasks.length * 100) : 0
  const deadlines = tasks.filter((task) => !task.completed && task.deadline).sort((a, b) => a.deadline!.localeCompare(b.deadline!))
  const nextDeadline = deadlines[0]?.deadline
  const days = nextDeadline ? Math.max(0, Math.ceil((new Date(`${nextDeadline}T00:00:00`).getTime() - new Date(new Date().setHours(0, 0, 0, 0)).getTime()) / 86400000)) : 0
  return <main className="mx-auto max-w-[1600px] pb-[50px] pl-9 pr-8 pt-[97px]">
    <h1 className="mb-[34px] mt-0 text-4xl font-normal leading-[1.2]">Good evening, Vamsee</h1>
    <div className="mb-[22px] flex items-center justify-between">
      <div><h2 className="m-0 text-2xl font-normal">Overview</h2><p className="mb-0 mt-[13px] text-base text-[#e4e4e4]">Here is the summary of overall data</p></div>
      <button onClick={onAddTask} className="flex items-center gap-[10px] rounded-full border-0 bg-[#ff602d] px-[17px] py-[11px] text-sm text-[#111] transition-all hover:bg-[#ff8a5e] hover:shadow-[0_0_22px_rgba(255,96,45,0.42)]">Add Task <span className="text-xl leading-[14px]">＋</span></button>
    </div>
    <section className="grid grid-cols-3 gap-6" aria-label="Overview statistics">
      <StatCard icon="Today's progress.svg" title="Today’s progress" value={`${percent}%`} note={`• ${completedToday}/${tasks.length}`} noteType="orange" />
      <StatCard icon="Streak.svg" title="Streak" value={`${streak} days`} note="" noteType="green" />
      <StatCard icon="deadline.svg" title="Next Deadline" value={nextDeadline ? `${days} days` : 'None'} note={deadlines.length ? `• ${deadlines.length} upcoming` : ''} noteType="red" />
    </section>
    <h2 className="mb-[22px] mt-[34px] text-2xl font-normal">What's your situation right now?</h2>
    <section className="grid grid-cols-2 items-start gap-8">
      <div className="rounded-[20px] border border-[#3a3a3c] bg-[#222224] p-6">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">{moods.map((item) => <MoodCard key={item.title} {...item} selected={mood === item.title} onClick={() => setMood(item.title)} />)}</div>
        <div className="mb-[31px] mt-6 flex gap-3">
          {['15m', '30m', '1h', 'Custom'].map((time) => <button key={time} onClick={() => setDuration(time)} className={`rounded-xl border px-[14px] py-[6px] text-base tracking-wide text-[#f4f4f4] transition-all ${duration === time ? 'border-[rgb(242_242_242_/_30%)] bg-[linear-gradient(105deg,#414143_0%,#555557_52%,#707072_100%)] shadow-[0_0_13px_rgba(225,225,225,0.32)]' : 'border-[#3a3a3d] bg-[linear-gradient(105deg,#242426_0%,#303032_50%,#444446_100%)] shadow-[inset_0_1px_0_#ffffff08] hover:border-[#555558] hover:bg-none hover:bg-[#414144] hover:shadow-[0_0_13px_#8c8c8c80]'}`}>{time}</button>)}
        </div>
        <button className="h-[53px] w-full rounded-[14px] border-0 bg-[#ff602d] text-lg text-[#111] transition-all hover:bg-[#ff8a5e] hover:shadow-[0_0_22px_rgba(255,96,45,0.42)]">Find something to work on</button>
      </div>
      <ActivityPanel />
    </section>
  </main>
}
