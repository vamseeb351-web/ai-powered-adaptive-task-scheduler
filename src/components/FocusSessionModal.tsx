import { useEffect, useState } from 'react'
import type { FocusSession } from '../data/focus'

function formatRemaining(seconds: number) {
  const safe = Math.max(0, seconds)
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`
}

export default function FocusSessionModal({ session, onFinish, onCancel }: { session: FocusSession; onFinish: () => Promise<void>; onCancel: () => Promise<void> }) {
  const [remaining, setRemaining] = useState(Math.ceil((Date.parse(session.endsAt) - Date.now()) / 1000))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const timer = window.setInterval(() => setRemaining(Math.ceil((Date.parse(session.endsAt) - Date.now()) / 1000)), 1000)
    return () => window.clearInterval(timer)
  }, [session.endsAt])
  const complete = async (cancelled: boolean) => {
    setBusy(true); setError('')
    try { if (cancelled) await onCancel(); else await onFinish() }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to update this session.') }
    finally { setBusy(false) }
  }

  return <div className="fixed inset-0 z-[70] grid place-items-center bg-black/75 p-4 backdrop-blur-[2px]">
    <section role="dialog" aria-modal="true" aria-labelledby="focus-session-title" className="w-full max-w-[440px] rounded-[20px] border border-[#454547] bg-[linear-gradient(115deg,#242426,#333335)] p-7 text-center shadow-[0_0_28px_rgba(255,107,53,0.16),0_24px_70px_rgba(0,0,0,0.6)]">
      <p className="mb-2 mt-0 text-sm text-[#ff875e]">Focus session</p>
      <h2 id="focus-session-title" className="m-0 text-2xl font-normal">{session.taskTitle}</h2>
      <p className="mb-4 mt-2 text-sm text-[#aaaab0]">Stay with this task until your session ends.</p>
      <div className="my-5 text-6xl tabular-nums tracking-wide text-[#f4f4f4]" aria-live="off">{formatRemaining(remaining)}</div>
      {remaining <= 0 && <p role="status" className="mb-4 text-sm text-[#ff875e]">Your focus time is up.</p>}
      {error && <p role="alert" className="mb-4 text-sm text-[#ff9b9b]">{error}</p>}
      <div className="flex justify-center gap-3"><button disabled={busy} onClick={() => void complete(true)} className="rounded-[10px] border border-[#49494b] bg-[#29292b] px-4 py-2 text-sm text-[#ddd] hover:bg-[#404042]">End session</button><button disabled={busy} onClick={() => void complete(false)} className="rounded-[10px] bg-[#ff602d] px-4 py-2 text-sm font-medium text-black hover:bg-[#ff8a5e]">{busy ? 'Saving…' : remaining <= 0 ? 'Complete session' : 'Finish early'}</button></div>
    </section>
  </div>
}
