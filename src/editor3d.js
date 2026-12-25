(()=>{"use strict";
const canvas=document.getElementById("island3D");
if(!window.BABYLON){document.getElementById("load3dError").hidden=false;return;}
const B=window.BABYLON,engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true,antialias:true});
const scene=new B.Scene(engine);scene.clearColor=new B.Color4(.025,.09,.14,1);
const camera=new B.ArcRotateCamera("orbit", -Math.PI/2,1.08,31,B.Vector3.Zero(),scene);
camera.attachControl(canvas,true);camera.radius=76;camera.lowerRadiusLimit=24;camera.upperRadiusLimit=110;camera.wheelPrecision=45;camera.panningSensibility=75;camera.inertia=.82;
const hemi=new B.HemisphericLight("sky",new B.Vector3(0,1,0),scene);hemi.intensity=.88;
const sun=new B.DirectionalLight("sun",new B.Vector3(-.6,-1,.4),scene);sun.position=new B.Vector3(18,30,-15);sun.intensity=1.05;
const mat=(name,color,rough=.9)=>{let m=new B.StandardMaterial(name,scene);m.diffuseColor=B.Color3.FromHexString(color);m.specularColor=new B.Color3(.08,.08,.08);m.roughness=rough;return m;};
const sea=mat("deep ocean","#0b536b",.28),sand=mat("warm sand","#d9c28c"),grass=mat("island green","#568b45"),rock=mat("stone","#66736b"),snow=mat("snow","#edf0e8"),wood=mat("wood","#765235"),leaf=mat("leaf","#28643b"),leaf2=mat("leaf light","#4b914a"),water=mat("river","#55c5c7",.25);
const ocean=B.MeshBuilder.CreateGround("ocean",{width:100,height:100,subdivisions:2},scene);ocean.position.y=-.65;ocean.material=sea;
const N=112,R=44,positions=[],indices=[],colors=[],uv=[];
function edge(a){return 1+.075*Math.sin(a*3+0.7)+.045*Math.sin(a*7-1.2)+.025*Math.cos(a*11);}
function heightAt(r,a){let ridge=Math.max(0,1-r);let n=Math.sin(a*5+1.4)*.23+Math.cos(a*9)*.12+Math.sin(r*24+a*3)*.045;return .12+Math.pow(ridge,1.55)*1.15+n*Math.pow(ridge,1.2);}
for(let j=0;j<=N;j++){let r=j/N;for(let i=0;i<=N;i++){let a=i/N*Math.PI*2,rr=R*r*edge(a),x=Math.cos(a)*rr,z=Math.sin(a)*rr,y=heightAt(r,a);positions.push(x,y,z);uv.push(i/N,j/N);let c=r>.91?new B.Color3(.78,.68,.47):r>.82?new B.Color3(.73,.68,.42):new B.Color3(.29,.49,.23);let variation=(Math.sin(x*1.7+z*.8)+Math.cos(z*1.4-x*.6))*.025;c.r+=variation;c.g+=variation;c.b+=variation;colors.push(c.r,c.g,c.b,1);}}
for(let j=0;j<N;j++)for(let i=0;i<N;i++){let a=j*(N+1)+i,b=a+N+1;indices.push(a,a+1,b,b,a+1,b+1);}
let vd=new B.VertexData();vd.positions=positions;vd.indices=indices;vd.colors=colors;vd.uvs=uv;let land=new B.Mesh("island terrain",scene);vd.applyToMesh(land,true);let lm=new B.StandardMaterial("terrain material",scene);lm.diffuseColor=new B.Color3(1,1,1);lm.specularColor=new B.Color3(.04,.04,.04);lm.useVertexColors=true;land.material=lm;land.isPickable=true;
const coast=B.MeshBuilder.CreateTorus("coast foam",{diameter:88,thickness:.12,tessellation:160},scene);coast.scaling.z=.78;coast.position.y=-.12;coast.material=mat("foam","#e5eee0",.35);
const reef=B.MeshBuilder.CreateTorus("reef shelf",{diameter:94,thickness:1.8,tessellation:160},scene);reef.scaling.z=.8;reef.position.y=-.48;reef.material=mat("reef","#2a8b88",.4);
const marks=[];let selected="mountain",brush=2,undo=[];
const old=localStorage.getItem("ostrov_island_map_v1");if(old){try{let d=JSON.parse(old);if(Array.isArray(d.marks))marks.push(...d.marks);}catch(e){}}
function groundY(x,z){let r=Math.min(.999,Math.hypot(x,z)/R),a=Math.atan2(z,x);return heightAt(r,a)+.08;}
function makeObj(m){
const x=(m.x-500)/18,z=(m.y-350)/14,y=groundY(x,z),s=m.s||1,id=m.id||1;
const seed=(id*9301+49297)%233280;let rnd=seed/233280;
const rand=()=>{rnd=(rnd*9301+49297)%233280;return rnd/233280;};
const root=new B.TransformNode("placed "+m.t,scene);root.position.set(x,y,z);
root.rotation.y=rand()*Math.PI*2;const scale=.78+s*.25;root.scaling.setAll(scale);
function mesh(name,verts,inds,material){const vd=new B.VertexData();vd.positions=verts;vd.indices=inds;const n=[];B.VertexData.ComputeNormals(verts,inds,n);vd.normals=n;const o=new B.Mesh(name,scene);vd.applyToMesh(o,true);o.parent=root;o.material=material;return o;}
function organicBlob(name,rx,ry,rz,material,detail=9){
const v=[],ix=[],rings=detail,steps=detail+2;
for(let j=0;j<=rings;j++){const phi=Math.PI*j/rings;for(let i=0;i<=steps;i++){const a=2*Math.PI*i/steps;const wob=1+.13*Math.sin(a*3+id*.013)*Math.sin(phi*4)+.07*Math.cos(a*5+phi*3+id);v.push(Math.cos(a)*Math.sin(phi)*rx*wob,Math.cos(phi)*ry*(1+.07*Math.sin(a*4+id)),Math.sin(a)*Math.sin(phi)*rz*wob);}}
for(let j=0;j<rings;j++)for(let i=0;i<steps;i++){const a=j*(steps+1)+i,b=a+steps+1;ix.push(a,b,a+1,a+1,b,b+1);}
return mesh(name,v,ix,material);
}
function branch(a,h,len,r){const p0=new B.Vector3(0,h,0),p1=new B.Vector3(Math.cos(a)*len,h+len*.48,Math.sin(a)*len);const d=p1.subtract(p0),o=B.MeshBuilder.CreateCylinder("branch",{height:d.length(),diameterTop:r*.35,diameterBottom:r,tessellation:5},scene);o.parent=root;o.position=p0.add(p1).scale(.5);o.rotationQuaternion=B.Quaternion.FromUnitVectors(B.Axis.Y,d.normalize());o.material=wood;}
if(m.t==="mountain"){
const v=[],ix=[],segments=13,rings=7,peaks=5+Math.floor(rand()*4),phase=rand()*6;
for(let j=0;j<=rings;j++){const t=j/rings;for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2;const jag=1+.16*Math.sin(a*peaks+phase)+.09*Math.sin(a*(peaks+3)+phase*2);const radius=(.22+t*.92)*jag;const ridge=Math.max(0,Math.sin(a*peaks+phase)*.5+.5);const h=t*(3.3+ridge*1.8)+Math.sin(a*3+phase)*t*.25;v.push(Math.cos(a)*radius*2.1,h,Math.sin(a)*radius*1.8);}}
for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;ix.push(a,a+1,b,b,a+1,b+1);}
const mountain=mesh("jagged mountain",v,ix,rock);mountain.position.y=0;
const snowV=[],snowI=[];for(let i=0;i<=segments;i++){const a=i/segments*Math.PI*2,peak=3.2+Math.max(0,Math.sin(a*peaks+phase)*.5+.5)*1.8; snowV.push(Math.cos(a)*(.55+.12*Math.sin(a*peaks+phase)),peak*.78,Math.sin(a)*(.5+.1*Math.cos(a*peaks+phase)));}snowV.push(0,4.2,0);for(let i=0;i<segments;i++)snowI.push(i,i+1,segments+1);
const cap=mesh("broken snow ridges",snowV,snowI,snow);cap.position.y=0;
}else if(m.t==="hill"){
organicBlob("uneven grassy hill",2.05,.9,1.8,grass,12).position.y=.45;
}else if(m.t==="tree"){
const height=2.6+rand()*.9;
const trunk=B.MeshBuilder.CreateCylinder("tapered trunk",{height,diameterTop:.16,diameterBottom:.48,tessellation:7},scene);trunk.parent=root;trunk.position.y=height/2;trunk.rotation.z=(rand()-.5)*.12;trunk.material=wood;
for(let k=0;k<5;k++){const a=k*2.4+rand()*.4;branch(a,.8+k*.28,.75+rand()*.55,.22);}
for(let k=0;k<7;k++){const a=k*2.399+rand()*.35,rad=.65+rand()*.55,h=height*.55+rand()*1.15;const crown=organicBlob("angular leafy crown",.72+rand()*.35,.9+rand()*.35,.68+rand()*.3,k%3===0?leaf2:leaf,10);crown.position.set(Math.cos(a)*rad,h,Math.sin(a)*rad);crown.rotation.y=rand()*2;}
}else if(m.t==="palm"){
const height=3.3+rand()*.7,trunk=B.MeshBuilder.CreateCylinder("curved palm trunk",{height,diameterTop:.18,diameterBottom:.34,tessellation:7},scene);trunk.parent=root;trunk.position.y=height/2;trunk.rotation.z=.08;trunk.material=wood;
for(let k=0;k<9;k++){const a=k*Math.PI*2/9,dir=new B.Vector3(Math.cos(a),.35+rand()*.22,Math.sin(a));const pts=[new B.Vector3(0,height,0),dir.scale(1.15).add(new B.Vector3(0,height+.25,0)),dir.scale(2.05).add(new B.Vector3(0,height-.35,0))];const fr=B.MeshBuilder.CreateTube("long palm frond",{path:pts,radius:.09,tessellation:5},scene);fr.parent=root;fr.material=leaf2;}
}else if(m.t==="bush"){
for(let k=0;k<6;k++){const a=k*Math.PI*2/6,blob=organicBlob("leafy bush cluster",.58+rand()*.22,.55+rand()*.2,.52+rand()*.18,k%2?leaf:leaf2,8);blob.position.set(Math.cos(a)*.48,.42+rand()*.28,Math.sin(a)*.48);}
}else if(m.t==="rock"){
const v=[],ix=[],rings=5,steps=9;for(let j=0;j<=rings;j++){const t=j/rings;for(let i=0;i<=steps;i++){const a=i/steps*Math.PI*2,w=1+.18*Math.sin(a*3+id)+.1*Math.cos(a*5+id*.2);v.push(Math.cos(a)*1.05*w*(.45+t*.55),t*(1.25+.35*Math.sin(a*4+id)),Math.sin(a)*.92*w*(.45+t*.55));}}for(let j=0;j<rings;j++)for(let i=0;i<steps;i++){const a=j*(steps+1)+i,b=a+steps+1;ix.push(a,a+1,b,a+1,b+1,b);}mesh("weathered angular boulder",v,ix,rock);
}else if(m.t==="grass"){
for(let k=0;k<13;k++){const a=rand()*Math.PI*2,len=.45+rand()*.65,lean=.15+rand()*.3,x0=Math.cos(a)*rand()*.45,z0=Math.sin(a)*rand()*.45;const v=[x0,0,z0,x0+lean*.35,len*.55,z0,x0+lean,len,z0+lean*.35,x0+.08,0,z0+.04];mesh("curved grass blade",v,[0,1,2,0,2,3],rand()>.5?leaf2:leaf);}
}else if(m.t==="beach"){
const patch=B.MeshBuilder.CreateDisc("irregular beach sand",{radius:1.6,tessellation:18},scene);patch.parent=root;patch.position.y=.03;patch.rotation.x=Math.PI/2;patch.scaling.set(1,.55,1);patch.material=sand;
}else if(m.t==="river"){
const path=[new B.Vector3(-1.8,.035,-.7),new B.Vector3(-1,.04,.2),new B.Vector3(-.2,.045,-.25),new B.Vector3(.65,.04,.35),new B.Vector3(1.8,.035,.7)];const tube=B.MeshBuilder.CreateTube("winding river segment",{path,radius:.23+rand()*.12,tessellation:9},scene);tube.parent=root;tube.material=water;
}else if(m.t==="island"){
organicBlob("rocky islet",1.5,.55,1.2,sand,12).position.y=.12;organicBlob("islet vegetation",1.08,.34,.82,grass,10).position.y=.45;
}
root.getChildMeshes().forEach(o=>o.isPickable=false);return root;
}
const polyContainerCache=new Map();let polyDrawToken=0;
async function loadPolyhavenMark(m,token){
if(!m.assetUrl)return;
try{
let container=polyContainerCache.get(m.assetUrl);
if(!container){container=await B.SceneLoader.LoadAssetContainerAsync("",m.assetUrl,scene,undefined,".gltf");polyContainerCache.set(m.assetUrl,container);}
if(token!==polyDrawToken)return;
const instance=container.instantiateModelsToScene(name=>"placed_"+m.assetId+"_"+name,false);
const root=new B.TransformNode("placed polyhaven "+m.assetId+" "+m.id,scene);
instance.rootNodes.forEach(n=>n.parent=root);
const meshes=root.getChildMeshes();meshes.forEach(o=>{o.computeWorldMatrix(true);o.metadata={placed:true};});
let min=new B.Vector3(Infinity,Infinity,Infinity),max=new B.Vector3(-Infinity,-Infinity,-Infinity),found=false;
meshes.forEach(o=>{if(!o.getBoundingInfo||!o.isEnabled())return;const bb=o.getBoundingInfo().boundingBox;min=B.Vector3.Minimize(min,bb.minimumWorld);max=B.Vector3.Maximize(max,bb.maximumWorld);found=true;});
const x=(m.x-500)/18,z=(m.y-350)/14,y=groundY(x,z);
if(found){const center=min.add(max).scale(.5),size=max.subtract(min),largest=Math.max(size.x,size.y,size.z)||1,scale=(4.2*(m.s||1))/largest;root.scaling.setAll(scale);root.position.set(x-center.x*scale,y+.04-min.y*scale,z-center.z*scale);}else root.position.set(x,y,z);
}catch(e){console.warn("Poly Haven model failed:",m.assetId,e);toast("Не удалось загрузить модель: "+(m.assetName||m.assetId));}
}
const polyContainerCache=new Map();let polyDrawToken=0;
async function loadPolyhavenMark(m,token){
if(!m.assetUrl)return;
try{
let container=polyContainerCache.get(m.assetUrl);
if(!container){container=await B.SceneLoader.LoadAssetContainerAsync("",m.assetUrl,scene,undefined,".gltf");polyContainerCache.set(m.assetUrl,container);}
if(token!==polyDrawToken)return;
const instance=container.instantiateModelsToScene(name=>"placed_"+m.assetId+"_"+name,false);
const root=new B.TransformNode("placed polyhaven "+m.assetId+" "+m.id,scene);
instance.rootNodes.forEach(n=>n.parent=root);
const meshes=root.getChildMeshes();meshes.forEach(o=>{o.computeWorldMatrix(true);o.metadata={placed:true};});
let min=new B.Vector3(Infinity,Infinity,Infinity),max=new B.Vector3(-Infinity,-Infinity,-Infinity),found=false;
meshes.forEach(o=>{if(!o.getBoundingInfo||!o.isEnabled())return;const bb=o.getBoundingInfo().boundingBox;min=B.Vector3.Minimize(min,bb.minimumWorld);max=B.Vector3.Maximize(max,bb.maximumWorld);found=true;});
const x=(m.x-500)/18,z=(m.y-350)/14,y=groundY(x,z);
if(found){const center=min.add(max).scale(.5),size=max.subtract(min),largest=Math.max(size.x,size.y,size.z)||1,scale=(4.2*(m.s||1))/largest;root.scaling.setAll(scale);root.position.set(x-center.x*scale,y+.04-min.y*scale,z-center.z*scale);}else root.position.set(x,y,z);
}catch(e){console.warn("Poly Haven model failed:",m.assetId,e);toast("Не удалось загрузить модель: "+(m.assetName||m.assetId));}
}
function redraw(){polyDrawToken++;const token=polyDrawToken;scene.meshes.filter(x=>x.metadata&&x.metadata.placed).forEach(x=>x.dispose());scene.transformNodes.filter(x=>x.name.startsWith("placed ")).forEach(x=>x.dispose());marks.forEach(m=>{if(m.t==="polyhaven"){loadPolyhavenMark(m,token);return;}let o=makeObj(m);o.getChildMeshes().forEach(c=>c.metadata={placed:true});});document.getElementById("objectCount").textContent="Объектов: "+marks.length;}
function save(){localStorage.setItem("ostrov_island_map_v1",JSON.stringify({version:2,marks,updated:new Date().toISOString()}));toast("3D-карта сохранена ✓");}
function toast(t){let e=document.getElementById("toast");e.textContent=t;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),1800);}
canvas.addEventListener("pointerdown",e=>{if(e.button!==0||e.target!==canvas)return;});
scene.onPointerObservable.add(info=>{if(info.type!==B.PointerEventTypes.POINTERPICK||!info.pickInfo?.hit||info.pickInfo.pickedMesh!==land)return;let p=info.pickInfo.pickedPoint;if(!p)return;let r=Math.hypot(p.x,p.z);if(r>R*.98)return;undo.push(marks.map(m=>({...m})));let x=p.x*18+500,y=p.z*14+350;if(selected==="erase"){let at=-1,best=3.8;marks.forEach((m,i)=>{let dx=(m.x-500)/18-p.x,dz=(m.y-350)/14-p.z,d=Math.hypot(dx,dz);if(d<best){best=d;at=i;}});if(at>=0)marks.splice(at,1);}else marks.push({x,y,t:selected,s:.72+brush*.16,id:Date.now()+marks.length});redraw();});
document.querySelectorAll(".tool").forEach(b=>b.addEventListener("click",()=>{selected=b.dataset.tool;document.querySelectorAll(".tool").forEach(x=>x.classList.toggle("active",x===b));document.getElementById("selectedName").textContent="Выбрано: "+({island:"Остров",mountain:"Горы",hill:"Холмы",beach:"Пляж",river:"Река",grass:"Трава",bush:"Кусты",tree:"Деревья",palm:"Пальмы",rock:"Камни",erase:"Ластик"}[selected]||selected);}));
document.getElementById("brushSize").addEventListener("input",e=>brush=+e.target.value);
document.getElementById("undoBtn").onclick=()=>{if(undo.length){marks.splice(0,marks.length,...undo.pop());redraw();}};
document.getElementById("clearBtn").onclick=()=>{if(confirm("Очистить все добавленные объекты?")){undo.push(marks.map(m=>({...m})));marks.length=0;redraw();}};
document.getElementById("saveBtn").onclick=save;
document.getElementById("exportBtn").onclick=()=>{let a=document.createElement("a");a.download="OSTROV-3D-map.png";a.href=engine.getRenderingCanvas().toDataURL("image/png");a.click();};
document.getElementById("topViewBtn").onclick=()=>{camera.alpha=-Math.PI/2;camera.beta=.12;camera.radius=80;};
document.getElementById("orbitBtn").onclick=()=>{camera.alpha+=Math.PI/2;camera.beta=1.08;};
redraw();engine.runRenderLoop(()=>scene.render());window.addEventListener("resize",()=>engine.resize());
})();