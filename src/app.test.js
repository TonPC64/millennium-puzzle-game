import { expect, test } from 'bun:test'
import { Box3, Mesh, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { STLLoader } from 'three/addons/loaders/STLLoader.js'
import { unzipSync } from 'three/addons/libs/fflate.module.js'
import { mmPerUnit, stages } from './model'
import { placement } from './motion'
import { app, publicFiles } from './app'

const get = path => app.handle(new Request('http://localhost' + path))

test('all entry points serve the 3D game with project-relative assets', async () => {
  for (const path of ['/', '/index.html', '/game3d.html', '/?flat=1', '/?model=sculta', '/?model=original']) {
    const page = await get(path)
    expect(page.headers.get('content-type')).toContain('text/html')
    const html = await page.text()
    expect(html).toContain('src="./game.js"')
    expect(html).toContain('href="./game.css"')
    expect(html).toContain('href="./millennium-print.zip"')
  }
  const script = await get('/game.js')
  expect(script.headers.get('content-type')).toContain('javascript')
  const code = await script.text()
  expect(code).toContain('gameReady')
  expect(code).not.toContain('flat.html')
})

test('the Pages HTML exposes the Facebook preview without JavaScript', async () => {
  const site = 'https://tonpc64.github.io/millennium-puzzle-game/'
  const html = await (await get('/index.html')).text()
  const tags = {}
  new HTMLRewriter().on('head meta[property]', {
    element(el) { tags[el.getAttribute('property')] = el.getAttribute('content') }
  }).transform(html)
  expect(tags['og:url']).toBe(site)
  expect(tags['og:title']).toContain('Millennium Puzzle')
  expect(tags['og:description']).toContain('33 pieces')
  expect(tags['og:image']).toBe(site + 'millennium-assembly.jpg')
  const image = await get('/millennium-assembly.jpg')
  expect(image.status).toBe(200)
  expect(image.headers.get('content-type')).toContain('image/jpeg')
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
  const size = new Box3().setFromObject(scene, true).getSize(new Vector3())
  expect(size.x).toBeCloseTo(.09964, 4)
  expect(size.z).toBeCloseTo(.09964, 4)
  expect(size.y).toBeCloseTo(.09031, 4)
  const pieces = []
  scene.traverse(object => { if (object.isMesh) pieces.push(object) })
  expect(pieces).toHaveLength(33)
  checkEyeSeams(id => {
    const part = pieces.find(piece => Number(piece.userData.pieceId) === id)
    return new Mesh(part.geometry.clone().applyMatrix4(part.matrixWorld).rotateX(Math.PI/2).scale(1000,1000,1000))
  })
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

test('the staged turns and temporary offsets finish at the assembled poses', () => {
  const offsets = {}
  for (const id of stages.flat()) {
    const frames = placement(id, 260)
    if (id === 18) expect(frames[0].poses[id][3]).toBe(-Math.PI/2)
    if (id === 24) expect(frames[0].poses[id][3]).toBe(-Math.PI)
    for (const {poses} of frames) Object.assign(offsets, poses)
    if (id === 29) expect(offsets[29]).toEqual(offsets[14])
    if (id === 11) expect([offsets[14], offsets[29], offsets[11]]).toEqual([[],[],[]])
  }
  expect(Object.values(offsets)).toEqual(Array.from({length:33}, () => []))
})

test('the print kit has 33 parts and matching raised lines across both eye seams', async () => {
  const zip = await get('/millennium-print.zip')
  const files = unzipSync(new Uint8Array(await zip.arrayBuffer()))
  expect(files['display.stl']).toBeDefined()
  const parts = Object.keys(files).filter(name => name.startsWith('parts/')).sort()
  expect(parts).toHaveLength(33)
  const load = id => new Mesh(new STLLoader().parse(files[parts[id-1]].buffer))
  checkEyeSeams(load)
})

function checkEyeSeams(load) {
  const tilt = Math.atan2(3.85,6.1)
  const sin = Math.sin(tilt), cos = Math.cos(tilt)
  const inward = new Vector3(0,cos,.9*sin).normalize()
  const eye = load(33)
  // Probe 0.5 mm up and down each stem from its diagonal seam in the Z-up STL.
  for (const [side,id] of [[-1,11],[1,29]]) {
    const x = side === -1 ? .32 : .34
    const heights = [eye,load(id)].map((mesh,i) => {
      const down = 4.91 - x*.98/.74 + (i ? .04 : -.04)
      const origin = new Vector3(side*x, -3.85+sin*down, .9*(3.05-cos*down)).multiplyScalar(mmPerUnit)
      const ray = new Raycaster(origin.addScaledVector(inward,-5), inward)
      return 5-ray.intersectObject(mesh)[0].distance
    })
    expect(heights[0]).toBeGreaterThan(2.3)
    expect(Math.abs(heights[0]-heights[1])).toBeLessThan(.15)
  }
}
