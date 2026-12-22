import { useEffect, useState } from 'react'
import AddTaskModal from './components/AddTaskModal'
import Sidebar from './components/Sidebar'
import { TasksProvider, useTasks } from './components/TasksProvider'
import Topbar from './components/Topbar'
import DashboardPage from './pages/DashboardPage'
import TasksPage from './pages/TasksPage'
import AnalyticsPage from './pages/AnalyticsPage'
import SettingsPage from './pages/SettingsPage'
import LoginPage from './pages/LoginPage'
import { authPost } from './data/auth'

function AppShell() {
  const [path, setPath] = useState(window.location.pathname)
  const [auth, setAuth] = useState<'loading' | 'signedIn' | 'signedOut'>('loading')
  const [addTaskOpen, setAddTaskOpen] = useState(false)
  const { addTask } = useTasks()

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/auth/me', { signal: controller.signal }).then((response) => setAuth(response.ok ? 'signedIn' : 'signedOut')).catch(() => {
      if (!controller.signal.aborted) setAuth('signedOut')
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const navigate = (nextPath: string) => {
    window.history.pushState({}, '', nextPath)
    setPath(nextPath)
  }
  const logout = async () => {
    const response = await authPost('logout')
    if (response.ok) { setAuth('signedOut'); window.history.replaceState({}, '', '/login'); setPath('/login') }
  }
  const addTaskAction = () => setAddTaskOpen(true)
  const dashboard = path === '/' || path === '/index.html'

  if (auth === 'loading') return <div className="min-h-screen bg-[#171719]" />
  if (auth === 'signedOut') {
    if (path !== '/login') window.history.replaceState({}, '', '/login')
    return <LoginPage onContinue={() => { setAuth('signedIn'); window.history.replaceState({}, '', '/'); setPath('/') }} />
  }
  if (path === '/login') {
    window.history.replaceState({}, '', '/')
    return <DashboardPage onAddTask={addTaskAction} />
  }

  return <div className="min-h-screen bg-[#171719]"><Sidebar path={path} navigate={navigate} /><div className="ml-14 min-h-screen"><Topbar onLogout={logout} />
    {dashboard ? <DashboardPage onAddTask={addTaskAction} /> : path === '/tasks' ? <TasksPage onAddTask={addTaskAction} /> : path === '/analytics' ? <AnalyticsPage /> : <SettingsPage />}
  </div>{addTaskOpen && <AddTaskModal onClose={() => setAddTaskOpen(false)} onSave={addTask} />}</div>
}

export default function App() {
  return <TasksProvider><AppShell /></TasksProvider>
}
