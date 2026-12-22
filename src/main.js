(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const engine = new BABYLON.Engine(canvas, true, {
    preserveDrawingBuffer: false, stencil: false, disableWebGL2Support: false,
    powerPreference: "high-performance", adaptToDeviceRatio: true
  });
  engine.setHardwareScalingLevel(Math.max(1, window.devicePixelRatio > 1.5 ? 1.35 : 1));
  const scene = new BABYLON.Scene(engine);
  scene.clearColor = new BABYLON.Color4(0.48,0.75,0.88,1);
  scene.skipPointerMovePicking = true;
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
  scene.imageProcessingConfiguration.exposure = 1.05;
  scene.imageProcessingConfiguration.contrast = 1.12;
  scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
  scene.fogColor = new BABYLON.Color3(0.62,0.79,0.86);
  scene.fogDensity = 0.0018;

  const camera = new BABYLON.ArcRotateCamera("camera", -Math.PI/2, 1.08, 52, new BABYLON.Vector3(0,4,0), scene);
  camera.lowerRadiusLimit = 18; camera.upperRadiusLimit = 90;
  camera.lowerBetaLimit = 0.35; camera.upperBetaLimit = 1.48;
  camera.wheelPrecision = 45; camera.panningSensibility = 0;
  camera.attachControl(canvas, true);
  camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");

  const hemi = new BABYLON.HemisphericLight("skyLight", new BABYLON.Vector3(0,1,0), scene);
  hemi.intensity = 0.78;
  const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.55,-1,-0.35), scene);
  sun.position = new BABYLON.Vector3(45,70,35); sun.intensity = 1.25;

  const mat = (name, color, roughness=1) => {
    const m = new BABYLON.PBRMaterial(name,scene);
    m.albedoColor = BABYLON.Color3.FromHexString(color); m.roughness=roughness; m.metallic=0;
    return m;
  };
  const grassMat=mat("island grass","#477b48");
  const sandMat=mat("warm beach sand","#d9c18a");
  const rockMat=mat("mountain stone","#777d79");
  const darkRock=mat("dark rock","#4e5b59");
  const trunkMat=mat("tree trunk","#68472e");
  const leafMat=mat("tropical leaves","#286b45");
  const leafLight=mat("sunlit leaves","#4c9255");
  const waterMat=mat("ocean","#167f9b",0.24);
  waterMat.alpha=0.91; waterMat.backFaceCulling=false;

  const islandRadius=68;
  function heightAt(x,z){
    const r=Math.sqrt(x*x+z*z);
    const edge=Math.max(0,1-r/islandRadius);
    const hills=Math.sin(x*.075)*2.5+Math.cos(z*.09)*2.1+Math.sin((x+z)*.045)*2;
    const peak=Math.max(0,1-Math.sqrt((x-8)**2+(z+4)**2)/32);
    return r<islandRadius ? 1.2+edge*edge*13+hills*edge+peak*peak*25 : -2;
  }
  // Procedural island mesh: one terrain draw call, with height-dependent colors.
  const N=112, size=145, positions=[], indices=[], colors=[], uvs=[];
  for(let iz=0;iz<=N;iz++) for(let ix=0;ix<=N;ix++){
    const x=(ix/N-.5)*size, z=(iz/N-.5)*size, r=Math.hypot(x,z);
    const y=heightAt(x,z);
    positions.push(x,y,z); uvs.push(ix/N*8,iz/N*8);
    let c;
    if(r>islandRadius-7 && r<islandRadius+2) c=[.78,.68,.46,1];
    else if(y>17)c=[.38,.39,.36,1];
    else if(y>8)c=[.30,.43,.29,1];
    else c=[.25,.43,.25,1];
    colors.push(...c);
  }
  for(let z=0;z<N;z++) for(let x=0;x<N;x++){
    const a=z*(N+1)+x,b=a+1,c=a+N+1,d=c+1;
    indices.push(a,c,b,b,c,d);
  }
  const terrain=new BABYLON.Mesh("island terrain",scene);
  const vd=new BABYLON.VertexData(); vd.positions=positions;vd.indices=indices;vd.colors=colors;vd.uvs=uvs;vd.normals=[];
  vd.applyToMesh(terrain,true); BABYLON.VertexData.ComputeNormals(positions,indices,vd.normals);terrain.updateVerticesData(BABYLON.VertexBuffer.NormalKind,vd.normals);
  const terrainMat=new BABYLON.PBRMaterial("terrain material",scene);
  terrainMat.albedoColor=new BABYLON.Color3(1,1,1);terrainMat.roughness=1;terrainMat.vertexColor=true;terrain.material=terrainMat;
  terrain.isPickable=false;

  // Sandy coves around the shoreline.
  const beach=BABYLON.MeshBuilder.CreateDisc("beach ring",{radius:58,tessellation:128},scene);
  beach.rotation.x=Math.PI/2;beach.position.y=1.28;beach.scaling.y=.78;beach.material=sandMat;beach.isPickable=false;

  // Ocean is a single large surface; subtle animation avoids expensive real-time water reflections.
  const ocean=BABYLON.MeshBuilder.CreateGround("ocean",{width:1200,height:1200,subdivisions:1},scene);
  ocean.position.y=-1.25;ocean.material=waterMat;ocean.isPickable=false;

  // A few exposed rock formations near the central ridge.
  for(let i=0;i<18;i++){
    const a=i*2.399, r=8+(i%6)*3, x=8+Math.cos(a)*r,z=-4+Math.sin(a)*r;
    const rock=BABYLON.MeshBuilder.CreatePolyhedron("ridge rock",{type:1,size:2.2+(i%3)*1.2},scene);
    rock.position.set(x,heightAt(x,z)+.7,z);rock.rotation.set(i*.31,i*.73,i*.19);rock.scaling.y=1.4;rock.material=i%3?rockMat:darkRock;rock.isPickable=false;
  }

  // Shared tree geometry + thin instances: hundreds of trees, only a few draw calls.
  const trunk=BABYLON.MeshBuilder.CreateCylinder("tree trunk source",{height:4.4,diameterTop:.28,diameterBottom:.55,tessellation:6},scene);
  trunk.material=trunkMat; trunk.isVisible=false;
  const crown=BABYLON.MeshBuilder.CreateSphere("tree crown source",{diameter:4.2,segments:5},scene);
  crown.material=leafMat;crown.isVisible=false;
  const crown2=BABYLON.MeshBuilder.CreateSphere("tree crown light source",{diameter:2.7,segments:5},scene);
  crown2.material=leafLight;crown2.isVisible=false;
  const matrices=(mesh,items)=>{const data=new Float32Array(items.length*16);items.forEach((m,i)=>m.copyToArray(data,i*16));mesh.thinInstanceSetBuffer("matrix",data,16,true);};
  const trunkM=[],crownM=[],crown2M=[];
  let seed=9127;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<430;i++){
    const x=(rand()-.5)*112,z=(rand()-.5)*112,r=Math.hypot(x,z);
    if(r>53||r<15)continue;
    const y=heightAt(x,z);
    if(y>21)continue;
    const scale=.72+rand()*.62, rot=rand()*Math.PI*2;
    const base=BABYLON.Matrix.Compose(new BABYLON.Vector3(scale,scale,scale),BABYLON.Quaternion.RotationYawPitchRoll(rot,0,0),new BABYLON.Vector3(x,y+2.1*scale,z));
    trunkM.push(base);
    const crownMat=BABYLON.Matrix.Compose(new BABYLON.Vector3(scale,scale,scale),BABYLON.Quaternion.RotationYawPitchRoll(rot,0,0),new BABYLON.Vector3(x,y+4.25*scale,z));
    crownM.push(crownMat);
    const topMat=BABYLON.Matrix.Compose(new BABYLON.Vector3(scale*.72,scale*.72,scale*.72),BABYLON.Quaternion.RotationYawPitchRoll(rot+.4,0,0),new BABYLON.Vector3(x+.35*scale,y+5.05*scale,z));
    crown2M.push(topMat);
  }
  matrices(trunk,trunkM);matrices(crown,crownM);matrices(crown2,crown2M);
  trunk.isVisible=true;crown.isVisible=true;crown2.isVisible=true;
  trunk.thinInstanceRefreshBoundingInfo(true);crown.thinInstanceRefreshBoundingInfo(true);crown2.thinInstanceRefreshBoundingInfo(true);

  // Character placeholder and third-person follow.
  const player=BABYLON.MeshBuilder.CreateCapsule("explorer",{height:2.2,radius:.48},scene);
  const playerMat=mat("explorer outfit","#e7e4d6");player.material=playerMat;
  const head=BABYLON.MeshBuilder.CreateSphere("explorer head",{diameter:0.72,segments:8},scene);
  head.position.y=1.35;head.parent=player;head.material=mat("skin","#c99570");
  player.position.set(0,heightAt(0,0)+1.15,22);
  camera.target=player.position.clone().add(new BABYLON.Vector3(0,2,0));
  camera.radius=25;camera.alpha=-Math.PI/2;

  // Mobile joystick and pointer-look controls.
  const joystick=document.getElementById("joystick"),stick=document.getElementById("stick");
  const input={x:0,y:0};let joyPointer=null;
  function joyMove(e){
    const rect=joystick.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    let dx=e.clientX-cx,dy=e.clientY-cy;const max=34,len=Math.hypot(dx,dy)||1;
    if(len>max){dx=dx/len*max;dy=dy/len*max;}
    stick.style.transform=`translate(${dx}px,${dy}px)`;
    input.x=dx/max;input.y=dy/max;
  }
  joystick.addEventListener("pointerdown",e=>{joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);joyMove(e);});
  joystick.addEventListener("pointermove",e=>{if(e.pointerId===joyPointer)joyMove(e);});
  const joyEnd=e=>{if(e.pointerId===joyPointer){joyPointer=null;input.x=0;input.y=0;stick.style.transform="";}};
  joystick.addEventListener("pointerup",joyEnd);joystick.addEventListener("pointercancel",joyEnd);
  const keys={};window.addEventListener("keydown",e=>keys[e.key.toLowerCase()]=true);window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
  let last=performance.now();
  scene.onBeforeRenderObservable.add(()=>{
    const dt=Math.min(engine.getDeltaTime()/1000,.04);
    const forward=(input.y*-1)+(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0);
    const side=input.x+(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
    if(Math.abs(forward)+Math.abs(side)>.02){
      const fwd=new BABYLON.Vector3(Math.sin(camera.alpha),0,Math.cos(camera.alpha));
      const right=new BABYLON.Vector3(fwd.z,0,-fwd.x);
      const move=fwd.scale(forward).add(right.scale(side));move.normalize();
      player.position.addInPlace(move.scale(8*dt));
      player.position.x=BABYLON.Scalar.Clamp(player.position.x,-49,49);
      player.position.z=BABYLON.Scalar.Clamp(player.position.z,-49,49);
      player.position.y=heightAt(player.position.x,player.position.z)+1.15;
      player.rotation.y=Math.atan2(move.x,move.z);
    }
    camera.target=BABYLON.Vector3.Lerp(camera.target,player.position.add(new BABYLON.Vector3(0,2,0)),Math.min(1,dt*5));
    const t=performance.now()*.001;
    if(document.getElementById("wind").checked){
      // Small shared sway for tree crowns, avoiding per-tree animation work.
      crown.rotation.z=Math.sin(t*.7)*.012;crown2.rotation.z=Math.sin(t*.7+.4)*.018;
    }
    waterMat.albedoColor.set(.045+.015*Math.sin(t*.3),.28+.025*Math.sin(t*.25),.34+.025*Math.sin(t*.2));
  });

  const quality=document.getElementById("quality"),shadowToggle=document.getElementById("shadows"),stats=document.getElementById("stats");
  let shadowGenerator=null;
  function applyQuality(level){
    const settings={
      low:{scale:1.65,trees:0,hemi:.9,sun:.95},
      medium:{scale:1.25,trees:0,hemi:.78,sun:1.25},
      high:{scale:1,trees:0,hemi:.78,sun:1.35}
    }[level];
    engine.setHardwareScalingLevel(settings.scale);
    hemi.intensity=settings.hemi;sun.intensity=settings.sun;
    scene.fogDensity=level==="low"?.0024:.0018;
    if(shadowGenerator){shadowGenerator.dispose();shadowGenerator=null;}
    if(shadowToggle.checked&&level!=="low"){
      shadowGenerator=new BABYLON.ShadowGenerator(level==="high"?1024:512,sun);
      shadowGenerator.useBlurExponentialShadowMap=true;shadowGenerator.blurKernel=level==="high"?16:8;
      // Terrain/trees/player are intentionally not all shadow casters to keep mobile GPU cost bounded.
      player.receiveShadows=true;
    }
    stats.textContent="Режим: "+({low:"Эконом",medium:"Баланс",high:"Максимум"}[level])+" · ориентир 30 FPS";
  }
  quality.addEventListener("change",()=>applyQuality(quality.value));
  shadowToggle.addEventListener("change",()=>applyQuality(quality.value));
  applyQuality("medium");

  document.getElementById("settingsButton").addEventListener("click",()=>document.getElementById("settings").classList.toggle("hidden"));
  document.getElementById("closeSettings").addEventListener("click",()=>document.getElementById("settings").classList.add("hidden"));
  document.getElementById("hud").classList.remove("hidden");
  scene.executeWhenReady(()=>{
    document.getElementById("loading").classList.add("done");
    setTimeout(()=>document.getElementById("loading").remove(),600);
  });
  engine.runRenderLoop(()=>scene.render());
  window.addEventListener("resize",()=>engine.resize());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)engine.stopRenderLoop();else engine.runRenderLoop(()=>scene.render());});
})();