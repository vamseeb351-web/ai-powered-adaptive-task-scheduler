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
  }
  return server
}
