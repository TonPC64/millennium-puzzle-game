const repo = 'https://github.com/TonPC64/millennium-puzzle-game'

export default function GameView() {
  return (
    <main class="app">
      <header class="top">
        <div class="brand"><div class="sigil" aria-hidden="true"><span>✧</span></div><div><div class="eyebrow">A three-dimensional assembly game</div><h1>Millennium Assembly</h1></div></div>
        <div class="top-right"><div class="build">100 mm square rim<br />Estimated scale</div><div class="progress" aria-live="polite"><strong id="score">0</strong><span id="total"></span></div></div>
      </header>
      <section class="intro">
        <div class="eyebrow">Build it in space</div>
        <p>Turn each fragment upright and drag it to the white outline. The pieces keep their different proportions—zoom in on small fittings. Start with the hanging loop, piece 31.</p>
        <nav class="repo-links" aria-label="Project on GitHub">
          <a class="control" href={repo + '#readme'} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
              <path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.49c-2.23.49-2.7-.95-2.7-.95-.36-.93-.89-1.17-.89-1.17-.73-.49.05-.48.05-.48.8.06 1.23.83 1.23.83.71 1.22 1.87.87 2.33.67.07-.52.28-.87.51-1.07-1.78-.2-3.65-.89-3.65-3.96 0-.88.32-1.59.83-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.22 2.2.82a7.7 7.7 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.83 1.27.83 2.15 0 3.08-1.88 3.75-3.66 3.95.29.25.54.74.54 1.5v2.17c0 .21.15.46.55.38A8 8 0 0 0 8 0Z"/>
            </svg>
            GitHub
          </a>
          <a class="control" href={repo} target="_blank" rel="noopener noreferrer" aria-label="Star this project on GitHub" title="Open the repository and select Star on GitHub">
            <svg viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
              <path d="m10 1.5 2.6 5.3 5.9.9-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.9z"/>
            </svg>
            Star
          </a>
        </nav>
      </section>
      <div class="workspace">
        <section class="viewport-shell" aria-label="Interactive 3D puzzle model">
          <div id="viewport"></div>
          <div class="scene-label"><strong>Millennium Puzzle · 3D</strong><span id="sceneMode">SCATTERED FRAGMENTS · ORBIT TO INSPECT</span><span id="sequenceStep" class="sequence-step">STAGE 1/12 · #31 HANGING LOOP</span></div>
          <div class="scene-actions"><button class="control" id="showTarget" type="button" aria-pressed="true">Target on</button><button class="control" id="resetView" type="button">Reset view</button><button class="control" id="fullscreenToggle" type="button" aria-pressed="false">Fullscreen</button></div>
          <div class="scene-piece-controls" role="group" aria-label="Selected fragment actions"><span id="scenePieceName">Select a fragment</span><button class="control icon-control" id="autoplayButton" type="button" aria-label="Play next piece" title="Play one step (A)"><svg class="play-icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M6 5.5 22 16 6 26.5v-21Z"/><path d="M26 5v22"/></svg></button><button class="control icon-control" id="rotatePiece" type="button" disabled aria-label="Rotate selected piece 90 degrees" title="Turn 90° (R)"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M24.5 11.5A10 10 0 0 0 8 7.5M8 4v4h4M7.5 20.5A10 10 0 0 0 24 24.5M24 28v-4h-4"/><path d="m16 9.5 5 2.8v7.4l-5 2.8-5-2.8v-7.4l5-2.8Z M11 12.3 16 15l5-2.7M16 15v7.5"/></svg></button><button class="control icon-control" id="flipPiece" type="button" disabled aria-label="Flip selected piece" title="Flip face (F)"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="m5 9 8-4 8 4-8 4-8-4Z M5 9v10l8 4 8-4V9M13 13v10"/><path d="M25 7v18m-3-15 3-3 3 3m-6 12 3 3 3-3"/></svg></button></div>
          <div class="scene-foot"><span>Drag empty space to orbit · pinch / wheel to zoom</span><span id="triangles">Building geometry…</span></div>
          <div class="loading" id="loading"><div><div>Forging the fragments…</div><div class="load-error" id="loadError"></div></div></div>
        </section>
        <aside class="side">
          <section class="card">
            <div class="card-heading"><h2>Selected fragment</h2><span class="piece-count" id="pieceCount"></span></div>
            <div class="selected-title" id="selectedName">Choose a piece</div>
            <p class="selected-copy" id="selectedCopy">Tap a gold fragment to select it. Turn or flip it, then drag it into place.</p>
            <div class="controls">
              <button class="control" id="hintPiece" type="button">Show hint</button>
              <button class="control" id="downloadModel" type="button">Download GLB</button>
              <button class="control primary full" id="assembleAll" type="button">Show assembled</button>
              <button class="control full" id="scatterAll" type="button">Scatter pieces</button>
              <a class="control full print" href="./millennium-print.zip" download>3D print · Display + 33 test parts ↓</a>
            </div>
          </section>
          <section class="card"><div class="card-heading"><h2>Fragments</h2><span class="piece-count" id="modeled"></span></div><div class="pieces-list" id="piecesList"></div></section>
          <div class="status" id="status" role="status" aria-live="polite"><span class="status-glyph">◇</span><span id="statusText">Follow the highlighted outline; the next piece is named above the scene.</span></div>
          <section class="card"><div class="card-heading"><h2>Controls</h2></div><p class="help">Follow the numbered step cue. Turn or flip the next piece as needed, then drag it to the white dot. It locks automatically when it snaps into place. Tap the step icon on the left to place one piece for you. Drag empty space to orbit. Pinch or scroll to zoom.</p></section>
        </aside>
      </div>
      <footer class="footer"><span>Fan-made study. The print files use estimated dimensions. Physical fit is untested.</span><span>33 pieces · 12 stages</span></footer>
    </main>
  )
}
