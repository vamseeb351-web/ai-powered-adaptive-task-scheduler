import { assetPath } from './assetPath'

const navigation = [
  { label: 'Dashboard', path: '/', icon: 'Dashboard.svg' },
  { label: 'Tasks', path: '/tasks', icon: 'Task.svg' },
  { label: 'Analytics', path: '/analytics', icon: 'Analytics.svg' },
  { label: 'Settings', path: '/settings', icon: 'Settings.svg' },
]

export default function Sidebar({ path, navigate }: { path: string; navigate: (path: string) => void }) {
  return <aside className="fixed inset-y-0 left-0 z-20 flex w-14 flex-col items-center border-r border-[#242426] bg-[#09090a]">
    <button className="grid h-[60px] w-[55px] place-items-center border-0 bg-[#0b0b0c]" aria-label="Smart Scheduler home" onClick={() => navigate('/')}>
      <img className="h-10 w-10" src={assetPath('logo.svg')} alt="" />
    </button>
    <nav className="mt-[42px] flex flex-col gap-[21px]" aria-label="Main navigation">
      {navigation.map((item) => <button key={item.path} className={`grid h-10 w-10 place-items-center rounded-full border p-[10px] transition-shadow ${path === item.path ? 'border-[rgb(242_242_242_/_30%)] bg-[#414144] shadow-[0_0_13px_rgba(220,220,220,0.55)]' : 'border-[#39393c] bg-[#252527]'}`} aria-label={item.label} title={item.label} onClick={() => navigate(item.path)}>
        <img className="h-5 w-5 object-contain" src={assetPath(item.icon)} alt="" />
      </button>)}
    </nav>
  </aside>
}
