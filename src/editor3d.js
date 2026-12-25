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
function makeObj(m){let x=(m.x-500)/18,z=(m.y-350)/14,y=groundY(x,z),s=m.s||1,id=m.id||0;
const root=new B.TransformNode("placed "+m.t,scene);root.position.set(x,y,z);root.scaling.setAll(.7+s*.32);
if(m.t==="mountain"){let cone=B.MeshBuilder.CreateCylinder("mountain",{diameterTop:0,diameterBottom:3.4,height:4.4,tessellation:7},scene);cone.parent=root;cone.position.y=1.7;cone.material=rock;let cap=B.MeshBuilder.CreateCylinder("snow cap",{diameterTop:0,diameterBottom:1.15,height:1.25,tessellation:7},scene);cap.parent=root;cap.position.y=3.55;cap.material=snow;}
else if(m.t==="hill"){let h=B.MeshBuilder.CreateSphere("hill",{diameter:3,segments:12},scene);h.parent=root;h.scaling.y=.43;h.position.y=.48;h.material=grass;}
else if(m.t==="tree"||m.t==="palm"){let trunk=B.MeshBuilder.CreateCylinder("trunk",{height:2.3,diameter:.34},scene);trunk.parent=root;trunk.position.y=1.15;trunk.material=wood;if(m.t==="tree"){let crown=B.MeshBuilder.CreateSphere("crown",{diameter:2.6,segments:8},scene);crown.parent=root;crown.position.y=2.55;crown.material=leaf;}else{for(let k=0;k<7;k++){let a=k*Math.PI*2/7,fr=B.MeshBuilder.CreateCylinder("palm frond",{height:2.3,diameterTop:.04,diameterBottom:.3,tessellation:5},scene);fr.parent=root;fr.position.set(Math.cos(a)*.7,2.55,Math.sin(a)*.7);fr.rotation.z=-Math.cos(a)*.9;fr.rotation.x=Math.sin(a)*.9;fr.material=leaf2;}}}
else if(m.t==="bush"){for(let k=0;k<4;k++){let b=B.MeshBuilder.CreateSphere("bush",{diameter:1.25,segments:7},scene);b.parent=root;b.position.set((k%2)*.7-.35,.48,Math.floor(k/2)*.7-.35);b.material=k%2?leaf:leaf2;}}
else if(m.t==="rock"){let r=B.MeshBuilder.CreatePolyhedron("rock",{type:1,size:1.1},scene);r.parent=root;r.position.y=.55;r.material=rock;}
else if(m.t==="grass"){for(let k=0;k<8;k++){let blade=B.MeshBuilder.CreateCylinder("grass",{height:.7+((k*17)%5)*.09,diameterTop:.015,diameterBottom:.08,tessellation:3},scene);blade.parent=root;blade.position.set(Math.sin(k*9)*.5,.35,Math.cos(k*9)*.5);blade.rotation.z=(k%3-1)*.35;blade.material=leaf2;}}
else if(m.t==="beach"){let patch=B.MeshBuilder.CreateDisc("sand patch",{radius:1.4,tessellation:20},scene);patch.parent=root;patch.position.y=.02;patch.rotation.x=Math.PI/2;patch.material=sand;}
else if(m.t==="river"){let path=[new B.Vector3(-1.6,.03,-.6),new B.Vector3(-.5,.035,.2),new B.Vector3(.5,.04,-.2),new B.Vector3(1.6,.03,.5)];let tube=B.MeshBuilder.CreateTube("river",{path,radius:.28,tessellation:8},scene);tube.parent=root;tube.material=water;}
else if(m.t==="island"){let pebble=B.MeshBuilder.CreateSphere("islet",{diameter:2.2,segments:8},scene);pebble.parent=root;pebble.position.y=.15;pebble.scaling.y=.3;pebble.material=sand;let green=B.MeshBuilder.CreateSphere("islet green",{diameter:1.65,segments:8},scene);green.parent=root;green.position.y=.36;green.scaling.y=.3;green.material=grass;}
root.getChildMeshes().forEach(mesh=>mesh.isPickable=false);return root;}
function redraw(){scene.meshes.filter(x=>x.metadata&&x.metadata.placed).forEach(x=>x.dispose());scene.transformNodes.filter(x=>x.name.startsWith("placed ")).forEach(x=>x.dispose());marks.forEach(m=>{let o=makeObj(m);o.getChildMeshes().forEach(c=>c.metadata={placed:true});});document.getElementById("objectCount").textContent="Объектов: "+marks.length;}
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