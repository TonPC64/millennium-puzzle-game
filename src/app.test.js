import { expect, test } from 'bun:test'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { app, publicFiles } from './app'

const get = path => app.handle(new Request('http://localhost' + path))

test('all entry points serve the 3D game with project-relative assets', async () => {
  for (const path of ['/', '/index.html', '/game3d.html', '/?flat=1', '/?model=sculta', '/?model=original']) {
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

test('Sculta exports one assembled shell per numbered game piece', async () => {
  const response = await get('/sculta.glb')
  expect(response.headers.get('content-type')).toContain('model/gltf-binary')
  const { scene } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '')
  const numbers = scene.children.map(part => Number(/^p(\d{2})_/.exec(part.name)?.[1]))
  expect(numbers.sort((a,b) => a-b)).toEqual(Array.from({ length: 33 }, (_, i) => i+1))
  expect(scene.children.every(part => part.isMesh)).toBe(true)
  const size = new Box3().setFromObject(scene).getSize(new Vector3())
  expect(size.x).toBeCloseTo(7.7)
  expect(size.z).toBeCloseTo(7.7)
})

test('the original model download includes the fittings and assembled transforms', async () => {
  const response = await get('/millennium-puzzle-study.glb')
  const { scene } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '')
  const pieces = []
  scene.traverse(object => { if (object.isMesh) pieces.push(object) })
  expect(pieces).toHaveLength(33)
  for (const piece of pieces) {
    expect(piece.userData.locked).toBe(true)
    expect(piece.position.distanceTo(piece.userData.target)).toBeLessThan(0.001)
    expect(piece.geometry.boundingBox.getSize(new Vector3()).z).toBeGreaterThan(0.8)
  }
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
