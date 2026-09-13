import * as THREE from 'three';
import { GLTFLoader } from './assets/vendor/loaders/GLTFLoader.js';
import { RoomEnvironment } from './assets/vendor/environments/RoomEnvironment.js';

const journey=document.querySelector('.journey');
const panels=[...document.querySelectorAll('.chapter')];
const canvas=document.querySelector('#space-canvas');
const cosmos=document.querySelector('#cosmos');
const motionButton=document.querySelector('.motion-toggle');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const names=['DEEP SPACE','EARTH','DEBRIS FIELD','THE MOON','RELAY ORBIT','MARS'];
let paused=reduced.matches, target=0, progress=0, active=0, last=performance.now(), elapsed=0;
let renderer,scene,camera,satelliteRig,world,starfield,earth,moon,mars,clouds,rocks,relay;
let pointer={x:0,y:0}, scrollDirty=true, visible=true;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const keys=[{x:0,y:1,z:33},{x:-1,y:3,z:-4},{x:3,y:1,z:-63},{x:-2,y:3,z:-112},{x:1,y:1,z:-168},{x:0,y:2,z:-219}];
function getRaw(){return clamp((scrollY-journey.offsetTop)/Math.max(1,journey.offsetHeight-innerHeight))*5}
function jump(index){const y=journey.offsetTop+(index/5)*(journey.offsetHeight-innerHeight);window.scrollTo({top:y,behavior:paused?'instant':'smooth'})}
document.querySelectorAll('[data-jump]').forEach(el=>el.addEventListener('click',event=>{event.preventDefault();jump(Number(el.dataset.jump))}));
function setMotion(){document.body.classList.toggle('no-motion',paused);motionButton.setAttribute('aria-pressed',String(paused));motionButton.setAttribute('aria-label',paused?'Resume visual motion':'Pause visual motion');motionButton.textContent=paused?'Resume motion ▷':'Pause motion Ⅱ';scrollDirty=true}
motionButton.addEventListener('click',()=>{paused=!paused;setMotion()});
reduced.addEventListener('change',e=>{paused=e.matches;setMotion()});setMotion();
window.addEventListener('scroll',()=>{scrollDirty=true},{passive:true});
window.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){pointer.x=(e.clientX/innerWidth-.5)*2;pointer.y=(e.clientY/innerHeight-.5)*2}},{passive:true});
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;last=performance.now();if(visible)requestAnimationFrame(frame)});
function updateCopy(raw){
 const index=Math.round(raw);active=index;
 panels.forEach((p,i)=>{const dist=Math.abs(raw-i);const show=i===index;let opacity=clamp((.64-dist)/.27);if(paused)opacity=i===index?1:0;p.classList.toggle('active',show);p.style.opacity=String(opacity);p.style.transform=paused?'none':`translateY(${(i-raw)*45}px)`;p.inert=opacity<.45||i!==index;});
 document.querySelector('#scene-name').textContent=names[index];
 document.querySelector('#flight-progress').textContent=`0${index+1} / 06`;
 document.querySelector('.flight-progress-track>span').style.width=`${raw/5*100}%`;
 document.querySelectorAll('.journey-nav [data-jump]').forEach(b=>{if(Number(b.dataset.jump)===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
 const after=clamp((scrollY-(journey.offsetTop+journey.offsetHeight-innerHeight))/innerHeight);
 cosmos.style.opacity=String(lerp(1,.3,after));
}
let seeded=1704;function random(){seeded=(seeded*1664525+1013904223)>>>0;return seeded/4294967296}
function texture(path,color=true){const t=new THREE.TextureLoader().load(path);if(color)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);return t}
function atmosphere(radius,color){return new THREE.Mesh(new THREE.SphereGeometry(radius,64,32),new THREE.ShaderMaterial({uniforms:{glowColor:{value:new THREE.Color(color)}},vertexShader:`varying vec3 n;varying vec3 view;void main(){vec4 world=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);view=normalize(cameraPosition-world.xyz);gl_Position=projectionMatrix*viewMatrix*world;}`,fragmentShader:`varying vec3 n;varying vec3 view;uniform vec3 glowColor;void main(){float fresnel=pow(1.-max(dot(normalize(n),normalize(view)),0.),4.);gl_FragColor=vec4(glowColor,fresnel*.5);}`,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));}
function planet(name,radius,position,path,bump,color){const group=new THREE.Group();group.name=name;group.position.set(...position);const map=texture(path);const surface=new THREE.Mesh(new THREE.SphereGeometry(radius,96,64),new THREE.MeshStandardMaterial({map,roughness:.97,metalness:0,bumpMap:bump?map:null,bumpScale:bump?.07:0}));group.add(surface);if(color)group.add(atmosphere(radius*1.018,color));world.add(group);return group}
function makeRocks(){
 const geo=new THREE.IcosahedronGeometry(1,2);const pos=geo.attributes.position;const v=new THREE.Vector3();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);const n=1+.11*Math.sin(v.x*17+v.z*5)*Math.cos(v.y*13)+.07*Math.sin(v.y*28-v.x*9);v.multiplyScalar(n);pos.setXYZ(i,v.x,v.y,v.z)}geo.computeVertexNormals();const material=new THREE.MeshStandardMaterial({map:texture('./assets/planets/moon.jpg'),color:0x8e827b,roughness:1,bumpMap:texture('./assets/planets/moon.jpg',false),bumpScale:.035});
  const mesh=new THREE.InstancedMesh(geo,material,95);const obj=new THREE.Object3D();
  for(let i=0;i<95;i++){const side=random()>.45?1:-1;obj.position.set(side*(4+random()*19),-9+random()*22,-61-random()*48);obj.rotation.set(random()*6,random()*6,random()*6);const size=.22+Math.pow(random(),3)*1.8;obj.scale.set(size,size*(.5+random()*.6),size);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)}world.add(mesh);return mesh;
 }
function makeStars(){const count=3500;const points=new Float32Array(count*3),colors=new Float32Array(count*3);for(let i=0;i<count;i++){points[i*3]=(random()-.5)*700;points[i*3+1]=(random()-.5)*380;points[i*3+2]=-380+random()*480;const white=.4+random()*.6;colors[i*3]=white;colors[i*3+1]=white*(.85+random()*.15);colors[i*3+2]=white;}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(points,3));g.setAttribute('color',new THREE.BufferAttribute(colors,3));const p=new THREE.Points(g,new THREE.PointsMaterial({size:.15,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:.8}));scene.add(p);return p}
function proceduralCompanion(){
 const root=new THREE.Group();root.name='Satellite fallback';const gold=new THREE.MeshStandardMaterial({color:0xb99546,metalness:.8,roughness:.4}),silver=new THREE.MeshStandardMaterial({color:0xc4cbd1,metalness:.9,roughness:.24}),blue=new THREE.MeshStandardMaterial({color:0x183757,metalness:.65,roughness:.28});const body=new THREE.Mesh(new THREE.BoxGeometry(.9,.85,.7),gold);root.add(body);
 for(const s of [-1,1]){const strut=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,1,8),silver);strut.rotation.z=Math.PI/2;strut.position.x=s*.8;root.add(strut);for(let a=0;a<4;a++)for(let b=0;b<3;b++){const cell=new THREE.Mesh(new THREE.BoxGeometry(.32,.23,.02),blue);cell.position.set(s*(.95+a*.34),-.25+b*.25,0);root.add(cell)}}
 const dish=new THREE.Mesh(new THREE.SphereGeometry(.28,24,16,0,Math.PI*2,0,1.3),new THREE.MeshStandardMaterial({color:0xd9dce1,metalness:.4,roughness:.3,side:THREE.DoubleSide}));dish.position.set(0,.55,0);dish.rotation.x=.5;root.add(dish);return root;
}
function createScene(){
 renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>760,alpha:false,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth>760?1.7:1.35));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x03060b);scene.fog=new THREE.FogExp2(0x03060b,.0015);camera=new THREE.PerspectiveCamera(52,innerWidth/innerHeight,.08,1000);scene.add(camera);world=new THREE.Group();scene.add(world);
 const ambient=new THREE.AmbientLight(0xa6c5ed,.25);scene.add(ambient);const sun=new THREE.DirectionalLight(0xffe6c9,3.6);sun.position.set(-70,30,50);sun.target.position.set(10,-4,-170);scene.add(sun,sun.target);
 const pmrem=new THREE.PMREMGenerator(renderer);const room=new RoomEnvironment();const env=pmrem.fromScene(room,.04);room.dispose();pmrem.dispose();
 earth=planet('Earth',13,[14,-8,-32],'./assets/planets/earth.jpg',false,0x4b9afa);earth.rotation.y=-1.6;
 const cloudTexture=texture('./assets/planets/clouds.jpg',false);clouds=new THREE.Mesh(new THREE.SphereGeometry(13.055,64,40),new THREE.MeshStandardMaterial({color:0xeef4ff,alphaMap:cloudTexture,transparent:true,opacity:.72,roughness:1,depthWrite:false}));earth.add(clouds);
 moon=planet('Moon',10,[11,-4,-139],'./assets/planets/moon.jpg',true,null);moon.rotation.set(.08,-1.6,.2);
 mars=planet('Mars',14,[16,-8,-244],'./assets/planets/mars.jpg',true,0xba7247);mars.rotation.set(.08,-1,.18);
 starfield=makeStars();rocks=makeRocks();
 // Relay orbit: thin physical orbit ring with small relay craft, not a claimed project deployment.
 relay=new THREE.Group();relay.position.set(9,-1,-195);const ring=new THREE.Mesh(new THREE.TorusGeometry(8,.016,6,140),new THREE.MeshBasicMaterial({color:0x5b7e99,transparent:true,opacity:.4}));ring.rotation.set(.75,.35,.2);relay.add(ring);world.add(relay);
 const companion=proceduralCompanion();satelliteRig=new THREE.Group();camera.add(satelliteRig);satelliteRig.add(companion);companion.traverse(o=>{if(o.isMesh)o.material.envMap=env.texture});
 const fill=new THREE.PointLight(0xb5d8ff,18,20,2);fill.position.set(1,3,-4);camera.add(fill);const warm=new THREE.PointLight(0xffba7d,10,16,2);warm.position.set(5,-1,-6);camera.add(warm);
 new GLTFLoader().load('./assets/satellite.glb',gltf=>{const model=gltf.scene;const removals=[];model.traverse(o=>{if(o.isLight||o.isCamera)removals.push(o);if(o.isMesh){o.castShadow=false;o.receiveShadow=false;const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{m.envMap=env.texture;m.envMapIntensity=1.1})}});removals.forEach(o=>o.removeFromParent());const box=new THREE.Box3().setFromObject(model);const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());model.position.sub(center);const pivot=new THREE.Group();pivot.add(model);pivot.scale.setScalar(3.5/Math.max(size.x,size.y,size.z));satelliteRig.remove(companion);satelliteRig.add(pivot);const distant=pivot.clone(true);distant.scale.multiplyScalar(.7);distant.position.set(0,0,0);distant.rotation.set(.4,.7,.15);relay.add(distant);},undefined,()=>{document.body.dataset.satellite='fallback'});
 cosmos.classList.add('ready');window.addEventListener('resize',resize);resize();
}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth>760?1.7:1.35));scrollDirty=true}
function setCamera(p){const n=Math.min(4,Math.floor(p)),t=smooth(clamp(p-n));const a=keys[n],b=keys[n+1];camera.position.set(lerp(a.x,b.x,t),lerp(a.y,b.y,t),lerp(a.z,b.z,t));camera.lookAt(camera.position.x+(paused?0:pointer.x*.2),camera.position.y+(paused?0:-pointer.y*.13),camera.position.z-30);const mobile=innerWidth<761;satelliteRig.position.set(mobile?1.05:3.0,mobile?2.0:.3,-8.3);const s=mobile?.68:1;satelliteRig.scale.setScalar(s);satelliteRig.rotation.set(.18+(paused?0:Math.sin(elapsed*.45)*.035),-.35+(paused?0:Math.sin(elapsed*.2)*.12),-.14+(paused?0:Math.sin(elapsed*.35)*.04));if(!paused)satelliteRig.position.y+=Math.sin(elapsed*.6)*.06;}
function frame(now){if(!visible)return;const dt=Math.min((now-last)/1000,.05);last=now;if(!paused)elapsed+=dt;if(scrollDirty){target=getRaw();updateCopy(target);scrollDirty=false}progress=paused?Math.round(target):lerp(progress,target,1-Math.exp(-dt*6));if(renderer){setCamera(progress);if(!paused){earth.rotation.y+=dt*.008;clouds.rotation.y+=dt*.01;moon.rotation.y+=dt*.003;mars.rotation.y+=dt*.006;relay.rotation.z+=dt*.012}renderer.render(scene,camera)}requestAnimationFrame(frame)}
try{createScene()}catch(error){document.body.classList.add('flight-fallback');console.warn('3D scene unavailable; retaining scroll content.',error)}
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();cosmos.classList.remove('ready');document.body.classList.add('flight-fallback');renderer=null});
updateCopy(getRaw());progress=target=getRaw();requestAnimationFrame(frame);
