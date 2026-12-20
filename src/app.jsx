import { Elysia } from 'elysia'
import { renderToString } from 'preact-render-to-string'
import { exportMesh } from 'sculta-3d'
import GameView from './GameView'

const site = 'https://tonpc64.github.io/millennium-puzzle-game/'
const title = 'Play the Millennium Puzzle in 3D | Millennium Assembly'
const description = 'Can you fit all 33 pieces together? Rotate, flip and snap the golden pieces into place across 12 stages. Play free in your browser.'

const html = '<!doctype html>' + renderToString(
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="theme-color" content="#0a0e12" />
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={site} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={site} />
      <meta property="og:site_name" content="Millennium Assembly" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={site + 'millennium-assembly.jpg'} />
      <meta property="og:image:type" content="image/jpeg" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content="The assembled golden Millennium Puzzle surrounded by loose 3D pieces." />
      <link rel="stylesheet" href="./game.css" />
      <script type="module" src="./game.js" />
    </head>
    <body><GameView /></body>
  </html>
)

const game = () => new Response(html, {
  headers: { 'Content-Type': 'text/html; charset=utf-8' }
})

const { outputs: [script] } = await Bun.build({
  entrypoints: ['./src/game.js'],
  target: 'browser',
  minify: true,
})

const source = await Bun.file('models/puzzle.sculta').text()
const spread = /^spread\s*=.*$/m
if (!spread.test(source)) throw new Error('Expected a spread setting in models/puzzle.sculta')
const assembled = source.replace(spread, 'spread = 0')
const shell = await exportMesh(assembled, 'glb', { strict: true, scene: true })

const assets = {
  'sculta.glb': () => new Response(shell, { headers: { 'Content-Type': 'model/gltf-binary' } }),
  'index.html': game,
  'game3d.html': game,
  'game.js': () => new Response(script),
  'game.css': Bun.file('src/game.css'),
  'millennium-assembly.jpg': Bun.file('docs/millennium-assembly.jpg'),
  'millennium-puzzle-study.glb': Bun.file('millennium-puzzle-study.glb'),
  'millennium-print.zip': Bun.file('models/millennium-print.zip'),
  'LICENSE.txt': Bun.file('LICENSE'),
  'THIRD-PARTY.txt': Bun.file('THIRD-PARTY.txt'),
}

export const publicFiles = Object.keys(assets)
export const app = new Elysia().get('/', game)
for (const [name, asset] of Object.entries(assets)) app.get('/' + name, asset)
