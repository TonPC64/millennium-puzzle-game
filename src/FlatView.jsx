export default function FlatView() {
  return (
    <main class="shell">
      <header class="masthead">
        <div class="brand">
          <div class="brand-mark" aria-hidden="true"><span>✧</span></div>
          <div><div class="eyebrow">A tabletop artifact, reimagined</div><h1>Millennium Assembly</h1></div>
        </div>
        <div class="build-tag">Workshop prototype<br />piece study · 01</div>
      </header>

      <section class="intro" aria-label="Puzzle instructions">
        <div><div class="eyebrow">The pieces are waiting</div><p>Drag the gold fragments onto the shadow. Turn each piece until its seams align and the pendant is whole again.</p></div>
        <div class="progress" aria-live="polite"><strong id="score">0</strong><span>/ 10 joined</span></div>
      </section>

      <div class="workspace">
        <section class="board-panel" aria-label="Assembly board">
          <div class="panel-head"><div class="panel-label">Assembly table</div><div class="small-note">Drag a piece onto its outline</div></div>
          <div class="board-wrap" id="boardWrap">
            <svg id="board" viewBox="0 0 780 760" role="application" aria-label="Puzzle board. Drag and drop pieces here, or select a tray piece and tap the board.">
              <defs>
                <radialGradient id="boardGlow" cx="48%" cy="45%" r="65%"><stop offset="0" stop-color="#29312d"/><stop offset=".67" stop-color="#1a2223"/><stop offset="1" stop-color="#121719"/></radialGradient>
                <pattern id="plateGrid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#b99a5a" stroke-opacity=".09" stroke-width=".7"/><circle cx="0" cy="0" r="1" fill="#d6ae62" fill-opacity=".2"/></pattern>
                <linearGradient id="goldFace" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#f2d47f"/><stop offset=".28" stop-color="#dcae4b"/><stop offset=".68" stop-color="#bd8731"/><stop offset="1" stop-color="#81561f"/></linearGradient>
                <linearGradient id="relief" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe99b"/><stop offset=".46" stop-color="#e7bd58"/><stop offset="1" stop-color="#986522"/></linearGradient>
                <radialGradient id="eyeGold"><stop offset="0" stop-color="#f5d77d"/><stop offset=".7" stop-color="#c48c2d"/><stop offset="1" stop-color="#885b22"/></radialGradient>
                <filter id="pieceShadow" x="-40%" y="-40%" width="180%" height="190%"><feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feOffset dy="7"/><feComponentTransfer><feFuncA type="linear" slope=".48"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                <filter id="pieceGlow" x="-45%" y="-45%" width="190%" height="190%"><feGaussianBlur in="SourceAlpha" stdDeviation="6" result="blur"/><feFlood flood-color="#f7d882" flood-opacity=".68"/><feComposite in2="blur" operator="in"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
                <clipPath id="clip-eye"><polygon points="414,335 470,341 474,436 589,446 586,352 643,358 646,451 744,461 705,509 749,559 675,643 702,691 622,684 546,765 463,667 383,655 404,615 324,533 366,477 322,421 419,429"/></clipPath>
                <clipPath id="clip-hook"><polygon points="383,655 463,667 546,765 550,831 460,823 366,681"/></clipPath>
                <clipPath id="clip-spiral"><polygon points="675,643 767,649 642,840 550,831 546,765 622,684 702,691"/></clipPath>
              </defs>
              <rect x="0" y="0" width="780" height="760" class="board-glow"/>
              <rect x="0" y="0" width="780" height="760" class="plate-grid"/>
              <path class="board-frame" d="M18 18H762V742H18Z"/>
              <path class="board-frame" d="M26 26H754V734H26Z" stroke-dasharray="2 9"/>
              <g id="boardWorld" transform="translate(30 145) scale(.72) translate(-90 -175)">
                <path id="loopSilhouette" class="silhouette" d="M 504 344 C 499 267 553 194 629 194 C 710 193 780 263 760 367 L 696 361 C 710 316 672 282 634 282 C 591 282 570 313 563 350 Z" opacity=".48"/>
                <path id="outerSilhouette" class="silhouette" d="M113 302 L270 319 L414 335 L470 341 L586 352 L643 358 L790 364 L948 378 L853 516 L767 649 L642 840 L555 967 L460 823 L366 681 L213 454 Z" opacity=".7"/>
                <g id="slots"></g>
                <g id="referenceLayer" aria-hidden="true"></g>
                <g id="piecesLayer"></g>
              </g>
            </svg>
            <div class="board-caption"><b>01</b> · Place the eye first, then follow the seams</div>
          </div>
          <div class="finish-overlay" id="finishOverlay" aria-live="polite">
            <div class="finish-card"><div class="finish-glyph" aria-hidden="true">✧</div><h2>The pieces remember.</h2><p>You brought the pendant back together. Want to scatter it and solve it again?</p><button class="primary-button" id="replay">Scatter again</button></div>
          </div>
        </section>

        <aside class="tray-panel" aria-label="Loose puzzle pieces">
          <div class="panel-head"><div class="panel-label">Loose fragments</div><div class="tray-tools"><button class="tool-button" id="rotate" type="button" aria-label="Rotate selected piece clockwise"><span aria-hidden="true">↻</span> Rotate <kbd>R</kbd></button><button class="tool-button" id="hint" type="button"><span aria-hidden="true">✧</span> Hint</button></div></div>
          <div class="tray-intro"><span>Select or drag a fragment</span><span class="shuffle-mark">10 / 10</span></div>
          <div class="piece-tray" id="tray" role="list"></div>
          <div class="status-line" id="status" data-state="idle" role="status" aria-live="polite"><span class="status-glyph" aria-hidden="true">◇</span><span id="statusText">Choose a piece. The eye is a good place to begin.</span></div>
          <div class="tray-footer"><span class="micro">A look at the whole</span><button class="text-button" id="reference" type="button" aria-pressed="false">Show reference</button></div>
          <p class="controls-note">Mouse / touch: drag or select + tap board · <kbd>R</kbd> rotate · <kbd>← ↑ ↓ →</kbd> nudge · <kbd>↵</kbd> place · <kbd>Esc</kbd> cancel</p>
        </aside>
      </div>

      <footer class="footer"><span>Fan-made puzzle study. Piece silhouettes are approximated from the supplied photos.</span><span>No timer. Take your time and read the seams.</span></footer>
      <div class="sr-only" id="announcer" aria-live="assertive"></div>
    </main>
  )
}
