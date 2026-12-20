import { Elysia } from 'elysia'
import { renderToString } from 'preact-render-to-string'
import GameView from './GameView'

const html = '<!doctype html>' + renderToString(
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="theme-color" content="#0a0e12" />
      <title>Millennium Assembly — 3D Puzzle</title>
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

const assets = {
  'index.html': game,
  'game3d.html': game,
  'game.js': () => new Response(script),
  'game.css': Bun.file('src/game.css'),
  'millennium-puzzle-study.glb': Bun.file('millennium-puzzle-study.glb'),
  'LICENSE.txt': Bun.file('LICENSE'),
  'THIRD-PARTY.txt': Bun.file('THIRD-PARTY.txt'),
}

export const publicFiles = Object.keys(assets)
export const app = new Elysia().get('/', game)
for (const [name, asset] of Object.entries(assets)) app.get('/' + name, asset)
