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
const brass=new THREE.Color(0xe3a535),polished=new THREE.Color(0xf7b840);

const seamMaterial=new THREE.LineBasicMaterial({color:0x61360b,transparent:true,opacity:.72});
const slotLineMat=new THREE.LineBasicMaterial({color:0xffd66a,transparent:true,opacity:.82,depthTest:false,depthWrite:false});
const highlight=new THREE.LineBasicMaterial({color:0xffffff,depthTest:false,transparent:true});
function mesh(parent,geometry,tint=brass){
  const m=new THREE.Mesh(geometry,gold);
  m.tint=tint;
  parent.add(m);
  return m;
}
// Piece list at 0:23 and the twelve title cards in fEbRiasRbik.
const stages=[
  [31,15,21], [10,22], [23,1], [28,13,30], [19,3,32,12,25], [20,2,17],
  [4,27,18], [5], [24,9,6,8], [26,16,7], [14,29,11], [33]
];
const assemblySequence=stages.flat();
const names=[
  'Front latch','Sliding rail','Rear angle','Left triangle','Left wedge','Rear tongue',
  'Right triangle','Rear hook rail','Rear triangle','Right wing','Hook plate','Rear shoulder',
  'Window key','Pyramid tip','Loop saddle','Right bevel','Slide stop','Quarter-turn pin',
  'Left rail','Rear rail','Front elbow','Right corner','Top key','Center bolt','Rear elbow',
  'Right tongue','Triangle key','Window bracket','Spiral plate','Left wing','Hanging loop',
  'Long elbow','Eye plate'
];
const defs=names.map((name,i)=>({
  number:i+1,name,stage:stages.findIndex(ids=>ids.includes(i+1))+1,group:new THREE.Group(),guides:[]
}));
const sculta=new URLSearchParams(location.search).get('model')!=='original';
if(sculta){
  const {scene:shell}=await new GLTFLoader().loadAsync('./sculta.glb');
  shell.updateMatrixWorld(true);
  for(const part of shell.children){
    const id=Number(/^p(\d{2})_/.exec(part.name)?.[1]);
    const def=defs[id-1];
    if(!part.isMesh||!def||def.group.children.length)throw Error('Invalid Sculta part '+part.name);
    mesh(def.group,part.geometry.applyMatrix4(part.matrixWorld),part.material.color);
  }
  if(defs.some(d=>!d.group.children.length))throw Error('Missing Sculta pieces');
  document.querySelector('.scene-label strong').textContent='Millennium Puzzle · Sculta';
}
const front=0,right=1,rear=2,left=3,lid=4;
const h=3.85,height=6.1,top=height/2,slant=Math.hypot(h,height);
const tilt=Math.atan2(h,height),tipLine=slant*.8;
const width=d=>h*(1-d/slant);
const faces=[front,right,rear,left,lid].map(face=>{
  const rotation=new THREE.Euler(face===lid?-Math.PI/2:tilt,face===lid?0:face*Math.PI/2,0,'YXZ');
  const origin=new THREE.Vector3(0,top,face===lid?0:h).applyAxisAngle(new THREE.Vector3(0,1,0),rotation.y);
  const matrix=new THREE.Matrix4().makeRotationFromEuler(rotation).setPosition(origin);
  const center=origin.clone().applyQuaternion(new THREE.Quaternion().setFromEuler(rotation).invert());
  return {rotation,matrix,center};
});
const rect=(x,y,w,d)=>[[x,y],[x+w,y],[x+w,y+d],[x,y+d]];
const mirror=path=>path.map(([x,y])=>[-x,y]);
const outline=path=>path.map(([x,d])=>new THREE.Vector2(x,-d));

// Distances run down each face from the rim. Equal inset fractions meet on
// the same mitre, even where one piece wraps around a pyramid corner.
function plate(id,face,path,start=0,end=.185,holes=[]){
  const def=defs[id-1],{matrix,center}=faces[face];
  const shell=def.face===undefined||start===0;
  if(shell){
    def.face??=face;
    const taper=Math.min(start,.26);
    def.guides.push(outline(path).map(p=>new THREE.Vector3(p.x*(1-taper),
      p.y-(p.y+center.y)*taper,-start*center.z).applyMatrix4(matrix)));
    if(sculta)return;
    if(start===0&&face!==lid)end=.285;
  }
  const shape=new THREE.Shape(outline(path));
  for(const hole of holes)shape.holes.push(new THREE.Path(outline(hole)));
  const depth=(end-start)*center.z;
  const bevel=Math.min(start===0 ? .036 : .023,depth/4);
  const geo=new THREE.ExtrudeGeometry(shape,{depth:depth-2*bevel,bevelThickness:bevel,
    bevelSize:bevel,bevelOffset:-bevel,bevelSegments:3});
  geo.translate(0,0,bevel-end*center.z);
  const pos=geo.attributes.position;
  const colors=new THREE.Uint8BufferAttribute(new Uint8Array(pos.count*3),3,true);
  for(let i=0;i<pos.count;i++){
    const inset=-pos.getZ(i)/center.z;
    // Mitre the outer shell. Inside, keep the posts square across their depth.
    const taper=shell&&start<=0?inset:Math.min(start,.26);
    pos.setXY(i,pos.getX(i)*(1-taper),pos.getY(i)-(pos.getY(i)+center.y)*taper);
    // Darken the bevel where adjacent plates meet, including in the GLB.
    const edge=Math.min(inset-start,end-inset)*center.z/bevel;
    const wall=Math.abs(geo.attributes.normal.getZ(i))<.01;
    const shade=wall ? .65 : edge<.01 ? 1 : .18;
    colors.setXYZ(i,brass.r*shade,brass.g*shade,brass.b*shade);
  }
  geo.setAttribute('color',colors);
  geo.computeVertexNormals();
  mesh(def.group,geo.applyMatrix4(matrix));
}
function land(id,face,path,end=.36,start=.18){
  const extension=face===lid?0:.1;
  plate(id,face,path,start+extension,end+extension);
}

// Upper square and the stepped supports visible under the arch at 0:32–0:48.
const s=2.04;
plate(31,lid,rect(-s,-s,2*s,2*s),-.045,.16);
plate(31,lid,rect(-1.16,-.4,2.32,.8),-.055,-.04);
for(const x of [-1.85,1.45]){
  land(31,lid,rect(x,-1.93,.4,3.86),.35,.115);
  land(31,lid,rect(x-.1,-1.9,.6,.62),.45,.34);
  land(31,lid,rect(x-.1,1.28,.6,.62),.45,.34);
}
land(31,lid,[[-1,-1.5],[1,-1.5],[1,-.54],[.43,-.54],[.43,1.24],[-.43,1.24],[-.43,-.54],[-1,-.54]],.29,.115);
for(const x of [-1.23,.72]){
  land(31,lid,rect(x,-1.4,.51,.97),.41,.155);
  land(31,lid,rect(x,.68,.51,.66),.39,.155);
}
if(!sculta)mesh(defs[30].group,new THREE.TorusGeometry(.96,.34,32,80,Math.PI).translate(0,top+.12,0),polished);
const archEdge=r=>Array.from({length:33},(_,i)=>new THREE.Vector3(
  r*Math.cos(i*Math.PI/32),top+.12+r*Math.sin(i*Math.PI/32),0));
defs[30].guides.push([...archEdge(1.30),...archEdge(.62).reverse()]);

plate(15,lid,[[s,-1.72],[h,-1.72],[h,1.5],[3.23,1.5],[3.23,1.05],[s,1.05]]);
land(15,lid,[[2.16,-1.6],[3.66,-1.6],[3.66,.89],[3.31,.89],[3.31,-1.24],[2.16,-1.24]]);
land(15,lid,rect(2.16,-.75,.41,1.64),.46);
land(15,lid,rect(2.1,.47,1.42,.4),.32);
land(15,lid,rect(1.61,-.52,1.02,.57),.5,.37);
land(15,lid,rect(2.93,-1.45,.63,.56),.48,.31);
plate(21,lid,[[s,1.05],[3.23,1.05],[3.23,1.5],[h,1.5],[h,h],[-1.05,h],[-1.05,2.87],[-1.4,2.87],[-1.4,s],[s,s]]);
land(21,lid,[[-.84,3.09],[3.11,3.09],[3.11,1.69],[3.59,1.69],[3.59,3.6],[-.84,3.6]]);
land(21,lid,rect(1.9,2.14,.52,1.24),.46);
land(21,lid,rect(1.36,2.09,1.08,.43),.56,.43);
plate(28,lid,[[-h,s],[-1.4,s],[-1.4,2.87],[-1.05,2.87],[-1.05,h],[-h,h]]);
land(28,lid,rect(-3.55,2.92,2.34,.57),.46);
land(28,lid,rect(-3.55,2.25,.43,.96),.46);
// Upright slotted web, with the separate dog-leg key passing through it.
plate(28,front,rect(-3.21,0,2.18,2.14),.36,.61,[rect(-2.83,.52,1.42,1.24)]);
plate(13,front,[[-2.66,.98],[-1.63,.98],[-1.63,1.62],[-1.94,1.62],[-1.94,2.12],[-2.64,2.12],[-2.25,1.62],[-2.66,1.62]],.29,.51);
land(13,front,rect(-2.55,1.06,.68,.49),.66,.35);
land(13,front,rect(-2.61,1.07,1.39,.44),.78,.65);
plate(32,lid,[[-h,-h],[.68,-h],[.68,-2.95],[-.08,-2.95],[-.08,-s],[-s,-s],[-s,s],[-h,s]]);
land(32,lid,[[-3.65,-3.63],[.37,-3.63],[.37,-3.25],[-3.17,-3.25],[-3.17,1.86],[-3.65,1.86]]);
land(32,lid,rect(-2.88,-3.3,.67,1.08),.44);
for(const d of [-1.76,.86])land(32,lid,rect(-3.43,d,1.08,.53),.45,.18);
plate(25,lid,[[.68,-h],[h,-h],[h,-1.72],[s,-1.72],[s,-s],[-.08,-s],[-.08,-2.95],[.68,-2.95]]);
land(25,lid,[[.93,-3.57],[3.56,-3.57],[3.56,-1.93],[3.13,-1.93],[3.13,-3.13],[.93,-3.13]]);
land(25,lid,rect(.41,-2.8,.34,.61),.48);

// The zigzags on the Eye opening share vertices with the two wings.
const cap=[[-2.44,0],[-2.44,.52],[-3.01,.52],[-2.64,1.16],[-width(1.44),1.44]];
const brow=[[-1.04,0],[-1.04,1.08],[-1.93,1.08],[-1.53,1.7],[-1.94,2.24]];
const cheek=[brow.at(-1),[-1.25,3.22],[-1.49,3.93]];
const root=[cheek.at(-1),[-.74,3.93],[0,4.91]];
const notch=[[-.53,0],[-.53,1.08],[.53,1.08],[.53,0]];
const wing=[...cap.slice().reverse(),...brow];
const split=[-width(2.55),2.55],heel=[-width(4.18),4.18];
plate(30,front,wing.concat([split]));
plate(30,front,[[-h,0],...cap]);
land(30,front,[[-3.12,.21],[-1.18,.21],[-1.18,.74],[-2.31,.74],[-2.08,1.61],[-2.43,1.91]],.27);
plate(5,front,[split,...cheek,heel]);
land(5,front,[[-2.33,2.69],[-1.99,2.52],[-1.54,3.28],[-1.72,3.73]],.49);
land(5,front,rect(-2.13,2.78,.31,.33),.62,.46);
plate(10,front,mirror([...wing,...cheek.slice(1),heel]));
land(10,front,mirror([[-2.24,.14],[-1.21,.14],[-1.21,.82],[-1.96,.82],[-1.88,1.46],[-2.23,1.93]]),.42);
land(10,front,rect(1.86,2.27,.52,.66),.59);
land(10,front,rect(1.47,.28,.59,1.14),.65,.4);
land(10,front,rect(1.06,.34,1.03,.45),.78,.61);
plate(22,front,mirror([[-h,0],...cap]));
land(22,front,rect(2.64,.09,.61,.32),.46);
land(22,front,rect(2.45,.14,.67,.55),.63,.42);
plate(23,front,notch);
land(23,front,[[-1.1,.38],[1.1,.38],[1.1,1.82],[.43,1.82],[.43,1.01],[-.43,1.01],[-.43,1.82],[-1.1,1.82]],.57);
for(const x of [-1.11,.45])land(23,front,rect(x,1.23,.66,.58),.72,.53);
plate(1,front,[[-.37,1.1],[.37,1.1],[.37,1.87],[1.03,1.87],[1.03,2.27],[-1.03,2.27],[-1.03,1.87],[-.37,1.87]],.29,.51);
land(1,front,rect(-.31,1.29,.62,.76),.64,.35);
land(1,front,rect(-.61,1.65,1.22,.46),.78,.62);
const lower=[heel,...root,[0,tipLine],[-width(tipLine),tipLine]];
plate(11,front,lower);
plate(29,front,mirror(lower));
for(const [id,sign] of [[11,-1],[29,1]]){
  land(id,front,[[.09,5],[.83,4.09],[1.36,4.09],[.71,5.61],[.09,5.61]].map(([x,d])=>[x*sign,d]),.43);
  land(id,front,rect(sign*.57-.16,4.98,.32,.48),.59,.42);
}
const eyeEdge=[...brow,...cheek.slice(1),root[1]];
plate(33,front,[...eyeEdge,root[2],...mirror(eyeEdge).reverse(),...notch.slice().reverse()]);
land(33,front,[[-1.22,2.41],[1.22,2.41],[.91,2.82],[.28,2.82],[.28,4.17],[0,4.53],[-.28,4.17],[-.28,2.82],[-.91,2.82]],.31);
land(33,front,rect(-.28,3.14,.56,.65),.6,.30);
for(const x of [-.94,.58])land(33,front,rect(x,.22,.36,1.21),.48);

// Three recessed triangles. Viewed from outside, the left face runs
// rear to front, the rear face right to left, and the right face front to rear.
const inset=1.18,point=5.17,base=2.19;
const triangle=[[-base,inset],[base,inset],[0,point]];
for(const [face,first,last,railA,railB,blade] of [
  [left,3,30,3,19,4],[rear,12,3,20,3,9],[right,22,12,2,17,7]
]){
  const joint=face===left?-.43:face===rear?.28:.22;
  const seam=[[joint,0],[joint,inset]];
  const edge=[[-2.86,0],[-2.86,.44],[-3.28,.44],[-2.97,.93],[-width(1.22),1.22]];
  const shoulder=[...edge.slice().reverse(),...seam,triangle[0]];
  plate(first,face,[[-h,0],...edge]);
  plate(last,face,mirror([[-h,0],...edge]));
  plate(railA,face,shoulder);
  plate(railB,face,[...mirror(edge).reverse(),...seam,triangle[1]]);
  land(railA,face,rect(-2.74,.19,joint+2.53,.39),.34);
  land(railB,face,rect(joint+.14,.53,2.56-joint,.41),.36);
  land(railA,face,rect(-1.72,.24,.39,.71),.52);
  land(railB,face,rect(1.87,.25,.41,.6),.46);
  land(first,face,rect(-3.26,.1,.32,.26),.4);
  land(last,face,rect(2.94,.1,.32,.26),.4);

  const border=(id,sign,from,to)=>{
    const inner=d=>base*(point-d)/(point-inset);
    const strip=from===inset?[edge.at(-1),triangle[0]]:[[-width(from),from],[-inner(from),from]];
    if(to===tipLine)strip.push([0,point],[0,tipLine]);
    else strip.push([-inner(to),to]);
    strip.push([-width(to),to]);
    const orient=path=>sign===-1?path:mirror(path);
    plate(id,face,orient(strip));
    const low=from+.24,high=Math.min(to-.22,4.96);
    const rib=orient([[-width(low)+.18,low],[-inner(low)-.18,low],
      [-inner(high)-.18,high],[-width(high)+.18,high]]);
    land(id,face,rib,.37);
    const peg=id===8||id===26?high-.67:low;
    land(id,face,orient(rect(-width(peg)+.29,peg,.42,.45)),.56,.35);
    if([6,8,16,26].includes(id)){
      land(id,face,orient(rect(-width(peg)+.19,peg,.86,.39)),.75,.53);
      const stop=peg===low?high-.66:low;
      land(id,face,orient(rect(-width(stop)+.39,stop,.48,.63)),.56,.34);
    }
  };
  if(face===left){
    border(3,-1,inset,3.14);
    border(27,-1,3.14,tipLine);
    border(30,1,inset,2.55);
    border(5,1,2.55,tipLine);
    const key=[[-1.7,inset],[-1.7,1.56],[-.67,3.42],[-base*(point-3.42)/(point-inset),3.42]];
    plate(27,face,[triangle[0],...key]);
    plate(4,face,[...key.reverse(),triangle[1],triangle[2]]);
  }else{
    const a=face===rear?6:26,b=face===rear?8:16;
    border(a,-1,inset,tipLine);
    border(b,1,inset,tipLine);
    plate(blade,face,triangle);
  }
  land(blade,face,[[-1.33,1.42],[1.64,1.42],[0,4.49]],.3);
  if(blade===9){
    plate(9,rear,rect(-.91,1.79,1.82,1.83),.37,.84,[rect(-.43,2.19,.86,.97)]);
    for(const x of [-1.17,.47])land(9,rear,rect(x,1.71,.7,.46),.86,.36);
  }else if(blade===7){
    land(7,right,rect(-1.16,1.61,2.32,.54),.63,.29);
    for(const x of [-.94,.36]){
      land(7,right,rect(x,1.91,.58,1.23),.86,.29);
      land(7,right,rect(x,2.82,.58,.71),.99,.72);
    }
  }else{
    land(4,left,rect(-1.01,1.64,2.08,.55),.62,.29);
    land(4,left,rect(-.87,1.86,.56,1.32),.79,.29);
    land(4,left,rect(.38,1.86,.56,1.32),.79,.29);
    land(4,left,rect(.38,2.77,.84,.45),.91,.69);
  }
}
// Stepped tongues behind the sliding bars shown at 2:44–2:56.
land(20,rear,rect(-2.14,.59,3.49,.47),.51,.18);
land(2,right,rect(-2.46,.24,3.67,.43),.58,.31);
land(2,right,rect(.76,.21,.53,.79),.74,.54);
land(17,right,rect(1.29,.28,.77,.59),.69,.31);
land(19,left,rect(-.32,.31,1.48,.54),.56,.31);
plate(18,left,[[-.3,2.08],[.24,2.08],[.24,3.16],[.85,3.16],[.85,3.64],[-.3,3.64]],.34,.6);
land(18,left,rect(-.23,2.21,.4,1.36),.67,.49);
land(18,left,rect(-.77,2.12,.94,.37),.77,.66);
plate(24,front,[[-1.41,2.47],[-.55,2.47],[-.55,2.19],[.46,2.19],[.46,2.63],[1.46,2.63],
  [1.46,3.22],[.67,3.22],[.67,4.09],[.22,4.09],[.22,3.88],[-.21,3.88],[-.21,4.09],
  [-.69,4.09],[-.69,3.12],[-1.41,3.12]],.43,.71);
land(24,front,rect(-1.3,2.6,.54,.5),.79,.56);
land(24,front,rect(.86,2.73,.54,.47),.81,.56);
const bolt=mesh(defs[23].group,new THREE.BoxGeometry(.46,.42,2.48));
bolt.position.set(0,.34,-.06);
mesh(defs[23].group,new THREE.BoxGeometry(.91,.38,.37)).position.set(0,.34,-1.12);
mesh(defs[23].group,new THREE.BoxGeometry(.52,.72,.46)).position.set(0,.34,.82);

const t=width(tipLine),y=top-height*.8;
const tip=new THREE.BufferGeometry();
tip.setAttribute('position',new THREE.Float32BufferAttribute(
  [-t,y,t, t,y,t, t,y,-t, -t,y,-t, 0,-top,0],3));
tip.setIndex([0,1,2,0,2,3, 0,4,1,1,4,2,2,4,3,3,4,0]);
const tipDef=defs[13];
tipDef.face=front;
tipDef.guides.push(outline([[-width(tipLine),tipLine],[width(tipLine),tipLine],[0,slant]])
  .map(p=>new THREE.Vector3(p.x,p.y,0).applyMatrix4(faces[front].matrix)));
const flatTip=tip.toNonIndexed();
flatTip.computeVertexNormals();
if(!sculta)mesh(tipDef.group,flatTip);
mesh(tipDef.group,new THREE.BoxGeometry(.39,.59,.41)).position.y=-1.55;
mesh(tipDef.group,new THREE.BoxGeometry(.86,.2,.47)).position.y=-1.25;

// The two lower strokes cross the seam between the Eye and the tip plates.
function relief(id,geometry){
  mesh(defs[id-1].group,geometry.applyMatrix4(faces[front].matrix),polished);
}
function stroke(id,coords,radius){
  const path=coords.map(([x,d])=>new THREE.Vector3(x,-d,.075));
  relief(id,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),coords.length*7,radius,16));
  for(const p of [path[0],path.at(-1)])relief(id,new THREE.SphereGeometry(radius,16,12).translate(p.x,p.y,p.z));
}
if(!sculta){
  for(const side of [-1,1]){
    const arc=[[1.42,.215],[1.04,.25],[.8,.37],[.52,.65],[.27,.79],[0,.835]];
    const line=arc.concat(mirror(arc.slice(0,-1)).reverse()).map(([x,y])=>[x,2.48+y*side]);
    stroke(33,line,.135);
    stroke(33,[[.28*side,3.66],[.28*side,4.07],[.31*side,4.5]],.128);
  }
  relief(33,new THREE.TorusGeometry(.407,.166,28,64).translate(0,-2.48,.065));
  relief(33,new THREE.SphereGeometry(.246,32,16).scale(1,1,.78).translate(0,-2.48,.014));
  stroke(11,[[-.31,4.5],[-.4,4.76],[-.61,4.97],[-.92,5.05]],.128);
  stroke(29,[[.31,4.5],[.4,4.81],[.6,5.02],[.88,5.06],[1.09,4.9],[1.13,4.65],
    [.99,4.44],[.77,4.41],[.62,4.56],[.65,4.73],[.79,4.78],[.88,4.71]],.108);
}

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
  const slot=new THREE.Group();
  slot.position.copy(position);slot.rotation.copy(rotation);
  for(const guide of guides){
    const points=guide.map(p=>p.applyMatrix4(inverse).sub(center));
    slot.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),slotLineMat));
  }
  targetRoot.add(slot);
  const reverse=[1,2,4,6,7,8,12,13,15,16,18,19,21,24,25,27,28,32].includes(number);
  const pitch=number===28 ? .93 : number===31 ? -1.12 : -.67-.1*(number%3);
  const yaw=(number%2?1:-1)*(.24+.04*(number%4));
  const scatter={x:0,y:0,z:4.45,rx:pitch+(reverse?Math.PI:0),ry:yaw,rz:[31,33,28,7,4,9].includes(number)?0:(number%4)*Math.PI/2,scale:1};
  const target={...position,rx:rotation.x,ry:rotation.y,rz:rotation.z,scale:1};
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
  if(piece)marker.position.copy(piece.userData.target);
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
function animatePiece(piece,goal,duration=680,lockOnFinish=false){const start={scale:piece.scale.x,x:piece.position.x,y:piece.position.y,z:piece.position.z,rx:piece.rotation.x,ry:piece.rotation.y,rz:piece.rotation.z};animations=animations.filter(a=>a.piece!==piece);animations.push({piece,start,lockOnFinish,goal,startTime:performance.now(),duration});}
function animateAll(mode){
  if(stepPlaying){stepPlaying=false;updateStepButton();}
  selectPiece(null);dragging=null;controls.enabled=true;
  const toScatter=mode==='scatter';
  if(toScatter)frame(false);
  for(const p of pieces){p.userData.solved=false;p.userData.locked=false;animatePiece(p,toScatter?p.userData.scatter:p.userData.target,760,!toScatter);}
  sceneMode.textContent=toScatter?'SCATTERED FRAGMENTS · ORBIT TO INSPECT':'REASSEMBLING THE PENDANT';
  updateScore();setStatus(toScatter?'Fragments scattered across the scene. Each piece locks automatically when it snaps into place.':'The pieces are snapping into the assembly.');
}
function updateAnimations(now){
  animations=animations.filter(a=>{
    const t=Math.min(1,(now-a.startTime)/a.duration),e=1-Math.pow(1-t,3);
    a.piece.scale.setScalar(THREE.MathUtils.lerp(a.start.scale,a.goal.scale,e));
    a.piece.position.set(THREE.MathUtils.lerp(a.start.x,a.goal.x,e),THREE.MathUtils.lerp(a.start.y,a.goal.y,e),THREE.MathUtils.lerp(a.start.z,a.goal.z,e));
    a.piece.rotation.set(THREE.MathUtils.lerp(a.start.rx,a.goal.rx,e),THREE.MathUtils.lerp(a.start.ry,a.goal.ry,e),THREE.MathUtils.lerp(a.start.rz,a.goal.rz,e));
    if(t===1&&a.lockOnFinish){
      a.piece.userData.solved=true;
      a.piece.userData.locked=true;
      if(stepPlaying)finishStep(a.piece);
    }
    return t<1;
  });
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
  const t=piece.userData.target;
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
  animatePiece(piece,piece.userData.target,duration,true);
  setStatus(`Placing ${piece.name}…`);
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
document.querySelector('#downloadModel').addEventListener('click',()=>{setStatus('Preparing the GLB model…');new GLTFExporter().parse(modelRoot,result=>{const blob=new Blob([result],{type:'model/gltf-binary'});const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=sculta?'millennium-puzzle-sculta.glb':'millennium-puzzle-study.glb';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);setStatus('Downloaded the current 3D scene as a GLB model.','success');},err=>setStatus(`Export failed: ${err.message||err}`),{binary:true,onlyVisible:true});});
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
  camera.position.set(complete ? .45 : 0,complete ? .105 : .19,1).normalize().multiplyScalar(distance).add(controls.target);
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
