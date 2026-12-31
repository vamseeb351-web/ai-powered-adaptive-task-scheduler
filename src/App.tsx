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
import FocusSessionModal from './components/FocusSessionModal'
import ConfirmDialog from './components/ConfirmDialog'
import { finishFocusSession, getActiveFocusSession, startFocusSession, type FocusSession } from './data/focus'

function AppShell() {
  const [path, setPath] = useState(window.location.pathname)
  const [auth, setAuth] = useState<'loading' | 'signedIn' | 'signedOut'>('loading')
  const [user, setUser] = useState<{ name: string; email: string } | null>(null)
  const [addTaskOpen, setAddTaskOpen] = useState(false)
  const [editing, setEditing] = useState<TaskItemData | null>(null)
  const [focusSession, setFocusSession] = useState<FocusSession | null>(null)
  const [focusPickerRequested, setFocusPickerRequested] = useState(false)
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false)
  const { addTask, updateTask } = useTasks()

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/auth/me', { signal: controller.signal }).then((response) => setAuth(response.ok ? 'signedIn' : 'signedOut')).catch(() => {
      if (!controller.signal.aborted) setAuth('signedOut')
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (auth !== 'signedIn') return
    const controller = new AbortController()
    void fetch('/api/auth/me', { credentials: 'same-origin', signal: controller.signal }).then(async (response) => {
      if (!response.ok) return
      const result = await response.json()
      setUser(result.user)
    }).catch(() => undefined)
    return () => controller.abort()
  }, [auth])

  useEffect(() => {
    if (auth !== 'signedIn') return
    const controller = new AbortController()
    void getActiveFocusSession().then((session) => { if (!controller.signal.aborted) setFocusSession(session) }).catch(() => undefined)
    return () => controller.abort()
  }, [auth])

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
    if (response.ok) { window.dispatchEvent(new Event('saha:signed-out')); setUser(null); setAuth('signedOut'); window.history.replaceState({}, '', '/login'); setPath('/login') }
    else throw new Error('Unable to log out. Please try again.')
  }
  const addTaskAction = () => { setEditing(null); setAddTaskOpen(true) }
  const saveTask = async (task: TaskInput) => { if (editing) await updateTask(editing.id, task); else await addTask(task) }
  const startFocus = async (task: TaskItemData, durationMinutes: number, mood: string) => { setFocusSession(await startFocusSession(task, durationMinutes, mood)) }
  const endFocus = async (status: 'completed' | 'cancelled') => {
    if (!focusSession) return
    await finishFocusSession(focusSession.id, status)
    setFocusSession(null)
  }
  const browseTasks = () => { setFocusPickerRequested(true); navigate('/tasks') }
  const showRecentActivity = () => {
    window.history.pushState({}, '', '/analytics#recent-activity')
    setPath('/analytics')
  }
  const editProfile = () => {
    navigate('/settings')
    window.setTimeout(() => document.getElementById('account-settings')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0)
  }
  const dashboard = path === '/' || path === '/index.html'

  if (auth === 'loading') return <div className="min-h-screen bg-[#171719]" />
  if (auth === 'signedOut') {
    if (path !== '/login') window.history.replaceState({}, '', '/login')
    return <LoginPage onContinue={() => { window.dispatchEvent(new Event('saha:signed-in')); setAuth('signedIn'); window.history.replaceState({}, '', '/'); setPath('/') }} />
  }
  if (path === '/login') {
    window.history.replaceState({}, '', '/')
    return <DashboardPage onAddTask={addTaskAction} onBrowseTasks={browseTasks} onStartFocus={startFocus} onSeeDetails={showRecentActivity} />
  }

  return <div className="min-h-screen bg-[#171719]"><Sidebar path={path} navigate={navigate} /><div className="ml-14 min-h-screen"><Topbar onLogout={() => setLogoutConfirmOpen(true)} user={user} onEditProfile={editProfile} />
    {dashboard ? <DashboardPage onAddTask={addTaskAction} onBrowseTasks={browseTasks} onStartFocus={startFocus} onSeeDetails={showRecentActivity} /> : path === '/tasks' ? <TasksPage onAddTask={addTaskAction} onEdit={(task) => { setEditing(task); setAddTaskOpen(true) }} onStartFocus={startFocus} openFocusPicker={focusPickerRequested} onFocusPickerConsumed={() => setFocusPickerRequested(false)} /> : path === '/analytics' ? <AnalyticsPage /> : <SettingsPage onLogout={logout} />}
  </div>{addTaskOpen && <AddTaskModal task={editing ?? undefined} onClose={() => { setAddTaskOpen(false); setEditing(null) }} onSave={saveTask} />}{focusSession && <FocusSessionModal session={focusSession} onFinish={() => endFocus('completed')} onCancel={() => endFocus('cancelled')} />}{logoutConfirmOpen && <ConfirmDialog message="Log out of Saha?" onCancel={() => setLogoutConfirmOpen(false)} onConfirm={logout} />}</div>
}

export default function App() {
  return <TasksProvider><AppShell /></TasksProvider>
}
