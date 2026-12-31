import type { TaskItemData } from './tasks'
import { apiMutation } from './auth'

export type FocusSession = { id: string; taskId: string; taskTitle: string; durationMinutes: number; mood: string; startedAt: string; endsAt: string; status: 'active' | 'completed' | 'cancelled' }

async function readResponse<T>(response: Response): Promise<T> {
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Unable to start a focus session.')
  return result as T
}

export async function recommendTasks(mood: string, durationMinutes: number): Promise<TaskItemData[]> {
  const query = new URLSearchParams({ mood, duration: String(durationMinutes) })
  const result = await readResponse<{ recommendations: TaskItemData[] }>(await fetch(`/api/recommendations?${query}`, { credentials: 'same-origin' }))
  return result.recommendations
}

export async function getActiveFocusSession(): Promise<FocusSession | null> {
  const result = await readResponse<{ session: FocusSession | null }>(await fetch('/api/focus-sessions/active', { credentials: 'same-origin' }))
  return result.session
}

export async function startFocusSession(task: TaskItemData, durationMinutes: number, mood: string): Promise<FocusSession> {
  const result = await readResponse<{ session: FocusSession }>(await apiMutation('focus-sessions', { taskId: task.id, durationMinutes, mood }))
  return result.session
}

export async function finishFocusSession(id: string, status: 'completed' | 'cancelled'): Promise<FocusSession> {
  const result = await readResponse<{ session: FocusSession }>(await apiMutation(`focus-sessions/${id}`, { status }, 'PATCH'))
  return result.session
}
