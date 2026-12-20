import { expect, test } from 'bun:test'
import { app, publicFiles } from './app'

const get = path => app.handle(new Request('http://localhost' + path))

test('all entry points serve the 3D game with project-relative assets', async () => {
  for (const path of ['/', '/index.html', '/game3d.html', '/?flat=1']) {
    const page = await get(path)
    expect(page.headers.get('content-type')).toContain('text/html')
    const html = await page.text()
    expect(html).toContain('src="./game.js"')
    expect(html).toContain('href="./game.css"')
  }
  const script = await get('/game.js')
  expect(script.headers.get('content-type')).toContain('javascript')
  const code = await script.text()
  expect(code).toContain('gameReady')
  expect(code).not.toContain('flat.html')
})

test('retired prototype files are absent from the server and Pages export', async () => {
  for (const name of ['flat.html', 'flat.js', 'flat.css']) {
    expect(publicFiles).not.toContain(name)
    expect((await get('/' + name)).status).toBe(404)
  }
})

test('local files stay outside the server and Pages export', async () => {
  expect(publicFiles.some(name => /\.mp4$/i.test(name))).toBe(false)
  for (const path of ['/walkthrough.mp4', '/src/app.jsx', '/.git/config']) {
    expect((await get(path)).status).toBe(404)
  }
})
