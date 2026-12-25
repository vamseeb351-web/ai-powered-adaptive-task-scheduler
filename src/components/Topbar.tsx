import { useState } from 'react'
import { assetPath } from './assetPath'

export default function Topbar({ onLogout }: { onLogout: () => void }) {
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
        <button className="h-9 w-9 rounded-full border border-[#555] bg-[#dedede] font-bold text-[#222]" aria-label="Profile" aria-expanded={profileOpen} onClick={() => setProfileOpen(!profileOpen)}>V</button>
        {profileOpen && <button className="absolute right-0 top-11 whitespace-nowrap rounded-lg border border-[#444] bg-[#29292b] px-4 py-2 text-sm" onClick={() => { onLogout(); setProfileOpen(false) }}>Sign out</button>}
      </div>
    </div>
  </header>
}
