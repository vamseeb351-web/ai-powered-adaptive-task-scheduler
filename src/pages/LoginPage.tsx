import { useState, type FormEvent } from 'react'
import { assetPath } from '../components/assetPath'
import { apiMutation } from '../data/auth'

export default function LoginPage({ onContinue }: { onContinue: () => void }) {
  const [signUp, setSignUp] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError('')
    setBusy(true)
    try {
      const response = await apiMutation(signUp ? 'auth/signup' : 'auth/login', { name: form.get('name'), email: form.get('email'), password: form.get('password') })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(!signUp && (response.status === 400 || response.status === 401) ? 'Incorrect email or password.' : result.error ?? 'Unable to continue.')
      onContinue()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  const switchMode = () => { setSignUp((current) => !current); setError('') }

  const inputClass = 'h-[52px] w-full rounded-[16px] border border-[#747476] bg-[#3b3b3d] px-[18px] text-base text-[#f5f5f5] outline-none placeholder:text-[#a1a1aa] focus:border-[#ff6b35]'

  return <main className="grid min-h-screen grid-cols-2 gap-8 bg-[#171719] p-8 max-md:grid-cols-1 max-md:p-5">
    <section className="relative min-h-[calc(100vh-64px)] overflow-hidden rounded-[20px] bg-[#222] bg-cover bg-center max-md:hidden" style={{ backgroundImage: `url("${assetPath('login abstarct.svg')}")` }}>
      <div className="absolute left-6 top-[18px] flex items-center gap-1 text-xl font-medium"><img className="h-[30px] w-[30px]" src={assetPath('logo.svg')} alt="" />Saha</div>
      <div className="absolute bottom-[46px] left-12 right-10">
        <p className="mb-9 mt-0 text-2xl font-semibold">A little more clarity in your day.</p>
        <h2 className="m-0 max-w-[470px] text-[36px] font-semibold leading-[1.4]">When time feels limited and tasks pile up, Saha helps you find what matters most and make time for it.</h2>
      </div>
    </section>

    <section className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 max-md:min-h-[calc(100vh-40px)]">
      <div className="w-full max-w-[490px]">
        <img className="mb-6 h-10 w-10" src={assetPath('logo.svg')} alt="Saha" />
        <h1 className="m-0 text-[36px] font-medium leading-[1.2]">{signUp ? 'Create your account' : 'Welcome to Saha'}</h1>
        <p className="mb-[34px] mt-3 text-base text-[#e4e4e4]">{signUp ? 'Create your own account to get started' : 'Sign in to your Saha account'}</p>
        <form key={signUp ? 'signup' : 'login'} onSubmit={submit} className="flex flex-col gap-5">
          {signUp && <label className="flex flex-col gap-2 text-xl">Name<input name="name" autoComplete="name" required maxLength={100} placeholder="Enter your name" className={inputClass} /></label>}
          <label className="flex flex-col gap-2 text-xl">Email<input name="email" type="email" autoComplete="email" required placeholder="Enter your email" className={inputClass} /></label>
          <label className="flex flex-col gap-2 text-xl">Password<input name="password" type="password" autoComplete={signUp ? 'new-password' : 'current-password'} required minLength={signUp ? 8 : undefined} maxLength={128} aria-invalid={Boolean(error)} aria-describedby={error ? 'auth-error' : undefined} placeholder="Enter your password" className={inputClass} /></label>
          {error && <p id="auth-error" role="alert" className="-mt-2 mb-0 text-sm text-[#ff7777]">{error}</p>}
          <button type="submit" disabled={busy} className="mt-8 h-[60px] rounded-[16px] bg-[#ff6b35] text-2xl font-medium text-black shadow-[0_0_28px_rgba(255,107,53,0.26)] transition-colors hover:bg-[#ff8052] disabled:opacity-60">{busy ? 'Please wait…' : signUp ? 'Create account' : 'Get Started'}</button>
        </form>
        {signUp ? <p className="mb-0 mt-8 text-center text-base text-[#a1a1aa]">Already have an account? <button type="button" onClick={switchMode} className="text-[#009dff]">Sign in</button></p> : <p className="mb-0 mt-8 text-center text-base text-[#a1a1aa]">Don’t have an account ? <button type="button" onClick={switchMode} className="text-[#009dff]">Sign up</button></p>}
      </div>
    </section>
  </main>
}
