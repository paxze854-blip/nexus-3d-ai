import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {TransformControls} from 'three/examples/jsm/controls/TransformControls.js';
import {STLExporter} from 'three/examples/jsm/exporters/STLExporter.js';
import {OBJExporter} from 'three/examples/jsm/exporters/OBJExporter.js';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {PLYExporter} from 'three/examples/jsm/exporters/PLYExporter.js';
import {STLLoader} from 'three/examples/jsm/loaders/STLLoader.js';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {PLYLoader} from 'three/examples/jsm/loaders/PLYLoader.js';
import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';
import {ColladaLoader} from 'three/examples/jsm/loaders/ColladaLoader.js';
import {ThreeMFLoader} from 'three/examples/jsm/loaders/3MFLoader.js';
import {MTLLoader} from 'three/examples/jsm/loaders/MTLLoader.js';
import {AMFLoader} from 'three/examples/jsm/loaders/AMFLoader.js';
import {PCDLoader} from 'three/examples/jsm/loaders/PCDLoader.js';
import {XYZLoader} from 'three/examples/jsm/loaders/XYZLoader.js';
import {VTKLoader} from 'three/examples/jsm/loaders/VTKLoader.js';
import {TDSLoader} from 'three/examples/jsm/loaders/TDSLoader.js';
import {VRMLLoader} from 'three/examples/jsm/loaders/VRMLLoader.js';
import {Box,CircleHelp,Download,Focus,Grid3X3,Layers3,MessageSquare,MousePointer2,Send,Settings2,Sparkles,Trash2,Triangle,Upload,WandSparkles,Move3D,Rotate3D,Scaling,Save,Plus,RefreshCw,Copy,Undo2,Redo2} from 'lucide-react';

const material=(color='#8b7cff')=>new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.08});
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function Viewer({apiRef,onSelection,onObjects,onScene,onProperties,onHistory}){
 const host=useRef(null);
 useEffect(()=>{
  const scene=new THREE.Scene();scene.background=new THREE.Color('#0b1120');
  const camera=new THREE.PerspectiveCamera(45,1,.1,2000);camera.position.set(5,4,7);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;host.current.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
  scene.add(new THREE.HemisphereLight(0xc5d4ff,0x242a3b,2));const light=new THREE.DirectionalLight(0xffffff,2.2);light.position.set(5,8,5);light.castShadow=true;scene.add(light);
  const grid=new THREE.GridHelper(100,100,0x394765,0x202c42);scene.add(grid);
  const group=new THREE.Group();group.name='Collection';scene.add(group);let selected=null;
  let history=[],historyIndex=-1,restoring=false;
  const cloneObject=o=>{const copy=o.clone(true);copy.traverse(n=>{if(n.isMesh&&n.material)n.material=Array.isArray(n.material)?n.material.map(m=>m.clone()):n.material.clone();});return copy;};
  const sceneSignature=()=>JSON.stringify(group.children.map(o=>{const items=[];o.traverse(n=>items.push([n.name,n.type,n.position.toArray(),n.rotation.toArray(),n.scale.toArray(),n.material?(Array.isArray(n.material)?n.material[0]:n.material).color?.getHex?.():null]));return items;}));
  const pushHistory=()=>{if(restoring)return;const sig=sceneSignature();if(history[historyIndex]?.sig===sig)return;history=history.slice(0,historyIndex+1);history.push({sig,objects:group.children.map(cloneObject)});if(history.length>40)history.shift();historyIndex=history.length-1;onHistory(historyIndex>0,historyIndex<history.length-1);};
  const restoreHistory=step=>{const next=historyIndex+step;if(next<0||next>=history.length)return;restoring=true;transform.detach();group.clear();historyIndex=next;history[historyIndex].objects.forEach(o=>group.add(cloneObject(o)));selected=null;onSelection('Aucun objet');onProperties(null);onObjects(group.children.length);onScene(group.children.map(o=>({name:o.name,id:o.uuid})));onHistory(historyIndex>0,historyIndex<history.length-1);restoring=false;};
  const transform=new TransformControls(camera,renderer.domElement);transform.setSize(.85);transform.addEventListener('dragging-changed',e=>{controls.enabled=!e.value;if(!e.value)pushHistory();});transform.addEventListener('objectChange',()=>{onScene(group.children.map(o=>({name:o.name,id:o.uuid})));publishProperties();});
  scene.add(transform.getHelper());
  const publishProperties=()=>{if(!selected){onProperties(null);return;}let sample=null;selected.traverse(n=>{if(!sample&&n.isMesh)sample=Array.isArray(n.material)?n.material[0]:n.material;});onProperties({name:selected.name||'',position:selected.position.toArray(),rotation:selected.rotation.toArray().slice(0,3),scale:selected.scale.toArray(),color:sample?.color?'#'+sample.color.getHexString():'#8b7cff',roughness:sample?.roughness??.48,metalness:sample?.metalness??.08,hasMap:!!sample?.map,hasNormalMap:!!sample?.normalMap,hasRoughnessMap:!!sample?.roughnessMap});};
  const select=obj=>{selected=obj||null;transform.detach();if(selected)transform.attach(selected);onSelection(selected?.name||'Aucun objet');publishProperties();};
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const click=e=>{if(transform.dragging)return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(group.children,true);let hit=hits[0]?.object||null;while(hit&&hit.parent!==group)hit=hit.parent;select(hit);};
  renderer.domElement.addEventListener('pointerdown',click);
  const resize=()=>{if(!host.current)return;const w=Math.max(1,host.current.clientWidth),h=Math.max(1,host.current.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};const ro=new ResizeObserver(resize);ro.observe(host.current);resize();
  let frame;const animate=()=>{frame=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);};animate();
  const add=(geometry,label)=>{geometry.computeBoundingBox();const mesh=new THREE.Mesh(geometry,material());mesh.name=label+' '+(group.children.length+1);mesh.castShadow=true;mesh.receiveShadow=true;mesh.position.y=Math.max(0,-geometry.boundingBox.min.y);group.add(mesh);select(mesh);onObjects(group.children.length);onScene(group.children.map(o=>({name:o.name,id:o.uuid})));pushHistory();};
  const addAssembly=(label,parts)=>{
   const root=new THREE.Group();root.name=label;
   parts.forEach(part=>{const mesh=new THREE.Mesh(part.geometry,material(part.color||'#8b7cff'));mesh.position.set(...(part.position||[0,0,0]));if(part.rotation)mesh.rotation.set(...part.rotation);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);});
   root.position.y=0;group.add(root);select(root);onObjects(group.children.length);onScene(group.children.map(o=>({name:o.name,id:o.uuid})));pushHistory();
  };
  const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  const cyl=(r1,r2,h,n=32)=>new THREE.CylinderGeometry(r1,r2,h,n);
  const furniture={
   table:()=>addAssembly('Table design',[
    {geometry:box(2.2,.16,1.3),position:[0,1.45,0],color:'#b88b62'},
    ...[-.88,.88].flatMap(x=>[-.48,.48].map(z=>({geometry:box(.13,1.42,.13),position:[x,.71,z],color:'#393d49'})))
   ]),
   chair:()=>addAssembly('Chaise design',[
    {geometry:box(1,.14,.95),position:[0,.9,0],color:'#b88b62'},
    {geometry:box(.12,1.15,.9),position:[0,1.48,-.4],color:'#b88b62'},
    ...[-.4,.4].flatMap(x=>[-.36,.36].map(z=>({geometry:box(.1,.86,.1),position:[x,.43,z],color:'#393d49'})))
   ]),
   lamp:()=>addAssembly('Lampe design',[
    {geometry:cyl(.38,.38,.12),position:[0,.06,0],color:'#393d49'},
    {geometry:cyl(.055,.055,1.55),position:[0,.88,0],color:'#c6a66b'},
    {geometry:new THREE.ConeGeometry(.48,.62,48),position:[0,1.95,0],color:'#e4d4b8'}
   ]),
   bookshelf:()=>addAssembly('Bibliothèque',[
    {geometry:box(.14,2.4,.48),position:[-.88,1.2,0],color:'#a97850'},
    {geometry:box(.14,2.4,.48),position:[.88,1.2,0],color:'#a97850'},
    ...[.08,.85,1.62,2.36].map(y=>({geometry:box(1.9,.12,.5),position:[0,y,0],color:'#bd9165'}))
   ]),
   sofa:()=>addAssembly('Canapé contemporain',[
    {geometry:box(2.2,.42,.92),position:[0,.58,0],color:'#75849c'},
    {geometry:box(2.2,.82,.22),position:[0,1.08,-.36],color:'#687992'},
    ...[-.98,.98].map(x=>({geometry:box(.22,.62,.92),position:[x,.78,0],color:'#53627a'})),
    ...[-.62,0,.62].map(x=>({geometry:box(.62,.16,.72),position:[x,.88,.02],color:'#8d9bb0'})),
    ...[-.86,.86].flatMap(x=>[-.32,.32].map(z=>({geometry:box(.09,.28,.09),position:[x,.14,z],color:'#403d43'})))
   ]),
   bed:()=>addAssembly('Lit contemporain',[
    {geometry:box(2.2,.28,2.8),position:[0,.48,0],color:'#a88b75'},
    {geometry:box(2.12,.22,2.65),position:[0,.72,.02],color:'#e4dfd5'},
    {geometry:box(2.2,1.05,.16),position:[0,1.02,-1.34],color:'#806b5e'},
    ...[-.58,.58].map(x=>({geometry:box(.78,.2,.52),position:[x,.94,-.82],color:'#f4f0e9'})),
    ...[-.9,.9].flatMap(x=>[-1.15,1.15].map(z=>({geometry:box(.12,.42,.12),position:[x,.21,z],color:'#51483f'})))
   ]),
   plant:()=>addAssembly('Plante décorative',[
    {geometry:cyl(.38,.48,.62),position:[0,.31,0],color:'#b77e58'},
    {geometry:cyl(.045,.065,1.2),position:[0,1.18,0],color:'#477b54'},
    ...Array.from({length:7},(_,i)=>{const a=i*Math.PI*2/7;return {geometry:new THREE.SphereGeometry(.28,20,16),position:[Math.cos(a)*.34,1.55+(i%2)*.13,Math.sin(a)*.34],color:i%2?'#5c9b68':'#78ad72'};}),
    {geometry:new THREE.SphereGeometry(.3,20,16),position:[0,1.83,0],color:'#6da66f'}
   ]),
   robot:()=>addAssembly('Robot compagnon',[
    {geometry:box(.82,1,.55),position:[0,1.25,0],color:'#657b9d'},
    {geometry:new THREE.SphereGeometry(.42,32,24),position:[0,2.05,0],color:'#91b8cb'},
    ...[-.62,.62].map(x=>({geometry:cyl(.12,.12,.8),position:[x,1.32,0],rotation:[0,0,x<0?-.22:.22],color:'#d5b875'})),
    ...[-.24,.24].map(x=>({geometry:cyl(.13,.13,.65),position:[x,.42,0],color:'#657b9d'})),
    ...[-.14,.14].map(x=>({geometry:new THREE.SphereGeometry(.055,16,12),position:[x,2.12,.36],color:'#202a3b'}))
   ])
  };
  apiRef.current={
   addPreset:name=>furniture[name]?.(),
   addCube:()=>add(new THREE.BoxGeometry(1.5,1.5,1.5),'Cube'),
   addSphere:()=>add(new THREE.SphereGeometry(.9,48,32),'Sphère'),
   addCylinder:()=>add(new THREE.CylinderGeometry(.8,.8,1.6,48),'Cylindre'),
   addCone:()=>add(new THREE.ConeGeometry(.9,1.8,48),'Cône'),
   addTorus:()=>add(new THREE.TorusGeometry(.8,.22,20,64),'Tore'),
   addPlane:()=>add(new THREE.BoxGeometry(2,.08,2),'Plaque'),
   addVase:(style='japandi')=>{
    const styles={
     japandi:{name:'Vase Japandi nervuré',ribs:36,amp:.026,color:'#d7c8ae',p:[[.02,0],[.28,0],[.46,.06],[.60,.20],[.70,.48],[.74,.78],[.70,1.02],[.59,1.25],[.43,1.43],[.32,1.60],[.31,1.78],[.34,1.82],[.25,1.82],[.23,1.64],[.34,1.46],[.50,1.25],[.60,1.02],[.63,.78],[.59,.50],[.48,.25],[.34,.14],[.02,.14]]},
     boule:{name:'Vase boule nervuré',ribs:48,amp:.022,color:'#cbbda8',p:[[.02,0],[.34,0],[.55,.08],[.72,.28],[.82,.58],[.80,.88],[.67,1.12],[.43,1.30],[.29,1.42],[.28,1.62],[.32,1.66],[.22,1.66],[.20,1.45],[.37,1.25],[.59,1.08],[.70,.86],[.71,.59],[.62,.34],[.45,.17],[.02,.14]]},
     bouteille:{name:'Vase bouteille nervuré',ribs:32,amp:.018,color:'#b9a58b',p:[[.02,0],[.30,0],[.42,.08],[.48,.30],[.46,.70],[.39,1.08],[.27,1.36],[.20,1.56],[.19,1.88],[.22,1.92],[.14,1.92],[.13,1.54],[.19,1.32],[.29,1.04],[.36,.68],[.38,.32],[.32,.16],[.02,.14]]},
     organique:{name:'Vase organique cannelé',ribs:24,amp:.035,color:'#d1c2a9',p:[[.02,0],[.30,0],[.50,.08],[.65,.30],[.68,.58],[.62,.90],[.53,1.14],[.42,1.38],[.34,1.62],[.35,1.82],[.39,1.86],[.27,1.86],[.25,1.62],[.34,1.36],[.45,1.12],[.55,.88],[.59,.58],[.56,.34],[.40,.16],[.02,.14]]}
    };
    const d=styles[style]||styles.japandi,profile=d.p.map(v=>new THREE.Vector3(v[0],v[1],0)),curve=new THREE.CatmullRomCurve3(profile,true,'catmullrom',.12),rows=220,segments=192,points=curve.getPoints(rows),vertices=[],uvs=[],indices=[];
    for(let y=0;y<=rows;y++){const p=points[y],env=THREE.MathUtils.clamp((p.y-.07)/.20,0,1)*THREE.MathUtils.clamp((2-p.y)/.22,0,1);for(let x=0;x<=segments;x++){const a=x/segments*Math.PI*2,r=Math.max(.015,p.x+Math.sin(a*d.ribs)*d.amp*env);vertices.push(Math.cos(a)*r,p.y,Math.sin(a)*r);uvs.push(x/segments,y/rows);}}
    for(let y=0;y<rows;y++)for(let x=0;x<segments;x++){const a=y*(segments+1)+x,b=a+segments+1;indices.push(a,b,a+1,b,b+1,a+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:d.color,roughness:.9,metalness:0,side:THREE.DoubleSide}));mesh.name=d.name;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);select(mesh);onObjects(group.children.length);onScene(group.children.map(o=>({name:o.name,id:o.uuid})));pushHistory();
   },
   scaleSelected:factor=>{if(selected){selected.scale.multiplyScalar(factor);publishProperties();pushHistory();}},
   setTextureMap:(kind,url)=>{if(!selected)return;const texture=new THREE.TextureLoader().load(url,()=>{texture.colorSpace=kind==='map'?THREE.SRGBColorSpace:THREE.NoColorSpace;texture.needsUpdate=true;selected.traverse(n=>{if(!n.isMesh)return;const mats=Array.isArray(n.material)?n.material:[n.material];mats.forEach(m=>{if(m){m[kind]=texture;m.needsUpdate=true;}});});publishProperties();pushHistory();});},
   removeTextureMap:kind=>{if(!selected)return;selected.traverse(n=>{if(!n.isMesh)return;const mats=Array.isArray(n.material)?n.material:[n.material];mats.forEach(m=>{if(m&&m[kind]){m[kind].dispose();m[kind]=null;m.needsUpdate=true;}});});publishProperties();pushHistory();},
   smoothSelected:()=>{if(!selected)return;let count=0;selected.traverse(n=>{if(!n.isMesh||!n.geometry?.isBufferGeometry)return;const g=n.geometry,pos=g.attributes.position,idx=g.index;if(!pos||!idx)return;const adj=Array.from({length:pos.count},()=>new Set());for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);if(a>=pos.count||b>=pos.count||c>=pos.count)continue;adj[a].add(b);adj[a].add(c);adj[b].add(a);adj[b].add(c);adj[c].add(a);adj[c].add(b);}for(let pass=0;pass<2;pass++){const src=pos.array.slice(),dst=src.slice();for(let i=0;i<pos.count;i++){const ns=[...adj[i]];if(!ns.length)continue;for(let a=0;a<3;a++){let avg=0;for(const j of ns)avg+=src[j*3+a];dst[i*3+a]=src[i*3+a]*.65+(avg/ns.length)*.35;}}pos.array.set(dst);}pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();count++;});if(count){publishProperties();pushHistory();}},
   repairSelected:()=>{if(!selected)return;let count=0;selected.traverse(n=>{if(!n.isMesh||!n.geometry?.isBufferGeometry)return;let g=n.geometry,pos=g.attributes.position;if(!pos)return;const arr=pos.array;for(let i=0;i<pos.count;i++)for(let a=0;a<3;a++){const k=i*3+a;if(!Number.isFinite(arr[k]))arr[k]=0;}pos.needsUpdate=true;if(g.index){const ids=g.index;for(let i=0;i<ids.count;i++)if(ids.getX(i)>=pos.count)ids.setX(i,0);ids.needsUpdate=true;}g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();count++;});if(count){publishProperties();pushHistory();}},
   setMaterial:(key,value)=>{if(!selected)return;selected.traverse(n=>{if(!n.isMesh)return;const mats=Array.isArray(n.material)?n.material:[n.material];mats.forEach(m=>{if(m&&key in m){m[key]=Number(value);m.needsUpdate=true;}});});publishProperties();pushHistory();},
   smoothSelected:()=>{if(!selected)return;let changed=0;selected.traverse(n=>{if(!n.isMesh||!n.geometry?.isBufferGeometry)return;const g=n.geometry;if(!g.index){g.computeVertexNormals();return;}const pos=g.attributes.position;if(!pos)return;const neighbors=Array.from({length:pos.count},()=>new Set());const idx=g.index;for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);if(a<pos.count&&b<pos.count&&c<pos.count){neighbors[a].add(b);neighbors[a].add(c);neighbors[b].add(a);neighbors[b].add(c);neighbors[c].add(a);neighbors[c].add(b);}}const original=pos.array.slice();for(let pass=0;pass<2;pass++){const next=pos.array.slice();for(let i=0;i<pos.count;i++){const ns=[...neighbors[i]];if(!ns.length)continue;for(let axis=0;axis<3;axis++){let avg=0;for(const j of ns)avg+=pos.array[j*3+axis];avg/=ns.length;next[i*3+axis]=pos.array[i*3+axis]*.65+avg*.35;}}pos.array.set(next);}pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();changed++;});if(changed){publishProperties();pushHistory();}},
   repairSelected:()=>{if(!selected)return;let fixed=0;selected.traverse(n=>{if(!n.isMesh||!n.geometry?.isBufferGeometry)return;const g=n.geometry,pos=g.attributes.position;if(pos){for(let i=0;i<pos.count;i++){for(let a=0;a<3;a++){const k=i*3+a;if(!Number.isFinite(pos.array[k]))pos.array[k]=0;}}pos.needsUpdate=true;}if(g.index){const ids=g.index;for(let i=0;i<ids.count;i++){if(ids.getX(i)>=pos.count)ids.setX(i,0);}ids.needsUpdate=true;}g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();fixed++;});if(fixed){publishProperties();pushHistory();}},
   clear:()=>{if(!group.children.length)return;transform.detach();group.clear();select(null);onObjects(0);onScene([]);pushHistory();},
   duplicate:()=>{if(selected){const copy=selected.clone(true);copy.name=selected.name+' copie';copy.position.x+=1;group.add(copy);select(copy);onObjects(group.children.length);onScene(group.children.map(o=>({name:o.name,id:o.uuid})));pushHistory();}},
   remove:()=>{if(selected){transform.detach();group.remove(selected);/* Keep shared geometry and materials alive for undo history. */select(null);onObjects(group.children.length);onScene(group.children.map(o=>({name:o.name,id:o.uuid})));pushHistory();}},
   color:c=>{if(selected){selected.traverse(n=>{if(n.isMesh){if(Array.isArray(n.material))n.material.forEach(m=>m.color?.set(c));else n.material?.color?.set(c);}});publishProperties();pushHistory();}},
   rotate:()=>{if(selected){selected.rotation.y+=Math.PI/4;publishProperties();pushHistory();}},
   rotateBy:degrees=>{if(selected&&Number.isFinite(Number(degrees))){selected.rotation.y+=THREE.MathUtils.degToRad(Number(degrees));publishProperties();pushHistory();}},
   moveSelected:(x,y,z)=>{if(selected&&[x,y,z].every(v=>Number.isFinite(Number(v)))){selected.position.add(new THREE.Vector3(Number(x),Number(y),Number(z)));publishProperties();onScene(group.children.map(o=>({name:o.name,id:o.uuid})));pushHistory();}},
   mode:m=>transform.setMode(m),
   frameSelected:()=>{if(!selected)return;const bounds=new THREE.Box3().setFromObject(selected);if(bounds.isEmpty())return;const sphere=bounds.getBoundingSphere(new THREE.Sphere());controls.target.copy(sphere.center);const distance=Math.max(2,sphere.radius/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*1.45);camera.position.copy(sphere.center).add(new THREE.Vector3(1,.75,1).normalize().multiplyScalar(distance));camera.near=Math.max(.01,distance/1000);camera.far=Math.max(2000,distance*20);camera.updateProjectionMatrix();controls.update();},
   resetSelected:()=>{if(!selected)return;selected.position.set(0,0,0);selected.rotation.set(0,0,0);selected.scale.set(1,1,1);publishProperties();onScene(group.children.map(o=>({name:o.name,id:o.uuid})));pushHistory();},
   frame:()=>{const box=new THREE.Box3().setFromObject(group);if(box.isEmpty()){controls.target.set(0,0,0);camera.position.set(5,4,7);}else{const sphere=box.getBoundingSphere(new THREE.Sphere());controls.target.copy(sphere.center);const distance=Math.max(2,sphere.radius/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*1.35);camera.position.copy(sphere.center).add(new THREE.Vector3(1,.75,1).normalize().multiplyScalar(distance));camera.near=Math.max(.01,distance/1000);camera.far=Math.max(2000,distance*20);camera.updateProjectionMatrix();}controls.update();},
   importGLB:buffer=>new Promise((resolve,reject)=>new GLTFLoader().parse(buffer,'',result=>{const obj=result.scene;obj.name='NEXUS IA';obj.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});group.add(obj);select(obj);onObjects(group.children.length);onScene(group.children.map(o=>({name:o.name,id:o.uuid})));const box=new THREE.Box3().setFromObject(obj);if(!box.isEmpty()){const sphere=box.getBoundingSphere(new THREE.Sphere());controls.target.copy(sphere.center);const distance=Math.max(2,sphere.radius/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*1.35);camera.position.copy(sphere.center).add(new THREE.Vector3(1,.75,1).normalize().multiplyScalar(distance));controls.update();}pushHistory();resolve(obj);},reject)),
   importObject:obj=>{obj.name=obj.name||'Modèle importé';obj.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;if(!n.material)n.material=material();}});group.add(obj);select(obj);onObjects(group.children.length);onScene(group.children.map(o=>({name:o.name,id:o.uuid})));const box=new THREE.Box3().setFromObject(obj);if(!box.isEmpty()){const sphere=box.getBoundingSphere(new THREE.Sphere());controls.target.copy(sphere.center);const distance=Math.max(2,sphere.radius/Math.sin(THREE.MathUtils.degToRad(camera.fov/2))*1.35);camera.position.copy(sphere.center).add(new THREE.Vector3(1,.75,1).normalize().multiplyScalar(distance));camera.near=Math.max(.01,distance/1000);camera.far=Math.max(2000,distance*20);camera.updateProjectionMatrix();controls.update();}pushHistory();},
   selectById:id=>select(group.children.find(o=>o.uuid===id)),
   getGroup:()=>group,
   updateProperty:(key,value)=>{if(!selected)return;if(key==='name')selected.name=value;else if(key==='roughness'||key==='metalness'){selected.traverse(n=>{if(n.isMesh){const mats=Array.isArray(n.material)?n.material:[n.material];mats.forEach(m=>{if(m)m[key]=Number(value);});}});}else if(key==='color'){selected.traverse(n=>{if(n.isMesh){const mats=Array.isArray(n.material)?n.material:[n.material];mats.forEach(m=>{if(m?.color)m.color.set(value);});}});}else if(['position','rotation','scale'].includes(key)){const [x,y,z]=value.map(Number);if([x,y,z].every(Number.isFinite))selected[key].set(x,y,z);}onScene(group.children.map(o=>({name:o.name,id:o.uuid})));onSelection(selected.name||'Objet');publishProperties();pushHistory();},
   undo:()=>restoreHistory(-1),redo:()=>restoreHistory(1)
  };
  pushHistory();
  return()=>{cancelAnimationFrame(frame);ro.disconnect();renderer.domElement.removeEventListener('pointerdown',click);transform.dispose();controls.dispose();renderer.dispose();host.current?.removeChild(renderer.domElement);};
 },[]);
 return <div className="viewport" ref={host}><div className="viewport-hint"><MousePointer2 size={14}/> Orbiter · Molette : zoom · Gizmo : déplacer / tourner / redimensionner</div><div className="axis">X <i/> Y <i/> Z</div></div>;
}
export default function App(){
 const api=useRef(null),fileRef=useRef(null),aiImageRef=useRef(null),[count,setCount]=useState(0),[selected,setSelected]=useState('Aucun objet'),[properties,setProperties]=useState(null),[canUndo,setCanUndo]=useState(false),[canRedo,setCanRedo]=useState(false),[prompt,setPrompt]=useState(''),[notice,setNotice]=useState('Prêt à créer'),[tab,setTab]=useState('create'),[sceneItems,setSceneItems]=useState([]),[mode,setMode]=useState('translate'),[aiImage,setAiImage]=useState(null),[aiBusy,setAiBusy]=useState(false),[aiStatus,setAiStatus]=useState('Moteur local non vérifié'),[aiQuality,setAiQuality]=useState('equilibre');
 const [messages,setMessages]=useState([{role:'ai',text:'Bienvenue dans NEXUS. Crée, importe, transforme et exporte tes modèles directement dans le navigateur. Je peux exécuter des commandes simples en français.'}]);
 const add=kind=>{api.current?.[kind]();setNotice('Objet ajouté à la scène');};
 const setTool=m=>{setMode(m);api.current?.mode(m);};
 useEffect(()=>{const key=e=>{const tag=e.target?.tagName?.toLowerCase();const editing=tag==='input'||tag==='textarea'||e.target?.isContentEditable;if(!editing&&e.key==='Delete'){e.preventDefault();api.current?.remove();}else if(!editing&&e.key.toLowerCase()==='f'){api.current?.frameSelected();}else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();api.current?.undo();}else if((e.ctrlKey||e.metaKey)&&(e.key.toLowerCase()==='y'||(e.shiftKey&&e.key.toLowerCase()==='z'))){e.preventDefault();api.current?.redo();}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
 const command=raw=>{
  const s=raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  let answer='Je peux créer des formes, un vase Japandi, dupliquer, supprimer, colorer, tourner et redimensionner la sélection.';
  if(s.includes('vase')||s.includes('pot')){api.current?.addVase('japandi');answer='Vase Japandi créé avec un profil creux en révolution.';}
  else if(s.includes('cube')||s.includes('boite')){add('addCube');answer='Cube ajouté.';}
  else if(s.includes('sphere')||s.includes('boule')){add('addSphere');answer='Sphère ajoutée.';}
  else if(s.includes('cylindre')){add('addCylinder');answer='Cylindre ajouté.';}
  else if(s.includes('cone')){add('addCone');answer='Cône ajouté.';}
  else if(s.includes('tore')||s.includes('anneau')){add('addTorus');answer='Tore ajouté.';}
  else if(s.includes('plaque')||s.includes('plan')){add('addPlane');answer='Plaque ajoutée.';}
  else if(s.includes('agrand')||s.includes('gross')||s.includes('plus grand')){const m=s.match(/(\d+(?:[.,]\d+)?)\s*%/);const f=m?1+Number(m[1].replace(',','.'))/100:1.2;api.current?.scaleSelected(f);answer='Objet agrandi de '+Math.round((f-1)*100)+' %.';}
  else if(s.includes('retrec')||s.includes('plus petit')||s.includes('reduis')){api.current?.scaleSelected(.8);answer='Objet réduit de 20 %.';}
  else if(s.includes('tourne')||s.includes('rotation')){api.current?.rotate();answer='Rotation de 45° appliquée.';}
  else if(s.includes('duplique')||s.includes('copie')){api.current?.duplicate();answer='Copie créée.';}
  else if(s.includes('supprime')||s.includes('efface')){api.current?.remove();answer='Sélection supprimée.';}
  else if(s.includes('beige')||s.includes('sable')){api.current?.color('#c9b99f');answer='Finition beige sable appliquée.';}
  else if(s.includes('noir')){api.current?.color('#292725');answer='Noir charbon appliqué.';}
  else if(s.includes('blanc')){api.current?.color('#f0eee8');answer='Blanc cassé appliqué.';}
  else if(s.includes('violet')){api.current?.color('#8b7cff');answer='Violet appliqué.';}
  else if(s.includes('rouge')){api.current?.color('#ef6262');answer='Rouge appliqué.';}
  else if(s.includes('bleu')){api.current?.color('#529bff');answer='Bleu appliqué.';}
  else if(s.includes('cadr')){api.current?.frame();answer='Vue recadrée.';}
  setMessages(m=>[...m,{role:'user',text:raw},{role:'ai',text:answer}]);setPrompt('');
 };
 const importFile=async e=>{
  const files=Array.from(e.target.files||[]);if(!files.length)return;
  setNotice('Préparation des fichiers…');
  const byName=new Map(),urls=[];
  const normalise=s=>decodeURIComponent(String(s||'').split(/[?#]/)[0]).replace(/\\/g,'/').split('/').pop().toLowerCase();
  for(const f of files){const url=URL.createObjectURL(f);urls.push(url);byName.set(normalise(f.name),url);}
  const manager=new THREE.LoadingManager();
  manager.setURLModifier(request=>{
   if(/^blob:|^data:|^https?:/i.test(request))return request;
   const key=normalise(request),match=byName.get(key);
   if(match)return match;
   return request;
  });
  const readText=f=>f.text();
  const readBuffer=f=>f.arrayBuffer();
  const waitParse=(loader,data,path='')=>new Promise((resolve,reject)=>{
   try{loader.parse(data,path,resolve,reject);}catch(err){reject(err);}
  });
  try{
   const models=files.filter(f=>!['mtl','bin','svg','tif','tiff','hdr','exr'].includes(f.name.split('.').pop().toLowerCase()));
   if(!models.length)throw new Error('Aucun fichier modèle trouvé dans la sélection.');
   for(const f of models){
    const ext=f.name.split('.').pop().toLowerCase(),buffer=()=>readBuffer(f),textFile=()=>readText(f);
    let obj=null;
    if(['png','jpg','jpeg','webp','gif','bmp','tga'].includes(ext)) {
     const source=byName.get(normalise(f.name));
     const texture=await new THREE.TextureLoader().loadAsync(source);texture.colorSpace=THREE.SRGBColorSpace;
     const image=texture.image,ratio=(image?.width||1)/(image?.height||1),height=2.2,width=THREE.MathUtils.clamp(height*ratio,.35,5);
     const mat=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide,transparent:ext==='png'||ext==='webp',toneMapped:false});
     obj=new THREE.Mesh(new THREE.PlaneGeometry(width,height),mat);obj.name=f.name;obj.userData.nexusImage=true;
    }
    else if(ext==='stl'){const g=new STLLoader(manager).parse(await buffer());g.computeVertexNormals();g.center();obj=new THREE.Mesh(g,material());}
    else if(ext==='ply'){const g=new PLYLoader(manager).parse(await buffer());g.computeVertexNormals();g.center();obj=new THREE.Mesh(g,material());}
    else if(ext==='obj'){
     const mtlFile=files.find(x=>x.name.toLowerCase()===f.name.replace(/\\.obj$/i,'.mtl').toLowerCase())||files.find(x=>x.name.toLowerCase().endsWith('.mtl'));
     const loader=new OBJLoader(manager);
     if(mtlFile){const creator=new MTLLoader(manager).parse(await readText(mtlFile),'');creator.preload();loader.setMaterials(creator);}
     obj=loader.parse(await textFile());
     obj.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;if(!n.material)n.material=material();}});
    }
    else if(ext==='glb'||ext==='gltf'){
     const loader=new GLTFLoader(manager);
     const data=await buffer();
     const result=await new Promise((resolve,reject)=>loader.parse(data,'',resolve,reject));
     obj=result.scene;
    }
    else if(ext==='fbx'){obj=new FBXLoader(manager).parse(await buffer(),'');}
    else if(ext==='dae'){const result=new ColladaLoader(manager).parse(await textFile(),'');obj=result.scene;}
    else if(ext==='3mf'){obj=new ThreeMFLoader(manager).parse(await buffer());}
    else if(ext==='amf'){obj=new AMFLoader(manager).parse(await buffer());}
    else if(ext==='pcd'){obj=new PCDLoader(manager).parse(await buffer());}
    else if(ext==='xyz'){const points=new XYZLoader(manager).parse(await textFile());obj=points;}
    else if(ext==='vtk'){const g=new VTKLoader(manager).parse(await buffer());g.computeVertexNormals();obj=new THREE.Mesh(g,material());}
    else if(ext==='3ds'){obj=new TDSLoader(manager).parse(await buffer());}
    else if(ext==='wrl'||ext==='vrml'){obj=new VRMLLoader(manager).parse(await textFile());}
    else throw new Error('Format non pris en charge : .'+ext);
    if(obj){obj.name=f.name.replace(/\\.[^.]+$/,'')||'Modèle importé';api.current.importObject(obj);}
   }
   setNotice(models.length+' élément(s) importé(s), images comprises · ressources associées recherchées dans les fichiers sélectionnés');
  }catch(err){setNotice('Import interrompu : '+(err.message||'fichier invalide'));}
  finally{urls.forEach(URL.revokeObjectURL);e.target.value='';}
 };
 const exportAs=async type=>{const group=api.current?.getGroup();if(!group?.children.length){setNotice('Ajoute ou importe un objet avant l’export.');return;}try{
  if(type==='stl'){const data=new STLExporter().parse(group,{binary:true});save(new Blob([data],{type:'application/octet-stream'}),'nexus-modele.stl');}
  if(type==='obj'){save(new Blob([new OBJExporter().parse(group)],{type:'text/plain'}),'nexus-modele.obj');}
  if(type==='ply'){const data=new PLYExporter().parse(group,{binary:true});save(new Blob([data],{type:'application/octet-stream'}),'nexus-modele.ply');}
  if(type==='glb'){const data=await new GLTFExporter().parseAsync(group,{binary:true});save(new Blob([data],{type:'model/gltf-binary'}),'nexus-projet.glb');}
  setNotice('Export '+type.toUpperCase()+' prêt.');}catch(e){setNotice('Échec export : '+e.message);}};
 const generateFromImage=async()=>{if(!aiImage){setAiStatus('Choisis d’abord une image.');return;}setAiBusy(true);setAiStatus('Connexion au moteur local…');try{const health=await fetch('http://127.0.0.1:7861/health');if(!health.ok)throw new Error('Serveur IA local inaccessible. Lance DEMARRER_IA.bat sur ton PC.');const info=await health.json();if(!info.ready){const missing=Object.entries(info.checks||{}).filter(([,ok])=>!ok).map(([name])=>name);throw new Error('Moteur non prêt'+(missing.length?' · dépendances manquantes : '+missing.join(', '):'')+'. Consulte local-ai/INSTALLATION.md puis vérifie /health.');}setAiStatus(info.gpu?.cuda?('GPU détecté : '+info.gpu.name+' · '+info.gpu.vram_gb+' Go VRAM. Tentative GPU puis secours CPU automatique si nécessaire…'):'CUDA indisponible : génération CPU. Garde le serveur ouvert…');const body=new FormData();body.append('image',aiImage);body.append('quality',aiQuality);const response=await fetch('http://127.0.0.1:7861/generate',{method:'POST',body});if(!response.ok){let detail='Erreur du moteur IA';try{const data=await response.json();detail=data.detail||detail;}catch{}throw new Error(detail);}const buffer=await response.arrayBuffer();await api.current?.importGLB(buffer);const used=response.headers.get('X-NEXUS-Device')||'moteur local';const resolution=response.headers.get('X-NEXUS-Mesh-Resolution');setAiStatus('Modèle importé · '+used+(resolution?' · résolution '+resolution:'')+'.');setNotice('Génération IA terminée · maillage importé');}catch(err){setAiStatus(err.message||'Impossible de joindre le moteur local.');}finally{setAiBusy(false);}};
 const sendToAI=async raw=>{
  const text=raw.trim();if(!text)return;setPrompt('');
  try{
   const response=await fetch('http://127.0.0.1:7861/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:text,history:messages.slice(-12).map(m=>({role:m.role==='ai'?'assistant':'user',content:m.text})),scene:sceneItems.map(o=>({name:o.name})),selected:properties?{name:properties.name,position:properties.position,rotationDegrees:properties.rotation.map(v=>Number((v*180/Math.PI).toFixed(1))),scale:properties.scale,color:properties.color}:{}})});
   if(!response.ok){let detail='Assistant IA indisponible';try{detail=(await response.json()).detail||detail;}catch{}throw new Error(detail);}
   const data=await response.json();
   for(const action of (data.actions||[])){
    if(action.type==='add'){const map={cube:'addCube',sphere:'addSphere',cylinder:'addCylinder',cone:'addCone',torus:'addTorus',plate:'addPlane',vase:'addVase'};if(map[action.shape])api.current?.[map[action.shape]]();}
    else if(action.type==='preset'&&['table','chair','sofa','bed','lamp','bookshelf','robot','plant'].includes(action.value))api.current?.addPreset(action.value);
    else if(action.type==='scale'){const f=Number(action.value);if(Number.isFinite(f)&&f>0.05&&f<20)api.current?.scaleSelected(f);}
    else if(action.type==='rotate'){const deg=Number(action.value);if(Number.isFinite(deg)&&Math.abs(deg)<=3600)api.current?.rotateBy(deg);}
    else if(action.type==='move'&&Array.isArray(action.value)&&action.value.length===3)api.current?.moveSelected(...action.value);
    else if(action.type==='rename'&&typeof action.value==='string')api.current?.updateProperty('name',action.value);
    else if(action.type==='color'&&/^#[0-9a-f]{6}$/i.test(action.value))api.current?.color(action.value);
    else if(action.type==='delete')api.current?.remove();else if(action.type==='duplicate')api.current?.duplicate();else if(action.type==='frame')api.current?.frame();
   }
   setMessages(m=>[...m,{role:'user',text},{role:'ai',text:data.reply||'C’est fait.'}]);
  }catch(err){
   setMessages(m=>[...m,{role:'user',text},{role:'ai',text:'Je n’ai pas pu joindre le cerveau Groq : '+(err.message||'erreur inconnue')+'. Tes objets restent dans la scène. Vérifie que le serveur local tourne et que la clé Groq est configurée. Tu peux toujours utiliser les commandes rapides ci-dessous.'}]);
  }
 };
 const saveProject=()=>exportAs('glb');
 return <div className="app-shell">
  <header className="topbar"><a className="brand" href="#"><span className="brand-mark"><Layers3 size={21}/></span><span>NEXUS <b>3D</b><small>3D CREATION WORKSPACE</small></span></a><div className="top-status"><span className="live-dot"/> MOTEUR WEBGL <span className="divider-v"/> V 0.4</div><button className="top-button" onClick={()=>setNotice('Sélectionne un objet puis utilise les outils Déplacer, Tourner ou Échelle. Import : STL, OBJ/MTL, PLY, GLB/GLTF, FBX, DAE, 3MF, AMF, PCD, XYZ, VTK, 3DS, WRL et images PNG/JPG/WEBP/GIF/BMP.') }><CircleHelp size={16}/> Aide</button></header>
  <main className="workspace">
   <aside className="left-panel"><div className="panel-title">ESPACE DE TRAVAIL <span>01</span></div><button className={'nav-item '+(tab==='create'?'active':'')} onClick={()=>setTab('create')}><WandSparkles size={17}/> Création <span className="nav-chevron">›</span></button><button className={'nav-item '+(tab==='scene'?'active':'')} onClick={()=>setTab('scene')}><Layers3 size={17}/> Scène <span className="count">{count}</span></button>
    {tab==='create'?<><div className="panel-separator"/><div className="panel-title">GÉOMÉTRIE</div><div className="tool-grid"><button onClick={()=>add('addCube')}><Box/><span>Cube</span></button><button onClick={()=>add('addSphere')}><CircleHelp/><span>Sphère</span></button><button onClick={()=>add('addCylinder')}><Grid3X3/><span>Cylindre</span></button><button onClick={()=>add('addCone')}><Triangle/><span>Cône</span></button><button onClick={()=>add('addTorus')}><RefreshCw/><span>Tore</span></button><button onClick={()=>add('addPlane')}><Plus/><span>Plaque</span></button></div>
    <div className="panel-separator"/><div className="panel-title">ASSEMBLAGES RAPIDES</div><div className="preset-grid"><button onClick={()=>api.current?.addVase('japandi')}>Vase Japandi</button><button onClick={()=>api.current?.addVase('boule')}>Vase boule</button><button onClick={()=>api.current?.addVase('bouteille')}>Vase bouteille</button><button onClick={()=>api.current?.addVase('organique')}>Vase organique</button><button onClick={()=>api.current?.addPreset('table')}>Table</button><button onClick={()=>api.current?.addPreset('chair')}>Chaise</button><button onClick={()=>api.current?.addPreset('sofa')}>Canapé</button><button onClick={()=>api.current?.addPreset('bed')}>Lit</button><button onClick={()=>api.current?.addPreset('lamp')}>Lampe</button><button onClick={()=>api.current?.addPreset('bookshelf')}>Étagère</button><button onClick={()=>api.current?.addPreset('robot')}>Robot</button><button onClick={()=>api.current?.addPreset('plant')}>Plante</button></div><button className="wide-tool" onClick={()=>fileRef.current?.click()}><Upload size={16}/> Importer des fichiers</button><input ref={fileRef} type="file" multiple accept=".stl,.obj,.mtl,.glb,.gltf,.bin,.png,.jpg,.jpeg,.webp,.ply,.fbx,.dae,.3mf,.amf,.pcd,.xyz,.vtk,.3ds,.wrl,.vrml" hidden onChange={importFile}/><div className="format-hint">STL · OBJ/MTL · PLY · GLB/GLTF · FBX · DAE · 3MF · AMF · PCD · XYZ · VTK · 3DS · WRL · PNG/JPG/WEBP</div><div className="panel-separator"/><div className="panel-title">EXPORTER</div><div className="export-list"><button onClick={()=>exportAs('stl')}><Download size={15}/> STL <small>Impression</small></button><button onClick={()=>exportAs('obj')}><Download size={15}/> OBJ <small>Maillage</small></button><button onClick={()=>exportAs('ply')}><Download size={15}/> PLY <small>Nuage / mesh</small></button><button onClick={()=>exportAs('glb')}><Download size={15}/> GLB <small>Projet complet</small></button></div><button className="wide-tool save-project" onClick={saveProject}><Save size={15}/> Sauvegarder le projet (.glb)</button></>:<><div className="panel-separator"/><div className="panel-title">OBJETS DE LA SCÈNE</div><div className="scene-list">{sceneItems.length?sceneItems.map(o=><button key={o.id} onClick={()=>api.current?.selectById(o.id)} className={selected===o.name?'scene-row active':'scene-row'}><Box size={14}/><span>{o.name}</span></button>):<p className="empty-scene">Aucun objet. Ajoute ou importe un modèle.</p>}</div><button className="wide-tool" onClick={()=>{api.current?.clear();setNotice('Scène vidée');}}><Trash2 size={15}/> Vider la scène</button></>}
    <div className="left-foot"><Sparkles size={15}/> Gratuit · Traitement local · Sans compte</div>
   </aside>
   <section className="center-panel"><div className="canvas-toolbar"><div><span className="crumb">PROJET</span><strong>Mon espace 3D</strong><span className="save-state"><i/> Session locale</span></div><div className="canvas-actions"><button title="Annuler (Ctrl+Z)" disabled={!canUndo} onClick={()=>api.current?.undo()}><Undo2 size={16}/></button><button title="Rétablir (Ctrl+Y)" disabled={!canRedo} onClick={()=>api.current?.redo()}><Redo2 size={16}/></button><button className={mode==='translate'?'tool-active':''} title="Déplacer" onClick={()=>setTool('translate')}><Move3D size={16}/></button><button className={mode==='rotate'?'tool-active':''} title="Tourner" onClick={()=>setTool('rotate')}><Rotate3D size={16}/></button><button className={mode==='scale'?'tool-active':''} title="Échelle" onClick={()=>setTool('scale')}><Scaling size={16}/></button><button title="Cadrer la scène" onClick={()=>api.current?.frame()}><Focus size={16}/></button><button title="Cadrer la sélection (F)" onClick={()=>api.current?.frameSelected()}><Focus size={16}/></button><button title="Réinitialiser la transformation" onClick={()=>api.current?.resetSelected()}><RefreshCw size={16}/></button><button title="Dupliquer la sélection" onClick={()=>api.current?.duplicate()}><Copy size={16}/></button><button title="Supprimer la sélection" onClick={()=>api.current?.remove()}><Trash2 size={16}/></button></div></div>
    <Viewer apiRef={api} onSelection={setSelected} onObjects={setCount} onScene={setSceneItems} onProperties={setProperties} onHistory={(u,r)=>{setCanUndo(u);setCanRedo(r);}}/><div className="bottom-info"><span><i className="status-dot"/> {notice}</span><span>{count} objet{count>1?'s':''} <b>·</b> {selected}</span></div>
   </section>
   <aside className="right-panel"><div className="right-tabs"><button className="selected"><WandSparkles size={15}/> Assistant</button><button onClick={()=>setTab('scene')}><Layers3 size={15}/> Scène</button></div>
    <div className="assistant-intro"><div className="assistant-icon"><Sparkles size={20}/></div><div><b>NEXUS Studio</b><small>Outils de modélisation intégrés</small></div><span className="online">GROQ / LOCAL</span></div>
    <div className="capability-card"><b>Formats pris en charge</b><p>Import : STL, OBJ/MTL, PLY, GLB/GLTF, FBX, DAE, 3MF, AMF, PCD, XYZ, VTK, 3DS, WRL.</p><p>Export : STL, OBJ, PLY, GLB.</p><small>Les images importées deviennent des plans 2D manipulables dans la scène (référence, visuel ou texture). Pour OBJ/MTL et GLTF, sélectionne aussi les textures et fichiers associés. Les formats complexes peuvent varier selon leur version.</small></div>
    <div className="ai-generator"><div className="ai-generator-title"><Sparkles size={16}/><b>IA · IMAGE VERS 3D</b><span>EXPÉRIMENTAL</span></div><p>Transforme une photo en maillage 3D avec TripoSR sur ton PC.</p><input ref={aiImageRef} type="file" accept="image/png,image/jpeg,image/webp,image/bmp" hidden onChange={e=>setAiImage(e.target.files?.[0]||null)}/><button className="ai-pick" onClick={()=>aiImageRef.current?.click()}><Upload size={15}/>{aiImage?aiImage.name:'Choisir une image'}</button><label className="ai-quality">Précision du maillage<select value={aiQuality} onChange={e=>setAiQuality(e.target.value)} disabled={aiBusy}><option value="rapide">Rapide · 128</option><option value="equilibre">Équilibré · 160</option><option value="detail">Détaillé · 192</option><option value="ultra">Ultra · 256 (très lent)</option></select></label><button className="ai-generate" disabled={!aiImage||aiBusy} onClick={generateFromImage}>{aiBusy?'Génération en cours…':'Générer le modèle 3D'}</button><small className="ai-status">{aiStatus}</small><small className="ai-disclaimer">Nécessite le serveur local démarré. NEXUS détecte CUDA automatiquement : il tente un profil GPU réduit sur ta GTX 1060 3 Go puis bascule sur CPU si la VRAM manque. La qualité dépend aussi de la photo ; une résolution plus élevée ne recrée pas les détails invisibles.</small></div>
    <div className="multiview-card local-geometry-card"><div className="ai-generator-title"><Sparkles size={16}/><b>RECONSTRUCTION 3D MULTI-VUES</b><span>GPU DISTANT</span></div><p>Envoie 8 à 60 photos du même objet : COLMAP fusionne les vues en une reconstruction géométrique unique sur le GPU distant quand il est disponible. Ton PC ne fait pas le calcul.</p><a className="ai-generate ai-cloud-link" href="https://colab.research.google.com/github/paxze854-blip/nexus-3d-ai/blob/main/cloud-ai/NEXUS_MultiView_Colab.ipynb" target="_blank" rel="noreferrer">Lancer la reconstruction multi-vues ↗</a><small className="ai-disclaimer">Dans Colab : active Exécution → Modifier le type d’exécution → GPU, exécute les cellules, puis envoie les photos de tous les côtés du même objet. Le notebook fusionne les vues et exporte un seul GLB à importer ici. Préfère 20–60 photos nettes avec 60–80 % de recouvrement. Le GPU gratuit n’est pas garanti et les quotas varient.</small><a className="ai-cloud-link" href="https://colab.research.google.com/github/paxze854-blip/nexus-3d-ai/blob/main/cloud-ai/NEXUS_Colab_GPU.ipynb" target="_blank" rel="noreferrer">Génération TripoSR depuis une seule photo ↗</a><small className="ai-disclaimer">TripoSR reste le mode rapide mono-image. La reconstruction multi-vues utilise la photogrammétrie COLMAP : ce n’est pas une fusion de TripoSR.</small><div className="ai-generator-title"><Sparkles size={16}/><b>ATELIER 3D LOCAL</b><span>SANS CLOUD</span></div><button className="ai-generate" onClick={()=>{api.current?.addVase('japandi');setNotice('Vase Japandi nervuré créé localement');}}>Créer un vase Japandi nervuré</button><small className="ai-disclaimer">Les outils de modélisation, matériaux et import/export restent utilisables localement.</small></div>
    <div className="properties-panel"><div className="properties-heading"><b>PROPRIÉTÉS DE L'OBJET</b><span>{properties?'ACTIF':'—'}</span></div>{properties?<><label className="property-name">Nom<input value={properties.name} onChange={e=>api.current?.updateProperty('name',e.target.value)}/></label>{['position','rotation','scale'].map(key=><div className="property-group" key={key}><small>{key==='position'?'POSITION (m)':key==='rotation'?'ROTATION (°)':'ÉCHELLE'}</small><div className="xyz-fields">{['X','Y','Z'].map((axis,i)=><label key={axis}><i>{axis}</i><input type="number" step={key==='rotation'?1:.1} value={key==='rotation'?Number((properties[key][i]*180/Math.PI).toFixed(1)):Number(properties[key][i].toFixed(3))} onChange={e=>{const next=[...properties[key]];next[i]=key==='rotation'?Number(e.target.value)*Math.PI/180:Number(e.target.value);api.current?.updateProperty(key,next);}}/></label>)}</div></div>)}<label className="property-color">Couleur <input type="color" value={properties.color} onChange={e=>api.current?.updateProperty('color',e.target.value)}/></label><div className="pbr-controls"><b>MATÉRIAUX PBR</b><label>Rugosité <span>{properties.roughness.toFixed(2)}</span><input type="range" min="0" max="1" step="0.01" value={properties.roughness} onChange={e=>api.current?.setMaterial('roughness',e.target.value)}/></label><label>Métallicité <span>{properties.metalness.toFixed(2)}</span><input type="range" min="0" max="1" step="0.01" value={properties.metalness} onChange={e=>api.current?.setMaterial('metalness',e.target.value)}/></label><small>Cartes : couleur, normale, rugosité.</small><label className="texture-upload">Albédo / couleur<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)api.current?.setTextureMap('map',URL.createObjectURL(f));e.target.value='';}}/></label><label className="texture-upload">Carte de normales<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)api.current?.setTextureMap('normalMap',URL.createObjectURL(f));e.target.value='';}}/></label><label className="texture-upload">Carte de rugosité<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)api.current?.setTextureMap('roughnessMap',URL.createObjectURL(f));e.target.value='';}}/></label></div><div className="mesh-tools"><b>NETTOYAGE DU MAILLAGE</b><button onClick={()=>{api.current?.smoothSelected();setNotice('Lissage Laplacien appliqué aux maillages indexés');}}>Lisser le maillage</button><button onClick={()=>{api.current?.repairSelected();setNotice('Coordonnées et normales contrôlées');}}>Nettoyer / recalculer les normales</button><small>Nettoyage géométrique de base uniquement. Les trous, auto-intersections et défauts non-manifold nécessitent un moteur de réparation dédié.</small></div></>:<p className="properties-empty">Sélectionne un objet pour modifier ses valeurs numériques.</p>}</div>
    <div className="chat-log">{messages.map((m,i)=><div className={'message '+m.role} key={i}><div className="message-avatar">{m.role==='ai'?<Sparkles size={14}/>:<span>TOI</span>}</div><div className="message-body"><small>{m.role==='ai'?'NEXUS':'VOUS'}</small><p>{m.text}</p></div></div>)}</div>
    <div className="suggestions"><small>COMMANDES RAPIDES</small><button onClick={()=>command('Crée un vase Japandi')}>Vase Japandi</button><button onClick={()=>command('Agrandis de 20 %')}>Agrandir 20 %</button><button onClick={()=>command('Applique une finition beige sable')}>Beige sable</button></div>
    <form className="chat-input" onSubmit={e=>{e.preventDefault();if(prompt.trim())sendToAI(prompt.trim());}}><input value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Parle à NEXUS : crée un vase Japandi…"/><button type="submit" aria-label="Envoyer"><Send size={17}/></button></form><div className="assistant-note"><MessageSquare size={13}/> Groq gratuit avec quotas · commandes locales disponibles</div>
   </aside>
  </main>
 </div>;
}
