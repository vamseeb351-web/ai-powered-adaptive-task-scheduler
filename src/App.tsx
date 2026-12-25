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
import { apiMutation } from './data/auth'
import type { TaskItemData, TaskInput } from './data/tasks'

function AppShell() {
  const [path, setPath] = useState(window.location.pathname)
  const [auth, setAuth] = useState<'loading' | 'signedIn' | 'signedOut'>('loading')
  const [addTaskOpen, setAddTaskOpen] = useState(false)
  const [editing, setEditing] = useState<TaskItemData | null>(null)
  const { addTask, updateTask } = useTasks()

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
    const response = await apiMutation('auth/logout')
    if (response.ok) { window.dispatchEvent(new Event('saha:signed-out')); setAuth('signedOut'); window.history.replaceState({}, '', '/login'); setPath('/login') }
  }
  const addTaskAction = () => { setEditing(null); setAddTaskOpen(true) }
  const saveTask = async (task: TaskInput) => { if (editing) await updateTask(editing.id, task); else await addTask(task) }
  const dashboard = path === '/' || path === '/index.html'

  if (auth === 'loading') return <div className="min-h-screen bg-[#171719]" />
  if (auth === 'signedOut') {
    if (path !== '/login') window.history.replaceState({}, '', '/login')
    return <LoginPage onContinue={() => { window.dispatchEvent(new Event('saha:signed-in')); setAuth('signedIn'); window.history.replaceState({}, '', '/'); setPath('/') }} />
  }
  if (path === '/login') {
    window.history.replaceState({}, '', '/')
    return <DashboardPage onAddTask={addTaskAction} />
  }

  return <div className="min-h-screen bg-[#171719]"><Sidebar path={path} navigate={navigate} /><div className="ml-14 min-h-screen"><Topbar onLogout={logout} />
    {dashboard ? <DashboardPage onAddTask={addTaskAction} /> : path === '/tasks' ? <TasksPage onAddTask={addTaskAction} onEdit={(task) => { setEditing(task); setAddTaskOpen(true) }} /> : path === '/analytics' ? <AnalyticsPage /> : <SettingsPage />}
  </div>{addTaskOpen && <AddTaskModal task={editing ?? undefined} onClose={() => { setAddTaskOpen(false); setEditing(null) }} onSave={saveTask} />}</div>
}

export default function App() {
  return <TasksProvider><AppShell /></TasksProvider>
}
