import { rm } from 'node:fs/promises'
import { app, publicFiles } from './app'

await rm('dist', { recursive: true, force: true })
for (const name of publicFiles) {
  const response = await app.handle(new Request('http://localhost/' + name))
  if (!response.ok) throw new Error(`${name}: ${response.status}`)
  await Bun.write('dist/' + name, response)
}
