import { useState } from 'react'
import { assetPath } from './assetPath'

type TopbarProps = { onLogout: () => void; onEditProfile: () => void; user: { name: string; email: string } | null }

export default function Topbar({ onLogout, onEditProfile, user }: TopbarProps) {
  const [profileOpen, setProfileOpen] = useState(false)
  return <header className="fixed left-14 right-0 top-0 z-10 flex h-[61px] items-center justify-end border-b border-[#252527] bg-[rgb(13_13_15_/_72%)] px-[30px] backdrop-blur-[15.5px]">
    <div className="flex items-center gap-[14px]">
      <label className="flex h-[37px] w-[232px] items-center gap-[10px] rounded-full border border-[#28282a] bg-[#353537] px-4">
        <span aria-hidden="true" className="search-icon" />
        <input className="w-full border-0 bg-transparent text-sm text-[#f4f4f4] outline-none placeholder:text-[#ddd]" aria-label="Search" placeholder="Search..." />
      </label>
      <button className="grid h-9 w-9 place-items-center rounded-full border border-[#363639] bg-[#29292b]" aria-label="Notifications">
        <img className="h-[17px] w-[17px]" src={assetPath('notifications.svg')} alt="" />
      </button>
      <div className="relative" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setProfileOpen(false) }}>
        <button className="grid h-9 w-9 place-items-center rounded-full border border-[#555] bg-[#dedede] text-sm font-semibold text-[#222]" aria-label="Profile" aria-expanded={profileOpen} onClick={() => setProfileOpen(!profileOpen)}>
          {user?.name?.trim().charAt(0).toUpperCase() || 'V'}
        </button>
        {profileOpen && <section aria-label="Profile menu" className="absolute right-0 top-11 z-30 w-[282px] rounded-[24px] border border-[#444447] bg-[#222224] px-7 pb-6 pt-7 shadow-[0_18px_45px_rgba(0,0,0,0.4)]">
          <div className="flex items-center justify-between text-xs text-[#f1f1f1]">
            <span>Currently in</span>
            <button aria-label="Close profile menu" className="grid h-5 w-5 place-items-center text-base text-[#eee]" onClick={() => setProfileOpen(false)}>×</button>
          </div>
          <div className="mt-6 flex items-center gap-4">
            <span aria-hidden="true" className="grid h-[76px] w-[76px] shrink-0 place-items-center rounded-full border border-[#555] bg-[#dedede] text-[30px] font-semibold text-[#222]">
              {user?.name?.trim().charAt(0).toUpperCase() || 'V'}
            </span>
            <div className="min-w-0">
              <p className="m-0 truncate text-[22px] leading-tight text-[#f2f2f2]">{user?.name || 'Saha user'}</p>
              <p className="mb-0 mt-2 truncate text-xs text-[#c7c7c9]">{user?.email || ''}</p>
            </div>
          </div>
          <div className="mt-7 grid gap-3">
            <button className="h-[34px] rounded-full bg-[#ff6b35] text-sm font-medium text-black transition hover:bg-[#ff8052]" onClick={() => { onEditProfile(); setProfileOpen(false) }}>Edit Profile</button>
            <button className="h-[34px] rounded-full bg-[#39393b] text-sm text-[#f1f1f1] transition hover:bg-[#454547]" onClick={() => { onLogout(); setProfileOpen(false) }}>Log out</button>
          </div>
        </section>}
      </div>
    </div>
  </header>
}
