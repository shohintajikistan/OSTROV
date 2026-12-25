(() => {
  "use strict";
  const canvas=document.getElementById("game");
  const engine=new BABYLON.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:false,powerPreference:"high-performance",adaptToDeviceRatio:true});
  engine.setHardwareScalingLevel(Math.max(1,window.devicePixelRatio>1.5?1.15:1));
  const scene=new BABYLON.Scene(engine);
  scene.clearColor=new BABYLON.Color4(.48,.75,.88,1);
  scene.skipPointerMovePicking=true;
  scene.imageProcessingConfiguration.toneMappingEnabled=true;
  scene.imageProcessingConfiguration.toneMappingType=BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
  scene.imageProcessingConfiguration.exposure=1.08;scene.imageProcessingConfiguration.contrast=1.16;scene.imageProcessingConfiguration.vignetteEnabled=true;scene.imageProcessingConfiguration.vignetteWeight=.22;scene.imageProcessingConfiguration.vignetteStretch=.18;scene.imageProcessingConfiguration.vignetteColor=new BABYLON.Color4(0,0,0,1);scene.imageProcessingConfiguration.vignetteBlendMode=BABYLON.ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
  scene.fogMode=BABYLON.Scene.FOGMODE_EXP2;scene.fogColor=new BABYLON.Color3(.62,.79,.86);scene.fogDensity=.00075;

  const camera=new BABYLON.ArcRotateCamera("camera",-Math.PI/2,1.12,115,new BABYLON.Vector3(0,5,0),scene);
  camera.lowerRadiusLimit=14;camera.upperRadiusLimit=52;camera.lowerBetaLimit=.3;camera.upperBetaLimit=1.42;
  camera.wheelPrecision=38;camera.panningSensibility=0;camera.inertia=0;camera.minZ=.1;camera.maxZ=1800;camera.fov=.82;
  camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
  const cinematicPipeline=new BABYLON.DefaultRenderingPipeline("OSTROV cinematic pipeline",true,scene,[camera]);cinematicPipeline.fxaaEnabled=true;cinematicPipeline.bloomEnabled=true;cinematicPipeline.bloomThreshold=.82;cinematicPipeline.bloomWeight=.11;cinematicPipeline.bloomKernel=48;cinematicPipeline.bloomScale=.35;cinematicPipeline.samples=1;
  const hemi=new BABYLON.HemisphericLight("skyLight",new BABYLON.Vector3(0,1,0),scene);hemi.intensity=.82;
  const sun=new BABYLON.DirectionalLight("sun",new BABYLON.Vector3(-.55,-1,-.35),scene);sun.position=new BABYLON.Vector3(280,420,220);sun.intensity=1.25;

  const mat=(name,color,rough=1)=>{const m=new BABYLON.PBRMaterial(name,scene);m.albedoColor=BABYLON.Color3.FromHexString(color);m.roughness=rough;m.metallic=0;return m;};
  const sand=mat("pale beaches","#d8c18d"),rock=mat("mountain stone","#777d79"),roadMat=mat("asphalt roads","#343b3d"),roadLine=mat("road markings","#d7d2b8");
  const stoneA=mat("cool grey boulder stone","#777d79",.96),stoneB=mat("warm weathered boulder stone","#8a7964",.98);
  const water=mat("bright turquoise sea","#25c6ca",.18);water.alpha=1;water.backFaceCulling=false;
  const grass=mat("grass","#66834a"),forest=mat("forest green","#285c39"),trunkMat=mat("tree bark","#68472e");
  const houseA=mat("house plaster","#c9b99a"),houseB=mat("house cream","#d7d0b9"),houseC=mat("house faded blue","#899b9c"),roof=mat("terracotta roof","#8c5140"),roof2=mat("dark roof","#596267"),concrete=mat("concrete","#858783"),metal=mat("hangar metal","#64747a");

  // Procedural PBR surface maps: fine grain, tile seams, concrete wear and asphalt aggregate.
  function surfaceMap(name,base,kind){
    const size=512,tex=new BABYLON.DynamicTexture(name,{width:size,height:size},scene,false),ctx=tex.getContext();
    const image=ctx.createImageData(size,size),seed0=Array.from(name).reduce((a,c)=>a+c.charCodeAt(0),173);
    let seed=seed0>>>0;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    const rgb=[parseInt(base.slice(1,3),16),parseInt(base.slice(3,5),16),parseInt(base.slice(5,7),16)];
    for(let i=0;i<size*size;i++){const n=(random()-.5)*(kind==="asphalt"?34:kind==="concrete"?24:kind==="roof"?18:14),j=i*4;image.data[j]=Math.max(0,Math.min(255,rgb[0]+n));image.data[j+1]=Math.max(0,Math.min(255,rgb[1]+n));image.data[j+2]=Math.max(0,Math.min(255,rgb[2]+n));image.data[j+3]=255;}
    ctx.putImageData(image,0,0);
    if(kind==="roof"){
      for(let y=0;y<size;y+=32){ctx.strokeStyle="rgba(35,24,20,.42)";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(size,y);ctx.stroke();
        for(let x=(Math.floor(y/32)%2)*24;x<size;x+=48){ctx.strokeStyle="rgba(245,220,190,.17)";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+32);ctx.stroke();}}
    }else if(kind==="asphalt"){
      for(let i=0;i<900;i++){const x=random()*size,y=random()*size,r=.4+random()*1.7;ctx.fillStyle=random()>.5?"rgba(220,220,210,.12)":"rgba(5,8,9,.2)";ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
    }else if(kind==="concrete"){
      for(let i=0;i<35;i++){const x=random()*size,y=random()*size;ctx.strokeStyle="rgba(35,38,36,.13)";ctx.lineWidth=1+random()*2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(random()-.5)*75,y+random()*55);ctx.stroke();}
    }else if(kind==="metal"){
      for(let x=0;x<size;x+=64){ctx.fillStyle="rgba(10,20,25,.18)";ctx.fillRect(x,0,2,size);ctx.fillStyle="rgba(240,245,245,.12)";ctx.fillRect(x+3,0,1,size);}
    }else{
      for(let i=0;i<1200;i++){const x=random()*size,y=random()*size;ctx.fillStyle=random()>.5?"rgba(255,255,255,.08)":"rgba(25,25,20,.08)";ctx.fillRect(x,y,1+random()*2,1+random()*2);}
    }
    tex.update(false);tex.wrapU=tex.wrapV=BABYLON.Texture.WRAP_ADDRESSMODE;tex.uScale=3;tex.vScale=3;return tex;
  }
  function detailMaterial(material,base,kind,normalStrength=.12){
    const map=surfaceMap(material.name+" surface",base,kind);material.albedoTexture=map;material.bumpTexture=map;material.bumpTexture.level=normalStrength;material.roughness=kind==="metal"?.72:kind==="asphalt"?.94:.88;
  }
  detailMaterial(roadMat,"#343b3d","asphalt",.16);
  detailMaterial(concrete,"#858783","concrete",.13);
  detailMaterial(houseA,"#c9b99a","plaster",.08);
  detailMaterial(houseB,"#d7d0b9","plaster",.08);
  detailMaterial(houseC,"#899b9c","plaster",.08);
  detailMaterial(roof,"#8c5140","roof",.2);
  detailMaterial(roof2,"#596267","roof",.18);
  detailMaterial(metal,"#64747a","metal",.12);

  // Animated water surface detail: fine moving wave normals and subtle color bands.
  const waterMap=surfaceMap("ocean moving wave texture","#25c6ca","plaster");
  water.albedoTexture=waterMap;
  water.bumpTexture=waterMap;
  water.bumpTexture.level=.22;
  water.roughness=.2;
  water.metallic=.08;
  water.usePhysicalLightFalloff=true;
  water.environmentIntensity=.75;
  waterMap.uScale=5;waterMap.vScale=5;

  // Large irregular island. The terrain is one mesh to keep draw calls low.
  const WORLD=920,HALF=WORLD/2;
  function coastRadius(a){return 1+.055*Math.sin(a*3+.6)+.035*Math.cos(a*5-1.2)+.018*Math.sin(a*9);}
  // Main river corridor: an original winding landmark that divides the island into regions.
  const riverPath=[[-210,-320],[-188,-245],[-158,-175],[-126,-105],[-94,-35],[-60,40],[-25,112],[12,185],[48,260],[72,325]];
  function segmentDistance(px,pz,a,b){
    const dx=b[0]-a[0],dz=b[1]-a[1],t=BABYLON.Scalar.Clamp(((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz),0,1);
    return Math.hypot(px-(a[0]+dx*t),pz-(a[1]+dz*t));
  }
  function riverDistance(x,z){
    let d=1e9;for(let i=0;i<riverPath.length-1;i++)d=Math.min(d,segmentDistance(x,z,riverPath[i],riverPath[i+1]));return d;
  }
  function heightAt(x,z){
    const nx=x/430,nz=z/350,a=Math.atan2(nz,nx),r=Math.sqrt(nx*nx+nz*nz)/coastRadius(a);
    if(r>1)return -8;
    const edge=Math.max(0,1-r);
    const ridge=Math.max(0,1-Math.hypot(x-55,z+30)/205);
    const hills=5*Math.sin(x*.018)*Math.cos(z*.021)+3*Math.sin((x+z)*.012);
    const mountain=58*ridge*ridge;
    const north=13*Math.max(0,Math.sin(z*.004));
    const riverCut=Math.max(0,1-riverDistance(x,z)/22)*3.2;
    return 2+edge*edge*30+hills*edge+mountain+north*edge-riverCut;
  }
  function groundAt(x,z){
    const mainGround=heightAt(x,z);if(mainGround>0)return mainGround;
    const remoteRadius=Math.hypot((x-760)/92,z/70);return remoteRadius<.88?2.08:-8;
  }
  const N=174,positions=[],indices=[],colors=[],uvs=[];
  for(let iz=0;iz<=N;iz++)for(let ix=0;ix<=N;ix++){
    const x=(ix/N-.5)*WORLD,z=(iz/N-.5)*WORLD,r=Math.sqrt((x/430)**2+(z/350)**2)/coastRadius(Math.atan2(z/350,x/430));
    const y=heightAt(x,z);positions.push(x,y,z);uvs.push(ix/N*16,iz/N*16);
    let c;
    if(r>.93)c=[.82,.76,.57,1];else if(y>48)c=[.58,.61,.56,1];else if(y>28)c=[.63,.69,.53,1];else if(y>10)c=[.59,.70,.45,1];else c=[.55,.66,.41,1];
    colors.push(...c);
  }
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){const a=z*(N+1)+x,b=a+1,c=a+N+1,d=c+1;indices.push(a,c,b,b,c,d);}
  const terrain=new BABYLON.Mesh("OSTROV island terrain",scene),vd=new BABYLON.VertexData();
  vd.positions=positions;vd.indices=indices;vd.colors=colors;vd.uvs=uvs;vd.normals=[];vd.applyToMesh(terrain,true);
  BABYLON.VertexData.ComputeNormals(positions,indices,vd.normals);terrain.updateVerticesData(BABYLON.VertexBuffer.NormalKind,vd.normals);
  const terrainMat=new BABYLON.PBRMaterial("island terrain material",scene);terrainMat.albedoColor=new BABYLON.Color3(1,1,1);terrainMat.roughness=.96;terrainMat.vertexColor=true;const groundTexture=surfaceMap("HD island grass soil","#a3b77a","plaster");const groundCtx=groundTexture.getContext();for(let i=0;i<2600;i++){const x=Math.random()*512,y=Math.random()*512,len=2+Math.random()*8;groundCtx.strokeStyle=i%3===0?"rgba(35,75,28,.24)":"rgba(225,235,175,.22)";groundCtx.lineWidth=.6+Math.random()*.8;groundCtx.beginPath();groundCtx.moveTo(x,y);groundCtx.lineTo(x+(Math.random()-.5)*2,y-len);groundCtx.stroke();}groundTexture.update(false);groundTexture.uScale=groundTexture.vScale=2.4;terrainMat.albedoTexture=groundTexture;terrainMat.bumpTexture=groundTexture;terrainMat.bumpTexture.level=.07;terrain.material=terrainMat;terrain.isPickable=false;
  const sea=BABYLON.MeshBuilder.CreateGround("ocean",{width:2400,height:2400,subdivisions:1},scene);sea.position.y=1.55;sea.material=water;sea.isPickable=false;
  // Sandy shoreline belt, kept as a simple low-cost ring.
  const beach=BABYLON.MeshBuilder.CreateDisc("coastal sand",{radius:1,tessellation:180},scene);beach.rotation.x=Math.PI/2;beach.scaling.set(442,360,1);beach.position.y=2.2;beach.material=sand;beach.isPickable=false;
  // Broken white surf follows the irregular island shoreline.
  const foamMat=mat("white coastal sea foam","#f4ffff",.32);
  foamMat.emissiveColor=new BABYLON.Color3(.16,.2,.2);
  const foamPath=[];
  for(let i=0;i<=240;i++){
    const a=i/240*Math.PI*2,r=coastRadius(a)*1.012;
    foamPath.push(new BABYLON.Vector3(Math.cos(a)*430*r,1.88,Math.sin(a)*350*r));
  }
  const shorelineFoam=BABYLON.MeshBuilder.CreateTube("white foamy shoreline",{path:foamPath,radius:1.05,tessellation:5,cap:BABYLON.Mesh.CAP_ALL},scene);
  shorelineFoam.material=foamMat;shorelineFoam.isPickable=false;


  // Shared thin-instance helpers.
  const matrices=(mesh,items)=>{if(!items.length)return;const data=new Float32Array(items.length*16);items.forEach((m,i)=>m.copyToArray(data,i*16));mesh.thinInstanceSetBuffer("matrix",data,16,true);mesh.thinInstanceRefreshBoundingInfo(true);};
  const vegetationChunks=[];let vegetationVisibilityTimer=0;
  function chunkedInstances(source,items,prefix,chunkSize=82,lod="mid"){
    const groups=new Map();
    for(const matrix of items){const p=matrix.getTranslation(),cx=Math.floor(p.x/chunkSize),cz=Math.floor(p.z/chunkSize),key=cx+":"+cz;if(!groups.has(key))groups.set(key,{cx,cz,items:[]});groups.get(key).items.push(matrix);}
    for(const [key,g] of groups){const part=source.clone(prefix+" chunk "+key);part.isVisible=false;part.isPickable=false;matrices(part,g.items);vegetationChunks.push({mesh:part,x:(g.cx+.5)*chunkSize,z:(g.cz+.5)*chunkSize,lod});}
    source.dispose();
  }
  function updateVegetationVisibility(dt){vegetationVisibilityTimer-=dt;if(vegetationVisibilityTimer>0)return;vegetationVisibilityTimer=.18;for(const chunk of vegetationChunks){const d=Math.hypot(chunk.x-player.position.x,chunk.z-player.position.z);chunk.mesh.isVisible=chunk.lod==="high"?d<78:chunk.lod==="far"?d>=150&&d<310:d<190;}}
  const compose=(x,y,z,sx,sy,sz,rot=0)=>BABYLON.Matrix.Compose(new BABYLON.Vector3(sx,sy,sz),BABYLON.Quaternion.RotationYawPitchRoll(rot,0,0),new BABYLON.Vector3(x,y,z));
  const composeTilt=(x,y,z,sx,sy,sz,yaw,pitch)=>BABYLON.Matrix.Compose(new BABYLON.Vector3(sx,sy,sz),BABYLON.Quaternion.RotationYawPitchRoll(yaw,pitch,0),new BABYLON.Vector3(x,y,z));
  function sharedBox(name,w,h,d,material){const m=BABYLON.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);m.material=material;m.position.y=-1000;m.isVisible=false;m.isPickable=false;return m;}
  // Survival world: no settlements, roads, airport, military base or port.
  // The island is wilderness. Keep deterministic placement for forests and resources.
  let seed=49217;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};

  // Natural river remains, with no man-made road bridges.
  const riverLeft=[],riverRight=[];
  for(let i=0;i<riverPath.length;i++){
    const p=riverPath[i],a=riverPath[Math.max(0,i-1)],b=riverPath[Math.min(riverPath.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,nx=-dz/len,nz=dx/len;
    const y=heightAt(p[0],p[1])+.18;
    riverLeft.push(new BABYLON.Vector3(p[0]+nx*5.5,y,p[1]+nz*5.5));
    riverRight.push(new BABYLON.Vector3(p[0]-nx*5.5,y,p[1]-nz*5.5));
  }
  const river=BABYLON.MeshBuilder.CreateRibbon("natural winding river",{
    pathArray:[riverLeft,riverRight],sideOrientation:BABYLON.Mesh.DOUBLESIDE,closeArray:false,closePath:false
  },scene);
  river.material=water;river.isPickable=false;

  // Forests around the hills; one shared tree set with thin instances.
  const trunk=BABYLON.MeshBuilder.CreateCylinder("tree trunk source",{height:5,diameterTop:.25,diameterBottom:.55,tessellation:6},scene);trunk.material=trunkMat;trunk.isVisible=false;
  const crown=BABYLON.MeshBuilder.CreateSphere("tree crown source",{diameter:5,segments:5},scene);crown.material=forest;crown.isVisible=false;
  const crown2=BABYLON.MeshBuilder.CreateSphere("tree crown highlight source",{diameter:3.2,segments:5},scene);crown2.material=grass;crown2.isVisible=false;

  // Break the perfect ball silhouette: deform foliage into uneven, wind-shaped crowns.
  function roughenCanopy(mesh,amount,seedOffset){
    const p=mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
    if(!p)return;
    for(let i=0;i<p.length;i+=3){
      const x=p[i],y=p[i+1],z=p[i+2],a=Math.atan2(z,x);
      const wave=Math.sin(a*3+seedOffset)*.10+Math.cos(a*5-seedOffset)*.07+
        Math.sin(y*4+a*2+seedOffset)*.055;
      const factor=1+wave*amount;
      p[i]=x*factor;p[i+1]=y*(1+Math.sin(a*4+seedOffset)*.045*amount);p[i+2]=z*factor;
    }
    mesh.updateVerticesData(BABYLON.VertexBuffer.PositionKind,p);
    const idx=mesh.getIndices(),normals=[];BABYLON.VertexData.ComputeNormals(p,idx,normals);
    mesh.updateVerticesData(BABYLON.VertexBuffer.NormalKind,normals);
  }
  roughenCanopy(crown,.95,.7);roughenCanopy(crown2,1.2,2.1);
  const trunkM=[],crownM=[],crown2M=[],branchM=[],leafClusterM=[],farCrownM=[];
  const branchSource=BABYLON.MeshBuilder.CreateCylinder("tree branch detail source",{height:1,diameterTop:.07,diameterBottom:.24,tessellation:7},scene);branchSource.material=trunkMat;branchSource.isVisible=false;
  const leafCluster=BABYLON.MeshBuilder.CreateIcoSphere("tree 3D foliage cluster source",{radius:1,subdivisions:2},scene);leafCluster.material=forest;leafCluster.isVisible=false;roughenCanopy(leafCluster,1.35,3.7);
  const farCanopy=BABYLON.MeshBuilder.CreateIcoSphere("tree distant LOD canopy source",{radius:1,subdivisions:1},scene);farCanopy.material=forest;farCanopy.isVisible=false;
  for(let i=0;i<1550;i++){
    const x=(rand()-.5)*820,z=(rand()-.5)*680,r=Math.sqrt((x/430)**2+(z/350)**2)/coastRadius(Math.atan2(z/350,x/430));
    if(r>.91||r<.40|| (x>40&&x<245&&z>-145&&z<30))continue;
    const y=heightAt(x,z);if(y<1||y>57)continue;
    const s=.65+rand()*.65,rot=rand()*Math.PI*2;
    trunkM.push(compose(x,y+2.4*s,z,s,s,s,rot));
    crownM.push(compose(x,y+5*s,z,s,s,s,rot));
    crown2M.push(compose(x+.4*s,y+6*s,z,s*.7,s*.7,s*.7,rot+.4));
    farCrownM.push(compose(x,y+5.2*s,z,s*1.75,s*1.2,s*1.75,rot));
    for(let b=0;b<4;b++){const a=rot+b*Math.PI/2,reach=1.05*s;branchM.push(composeTilt(x+Math.cos(a)*.58*s,y+4.05*s,z+Math.sin(a)*.58*s,s*.2,s*1.55,s*.2,a,.48));leafClusterM.push(compose(x+Math.cos(a)*reach,y+(5.65+((b%2)*.42))*s,z+Math.sin(a)*reach,s*.82,s*.76,s*.82,a));}
  }
  chunkedInstances(trunk,trunkM,"tree trunk",82,"mid");chunkedInstances(crown,crownM,"tree crown",82,"mid");chunkedInstances(crown2,crown2M,"tree crown highlight",82,"mid");
  chunkedInstances(branchSource,branchM,"tree 3D branches",82,"high");chunkedInstances(leafCluster,leafClusterM,"tree 3D foliage",82,"high");chunkedInstances(farCanopy,farCrownM,"tree distant canopy LOD",82,"far");

  // Additional tree species: taller pines, wide-canopy deciduous trees and golden autumn trees.
  const pineMat=mat("deep tropical canopy","#245b35"),autumnMat=mat("unused warm foliage","#477747"),leafMat=mat("fresh tropical broadleaf canopy","#356f39");
  const pineTrunk=BABYLON.MeshBuilder.CreateCylinder("pine trunk source",{height:5,diameterTop:.25,diameterBottom:.55,tessellation:6},scene),pineCrown=BABYLON.MeshBuilder.CreateCylinder("pine crown source",{height:8,diameterTop:.12,diameterBottom:5.2,tessellation:7},scene);
  pineTrunk.material=trunkMat;pineCrown.material=pineMat;pineTrunk.isVisible=false;pineCrown.isVisible=false;
  roughenCanopy(pineCrown,.35,1.4);
  const broadTrunk=BABYLON.MeshBuilder.CreateCylinder("broadleaf trunk source",{height:5,diameterTop:.25,diameterBottom:.55,tessellation:6},scene),broadCrown=BABYLON.MeshBuilder.CreateSphere("broadleaf canopy source",{diameter:6.8,segments:6},scene);
  broadTrunk.material=trunkMat;broadCrown.material=leafMat;broadTrunk.isVisible=false;broadCrown.isVisible=false;
  roughenCanopy(broadCrown,1.25,2.8);
  const autumnTrunk=BABYLON.MeshBuilder.CreateCylinder("autumn trunk source",{height:5,diameterTop:.25,diameterBottom:.55,tessellation:6},scene),autumnCrown=BABYLON.MeshBuilder.CreateSphere("autumn canopy source",{diameter:7.2,segments:6},scene);
  autumnTrunk.material=trunkMat;autumnCrown.material=autumnMat;autumnTrunk.isVisible=false;autumnCrown.isVisible=false;
  roughenCanopy(autumnCrown,1.3,4.2);
  const pineTrunks=[],pineCrowns=[],broadTrunks=[],broadCrowns=[],autumnTrunks=[],autumnCrowns=[];
  function treeSite(){
    for(let attempt=0;attempt<40;attempt++){
      const x=(rand()-.5)*820,z=(rand()-.5)*680,r=Math.sqrt((x/430)**2+(z/350)**2)/coastRadius(Math.atan2(z/350,x/430));
      if(r<.48||r>.88||riverDistance(x,z)<16)continue;
      const y=heightAt(x,z);if(y<3||y>55)continue;
      return [x,z,y];
    }return null;
  }
  for(let i=0;i<300;i++){
    const site=treeSite();if(!site)continue;const [x,z,y]=site,s=1.05+rand()*.8,rot=rand()*Math.PI*2;
    broadTrunks.push(compose(x,y+2.8*s,z,s*.75,s*1.15,s*.75,rot));
    broadCrowns.push(compose(x,y+6.0*s,z,s*1.35,s*1.16,s*1.35,rot));
  }
  chunkedInstances(pineTrunk,pineTrunks,"pine trunk");chunkedInstances(pineCrown,pineCrowns,"pine crown");
  chunkedInstances(broadTrunk,broadTrunks,"broadleaf trunk");chunkedInstances(broadCrown,broadCrowns,"broadleaf crown");
  chunkedInstances(autumnTrunk,autumnTrunks,"autumn trunk");chunkedInstances(autumnCrown,autumnCrowns,"autumn crown");

  // Tropical and African landmark trees. All foliage and trunks use thin instances.
  const palmBark=mat("palm fibrous bark","#76513a",.96);
  const palmLeaf=mat("palm deep green fronds","#286344",.86);
  const palmLeafLight=mat("palm sunlit fronds","#54834a",.84);
  const bananaLeaf=mat("banana glossy leaves","#397b38",.72);
  const bananaLeafLight=mat("banana fresh leaf green","#6b9b45",.7);
  const acaciaLeaf=mat("African acacia canopy","#47713b",.92);
  const baobabBark=mat("baobab pale rough bark","#927b61",1);
  const baobabLeaf=mat("baobab sparse leaves","#567b42",.9);

  const palmTrunk=BABYLON.MeshBuilder.CreateCylinder("palm tree trunk source",{height:1,diameterTop:.42,diameterBottom:.78,tessellation:9},scene);
  palmTrunk.material=palmBark;palmTrunk.isVisible=false;
  const palmFrond=BABYLON.MeshBuilder.CreatePlane("palm frond source",{width:1,height:1,sideOrientation:BABYLON.Mesh.DOUBLESIDE},scene);
  palmFrond.material=palmLeaf;palmFrond.isVisible=false;
  const bananaStem=BABYLON.MeshBuilder.CreateCylinder("banana tree trunk source",{height:1,diameterTop:.62,diameterBottom:.9,tessellation:8},scene);
  bananaStem.material=mat("banana pseudostem","#9c9b58",.9);bananaStem.isVisible=false;
  const bananaBlade=BABYLON.MeshBuilder.CreatePlane("banana leaf source",{width:1,height:1,sideOrientation:BABYLON.Mesh.DOUBLESIDE},scene);
  bananaBlade.material=bananaLeaf;bananaBlade.isVisible=false;
  const acaciaTrunk=BABYLON.MeshBuilder.CreateCylinder("african acacia trunk source",{height:1,diameterTop:.42,diameterBottom:.95,tessellation:8},scene);
  acaciaTrunk.material=trunkMat;acaciaTrunk.isVisible=false;
  const acaciaCrown=BABYLON.MeshBuilder.CreateSphere("african acacia canopy source",{diameter:1,segments:7},scene);
  acaciaCrown.material=acaciaLeaf;acaciaCrown.isVisible=false;roughenCanopy(acaciaCrown,1.5,5.6);
  const baobabTrunk=BABYLON.MeshBuilder.CreateCylinder("african baobab trunk source",{height:1,diameterTop:.72,diameterBottom:1.15,tessellation:10},scene);
  baobabTrunk.material=baobabBark;baobabTrunk.isVisible=false;
  const baobabCrown=BABYLON.MeshBuilder.CreateSphere("african baobab crown source",{diameter:1,segments:6},scene);
  baobabCrown.material=baobabLeaf;baobabCrown.isVisible=false;roughenCanopy(baobabCrown,1.25,7.1);

  // Custom curved leaf geometry: narrow at the stem, wider in the middle, pointed at the tip.
  function makeLongLeaf(name,material){
    const mesh=new BABYLON.Mesh(name,scene),p=[],idx=[],steps=9;
    for(let i=0;i<=steps;i++){
      const t=i/steps,w=Math.sin(Math.PI*t)*.18+.008;
      const bend=Math.sin(t*Math.PI)*.12;
      p.push(-w,bend+t*.5,0,w,bend+t*.5,0);
      if(i<steps){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
    }
    const vd=new BABYLON.VertexData();vd.positions=p;vd.indices=idx;vd.normals=[];
    BABYLON.VertexData.ComputeNormals(p,idx,vd.normals);vd.applyToMesh(mesh,true);
    mesh.material=material;mesh.isVisible=false;mesh.isPickable=false;return mesh;
  }
  const palmLeafGeo=makeLongLeaf("palm leaf blade geometry",palmLeaf);
  const bananaLeafGeo=makeLongLeaf("banana leaf blade geometry",bananaLeaf);
  const palmTrunkM=[],palmLeafM=[],bananaStemM=[],bananaLeafM=[],acaciaTrunkM=[],acaciaCrownM=[],baobabTrunkM=[],baobabCrownM=[];
  function tropicalSite(){
    for(let attempt=0;attempt<45;attempt++){
      const x=(rand()-.5)*820,z=(rand()-.5)*680;
      const r=Math.sqrt((x/430)**2+(z/350)**2)/coastRadius(Math.atan2(z/350,x/430));
      if(r<.52||r>.94||riverDistance(x,z)<14)continue;
      const y=heightAt(x,z);if(y<1||y>45)continue;
      return [x,z,y];
    }return null;
  }
  for(let i=0;i<160;i++){
    const site=tropicalSite();if(!site)continue;
    const [x,z,y]=site,s=.85+rand()*.65,h=17+rand()*8,lean=(rand()-.5)*.14;
    palmTrunkM.push(composeTilt(x,y+h*.5,z,.72*s,h,.72*s,rand()*Math.PI*2,lean));
    const yaw=rand()*Math.PI*2;
    for(let f=0;f<8;f++){
      const a=yaw+f*Math.PI/4,tilt=.55+rand()*.28;
      palmLeafM.push(composeTilt(x+Math.cos(a)*2.2*s,y+h*.91,z+Math.sin(a)*2.2*s,3.1*s,7.4*s,.22*s,a,tilt));
    }
  }
  for(let i=0;i<180;i++){
    const site=tropicalSite();if(!site)continue;
    const [x,z,y]=site,s=.85+rand()*.65,h=5.5+rand()*2.8;
    bananaStemM.push(compose(x,y+h*.5,z,.9*s,h,.9*s,rand()*Math.PI*2));
    const yaw=rand()*Math.PI*2;
    for(let f=0;f<7;f++){
      const a=yaw+f*Math.PI*2/7;
      bananaLeafM.push(composeTilt(x+Math.cos(a)*1.1*s,y+h*.86,z+Math.sin(a)*1.1*s,2.3*s,5.2*s,.18*s,a,.28+rand()*.35));
    }
  }
  for(let i=0;i<72;i++){
    const site=tropicalSite();if(!site)continue;
    const [x,z,y]=site,s=1+rand()*.55,h=16+rand()*9;
    acaciaTrunkM.push(compose(x,y+h*.5,z,.8*s,h,.8*s,rand()*Math.PI*2));
    acaciaCrownM.push(compose(x,y+h*.94,z,9.5*s,3.2*s,8*s,rand()*Math.PI*2));
  }
  for(let i=0;i<12;i++){
    const site=tropicalSite();if(!site)continue;
    const [x,z,y]=site,s=1+rand()*.55,h=13+rand()*8;
    baobabTrunkM.push(compose(x,y+h*.5,z,5.2*s,h,5.2*s,rand()*Math.PI*2));
    baobabCrownM.push(compose(x,y+h*1.12,z,5.5*s,3.8*s,5.5*s,rand()*Math.PI*2));
  }
  chunkedInstances(palmTrunk,palmTrunkM,"palm tree trunk");chunkedInstances(palmLeafGeo,palmLeafM,"palm leaf");
  chunkedInstances(bananaStem,bananaStemM,"banana tree stem");chunkedInstances(bananaLeafGeo,bananaLeafM,"banana leaf");
  chunkedInstances(acaciaTrunk,acaciaTrunkM,"african acacia trunk");chunkedInstances(acaciaCrown,acaciaCrownM,"african acacia crown");
  chunkedInstances(baobabTrunk,baobabTrunkM,"african baobab trunk");chunkedInstances(baobabCrown,baobabCrownM,"african baobab crown");

  // Dense tropical undergrowth: layered shrubs and fern fans, batched as thin instances.
  const shrubMat=mat("deep tropical shrub leaves","#245b32",.94),fernMat=mat("rainforest fern green","#397b43",.88);
  const shrubSource=BABYLON.MeshBuilder.CreateSphere("tropical shrub source",{diameter:1,segments:5},scene);
  shrubSource.material=shrubMat;shrubSource.isVisible=false;shrubSource.isPickable=false;roughenCanopy(shrubSource,1.15,6.4);
  const fernLeafGeo=makeLongLeaf("fern leaf blade geometry",fernMat);
  const shrubM=[],fernM=[];
  for(let i=0;i<1550;i++){
    const site=tropicalSite();if(!site)continue;
    const [x,z,y]=site,s=.85+rand()*.75;
    for(let b=0;b<3;b++){
      const a=rand()*Math.PI*2,d=.45+rand()*1.15,k=.8+rand()*.65;
      shrubM.push(compose(x+Math.cos(a)*d,y+.55*s*k,z+Math.sin(a)*d,1.45*s*k,1.05*s*k,1.35*s*k,rand()*Math.PI*2));
    }
  }
  for(let i=0;i<720;i++){
    const site=tropicalSite();if(!site)continue;
    const [x,z,y]=site,s=.8+rand()*.8,yaw=rand()*Math.PI*2;
    for(let f=0;f<6;f++){
      const a=yaw+f*Math.PI/3,tilt=.78+rand()*.24;
      fernM.push(composeTilt(x+Math.cos(a)*.28*s,y+.04,z+Math.sin(a)*.28*s,1.5*s,4.1*s,.2*s,a,tilt));
    }
  }
  chunkedInstances(shrubSource,shrubM,"tropical shrub");
  chunkedInstances(fernLeafGeo,fernM,"fern leaf");

  // Rocky outcrops, shoreline stones and scattered cliff debris add scale to the landscape.
  const boulderSource=BABYLON.MeshBuilder.CreateIcoSphere("boulder source",{radius:1,subdivisions:1},scene);
  boulderSource.material=stoneA;boulderSource.isVisible=false;boulderSource.isPickable=false;
  const boulders=[],boulderWarm=[];
  for(let i=0;i<260;i++){
    const a=rand()*Math.PI*2,r=.57+rand()*.38,x=Math.cos(a)*430*r,z=Math.sin(a)*350*r;
    const y=heightAt(x,z);if(y<3||y>58)continue;
    const s=1.1+rand()*4.8;
    const m=compose(x,y+s*.25,z,s*(.8+rand()*.7),s*(.55+rand()*.55),s*(.8+rand()*.6),rand()*Math.PI);
    (i%4===0?boulderWarm:boulders).push(m);
  }
  const boulderWarmSource=BABYLON.MeshBuilder.CreateIcoSphere("warm boulder source",{radius:1,subdivisions:1},scene);
  boulderWarmSource.material=stoneB;boulderWarmSource.isVisible=false;boulderWarmSource.isPickable=false;
  matrices(boulderSource,boulders);matrices(boulderWarmSource,boulderWarm);
  boulderSource.isVisible=true;boulderWarmSource.isVisible=true;

  // TROPICAL GRASS STREAMING: five million blades across the island.
  // Only nearby cells are generated and kept in GPU thin-instance batches.
  const grassBladeMat=mat("sunlit tropical grass","#789653",.96),grassBladeMat2=mat("deep tropical grass","#4f713d",.98);
  function makeBlade(name,material){
    const mesh=new BABYLON.Mesh(name,scene),p=[-.12,0,0,.12,0,0,-.055,.72,0,.055,.72,0,0,1.12,.035],ix=[0,2,1,1,2,3,2,4,3];
    const vd=new BABYLON.VertexData();vd.positions=p;vd.indices=ix;vd.normals=[];BABYLON.VertexData.ComputeNormals(p,ix,vd.normals);vd.applyToMesh(mesh,true);
    mesh.material=material;mesh.isVisible=false;mesh.isPickable=false;return mesh;
  }
  const grassBladeA=makeBlade("grass blade source A",grassBladeMat),grassBladeB=makeBlade("grass blade source B",grassBladeMat2);
  const GRASS_COLS=10,GRASS_ROWS=8,GRASS_TOTAL=5000000,GRASS_CELL_W=82,GRASS_CELL_H=85;
  const GRASS_LOAD_RADIUS=175,GRASS_UNLOAD_RADIUS=235;
  const grassChunkMeshes=[];
  let grassVisibilityTimer=0,grassLoadedBlades=0,grassStreamingBusy=false;
  function grassPointValid(x,z){
    const r=Math.sqrt((x/430)**2+(z/350)**2)/coastRadius(Math.atan2(z/350,x/430));
    if(r>.90||riverDistance(x,z)<13)return false;
    const y=heightAt(x,z);if(y<1||y>55)return false;
    if(Math.abs(z-285)<16&&x>0&&x<230)return false;
    return true;
  }
  const grassChunkStates=Array.from({length:GRASS_COLS*GRASS_ROWS},(_,index)=>{
    const col=index%GRASS_COLS,row=Math.floor(index/GRASS_COLS);
    const x0=-410+col*GRASS_CELL_W,z0=-340+row*GRASS_CELL_H;
    let valid=0;
    for(let sz=0;sz<10;sz++)for(let sx=0;sx<10;sx++){
      const x=x0+(sx+.5)*GRASS_CELL_W/10,z=z0+(sz+.5)*GRASS_CELL_H/10;
      if(grassPointValid(x,z))valid++;
    }
    return {index,col,row,x0,z0,cx:x0+GRASS_CELL_W/2,cz:z0+GRASS_CELL_H/2,weight:valid/100,target:0,loaded:0,loading:false,queued:false,meshes:[]};
  });
  const grassWeightTotal=grassChunkStates.reduce((sum,c)=>sum+c.weight,0);
  let grassAllocated=0;
  for(const c of grassChunkStates){c.target=grassWeightTotal>0?Math.floor(GRASS_TOTAL*c.weight/grassWeightTotal):0;grassAllocated+=c.target;}
  for(const c of grassChunkStates){if(grassAllocated>=GRASS_TOTAL)break;if(c.weight>0){c.target++;grassAllocated++;}}
  async function buildGrassChunk(chunk){
    chunk.loading=true;
    const buckets=[[],[]],target=chunk.target;
    let placed=0,attempts=0;
    let localSeed=(49217+chunk.index*2654435761)>>>0;
    const localRand=()=>{localSeed=(localSeed*1664525+1013904223)>>>0;return localSeed/4294967296;};
    const neededSamples=Math.ceil(target/3);
    const maxAttempts=Math.max(1200,Math.ceil(neededSamples/Math.max(.025,chunk.weight)*5));
    const batchAttempts=1500;
    while(placed<target&&attempts<maxAttempts){
      const stopAt=Math.min(maxAttempts,attempts+batchAttempts);
      while(placed<target&&attempts<stopAt){
        attempts++;
        const x=chunk.x0+localRand()*GRASS_CELL_W,z=chunk.z0+localRand()*GRASS_CELL_H;
        if(!grassPointValid(x,z))continue;
        const y=heightAt(x,z),scale=.8+localRand()*.8,yaw=localRand()*Math.PI*2;
        const count=Math.min(3,target-placed);
        for(let blade=0;blade<count;blade++){
          const angle=yaw+blade*Math.PI/3,px=x+(localRand()-.5)*.22,pz=z+(localRand()-.5)*.22;
          buckets[blade===1?1:0].push(composeTilt(px,y+.42,pz,scale,scale,scale,angle,(localRand()-.5)*.18));
        }
        placed+=count;
      }
      if(Math.hypot(chunk.cx-player.position.x,chunk.cz-player.position.z)>GRASS_UNLOAD_RADIUS){
        chunk.loading=false;chunk.queued=false;return;
      }
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
    if(placed>0&&Math.hypot(chunk.cx-player.position.x,chunk.cz-player.position.z)<=GRASS_UNLOAD_RADIUS){
      for(let type=0;type<2;type++){
        if(!buckets[type].length)continue;
        const mesh=(type===0?grassBladeA:grassBladeB).clone("grass chunk "+chunk.index+" "+type);
        mesh.isVisible=true;mesh.isPickable=false;matrices(mesh,buckets[type]);
        chunk.meshes.push(mesh);grassChunkMeshes.push(mesh);
      }
      chunk.loaded=placed;grassLoadedBlades+=placed;
    }
    chunk.loading=false;chunk.queued=false;
  }
  async function processGrassQueue(){
    if(grassStreamingBusy)return;
    grassStreamingBusy=true;
    try{
      while(true){
        const next=grassChunkStates.filter(c=>c.queued&&!c.loading&&!c.loaded&&Math.hypot(c.cx-player.position.x,c.cz-player.position.z)<=GRASS_LOAD_RADIUS)
          .sort((a,b)=>Math.hypot(a.cx-player.position.x,a.cz-player.position.z)-Math.hypot(b.cx-player.position.x,b.cz-player.position.z))[0];
        if(!next)break;
        next.queued=false;
        await buildGrassChunk(next);
      }
    }finally{grassStreamingBusy=false;}
  }
  function updateGrassVisibility(dt){
    grassVisibilityTimer-=dt;if(grassVisibilityTimer>0)return;grassVisibilityTimer=.45;
    for(const chunk of grassChunkStates){
      const distance=Math.hypot(chunk.cx-player.position.x,chunk.cz-player.position.z);
      if(distance<=GRASS_LOAD_RADIUS&&!chunk.loaded&&!chunk.loading&&!chunk.queued&&chunk.target>0)chunk.queued=true;
      if(distance>GRASS_UNLOAD_RADIUS&&chunk.loaded){
        chunk.meshes.forEach(mesh=>{mesh.dispose();const i=grassChunkMeshes.indexOf(mesh);if(i>=0)grassChunkMeshes.splice(i,1);});
        chunk.meshes=[];grassLoadedBlades-=chunk.loaded;chunk.loaded=0;
      }
    }
    processGrassQueue();
  }

  // PLAYER: grounded human character with separate body parts and a simple walk cycle.
  const player=new BABYLON.TransformNode("explorer grounded root",scene);
  const outfit=mat("explorer jacket","#4c6570",.82),pants=mat("explorer trousers","#343d43",.9),skin=mat("explorer natural skin","#bd8968",.9),shoeMat=mat("explorer boots","#292b2b",.92);
  const torso=BABYLON.MeshBuilder.CreateCapsule("explorer torso",{height:1.12,radius:.29,tessellation:8},scene);torso.parent=player;torso.position.y=1.18;torso.scaling.z=.72;torso.material=outfit;
  const pelvis=BABYLON.MeshBuilder.CreateBox("explorer pelvis",{width:.48,height:.3,depth:.27},scene);pelvis.parent=player;pelvis.position.y=.62;pelvis.material=pants;
  const head=BABYLON.MeshBuilder.CreateSphere("explorer head",{diameter:.43,segments:12},scene);head.parent=player;head.position.y=1.98;head.material=skin;
  const neck=BABYLON.MeshBuilder.CreateCylinder("explorer neck",{height:.18,diameter:.17,tessellation:8},scene);neck.parent=player;neck.position.y=1.73;neck.material=skin;
  const armL=BABYLON.MeshBuilder.CreateCapsule("explorer left arm",{height:.88,radius:.13,tessellation:7},scene),armR=BABYLON.MeshBuilder.CreateCapsule("explorer right arm",{height:.88,radius:.13,tessellation:7},scene);
  for(const a of [armL,armR]){a.parent=player;a.position.y=1.17;a.material=outfit;}armL.position.x=-.39;armR.position.x=.39;armL.rotation.z=-.12;armR.rotation.z=.12;
  const legL=BABYLON.MeshBuilder.CreateCapsule("explorer left leg",{height:.82,radius:.15,tessellation:7},scene),legR=BABYLON.MeshBuilder.CreateCapsule("explorer right leg",{height:.82,radius:.15,tessellation:7},scene);
  for(const l of [legL,legR]){l.parent=player;l.position.y=.48;l.material=pants;}legL.position.x=-.17;legR.position.x=.17;
  const bootL=BABYLON.MeshBuilder.CreateBox("explorer left boot",{width:.25,height:.16,depth:.4},scene),bootR=BABYLON.MeshBuilder.CreateBox("explorer right boot",{width:.25,height:.16,depth:.4},scene);
  for(const b of [bootL,bootR]){b.parent=player;b.position.y=.12;b.material=shoeMat;}bootL.position.x=-.17;bootR.position.x=.17;bootL.position.z=.07;bootR.position.z=.07;
  const eyeMat=mat("explorer eyes","#202528",.35);
  for(const x of [-.085,.085]){const eye=BABYLON.MeshBuilder.CreateSphere("explorer eye",{diameter:.045,segments:6},scene);eye.parent=player;eye.position.set(x,2.015,.195);eye.material=eyeMat;}
  // Opening scene: the survivor washes ashore after a shipwreck.
  const wreckWood=mat("weathered shipwreck wood","#59402d",.94),wreckDark=mat("broken ship hull","#302b27",.96);
  const wreck=BABYLON.MeshBuilder.CreateBox("shipwreck broken hull",{width:5.5,height:1.25,depth:12},scene);
  wreck.position.set(379,heightAt(379,72)+.35,72);wreck.rotation.set(.08,.42,.22);wreck.material=wreckDark;wreck.isPickable=false;
  const wreckDeck=BABYLON.MeshBuilder.CreateBox("shipwreck broken deck",{width:4.4,height:.35,depth:7.5},scene);
  wreckDeck.position.set(378,heightAt(378,72)+1.05,72);wreckDeck.rotation.set(.1,.42,.18);wreckDeck.material=wreckWood;wreckDeck.isPickable=false;
  for(let i=0;i<5;i++){
    const plank=BABYLON.MeshBuilder.CreateBox("shipwreck scattered plank "+i,{width:.28,height:.18,depth:2.2+(i%3)},scene);
    const px=372+(i%3)*4,pz=63+Math.floor(i/3)*10;
    plank.position.set(px,heightAt(px,pz)+.18,pz);plank.rotation.y=i*.73;plank.rotation.z=(i%2?.18:-.12);plank.material=wreckWood;plank.isPickable=false;
  }
  player.position.set(350,heightAt(350,60),60);camera.target=new BABYLON.Vector3(350,heightAt(350,60)+1.6,60);camera.radius=95;camera.alpha=-Math.PI/2;

  // SHOVELS: three discoverable tools placed in different island regions.
  const shovelHandleMat=mat("shovel wooden handles","#765033"),shovelMetalMat=mat("shovel steel blades","#879398",.48);
  const shovelSpots=[[-250,-125],[-18,245],[300,-115]];
  const shovelObjects=shovelSpots.map(([x,z],i)=>{
    const root=new BABYLON.TransformNode("hidden shovel "+i,scene);root.position.set(x,heightAt(x,z)+.18,z);
    const handle=BABYLON.MeshBuilder.CreateCylinder("shovel handle "+i,{height:1.45,diameter:.095,tessellation:7},scene);handle.parent=root;handle.position.y=.78;handle.material=shovelHandleMat;
    const blade=BABYLON.MeshBuilder.CreateBox("shovel blade "+i,{width:.38,height:.48,depth:.08},scene);blade.parent=root;blade.position.y=.12;blade.material=shovelMetalMat;
    return {root,x,z,taken:false};
  });
  let hasShovel=false,woodCount=0,stoneCount=0,ironCount=0,digCount=0,jumpVelocity=0,jumpHeight=0,activeBoat=null,boating=false;
  const status=document.getElementById("gameStatus");
  const showStatus=message=>{if(status)status.textContent=message;};
  const nearestShovel=()=>shovelObjects.filter(o=>!o.taken).sort((a,b)=>Math.hypot(a.x-player.position.x,a.z-player.position.z)-Math.hypot(b.x-player.position.x,b.z-player.position.z))[0];
  const questPanel=document.getElementById("questPanel");
  document.getElementById("questToggle").addEventListener("click",()=>questPanel.classList.toggle("hidden"));
  const settingsPanel=document.getElementById("settings");
  document.getElementById("settingsToggle").addEventListener("click",()=>settingsPanel.classList.toggle("hidden"));
  const dugPatches=[];
  document.getElementById("digButton").addEventListener("click",()=>{
    if(!hasShovel){showStatus("Подойди к лопате — она подберётся автоматически.");return;}
    if(jumpHeight>.15){showStatus("Нужно стоять на земле, чтобы копать.");return;}
    const x=player.position.x+Math.sin(player.rotation.y)*1.15,z=player.position.z+Math.cos(player.rotation.y)*1.15,y=heightAt(x,z)+.06;
    const hole=BABYLON.MeshBuilder.CreateCylinder("fresh dug soil "+digCount,{height:.08,diameter:1.55,tessellation:12},scene);
    hole.position.set(x,y,z);hole.material=mat("dug dark earth "+digCount,"#42382b");hole.isPickable=false;dugPatches.push(hole);
    const mound=BABYLON.MeshBuilder.CreateSphere("loose soil pile "+digCount,{diameter:1.05,segments:6},scene);
    mound.scaling.set(1,.34,.75);mound.position.set(x+1.05,y+.18,z-.35);mound.material=mat("loose earth "+digCount,"#806044");mound.isPickable=false;dugPatches.push(mound);
    digCount++;if(digCount%3===0){woodCount+=2;showStatus("Нашёл древесину! Доски: "+woodCount+" · камень: "+stoneCount+" · железо: "+ironCount);}
    else if(digCount%2===0){stoneCount++;showStatus("Нашёл камень! Доски: "+woodCount+" · камень: "+stoneCount+" · железо: "+ironCount);}
    else showStatus("Копаешь землю… Доски: "+woodCount+" · камень: "+stoneCount+" · железо: "+ironCount);
    if(dugPatches.length>24){dugPatches.splice(0,2).forEach(o=>o.dispose());}
  });
  document.getElementById("jumpButton").addEventListener("click",()=>{
    if(jumpHeight<=.02)jumpVelocity=7.2;
  });
  document.getElementById("boatButton").addEventListener("click",()=>{
    if(activeBoat){showStatus("Лодка уже построена. Подойди к ней и нажми «Сесть в лодку».");return;}
    if(woodCount<8){showStatus("Для лодки нужно 8 досок. Копай и собирай древесину.");return;}
    const x=player.position.x,z=player.position.z,r=Math.sqrt((x/430)**2+(z/350)**2);
    if(r<.88){showStatus("Подойди к берегу, чтобы построить лодку.");return;}
    woodCount-=8;const outward=Math.atan2(z,x),bx=x+Math.cos(outward)*55,bz=z+Math.sin(outward)*55;
    const root=new BABYLON.TransformNode("controllable wooden boat",scene);root.position.set(bx,1.1,bz);root.rotation.y=-outward;
    const boatMat=mat("handmade wooden boat","#765039",.72),boatTrim=mat("boat inner boards","#b28a5e",.82);
    const hull=BABYLON.MeshBuilder.CreateBox("built wooden boat hull",{width:3.2,height:.7,depth:7.4},scene);hull.parent=root;hull.material=boatMat;
    const seat=BABYLON.MeshBuilder.CreateBox("boat cross seat",{width:2.5,height:.16,depth:.35},scene);seat.parent=root;seat.position.y=.45;seat.material=boatTrim;
    const bow=BABYLON.MeshBuilder.CreateCylinder("boat bow cap",{height:.35,diameter:2.4,tessellation:8},scene);bow.parent=root;bow.position.set(0,.28,2.9);bow.rotation.x=Math.PI/2;bow.material=boatTrim;
    activeBoat=root;showStatus("Лодка построена! Нажми «Сесть в лодку», затем плыви на восток к дальнему острову.");
  });
  document.getElementById("boardBoatButton").addEventListener("click",()=>{
    if(!activeBoat){showStatus("Сначала построй лодку.");return;}
    if(!boating){
      if(Math.hypot(player.position.x-activeBoat.position.x,player.position.z-activeBoat.position.z)>68){showStatus("Подойди ближе к лодке.");return;}
      boating=true;player.setEnabled(false);
      showStatus("Ты в лодке! Управляй джойстиком и плыви к дальнему острову.");
    }else{
      const bx=activeBoat.position.x,bz=activeBoat.position.z,ground=groundAt(bx,bz);
      if(ground>0)player.position.set(bx,ground,bz);
      else{showStatus("Чтобы выйти, подплыви к берегу или к дальнему острову.");return;}
      boating=false;player.setEnabled(true);
      showStatus("Ты вышел на берег.");
    }
    document.getElementById("boardBoatButton").textContent=boating?"Выйти из лодки":"Сесть в лодку";
  });
  // A small remote island with stone and iron deposits, beyond the main coast.
  const farIsland=BABYLON.MeshBuilder.CreateDisc("distant resource island",{radius:1,tessellation:48},scene);farIsland.rotation.x=Math.PI/2;farIsland.scaling.set(92,70,1);farIsland.position.set(760,-5.6,0);farIsland.material=grass;farIsland.isPickable=false;
  const farCore=BABYLON.MeshBuilder.CreateCylinder("distant island raised ground",{height:8,diameter:145,tessellation:40},scene);farCore.position.set(760,-2,0);farCore.material=rock;farCore.isPickable=false;
  const stoneNodeMat=mat("remote stone deposit","#777b7a"),ironNodeMat=mat("iron ore deposit","#665b55",.65);
  const remoteNodes=[];
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2,x=760+Math.cos(a)*(28+(i%3)*9),z=Math.sin(a)*(24+(i%2)*12);const m=BABYLON.MeshBuilder.CreateIcoSphere("remote resource "+i,{radius:2.5+(i%3),subdivisions:1},scene);m.position.set(x,2.5,z);m.material=i%3===0?ironNodeMat:stoneNodeMat;remoteNodes.push({mesh:m,iron:i%3===0,taken:false});}
  document.getElementById("collectRemoteButton").addEventListener("click",()=>{
    if(!boating||Math.hypot(activeBoat.position.x-760,activeBoat.position.z)>105){showStatus("Доберись на лодке до дальнего острова.");return;}
    const found=remoteNodes.filter(n=>!n.taken);if(!found.length){showStatus("На этом острове всё собрано. Вернись домой.");return;}
    found.forEach(n=>{n.taken=true;n.mesh.setEnabled(false);if(n.iron)ironCount+=2;else stoneCount+=2;});
    showStatus("Ресурсы доставлены! Камень: "+stoneCount+" · железо: "+ironCount);
  });

  // Touch controls.
  const joystick=document.getElementById("joystick"),stick=document.getElementById("stick"),input={x:0,y:0,targetX:0,targetY:0};let joyPointer=null;
  function joyMove(e){e.preventDefault();e.stopPropagation();const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,max=34,len=Math.hypot(dx,dy)||1;if(len>max){dx=dx/len*max;dy=dy/len*max;}stick.style.transform="translate("+dx+"px,"+dy+"px)";input.targetX=dx/max;input.targetY=dy/max;}
  joystick.addEventListener("pointerdown",e=>{joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);joyMove(e);});
  joystick.addEventListener("pointermove",e=>{if(e.pointerId===joyPointer)joyMove(e);});
  const joyEnd=e=>{if(e.pointerId===joyPointer){joyPointer=null;input.targetX=0;input.targetY=0;stick.style.transform="";}};
  joystick.addEventListener("pointerup",joyEnd);joystick.addEventListener("pointercancel",joyEnd);
  const keys={};window.addEventListener("keydown",e=>keys[e.key.toLowerCase()]=true);window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
  scene.onBeforeRenderObservable.add(()=>{
    const dt=Math.min(engine.getDeltaTime()/1000,.04);const joyBlend=1-Math.exp(-8.5*dt);input.x+=(input.targetX*.70-input.x)*joyBlend;input.y+=(input.targetY*.70-input.y)*joyBlend;const forward=input.y*-1+(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),side=input.x+(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
    let walking=false;
    if(boating&&activeBoat){if(Math.abs(forward)+Math.abs(side)>.02){const f=new BABYLON.Vector3(-Math.cos(camera.alpha),0,-Math.sin(camera.alpha)),right=new BABYLON.Vector3(f.z,0,-f.x),move=f.scale(forward).add(right.scale(side));move.normalize();activeBoat.position.addInPlace(move.scale(24*dt));activeBoat.rotation.y=Math.atan2(move.x,move.z);}}
    else if(Math.abs(forward)+Math.abs(side)>.02){const oldX=player.position.x,oldZ=player.position.z;const f=new BABYLON.Vector3(-Math.cos(camera.alpha),0,-Math.sin(camera.alpha)),right=new BABYLON.Vector3(f.z,0,-f.x),move=f.scale(forward).add(right.scale(side));move.normalize();player.position.addInPlace(move.scale(13*dt));player.position.x=BABYLON.Scalar.Clamp(player.position.x,-410,410);player.position.z=BABYLON.Scalar.Clamp(player.position.z,-330,330);if(groundAt(player.position.x,player.position.z)<0){player.position.x=oldX;player.position.z=oldZ;}player.rotation.y=Math.atan2(move.x,move.z);walking=true;}
    const groundY=groundAt(player.position.x,player.position.z);
    if(jumpHeight>0||jumpVelocity>0){jumpHeight+=jumpVelocity*dt;jumpVelocity-=18*dt;if(jumpHeight<=0){jumpHeight=0;jumpVelocity=0;}}
    player.position.y=groundY+jumpHeight;
    const nearShovel=nearestShovel();if(!hasShovel&&nearShovel&&Math.hypot(nearShovel.x-player.position.x,nearShovel.z-player.position.z)<5){nearShovel.taken=true;nearShovel.root.setEnabled(false);hasShovel=true;showStatus("Лопата найдена автоматически! Теперь открой задания и копай.");}
    updateGrassVisibility(dt);updateVegetationVisibility(dt);
    const walkPhase=performance.now()*.009,step=walking?Math.sin(walkPhase)*.48:0;
    legL.rotation.x=step;legR.rotation.x=-step;armL.rotation.x=-step*.72;armR.rotation.x=step*.72;
    torso.position.y=1.18+(walking?Math.abs(Math.sin(walkPhase*2))*.035:0);
    const followTarget=boating&&activeBoat?activeBoat.position.add(new BABYLON.Vector3(0,2,0)):player.position.add(new BABYLON.Vector3(0,1.65,0));
    camera.target=BABYLON.Vector3.Lerp(camera.target,followTarget,Math.min(1,dt*5));
    const followHeading=boating&&activeBoat?activeBoat.rotation.y:player.rotation.y;
    const desiredAlpha=-Math.PI/2-followHeading;
    const alphaDelta=((desiredAlpha-camera.alpha+Math.PI*3)%(Math.PI*2))-Math.PI;
    camera.alpha+=alphaDelta*Math.min(1,dt*5);
    const taskText=document.getElementById("questProgress");if(taskText)taskText.textContent="Лопата: "+(hasShovel?"есть":"найди на острове")+" · Доски: "+woodCount+" · Камень: "+stoneCount+" · Железо: "+ironCount+" · "+(boating?"В лодке":"На суше");
    const t=performance.now()*.001;if(document.getElementById("wind").checked){crown.rotation.z=Math.sin(t*.7)*.012;crown2.rotation.z=Math.sin(t*.7+.4)*.016;}
    water.albedoColor.set(.055+.018*Math.sin(t*.3),.48+.045*Math.sin(t*.25),.54+.045*Math.sin(t*.2));
    waterMap.uOffset=(t*.012)%1;waterMap.vOffset=(t*.006)%1;
  });

  // WILDERNESS STORY: the explorer survived a shipwreck and starts with nothing.
  // Hide all old civilization and built infrastructure; keep terrain, vegetation, rocks, water and survival items.
  const wildernessKeep=/^(OSTROV island terrain|ocean|coastal sand|white foamy shoreline|winding river|tree |tree trunk source|tree crown source|tree crown highlight source|pine |pine trunk source|pine crown source|broadleaf |broadleaf trunk source|broadleaf canopy source|autumn |autumn trunk source|autumn canopy source|palm tree |palm leaf |banana tree |banana leaf |african acacia |african baobab |fruit tree |fruit tree trunk source|fruit tree canopy source|tropical shrub |fern leaf |boulder |warm boulder source|grass blade|grass chunk|hidden shovel|shovel handle|shovel blade|distant resource island|distant island raised ground|remote resource |explorer )/i;
  for(const mesh of scene.meshes){
    if(!wildernessKeep.test(mesh.name))mesh.setEnabled(false);
  }
  // A broken wooden ship on the beach marks the beginning of the survival story.
  const shipwreckWood=mat("shipwreck weathered timber","#594333",.96),shipwreckDark=mat("shipwreck broken dark wood","#332b25",1);
  const wreckX=397,wreckZ=0,wreckY=heightAt(wreckX,wreckZ)+.25;
  const wreckRoot=new BABYLON.TransformNode("shipwreck remains on beach",scene);
  const wreckShadowMeshes=[];
  wreckRoot.position.set(wreckX,wreckY,wreckZ);wreckRoot.rotation.y=-.35;
  const wreckHull=BABYLON.MeshBuilder.CreateBox("shipwreck broken hull",{width:5.8,height:1.1,depth:13},scene);
  wreckHull.parent=wreckRoot;wreckHull.material=shipwreckWood;wreckHull.rotation.z=-.12;wreckShadowMeshes.push(wreckHull);
  for(let i=0;i<7;i++){
    const plank=BABYLON.MeshBuilder.CreateBox("shipwreck scattered plank "+i,{width:.32+rand()*.3,height:.18,depth:3+rand()*3},scene);
    plank.parent=wreckRoot;plank.position.set((rand()-.5)*7,-.1+(rand()-.5)*.6,(rand()-.5)*14);plank.rotation.set((rand()-.5)*.2,rand()*1.2,(rand()-.5)*.6);plank.material=i%3===0?shipwreckDark:shipwreckWood;wreckShadowMeshes.push(plank);
  }
  const brokenMast=BABYLON.MeshBuilder.CreateCylinder("shipwreck fallen mast",{height:11,diameter:.35,tessellation:7},scene);
  brokenMast.parent=wreckRoot;brokenMast.position.set(1.8,1.1,-1);brokenMast.rotation.z=1.05;brokenMast.rotation.x=.28;brokenMast.material=shipwreckDark;wreckShadowMeshes.push(brokenMast);
  const survivorCrate=BABYLON.MeshBuilder.CreateBox("shipwreck washed up crate",{width:1.1,height:.9,depth:1},scene);
  survivorCrate.position.set(wreckX-5,wreckY+.45,wreckZ+5);survivorCrate.material=shipwreckWood;wreckShadowMeshes.push(survivorCrate);
  // The survivor wakes beside the wreck, not in an already-built town.
  player.position.set(375,heightAt(375,0),0);
  camera.target=new BABYLON.Vector3(375,heightAt(375,0)+1.6,0);
  camera.radius=27;

  const quality=document.getElementById("quality"),shadowToggle=document.getElementById("shadows"),stats=document.getElementById("stats");
  let shadowGenerator=null;
  function applyQuality(level){
    const s={low:{scale:1.55,hemi:.9,sun:1.0},medium:{scale:1.15,hemi:.86,sun:1.22},high:{scale:1.0,hemi:.8,sun:1.38}}[level];
    engine.setHardwareScalingLevel(s.scale);hemi.intensity=s.hemi;sun.intensity=s.sun;scene.fogDensity=level==="low"?.0011:level==="high"?.00058:.00072;cinematicPipeline.bloomEnabled=level!=="low";cinematicPipeline.bloomWeight=level==="high"?.15:.09;
    if(shadowGenerator){shadowGenerator.dispose();shadowGenerator=null;}
    if(shadowToggle.checked&&level!=="low"){shadowGenerator=new BABYLON.ShadowGenerator(level==="high"?1024:512,sun);shadowGenerator.useBlurExponentialShadowMap=true;shadowGenerator.blurKernel=level==="high"?12:6;[torso,pelvis,head,neck,armL,armR,legL,legR,bootL,bootR].forEach(part=>shadowGenerator.addShadowCaster(part));
      wreckShadowMeshes.forEach(m=>shadowGenerator.addShadowCaster(m));
      player.receiveShadows=true;}
    stats.textContent="Режим: "+({low:"Эконом",medium:"Баланс",high:"Максимум"}[level])+" · большой остров · цель 30 FPS";
  }
  quality.addEventListener("change",()=>applyQuality(quality.value));shadowToggle.addEventListener("change",()=>applyQuality(quality.value));applyQuality("medium");
  // Settings gear removed from the play HUD; quality remains on balanced mobile defaults.
  document.getElementById("closeSettings").addEventListener("click",()=>document.getElementById("settings").classList.add("hidden"));
  document.getElementById("hud").classList.remove("hidden");
  scene.executeWhenReady(()=>{document.getElementById("loading").classList.add("done");setTimeout(()=>document.getElementById("loading").remove(),600);});
  engine.runRenderLoop(()=>scene.render());window.addEventListener("resize",()=>engine.resize());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)engine.stopRenderLoop();else engine.runRenderLoop(()=>scene.render());});
})();