(()=>{"use strict";
const canvas=document.getElementById("studioCanvas"),error=document.getElementById("studioError");
if(!window.BABYLON){error.hidden=false;return;}
const B=window.BABYLON,engine=new B.Engine(canvas,true,{antialias:true,stencil:true,preserveDrawingBuffer:false});
const scene=new B.Scene(engine);scene.clearColor=new B.Color4(.025,.09,.14,1);
const camera=new B.ArcRotateCamera("studioOrbit",-Math.PI/2,1.12,8.5,B.Vector3.Zero(),scene);camera.attachControl(canvas,true);camera.lowerRadiusLimit=3.2;camera.upperRadiusLimit=15;camera.wheelPrecision=55;camera.panningSensibility=0;camera.inertia=.82;
const hemi=new B.HemisphericLight("studioSky",new B.Vector3(0,1,0),scene);hemi.intensity=.95;
const sun=new B.DirectionalLight("studioSun",new B.Vector3(-.6,-1,.4),scene);sun.position.set(8,12,-8);sun.intensity=1.1;
const mat=(n,c)=>{const m=new B.StandardMaterial(n,scene);m.diffuseColor=B.Color3.FromHexString(c);m.specularColor=new B.Color3(.08,.08,.08);return m;};
const M={wood:mat("bark","#765235"),leaf:mat("leaf","#28643b"),leaf2:mat("leaf light","#57974b"),stone:mat("stone","#6b7774"),snow:mat("snow","#edf1e9"),grass:mat("grass","#568c47"),sand:mat("sand","#cdb783")};
const floor=B.MeshBuilder.CreateDisc("studio plinth",{radius:2.5,tessellation:64},scene);floor.rotation.x=Math.PI/2;floor.position.y=-.08;floor.material=mat("plinth","#123a48");
const ring=B.MeshBuilder.CreateTorus("plinth ring",{diameter:4.5,thickness:.025,tessellation:96},scene);ring.position.y=-.06;ring.material=mat("ring","#3c9e91");
let current=null,model="mountain";
function blob(parent,name,x,y,z,sx,sy,sz,material,seed=1){const o=B.MeshBuilder.CreateSphere(name,{segments:12,diameter:1},scene);o.parent=parent;o.position.set(x,y,z);o.scaling.set(sx,sy,sz);o.material=material;return o;}
function build(type){
if(current)current.dispose();current=new B.TransformNode("preview "+type,scene);
if(type==="mountain"){
const v=[],ix=[],seg=18,rings=8,phase=.7,peaks=7;for(let j=0;j<=rings;j++){let t=j/rings;for(let i=0;i<=seg;i++){let a=i/seg*Math.PI*2,jag=1+.16*Math.sin(a*peaks+phase)+.07*Math.sin(a*10);let r=(.2+t*.95)*jag,h=t*(3.5+Math.max(0,Math.sin(a*peaks+phase))*.9);v.push(Math.cos(a)*r*1.2,h,Math.sin(a)*r);}}for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){let a=j*(seg+1)+i,b=a+seg+1;ix.push(a,a+1,b,b,a+1,b+1);}const mesh=new B.Mesh("rugged mountain",scene);const vd=new B.VertexData();vd.positions=v;vd.indices=ix;const normals=[];B.VertexData.ComputeNormals(v,ix,normals);vd.normals=normals;vd.applyToMesh(mesh);mesh.parent=current;mesh.material=M.stone;blob(current,"snow peak",0,3.1,0,.75,.32,.7,M.snow,3);
}else if(type==="tree"){
const trunk=B.MeshBuilder.CreateCylinder("tree trunk",{height:2.5,diameterTop:.16,diameterBottom:.42,tessellation:9},scene);trunk.parent=current;trunk.position.y=1.25;trunk.material=M.wood;
for(let i=0;i<7;i++){let a=i*2.4;blob(current,"branch crown",Math.cos(a)*.45,2.2+(i%3)*.35,Math.sin(a)*.45, .78,.9,.72,i%3?M.leaf:M.leaf2);}
}else if(type==="palm"){
const trunk=B.MeshBuilder.CreateCylinder("palm trunk",{height:2.9,diameterTop:.14,diameterBottom:.28,tessellation:9},scene);trunk.parent=current;trunk.position.y=1.45;trunk.rotation.z=.07;trunk.material=M.wood;
for(let i=0;i<9;i++){let a=i*Math.PI*2/9;const pts=[new B.Vector3(0,2.85,0),new B.Vector3(Math.cos(a)*.85,3.35,Math.sin(a)*.85),new B.Vector3(Math.cos(a)*1.75,2.65,Math.sin(a)*1.75)];const f=B.MeshBuilder.CreateTube("palm frond",{path:pts,radius:.085,tessellation:6},scene);f.parent=current;f.material=M.leaf2;}
}else if(type==="bush"){
for(let i=0;i<9;i++){let a=i*Math.PI*2/9,r=.55+(i%2)*.15;blob(current,"bush leaf cluster",Math.cos(a)*r,.45+(i%3)*.18,Math.sin(a)*r,.62,.55,.58,i%2?M.leaf:M.leaf2);}
}else if(type==="rock"){
const rock=B.MeshBuilder.CreatePolyhedron("weathered boulder",{type:1,size:1.7},scene);rock.parent=current;rock.scaling.set(1.25,.85,1);rock.position.y=.65;rock.material=M.stone;
}else if(type==="hill"){blob(current,"rounded organic hill",0,.5,0,2.2,.85,1.7,M.grass);}
current.getChildMeshes().forEach(x=>x.isPickable=false);
}
const data={mountain:["Горная вершина","Органическая скальная форма со снежной вершиной.","terrain"],tree:["Лиственное дерево","Ствол и объёмная крона с естественной асимметрией.","nature"],palm:["Тропическая пальма","Высокий ствол и длинные изогнутые листья.","nature"],bush:["Листовой куст","Кластерная форма для лесных участков и склонов.","nature"],rock:["Каменный валун","Неровная каменная форма для берега и гор.","stone"],hill:["Зелёный холм","Мягкая органическая форма рельефа.","terrain"]};
function select(type){model=type;build(type);document.getElementById("modelName").textContent=data[type][0];document.getElementById("modelDesc").textContent=data[type][1];document.querySelectorAll(".studio-card").forEach(b=>b.classList.toggle("active",b.dataset.model===type));}
document.querySelectorAll(".studio-card").forEach(b=>b.onclick=()=>select(b.dataset.model));
document.querySelectorAll(".studio-category").forEach(b=>b.onclick=()=>{document.querySelectorAll(".studio-category").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".studio-card").forEach(c=>{const cat=data[c.dataset.model][2];c.hidden=b.dataset.cat!=="all"&&cat!==b.dataset.cat;});});
document.getElementById("studioReset").onclick=()=>{camera.alpha=-Math.PI/2;camera.beta=1.12;camera.radius=8.5;};
document.getElementById("addModel").onclick=()=>{const key="ostrov_island_map_v1";let saved={version:2,marks:[]};try{saved=JSON.parse(localStorage.getItem(key))||saved;}catch(e){}if(!Array.isArray(saved.marks))saved.marks=[];const t=model==="bush"?"bush":model==="tree"?"tree":model==="palm"?"palm":model==="rock"?"rock":model==="hill"?"hill":"mountain";saved.marks.push({x:500+(Math.random()-.5)*35,y:350+(Math.random()-.5)*35,t,s:1.2,id:Date.now()});localStorage.setItem(key,JSON.stringify(saved));const btn=document.getElementById("addModel");btn.textContent="✓ Добавлено!";setTimeout(()=>btn.textContent="＋ Добавить на остров",1400);};
select("mountain");engine.runRenderLoop(()=>scene.render());window.addEventListener("resize",()=>engine.resize());
})();