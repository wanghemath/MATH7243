import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RotateCcw, Maximize, Minimize } from 'lucide-react';

const vec = p => new THREE.Vector3(p[0],p[2],-p[1]);
const palette={teal:0x087f75,red:0xd14666,gold:0xc99023,blue:0x4278c5,ink:0x313d3b};
function label(text, position, color='#344b45') {
  const canvas=document.createElement('canvas');const ctx=canvas.getContext('2d');ctx.font='500 64px sans-serif';canvas.width=Math.ceil(ctx.measureText(text).width)+28;canvas.height=128;
  ctx.font='500 64px sans-serif';ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(text,canvas.width/2,86);
  const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas),depthTest:false}));
  sprite.position.copy(vec(position));sprite.scale.set(canvas.width/128*.85,.85,1);return sprite;
}
export default function Scene({data,title}) {
  const host=useRef(null), engine=useRef(null);const [error,setError]=useState('');const [expanded,setExpanded]=useState(false);
  useEffect(()=>{
    const el=host.current;let renderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});}catch{setError('3D rendering is unavailable in this browser. The equations and numerical results remain available.');return;}
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0xf3f7f5);renderer.domElement.setAttribute('aria-label',title);renderer.domElement.setAttribute('role','img');renderer.domElement.tabIndex=0;el.prepend(renderer.domElement);
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,200);camera.position.fromArray(data.camera||[-9,7,10]);camera.up.set(0,1,0);
    const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.7,0);controls.enableDamping=true;controls.minDistance=5;controls.maxDistance=35;controls.update();controls.saveState();
    const grid=new THREE.GridHelper(10,10,0xb4c9c2,0xdce7e2);grid.position.y=-.018;scene.add(grid);
    const root=new THREE.Group();scene.add(root);
    let tick=0,frame;
    const render=()=>{controls.update();renderer.render(scene,camera);renderer.domElement.dataset.frame=String(++tick);frame=requestAnimationFrame(render);};render();
    const resize=new ResizeObserver(()=>{const {width,height}=el.getBoundingClientRect();renderer.setSize(width,height);camera.aspect=width/height;camera.fov=camera.aspect<1.2?48:38;camera.updateProjectionMatrix();});resize.observe(el);
    const key=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home'].includes(e.key))return;e.preventDefault();if(e.key==='Home')controls.reset();else{const offset=camera.position.clone().sub(controls.target);if(e.key==='ArrowLeft'||e.key==='ArrowRight')offset.applyAxisAngle(new THREE.Vector3(0,1,0),e.key==='ArrowLeft'?.12:-.12);else offset.multiplyScalar(e.key==='ArrowUp'?.9:1.1);camera.position.copy(controls.target).add(offset);controls.update();}};
    renderer.domElement.addEventListener('keydown',key);engine.current={root,controls,renderer,scene};
    return()=>{cancelAnimationFrame(frame);resize.disconnect();controls.dispose();scene.traverse(dispose);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();engine.current=null;};
  },[]);
  useEffect(()=>{
    const e=engine.current;if(!e)return;
    e.root.traverse(dispose);e.root.clear();
    const color=c=>palette[c]??c;
    for(const item of data.lines||[]){
      const geometry=new THREE.BufferGeometry().setFromPoints(item.points.map(vec));
      const material=item.dashed?new THREE.LineDashedMaterial({color:color(item.color),dashSize:.12,gapSize:.08}):new THREE.LineBasicMaterial({color:color(item.color),transparent:true,opacity:item.opacity??1});
      const line=new THREE.Line(geometry,material);if(item.dashed)line.computeLineDistances();e.root.add(line);
    }
    for(const item of data.points||[]){
      const sphere=new THREE.Mesh(new THREE.SphereGeometry(item.size||.07,12,10),new THREE.MeshBasicMaterial({color:color(item.color)}));sphere.position.copy(vec(item.point));e.root.add(sphere);
    }
    for(const item of data.meshes||[]){
      const geometry=new THREE.BufferGeometry().setFromPoints(item.vertices.map(vec));geometry.setIndex(item.indices);geometry.computeVertexNormals();
      const material=new THREE.MeshBasicMaterial({color:color(item.color),side:THREE.DoubleSide,transparent:true,opacity:item.opacity??.15,depthWrite:false,wireframe:item.wireframe||false});
      e.root.add(new THREE.Mesh(geometry,material));
    }
    for(const item of data.labels||[])e.root.add(label(item.text,item.point,item.color));
    for(const [i,p] of [[0,[5.3,0,0]],[1,[0,5.3,0]],[2,[0,0,5.3]]]){const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([vec([0,0,0]),vec(p)]),new THREE.LineBasicMaterial({color:0xa5b8b0}));e.root.add(line,label(data.axisNames?.[i]||['x₁','x₂','x₃'][i],p));}
  },[data]);
  return <div className={`scene-wrap ${expanded?'expanded':''}`}><div className="scene-tools"><button className="icon-button" title="Reset camera" aria-label="Reset camera" onClick={()=>engine.current?.controls.reset()}><RotateCcw size={17}/></button><button className="icon-button" title={expanded?'Exit enlarged view':'Enlarge 3D view'} aria-label={expanded?'Exit enlarged view':'Enlarge 3D view'} onClick={()=>setExpanded(!expanded)}>{expanded?<Minimize size={17}/>:<Maximize size={17}/>}</button></div><div ref={host} className="scene" data-testid="scene">{error&&<p className="scene-error" role="alert">{error}</p>}</div></div>;
}
function dispose(obj){obj.geometry?.dispose();const materials=Array.isArray(obj.material)?obj.material:[obj.material];for(const material of materials){material?.map?.dispose();material?.dispose();}}
