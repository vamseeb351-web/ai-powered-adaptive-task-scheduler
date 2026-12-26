function EmptyHabitCard({ title, message }: { title: string; message: string }) {
  return <article className="flex min-h-[170px] flex-col items-center justify-center rounded-[16px] bg-[#39393b] p-3 text-center">
    <h3 className="mb-2 mt-0 text-sm font-normal">{title}</h3>
    <p className="m-0 max-w-[180px] text-xs leading-5 text-[#a1a1aa]">{message}</p>
  </article>
}

export default function HabitPatterns() {
  return <section className="min-h-[268px] rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(110deg,#202022_0%,#29292b_100%)] p-6">
    <h2 className="mb-[18px] mt-0 text-xl font-normal">Understand Your Habits</h2>
    <div className="grid min-h-[170px] grid-cols-3 gap-[10px]">
      <EmptyHabitCard title="Mood Patterns" message="Mood history will appear here when it is tracked." />
      <EmptyHabitCard title="Session Duration" message="Focus session tracking is not available yet." />
      <EmptyHabitCard title="Suggestion Acceptance" message="Suggestion history will appear here when available." />
    </div>
  </section>
}
