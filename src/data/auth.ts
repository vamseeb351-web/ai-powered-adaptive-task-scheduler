export async function authPost(path: string, body: Record<string, unknown> = {}) {
  const tokenResponse = await fetch('/api/auth/csrf', { credentials: 'same-origin' })
  if (!tokenResponse.ok) throw new Error('Unable to connect to the account service.')
  const { csrf } = await tokenResponse.json() as { csrf: string }
  return fetch(`/api/auth/${path}`, {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
    body: JSON.stringify(body),
  })
}
