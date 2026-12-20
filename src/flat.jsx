import { render } from 'preact';

const pieces = [
  { id:"left-cap", name:"Left cap", cue:"step", type:"poly", points:[[113,302],[270,319],[270,368],[204,362],[244,432],[213,454]], turn:90 },
  { id:"left-flank", name:"Left flank", cue:"zigzag", type:"poly", points:[[270,319],[414,335],[419,429],[322,421],[366,477],[324,533],[404,615],[383,655],[366,681],[213,454],[244,432],[204,362],[270,368]], turn:270 },
  { id:"top-key", name:"Top key", cue:"block", type:"poly", points:[[470,341],[586,352],[589,446],[474,436]], turn:180 },
  { id:"right-flank", name:"Right flank", cue:"zigzag", type:"poly", points:[[643,358],[790,364],[790,414],[859,422],[823,483],[853,516],[767,649],[675,643],[749,559],[705,509],[744,461],[646,451]], turn:90 },
  { id:"right-cap", name:"Right cap", cue:"step", type:"poly", points:[[790,364],[948,378],[853,516],[823,483],[859,422],[790,414]], turn:270 },
  { id:"eye", name:"Eye plate", cue:"relief", type:"poly", points:[[414,335],[470,341],[474,436],[589,446],[586,352],[643,358],[646,451],[744,461],[705,509],[749,559],[675,643],[702,691],[622,684],[546,765],[463,667],[383,655],[404,615],[324,533],[366,477],[322,421],[419,429]], turn:0 },
  { id:"left-hook", name:"Left hook", cue:"hook", type:"poly", points:[[383,655],[463,667],[546,765],[550,831],[460,823],[366,681]], turn:270 },
  { id:"right-spiral", name:"Right spiral", cue:"spiral", type:"poly", points:[[675,643],[767,649],[642,840],[550,831],[546,765],[622,684],[702,691]], turn:180 },
  { id:"tip", name:"Bottom tip", cue:"point", type:"poly", points:[[460,823],[550,831],[642,840],[555,967]], turn:90 },
  { id:"loop", name:"Hanging loop", cue:"ring", type:"path", d:"M 504 344 C 499 267 553 194 629 194 C 710 193 780 263 760 367 L 696 361 C 710 316 672 282 634 282 C 591 282 570 313 563 350 Z", bounds:{x:499,y:193,w:281,h:174}, pivot:{x:632,y:295}, turn:270 }
];
const board = document.getElementById("board");
const world = document.getElementById("boardWorld");
const slotsLayer = document.getElementById("slots");
const piecesLayer = document.getElementById("piecesLayer");
const referenceLayer = document.getElementById("referenceLayer");
const tray = document.getElementById("tray");
const status = document.getElementById("status");
const statusText = document.getElementById("statusText");
const score = document.getElementById("score");
const announcer = document.getElementById("announcer");
const finishOverlay = document.getElementById("finishOverlay");
let selected = null;
let activeDrag = null;
let hintId = null;
let hintTimer = null;
let showReference = false;
let solvedCount = 0;

function boundsOf(piece) {
  if (piece.bounds) return piece.bounds;
  const xs = piece.points.map(p => p[0]);
  const ys = piece.points.map(p => p[1]);
  const x = Math.min(...xs), y = Math.min(...ys);
  return {x, y, w:Math.max(...xs)-x, h:Math.max(...ys)-y};
}
function pivotOf(piece) {
  const b = boundsOf(piece);
  return piece.pivot || {x:b.x+b.w/2, y:b.y+b.h/2};
}
function shapePath(piece) {
  if (piece.type === "path") return piece.d;
  return "M " + piece.points.map(p => p.join(" ")).join(" L ") + " Z";
}
function reliefFor(piece) {
  if (piece.id === "eye") return (
    <g clip-path="url(#clip-eye)">
      <path class="art-stroke" d="M 370 514 C 425 511 456 472 506 476 C 557 478 590 515 650 513 C 692 512 718 495 744 476"/>
      <path class="art-stroke" d="M 370 546 C 425 543 456 504 506 508 C 557 510 590 547 650 545 C 692 544 718 527 744 508"/>
      <path class="art-highlight" d="M 370 504 C 425 501 456 462 506 466 C 557 468 590 505 650 503 C 692 502 718 485 744 466"/>
      <path class="art-highlight" d="M 370 536 C 425 533 456 494 506 498 C 557 500 590 537 650 535 C 692 534 718 517 744 498"/>
      <ellipse class="art-eye" cx="548" cy="526" rx="43" ry="36"/>
      <ellipse class="art-eye-core" cx="548" cy="526" rx="17" ry="17"/>
      <path class="art-highlight" d="M 493 479 Q 548 456 602 479"/>
    </g>);
  if (piece.id === "left-hook") return (<g clip-path="url(#clip-hook)"><path class="art-stroke" d="M 468 685 L 468 739 C 468 783 409 799 391 765"/><path class="art-highlight" d="M 480 682 L 480 736 C 480 769 437 785 413 762"/></g>);
  if (piece.id === "right-spiral") return (<g clip-path="url(#clip-spiral)"><path class="art-stroke" d="M 645 760 C 619 760 608 728 630 712 C 655 694 686 712 681 740 C 676 773 638 791 611 772"/><path class="art-highlight" d="M 644 750 C 629 750 625 730 639 722 C 653 714 668 724 665 739"/></g>);
  if (piece.id === "loop") return (<path class="art-highlight" d="M 514 340 C 512 273 559 205 630 204 C 696 203 761 264 751 349"/>);
  return null;
}
function pieceGroup(piece, reference=false) {
  const p = piece.pivot || pivotOf(piece);
  const t = reference ? 0 : piece.turnNow;
  const x = reference ? p.x : piece.x;
  const y = reference ? p.y : piece.y;
  const s = reference ? 1 : piece.onBoard ? 1 : piece.thumbScale;
  const cls = reference ? "piece ref-piece" : `piece${selected === piece.id ? " selected" : ""}`;
  return (
    <g key={piece.id} class={cls} data-piece={piece.id}
       transform={`translate(${x} ${y}) rotate(${t}) scale(${s}) translate(${-p.x} ${-p.y})`}>
      <path class="piece-surface" d={shapePath(piece)}/>
      {reliefFor(piece)}
      <path class="piece-edge" d={shapePath(piece)}/>
    </g>
  );
}

function renderBoard() {
  render(showReference ? pieces.map(p => pieceGroup(p, true)) : null, referenceLayer);
  render(pieces.filter(p => p.onBoard).map(p => pieceGroup(p)), piecesLayer);
  render(pieces.map(p => (
    <path key={p.id} class={hintId === p.id ? "slot hinted" : "slot"} data-slot={p.id} d={shapePath(p)}/>
  )), slotsLayer);
}

function cardSvg(piece) {
  const b = boundsOf(piece), pad = Math.max(10, Math.max(b.w,b.h)*.08);
  const vb = `${b.x-pad} ${b.y-pad} ${b.w+pad*2} ${b.h+pad*2}`;
  return (
    <svg class="card-shape" viewBox={vb} aria-hidden="true">
      <defs>
        <linearGradient id={`miniGold-${piece.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#f0cf72"/><stop offset=".52" stop-color="#c18c37"/><stop offset="1" stop-color="#81551f"/>
        </linearGradient>
      </defs>
      <path d={shapePath(piece)} fill={`url(#miniGold-${piece.id})`} stroke="#f3d88d" stroke-width="7" stroke-linejoin="round"/>
      {piece.id === "eye" && <>
        <ellipse cx="548" cy="526" rx="43" ry="36" fill="#b8832c" stroke="#f5dd99" stroke-width="7"/>
        <ellipse cx="548" cy="526" rx="16" ry="16" fill="#563a19" stroke="#f4d67e" stroke-width="7"/>
      </>}
    </svg>
  );
}

function renderTray() {
  render(pieces.map((p, i) => (
    <button key={p.id} type="button" class={`piece-card${p.id===selected?" selected":""}${p.solved?" solved":""}`}
            data-card={p.id} role="listitem" aria-pressed={p.id===selected} aria-label={p.name + (p.solved ? ", placed" : "")}>
      {cardSvg(p)}
      <span class="card-title"><span>{p.name}</span><small>{String(i+1).padStart(2,"0")}</small></span>
    </button>
  )), tray);
}

function setMessage(text, state="idle") {
  status.dataset.state = state;
  statusText.textContent = text;
  announcer.textContent = text;
}
function updateScore() {
  solvedCount = pieces.filter(p=>p.solved).length;
  score.textContent = String(solvedCount);
  if (solvedCount === pieces.length) {
    finishOverlay.classList.add("visible");
    setMessage("The pendant is whole again.", "success");
  }
}
function pointInWorld(clientX,clientY) {
  const pt = board.createSVGPoint();
  pt.x = clientX; pt.y = clientY;
  const matrix = world.getScreenCTM();
  if (!matrix) return {x:0,y:0};
  const q = pt.matrixTransform(matrix.inverse());
  return {x:q.x,y:q.y};
}
function isOnBoard(clientX,clientY) {
  const r = board.getBoundingClientRect();
  return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
}
function normalizeTurn(turn) { return ((turn % 360) + 360) % 360; }
function returnToTray(piece) {
  piece.onBoard = false;
  piece.solved = false;
  piece.x = piece.trayX;
  piece.y = piece.trayY;
}
function trySnap(piece) {
  const target = pivotOf(piece);
  const dist = Math.hypot(piece.x-target.x,piece.y-target.y);
  const angle = normalizeTurn(piece.turnNow);
  if (dist <= 28 && angle === 0) {
    piece.x = target.x; piece.y = target.y; piece.turnNow = 0;
    piece.onBoard = true; piece.solved = true;
    selected = null; hintId = null;
    renderTray(); renderBoard(); updateScore();
    if (solvedCount < pieces.length) setMessage(`${piece.name} found its seam. Keep following the lines.`, "success");
    return true;
  }
  if (dist <= 42 && angle !== 0) setMessage("Close — rotate this piece to fit.", "error");
  else if (dist <= 42) setMessage("That fragment belongs somewhere else. Try another outline.", "error");
  else setMessage("Not quite. Follow the matching cuts and try again.", "error");
  return false;
}
function selectPiece(id) {
  const p = pieces.find(x=>x.id===id);
  if (!p || p.solved) return;
  selected = id;
  document.querySelectorAll(".piece-card").forEach(el=>{
    const yes = el.dataset.card===id;
    el.classList.toggle("selected",yes); el.setAttribute("aria-pressed",String(yes));
  });
  renderBoard();
  setMessage(`${p.name} selected. Rotate if needed, then place it on the board.`);
}
function rotateSelected() {
  const p = pieces.find(x=>x.id===selected);
  if (!p || p.solved) { setMessage("Select a loose piece first."); return; }
  p.turnNow = normalizeTurn(p.turnNow+90);
  renderBoard(); renderTray();
  setMessage(`${p.name} turned ${p.turnNow}°.`, "idle");
}
function showHint() {
  let p = pieces.find(x=>x.id===selected && !x.solved);
  if (!p) p = pieces.find(x=>x.id==="eye" && !x.solved) || pieces.find(x=>!x.solved);
  if (!p) return;
  selected = p.id; hintId = p.id;
  renderTray(); renderBoard();
  setMessage(`Look for the outline of the ${p.name.toLowerCase()}.`, "idle");
  clearTimeout(hintTimer);
  hintTimer = setTimeout(()=>{hintId=null;renderBoard();},2400);
}
function onTrayPointerDown(event) {
  const card = event.target.closest("[data-card]");
  if (!card) return;
  const p = pieces.find(x=>x.id===card.dataset.card);
  if (!p || p.solved) return;
  event.preventDefault();
  selectPiece(p.id);
  const w = pointInWorld(event.clientX,event.clientY);
  activeDrag = {id:p.id, fromTray:!p.onBoard, offset:p.onBoard?{x:w.x-p.x,y:w.y-p.y}:{x:0,y:0}, pointerId:event.pointerId};
  if (p.onBoard) { p.dragging=true; }
  setMessage(`Moving ${p.name.toLowerCase()}…`);
}
function onBoardPointerDown(event) {
  const group = event.target.closest("[data-piece]");
  if (group) {
    const p = pieces.find(x=>x.id===group.dataset.piece);
    if (!p || p.solved) return;
    event.preventDefault(); event.stopPropagation();
    selected = p.id;
    const w = pointInWorld(event.clientX,event.clientY);
    activeDrag = {id:p.id,fromTray:false,offset:{x:w.x-p.x,y:w.y-p.y},pointerId:event.pointerId};
    p.dragging = true; renderTray(); setMessage(`Moving ${p.name.toLowerCase()}…`);
    return;
  }
  const p = pieces.find(x=>x.id===selected && !x.solved);
  if (!p) return;
  event.preventDefault();
  const w = pointInWorld(event.clientX,event.clientY);
  p.x=w.x; p.y=w.y; p.onBoard=true;
  if (!trySnap(p)) returnToTray(p);
  renderTray(); renderBoard();
}
function onPointerMove(event) {
  if (!activeDrag || (activeDrag.pointerId!=null && event.pointerId!==activeDrag.pointerId)) return;
  const p=pieces.find(x=>x.id===activeDrag.id); if(!p) return;
  const w=pointInWorld(event.clientX,event.clientY);
  p.x=w.x-activeDrag.offset.x; p.y=w.y-activeDrag.offset.y; p.onBoard=true;
  renderBoard();
}
function onPointerUp(event) {
  if (!activeDrag || (activeDrag.pointerId!=null && event.pointerId!==activeDrag.pointerId)) return;
  const p=pieces.find(x=>x.id===activeDrag.id); const d=activeDrag; activeDrag=null;
  if (!p) return;
  p.dragging=false;
  if (isOnBoard(event.clientX,event.clientY)) {
    const w=pointInWorld(event.clientX,event.clientY);
    p.x=w.x-d.offset.x; p.y=w.y-d.offset.y; p.onBoard=true;
    if (!trySnap(p)) returnToTray(p);
  } else if (d.fromTray) {
    p.onBoard=false; p.x=p.trayX; p.y=p.trayY;
    setMessage(`${p.name} is still loose. Drag it onto the shadow when ready.`);
  }
  renderTray(); renderBoard(); updateScore();
}
function resetGame() {
  const turns={"left-cap":90,"left-flank":270,"top-key":180,"right-flank":90,"right-cap":270,"eye":0,"left-hook":270,"right-spiral":180,"tip":90,"loop":270};
  pieces.forEach(p=>{
    p.pivot = p.pivot || pivotOf(p); p.solved=false; p.onBoard=false; p.turnNow=turns[p.id];
    p.thumbScale=thumbScaleFor(p);
  });
  const centers=[[205,182],[515,182],[205,362],[515,362],[205,542],[515,542],[205,722],[515,722],[205,902],[515,902]];
  pieces.forEach((p,i)=>{
    const b=boundsOf(p); const px=p.pivot.x, py=p.pivot.y;
    const rootX=centers[i][0], rootY=centers[i][1];
    const worldX=(rootX-30)/.72+90, worldY=(rootY-145)/.72+175;
    p.trayX=worldX; p.trayY=worldY; p.x=worldX; p.y=worldY;
  });
  // Shuffle the tray order; the board's fixed slot sequence remains stable.
  for(let i=pieces.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pieces[i],pieces[j]]=[pieces[j],pieces[i]];}
  selected=null; hintId=null; showReference=false; activeDrag=null;
  document.getElementById("reference").setAttribute("aria-pressed","false");
  document.getElementById("reference").textContent="Show reference";
  finishOverlay.classList.remove("visible");
  renderTray(); renderBoard(); updateScore();
  setMessage("Choose a piece. The eye is a good place to begin.");
}
function thumbScaleFor(piece) {
  const b=boundsOf(piece);
  return Math.min(.38, 145/(.72*b.w), 67/(.72*b.h));
}
function nudge(dx,dy) {
  const p=pieces.find(x=>x.id===selected && !x.solved);
  if(!p) return;
  if(!p.onBoard){p.onBoard=true;p.x=532;p.y=570;}
  p.x+=dx;p.y+=dy;renderBoard();
}
tray.addEventListener("pointerdown",onTrayPointerDown);
board.addEventListener("pointerdown",onBoardPointerDown);
window.addEventListener("pointermove",onPointerMove);
window.addEventListener("pointerup",onPointerUp);
window.addEventListener("pointercancel",onPointerUp);
document.getElementById("rotate").addEventListener("click",rotateSelected);
document.getElementById("hint").addEventListener("click",showHint);
document.getElementById("reference").addEventListener("click",event=>{
  showReference=!showReference;
  event.currentTarget.setAttribute("aria-pressed",String(showReference));
  event.currentTarget.textContent=showReference?"Hide reference":"Show reference";
  renderBoard(); setMessage(showReference?"A faint solved silhouette is shown behind the board.":"Reference hidden. The outline is yours to solve.");
});
document.getElementById("replay").addEventListener("click",resetGame);
document.addEventListener("keydown",event=>{
  if(event.key.toLowerCase()==="r"){event.preventDefault();rotateSelected();}
  if(event.key==="Escape"){
    if(activeDrag){const p=pieces.find(x=>x.id===activeDrag.id);if(p)returnToTray(p);activeDrag=null;renderBoard();renderTray();}
    selected=null;renderBoard();renderTray();setMessage("Selection cleared. Choose another fragment.");
  }
  if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(event.key)){
    event.preventDefault();const step=event.shiftKey?3:14;
    nudge(event.key==="ArrowLeft"?-step:event.key==="ArrowRight"?step:0,event.key==="ArrowUp"?-step:event.key==="ArrowDown"?step:0);
  }
  if(event.key==="Enter" && selected){
    const p=pieces.find(x=>x.id===selected&&!x.solved);if(!p)return;
    if(!p.onBoard){p.onBoard=true;p.x=532;p.y=570;renderBoard();setMessage("Piece on the table. Nudge with the arrow keys, then press Enter to try.");return;}
    if(!trySnap(p))returnToTray(p);renderBoard();renderTray();updateScore();
  }
});
resetGame();
