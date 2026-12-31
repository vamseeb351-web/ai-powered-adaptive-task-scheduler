import express from 'express'
import session from 'express-session'
import connectPgSimple from 'connect-pg-simple'
import pg from 'pg'
import bcrypt from 'bcrypt'
import { randomBytes, createHash } from 'node:crypto'
import { createServer } from 'node:http'

const production = process.env.NODE_ENV === 'production'
const sessionMs = 7 * 24 * 60 * 60 * 1000
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const publicUser = ({ id, name, email }) => ({ id, name, email })

export function createAuthServer() {
  const secret = process.env.SESSION_SECRET
  if (!process.env.DATABASE_URL || !secret || secret.length < 32) throw new Error('Set DATABASE_URL and a SESSION_SECRET of at least 32 characters in .env.')
  const origin = process.env.APP_ORIGIN || 'http://localhost:5173'
  if (production && !origin.startsWith('https://')) throw new Error('APP_ORIGIN must use HTTPS in production.')
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
  const PgStore = connectPgSimple(session)
  const app = express()
  app.disable('x-powered-by')
  if (production && process.env.TRUST_PROXY === '1') app.set('trust proxy', 1)
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); res.set('X-Content-Type-Options', 'nosniff'); next() })
  app.use('/api', express.json({ limit: '8kb' }))
  app.use('/api', session({
    name: production ? '__Host-saha' : 'saha.sid', secret, resave: false, saveUninitialized: false,
    store: new PgStore({ pool, tableName: 'session', createTableIfMissing: true }),
    cookie: { httpOnly: true, secure: production, sameSite: 'lax', path: '/', maxAge: sessionMs },
  }))
  // Require the browser's origin and a session-bound token for every mutation.
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next()
    if (req.get('origin') !== origin || !req.is('application/json') || !req.session.csrf || req.get('x-csrf-token') !== req.session.csrf) return res.status(403).json({ error: 'Invalid request. Refresh and try again.' })
    next()
  })
  app.get('/api/auth/csrf', (req, res) => {
    req.session.csrf ??= randomBytes(32).toString('hex')
    res.json({ csrf: req.session.csrf })
  })
  app.get('/api/auth/me', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not signed in.' })
    const { rows } = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [req.session.userId])
    return rows[0] ? res.json({ user: publicUser(rows[0]) }) : res.status(401).json({ error: 'Not signed in.' })
  })
  app.patch('/api/auth/profile', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Please sign in.' })
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    if (!name || name.length > 100 || !emailPattern.test(email) || email.length > 254) return res.status(400).json({ error: 'Enter a valid name and email address.' })
    try {
      const { rows: existing } = await pool.query('SELECT email, password_hash FROM users WHERE id = $1', [req.session.userId])
      if (!existing[0]) return res.status(401).json({ error: 'Please sign in.' })
      if (email !== existing[0].email) {
        const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : ''
        if (!currentPassword || !await bcrypt.compare(currentPassword, existing[0].password_hash)) return res.status(400).json({ error: 'Enter your correct Saha password to change email.' })
      }
      const { rows } = await pool.query('UPDATE users SET name = $2, email = $3 WHERE id = $1 RETURNING id, name, email', [req.session.userId, name, email])
      return rows[0] ? res.json({ user: publicUser(rows[0]) }) : res.status(401).json({ error: 'Please sign in.' })
    } catch (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' })
      throw error
    }
  })
  app.post('/api/auth/change-email', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Please sign in.' })
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : ''
    if (!emailPattern.test(email) || email.length > 254 || !name || name.length > 100) return res.status(400).json({ error: 'Enter a valid name and email address.' })
    if (!currentPassword) return res.status(400).json({ error: 'Enter your current Saha password to change email.' })
    try {
      const { rows: existing } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.session.userId])
      if (!existing[0]) return res.status(401).json({ error: 'Please sign in.' })
      if (!await bcrypt.compare(currentPassword, existing[0].password_hash)) return res.status(400).json({ error: 'Incorrect Saha password. Email was not changed.' })
      const { rows } = await pool.query('UPDATE users SET name = $2, email = $3 WHERE id = $1 RETURNING id, name, email', [req.session.userId, name, email])
      return res.json({ user: publicUser(rows[0]) })
    } catch (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' })
      throw error
    }
  })
  app.post('/api/auth/password', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Please sign in.' })
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : ''
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : ''
    if (!currentPassword || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72) return res.status(400).json({ error: 'Use a new password of at least 8 characters (maximum 72 bytes).' })
    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.session.userId])
    if (!rows[0] || !await bcrypt.compare(currentPassword, rows[0].password_hash)) return res.status(400).json({ error: 'Current password is incorrect.' })
    await pool.query('UPDATE users SET password_hash = $2 WHERE id = $1', [req.session.userId, await bcrypt.hash(newPassword, 12)])
    return res.json({ ok: true })
  })
  app.delete('/api/auth/account', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Please sign in.' })
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.session.userId])
    if (!rows[0] || !password || !await bcrypt.compare(password, rows[0].password_hash)) return res.status(400).json({ error: 'Password is incorrect.' })
    const userId = String(req.session.userId)
    await pool.query(`DELETE FROM "session" WHERE sess->>'userId' = $1`, [userId])
    await pool.query('DELETE FROM users WHERE id = $1', [userId])
    req.session.destroy((error) => {
      if (error) return res.status(500).json({ error: 'Account deleted, but the session could not be cleared.' })
      res.clearCookie(production ? '__Host-saha' : 'saha.sid', { httpOnly: true, secure: production, sameSite: 'lax', path: '/' })
      return res.json({ ok: true })
    })
  })
  const limits = new Map()
  app.use(['/api/auth/login', '/api/auth/signup'], (req, res, next) => {
    if (req.method !== 'POST') return next()
    const key = req.ip, now = Date.now()
    for (const [ip, entry] of limits) if (entry.until <= now) limits.delete(ip)
    const entry = limits.get(key) ?? { count: 0, until: now + 60000 }
    limits.set(key, entry)
    if (++entry.count > 20) return res.status(429).json({ error: 'Too many attempts. Try again in a minute.' })
    next()
  })
  const establish = (req, res, user, status = 200) => {
    req.session.regenerate((error) => {
      if (error) return res.status(500).json({ error: 'Unable to start session.' })
      req.session.userId = user.id
      req.session.csrf = randomBytes(32).toString('hex')
      req.session.save((saveError) => saveError ? res.status(500).json({ error: 'Unable to save session.' }) : res.status(status).json({ user: publicUser(user), csrf: req.session.csrf }))
    })
  }
  app.post('/api/auth/signup', async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    // bcrypt accepts at most 72 bytes; reject longer passwords rather than truncating.
    if (!name || name.length > 100 || !emailPattern.test(email) || email.length > 254 || password.length < 8 || Buffer.byteLength(password) > 72) return res.status(400).json({ error: 'Enter a name, valid email and password of at least 8 characters (maximum 72 bytes).' })
    const passwordHash = await bcrypt.hash(password, 12)
    try {
      const { rows } = await pool.query('INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email', [name, email, passwordHash])
      return establish(req, res, rows[0], 201)
    } catch (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' })
      throw error
    }
  })
  const dummyHash = bcrypt.hashSync(randomBytes(32).toString('hex'), 12)
  app.post('/api/auth/login', async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    if (!emailPattern.test(email) || email.length > 254 || !password || Buffer.byteLength(password) > 72) return res.status(401).json({ error: 'Incorrect email or password.' })
    const { rows } = await pool.query('SELECT id, name, email, password_hash FROM users WHERE email = $1', [email])
    const user = rows[0]
    const valid = await bcrypt.compare(password, user?.password_hash ?? dummyHash)
    if (!user || !valid) return res.status(401).json({ error: 'Incorrect email or password.' })
    return establish(req, res, user)
  })
  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy((error) => {
      if (error) return res.status(500).json({ error: 'Unable to sign out.' })
      res.clearCookie(production ? '__Host-saha' : 'saha.sid', { httpOnly: true, secure: production, sameSite: 'lax', path: '/' })
      res.json({ ok: true })
    })
  })
  app.post('/api/auth/forgot-password', async (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
    if (!emailPattern.test(email) || email.length > 254) return res.status(400).json({ error: 'Enter a valid email address.' })
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) return res.status(503).json({ error: 'Password recovery is temporarily unavailable.' })
    const { rows } = await pool.query('SELECT id FROM users WHERE email = $1', [email])
    if (rows[0]) {
      const token = randomBytes(32).toString('hex')
      const tokenHash = createHash('sha256').update(token).digest('hex')
      await pool.query('INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, now() + interval \'1 hour\')', [rows[0].id, tokenHash])
      const link = new URL('/login', origin)
      link.searchParams.set('reset', token)
      const sent = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from: process.env.MAIL_FROM || 'Saha <onboarding@resend.dev>', to: [email], subject: 'Reset your Saha password', text: `Use this one-time link to reset your Saha password (expires in one hour): ${link.toString()}\n\nIf you did not request this, you can ignore this email.` }) })
      if (!sent.ok) { await pool.query('DELETE FROM password_reset_tokens WHERE token_hash = $1', [tokenHash]); return res.status(503).json({ error: 'Password recovery is temporarily unavailable.' }) }
    }
    return res.json({ message: 'If an account exists for that email, a reset link has been sent.' })
  })
  app.post('/api/auth/reset-password', async (req, res) => {
    const token = typeof req.body?.token === 'string' ? req.body.token : ''
    const password = typeof req.body?.password === 'string' ? req.body.password : ''
    if (!/^[a-f0-9]{64}$/.test(token) || password.length < 8 || Buffer.byteLength(password) > 72) return res.status(400).json({ error: 'The reset link is invalid or expired.' })
    const tokenHash = createHash('sha256').update(token).digest('hex')
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const { rows } = await client.query('SELECT user_id FROM password_reset_tokens WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now() FOR UPDATE', [tokenHash])
      if (!rows[0]) { await client.query('ROLLBACK'); return res.status(400).json({ error: 'The reset link is invalid or expired.' }) }
      const userId = rows[0].user_id
      await client.query('UPDATE users SET password_hash = $2 WHERE id = $1', [userId, await bcrypt.hash(password, 12)])
      await client.query('UPDATE password_reset_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [userId])
      await client.query('DELETE FROM "session" WHERE sess->>\'userId\' = $1', [String(userId)])
      await client.query('COMMIT')
      return res.json({ ok: true })
    } catch (error) { await client.query('ROLLBACK'); throw error } finally { client.release() }
  })
  app.use('/api/tasks', (req, res, next) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Please sign in.' })
    next()
  })
  const taskColumns = 'id, title, description, priority, category, deadline, start_time, end_time, completed, created_at, completed_at'
  const taskData = (row) => ({ id: String(row.id), title: row.title, description: row.description, priority: row.priority ?? undefined,
    category: row.category, deadline: row.deadline ? (row.deadline instanceof Date ? `${row.deadline.getFullYear()}-${String(row.deadline.getMonth()+1).padStart(2,'0')}-${String(row.deadline.getDate()).padStart(2,'0')}` : row.deadline) : undefined, startTime: row.start_time ?? undefined, endTime: row.end_time ?? undefined,
    completed: row.completed, createdAt: row.created_at, completedAt: row.completed_at })
  const requestZone = (req) => {
    const zone = req.get('x-time-zone') || 'UTC'
    try { new Intl.DateTimeFormat('en', { timeZone: zone }).format(); return zone } catch { return 'UTC' }
  }
  const taskProjection = taskColumns.split(', ').map((c) => c === 'completed' ? "CASE WHEN category = 'Routines' THEN EXISTS (SELECT 1 FROM routine_completions rc WHERE rc.task_id = tasks.id AND rc.day = (now() AT TIME ZONE $2)::date) ELSE completed END AS completed" : c === 'completed_at' ? "CASE WHEN category = 'Routines' THEN (SELECT rc.completed_at FROM routine_completions rc WHERE rc.task_id = tasks.id AND rc.day = (now() AT TIME ZONE $2)::date) ELSE completed_at END AS completed_at" : c).join(', ')
  const analyticsTaskProjection = taskProjection.replaceAll('$2', '$3')
  const validateTask = (body) => {
    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    const description = typeof body?.description === 'string' ? body.description.trim() : ''
    const priority = body?.priority, category = body?.category
    const deadline = body?.deadline || null, start = body?.startTime || null, end = body?.endTime || null
    if (!title || title.length > 200 || description.length > 5000 || !['Easy', 'Medium', 'Hard'].includes(priority) || !['General Tasks', 'Upcoming Deadlines', 'Routines'].includes(category)) return null
    if (category === 'Upcoming Deadlines' && (typeof deadline !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(deadline) || !Number.isFinite(Date.parse(deadline)) || new Date(deadline).toISOString().slice(0, 10) !== deadline)) return null
    if (category === 'Routines' && (![start, end].every((v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)) || start === end)) return null
    return [title, description, priority, category, category === 'Upcoming Deadlines' ? deadline : null, category === 'Routines' ? start : null, category === 'Routines' ? end : null]
  }
  app.get('/api/tasks', async (req, res) => {
    const { rows } = await pool.query(`SELECT ${taskProjection} FROM tasks WHERE user_id = $1 ORDER BY created_at DESC, id DESC`, [req.session.userId, requestZone(req)])
    res.json({ tasks: rows.map(taskData) })
  })
  app.post('/api/tasks', async (req, res) => {
    const values = validateTask(req.body)
    if (!values) return res.status(400).json({ error: 'Enter a valid task and schedule.' })
    const { rows } = await pool.query(`INSERT INTO tasks (user_id, title, description, priority, category, deadline, start_time, end_time) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING ${taskColumns}`, [req.session.userId, ...values])
    res.status(201).json({ task: taskData(rows[0]) })
  })
  app.patch('/api/tasks/:id', async (req, res) => {
    if (!/^\d+$/.test(req.params.id)) return res.status(404).json({ error: 'Task not found.' })
    let result
    if (typeof req.body?.completed === 'boolean') {
      const { rows: owned } = await pool.query('SELECT category FROM tasks WHERE id = $1 AND user_id = $2', [req.params.id, req.session.userId])
      if (!owned[0]) return res.status(404).json({ error: 'Task not found.' })
      if (owned[0].category === 'Routines') {
        const zone = requestZone(req)
        if (req.body.completed) await pool.query('INSERT INTO routine_completions (task_id, day) VALUES ($1, (now() AT TIME ZONE $2)::date) ON CONFLICT DO NOTHING', [req.params.id, zone])
        else await pool.query('DELETE FROM routine_completions WHERE task_id = $1 AND day = (now() AT TIME ZONE $2)::date', [req.params.id, zone])
        const { rows } = await pool.query(`SELECT ${taskColumns} FROM tasks WHERE id = $1 AND user_id = $2`, [req.params.id, req.session.userId])
        if (!rows[0]) return res.status(404).json({ error: 'Task not found.' })
        return res.json({ task: taskData({ ...rows[0], completed: req.body.completed, completed_at: req.body.completed ? new Date() : null }) })
      }
      result = await pool.query(`UPDATE tasks SET completed = $3, completed_at = CASE WHEN $3 THEN now() ELSE NULL END WHERE id = $1 AND user_id = $2 RETURNING ${taskColumns}`, [req.params.id, req.session.userId, req.body.completed])
    } else {
      const values = validateTask(req.body)
      if (!values) return res.status(400).json({ error: 'Enter a valid task and schedule.' })
      result = await pool.query(`UPDATE tasks SET title=$3, description=$4, priority=$5, category=$6, deadline=$7, start_time=$8, end_time=$9 WHERE id=$1 AND user_id=$2 RETURNING ${taskColumns}`, [req.params.id, req.session.userId, ...values])
    }
    if (!result.rows[0]) return res.status(404).json({ error: 'Task not found.' })
    const { rows } = await pool.query(`SELECT ${taskProjection} FROM tasks WHERE user_id = $1 AND id = $3`, [req.session.userId, requestZone(req), req.params.id])
    return res.json({ task: taskData(rows[0]) })
  })
  app.delete('/api/tasks/:id', async (req, res) => {
    if (!/^\d+$/.test(req.params.id)) return res.status(404).json({ error: 'Task not found.' })
    const result = await pool.query('DELETE FROM tasks WHERE id = $1 AND user_id = $2', [req.params.id, req.session.userId])
    return result.rowCount ? res.json({ ok: true }) : res.status(404).json({ error: 'Task not found.' })
  })
  app.use('/api/settings', (req, res, next) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Please sign in.' })
    next()
  })
  const settingsData = (row) => ({ defaultTaskDuration: row.default_task_duration, dailyProductivityGoal: row.daily_productivity_goal,
    defaultMood: row.default_mood ?? '', deadlineReminders: row.deadline_reminders, routineReminders: row.routine_reminders,
    aiInsights: row.ai_insights, personalizeFromHistory: row.personalize_from_history })
  app.get('/api/settings', async (req, res) => {
    const { rows: users } = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [req.session.userId])
    if (!users[0]) return res.status(401).json({ error: 'Please sign in.' })
    const { rows } = await pool.query('INSERT INTO user_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id RETURNING *', [req.session.userId])
    return res.json({ user: publicUser(users[0]), preferences: settingsData(rows[0]) })
  })
  app.patch('/api/settings', async (req, res) => {
    const body = req.body ?? {}
    const duration = Number(body.defaultTaskDuration), dailyGoal = Number(body.dailyProductivityGoal)
    const mood = body.defaultMood === '' || body.defaultMood == null ? null : body.defaultMood
    const moods = ['', 'Motivated', 'Focused', 'Low Energy', 'Relaxed']
    if (!Number.isInteger(duration) || duration < 5 || duration > 240 || !Number.isInteger(dailyGoal) || dailyGoal < 1 || dailyGoal > 100 || !moods.includes(mood ?? '') || ![body.deadlineReminders, body.routineReminders, body.aiInsights, body.personalizeFromHistory].every((value) => typeof value === 'boolean')) return res.status(400).json({ error: 'Check the settings values and try again.' })
    const { rows } = await pool.query(`INSERT INTO user_settings (user_id, default_task_duration, daily_productivity_goal, default_mood, deadline_reminders, routine_reminders, ai_insights, personalize_from_history)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (user_id) DO UPDATE SET default_task_duration=EXCLUDED.default_task_duration, daily_productivity_goal=EXCLUDED.daily_productivity_goal, default_mood=EXCLUDED.default_mood, deadline_reminders=EXCLUDED.deadline_reminders, routine_reminders=EXCLUDED.routine_reminders, ai_insights=EXCLUDED.ai_insights, personalize_from_history=EXCLUDED.personalize_from_history RETURNING *`,
    [req.session.userId, duration, dailyGoal, mood, body.deadlineReminders, body.routineReminders, body.aiInsights, body.personalizeFromHistory])
    return res.json({ preferences: settingsData(rows[0]) })
  })
  app.post('/api/settings/reset-ai-data', async (req, res) => {
    await pool.query('INSERT INTO user_settings (user_id) VALUES ($1) ON CONFLICT (user_id) DO UPDATE SET ai_learning_data = $2::jsonb', [req.session.userId, '{}'])
    return res.json({ ok: true })
  })
  app.get('/api/recommendations', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Please sign in.' })
    const allowedMoods = ['Motivated', 'Focused', 'Low Energy', 'Relaxed']
    const mood = allowedMoods.includes(req.query.mood) ? req.query.mood : ''
    const duration = Math.max(5, Math.min(240, Number(req.query.duration) || 25))
    const zone = requestZone(req)
    const { rows } = await pool.query(`SELECT ${taskProjection} FROM tasks WHERE user_id = $1 AND NOT (
      CASE WHEN category = 'Routines' THEN EXISTS (SELECT 1 FROM routine_completions rc WHERE rc.task_id = tasks.id AND rc.day = (now() AT TIME ZONE $2)::date) ELSE completed END
      )`, [req.session.userId, zone])
    const durationOf = (task) => {
      if (!task.start_time || !task.end_time) return 0
      const toMinutes = (value) => { const [hours, minutes] = String(value).slice(0, 5).split(':').map(Number); return hours * 60 + minutes }
      return (toMinutes(task.end_time) - toMinutes(task.start_time) + 1440) % 1440
    }
    const scored = rows.map((row) => {
      const task = taskData(row)
      let score = 0
      if (mood === 'Low Energy' || mood === 'Relaxed') score += row.priority === 'Easy' ? 6 : row.priority === 'Medium' ? 2 : -2
      if (mood === 'Focused') score += row.priority === 'Hard' ? 5 : row.priority === 'Medium' ? 3 : 0
      if (mood === 'Motivated') score += row.priority === 'Hard' ? 5 : row.priority === 'Medium' ? 2 : 0
      if (task.deadline) {
        const daysLeft = (Date.parse(`${task.deadline.slice(0, 10)}T00:00:00Z`) - Date.now()) / 86400000
        score += daysLeft <= 1 ? 8 : daysLeft <= 3 ? 5 : daysLeft <= 7 ? 2 : 0
      }
      const taskDuration = durationOf(row)
      if (taskDuration) score += Math.max(-3, 4 - Math.abs(taskDuration - duration) / 15)
      const ageDays = Math.max(0, (Date.now() - new Date(row.created_at).getTime()) / 86400000)
      score += Math.min(2, ageDays / 7)
      return { task, score, createdAt: new Date(row.created_at).getTime() }
    }).sort((a, b) => b.score - a.score || b.createdAt - a.createdAt)
    return res.json({ recommendations: scored.slice(0, 2).map(({ task }) => task) })
  })
  app.use('/api/focus-sessions', (req, res, next) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Please sign in.' })
    next()
  })
  const focusSessionData = (row) => ({ id: String(row.id), taskId: String(row.task_id), taskTitle: row.task_title,
    durationMinutes: row.duration_minutes, mood: row.mood ?? '', startedAt: row.started_at, endsAt: row.ends_at, status: row.status })
  app.get('/api/focus-sessions/active', async (req, res) => {
    const { rows } = await pool.query(`SELECT fs.*, t.title AS task_title FROM focus_sessions fs JOIN tasks t ON t.id = fs.task_id WHERE fs.user_id = $1 AND fs.status = 'active' ORDER BY fs.started_at DESC LIMIT 1`, [req.session.userId])
    if (!rows[0]) return res.json({ session: null })
    if (new Date(rows[0].ends_at).getTime() <= Date.now()) {
      await pool.query("UPDATE focus_sessions SET status = 'completed', ended_at = ends_at WHERE id = $1 AND status = 'active'", [rows[0].id])
      return res.json({ session: null })
    }
    return res.json({ session: focusSessionData(rows[0]) })
  })
  app.post('/api/focus-sessions', async (req, res) => {
    const taskId = typeof req.body?.taskId === 'string' ? req.body.taskId : ''
    const durationMinutes = Number(req.body?.durationMinutes)
    const mood = typeof req.body?.mood === 'string' && ['Motivated', 'Focused', 'Low Energy', 'Relaxed'].includes(req.body.mood) ? req.body.mood : null
    if (!/^\d+$/.test(taskId) || !Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 240) return res.status(400).json({ error: 'Choose a task and a session length from 5 to 240 minutes.' })
    const zone = requestZone(req)
    const { rows: tasksForSession } = await pool.query(`SELECT id FROM tasks WHERE id = $1 AND user_id = $2 AND NOT (
      CASE WHEN category = 'Routines' THEN EXISTS (SELECT 1 FROM routine_completions rc WHERE rc.task_id = tasks.id AND rc.day = (now() AT TIME ZONE $3)::date) ELSE completed END
      )`, [taskId, req.session.userId, zone])
    if (!tasksForSession[0]) return res.status(404).json({ error: 'Choose an active task to start a focus session.' })
    try {
      const { rows } = await pool.query(`INSERT INTO focus_sessions (user_id, task_id, duration_minutes, mood, ends_at)
        VALUES ($1,$2,$3,$4,now() + ($3 * interval '1 minute')) RETURNING *`, [req.session.userId, taskId, durationMinutes, mood])
      return res.status(201).json({ session: focusSessionData({ ...rows[0], task_title: (await pool.query('SELECT title FROM tasks WHERE id = $1', [taskId])).rows[0].title }) })
    } catch (error) {
      if (error.code === '23505') return res.status(409).json({ error: 'A focus session is already running.' })
      throw error
    }
  })
  app.patch('/api/focus-sessions/:id', async (req, res) => {
    if (!/^\d+$/.test(req.params.id) || !['completed', 'cancelled'].includes(req.body?.status)) return res.status(400).json({ error: 'Unable to update this focus session.' })
    const { rows } = await pool.query(`UPDATE focus_sessions SET status = $3, ended_at = now() WHERE id = $1 AND user_id = $2 AND status = 'active' RETURNING *`, [req.params.id, req.session.userId, req.body.status])
    if (!rows[0]) return res.status(404).json({ error: 'Active focus session not found.' })
    const { rows: taskRows } = await pool.query('SELECT title FROM tasks WHERE id = $1', [rows[0].task_id])
    return res.json({ session: focusSessionData({ ...rows[0], task_title: taskRows[0]?.title ?? 'Task' }) })
  })
  app.get('/api/analytics', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Please sign in.' })
    const rangeDays = Number(req.query.range)
    if (![7, 15, 30].includes(rangeDays)) return res.status(400).json({ error: 'Choose a 7, 15 or 30 day range.' })
    const zone = requestZone(req)
    const todayResult = await pool.query('SELECT (now() AT TIME ZONE $1)::date::text AS today', [zone])
    const today = todayResult.rows[0].today
    const rangeStart = await pool.query('SELECT (($1::date - ($2::int - 1)))::text AS start_day', [today, rangeDays])
    const startDay = rangeStart.rows[0].start_day
    const [summaryResult, trendResult, recentResult, streakResult] = await Promise.all([
      pool.query(`SELECT count(*)::int AS total,
        count(*) FILTER (WHERE CASE WHEN category = 'Routines' THEN EXISTS (SELECT 1 FROM routine_completions rc WHERE rc.task_id = tasks.id AND rc.day = $2::date) ELSE completed END)::int AS completed,
        count(*) FILTER (WHERE CASE WHEN category = 'Routines' THEN EXISTS (SELECT 1 FROM routine_completions rc WHERE rc.task_id = tasks.id AND rc.day = $2::date) ELSE completed_at IS NOT NULL AND (completed_at AT TIME ZONE $3)::date = $2::date END)::int AS today_completed,
        count(*) FILTER (WHERE NOT CASE WHEN category = 'Routines' THEN EXISTS (SELECT 1 FROM routine_completions rc WHERE rc.task_id = tasks.id AND rc.day = $2::date) ELSE completed END)::int AS pending,
        count(*) FILTER (WHERE category = 'Upcoming Deadlines' AND deadline < $2::date AND NOT completed)::int AS overdue,
        count(*) FILTER (WHERE created_at AT TIME ZONE $3 >= $4::date AND created_at AT TIME ZONE $3 < ($2::date + 1)
          AND (CASE WHEN category = 'Routines' THEN EXISTS (SELECT 1 FROM routine_completions rc WHERE rc.task_id = tasks.id AND rc.day BETWEEN $4::date AND $2::date) ELSE completed END))::int AS completed_created_in_range,
        count(*) FILTER (WHERE created_at AT TIME ZONE $3 >= $4::date AND created_at AT TIME ZONE $3 < ($2::date + 1))::int AS created_in_range
        FROM tasks WHERE user_id = $1`, [req.session.userId, today, zone, startDay]),
      pool.query(`WITH dates AS (
          SELECT generate_series($3::date, $2::date, interval '1 day')::date AS day
        ), completions AS (
          SELECT (completed_at AT TIME ZONE $4)::date AS day FROM tasks
            WHERE user_id = $1 AND category <> 'Routines' AND completed_at IS NOT NULL
              AND (completed_at AT TIME ZONE $4)::date BETWEEN $3::date AND $2::date
          UNION ALL
          SELECT rc.day FROM routine_completions rc JOIN tasks t ON t.id = rc.task_id
            WHERE t.user_id = $1 AND rc.day BETWEEN $3::date AND $2::date
        )
        SELECT dates.day::text AS day, count(completions.day)::int AS count
        FROM dates LEFT JOIN completions USING (day) GROUP BY dates.day ORDER BY dates.day`, [req.session.userId, today, startDay, zone]),
      pool.query(`SELECT ${analyticsTaskProjection} FROM tasks WHERE user_id = $1 AND (
          (created_at AT TIME ZONE $3)::date BETWEEN $4::date AND $2::date
          OR (completed_at AT TIME ZONE $3)::date BETWEEN $4::date AND $2::date
          OR (category = 'Routines' AND EXISTS (SELECT 1 FROM routine_completions rc WHERE rc.task_id = tasks.id AND rc.day BETWEEN $4::date AND $2::date))
        ) ORDER BY COALESCE(completed_at, created_at) DESC, id DESC LIMIT 200`, [req.session.userId, today, zone, startDay]),
      pool.query(`SELECT DISTINCT day FROM (
          SELECT (completed_at AT TIME ZONE $2)::date AS day FROM tasks WHERE user_id = $1 AND category <> 'Routines' AND completed_at IS NOT NULL
          UNION ALL
          SELECT rc.day FROM routine_completions rc JOIN tasks t ON t.id = rc.task_id WHERE t.user_id = $1
        ) AS completion_days WHERE day <= $3::date ORDER BY day DESC`, [req.session.userId, zone, today]),
    ])
    const summary = summaryResult.rows[0]
    const completionRate = summary.created_in_range === 0 ? 0 : Math.round(summary.completed_created_in_range * 100 / summary.created_in_range)
    const completedDays = new Set(streakResult.rows.map((row) => row.day.toISOString?.().slice(0, 10) ?? String(row.day).slice(0, 10)))
    const toUtcDay = (day) => new Date(`${day}T00:00:00Z`)
    let streak = 0
    let cursor = toUtcDay(today)
    if (!completedDays.has(today)) cursor = new Date(cursor.getTime() - 86400000)
    while (completedDays.has(cursor.toISOString().slice(0, 10))) { streak++; cursor = new Date(cursor.getTime() - 86400000) }
    return res.json({
      range: rangeDays,
      summary: { total: summary.total, completed: summary.completed, todayCompleted: summary.today_completed, pending: summary.pending, overdue: summary.overdue, completionRate, streak },
      trend: trendResult.rows,
      recent: recentResult.rows.map(taskData),
    })
  })
  app.use((error, _req, res, _next) => {
    console.error('Account API error:', error.message)
    res.status(error.type === 'entity.parse.failed' ? 400 : 500).json({ error: 'Unable to process the request.' })
  })
  const server = createServer(app)
  server.on('close', () => { void pool.end() })
  server.initialize = async () => {
    await pool.query(`CREATE TABLE IF NOT EXISTS users (
      id BIGSERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(254) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now())`)
    await pool.query(`CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE, expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now())`)
    await pool.query(`CREATE TABLE IF NOT EXISTS tasks (
      id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(200) NOT NULL, description TEXT NOT NULL DEFAULT '',
      priority VARCHAR(10) CHECK (priority IN ('Easy','Medium','Hard')),
      category VARCHAR(30) NOT NULL CHECK (category IN ('General Tasks','Upcoming Deadlines','Routines')),
      deadline DATE, start_time TIME, end_time TIME, completed BOOLEAN NOT NULL DEFAULT false,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(), completed_at TIMESTAMPTZ)`)
    await pool.query('CREATE INDEX IF NOT EXISTS tasks_user_created_idx ON tasks(user_id, created_at DESC)')
    await pool.query(`CREATE TABLE IF NOT EXISTS routine_completions (
      task_id BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE, day DATE NOT NULL,
      completed_at TIMESTAMPTZ NOT NULL DEFAULT now(), PRIMARY KEY (task_id, day))`)
    await pool.query(`CREATE TABLE IF NOT EXISTS user_settings (
      user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      default_task_duration INTEGER NOT NULL DEFAULT 25 CHECK (default_task_duration BETWEEN 5 AND 240),
      daily_productivity_goal INTEGER NOT NULL DEFAULT 5 CHECK (daily_productivity_goal BETWEEN 1 AND 100),
      default_mood VARCHAR(20) CHECK (default_mood IN ('Motivated','Focused','Low Energy','Relaxed')),
      deadline_reminders BOOLEAN NOT NULL DEFAULT true, routine_reminders BOOLEAN NOT NULL DEFAULT true,
      ai_insights BOOLEAN NOT NULL DEFAULT false, personalize_from_history BOOLEAN NOT NULL DEFAULT false,
      ai_learning_data JSONB NOT NULL DEFAULT '{}'::jsonb)`)
    await pool.query(`CREATE TABLE IF NOT EXISTS focus_sessions (
      id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      task_id BIGINT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      duration_minutes INTEGER NOT NULL CHECK (duration_minutes BETWEEN 5 AND 240),
      mood VARCHAR(20) CHECK (mood IN ('Motivated','Focused','Low Energy','Relaxed')),
      status VARCHAR(12) NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed','cancelled')),
      started_at TIMESTAMPTZ NOT NULL DEFAULT now(), ends_at TIMESTAMPTZ NOT NULL, ended_at TIMESTAMPTZ)`)
    await pool.query("CREATE UNIQUE INDEX IF NOT EXISTS focus_one_active_per_user ON focus_sessions(user_id) WHERE status = 'active'")
  }
  return server
}
