import { basename } from 'node:path'
import { Elysia } from 'elysia'
import { renderToString } from 'preact-render-to-string'
import GameView from './GameView'
import FlatView from './FlatView'

function page(name, title, view) {
  const document = (
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0a0e12" />
        <title>Millennium Assembly — {title}</title>
        <link rel="stylesheet" href={`./${name}.css`} />
        <script type="module" src={`./${name}.js`} />
      </head>
      <body>{view}</body>
    </html>
  )
  const html = '<!doctype html>' + renderToString(document)
  return () => new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  })
}

const { outputs } = await Bun.build({
  entrypoints: ['./src/game.js', './src/flat.jsx'],
  target: 'browser',
  minify: true,
})

const game = page('game', '3D Puzzle', <GameView />)
const flat = page('flat', '2D Puzzle', <FlatView />)
const assets = {
  'index.html': game,
  'flat.html': flat,
  'game3d.html': game,
  'game.css': Bun.file('src/game.css'),
  'flat.css': Bun.file('src/flat.css'),
  'millennium-puzzle-study.glb': Bun.file('millennium-puzzle-study.glb'),
  'LICENSE.txt': Bun.file('LICENSE'),
  'THIRD-PARTY.txt': Bun.file('THIRD-PARTY.txt'),
}
for (const file of outputs) assets[basename(file.path)] = () => new Response(file)

export const publicFiles = Object.keys(assets)
export const app = new Elysia().get('/', ({ query }) => query.flat === undefined ? game() : flat())
for (const [name, asset] of Object.entries(assets)) app.get('/' + name, asset)
