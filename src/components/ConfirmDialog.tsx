import { useState } from 'react'

export default function ConfirmDialog({ message, onCancel, onConfirm }: { message: string; onCancel: () => void; onConfirm: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const confirm = async () => {
    setBusy(true); setError('')
    try { await onConfirm(); onCancel() } catch (err) { setError(err instanceof Error ? err.message : 'Unable to update task.') } finally { setBusy(false) }
  }
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]">
    <section role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-[400px] rounded-2xl border border-[#303032] bg-[linear-gradient(115deg,#252527_0%,#2c2c2e_55%,#242426_100%)] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
      <h2 id="confirm-title" className="m-0 text-xl font-medium">{message}</h2>
      {error && <p role="alert" className="text-sm text-[#ff7777]">{error}</p>}
      <div className="mt-6 flex justify-end gap-3">
        <button autoFocus disabled={busy} onClick={onCancel} className="rounded-[11px] border border-[#555557] px-5 py-2 text-[#eee]">Cancel</button>
        <button disabled={busy} onClick={confirm} className="rounded-[11px] bg-[#ff602d] px-5 py-2 text-black disabled:opacity-60">{busy ? 'Please wait…' : 'OK'}</button>
      </div>
    </section>
  </div>
}
