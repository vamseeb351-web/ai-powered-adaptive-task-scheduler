export async function apiMutation(path: string, body: object = {}, method = 'POST') {
  const tokenResponse = await fetch('/api/auth/csrf', { credentials: 'same-origin' })
  if (!tokenResponse.ok) throw new Error('Unable to connect to the account service.')
  const { csrf } = await tokenResponse.json() as { csrf: string }
  return fetch(`/api/${path}`, {
    method, credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf, 'X-Time-Zone': Intl.DateTimeFormat().resolvedOptions().timeZone },
    body: JSON.stringify(body),
  })
}
