(()=>{"use strict";
const canvas=document.getElementById("islandMap"),ctx=canvas.getContext("2d"),W=1000,H=700;
const tools={island:"Остров",mountain:"Горы",hill:"Холмы",beach:"Пляж",river:"Река",grass:"Трава",bush:"Кусты",tree:"Деревья",palm:"Пальмы",rock:"Камни",erase:"Ластик"};
let selected="island",size=2,marks=[],undo=[],drawing=false,lastPoint=null;
const saved=localStorage.getItem("ostrov_island_map_v1");
if(saved){try{const data=JSON.parse(saved);if(Array.isArray(data.marks))marks=data.marks;}catch(e){}}
function islandPath(){ctx.beginPath();ctx.moveTo(150,340);ctx.bezierCurveTo(115,230,220,120,360,145);ctx.bezierCurveTo(465,55,590,110,650,155);ctx.bezierCurveTo(790,115,900,205,860,320);ctx.bezierCurveTo(940,430,815,555,680,540);ctx.bezierCurveTo(565,625,430,555,345,570);ctx.bezierCurveTo(190,590,85,475,150,340);ctx.closePath();}
function seeded(n){let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function base(){
 ctx.clearRect(0,0,W,H);
 // Deep ocean, turquoise shallows and reef shelves.
 let ocean=ctx.createRadialGradient(500,340,70,500,350,690);
 ocean.addColorStop(0,"#55b8aa");ocean.addColorStop(.24,"#258b91");ocean.addColorStop(.52,"#126078");ocean.addColorStop(1,"#06283f");
 ctx.fillStyle=ocean;ctx.fillRect(0,0,W,H);
 for(let i=0;i<420;i++){
  const x=seeded(i+1)*W,y=seeded(i+601)*H,r=7+seeded(i+1100)*32;
  ctx.beginPath();ctx.ellipse(x,y,r*1.7,r*.48,seeded(i+1900)*3,0,Math.PI*2);
  ctx.fillStyle=i%3===0?"rgba(105,206,180,.055)":"rgba(2,35,59,.055)";ctx.fill();
 }
 // Submerged reef halo follows the coast.
 ctx.save();islandPath();ctx.strokeStyle="#75d6bf55";ctx.lineWidth=62;ctx.shadowColor="#4bd4ba55";ctx.shadowBlur=24;ctx.stroke();ctx.restore();
 // Beach shelf and raised island edge.
 islandPath();ctx.save();ctx.shadowColor="#00141caa";ctx.shadowBlur=30;ctx.shadowOffsetY=16;ctx.fillStyle="#d7c28c";ctx.fill();ctx.restore();
 islandPath();ctx.save();ctx.clip();
 let sand=ctx.createLinearGradient(120,100,850,610);sand.addColorStop(0,"#e9d6a0");sand.addColorStop(.48,"#cbb47b");sand.addColorStop(1,"#a99161");ctx.fillStyle=sand;ctx.fillRect(70,70,860,560);
 // Irregular green interior, like a natural island plateau.
 ctx.beginPath();ctx.moveTo(190,345);ctx.bezierCurveTo(165,245,260,158,370,173);ctx.bezierCurveTo(475,105,580,145,650,190);ctx.bezierCurveTo(770,155,835,235,825,325);ctx.bezierCurveTo(865,420,760,510,665,500);ctx.bezierCurveTo(555,575,430,515,350,535);ctx.bezierCurveTo(230,540,155,450,190,345);ctx.closePath();
 let turf=ctx.createLinearGradient(230,150,760,560);turf.addColorStop(0,"#83ad58");turf.addColorStop(.34,"#639747");turf.addColorStop(.72,"#477e3d");turf.addColorStop(1,"#315f39");ctx.fillStyle=turf;ctx.fill();
 // Soft elevation shading and natural vegetation colour variation.
 for(let i=0;i<145;i++){
  const x=210+seeded(i+200)*590,y=155+seeded(i+900)*390,rx=16+seeded(i+1700)*58,ry=10+seeded(i+2600)*34;
  const g=ctx.createRadialGradient(x-rx*.22,y-ry*.3,2,x,y,rx);
  g.addColorStop(0,i%3===0?"rgba(173,195,104,.20)":"rgba(27,77,43,.16)");g.addColorStop(1,"rgba(20,63,42,0)");
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,rx,ry,seeded(i+3300)*3,0,Math.PI*2);ctx.fill();
 }
 // Subtle terrain contours, not a flat green disc.
 for(let j=0;j<7;j++){
  ctx.beginPath();ctx.ellipse(500+(j-3)*4,350+(j-3)*2,250-j*13,155-j*8,-.18,0,Math.PI*2);
  ctx.strokeStyle="rgba(211,225,154,"+(0.035+j*.006)+")";ctx.lineWidth=2;ctx.stroke();
 }
 // Fine soil and grass grain.
 for(let i=0;i<4800;i++){
  const x=160+seeded(i+4300)*700,y=115+seeded(i+5100)*480;
  ctx.fillStyle=i%3===0?"rgba(228,225,160,.12)":"rgba(17,54,36,.10)";
  ctx.fillRect(x,y,1+seeded(i+6200)*2,1+seeded(i+7100)*2);
 }
 ctx.restore();
 // Warm wet-sand transition, foam and broken surf.
 islandPath();ctx.strokeStyle="#fff0c5";ctx.lineWidth=13;ctx.globalAlpha=.38;ctx.stroke();ctx.globalAlpha=1;
 islandPath();ctx.strokeStyle="#f7f2d9";ctx.lineWidth=4.5;ctx.stroke();
 islandPath();ctx.strokeStyle="#8fe0d0aa";ctx.lineWidth=2;ctx.setLineDash([8,12]);ctx.stroke();ctx.setLineDash([]);
 // Ocean glints and small wavelets around the coast.
 for(let i=0;i<260;i++){
  const x=seeded(i+8100)*W,y=seeded(i+9100)*H;
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+4,y-2,x+9+seeded(i+10100)*8,y);
  ctx.strokeStyle="rgba(215,250,235,"+(.07+seeded(i+11100)*.13)+")";ctx.lineWidth=.8+seeded(i+12100)*1.1;ctx.stroke();
 }
}
function stamp(m){
 const {x,y,t,s=1,id=0}=m;ctx.save();ctx.translate(x,y);ctx.scale(s,s);
 if(t==="island"){const r=34+size*8;ctx.fillStyle="#d8c58f";ctx.beginPath();ctx.ellipse(0,0,r*1.4,r,-.2,0,7);ctx.fill();ctx.fillStyle="#579348";ctx.beginPath();ctx.ellipse(0,-2,r*1.1,r*.72,-.2,0,7);ctx.fill();ctx.fillStyle="#8fbd62";ctx.beginPath();ctx.arc(-8,-8,9,0,7);ctx.fill();
  }else if(t==="mountain"){
  const h=28+size*5;ctx.fillStyle="#53645a";ctx.beginPath();ctx.moveTo(-h,-8);ctx.lineTo(-h*.55,-h);ctx.lineTo(-h*.12,-h*.4);ctx.lineTo(h*.35,-h*1.18);ctx.lineTo(h,-4);ctx.lineTo(h*.7,13);ctx.lineTo(-h*.7,13);ctx.closePath();ctx.fill();ctx.fillStyle="#e5e8d8";ctx.beginPath();ctx.moveTo(-h*.55,-h);ctx.lineTo(-h*.12,-h*.4);ctx.lineTo(-h*.02,-h*.57);ctx.lineTo(h*.35,-h*1.18);ctx.lineTo(h*.1,-h*.36);ctx.lineTo(-h*.12,-h*.4);ctx.closePath();ctx.fill();ctx.fillStyle="#3a5145";ctx.fillRect(-h*.7,8,h*1.4,8);
 }else if(t==="hill"){
  const r=24+size*5;let g=ctx.createRadialGradient(-8,-10,2,0,0,r);g.addColorStop(0,"#9bc66a");g.addColorStop(1,"#477c42");ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,r*1.25,r*.72,-.2,0,7);ctx.fill();
 }else if(t==="beach"){
  ctx.fillStyle="#f1dda1";ctx.beginPath();ctx.ellipse(0,0,32+size*5,18+size*3,-.3,0,7);ctx.fill();ctx.fillStyle="#fff7d8aa";for(let i=0;i<12;i++){ctx.beginPath();ctx.arc((seeded(id+i)-.5)*50,(seeded(id+i+30)-.5)*24,1.5,0,7);ctx.fill();}
 }else if(t==="river"){
  ctx.strokeStyle="#b7eee3";ctx.lineWidth=17+size*3;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(-35,-5);ctx.bezierCurveTo(-15,-28,10,30,38,3);ctx.stroke();ctx.strokeStyle="#48b8c1";ctx.lineWidth=11+size*2;ctx.stroke();
 }else if(t==="grass"){
  for(let i=0;i<9;i++){let xx=(seeded(id+i)-.5)*38,yy=(seeded(id+i+20)-.5)*30;ctx.strokeStyle=i%2?"#b0d66b":"#d4e68a";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(xx,yy+8);ctx.quadraticCurveTo(xx-5,yy-2,xx-7,yy-9);ctx.moveTo(xx,yy+8);ctx.quadraticCurveTo(xx+4,yy-3,xx+7,yy-10);ctx.stroke();}
 }else if(t==="bush"){
  for(let i=0;i<5;i++){ctx.fillStyle=["#285d36","#397c3d","#4d9144"][i%3];ctx.beginPath();ctx.arc((i-2)*9,(i%2)*7-3,13,0,7);ctx.fill();}
 }else if(t==="tree"||t==="palm"){
  ctx.fillStyle="#725236";ctx.fillRect(-4,1,8,22);
  if(t==="tree"){ctx.fillStyle="#245d37";ctx.beginPath();ctx.arc(-8,-4,16,0,7);ctx.arc(8,-8,17,0,7);ctx.arc(0,-18,17,0,7);ctx.fill();ctx.fillStyle="#4f9149";ctx.beginPath();ctx.arc(-6,-16,8,0,7);ctx.fill();}
  else{ctx.strokeStyle="#8b6839";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,20);ctx.quadraticCurveTo(7,-8,0,-23);ctx.stroke();for(let a=-2.8;a<3.2;a+=.8){ctx.strokeStyle="#34824a";ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,-22);ctx.quadraticCurveTo(Math.cos(a)*22,-27+Math.sin(a)*5,Math.cos(a)*34,-16+Math.sin(a)*16);ctx.stroke();}}
 }else if(t==="rock"){
  ctx.fillStyle="#788078";ctx.beginPath();ctx.moveTo(-22,8);ctx.lineTo(-14,-12);ctx.lineTo(1,-19);ctx.lineTo(20,-5);ctx.lineTo(24,10);ctx.lineTo(-10,15);ctx.closePath();ctx.fill();ctx.fillStyle="#c0c7b7";ctx.beginPath();ctx.moveTo(-14,-12);ctx.lineTo(1,-19);ctx.lineTo(8,-6);ctx.lineTo(-5,-1);ctx.closePath();ctx.fill();
 }
 ctx.restore();
}
function inside(x,y){let dx=(x-500)/390,dy=(y-350)/260;return dx*dx+dy*dy<1.04;}
function render(){base();marks.forEach(stamp);document.getElementById("objectCount").textContent="Объектов: "+marks.length;}
function snapshot(){undo.push(JSON.stringify(marks));if(undo.length>25)undo.shift();}
function addAt(x,y){if(selected==="erase"){let radius=34+size*9;for(let i=marks.length-1;i>=0;i--){if(Math.hypot(marks[i].x-x,marks[i].y-y)<radius){marks.splice(i,1);break;}}return;}if(!inside(x,y)&&selected!=="island")return;marks.push({x,y,t:selected,s:.72+size*.16,id:marks.length+1});}
function point(e){let r=canvas.getBoundingClientRect(),scale=Math.min(r.width/W,r.height/H),dw=W*scale,dh=H*scale,ox=(r.width-dw)/2,oy=(r.height-dh)/2;return{x:(e.clientX-r.left-ox)/scale,y:(e.clientY-r.top-oy)/scale};}
canvas.addEventListener("pointerdown",e=>{drawing=true;canvas.setPointerCapture(e.pointerId);snapshot();let p=point(e);addAt(p.x,p.y);lastPoint=p;render();});
canvas.addEventListener("pointermove",e=>{if(!drawing)return;let p=point(e);if(!lastPoint||Math.hypot(p.x-lastPoint.x,p.y-lastPoint.y)>23){addAt(p.x,p.y);lastPoint=p;render();}});
function stop(){drawing=false;lastPoint=null;}canvas.addEventListener("pointerup",stop);canvas.addEventListener("pointercancel",stop);
document.querySelectorAll(".tool").forEach(b=>b.addEventListener("click",()=>{selected=b.dataset.tool;document.querySelectorAll(".tool").forEach(x=>x.classList.toggle("active",x===b));document.getElementById("selectedName").textContent="Выбрано: "+tools[selected];}));
document.getElementById("brushSize").addEventListener("input",e=>size=Number(e.target.value));
document.getElementById("undoBtn").onclick=()=>{if(!undo.length)return;marks=JSON.parse(undo.pop());render();};
document.getElementById("clearBtn").onclick=()=>{if(!confirm("Очистить все добавленные объекты?"))return;snapshot();marks=[];render();};
function toast(msg){let el=document.getElementById("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2100);}
document.getElementById("saveBtn").onclick=()=>{localStorage.setItem("ostrov_island_map_v1",JSON.stringify({version:1,marks,updated:new Date().toISOString()}));toast("Карта сохранена на этом телефоне ✓");};
document.getElementById("exportBtn").onclick=()=>{const a=document.createElement("a");a.download="OSTROV-island-map.png";a.href=canvas.toDataURL("image/png");a.click();toast("Карта PNG подготовлена");};
render();
})();