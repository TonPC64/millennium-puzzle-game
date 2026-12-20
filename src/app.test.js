import { expect, test } from 'bun:test'
import { app, publicFiles } from './app'

const get = path => app.handle(new Request('http://localhost' + path))

test('both views use local, project-relative browser bundles', async () => {
  for (const [path, bundle] of [['/', 'game'], ['/index.html', 'game'], ['/game3d.html', 'game'], ['/?flat=1', 'flat'], ['/flat.html', 'flat']]) {
    const page = await get(path)
    expect(page.headers.get('content-type')).toContain('text/html')
    const html = await page.text()
    expect(html).toContain(`src="./${bundle}.js"`)
    expect(html).toContain(`href="./${bundle}.css"`)
  }
  for (const bundle of ['game', 'flat']) {
    const script = await get('/' + bundle + '.js')
    expect(script.headers.get('content-type')).toContain('javascript')
    expect(await script.text()).toContain(bundle === 'game' ? 'gameReady' : 'referenceLayer')
  }
})

test('local files stay outside the server and Pages export', async () => {
  expect(publicFiles.some(name => /\.mp4$/i.test(name))).toBe(false)
  for (const path of ['/walkthrough.mp4', '/src/app.jsx', '/.git/config']) {
    expect((await get(path)).status).toBe(404)
  }
})
