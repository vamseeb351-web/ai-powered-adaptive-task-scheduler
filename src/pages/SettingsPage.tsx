import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { apiMutation } from '../data/auth'
import Dropdown from '../components/Dropdown'

type Preferences = {
  defaultTaskDuration: number
  dailyProductivityGoal: number
  defaultMood: string
  deadlineReminders: boolean
  routineReminders: boolean
  aiInsights: boolean
  personalizeFromHistory: boolean
}
type Profile = { name: string; email: string }
const defaults: Preferences = { defaultTaskDuration: 25, dailyProductivityGoal: 5, defaultMood: '', deadlineReminders: true, routineReminders: true, aiInsights: false, personalizeFromHistory: false }

async function readResponse(response: Response, invalidResponseMessage = 'Unable to save settings.') {
  let result
  try { result = await response.json() }
  catch { throw new Error(invalidResponseMessage) }
  if (!response.ok) throw new Error(result.error || 'Unable to save settings.')
  return result
}

function SettingsSection({ title, description, children, id }: { title: string; description?: string; children: ReactNode; id?: string }) {
  return <section id={id} className="scroll-mt-20 rounded-[20px] border border-[#3a3a3c] bg-[linear-gradient(110deg,#202022_0%,#29292b_100%)] p-6">
    <header className="mb-5"><h2 className="m-0 text-xl font-normal">{title}</h2>{description && <p className="mb-0 mt-1 text-sm text-[#a1a1aa]">{description}</p>}</header>
    {children}
  </section>
}

const inputClass = 'h-11 w-full rounded-[10px] border border-[#4a4a4c] bg-[#39393b] px-3 text-sm text-[#f1f1f1] outline-none focus:border-[#ff6b35]'
const buttonClass = 'rounded-[10px] border border-[#48484a] bg-[#333335] px-4 py-2 text-sm text-[#eee] transition-colors hover:bg-[#424244]'
const primaryClass = 'rounded-[10px] border border-[#ff6b35] bg-[#ff6b35] px-4 py-2 text-sm font-medium text-[#111] shadow-[0_0_14px_rgba(255,107,53,0.22)] transition hover:bg-[#ff875e]'

export default function SettingsPage({ onLogout }: { onLogout: () => Promise<void> }) {
  const [profile, setProfile] = useState<Profile>({ name: '', email: '' })
  const [savedProfile, setSavedProfile] = useState<Profile>({ name: '', email: '' })
  const [emailPassword, setEmailPassword] = useState('')
  const [preferences, setPreferences] = useState<Preferences>(defaults)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const [policy, setPolicy] = useState<'Privacy policy' | 'Terms of service' | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    void fetch('/api/settings', { credentials: 'same-origin', signal: controller.signal }).then(readResponse).then((result) => {
      setProfile(result.user)
      setSavedProfile(result.user)
      setPreferences({ ...defaults, ...result.preferences })
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to load settings.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  const run = async (action: () => Promise<void>, success: string) => {
    setError(''); setMessage(''); setSaving(true)
    try { await action(); setMessage(success) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to save settings.') }
    finally { setSaving(false) }
  }

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const changingEmail = profile.email.trim().toLowerCase() !== savedProfile.email.trim().toLowerCase()
    if (changingEmail && !emailPassword) {
      setError('Enter your Saha password before changing your email.')
      setMessage('')
      return
    }
    void run(async () => {
      const result = changingEmail
        ? await readResponse(await apiMutation('auth/change-email', { ...profile, currentPassword: emailPassword }), 'Wrong password.')
        : await readResponse(await apiMutation('auth/profile', profile, 'PATCH'))
      setProfile(result.user)
      setSavedProfile(result.user)
      setEmailPassword('')
    }, 'Profile updated.')
  }
  const savePreferences = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void run(async () => { await readResponse(await apiMutation('settings', preferences, 'PATCH')) }, 'Preferences saved.')
  }
  const changePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (passwordForm.newPassword !== passwordForm.confirmPassword) { setError('New passwords do not match.'); return }
    void run(async () => {
      await readResponse(await apiMutation('auth/password', { currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword }))
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    }, 'Password changed.')
  }
  const deleteAccount = () => {
    void run(async () => {
      await readResponse(await apiMutation('auth/account', { password: deletePassword }, 'DELETE'))
      window.dispatchEvent(new Event('saha:signed-out'))
      await onLogout()
    }, 'Account deleted.')
  }
  const resetAiData = () => {
    void run(async () => { await readResponse(await apiMutation('settings/reset-ai-data')) }, 'AI learning data reset.')
    setResetOpen(false)
  }
  const setPreference = <K extends keyof Preferences>(key: K, value: Preferences[K]) => setPreferences((current) => ({ ...current, [key]: value }))

  return <main className="mx-auto max-w-[1200px] space-y-5 px-8 pb-12 pt-[91px]">
    <header className="mb-1"><h1 className="m-0 text-2xl font-normal">Settings</h1><p className="mb-0 mt-1 text-sm text-[#a1a1aa]">Manage your account and preferences</p></header>
    {loading && <p role="status" className="text-sm text-[#a1a1aa]">Loading settings…</p>}
    {message && <p role="status" className="rounded-lg border border-[#ff6b35] bg-[#ff6b35] px-4 py-3 text-sm font-medium text-[#111] shadow-[0_0_18px_rgba(255,107,53,0.25)]">{message}</p>}

    {!loading && <>
      <SettingsSection id="account-settings" title="Account" description="Your profile and account access">
        <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm text-[#dedee0]">Name<input className={inputClass} required maxLength={100} value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
          <label className="flex flex-col gap-2 text-sm text-[#dedee0]">Email<input className={inputClass} required type="email" maxLength={254} value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
          {profile.email !== savedProfile.email && <label className="flex flex-col gap-2 text-sm text-[#dedee0] sm:col-span-2">Enter your Saha password to change email <span className="text-xs text-[#a1a1aa]">Required to confirm this change</span><PasswordInput required autoComplete="current-password" value={emailPassword} onChange={setEmailPassword} /></label>}
          <div className="flex flex-wrap gap-3 sm:col-span-2"><button className={primaryClass} disabled={saving}>Save profile</button><button type="button" className={buttonClass} onClick={() => void onLogout()}>Log out</button></div>
        </form>
        <form onSubmit={changePassword} className="mt-6 border-t border-[#3b3b3d] pt-5">
          <h3 className="mb-4 mt-0 text-base font-normal">Change password</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-2 text-sm text-[#dedee0]"><span>Current password <b className="text-[#ff5555]">*</b></span><PasswordInput required autoComplete="current-password" value={passwordForm.currentPassword} onChange={(value) => setPasswordForm({ ...passwordForm, currentPassword: value })} /></label>
            <label className="flex flex-col gap-2 text-sm text-[#dedee0]"><span>New password <b className="text-[#ff5555]">*</b></span><PasswordInput required minLength={8} maxLength={72} autoComplete="new-password" value={passwordForm.newPassword} onChange={(value) => setPasswordForm({ ...passwordForm, newPassword: value })} /></label>
            <label className="flex flex-col gap-2 text-sm text-[#dedee0]"><span>Confirm new password <b className="text-[#ff5555]">*</b></span><PasswordInput required minLength={8} maxLength={72} autoComplete="new-password" value={passwordForm.confirmPassword} onChange={(value) => setPasswordForm({ ...passwordForm, confirmPassword: value })} /></label>
          </div>
          <button className={`${buttonClass} mt-4`} disabled={saving}>Update password</button>
        </form>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#3b3b3d] pt-5">
          <div><h3 className="m-0 text-base font-normal text-[#ff8a8a]">Delete account</h3><p className="mb-0 mt-1 text-sm text-[#a1a1aa]">Permanently delete your profile and tasks.</p></div>
          {!deleteOpen ? <button className="rounded-[10px] border border-[#873a3a] bg-[#341f20] px-4 py-2 text-sm text-[#ff9292] hover:bg-[#462526]" onClick={() => setDeleteOpen(true)}>Delete account</button> : <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-2 text-xs text-[#c8c8cc]">Confirm with your password<PasswordInput className="min-w-[220px]" value={deletePassword} onChange={setDeletePassword} /></label>
            <button className="rounded-[10px] bg-[#c83d46] px-4 py-2 text-sm text-white" onClick={deleteAccount} disabled={saving || !deletePassword}>Permanently delete</button>
            <button className={buttonClass} onClick={() => { setDeleteOpen(false); setDeletePassword('') }}>Cancel</button>
          </div>}
        </div>
      </SettingsSection>

      <SettingsSection title="Productivity" description="Set defaults for your tasks and daily goals">
        <form onSubmit={savePreferences} className="grid gap-4 sm:grid-cols-3">
          <label className="flex flex-col gap-2 text-sm text-[#dedee0]">Default task duration<Dropdown ariaLabel="Default task duration" value={String(preferences.defaultTaskDuration)} onChange={(value) => setPreference('defaultTaskDuration', Number(value))} options={[15, 25, 30, 45, 60, 90, 120].map((minute) => ({ value: String(minute), label: `${minute} minutes` }))} /></label>
          <label className="flex flex-col gap-2 text-sm text-[#dedee0]">Daily productivity goal<span className="flex h-11 items-center rounded-[10px] border border-[#4a4a4c] bg-[#39393b] p-1 focus-within:border-[#ff6b35]"><button type="button" aria-label="Decrease daily productivity goal" disabled={preferences.dailyProductivityGoal <= 1} onClick={() => setPreference('dailyProductivityGoal', Math.max(1, preferences.dailyProductivityGoal - 1))} className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] bg-[#2c2c2e] text-lg text-[#dedee0] transition hover:bg-[#48484a] disabled:opacity-40">−</button><input className="h-full min-w-0 flex-1 border-0 bg-transparent text-center text-sm text-[#f1f1f1] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" type="number" min={1} max={100} value={preferences.dailyProductivityGoal} onChange={(event) => setPreference('dailyProductivityGoal', Number(event.target.value))} /><button type="button" aria-label="Increase daily productivity goal" disabled={preferences.dailyProductivityGoal >= 100} onClick={() => setPreference('dailyProductivityGoal', Math.min(100, preferences.dailyProductivityGoal + 1))} className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] bg-[#2c2c2e] text-lg text-[#dedee0] transition hover:bg-[#48484a] disabled:opacity-40">+</button></span></label>
          <label className="flex flex-col gap-2 text-sm text-[#dedee0]"><span className="flex items-center gap-2">Default mood <small className="text-xs text-[#929298]">Optional</small></span><Dropdown ariaLabel="Default mood" value={preferences.defaultMood} onChange={(value) => setPreference('defaultMood', value)} options={[{ value: '', label: 'No default mood' }, ...['Motivated', 'Focused', 'Low Energy', 'Relaxed'].map((mood) => ({ value: mood, label: mood }))]} /></label>
          <div className="sm:col-span-3"><button className={primaryClass} disabled={saving}>Save productivity preferences</button></div>
        </form>
      </SettingsSection>

      <SettingsSection title="Notifications" description="Choose which reminders you want to receive">
        <form onSubmit={savePreferences} className="space-y-4">
          <Toggle label="Task deadline reminders" description="Remind me about upcoming task deadlines" checked={preferences.deadlineReminders} onChange={(checked) => setPreference('deadlineReminders', checked)} />
          <Toggle label="Routine upcoming task reminders" description="Remind me before a scheduled routine begins" checked={preferences.routineReminders} onChange={(checked) => setPreference('routineReminders', checked)} />
          <button className={primaryClass} disabled={saving}>Save notification preferences</button>
        </form>
      </SettingsSection>

      <SettingsSection title="AI preferences" description="Choose how future AI insights may use your task history">
        <form onSubmit={savePreferences} className="space-y-4">
          <Toggle label="Enable AI insights" description="Show personalized AI summaries when the AI feature is available" checked={preferences.aiInsights} onChange={(checked) => setPreference('aiInsights', checked)} />
          <Toggle label="Personalize from task history" description="Allow future recommendations to use your task history" checked={preferences.personalizeFromHistory} onChange={(checked) => setPreference('personalizeFromHistory', checked)} />
          <div className="flex flex-wrap gap-3"><button className={primaryClass} disabled={saving}>Save AI preferences</button><button type="button" className={buttonClass} onClick={() => setResetOpen(true)}>Reset AI learning data</button></div>
        </form>
      </SettingsSection>

      <SettingsSection title="About">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#3b3b3d] pb-4"><span className="text-sm text-[#d7d7da]">App version</span><span className="text-sm text-[#a1a1aa]">0.0.0</span></div>
        <div className="mt-4 flex flex-wrap gap-3"><button className={buttonClass} onClick={() => setPolicy('Privacy policy')}>Privacy policy</button><button className={buttonClass} onClick={() => setPolicy('Terms of service')}>Terms of service</button></div>
      </SettingsSection>
    </>}

    {(resetOpen || policy) && <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setResetOpen(false); setPolicy(null) } }}>
      <section role="dialog" aria-modal="true" className="w-full max-w-[440px] rounded-[18px] border border-[#48484a] bg-[linear-gradient(115deg,#202022,#303032)] p-6 shadow-[0_18px_60px_rgba(0,0,0,0.6)]">
        <h2 className="m-0 text-xl font-normal">{resetOpen ? 'Reset AI learning data?' : policy}</h2>
        <p className="mb-5 mt-3 text-sm leading-6 text-[#b8b8be]">{resetOpen ? 'This clears the saved AI learning data for your account.' : 'The policy document is not available yet.'}</p>
        <div className="flex justify-end gap-3"><button className={buttonClass} onClick={() => { setResetOpen(false); setPolicy(null) }}>Close</button>{resetOpen && <button className={primaryClass} onClick={resetAiData}>Reset data</button>}</div>
      </section>
    </div>}
    {error && <div role="alert" className="fixed bottom-6 right-6 z-[80] flex w-[min(440px,calc(100vw-2rem))] items-start gap-4 rounded-[12px] border border-[#813b3b] bg-[#351d1d] px-4 py-3 text-sm text-[#ff9b9b] shadow-[0_10px_32px_rgba(0,0,0,0.5)]">
      <span className="min-w-0 flex-1 leading-5">{error}</span>
      <button type="button" aria-label="Dismiss error" onClick={() => setError('')} className="grid h-6 w-6 shrink-0 place-items-center rounded text-lg leading-none text-[#ffb1b1] transition hover:bg-white/10">×</button>
    </div>}
  </main>
}

function Toggle({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="flex cursor-pointer items-center justify-between gap-5 rounded-[12px] border border-[#39393c] bg-[#252527] px-4 py-3">
    <span><strong className="block text-sm font-normal">{label}</strong><small className="mt-1 block text-xs text-[#a1a1aa]">{description}</small></span>
    <span className="relative inline-flex h-7 w-12 shrink-0 items-center">
      <input className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0" type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} aria-label={label} />
      <span aria-hidden="true" className={`absolute inset-0 rounded-full transition-colors ${checked ? 'bg-[#ff6b35]' : 'bg-[#444447]'} peer-focus-visible:ring-2 peer-focus-visible:ring-[#ff9a76] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[#252527]`} />
      <span aria-hidden="true" className={`absolute left-1 h-5 w-5 rounded-full shadow-sm transition-transform ${checked ? 'translate-x-5 bg-[#111]' : 'translate-x-0 bg-[#d4d4d8]'}`} />
    </span>
  </label>
}

function PasswordInput({ value, onChange, autoComplete, required = false, minLength, maxLength, className = '' }: { value: string; onChange: (value: string) => void; autoComplete?: string; required?: boolean; minLength?: number; maxLength?: number; className?: string }) {
  const [visible, setVisible] = useState(false)
  return <span className={`relative block ${className}`}>
    <input className={`${inputClass} pr-14`} required={required} minLength={minLength} maxLength={maxLength} type={visible ? 'text' : 'password'} autoComplete={autoComplete} value={value} onChange={(event) => onChange(event.target.value)} />
    <button type="button" aria-label={visible ? 'Hide password' : 'Show password'} title={visible ? 'Hide password' : 'Show password'} aria-pressed={visible} onClick={() => setVisible((current) => !current)} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-[#c7c7cb] transition-colors hover:bg-white/5 hover:text-[#ff8a5e]">
      {visible ? <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px] fill-none stroke-current stroke-[1.8]" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px] fill-none stroke-current stroke-[1.8]" strokeLinecap="round" strokeLinejoin="round"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8" /><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 9 4.7 10 7-.4.9-1.4 2.3-3 3.5M6.2 6.2C3.9 7.5 2.5 9.6 2 12c1 2.3 4.8 7 10 7 1.2 0 2.3-.3 3.3-.7" /></svg>}
    </button>
  </span>
}
