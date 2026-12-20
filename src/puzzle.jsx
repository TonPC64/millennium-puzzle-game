import { seat, shifted, placement } from './motion';
import { model, stages, mmPerUnit } from './model';
import { render } from 'preact';

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const viewport=document.querySelector('#viewport');
const scoreEl=document.querySelector('#score');
const statusText=document.querySelector('#statusText');
const selectedName=document.querySelector('#selectedName');
const selectedCopy=document.querySelector('#selectedCopy');
const pieceCount=document.querySelector('#pieceCount');
const sceneMode=document.querySelector('#sceneMode');
const sequenceStep=document.querySelector('#sequenceStep');
const autoplayButton=document.querySelector('#autoplayButton');
const raycaster=new THREE.Raycaster();
const ndc=new THREE.Vector2();
const dragPlane=new THREE.Plane(new THREE.Vector3(0,0,1),0);
const hitPoint=new THREE.Vector3();
const dragOffset=new THREE.Vector3();
let selected=null,dragging=null,showTarget=true,solved=0,animations=[],cameraTouched=false,stepPlaying=false;

const scene=new THREE.Scene(); scene.background=new THREE.Color('#0a0e12');
const camera=new THREE.PerspectiveCamera(35,1,.1,500); camera.position.set(0,1.25,18.2);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5)); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const studio=new RoomEnvironment();
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(studio,.035).texture;
scene.environmentIntensity=.52;
studio.dispose();pmrem.dispose();
viewport.appendChild(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.dampingFactor=.075; controls.enablePan=true; controls.minDistance=8; controls.maxDistance=34; controls.target.set(0,0,0); controls.rotateSpeed=.65; controls.zoomSpeed=.8; controls.panSpeed=.72; controls.touches.ONE=THREE.TOUCH.ROTATE; controls.touches.TWO=THREE.TOUCH.DOLLY_PAN; controls.addEventListener('start',()=>{cameraTouched=true;});
scene.add(new THREE.HemisphereLight(0xffedca,0x101b22,1.25));
const key=new THREE.DirectionalLight(0xffefc3,2.65); key.position.set(-5,7,9); key.castShadow=true; key.shadow.mapSize.set(1536,1536); key.shadow.camera.left=-11;key.shadow.camera.right=11;key.shadow.camera.top=11;key.shadow.camera.bottom=-11;key.shadow.bias=-.0003;scene.add(key);
const fill=new THREE.DirectionalLight(0xc7dbec,1.05);fill.position.set(7,2,5);scene.add(fill);
const rim=new THREE.PointLight(0xffbe56,42,22,2);rim.position.set(-3.8,4.7,4.2);scene.add(rim);
const warm=new THREE.PointLight(0xf2d590,24,20,2);warm.position.set(4,-3,7);scene.add(warm);
const modelRoot=new THREE.Group();modelRoot.name='Millennium Puzzle — assembled reference';scene.add(modelRoot);
const targetRoot=new THREE.Group();targetRoot.name='Ghost target';scene.add(targetRoot);
const pieceRoot=new THREE.Group();pieceRoot.name='Interlocking pieces';modelRoot.add(pieceRoot);
const gold=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.83,roughness:.30});
const seamMaterial=new THREE.LineBasicMaterial({color:0x61360b,transparent:true,opacity:.72});
const slotLineMat=new THREE.LineBasicMaterial({color:0xffd66a,transparent:true,opacity:.82,depthTest:false,depthWrite:false});
const highlight=new THREE.LineBasicMaterial({color:0xffffff,depthTest:false,transparent:true});
const sculta=new URLSearchParams(location.search).get('model')==='sculta';
const {defs,faces}=model(sculta?(await new GLTFLoader().loadAsync('./sculta.glb')).scene:null);
if(sculta)document.querySelector('.scene-label strong').textContent='Millennium Puzzle · Sculta';
const assemblySequence=stages.flat();

const marker=new THREE.Mesh(new THREE.SphereGeometry(.135,16,12),
  new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,transparent:true}));
marker.renderOrder=11;marker.visible=false;scene.add(marker);
let looseFootprint;
function makePiece({number,name,stage,group,face,guides}){
  const {rotation,matrix}=faces[face];
  const inverse=matrix.clone().invert();
  const parts=group.children.map(part=>{
    part.updateMatrix();
    const g=part.geometry.index?part.geometry.toNonIndexed():part.geometry;
    g.deleteAttribute('uv');
    if(!g.hasAttribute('color')){
      const color=new THREE.Uint8BufferAttribute(new Uint8Array(g.attributes.position.count*3),3,true);
      for(let i=0;i<color.count;i++)color.setXYZ(i,part.tint.r,part.tint.g,part.tint.b);
      g.setAttribute('color',color);
    }
    return g.applyMatrix4(part.matrix).applyMatrix4(inverse);
  });
  const geometry=mergeGeometries(parts);
  geometry.computeBoundingBox();
  const center=geometry.boundingBox.getCenter(new THREE.Vector3());
  geometry.translate(-center.x,-center.y,-center.z);
  const position=center.clone().applyMatrix4(matrix);
  const piece=new THREE.Mesh(geometry,gold);
  piece.name=name;piece.castShadow=piece.receiveShadow=true;
  piece.rotation.order='YXZ';
  const target={...position,rx:rotation.x,ry:rotation.y,rz:rotation.z,scale:1};
  const slot=new THREE.Group();
  slot.position.copy(seat(number,target));slot.rotation.copy(rotation);
  for(const guide of guides){
    const points=guide.map(p=>p.applyMatrix4(inverse).sub(center));
    slot.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),slotLineMat));
  }
  targetRoot.add(slot);
  const reverse=[1,2,4,6,7,8,12,13,15,16,18,19,21,24,25,27,28,32].includes(number);
  const pitch=number===28 ? .93 : number===31 ? -1.12 : -.67-.1*(number%3);
  const yaw=(number%2?1:-1)*(.24+.04*(number%4));
  const scatter={x:0,y:0,z:4.45,rx:pitch+(reverse?Math.PI:0),ry:yaw,rz:[31,33,28,7,4,9].includes(number)?0:(number%4)*Math.PI/2,scale:1};
  piece.userData={pieceId:String(number),stage,solved:false,locked:false,scatter,target,pitch};
  piece.rotation.set(scatter.rx,scatter.ry,scatter.rz);
  if(sculta){
    // Keep the sharp Sculta seams visible without baking lines into the GLB.
    const edges=new THREE.EdgesGeometry(parts[0],36);
    edges.translate(-center.x,-center.y,-center.z);
    const seams=new THREE.LineSegments(edges,seamMaterial);
    seams.matrixAutoUpdate=false;
    seams.matrix=piece.matrix;
    scene.add(seams);
  }
  pieceRoot.add(piece);
  return piece;
}
const pieces=defs.map(makePiece);
if(stages.length!==12||assemblySequence.length!==33||pieces.length!==33||
   new Set(assemblySequence).size!==pieces.length||assemblySequence.some(id=>!pieces[id-1])||
   assemblySequence[0]!==31||assemblySequence.at(-1)!==33||
   pieces.some(p=>!p.geometry.boundingBox.getSize(new THREE.Vector3()).toArray().every(v=>v>0)||
     !Object.values(p.userData.target).every(Number.isFinite))){
  throw new Error('Expected 33 numbered meshes with valid seats in the twelve walkthrough stages.');
}
function arrangeLoosePieces(){
  // Leave the center open for the growing pendant. Split rows flank the target.
  const rows=[
    [[32,6,21,3,8,16,26]],
    [[31,19],[33,7,10]],
    [[25,4,28],[9,30,12]],
    [[15,17,2,20,24,22,27]],
    [[5,14,11,29,13,23,18,1]]
  ];
  const ids=rows.flat(2);
  if(ids.length!==pieces.length||new Set(ids).size!==pieces.length)throw Error('Invalid tray layout');
  const gap=.42,clearance=3.95;
  const sizes=pieces.map(p=>p.geometry.boundingBox.clone()
    .applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(p.rotation)).getSize(new THREE.Vector3()));
  const heights=rows.map(row=>Math.max(...row.flat().map(id=>sizes[id-1].y)));
  const height=heights.reduce((a,b)=>a+b)+gap*(rows.length-1);
  let top=height/2,width=0;
  rows.forEach((row,i)=>{
    row.forEach((ids,j)=>{
      const span=ids.reduce((w,id)=>w+sizes[id-1].x+gap,-gap);
      let x=row.length===1 ? -span/2 : j===0 ? -clearance-span : clearance;
      width=Math.max(width,2*Math.abs(x),2*Math.abs(x+span));
      for(const id of ids){
        const piece=pieces[id-1],scatter=piece.userData.scatter;
        scatter.x=x+sizes[id-1].x/2;
        scatter.y=top-heights[i]/2;
        piece.position.copy(scatter);
        x+=sizes[id-1].x+gap;
      }
    });
    top-=heights[i]+gap;
  });
  looseFootprint={width,height};
}
arrangeLoosePieces();

document.querySelector('#total').textContent='/ '+pieces.length+' joined';
document.querySelector('#modeled').textContent=pieces.length+' modeled';
const chips=document.querySelector('#piecesList');
render(pieces.map((piece, i) => (
  <button type="button" class="piece-chip" data-chip={piece.userData.pieceId}>
    <i>{String(i + 1).padStart(2, '0')}</i><span>{piece.name}</span>
  </button>
)), chips);
function nextSequencePiece(){const id=assemblySequence[solved];return id?pieces.find(p=>p.userData.pieceId===String(id)):null;}
function updateSequenceHud(){
  const next=nextSequencePiece();
  sequenceStep.textContent=next?`STAGE ${next.userData.stage}/${stages.length} · #${next.userData.pieceId} ${next.name.toUpperCase()}`:'ALL JOINTS LOCKED · SOLID PYRAMID';
  targetRoot.children.forEach((guide,i)=>{
    const active=pieces[i]===selected;
    guide.visible=!pieces[i].userData.solved&&(active||pieces[i]===next);
    for(const line of guide.children){
      line.material=active?highlight:slotLineMat;
      line.renderOrder=active?22:20;
    }
  });
}
function updateScore(){
  solved=pieces.filter(p=>p.userData.solved).length;
  scoreEl.textContent=String(solved);
  targetRoot.visible=showTarget&&solved<pieces.length;
  pieceCount.textContent=solved===pieces.length?'all joined':`${pieces.length-solved} loose`;
  document.querySelectorAll('[data-chip]').forEach(el=>{const p=pieces.find(x=>x.userData.pieceId===el.dataset.chip);el.classList.toggle('done',!!p?.userData.solved);el.classList.toggle('active',selected===p);});
  updateSequenceHud();updateStepButton();
  if(solved===pieces.length){frame(true);setStatus('All 33 puzzle pieces are joined. The Eye plate closes the center. Orbit around the finished pendant or download the 3D model.','success');sceneMode.textContent='SOLID · ASSEMBLED';}
}
function setStatus(text,state='idle'){document.querySelector('#status').dataset.state=state;statusText.textContent=text;}
function selectPiece(piece){
  selected=piece;
  if(piece)marker.position.copy(targetRoot.children[+piece.userData.pieceId-1].position);
  document.querySelectorAll('[data-chip]').forEach(el=>el.classList.toggle('active',pieces.find(p=>p.userData.pieceId===el.dataset.chip)===piece));
  document.querySelector('#rotatePiece').disabled=!piece||piece.userData.solved||stepPlaying;
  document.querySelector('#flipPiece').disabled=!piece||piece.userData.solved||stepPlaying;
  selectedName.textContent=piece?`#${piece.userData.pieceId} ${piece.name}`:'Choose a piece';
  document.querySelector('#scenePieceName').textContent=piece?piece.name:'Select a fragment';
  selectedCopy.textContent=piece?(piece.userData.solved?'This fragment is locked into the pendant.':'Drag it to the white dot. It locks automatically when it fits.'):'Tap a gold fragment to select it. Turn or flip it, then drag it into place.';
  updateSequenceHud();
  const next=nextSequencePiece();
  if(piece&&next&&piece!==next&&!piece.userData.solved)setStatus(`Step ${solved+1}: ${next.name} is next.`, 'idle');
}
let pendingStep;
function animatePiece(piece,goal,duration,lockOnFinish=false){
  const start={...piece.position,scale:piece.scale.x,rx:piece.rotation.x,ry:piece.rotation.y,rz:piece.rotation.z};
  animations=animations.filter(a=>a.piece!==piece);
  animations.push({piece,start,lockOnFinish,goal,startTime:performance.now(),duration});
}
function nextFrame(){
  const frame=pendingStep.frames.shift();
  if(!frame){
    const {piece}=pendingStep;
    pendingStep=null;
    piece.userData.solved=piece.userData.locked=true;
    finishStep(piece);
    return;
  }
  for(const [id,offset] of Object.entries(frame.poses)){
    const piece=pieces[id-1];
    animatePiece(piece,shifted(piece.userData.target,offset),frame.ms);
  }
}
function animateAll(mode){
  pendingStep=null;stepPlaying=false;animations=[];
  selectPiece(null);dragging=null;controls.enabled=true;
  const toScatter=mode==='scatter';
  if(toScatter)frame(false);
  for(const p of pieces){p.userData.solved=false;p.userData.locked=false;animatePiece(p,toScatter?p.userData.scatter:p.userData.target,760,!toScatter);}
  sceneMode.textContent=toScatter?'SCATTERED FRAGMENTS · ORBIT TO INSPECT':'REASSEMBLING THE PENDANT';
  updateScore();setStatus(toScatter?'Fragments scattered across the scene. Each piece locks automatically when it snaps into place.':'The pieces are snapping into the assembly.');
}
function updateAnimations(now){
  animations=animations.filter(a=>{
    const t=THREE.MathUtils.clamp((now-a.startTime)/a.duration,0,1),e=1-Math.pow(1-t,3);
    a.piece.scale.setScalar(THREE.MathUtils.lerp(a.start.scale,a.goal.scale,e));
    a.piece.position.set(THREE.MathUtils.lerp(a.start.x,a.goal.x,e),THREE.MathUtils.lerp(a.start.y,a.goal.y,e),THREE.MathUtils.lerp(a.start.z,a.goal.z,e));
    a.piece.rotation.set(THREE.MathUtils.lerp(a.start.rx,a.goal.rx,e),THREE.MathUtils.lerp(a.start.ry,a.goal.ry,e),THREE.MathUtils.lerp(a.start.rz,a.goal.rz,e));
    if(t===1&&a.lockOnFinish){
      a.piece.userData.solved=true;
      a.piece.userData.locked=true;
    }
    return t<1;
  });
  if(!animations.length&&pendingStep)nextFrame();
  if(!animations.length&&sceneMode.textContent==='REASSEMBLING THE PENDANT'){sceneMode.textContent='ASSEMBLED · DRAG TO INSPECT';updateScore();}
}
function pointerNdc(event){const r=renderer.domElement.getBoundingClientRect();ndc.x=((event.clientX-r.left)/r.width)*2-1;ndc.y=-((event.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(ndc,camera);}
function pickPiece(event){
  pointerNdc(event);
  const hit=raycaster.intersectObjects(pieces,false).find(h=>!h.object.userData.solved);
  if(hit)return hit.object;
  if(event.pointerType!=='touch')return;
  // Let a finger grab the center of narrow rails and open forks.
  let nearest,limit=16;
  for(const piece of pieces){
    if(piece.userData.solved)continue;
    const p=piece.position.clone().project(camera);
    const d=Math.hypot((p.x-ndc.x)*viewport.clientWidth,(p.y-ndc.y)*viewport.clientHeight)/2;
    if(d<limit){nearest=piece;limit=d;}
  }
  return nearest;
}
function dragWorldPoint(event){
  pointerNdc(event);
  return raycaster.ray.intersectPlane(dragPlane,hitPoint);
}
function snapCheck(piece){
  const t=targetRoot.children[+piece.userData.pieceId-1].position;
  const screen=piece.position.clone().project(camera),targetScreen=new THREE.Vector3(t.x,t.y,t.z).project(camera);
  const distance=Math.hypot((screen.x-targetScreen.x)*viewport.clientWidth,(screen.y-targetScreen.y)*viewport.clientHeight)/2;
  if(distance>=Math.max(18,viewport.clientWidth*.033)){setStatus('Move the piece closer to its matching recess.');return;}
  const next=nextSequencePiece();
  if(!next||piece!==next){
    const nextName=next?.name||'no more pieces';
    animatePiece(piece,piece.userData.scatter,420,false);
    if(next)selectPiece(next);
    setStatus(`Sequence step ${solved+1}: place ${nextName} first.`);
    return;
  }
  const faceUp=Math.cos(piece.rotation.x-piece.userData.pitch)>.99;
  if(!faceUp||Math.cos(piece.rotation.z)<.99){setStatus(faceUp?'Use Turn Z to align the outline.':'Flip X to place the front face outward.');return;}
  placePiece(piece,260);
}
function placePiece(piece,duration){
  stepPlaying=true;
  updateStepButton();
  selectPiece(piece);
  const id=+piece.userData.pieceId;
  pendingStep={piece,frames:placement(id,duration)};
  nextFrame();
  const action={
    1:'Join the latch to #23 and slide both into the front.',
    13:'Pass the key through #28 and seat the bracket.',
    18:'Turn the pin 90°, extend the slider and capture the triangle.',
    24:'Insert the center bolt and turn it 180°.',
    6:'Slide the center bolt into the rear tongue.',
    7:'Push the front latch into place.',
    11:'Slide the three tip pieces into the body.',
  }[id];
  setStatus(action||`Placing ${piece.name}…`);
}
function updateStepButton(){
  const done=solved===pieces.length;
  autoplayButton.disabled=stepPlaying||done;
  autoplayButton.classList.toggle('step-active',stepPlaying);
  autoplayButton.setAttribute('aria-label',stepPlaying?`Playing step ${solved+1} of ${pieces.length}`:done?'Assembly complete':'Play next piece');
  autoplayButton.title=stepPlaying?'Placing the current piece':done?'All pieces are locked':'Play one step (A)';
}
function finishStep(piece){
  stepPlaying=false;
  selectPiece(null);
  updateScore();
  const next=nextSequencePiece();
  if(next)setStatus(`${piece.name} is locked. Next up is #${next.userData.pieceId} ${next.name}.`,'success');
  if(navigator.vibrate)navigator.vibrate(16);
}
function playNextStep(){
  if(stepPlaying||dragging)return;
  if(animations.length){setStatus('Wait for the current move to finish before playing the next step.');return;}
  const next=nextSequencePiece();
  if(!next){updateStepButton();setStatus('All 33 pieces are locked. The pyramid is solid.','success');return;}
  placePiece(next,560);
}
renderer.domElement.addEventListener('pointerdown',event=>{if(stepPlaying){setStatus('Wait for this step to lock before manual control.');return;}if(animations.length>0||dragging||event.isPrimary===false||event.button>0)return;const p=pickPiece(event);if(!p||p.userData.solved)return;event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();selectPiece(p);pointerNdc(event);dragPlane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),p.position);const pos=dragWorldPoint(event);if(!pos)return;dragOffset.copy(p.position).sub(pos);dragging={piece:p,pointerId:event.pointerId};controls.enabled=false;try{renderer.domElement.setPointerCapture?.(event.pointerId);}catch{}setStatus(`Moving ${p.name}. Drop it near its matching silhouette.`);},{capture:true});
function onPointerMove(event){if(!dragging||event.pointerId!==dragging.pointerId)return;const p=dragging.piece;const pos=dragWorldPoint(event);if(pos)p.position.copy(pos).add(dragOffset);}
renderer.domElement.addEventListener('pointermove',onPointerMove);
window.addEventListener('pointerup',event=>{if(!dragging||event.pointerId!==dragging.pointerId)return;const p=dragging.piece;dragging=null;controls.enabled=true;snapCheck(p);});
window.addEventListener('pointercancel',()=>{dragging=null;controls.enabled=true;});
document.querySelector('#rotatePiece').addEventListener('click',()=>{if(stepPlaying){setStatus('Wait for this step to lock before manual control.');return;}if(!selected)return;selected.rotation.z+=Math.PI/2;setStatus(`${selected.name} rotated 90° around the face.`);});
document.querySelector('#flipPiece').addEventListener('click',()=>{if(stepPlaying){setStatus('Wait for this step to lock before manual control.');return;}if(!selected)return;selected.rotation.x+=Math.PI;setStatus(`${selected.name} flipped. Flip again to show its face.`);});
autoplayButton.addEventListener('click',playNextStep);
document.querySelector('#hintPiece').addEventListener('click',()=>{showTarget=true;targetRoot.visible=solved<pieces.length;document.querySelector('#showTarget').setAttribute('aria-pressed','true');document.querySelector('#showTarget').textContent='Target on';const next=nextSequencePiece();if(next)selectPiece(next);setStatus(next?`Step ${solved+1}: drag ${next.name} to the white dot.`:'The pyramid is complete and solid.');});
document.querySelector('#assembleAll').addEventListener('click',()=>animateAll('assembled'));
document.querySelector('#scatterAll').addEventListener('click',()=>animateAll('scatter'));
document.querySelector('#showTarget').addEventListener('click',event=>{showTarget=!showTarget;targetRoot.visible=showTarget&&solved<pieces.length;event.currentTarget.textContent=showTarget?'Target on':'Target off';event.currentTarget.setAttribute('aria-pressed',String(showTarget));setStatus(showTarget?'The ghost assembly is visible beneath the fragments.':'Target hidden. Use Hint to show it again.');});
const viewShell=document.querySelector('.viewport-shell');
const fullscreenToggle=document.querySelector('#fullscreenToggle');
function setFullscreenMode(active){
  document.body.classList.toggle('fullscreen-mode',active);
  viewShell.classList.toggle('fullscreen-fallback',active&&!document.fullscreenElement);
  fullscreenToggle.textContent=active?'Exit fullscreen':'Fullscreen';
  fullscreenToggle.setAttribute('aria-pressed',String(active));
  setTimeout(resize,60);
}
fullscreenToggle.addEventListener('click',async()=>{
  if(document.fullscreenElement===viewShell){await document.exitFullscreen();return;}
  if(viewShell.classList.contains('fullscreen-fallback')){setFullscreenMode(false);return;}
  try{if(viewShell.requestFullscreen)await viewShell.requestFullscreen({navigationUI:'hide'});else setFullscreenMode(true);}
  catch{setFullscreenMode(true);}
});
document.addEventListener('fullscreenchange',()=>setFullscreenMode(document.fullscreenElement===viewShell));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&viewShell.classList.contains('fullscreen-fallback'))setFullscreenMode(false);});
document.querySelector('#resetView').addEventListener('click',()=>{cameraTouched=false;controls.target.set(0,0,0);fitCamera();controls.update();setStatus('Camera reset to frame all puzzle pieces.');});
document.querySelector('#downloadModel').addEventListener('click',()=>{setStatus('Preparing the GLB model…');const output=modelRoot.clone();output.scale.setScalar(mmPerUnit/1000);new GLTFExporter().parse(output,result=>{const blob=new Blob([result],{type:'model/gltf-binary'});const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=sculta?'millennium-puzzle-sculta.glb':'millennium-puzzle-study.glb';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);setStatus('Downloaded the current 3D scene as a GLB model.','success');},err=>setStatus(`Export failed: ${err.message||err}`),{binary:true,onlyVisible:true});});
chips.addEventListener('click',event=>{if(animations.length)return;const chip=event.target.closest('[data-chip]');if(!chip)return;const p=pieces.find(x=>x.userData.pieceId===chip.dataset.chip);if(!p||p.userData.solved)return;selectPiece(p);});
document.addEventListener('keydown',event=>{if(event.key.toLowerCase()==='a'){playNextStep();return;}if(stepPlaying&&['r','f'].includes(event.key.toLowerCase())){setStatus('Wait for this step to lock before manual control.');return;}if(event.key.toLowerCase()==='r'&&selected){selected.rotation.z+=Math.PI/2;setStatus(`${selected.name} rotated 90° around the face.`);}if(event.key.toLowerCase()==='f'&&selected){selected.rotation.x+=Math.PI;setStatus(`${selected.name} flipped over.`);}if(event.key==='Escape'){selectPiece(null);setStatus('Selection cleared.');}});
function frame(complete){
  cameraTouched=false;controls.target.set(0,complete ? .38 : 0,0);
  const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
  const halfHeight=complete?4.95:Math.max(8.3,looseFootprint.height/2+1);
  const halfWidth=complete?5.55:Math.max(7.65,looseFootprint.width/2+.8);
  const distance=Math.max(halfHeight,halfWidth/camera.aspect)/tan+(complete?2:4.45);
  controls.maxDistance=complete?Math.max(34,distance*1.7):Math.max(distance+4,distance*1.25);
  camera.far=Math.max(500,controls.maxDistance*3);camera.updateProjectionMatrix();
  camera.position.set(complete ? .45 : 0,complete ? .31 : .19,1).normalize().multiplyScalar(distance).add(controls.target);
  camera.up.set(complete ? -.04 : 0,1,0).normalize();
  controls.update();
}
function fitCamera(){frame(solved===pieces.length);}
function resize(){const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=35;if(!cameraTouched)fitCamera();camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
function countTriangles(root){let n=0;root.traverse(o=>{if(o.isMesh&&o.geometry){const g=o.geometry;n+=g.index?g.index.count/3:g.attributes.position.count/3;}});return Math.round(n);}
document.querySelector('#triangles').textContent=`${countTriangles(modelRoot).toLocaleString()} TRIANGLES`;
renderer.setAnimationLoop(now=>{updateAnimations(now);marker.visible=!!selected&&targetRoot.visible;controls.update();renderer.render(scene,camera);});
updateScore();setStatus('Drag a solid gold piece into the ghost pendant; orbit the scene to inspect its depth.');
document.body.dataset.gameReady='3d';
document.querySelector('#loading').classList.add('hidden');
