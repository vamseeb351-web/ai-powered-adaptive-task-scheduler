import { useEffect, useState } from 'react'
import ActivityPanel from '../components/ActivityPanel'
import MoodCard from '../components/MoodCard'
import StatCard from '../components/StatCard'
import { useTasks } from '../components/TasksProvider'
import TaskRecommendationCard from '../components/TaskRecommendationCard'
import { recommendTasks } from '../data/focus'
import type { TaskItemData } from '../data/tasks'

const moods = [
  { icon: 'Motivation.svg', title: 'Highly motivated', subtitle: 'Ready for a challenge' },
  { icon: 'Focused.svg', title: 'Focused', subtitle: 'Deep concentration' },
  { icon: 'Low Battery.svg', title: 'Low Energy', subtitle: 'Keep it light' },
  { icon: 'Relaxed.svg', title: 'Relaxed', subtitle: 'Take it easy' },
]

export default function DashboardPage({ onAddTask, onBrowseTasks, onStartFocus, onSeeDetails }: { onAddTask: () => void; onBrowseTasks: () => void; onStartFocus: (task: TaskItemData, durationMinutes: number, mood: string) => Promise<void>; onSeeDetails: () => void }) {
  const [mood, setMood] = useState('')
  const [duration, setDuration] = useState('')
  const [durationMinutes, setDurationMinutes] = useState(15)
  const [customDuration, setCustomDuration] = useState('25')
  const [recommendations, setRecommendations] = useState<TaskItemData[]>([])
  const [recommendationLoading, setRecommendationLoading] = useState(false)
  const [recommendationError, setRecommendationError] = useState('')
  const [dailyGoal, setDailyGoal] = useState(5)
  useEffect(() => {
    const controller = new AbortController()
    void fetch('/api/settings', { credentials: 'same-origin', signal: controller.signal }).then((response) => response.ok ? response.json() : null).then((result) => {
      if (controller.signal.aborted || !result?.preferences) return
      const preferenceMood = result.preferences.defaultMood
      const title = preferenceMood === 'Motivated' ? 'Highly motivated' : preferenceMood
      if (moods.some((item) => item.title === title)) setMood(title)
      const savedDuration = Number(result.preferences.defaultTaskDuration)
      if (Number.isInteger(savedDuration) && savedDuration >= 5 && savedDuration <= 240) {
        setDurationMinutes(savedDuration)
        setCustomDuration(String(savedDuration))
        setDuration(savedDuration === 15 ? '15m' : savedDuration === 30 ? '30m' : savedDuration === 60 ? '1h' : 'Custom')
      }
      if (Number.isInteger(result.preferences.dailyProductivityGoal) && result.preferences.dailyProductivityGoal > 0) setDailyGoal(result.preferences.dailyProductivityGoal)
    }).catch(() => undefined)
    return () => controller.abort()
  }, [])
  const { tasks } = useTasks()
  const today = new Date().toDateString()
  const completedToday = tasks.filter((task) => task.completedAt && new Date(task.completedAt).toDateString() === today).length
  const activeDays = new Set(tasks.filter((task) => task.completedAt).map((task) => new Date(task.completedAt!).toDateString()))
  const cursor = new Date()
  if (!activeDays.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (activeDays.has(cursor.toDateString())) { streak++; cursor.setDate(cursor.getDate() - 1) }
  const percent = Math.min(100, Math.round(completedToday / dailyGoal * 100))
  const deadlines = tasks.filter((task) => !task.completed && task.deadline).sort((a, b) => a.deadline!.localeCompare(b.deadline!))
  const nextDeadline = deadlines[0]?.deadline
  const days = nextDeadline ? Math.max(0, Math.ceil((new Date(`${nextDeadline}T00:00:00`).getTime() - new Date(new Date().setHours(0, 0, 0, 0)).getTime()) / 86400000)) : 0
  const requestRecommendation = async () => {
    setRecommendationLoading(true); setRecommendationError('')
    try {
      const recommendationMood = mood === 'Highly motivated' ? 'Motivated' : mood
      const result = await recommendTasks(recommendationMood, durationMinutes)
      setRecommendations(result)
      if (result.length === 0) setRecommendationError('Add an active task before asking for a recommendation.')
    } catch (reason) { setRecommendationError(reason instanceof Error ? reason.message : 'Unable to find a task right now.') }
    finally { setRecommendationLoading(false) }
  }
  return <main className="mx-auto max-w-[1600px] pb-[50px] pl-9 pr-8 pt-[97px]">
    <h1 className="mb-[34px] mt-0 text-4xl font-normal leading-[1.2]">Good evening, Vamsee</h1>
    <div className="mb-[22px] flex items-center justify-between">
      <div><h2 className="m-0 text-2xl font-normal">Overview</h2><p className="mb-0 mt-[13px] text-base text-[#e4e4e4]">Here is the summary of overall data</p></div>
      <button onClick={onAddTask} className="flex items-center gap-[10px] rounded-full border-0 bg-[#ff602d] px-[17px] py-[11px] text-sm text-[#111] transition-all hover:bg-[#ff8a5e] hover:shadow-[0_0_22px_rgba(255,96,45,0.42)]">Add Task <span className="text-xl leading-[14px]">＋</span></button>
    </div>
    <section className="grid grid-cols-3 gap-6" aria-label="Overview statistics">
      <StatCard icon="Today's progress.svg" title="Today’s progress" value={`${percent}%`} note={`• ${completedToday}/${dailyGoal}`} noteType="orange" />
      <StatCard icon="Streak.svg" title="Streak" value={`${streak} days`} note="" noteType="green" />
      <StatCard icon="deadline.svg" title="Next Deadline" value={nextDeadline ? `${days} days` : 'None'} note={deadlines.length ? `• ${deadlines.length} upcoming` : ''} noteType="red" />
    </section>
    <h2 className="mb-[22px] mt-[34px] text-2xl font-normal">What's your situation right now?</h2>
    <section className="grid grid-cols-2 items-start gap-8">
      <div className="rounded-[20px] border border-[#3a3a3c] bg-[#222224] p-6">
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">{moods.map((item) => <MoodCard key={item.title} {...item} selected={mood === item.title} onClick={() => setMood(item.title)} />)}</div>
        <div className="mb-[31px] mt-6 flex gap-3">
          {['15m', '30m', '1h', 'Custom'].map((time) => <button key={time} onClick={() => { setDuration(time); if (time !== 'Custom') setDurationMinutes(time === '1h' ? 60 : Number.parseInt(time, 10)) }} className={`rounded-xl border px-[14px] py-[6px] text-base tracking-wide text-[#f4f4f4] transition-all ${duration === time ? 'border-[rgb(242_242_242_/_30%)] bg-[linear-gradient(105deg,#414143_0%,#555557_52%,#707072_100%)] shadow-[0_0_13px_rgba(225,225,225,0.32)]' : 'border-[#3a3a3d] bg-[linear-gradient(105deg,#242426_0%,#303032_50%,#444446_100%)] shadow-[inset_0_1px_0_#ffffff08] hover:border-[#555558] hover:bg-none hover:bg-[#414144] hover:shadow-[0_0_13px_#8c8c8c80]'}`}>{time}</button>)}
        </div>
        {duration === 'Custom' && <label className="mb-4 flex items-center gap-3 text-sm text-[#d8d8dc]">Session length (minutes)<span className="flex h-10 items-center rounded-[10px] border border-[#454547] bg-[#303032] p-1 focus-within:border-[#ff6b35]"><button type="button" aria-label="Decrease session length" disabled={durationMinutes <= 5} onClick={() => { const next = Math.max(5, durationMinutes - 5); setCustomDuration(String(next)); setDurationMinutes(next) }} className="grid h-7 w-7 place-items-center rounded-[7px] bg-[#252527] text-base text-[#dedee0] transition hover:bg-[#48484a] disabled:opacity-40">−</button><input type="number" min={5} max={240} value={customDuration} onChange={(event) => { setCustomDuration(event.target.value); const parsed = Number(event.target.value); if (Number.isInteger(parsed) && parsed >= 5 && parsed <= 240) setDurationMinutes(parsed) }} className="h-full w-14 border-0 bg-transparent text-center text-sm text-[#eee] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" /><button type="button" aria-label="Increase session length" disabled={durationMinutes >= 240} onClick={() => { const next = Math.min(240, durationMinutes + 5); setCustomDuration(String(next)); setDurationMinutes(next) }} className="grid h-7 w-7 place-items-center rounded-[7px] bg-[#252527] text-base text-[#dedee0] transition hover:bg-[#48484a] disabled:opacity-40">+</button></span></label>}
        {!recommendations.length && <button onClick={() => void requestRecommendation()} disabled={recommendationLoading} className="h-[53px] w-full rounded-[14px] border-0 bg-[#ff602d] text-lg text-[#111] transition-all hover:bg-[#ff8a5e] hover:shadow-[0_0_22px_rgba(255,96,45,0.42)] disabled:opacity-60">{recommendationLoading ? 'Finding a task…' : 'Find something to work on'}</button>}
        {recommendationError && <p role="alert" className="mt-3 text-sm text-[#ff9999]">{recommendationError}</p>}
        {recommendations.length > 0 && <TaskRecommendationCard key={recommendations.map((task) => task.id).join('-')} recommendations={recommendations} onBrowse={onBrowseTasks} onStart={(task) => { void onStartFocus(task, durationMinutes, mood === 'Highly motivated' ? 'Motivated' : mood).catch((reason: unknown) => setRecommendationError(reason instanceof Error ? reason.message : 'Unable to start a focus session.')) }} />}
      </div>
      <ActivityPanel onSeeDetails={onSeeDetails} />
    </section>
  </main>
}
