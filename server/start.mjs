import { createAuthServer } from './auth.mjs'

const server = createAuthServer()
await server.initialize()
server.listen(3001, '127.0.0.1', () => console.log('Account API: http://127.0.0.1:3001'))
