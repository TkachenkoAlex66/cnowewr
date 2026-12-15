(() => {
const $ = id => document.getElementById(id);
const viewport = $('viewport');
let scene, camera, renderer, controls, raycaster, mouse, ground, grid, selected=null;
let currentKind='grass', currentTool='place', objects=[], playing=false, keys={};
const materials={
 grass:0x42d875, dirt:0x98603a, stone:0x8995a8, sand:0xe5ca83,
 wood:0x9b6236, water:0x268be8, neon:0xb34cff
};
const names={grass:'Трава',dirt:'Земля',stone:'Камень',sand:'Песок',wood:'Дерево',water:'Вода',neon:'Неон'};
const textureLoader=new THREE.TextureLoader(); textureLoader.crossOrigin='anonymous';
function init(){
 scene=new THREE.Scene(); scene.background=new THREE.Color(0x0b1325); scene.fog=new THREE.Fog(0x0b1325,35,100);
 camera=new THREE.PerspectiveCamera(55,1,.1,500); camera.position.set(12,13,16);
 renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 viewport.appendChild(renderer.domElement);
 controls=new THREE.OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.target.set(0,0,0); controls.maxPolarAngle=Math.PI*.49;
 scene.add(new THREE.HemisphereLight(0xb9d8ff,0x26334c,1.05));
 const sun=new THREE.DirectionalLight(0xffffff,1.15); sun.position.set(8,18,10); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); scene.add(sun);
 ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x111d32,roughness:.95})); ground.rotation.x=-Math.PI/2; ground.position.y=-.51; ground.name='ground'; ground.receiveShadow=true; scene.add(ground);
 grid=new THREE.GridHelper(100,100,0x286a9c,0x233653); grid.position.y=-.49; scene.add(grid);
 raycaster=new THREE.Raycaster(); mouse=new THREE.Vector2();
 renderer.domElement.addEventListener('pointerdown',onPointer); renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
 window.addEventListener('resize',resize); resize(); animate();
}
function resize(){if(!renderer)return;const w=viewport.clientWidth,h=viewport.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);}
function animate(){requestAnimationFrame(animate);if(playing)movePlayer();controls.update();renderer.render(scene,camera);}
function makeMaterial(kind){return new THREE.MeshStandardMaterial({color:materials[kind]||0xffffff,roughness:kind==='water'?.25:.82,metalness:kind==='neon'?.35:0,transparent:kind==='water',opacity:kind==='water'?.78:1});}
function addBlock(x,y,z,kind=currentKind,data=null){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),makeMaterial(kind));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData={kind,textureUrl:null};scene.add(mesh);objects.push(mesh);
 if(data){mesh.scale.set(data.scale?.[0]||1,data.scale?.[1]||1,data.scale?.[2]||1);if(data.textureUrl)applyTextureTo(mesh,data.textureUrl);}
 updateCount();select(mesh);return mesh;
}
function updateCount(){$('objectCount').textContent=objects.length;}
function getIntersections(e){const r=renderer.domElement.getBoundingClientRect();mouse.x=((e.clientX-r.left)/r.width)*2-1;mouse.y=-((e.clientY-r.top)/r.height)*2+1;raycaster.setFromCamera(mouse,camera);return raycaster.intersectObjects([ground,...objects],false);}
function onPointer(e){if(playing||e.button===1)return;const hits=getIntersections(e);if(!hits.length)return;const hit=hits[0];if(e.button===2||currentTool==='delete'){if(hit.object!==ground)removeBlock(hit.object);return;}
 if(hit.object!==ground){if(currentTool==='place'){const p=hit.object.position.clone().add(hit.face.normal);addBlock(Math.round(p.x),Math.round(p.y),Math.round(p.z),currentKind);}else select(hit.object);return;}
 if(currentTool==='place'){const p=hit.point;addBlock(Math.round(p.x),0,Math.round(p.z),currentKind);}else select(null);
}
function removeBlock(obj){const i=objects.indexOf(obj);if(i<0)return;scene.remove(obj);obj.geometry.dispose();if(obj.material.map)obj.material.map.dispose();obj.material.dispose();objects.splice(i,1);if(selected===obj)select(null);updateCount();}
function select(obj){selected=obj; $('selectedTitle').textContent=obj?(names[obj.userData.kind]||'Блок'):'Блок не выбран';$('selectedSubtitle').textContent=obj?`Объект · ${objects.indexOf(obj)+1}`:'Выберите объект на сцене';if(!obj)return;
 ['X','Y','Z'].forEach((a,i)=>{$('pos'+a).value=obj.position.toArray()[i];$('scale'+a).value=obj.scale.toArray()[i];});
 $('blockColor').value='#'+obj.material.color.getHexString();$('colorValue').textContent=$('blockColor').value.toUpperCase();$('textureUrl').value=obj.userData.textureUrl||'';
}
function setTool(tool){currentTool=tool;document.querySelectorAll('.tool').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));}
document.querySelectorAll('.tool').forEach(b=>b.addEventListener('click',()=>setTool(b.dataset.tool)));
document.querySelectorAll('.block-card').forEach(b=>b.addEventListener('click',()=>{currentKind=b.dataset.kind;document.querySelectorAll('.block-card').forEach(x=>x.classList.toggle('chosen',x===b));setTool('place');}));
['X','Y','Z'].forEach((a,i)=>{$('pos'+a).addEventListener('change',()=>{if(selected){selected.position.set(+$('posX').value,+$('posY').value,+$('posZ').value);}});$('scale'+a).addEventListener('change',()=>{if(selected){selected.scale.set(Math.max(.1,+$('scaleX').value||1),Math.max(.1,+$('scaleY').value||1),Math.max(.1,+$('scaleZ').value||1));}});});
$('blockColor').addEventListener('input',e=>{ $('colorValue').textContent=e.target.value.toUpperCase();if(selected){selected.material.color.set(e.target.value);selected.userData.textureUrl=null;selected.material.map=null;selected.material.needsUpdate=true;}});
function applyTextureTo(obj,url){textureLoader.load(url,tex=>{tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;obj.material.map=tex;obj.material.color.set(0xffffff);obj.material.needsUpdate=true;obj.userData.textureUrl=url;select(obj);},undefined,()=>alert('Не удалось загрузить текстуру. Проверьте ссылку и CORS.'));}
$('applyTexture').addEventListener('click',()=>{if(!selected){alert('Сначала выберите блок на сцене.');return;}const url=$('textureUrl').value.trim();if(url)applyTextureTo(selected,url);});
document.querySelectorAll('.texture-preset').forEach(b=>b.addEventListener('click',()=>{if(!selected){alert('Выберите блок, чтобы применить текстуру.');return;}$('textureUrl').value=b.dataset.url;applyTextureTo(selected,b.dataset.url);}));
$('gridBtn').addEventListener('click',()=>{$('gridBtn').classList.toggle('active');grid.visible=!grid.visible;$('gridToggle').checked=grid.visible;});
$('gridToggle').addEventListener('change',e=>{grid.visible=e.target.checked;$('gridBtn').classList.toggle('active',grid.visible);});
$('groundToggle').addEventListener('change',e=>ground.visible=e.target.checked);
$('shadowToggle').addEventListener('change',e=>{renderer.shadowMap.enabled=e.target.checked;});
$('resetCamera').addEventListener('click',()=>{camera.position.set(12,13,16);controls.target.set(0,0,0);controls.update();});
$('clearBtn').addEventListener('click',()=>{if(!confirm('Удалить все блоки со сцены?'))return;[...objects].forEach(removeBlock);});
$('newBtn').addEventListener('click',()=>{if(!confirm('Создать новый проект? Несохранённые изменения будут потеряны.'))return;[...objects].forEach(removeBlock);$('projectName').value='Новый мир';});
function projectData(){return {format:'CNOWEWRЕD',version:1,projectName:$('projectName').value||'Без названия',createdWith:'CNOWEWRЕD RED Edition',objects:objects.map(o=>({kind:o.userData.kind,position:o.position.toArray(),scale:o.scale.toArray(),color:'#'+o.material.color.getHexString(),textureUrl:o.userData.textureUrl||null}))};}
$('saveBtn').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(projectData(),null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(($('projectName').value||'game').replace(/[^\wа-яё-]+/gi,'_'))+'.cnow2';a.click();URL.revokeObjectURL(a.href);});
$('openBtn').addEventListener('click',()=>$('fileInput').click());
$('fileInput').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const data=JSON.parse(await f.text());if(data.format!=='CNOWEWRЕD'||!Array.isArray(data.objects))throw Error('Это не проект CNOWEWRЕD');[...objects].forEach(removeBlock);$('projectName').value=data.projectName||'Импортированный мир';data.objects.forEach(o=>{const m=addBlock(...o.position,o.kind,{scale:o.scale,textureUrl:o.textureUrl});if(o.color)m.material.color.set(o.color);});}catch(err){alert('Не удалось открыть проект: '+err.message);}e.target.value='';});
$('codeTab').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(projectData(),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='scene-data.json';a.click();URL.revokeObjectURL(url);});
let player={x:0,z:0,y:1.7,vy:0};function startPlay(){playing=true;controls.enabled=false;$('playOverlay').classList.remove('hidden');$('playBtn').textContent='▶ ИГРА ЗАПУЩЕНА';camera.position.set(player.x+4,player.y+3,player.z+5);controls.target.set(player.x,player.y,player.z);controls.update();}
function stopPlay(){playing=false;controls.enabled=true;$('playOverlay').classList.add('hidden');$('playBtn').textContent='▶ ТЕСТ ИГРЫ';}
$('playBtn').addEventListener('click',startPlay);$('exitPlay').addEventListener('click',stopPlay);window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'&&playing)stopPlay();if(e.code==='Space'&&playing&&player.y<=1.71)player.vy=.18;});window.addEventListener('keyup',e=>keys[e.code]=false);
function movePlayer(){const speed=.13;if(keys.KeyW)player.z-=speed;if(keys.KeyS)player.z+=speed;if(keys.KeyA)player.x-=speed;if(keys.KeyD)player.x+=speed;player.vy-=.009;player.y+=player.vy;if(player.y<1.7){player.y=1.7;player.vy=0;}camera.position.set(player.x+4,player.y+3,player.z+5);controls.target.set(player.x,player.y,player.z);controls.update();}
init();
})();