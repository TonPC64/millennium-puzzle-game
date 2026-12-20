import * as THREE from 'three';

export const mmPerUnit=100/7.7;
const bodyScale=.9,height=6.1;
export const halfHeightMM=height/2*bodyScale*mmPerUnit;
const brass=new THREE.Color(0xe3a535),polished=new THREE.Color(0xf7b840);

function mesh(parent,geometry,tint=brass){
  const m=new THREE.Mesh(geometry);
  m.tint=tint;
  parent.add(m);
  return m;
}
// Piece list at 0:23 and the twelve title cards in fEbRiasRbik.
export const stages=[
  [31,15,21], [10,22], [23,1], [28,13,30], [19,3,32,12,25], [20,2,17],
  [4,27,18], [5], [24,9,6,8], [26,16,7], [14,29,11], [33]
];
const names=[
  'Front latch','Sliding rail','Rear angle','Left triangle','Left wedge','Rear tongue',
  'Right triangle','Rear hook rail','Rear triangle','Right wing','Hook plate','Rear shoulder',
  'Window key','Pyramid tip','Loop saddle','Right bevel','Slide stop','Quarter-turn pin',
  'Left rail','Rear rail','Front elbow','Right corner','Top key','Center bolt','Rear elbow',
  'Right tongue','Triangle key','Window bracket','Spiral plate','Left wing','Hanging loop',
  'Long elbow','Eye plate'
];

// Close the two open rings on a partial torus or tube before solid operations.
function capped(geometry){
  const {radialSegments:r,tubularSegments:t}=geometry.parameters;
  const step=geometry.type==='TorusGeometry'?t+1:1;
  const end=geometry.type==='TorusGeometry'?t:t*(r+1);
  const indices=Array.from(geometry.index.array);
  for(let i=1;i<r-1;i++){
    indices.push(0,i*step,(i+1)*step,end,end+(i+1)*step,end+i*step);
  }
  geometry.setIndex(indices);
  return geometry;
}

export function model(shell){
  const sculta=!!shell;
  const defs=names.map((name,i)=>({
    number:i+1,name,stage:stages.findIndex(ids=>ids.includes(i+1))+1,group:new THREE.Group(),guides:[]
  }));
  if(sculta){
    shell.updateMatrixWorld(true);
    for(const part of shell.children){
      const id=Number(/^p(\d{2})_/.exec(part.name)?.[1]);
      const def=defs[id-1];
      if(!part.isMesh||!def||def.group.children.length)throw Error('Invalid Sculta part '+part.name);
      mesh(def.group,part.geometry.applyMatrix4(part.matrixWorld),part.material.color);
    }
    if(defs.some(d=>!d.group.children.length))throw Error('Missing Sculta pieces');
  }
  const front=0,right=1,rear=2,left=3,lid=4;
  const h=3.85,top=height/2,slant=Math.hypot(h,height);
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
      const taper=THREE.MathUtils.clamp(start,0,.26);
      def.guides.push(outline(path).map(p=>new THREE.Vector3(p.x*(1-taper),
        p.y-(p.y+center.y)*taper,-start*center.z).applyMatrix4(matrix)));
      if(sculta)return;
      if(start===0&&face!==lid)end=.285;
    }
    const shape=new THREE.Shape(outline(path));
    for(const hole of holes)shape.holes.push(new THREE.Path(outline(hole).reverse()));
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
      const taper=shell&&start===0?inset:THREE.MathUtils.clamp(start,0,.26);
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
  plate(31,lid,rect(-s,-s,2*s,2*s),-.03,.05,[rect(-1.26,-.42,2.52,.84)]);
  if(!sculta){
    mesh(defs[30].group,new THREE.BoxGeometry(2.6,.17,.91)).position.y=3.005;
    const ring=new THREE.TorusGeometry(.88,.305,32,80,Math.PI+.56);
    ring.rotateZ(-.28).scale(1,1/bodyScale,1).translate(0,3.36,0);
    mesh(defs[30].group,capped(ring),polished);
  }
  const archEdge=r=>Array.from({length:41},(_,i)=>{
    const a=Math.PI*i/40;
    return new THREE.Vector3(r*Math.cos(a),3.36+r*Math.sin(a)/bodyScale,0);
  });
  defs[30].guides.push([...archEdge(1.185),...archEdge(.575).reverse()]);

  // #31 has open channels between the stepped corner catches and its central T.
  function block31(x,z,w,d,bottom,upper=2.93){
    mesh(defs[30].group,new THREE.BoxGeometry(w,upper-bottom,d)).position.set(x,(bottom+upper)/2,z);
  }
  for(const sign of [-1,1]){
    block31(sign*1.84,0,.31,3.98,2.66);
    block31(sign*1.8,1.46,.35,.88,2.08);
    block31(sign*1.8,1.47,.37,1.44,1.81,2.19);
    block31(sign*1.8,1.62,.37,1.26,1.54,1.85);
    block31(sign*1.71,-1.60,.57,.68,2.26);
    block31(sign*1.83,-1.60,.84,.68,1.96,2.31);
  }
  block31(-.18,-.86,2.47,.92,2.32);
  block31(-.18,.26,.72,1.57,2.32);
  block31(.94,-.22,.28,2.55,2.21);
  block31(-.97,.39,.62,.94,2.54);
  block31(-.18,1.66,2.74,.35,2.53);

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
      // Overlap the two faces of the same wedge so its mitre fuses in the STL.
      if(id===5){
        strip[0][0]-=.012;
        strip.at(-1)[0]-=.012;
      }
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
  // The stepped bolt runs from the tip toward the lid (guide, step 22).
  const spindle=[
    [.51,3.5,.54,0,.37,-.18], [.88,.34,.68,.16,-1.39,-.18],
    [1.15,.68,.68,-.34,-.34,-.18], [.9,.25,.85,.14,.48,-.18],
    [1.31,.35,.91,-.08,1.28,-.18], [.34,.94,.47,.31,2.01,-.18],
  ];
  const bolt=defs[23];
  bolt.face=front;
  for(const [w,h,d,x,y,z] of spindle){
    if(!sculta)mesh(bolt.group,new THREE.BoxGeometry(w,h,d)).position.set(x,y,z);
    bolt.guides.push(rect(x-w/2,y-h/2,w,h).map(([u,v])=>new THREE.Vector3(u,v,z+d/2)));
  }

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
  mesh(tipDef.group,new THREE.BoxGeometry(.37,.65,.41)).position.set(0,-1.55,.29);
  mesh(tipDef.group,new THREE.BoxGeometry(1.12,.27,.44)).position.set(0,-1.21,.29);

  // The two lower strokes cross the seam between the Eye and the tip plates.
  function relief(id,geometry){
    mesh(defs[id-1].group,geometry.applyMatrix4(faces[front].matrix),polished);
  }
  function stroke(id,coords,radius){
    const path=coords.map(([x,d])=>new THREE.Vector3(x,-d,.065));
    const curve=new THREE.CatmullRomCurve3(path);
    const tube=new THREE.TubeGeometry(curve,coords.length*9,radius,24);
    if(id===33)relief(33,capped(tube));
    else{
      // Slice one continuous stroke at the diagonal joint. Each longitudinal
      // row meets the seam at a different distance around the curved surface.
      const slope=(root[2][1]-root[1][1])/Math.abs(root[1][0]);
      const {position,normal}=tube.attributes;
      const {tubularSegments:n,radialSegments:r}=tube.parameters;
      const distance=i=>Math.abs(position.getX(i))*slope-position.getY(i)-root[2][1];
      const stride=r+1;
      for(const upper of [true,false]){
        const count=upper?24:n-24;
        const half=new THREE.TubeGeometry(curve,count,radius,r);
        const v=new THREE.Vector3(),end=new THREE.Vector3();
        for(let j=0;j<=r;j++){
          const cut=upper?-.018:.018;
          let i=j;
          while(i<n*stride && distance(i)<cut)i+=stride;
          if(i===j || distance(i)<cut)throw Error('Missing eye plate seam');
          const split=(i-j)/stride-(distance(i)-cut)/(distance(i)-distance(i-stride));
          for(let k=0;k<=count;k++){
            const t=upper?split*k/count:THREE.MathUtils.lerp(split,n,k/count);
            const a=Math.min(n-1,Math.floor(t)),index=j+a*stride;
            for(const attr of [position,normal]){
              v.fromBufferAttribute(attr,index).lerp(end.fromBufferAttribute(attr,index+stride),t-a);
              if(attr===normal)v.normalize();
              const out=attr===normal?half.attributes.normal:half.attributes.position;
              out.setXYZ(k*stride+j,v.x,v.y,v.z);
            }
          }
        }
        relief(upper?33:id,capped(half));
      }
    }
    for(const [part,p] of [[33,path[0]],[id,path.at(-1)]]){
      relief(part,new THREE.SphereGeometry(radius,24,16).translate(p.x,p.y,p.z));
    }
  }
  if(!sculta){
    const arc=[[1.435,.185],[1.07,.19],[.84,.32],[.56,.68],[.29,.88],[0,.94]];
    for(const side of [-1,1]){
      const line=arc.concat(mirror(arc.slice(0,-1)).reverse()).map(([x,y])=>[x,2.37+y*side]);
      stroke(33,line,.17);
    }
    relief(33,new THREE.TorusGeometry(.425,.195,28,64).translate(0,-2.37,.065));
    stroke(11,mirror([[.28,3.71],[.29,4.2],[.32,4.5],[.43,4.76],[.64,4.96],[.9,5.065]]),.15);
    stroke(29,[[.28,3.71],[.3,4.19],[.34,4.51],[.46,4.79],[.69,5.005],[.94,4.99],
      [1.105,4.77],[1.135,4.55],[1.095,4.354],[1.023,4.28],[.929,4.241],[.83,4.243],
      [.742,4.284],[.679,4.355],[.651,4.442],[.66,4.531],[.704,4.608],[.774,4.674]],.136);
  }

  for(const def of defs){
    for(const [i,part] of def.group.children.entries()){
      if(sculta&&i===0)continue;
      part.position.y*=bodyScale;
      part.scale.y=bodyScale;
    }
    for(const path of def.guides)for(const p of path)p.y*=bodyScale;
  }
  return {defs,faces};
}
