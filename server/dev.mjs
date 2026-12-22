import { spawn } from 'node:child_process'
import { createAuthServer } from './auth.mjs'

const server = createAuthServer()
await server.initialize()
server.listen(3001, '127.0.0.1', () => console.log('Account API: http://127.0.0.1:3001'))
const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', ...process.argv.slice(2)], { stdio: 'inherit' })
const stop = () => { vite.kill(); server.close() }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
vite.on('exit', (code) => { server.close(); process.exitCode = code ?? 0 })
server.on('error', (error) => { console.error(error.message); vite.kill(); process.exitCode = 1 })
