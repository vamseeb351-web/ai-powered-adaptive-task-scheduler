# Saha Smart Scheduler

React and TypeScript frontend with an Express account API and PostgreSQL sessions.

## Local setup

1. Install Node.js 24 and PostgreSQL. Create a database and a user with permission to create tables in it.
2. Copy `.env.example` to `.env`. Set `DATABASE_URL` to your database connection string and `SESSION_SECRET` to a random secret of at least 32 characters. Set `APP_ORIGIN` to the exact Vite URL, e.g. `http://localhost:5173`.
3. Run `npm install` and `npm run dev`. The API starts on port 3001; Vite proxies `/api` to it. The API creates the users table and the session store creates its session table.

For a separate API process, run `npm run api`. Visit the Vite URL to sign up or sign in. Use the profile menu to sign out.

## Authentication

Email addresses are normalized and unique. Passwords are hashed with bcrypt (cost 12); passwords over bcrypt's 72-byte limit are rejected. Sessions are stored in PostgreSQL with an HTTP-only SameSite cookie. Mutations require a session-bound CSRF token and the configured origin. Login and signup are rate limited in the API process.

## Tasks

The API creates a `tasks` table linked to users. The shared Add Task form creates general tasks, deadlines, and routines from Dashboard or Tasks. Tasks can be edited, deleted, and marked complete after confirmation. All task operations require a signed-in session and are scoped to its user. Dashboard activity and task summaries read saved tasks; new accounts start empty.

## Deployment

Serve the frontend and API under the same HTTPS origin, proxy `/api` to the API, set `NODE_ENV=production` and `APP_ORIGIN` to the HTTPS origin. Production cookies use Secure and the `__Host-` prefix. Set `TRUST_PROXY=1` only when exactly one trusted reverse proxy is in front of the API. Configure TLS for the PostgreSQL connection as required by your provider. For multiple API instances, use a shared rate limiter. Google OAuth is disabled.
