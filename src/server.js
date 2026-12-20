import { app } from './app'

app.listen({ hostname: '127.0.0.1', port: 4173 })
console.log('Millennium Assembly at ' + app.server.url)
