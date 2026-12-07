import React,{useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {STLExporter} from 'three/examples/jsm/exporters/STLExporter.js';
import {OBJExporter} from 'three/examples/jsm/exporters/OBJExporter.js';
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';
import {STLLoader} from 'three/examples/jsm/loaders/STLLoader.js';
import {OBJLoader} from 'three/examples/jsm/loaders/OBJLoader.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {Box,CircleHelp,Download,Focus,Grid3X3,Layers3,MessageSquare,MousePointer2,Send,Settings2,Sparkles,Trash2,Triangle,Upload,WandSparkles} from 'lucide-react';
const material=(color='#8b7cff')=>new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.08});
function save(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url);}
function Viewer({apiRef,onSelection,onObjects}){
 const host=useRef(null);
 useEffect(()=>{
  const scene=new THREE.Scene();scene.background=new THREE.Color('#0b1120');
  const camera=new THREE.PerspectiveCamera(45,1,.1,1000);camera.position.set(5,4,7);
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;host.current.appendChild(renderer.domElement);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;
  scene.add(new THREE.HemisphereLight(0xb9c9ff,0x242a3b,2));const light=new THREE.DirectionalLight(0xffffff,2.4);light.position.set(5,8,5);light.castShadow=true;scene.add(light);
  scene.add(new THREE.GridHelper(16,32,0x394765,0x202c42));const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.18}));floor.rotation.x=-Math.PI/2;floor.position.y=-.012;floor.receiveShadow=true;scene.add(floor);
  const group=new THREE.Group();scene.add(group);let selected=null;
  const select=obj=>{if(selected?.material?.emissive)selected.material.emissive.setHex(0);selected=obj;if(selected?.material?.emissive)selected.material.emissive.setHex(0x292044);onSelection(obj?.name||'Aucun objet');};
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const click=e=>{const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(group.children,true);select(hits[0]?.object||null);};
  renderer.domElement.addEventListener('pointerdown',click);
  const resize=()=>{const w=host.current.clientWidth,h=host.current.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);};const ro=new ResizeObserver(resize);ro.observe(host.current);resize();
  let frame;const animate=()=>{frame=requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);};animate();
  const add=(geometry,label)=>{geometry.computeBoundingBox();const mesh=new THREE.Mesh(geometry,material());mesh.name=label+' '+(group.children.length+1);mesh.castShadow=true;mesh.receiveShadow=true;mesh.position.y=Math.max(0,-geometry.boundingBox.min.y);group.add(mesh);select(mesh);onObjects(group.children.length);};
  apiRef.current={
   addCube:()=>add(new THREE.BoxGeometry(1.5,1.5,1.5),'Cube'),
   addSphere:()=>add(new THREE.SphereGeometry(.9,40,28),'Sphère'),
   addCylinder:()=>add(new THREE.CylinderGeometry(.8,.8,1.6,48),'Cylindre'),
   addCone:()=>add(new THREE.ConeGeometry(.9,1.8,48),'Cône'),
   clear:()=>{group.clear();select(null);onObjects(0);},
   remove:()=>{if(selected){group.remove(selected);selected.geometry?.dispose();select(null);onObjects(group.children.length);}},
   color:c=>{if(selected?.material?.color)selected.material.color.set(c);},
   rotate:()=>{if(selected)selected.rotation.y+=Math.PI/4;},
   frame:()=>{controls.target.set(0,0,0);camera.position.set(5,4,7);controls.update();},
   importObject:obj=>{obj.traverse(n=>{if(n.isMesh){n.castShadow=true;n.material=n.material||material();}});group.add(obj);select(obj);onObjects(group.children.length);},
   getGroup:()=>group,setSelection:select
  };
  return()=>{cancelAnimationFrame(frame);ro.disconnect();renderer.domElement.removeEventListener('pointerdown',click);controls.dispose();renderer.dispose();host.current?.removeChild(renderer.domElement);};
 },[]);
 return <div className="viewport" ref={host}><div className="viewport-hint"><MousePointer2 size={14}/> Glisser pour orbiter · Molette pour zoomer</div><div className="axis">X <i/> Y <i/> Z</div></div>;
}
export default function App(){
 const api=useRef(null),fileRef=useRef(null),[count,setCount]=useState(0),[selected,setSelected]=useState('Aucun objet'),[prompt,setPrompt]=useState(''),[notice,setNotice]=useState('Prêt à créer'),[tab,setTab]=useState('create');
 const [messages,setMessages]=useState([{role:'ai',text:'Bonjour ! Je suis NEXUS. Décris-moi une forme ou utilise les outils pour commencer. (Ex. : « crée un cube »)'}]);
 const add=kind=>{api.current?.[kind]();setNotice('Objet ajouté à la scène');};
 const command=raw=>{const s=raw.toLowerCase();let answer='Je peux créer un cube, une sphère, un cylindre ou un cône, changer la couleur, tourner ou supprimer la sélection.';
  if(s.includes('cube')||s.includes('boîte')||s.includes('boite')){add('addCube');answer='Cube ajouté dans la scène.';}
  else if(s.includes('sphère')||s.includes('sphere')||s.includes('boule')){add('addSphere');answer='Sphère ajoutée dans la scène.';}
  else if(s.includes('cylindre')){add('addCylinder');answer='Cylindre ajouté dans la scène.';}
  else if(s.includes('cône')||s.includes('cone')){add('addCone');answer='Cône ajouté dans la scène.';}
  else if(s.includes('tourne')||s.includes('rotation')){api.current?.rotate();answer='Rotation appliquée à la sélection.';}
  else if(s.includes('supprime')||s.includes('efface')){api.current?.remove();answer='Objet supprimé.';}
  else if(s.includes('violet')){api.current?.color('#8b7cff');answer='Couleur violette appliquée.';}
  else if(s.includes('rouge')){api.current?.color('#ef6262');answer='Couleur rouge appliquée.';}
  else if(s.includes('bleu')){api.current?.color('#529bff');answer='Couleur bleue appliquée.';}
  setMessages(m=>[...m,{role:'user',text:raw},{role:'ai',text:answer}]);setPrompt('');
 };
 const importFile=async e=>{const f=e.target.files?.[0];if(!f)return;const url=URL.createObjectURL(f),ext=f.name.split('.').pop().toLowerCase();try{
  if(ext==='stl'){const g=await new STLLoader().loadAsync(url);g.computeVertexNormals();g.center();api.current.importObject(new THREE.Mesh(g,material()));}
  else if(ext==='obj'){const o=await new OBJLoader().loadAsync(url);o.traverse(n=>{if(n.isMesh)n.material=material();});api.current.importObject(o);}
  else if(ext==='gltf'||ext==='glb'){const result=await new GLTFLoader().loadAsync(url);api.current.importObject(result.scene);}
  else throw new Error('Format non pris en charge.');setNotice('Modèle importé : '+f.name);
 }catch(err){setNotice(err.message||'Erreur lors de l’import');}finally{URL.revokeObjectURL(url);e.target.value='';}};
 const exportAs=async type=>{const group=api.current?.getGroup();if(!group?.children.length){setNotice('Ajoute un objet avant l’export.');return;}try{
  if(type==='stl'){const data=new STLExporter().parse(group,{binary:true});save(new Blob([data],{type:'application/octet-stream'}),'nexus-modele.stl');}
  if(type==='obj'){save(new Blob([new OBJExporter().parse(group)],{type:'text/plain'}),'nexus-modele.obj');}
  if(type==='glb'){const data=await new GLTFExporter().parseAsync(group,{binary:true});save(new Blob([data],{type:'model/gltf-binary'}),'nexus-modele.glb');}
  setNotice('Export '+type.toUpperCase()+' prêt.');
 }catch(e){setNotice('Échec export : '+e.message);}};
 return <div className="app-shell">
  <header className="topbar"><a className="brand" href="#"><span className="brand-mark"><Layers3 size={21}/></span><span>NEXUS <b>3D</b><small>AI STUDIO</small></span></a><div className="top-status"><span className="live-dot"/> STUDIO LOCAL <span className="divider-v"/> VERSION 0.1</div><button className="top-button" onClick={()=>setNotice('Aide : crée une primitive, importe un fichier ou utilise le chat.')}><CircleHelp size={16}/> Aide</button></header>
  <main className="workspace">
   <aside className="left-panel"><div className="panel-title">ESPACE DE TRAVAIL <span>01</span></div><button className={'nav-item '+(tab==='create'?'active':'')} onClick={()=>setTab('create')}><WandSparkles size={17}/> Création <span className="nav-chevron">›</span></button><button className={'nav-item '+(tab==='scene'?'active':'')} onClick={()=>setTab('scene')}><Layers3 size={17}/> Scène <span className="count">{count}</span></button><div className="panel-separator"/><div className="panel-title">OUTILS RAPIDES</div>
    <div className="tool-grid"><button onClick={()=>add('addCube')}><Box/><span>Cube</span></button><button onClick={()=>add('addSphere')}><CircleHelp/><span>Sphère</span></button><button onClick={()=>add('addCylinder')}><Grid3X3/><span>Cylindre</span></button><button onClick={()=>add('addCone')}><Triangle/><span>Cône</span></button></div>
    <button className="wide-tool" onClick={()=>fileRef.current?.click()}><Upload size={16}/> Importer un modèle</button><input ref={fileRef} type="file" accept=".stl,.obj,.glb,.gltf" hidden onChange={importFile}/><div className="panel-separator"/><div className="panel-title">EXPORT 3D</div>
    <div className="export-list"><button onClick={()=>exportAs('stl')}><Download size={15}/> STL <small>Impression 3D</small></button><button onClick={()=>exportAs('obj')}><Download size={15}/> OBJ <small>Maillage</small></button><button onClick={()=>exportAs('glb')}><Download size={15}/> GLB <small>Scène 3D</small></button></div><div className="left-foot"><Sparkles size={15}/> Gratuit · Sans crédits · Open source</div>
   </aside>
   <section className="center-panel"><div className="canvas-toolbar"><div><span className="crumb">PROJET</span><strong>Sans titre</strong><span className="save-state"><i/> En local</span></div><div className="canvas-actions"><button title="Cadrer la scène" onClick={()=>api.current?.frame()}><Focus size={16}/></button><button title="Désélectionner" onClick={()=>api.current?.setSelection(null)}><MousePointer2 size={16}/></button><button title="Tout supprimer" onClick={()=>{api.current?.clear();setNotice('Scène vidée');}}><Trash2 size={16}/></button></div></div>
    <Viewer apiRef={api} onSelection={setSelected} onObjects={setCount}/><div className="bottom-info"><span><i className="status-dot"/> {notice}</span><span>{count} objet{count>1?'s':''} <b>·</b> {selected}</span></div>
   </section>
   <aside className="right-panel"><div className="right-tabs"><button className="selected"><WandSparkles size={15}/> Assistant</button><button onClick={()=>setNotice('Sélection : '+selected)}><Settings2 size={15}/> Propriétés</button></div>
    <div className="assistant-intro"><div className="assistant-icon"><Sparkles size={20}/></div><div><b>Assistant NEXUS</b><small>Ton copilote de création 3D</small></div><span className="online">EN LIGNE</span></div>
    <div className="chat-log">{messages.map((m,i)=><div className={'message '+m.role} key={i}><div className="message-avatar">{m.role==='ai'?<Sparkles size={14}/>:<span>TOI</span>}</div><div className="message-body"><small>{m.role==='ai'?'NEXUS':'VOUS'}</small><p>{m.text}</p></div></div>)}</div>
    <div className="suggestions"><small>ESSAIE PAR EXEMPLE</small><button onClick={()=>command('Crée un cube')}>Créer un cube</button><button onClick={()=>command('Crée une sphère')}>Créer une sphère</button><button onClick={()=>command('Mets la sélection en violet')}>Couleur violette</button></div>
    <form className="chat-input" onSubmit={e=>{e.preventDefault();if(prompt.trim())command(prompt.trim());}}><input value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Décris ce que tu veux créer…"/><button type="submit" aria-label="Envoyer"><Send size={17}/></button></form><div className="assistant-note"><MessageSquare size={13}/> Assistant de commandes intégré · IA générative à venir</div>
   </aside>
  </main>
 </div>;
}