import express from 'express'
import session from 'express-session'
import connectPgSimple from 'connect-pg-simple'
import pg from 'pg'
import bcrypt from 'bcrypt'
import { randomBytes } from 'node:crypto'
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
    const priority = body?.priority || null, category = body?.category
    const deadline = body?.deadline || null, start = body?.startTime || null, end = body?.endTime || null
    if (!title || title.length > 200 || description.length > 5000 || ![null, 'Easy', 'Medium', 'Hard'].includes(priority) || !['General Tasks', 'Upcoming Deadlines', 'Routines'].includes(category)) return null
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
  }
  return server
}
