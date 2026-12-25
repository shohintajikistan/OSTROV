(() => {
  "use strict";
  const canvas=document.getElementById("game");
  const engine=new BABYLON.Engine(canvas,true,{preserveDrawingBuffer:false,stencil:false,powerPreference:"high-performance",adaptToDeviceRatio:true});
  engine.setHardwareScalingLevel(Math.max(1,window.devicePixelRatio>1.5?1.35:1));
  const scene=new BABYLON.Scene(engine);
  scene.clearColor=new BABYLON.Color4(.48,.75,.88,1);
  scene.skipPointerMovePicking=true;
  scene.imageProcessingConfiguration.toneMappingEnabled=true;
  scene.imageProcessingConfiguration.toneMappingType=BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
  scene.imageProcessingConfiguration.exposure=1.05;scene.imageProcessingConfiguration.contrast=1.1;
  scene.fogMode=BABYLON.Scene.FOGMODE_EXP2;scene.fogColor=new BABYLON.Color3(.62,.79,.86);scene.fogDensity=.00075;

  const camera=new BABYLON.ArcRotateCamera("camera",-Math.PI/2,1.12,115,new BABYLON.Vector3(0,5,0),scene);
  camera.lowerRadiusLimit=22;camera.upperRadiusLimit=360;camera.lowerBetaLimit=.25;camera.upperBetaLimit=1.48;
  camera.wheelPrecision=38;camera.panningSensibility=0;camera.attachControl(canvas,true);
  camera.inputs.removeByType("ArcRotateCameraKeyboardMoveInput");
  const hemi=new BABYLON.HemisphericLight("skyLight",new BABYLON.Vector3(0,1,0),scene);hemi.intensity=.82;
  const sun=new BABYLON.DirectionalLight("sun",new BABYLON.Vector3(-.55,-1,-.35),scene);sun.position=new BABYLON.Vector3(280,420,220);sun.intensity=1.25;

  const mat=(name,color,rough=1)=>{const m=new BABYLON.PBRMaterial(name,scene);m.albedoColor=BABYLON.Color3.FromHexString(color);m.roughness=rough;m.metallic=0;return m;};
  const sand=mat("pale beaches","#d8c18d"),rock=mat("mountain stone","#777d79"),roadMat=mat("asphalt roads","#343b3d"),roadLine=mat("road markings","#d7d2b8");
  const water=mat("deep sea","#167f9b",.22);water.alpha=.94;water.backFaceCulling=false;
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
  const N=174,positions=[],indices=[],colors=[],uvs=[];
  for(let iz=0;iz<=N;iz++)for(let ix=0;ix<=N;ix++){
    const x=(ix/N-.5)*WORLD,z=(iz/N-.5)*WORLD,r=Math.sqrt((x/430)**2+(z/350)**2)/coastRadius(Math.atan2(z/350,x/430));
    const y=heightAt(x,z);positions.push(x,y,z);uvs.push(ix/N*16,iz/N*16);
    let c;
    if(r>.93)c=[.70,.66,.47,1];else if(y>48)c=[.40,.42,.39,1];else if(y>28)c=[.29,.43,.27,1];else if(y>10)c=[.27,.47,.23,1];else c=[.25,.45,.21,1];
    colors.push(...c);
  }
  for(let z=0;z<N;z++)for(let x=0;x<N;x++){const a=z*(N+1)+x,b=a+1,c=a+N+1,d=c+1;indices.push(a,c,b,b,c,d);}
  const terrain=new BABYLON.Mesh("OSTROV island terrain",scene),vd=new BABYLON.VertexData();
  vd.positions=positions;vd.indices=indices;vd.colors=colors;vd.uvs=uvs;vd.normals=[];vd.applyToMesh(terrain,true);
  BABYLON.VertexData.ComputeNormals(positions,indices,vd.normals);terrain.updateVerticesData(BABYLON.VertexBuffer.NormalKind,vd.normals);
  const terrainMat=new BABYLON.PBRMaterial("island terrain material",scene);terrainMat.albedoColor=new BABYLON.Color3(1,1,1);terrainMat.roughness=1;terrainMat.vertexColor=true;terrain.material=terrainMat;terrain.isPickable=false;
  const sea=BABYLON.MeshBuilder.CreateGround("ocean",{width:2400,height:2400,subdivisions:1},scene);sea.position.y=-6;sea.material=water;sea.isPickable=false;
  // Sandy shoreline belt, kept as a simple low-cost ring.
  const beach=BABYLON.MeshBuilder.CreateDisc("coastal sand",{radius:1,tessellation:180},scene);beach.rotation.x=Math.PI/2;beach.scaling.set(442,360,1);beach.position.y=2.2;beach.material=sand;beach.isPickable=false;

  // Shared thin-instance helpers.
  const matrices=(mesh,items)=>{if(!items.length)return;const data=new Float32Array(items.length*16);items.forEach((m,i)=>m.copyToArray(data,i*16));mesh.thinInstanceSetBuffer("matrix",data,16,true);mesh.thinInstanceRefreshBoundingInfo(true);};
  const compose=(x,y,z,sx,sy,sz,rot=0)=>BABYLON.Matrix.Compose(new BABYLON.Vector3(sx,sy,sz),BABYLON.Quaternion.RotationYawPitchRoll(rot,0,0),new BABYLON.Vector3(x,y,z));
  const composeTilt=(x,y,z,sx,sy,sz,yaw,pitch)=>BABYLON.Matrix.Compose(new BABYLON.Vector3(sx,sy,sz),BABYLON.Quaternion.RotationYawPitchRoll(yaw,pitch,0),new BABYLON.Vector3(x,y,z));
  function sharedBox(name,w,h,d,material){const m=BABYLON.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);m.material=material;m.position.y=-1000;m.isVisible=false;m.isPickable=false;return m;}
  // Roads: main loop and district links, each road segment is a thin instance.
  const roadSource=sharedBox("road segment source",1,.18,1,roadMat),roadItems=[];
  function road(x1,z1,x2,z2,width=12){
    const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),angle=Math.atan2(dx,dz),mx=(x1+x2)/2,mz=(z1+z2)/2;
    roadItems.push(compose(mx,heightAt(mx,mz)+.35,mz,width,.18,len,angle));
  }
  const mainRoad=[[-360,-30],[-260,-80],[-140,-95],[0,-80],[130,-110],[265,-70],[350,5],[280,120],[145,175],[0,195],[-150,155],[-280,90],[-360,-30]];
  for(let i=0;i<mainRoad.length-1;i++)road(...mainRoad[i],...mainRoad[i+1],15);
  const links=[[[-180,-40],[-170,-180]],[[0,-80],[0,-250]],[[130,-110],[210,-230]],[[265,-70],[350,-150]],[[-150,155],[-230,250]],[[145,175],[210,285]],[[-280,90],[-360,190]],[[0,195],[0,310]]];
  for(const path of links)road(...path[0],...path[1],10);
  matrices(roadSource,roadItems);roadSource.isVisible=true;

  // Detailed residential districts: varied plaster houses, pitched roofs, windows, doors and porches.
  const bodySource=sharedBox("building body source",1,1,1,houseA),body2=sharedBox("building body cream source",1,1,1,houseB),body3=sharedBox("building body blue source",1,1,1,houseC);
  const roofSource=sharedBox("flat roof source",1,.32,1,roof),roofDark=sharedBox("flat roof dark source",1,.32,1,roof2);
  const windowSource=sharedBox("window glass source",1,1,1,mat("window glass","#263b43",.25));
  const doorSource=sharedBox("wooden door source",1,1,1,mat("door wood","#65432e"));
  const trimSource=sharedBox("window trim source",1,1,1,mat("window frames","#e4d8bd"));
  const porchSource=sharedBox("porch awning source",1,1,1,mat("porch awning","#777b70"));
  const chimneySource=sharedBox("chimney source",1,1,1,mat("chimney brick","#875b4c"));
  const pitchedRoofA=sharedBox("pitched roof left source",1,1,1,roof),pitchedRoofB=sharedBox("pitched roof right source",1,1,1,roof2);
  const bodies=[[],[],[]],roofs=[[],[]],windows=[],doors=[],trims=[],porches=[],chimneys=[],slopesA=[],slopesB=[],cornerPosts=[],steps=[],gutters=[],roofDetails=[];
  let seed=49217;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  function addHouse(x,z,scale=1,style=0,rot=0,kind=0){
    const y=heightAt(x,z),w=(8+rand()*5)*scale,d=(8+rand()*5)*scale,h=(5+rand()*4)*scale;
    bodies[style].push(compose(x,y+h/2,z,w,h,d,rot));
    const pitched=kind!==1;
    if(pitched){
      slopesA.push(composeTilt(x,y+h+.34*scale,z-d*.19,w*1.12,.34*scale,d*.62,rot,-.55));
      slopesB.push(composeTilt(x,y+h+.34*scale,z+d*.19,w*1.12,.34*scale,d*.62,rot,.55));
    }else roofs[style===2?1:0].push(compose(x,y+h+.18*scale,z,w*1.08,.32*scale,d*1.08,rot));
    // Front facade: paired dark windows, pale surrounds and a timber entrance.
    for(const wx of [-w*.25,w*.25]){
      const p=BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(wx,y+h*.62,z+d*.505),BABYLON.Matrix.Compose(new BABYLON.Vector3(1,1,1),BABYLON.Quaternion.RotationYawPitchRoll(rot,0,0),new BABYLON.Vector3(x,0,z)));
      windows.push(compose(p.x,p.y,p.z,.95*scale,1.15*scale,.16*scale,rot));
      trims.push(compose(p.x,p.y,p.z+.035,.1*scale,1.38*scale,.22*scale,rot));
      trims.push(compose(p.x,p.y+ .64*scale,p.z+.035,1.12*scale,.1*scale,.22*scale,rot));
    }
    const dp=BABYLON.Vector3.TransformCoordinates(new BABYLON.Vector3(0,y+.95*scale,z+d*.52),BABYLON.Matrix.Compose(new BABYLON.Vector3(1,1,1),BABYLON.Quaternion.RotationYawPitchRoll(rot,0,0),new BABYLON.Vector3(x,0,z)));
    doors.push(compose(dp.x,dp.y,dp.z,.85*scale,1.9*scale,.18*scale,rot));
    porches.push(compose(x,y+.18*scale,z+d*.66,2.5*scale,.22*scale,1.8*scale,rot));
    // Architectural finishing: corner pilasters, entrance steps, rain gutter and roof ridge.
    for(const cx of [-1,1]){
      const wx=x+Math.cos(rot)*cx*w*.49+Math.sin(rot)*d*.51;
      const wz=z-Math.sin(rot)*cx*w*.49+Math.cos(rot)*d*.51;
      cornerPosts.push(compose(wx,y+h*.5,wz,.22*scale,h*1.02,.24*scale,rot));
    }
    steps.push(compose(x,y+.16*scale,z+d*.73,1.8*scale,.28*scale,.75*scale,rot));
    gutters.push(compose(x,y+h+.08*scale,z+d*.51,w*1.08,.16*scale,.2*scale,rot));
    if(pitched)roofDetails.push(compose(x,y+h+.72*scale,z, w*1.12,.16*scale,.2*scale,rot));

    if(rand()>.42)chimneys.push(compose(x+w*.28,y+h+.9*scale,z-d*.22,.8*scale,2*scale,.8*scale,rot));
  }
  // Dense town: tighter plots and a mix of one- and two-storey buildings.
  for(let gx=0;gx<9;gx++)for(let gz=0;gz<8;gz++){
    const x=58+gx*17+(gz%2)*3,z=-62+gz*17;
    if(Math.hypot(x/430,z/350)<.85)addHouse(x,z,.88+rand()*.32,Math.floor(rand()*3),rand()*Math.PI,rand()>.78?1:0);
  }
  // Named-feeling outskirts: farm villages, coastal settlement and hillside homes.
  const villages=[[-245,-110,7],[-250,170,8],[250,220,7],[330,-155,6],[-30,290,6],[-335,10,5]];
  for(const [cx,cz,count] of villages)for(let i=0;i<count;i++){
    const a=rand()*Math.PI*2,r=10+rand()*31,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
    if(Math.hypot(x/430,z/350)<.88)addHouse(x,z,.9+rand()*.5,Math.floor(rand()*3),rand()*Math.PI,rand()>.25?0:1);
  }
  matrices(bodySource,bodies[0]);matrices(body2,bodies[1]);matrices(body3,bodies[2]);matrices(roofSource,roofs[0]);matrices(roofDark,roofs[1]);
  matrices(windowSource,windows);matrices(doorSource,doors);matrices(trimSource,trims);matrices(porchSource,porches);matrices(chimneySource,chimneys);matrices(pitchedRoofA,slopesA);matrices(pitchedRoofB,slopesB);
  const cornerSource=sharedBox("architectural corner trim source",1,1,1,trimSource.material);
  const stepSource=sharedBox("entrance step source",1,1,1,concrete);
  const gutterSource=sharedBox("rain gutter source",1,1,1,metal);
  const ridgeSource=sharedBox("roof ridge cap source",1,1,1,roof2);
  matrices(cornerSource,cornerPosts);matrices(stepSource,steps);matrices(gutterSource,gutters);matrices(ridgeSource,roofDetails);

  [bodySource,body2,body3,roofSource,roofDark,windowSource,doorSource,trimSource,porchSource,chimneySource,pitchedRoofA,pitchedRoofB,cornerSource,stepSource,gutterSource,ridgeSource].forEach(m=>m.isVisible=true);

  // Sidewalks, painted lane dashes and street lights around the town.
  const sidewalkSource=sharedBox("sidewalk source",1,.24,1,mat("sidewalk concrete","#aaa99b"));
  const dashSource=sharedBox("road marking source",1,.035,1,roadLine);
  const lampPole=BABYLON.MeshBuilder.CreateCylinder("street lamp pole source",{height:1,diameter:.16,tessellation:6},scene);lampPole.material=metal;lampPole.position.y=-1000;lampPole.isVisible=false;
  const lampHead=sharedBox("street lamp head source",1,1,1,mat("lamp housing","#343a3c"));
  const sidewalks=[],dashes=[],lamps=[];
  for(let i=0;i<mainRoad.length-1;i++){
    const [x1,z1]=mainRoad[i],[x2,z2]=mainRoad[i+1],dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),ang=Math.atan2(dx,dz),mx=(x1+x2)/2,mz=(z1+z2)/2;
    sidewalks.push(compose(mx+Math.cos(ang)*9,heightAt(mx,mz)+.48,mz-Math.sin(ang)*9,3,.24,len,ang));
    sidewalks.push(compose(mx-Math.cos(ang)*9,heightAt(mx,mz)+.48,mz+Math.sin(ang)*9,3,.24,len,ang));
    for(let t=0;t<len;t+=34){const q=t/len,px=x1+dx*q,pz=z1+dz*q;dashes.push(compose(px,heightAt(px,pz)+.52,pz, .35,.035,5,ang));}
  }
  for(let i=0;i<32;i++){
    const x=55+(i%8)*24,z=-75+Math.floor(i/8)*42,y=heightAt(x,z);
    lamps.push(compose(x+11,y+5,z, .16,10,.16)); 
  }
  matrices(sidewalkSource,sidewalks);matrices(dashSource,dashes);matrices(lampPole,lamps);
  const lampHeads=lamps.map((m,i)=>{const x=55+(i%8)*24+11,z=-75+Math.floor(i/8)*42;return compose(x,heightAt(x,z)+10,z,1.1,.35,.6);});
  matrices(lampHead,lampHeads);
  [sidewalkSource,dashSource,lampPole,lampHead].forEach(m=>m.isVisible=true);
  // Industrial zone with warehouses and tanks.
  const warehouse=sharedBox("warehouse source",1,1,1,metal),warehouseItems=[];
  for(let i=0;i<8;i++){const x=-265+(i%4)*24,z=-15+Math.floor(i/4)*28,y=heightAt(x,z);warehouseItems.push(compose(x,y+5,z,19,10,22,(i%2)*.08));}
  matrices(warehouse,warehouseItems);warehouse.isVisible=true;
  const tankMat=mat("fuel tank","#a7aaa2"),tank=BABYLON.MeshBuilder.CreateCylinder("tank source",{height:1,diameter:1,tessellation:12},scene);tank.material=tankMat;tank.isVisible=false;
  const tankItems=[];for(let i=0;i<5;i++)tankItems.push(compose(-315+i*12,heightAt(-315+i*12,55)+5,55,6,10,6));matrices(tank,tankItems);tank.isVisible=true;

  // Airfield on the southern plain: runway, taxiway and hangars.
  function flatRect(name,x,z,w,d,y,material){const m=BABYLON.MeshBuilder.CreateGround(name,{width:w,height:d,subdivisions:1},scene);m.position.set(x,y,z);m.material=material;m.isPickable=false;return m;}
  flatRect("airport runway",110,285,230,24,heightAt(110,285)+.55,roadMat);
  flatRect("airport taxiway",110,263,100,8,heightAt(110,263)+.58,concrete);
  const hangar=sharedBox("airport hangar source",1,1,1,metal),hangars=[];
  for(let i=0;i<3;i++)hangars.push(compose(35+i*38,heightAt(35+i*38,245)+6,245,28,12,24,0));
  matrices(hangar,hangars);hangar.isVisible=true;
  const terminal=sharedBox("airport terminal source",1,1,1,houseB);matrices(terminal,[compose(150,heightAt(150,245)+5,245,42,10,20)]);terminal.isVisible=true;

  // Military compound in the west: barracks, watchtowers and perimeter.
  const baseBody=sharedBox("military barracks source",1,1,1,concrete),baseItems=[];
  for(let i=0;i<5;i++)baseItems.push(compose(-340+i*17,heightAt(-340+i*17,-210)+3,-210,13,6,10));
  matrices(baseBody,baseItems);baseBody.isVisible=true;
  const tower=BABYLON.MeshBuilder.CreateCylinder("watchtower source",{height:1,diameter:1,tessellation:8},scene);tower.material=metal;tower.isVisible=false;
  const towers=[];for(const [x,z] of [[-385,-250],[-285,-250],[-385,-165],[-285,-165]])towers.push(compose(x,heightAt(x,z)+7,z,3,14,3));matrices(tower,towers);tower.isVisible=true;

  // Port on the eastern coast.
  flatRect("port apron",365,45,80,55,heightAt(365,45)+.4,concrete);
  const pier=sharedBox("port pier source",1,1,1,concrete);matrices(pier,[compose(405,heightAt(405,45)+1,45,45,2,12),compose(425,heightAt(425,45)+1,68,12,2,35)]);pier.isVisible=true;
  const crane=BABYLON.MeshBuilder.CreateBox("port crane source",{width:1,height:1,depth:1},scene);crane.material=metal;crane.isVisible=false;
  matrices(crane,[compose(370,heightAt(370,35)+12,35,3,24,3),compose(370,heightAt(370,35)+23,43,24,2,3),compose(380,heightAt(380,35)+12,43,2,22,2)]);crane.isVisible=true;

  // River surface follows the winding valley, with three road bridges.
  const riverLeft=[],riverRight=[];
  for(let i=0;i<riverPath.length;i++){
    const p=riverPath[i],a=riverPath[Math.max(0,i-1)],b=riverPath[Math.min(riverPath.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,nx=-dz/len,nz=dx/len;
    const y=heightAt(p[0],p[1])+.18;
    riverLeft.push(new BABYLON.Vector3(p[0]+nx*5.5,y,p[1]+nz*5.5));
    riverRight.push(new BABYLON.Vector3(p[0]-nx*5.5,y,p[1]-nz*5.5));
  }
  const river=BABYLON.MeshBuilder.CreateRibbon("winding river",{
    pathArray:[riverLeft,riverRight],sideOrientation:BABYLON.Mesh.DOUBLESIDE,closeArray:false,closePath:false
  },scene);
  river.material=water;river.isPickable=false;
  const bridgeMat=mat("bridge stone and asphalt","#666d70"),bridgeRail=mat("bridge railings","#9a9d96");
  for(const [x,z,angle] of [[-145,-145,.42],[-80,8,.45],[0,155,.42]]){
    const deck=BABYLON.MeshBuilder.CreateBox("river bridge deck",{width:24,height:1.1,depth:15},scene);
    deck.position.set(x,heightAt(x,z)+1.0,z);deck.rotation.y=angle;deck.material=bridgeMat;deck.isPickable=false;
    for(const side of [-1,1]){
      const rail=BABYLON.MeshBuilder.CreateBox("bridge guard rail",{width:24,height:1.1,depth:.35},scene);
      rail.position.set(x+Math.cos(angle)*side*7.2,heightAt(x,z)+2.0,z-Math.sin(angle)*side*7.2);
      rail.rotation.y=angle;rail.material=bridgeRail;rail.isPickable=false;
    }
  }

  // SCHOOL DISTRICT: recognizable campus, sports field, gym and classroom wings.
  const schoolMat=mat("school warm concrete","#c6b99d"),schoolRoof=mat("school roof red","#78483d");
  const schoolMain=BABYLON.MeshBuilder.CreateBox("school main building",{width:48,height:10,depth:18},scene);
  schoolMain.position.set(-55,heightAt(-55,-5)+5,-5);schoolMain.material=schoolMat;
  const schoolWing=BABYLON.MeshBuilder.CreateBox("school classroom wing",{width:20,height:7,depth:15},scene);
  schoolWing.position.set(-91,heightAt(-91,-5)+3.5,-5);schoolWing.material=houseB;
  const schoolTop=BABYLON.MeshBuilder.CreateBox("school roof",{width:50,height:1.2,depth:20},scene);
  schoolTop.position.set(-55,heightAt(-55,-5)+10.6,-5);schoolTop.material=schoolRoof;
  const gym=BABYLON.MeshBuilder.CreateBox("school gymnasium",{width:27,height:8,depth:19},scene);
  gym.position.set(-88,heightAt(-88,-42)+4,-42);gym.material=metal;
  const field=flatRect("school football field",-54,-57,48,27,heightAt(-54,-57)+.42,forest);
  const fieldLine=mat("football field lines","#e6e1c8");
  for(const [x,z,w,d] of [[-54,-70,46,.25],[-54,-44,46,.25],[-77,-57,.25,26],[-31,-57,.25,26]]){
    const line=flatRect("field marking",x,z,w,d,heightAt(x,z)+.52,fieldLine);
  }
  const schoolWindow=sharedBox("school window source",1,1,1,windowSource.material),schoolWindows=[];
  for(let row=0;row<2;row++)for(let i=0;i<8;i++)schoolWindows.push(compose(-75+i*5.5,heightAt(-75+i*5.5,-14)+5.5+row*2.5,-14,2.2,1.6,.25));
  matrices(schoolWindow,schoolWindows);schoolWindow.isVisible=true;

  // POWER STATION: transformer yard, substations and twin cooling towers.
  const plantPad=flatRect("power station concrete yard",-245,-215,95,72,heightAt(-245,-215)+.42,concrete);
  const plantBuilding=BABYLON.MeshBuilder.CreateBox("power station turbine hall",{width:48,height:15,depth:28},scene);
  plantBuilding.position.set(-245,heightAt(-245,-215)+7.5,-215);plantBuilding.material=metal;
  const coolingMat=mat("cooling tower concrete","#b6b6aa");
  for(const [x,z] of [[-275,-205],[-215,-205]]){
    const tower=BABYLON.MeshBuilder.CreateCylinder("power station cooling tower",{height:24,diameterTop:17,diameterBottom:25,tessellation:16},scene);
    tower.position.set(x,heightAt(x,z)+12,z);tower.material=coolingMat;
    const rim=BABYLON.MeshBuilder.CreateCylinder("cooling tower rim",{height:1,diameter:18,tessellation:16},scene);
    rim.position.set(x,heightAt(x,z)+23.7,z);rim.material=concrete;
  }
  const substationMat=mat("substation steel","#64777c");
  for(let i=0;i<5;i++){
    const p=BABYLON.MeshBuilder.CreateBox("substation transformer",{width:5,height:4,depth:5},scene);
    p.position.set(-278+i*13,heightAt(-278+i*13,-245)+2,-245);p.material=substationMat;
  }
  // Taller city blocks distinguish the central urban core from the villages.
  const apartmentMat=mat("city apartment facade","#a9aaa2");
  for(let i=0;i<6;i++){
    const x=95+(i%3)*27,z=-28+Math.floor(i/3)*34,y=heightAt(x,z);
    const block=BABYLON.MeshBuilder.CreateBox("urban apartment block",{width:17,height:18+(i%2)*5,depth:15},scene);
    block.position.set(x,y+9+(i%2)*2.5,z);block.material=apartmentMat;
    for(let f=0;f<4;f++)for(let w=0;w<3;w++){
      const win=BABYLON.MeshBuilder.CreateBox("apartment window",{width:2,height:1.6,depth:.16},scene);
      win.position.set(x-5+w*5,y+3+f*4,z+7.6);win.material=windowSource.material;
    }
  }

  // Forests around the hills; one shared tree set with thin instances.
  const trunk=BABYLON.MeshBuilder.CreateCylinder("tree trunk source",{height:5,diameterTop:.25,diameterBottom:.55,tessellation:6},scene);trunk.material=trunkMat;trunk.isVisible=false;
  const crown=BABYLON.MeshBuilder.CreateSphere("tree crown source",{diameter:5,segments:5},scene);crown.material=forest;crown.isVisible=false;
  const crown2=BABYLON.MeshBuilder.CreateSphere("tree crown highlight source",{diameter:3.2,segments:5},scene);crown2.material=grass;crown2.isVisible=false;
  const trunkM=[],crownM=[],crown2M=[];
  for(let i=0;i<1550;i++){
    const x=(rand()-.5)*820,z=(rand()-.5)*680,r=Math.sqrt((x/430)**2+(z/350)**2)/coastRadius(Math.atan2(z/350,x/430));
    if(r>.91||r<.40|| (x>40&&x<245&&z>-145&&z<30))continue;
    const y=heightAt(x,z);if(y<1||y>57)continue;
    const s=.65+rand()*.65,rot=rand()*Math.PI*2;
    trunkM.push(compose(x,y+2.4*s,z,s,s,s,rot));
    crownM.push(compose(x,y+5*s,z,s,s,s,rot));
    crown2M.push(compose(x+.4*s,y+6*s,z,s*.7,s*.7,s*.7,rot+.4));
  }
  matrices(trunk,trunkM);matrices(crown,crownM);matrices(crown2,crown2M);trunk.isVisible=true;crown.isVisible=true;crown2.isVisible=true;

  // Additional tree species: taller pines, wide-canopy deciduous trees and golden autumn trees.
  const pineMat=mat("deep pine needles","#31583b"),autumnMat=mat("golden autumn leaves","#a88a43"),leafMat=mat("fresh broadleaf canopy","#477747");
  const pineTrunk=BABYLON.MeshBuilder.CreateCylinder("pine trunk source",{height:5,diameterTop:.25,diameterBottom:.55,tessellation:6},scene),pineCrown=BABYLON.MeshBuilder.CreateCylinder("pine crown source",{height:8,diameterTop:.12,diameterBottom:5.2,tessellation:7},scene);
  pineTrunk.material=trunkMat;pineCrown.material=pineMat;pineTrunk.isVisible=false;pineCrown.isVisible=false;
  const broadTrunk=BABYLON.MeshBuilder.CreateCylinder("broadleaf trunk source",{height:5,diameterTop:.25,diameterBottom:.55,tessellation:6},scene),broadCrown=BABYLON.MeshBuilder.CreateSphere("broadleaf canopy source",{diameter:6.8,segments:6},scene);
  broadTrunk.material=trunkMat;broadCrown.material=leafMat;broadTrunk.isVisible=false;broadCrown.isVisible=false;
  const autumnTrunk=BABYLON.MeshBuilder.CreateCylinder("autumn trunk source",{height:5,diameterTop:.25,diameterBottom:.55,tessellation:6},scene),autumnCrown=BABYLON.MeshBuilder.CreateSphere("autumn canopy source",{diameter:7.2,segments:6},scene);
  autumnTrunk.material=trunkMat;autumnCrown.material=autumnMat;autumnTrunk.isVisible=false;autumnCrown.isVisible=false;
  const pineTrunks=[],pineCrowns=[],broadTrunks=[],broadCrowns=[],autumnTrunks=[],autumnCrowns=[];
  function treeSite(){
    for(let attempt=0;attempt<40;attempt++){
      const x=(rand()-.5)*820,z=(rand()-.5)*680,r=Math.sqrt((x/430)**2+(z/350)**2)/coastRadius(Math.atan2(z/350,x/430));
      if(r<.48||r>.88||(x>38&&x<245&&z>-150&&z<35)||(x<-300&&z<-165)||riverDistance(x,z)<16)continue;
      const y=heightAt(x,z);if(y<3||y>55)continue;
      let roadNear=false;for(let q=0;q<mainRoad.length-1;q++)if(segmentDistance(x,z,mainRoad[q],mainRoad[q+1])<14){roadNear=true;break;}
      if(!roadNear)return [x,z,y];
    }return null;
  }
  for(let i=0;i<520;i++){
    const site=treeSite();if(!site)continue;const [x,z,y]=site,s=1.05+rand()*.8,rot=rand()*Math.PI*2;
    if(i%3===0){
      pineTrunks.push(compose(x,y+2.8*s,z,s*.72,s*1.15,s*.72,rot));
      pineCrowns.push(compose(x,y+6.8*s,z,s,s,s,rot));
    }else if(i%3===1){
      broadTrunks.push(compose(x,y+2.8*s,z,s*.75,s*1.15,s*.75,rot));
      broadCrowns.push(compose(x,y+6.0*s,z,s*1.25,s*1.1,s*1.25,rot));
    }else{
      autumnTrunks.push(compose(x,y+2.8*s,z,s*.75,s*1.15,s*.75,rot));
      autumnCrowns.push(compose(x,y+6.0*s,z,s*1.3,s*1.12,s*1.3,rot));
    }
  }
  matrices(pineTrunk,pineTrunks);matrices(pineCrown,pineCrowns);matrices(broadTrunk,broadTrunks);matrices(broadCrown,broadCrowns);matrices(autumnTrunk,autumnTrunks);matrices(autumnCrown,autumnCrowns);
  [pineTrunk,pineCrown,broadTrunk,broadCrown,autumnTrunk,autumnCrown].forEach(mesh=>mesh.isVisible=true);

  // EXTRA WORLD DETAIL PASS: street furniture, parked vehicles, gardens, fences and natural rock formations.
  // Repeated props use thin instances so the richer scene stays practical on Android.
  const detailWood=mat("weathered timber details","#76563b"), fencePaint=mat("fence sun-faded paint","#b9ad91");
  const signBlue=mat("road sign blue","#315d70"), signWhite=mat("road sign lettering","#e5e4d8");
  const carPaintA=mat("parked car deep blue","#304c5d",.38), carPaintB=mat("parked car ivory","#c7c2b2",.42);
  const carGlass=mat("vehicle glass","#243941",.2), rubber=mat("vehicle rubber","#202426",.95);
  const stoneA=mat("natural boulder granite","#777b75"), stoneB=mat("natural boulder warm stone","#968d79");
  const binMat=mat("street litter bins","#4d6259"), benchMat=mat("park benches","#806548");
  const fencePost=sharedBox("fence post source",1,1,1,detailWood);
  const fenceRail=sharedBox("fence rail source",1,1,1,fencePaint);
  const fencePosts=[],fenceRails=[];
  // Small fenced yards around selected homes, with gate openings facing the street.
  for(let i=0;i<Math.min(34,bodySource.thinInstanceCount||34);i++){
    const x=42+(i%7)*23+(i%3)*2,z=-92+Math.floor(i/7)*25;
    if(Math.hypot(x/430,z/350)>.84)continue;
    const y=heightAt(x,z)+.75,halfW=6.2,halfD=5.4;
    for(const side of [-1,1]){
      for(let k=0;k<5;k++){
        const px=x+side*halfW,pz=z-halfD+k*(halfD*2/4);
        fencePosts.push(compose(px,y+.7,pz,.22,1.4,.22,0));
      }
      fenceRails.push(compose(x+side*halfW,y+.42,z, .18,.16,halfD*2,0));
      fenceRails.push(compose(x+side*halfW,y+1.0,z, .18,.16,halfD*2,0));
    }
    // Back fence and short front sections leave a visible gate.
    for(const k of [-1,1]){
      fencePosts.push(compose(x+k*halfW,y+.7,z+halfD,.22,1.4,.22,0));
      fencePosts.push(compose(x+k*halfW*.58,y+.7,z-halfD,.22,1.4,.22,0));
      fenceRails.push(compose(x+k*halfW*.79,y+.42,z-halfD,halfW*.42,.16,.18,0));
      fenceRails.push(compose(x+k*halfW*.79,y+1.0,z-halfD,halfW*.42,.16,.18,0));
    }
    fenceRails.push(compose(x,y+.42,z+halfD,halfW*2,.16,.18,0));
    fenceRails.push(compose(x,y+1.0,z+halfD,halfW*2,.16,.18,0));
  }
  matrices(fencePost,fencePosts);matrices(fenceRail,fenceRails);fencePost.isVisible=true;fenceRail.isVisible=true;

  // Low-detail but recognizable parked cars: body, cabin, glass and four rubber wheels.
  const carBody=sharedBox("parked car body source",1,1,1,carPaintA);
  const carCabin=sharedBox("parked car cabin source",1,1,1,carGlass);
  const carWheel=sharedBox("parked car wheel source",1,1,1,rubber);
  const carBodies=[],carCabins=[],carWheels=[];
  const parkingSpots=[[-18,-83,0],[18,-83,0],[82,-128,Math.PI/2],[112,-128,Math.PI/2],
    [172,-65,Math.PI/2],[202,-65,Math.PI/2],[-188,-92,Math.PI/2],[-218,-92,Math.PI/2],
    [130,214,0],[164,214,0],[-65,-18,Math.PI/2],[-95,-18,Math.PI/2]];
  parkingSpots.forEach(([x,z,rot],i)=>{
    const y=heightAt(x,z)+1.05,paint=i%2?carPaintB:carPaintA;
    carBodies.push(compose(x,y,z,2.15,1.0,4.15,rot));
    carCabins.push(compose(x,y+.78,z-.12,1.78,.82,2.15,rot));
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const px=x+Math.cos(rot)*sx*1.12+Math.sin(rot)*sz*1.38;
      const pz=z-Math.sin(rot)*sx*1.12+Math.cos(rot)*sz*1.38;
      carWheels.push(compose(px,y-.42,pz,.38,.82,.82,rot));
    }
  });
  matrices(carBody,carBodies);matrices(carCabin,carCabins);matrices(carWheel,carWheels);
  carBody.isVisible=true;carCabin.isVisible=true;carWheel.isVisible=true;

  // Roadside signs, village direction boards and bus-stop shelters.
  const signPole=sharedBox("road sign pole source",1,1,1,metal);
  const signBoard=sharedBox("road sign board source",1,1,1,signBlue);
  const signFace=sharedBox("road sign face source",1,1,1,signWhite);
  const signPoles=[],signBoards=[],signFaces=[];
  const signLocations=[[-170,-178,0],[0,-245,0],[210,-230,.2],[350,-150,.4],[-230,250,-.3],[210,285,.2],[-360,190,-.2],[0,310,0]];
  signLocations.forEach(([x,z,a])=>{
    const y=heightAt(x,z);
    signPoles.push(compose(x,y+2.1,z,.16,4.2,.16,a));
    signBoards.push(compose(x,y+3.45,z,2.7,1.05,.2,a));
    signFaces.push(compose(x,y+3.45,z+.12,2.35,.72,.05,a));
  });
  matrices(signPole,signPoles);matrices(signBoard,signBoards);matrices(signFace,signFaces);
  signPole.isVisible=true;signBoard.isVisible=true;signFace.isVisible=true;

  const shelterRoof=sharedBox("bus shelter roof source",1,1,1,metal);
  const shelterPost=sharedBox("bus shelter support source",1,1,1,metal);
  const shelterBench=sharedBox("bus shelter bench source",1,1,1,benchMat);
  const shelterRoofs=[],shelterPosts=[],shelterBenches=[];
  [[-170,-178],[0,-245],[210,-230],[350,-150]].forEach(([x,z])=>{
    const y=heightAt(x,z);
    shelterRoofs.push(compose(x,y+3.2,z,5.8,.25,2.4,0));
    for(const sx of [-2.5,2.5])shelterPosts.push(compose(x+sx,y+1.5,z, .16,3,.16,0));
    shelterBenches.push(compose(x,y+0.85,z+.65,3.2,.35,.75,0));
  });
  matrices(shelterRoof,shelterRoofs);matrices(shelterPost,shelterPosts);matrices(shelterBench,shelterBenches);
  shelterRoof.isVisible=true;shelterPost.isVisible=true;shelterBench.isVisible=true;

  // Park benches and public bins in the central square and near the school.
  const benchSeat=sharedBox("park bench seat source",1,1,1,benchMat);
  const benchLeg=sharedBox("park bench leg source",1,1,1,detailWood);
  const binSource=sharedBox("street bin source",1,1,1,binMat);
  const benchSeats=[],benchLegs=[],bins=[];
  [[42,-40],[42,-12],[22,-12],[22,-40],[-40,-75],[-28,-75],[-54,-34]].forEach(([x,z])=>{
    const y=heightAt(x,z);
    benchSeats.push(compose(x,y+.8,z,3.2,.28,.85,0));
    for(const sx of [-1,1])benchLegs.push(compose(x+sx*1.15,y+.4,z,.18,.8,.65,0));
  });
  [[28,-28],[56,-28],[8,-68],[-76,-28],[90,-80]].forEach(([x,z])=>bins.push(compose(x,heightAt(x,z)+.65,z,.75,1.3,.75,0)));
  matrices(benchSeat,benchSeats);matrices(benchLeg,benchLegs);matrices(binSource,bins);
  benchSeat.isVisible=true;benchLeg.isVisible=true;binSource.isVisible=true;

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

  // Garden rows and fruit trees make village plots feel inhabited.
  const cropMat=mat("garden crop green","#52733e"),cropSource=sharedBox("garden crop row source",1,1,1,cropMat);
  const cropRows=[],fruitTrunk=sharedBox("fruit tree trunk source",1,1,1,trunkMat),fruitCanopy=BABYLON.MeshBuilder.CreateSphere("fruit tree canopy source",{diameter:3.4,segments:5},scene);
  fruitCanopy.material=grass;fruitCanopy.isVisible=false;
  const fruitTrunks=[],fruitCrowns=[];
  for(let i=0;i<20;i++){
    const x=-255+(i%5)*12,z=-120+Math.floor(i/5)*13,y=heightAt(x,z);
    for(let row=0;row<3;row++)cropRows.push(compose(x+row*1.2,y+.25,z, .22,.5,8,0));
    if(i%2===0){fruitTrunks.push(compose(x+4,y+1.5,z+4,.45,3,.45,0));fruitCrowns.push(compose(x+4,y+3.5,z+4,1.3,1.3,1.3,0));}
  }
  matrices(cropSource,cropRows);matrices(fruitTrunk,fruitTrunks);matrices(fruitCanopy,fruitCrowns);
  cropSource.isVisible=true;fruitTrunk.isVisible=true;fruitCanopy.isVisible=true;

  // ISLAND MEADOW: 300,000 individual grass blades, split into local chunks.
  // Only nearby chunks render, keeping the mobile GPU workload controlled.
  const grassBladeMat=mat("sunlit meadow grass","#789653",.96),grassBladeMat2=mat("deep grass blades","#4f713d",.98);
  function makeBlade(name,material){
    const mesh=new BABYLON.Mesh(name,scene),p=[-.075,0,0,.075,0,0,-.035,.52,0,.035,.52,0,0,.82,.025],ix=[0,2,1,1,2,3,2,4,3];
    const vd=new BABYLON.VertexData();vd.positions=p;vd.indices=ix;vd.normals=[];BABYLON.VertexData.ComputeNormals(p,ix,vd.normals);vd.applyToMesh(mesh,true);
    mesh.material=material;mesh.isVisible=false;mesh.isPickable=false;return mesh;
  }
  const grassBladeA=makeBlade("grass blade source A",grassBladeMat),grassBladeB=makeBlade("grass blade source B",grassBladeMat2);
  const GRASS_COLS=10,GRASS_ROWS=8,GRASS_TOTAL=300000,grassChunks=Array.from({length:GRASS_COLS*GRASS_ROWS},()=>[[],[]]);
  let grassPlaced=0,grassAttempts=0;
  while(grassPlaced<GRASS_TOTAL&&grassAttempts<GRASS_TOTAL*8){
    grassAttempts++;
    const x=-410+rand()*820,z=-340+rand()*680,r=Math.sqrt((x/430)**2+(z/350)**2)/coastRadius(Math.atan2(z/350,x/430));
    if(r>.90||r<.34||(x>38&&x<245&&z>-150&&z<35)||(x<-300&&z<-165)||riverDistance(x,z)<13)continue;
    const y=heightAt(x,z);if(y<1||y>55)continue;
    if(Math.abs(z-285)<16&&x>0&&x<230)continue;
    let nearRoad=false;for(let q=0;q<mainRoad.length-1;q++)if(segmentDistance(x,z,mainRoad[q],mainRoad[q+1])<10){nearRoad=true;break;}
    if(nearRoad)continue;
    const col=Math.min(GRASS_COLS-1,Math.floor((x+410)/82)),row=Math.min(GRASS_ROWS-1,Math.floor((z+340)/85));
    const bucket=grassChunks[row*GRASS_COLS+col],scale=.55+rand()*.9,yaw=rand()*Math.PI*2;
    for(let blade=0;blade<3;blade++){
      const a=yaw+blade*Math.PI/3,px=x+(rand()-.5)*.22,pz=z+(rand()-.5)*.22;
      bucket[blade===1?1:0].push(composeTilt(px,y+.42,pz,scale,scale,scale,a,(rand()-.5)*.18));
    }
    grassPlaced+=3;
  }
  const grassChunkMeshes=[];
  grassChunks.forEach((bucket,index)=>{
    const col=index%GRASS_COLS,row=Math.floor(index/GRASS_COLS),cx=-369+col*82,cz=-297.5+row*85;
    for(let type=0;type<2;type++){
      if(!bucket[type].length)continue;
      const mesh=(type===0?grassBladeA:grassBladeB).clone("grass chunk "+index+" "+type);
      mesh.isVisible=true;matrices(mesh,bucket[type]);grassChunkMeshes.push({mesh,x:cx,z:cz});
    }
  });
  grassBladeA.dispose();grassBladeB.dispose();
  let grassVisibilityTimer=0;
  function updateGrassVisibility(dt){
    grassVisibilityTimer-=dt;if(grassVisibilityTimer>0)return;grassVisibilityTimer=.35;
    for(const chunk of grassChunkMeshes)chunk.mesh.isVisible=Math.hypot(chunk.x-player.position.x,chunk.z-player.position.z)<205;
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
  player.position.set(0,heightAt(0,-80),-80);camera.target=new BABYLON.Vector3(0,heightAt(0,-80)+1.6,-80);camera.radius=95;camera.alpha=-Math.PI/2;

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
    const root=new BABYLON.TransformNode("controllable wooden boat",scene);root.position.set(bx,-4.9,bz);root.rotation.y=-outward;
    const boatMat=mat("handmade wooden boat","#765039",.72),boatTrim=mat("boat inner boards","#b28a5e",.82);
    const hull=BABYLON.MeshBuilder.CreateBox("built wooden boat hull",{width:3.2,height:.7,depth:7.4},scene);hull.parent=root;hull.material=boatMat;
    const seat=BABYLON.MeshBuilder.CreateBox("boat cross seat",{width:2.5,height:.16,depth:.35},scene);seat.parent=root;seat.position.y=.45;seat.material=boatTrim;
    const bow=BABYLON.MeshBuilder.CreateCylinder("boat bow cap",{height:.35,diameter:2.4,tessellation:8},scene);bow.parent=root;bow.position.set(0,.28,2.9);bow.rotation.x=Math.PI/2;bow.material=boatTrim;
    activeBoat=root;showStatus("Лодка построена! Нажми «Сесть в лодку», затем плыви на восток к дальнему острову.");
  });
  document.getElementById("boardBoatButton").addEventListener("click",()=>{
    if(!activeBoat){showStatus("Сначала построй лодку.");return;}
    if(!boating&&Math.hypot(player.position.x-activeBoat.position.x,player.position.z-activeBoat.position.z)>68){showStatus("Подойди ближе к лодке.");return;}
    boating=!boating;player.setEnabled(!boating);document.getElementById("boardBoatButton").textContent=boating?"Выйти из лодки":"Сесть в лодку";
    showStatus(boating?"Ты в лодке! Управляй джойстиком и плыви к дальнему острову на востоке.":"Ты вышел на берег.");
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
  const joystick=document.getElementById("joystick"),stick=document.getElementById("stick"),input={x:0,y:0};let joyPointer=null;
  function joyMove(e){const r=joystick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy,max=34,len=Math.hypot(dx,dy)||1;if(len>max){dx=dx/len*max;dy=dy/len*max;}stick.style.transform="translate("+dx+"px,"+dy+"px)";input.x=dx/max;input.y=dy/max;}
  joystick.addEventListener("pointerdown",e=>{joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);joyMove(e);});
  joystick.addEventListener("pointermove",e=>{if(e.pointerId===joyPointer)joyMove(e);});
  const joyEnd=e=>{if(e.pointerId===joyPointer){joyPointer=null;input.x=0;input.y=0;stick.style.transform="";}};
  joystick.addEventListener("pointerup",joyEnd);joystick.addEventListener("pointercancel",joyEnd);
  const keys={};window.addEventListener("keydown",e=>keys[e.key.toLowerCase()]=true);window.addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
  scene.onBeforeRenderObservable.add(()=>{
    const dt=Math.min(engine.getDeltaTime()/1000,.04),forward=input.y*-1+(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0),side=input.x+(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
    let walking=false;
    if(boating&&activeBoat){if(Math.abs(forward)+Math.abs(side)>.02){const f=new BABYLON.Vector3(Math.sin(camera.alpha),0,Math.cos(camera.alpha)),right=new BABYLON.Vector3(f.z,0,-f.x),move=f.scale(forward).add(right.scale(side));move.normalize();activeBoat.position.addInPlace(move.scale(24*dt));activeBoat.rotation.y=Math.atan2(move.x,move.z);}}
    else if(Math.abs(forward)+Math.abs(side)>.02){const f=new BABYLON.Vector3(Math.sin(camera.alpha),0,Math.cos(camera.alpha)),right=new BABYLON.Vector3(f.z,0,-f.x),move=f.scale(forward).add(right.scale(side));move.normalize();player.position.addInPlace(move.scale(13*dt));player.position.x=BABYLON.Scalar.Clamp(player.position.x,-410,410);player.position.z=BABYLON.Scalar.Clamp(player.position.z,-330,330);player.rotation.y=Math.atan2(move.x,move.z);walking=true;}
    const groundY=heightAt(player.position.x,player.position.z);
    if(jumpHeight>0||jumpVelocity>0){jumpHeight+=jumpVelocity*dt;jumpVelocity-=18*dt;if(jumpHeight<=0){jumpHeight=0;jumpVelocity=0;}}
    player.position.y=groundY+jumpHeight;
    const nearShovel=nearestShovel();if(!hasShovel&&nearShovel&&Math.hypot(nearShovel.x-player.position.x,nearShovel.z-player.position.z)<5){nearShovel.taken=true;nearShovel.root.setEnabled(false);hasShovel=true;showStatus("Лопата найдена автоматически! Теперь открой задания и копай.");}
    updateGrassVisibility(dt);
    const walkPhase=performance.now()*.009,step=walking?Math.sin(walkPhase)*.48:0;
    legL.rotation.x=step;legR.rotation.x=-step;armL.rotation.x=-step*.72;armR.rotation.x=step*.72;
    torso.position.y=1.18+(walking?Math.abs(Math.sin(walkPhase*2))*.035:0);
    const followTarget=boating&&activeBoat?activeBoat.position.add(new BABYLON.Vector3(0,2,0)):player.position.add(new BABYLON.Vector3(0,1.65,0));
    camera.target=BABYLON.Vector3.Lerp(camera.target,followTarget,Math.min(1,dt*4));
    const taskText=document.getElementById("questProgress");if(taskText)taskText.textContent="Лопата: "+(hasShovel?"есть":"найди на острове")+" · Доски: "+woodCount+" · Камень: "+stoneCount+" · Железо: "+ironCount+" · "+(boating?"В лодке":"На суше");
    const t=performance.now()*.001;if(document.getElementById("wind").checked){crown.rotation.z=Math.sin(t*.7)*.012;crown2.rotation.z=Math.sin(t*.7+.4)*.016;}
    water.albedoColor.set(.045+.015*Math.sin(t*.3),.28+.025*Math.sin(t*.25),.34+.025*Math.sin(t*.2));
  });

  // WILDERNESS STORY: the explorer survived a shipwreck and starts with nothing.
  // Hide all old civilization and built infrastructure; keep terrain, vegetation, rocks, water and survival items.
  const wildernessKeep=/^(OSTROV island terrain|ocean|coastal sand|winding river|tree |tree trunk source|tree crown source|tree crown highlight source|pine |pine trunk source|pine crown source|broadleaf |broadleaf trunk source|broadleaf canopy source|autumn |autumn trunk source|autumn canopy source|fruit tree |fruit tree trunk source|fruit tree canopy source|boulder |warm boulder source|grass blade|grass chunk|hidden shovel|shovel handle|shovel blade|distant resource island|distant island raised ground|remote resource |explorer )/i;
  for(const mesh of scene.meshes){
    if(!wildernessKeep.test(mesh.name))mesh.setEnabled(false);
  }
  // A broken wooden ship on the beach marks the beginning of the survival story.
  const wreckWood=mat("shipwreck weathered timber","#594333",.96),wreckDark=mat("shipwreck broken dark wood","#332b25",1);
  const wreckX=397,wreckZ=0,wreckY=heightAt(wreckX,wreckZ)+.25;
  const wreckRoot=new BABYLON.TransformNode("shipwreck remains on beach",scene);
  wreckRoot.position.set(wreckX,wreckY,wreckZ);wreckRoot.rotation.y=-.35;
  const wreckHull=BABYLON.MeshBuilder.CreateBox("shipwreck broken hull",{width:5.8,height:1.1,depth:13},scene);
  wreckHull.parent=wreckRoot;wreckHull.material=wreckWood;wreckHull.rotation.z=-.12;
  for(let i=0;i<7;i++){
    const plank=BABYLON.MeshBuilder.CreateBox("shipwreck scattered plank "+i,{width:.32+rand()*.3,height:.18,depth:3+rand()*3},scene);
    plank.parent=wreckRoot;plank.position.set((rand()-.5)*7,-.1+(rand()-.5)*.6,(rand()-.5)*14);plank.rotation.set((rand()-.5)*.2,rand()*1.2,(rand()-.5)*.6);plank.material=i%3===0?wreckDark:wreckWood;
  }
  const brokenMast=BABYLON.MeshBuilder.CreateCylinder("shipwreck fallen mast",{height:11,diameter:.35,tessellation:7},scene);
  brokenMast.parent=wreckRoot;brokenMast.position.set(1.8,1.1,-1);brokenMast.rotation.z=1.05;brokenMast.rotation.x=.28;brokenMast.material=wreckDark;
  const survivorCrate=BABYLON.MeshBuilder.CreateBox("shipwreck washed up crate",{width:1.1,height:.9,depth:1},scene);
  survivorCrate.position.set(wreckX-5,wreckY+.45,wreckZ+5);survivorCrate.material=wreckWood;
  // The survivor wakes beside the wreck, not in an already-built town.
  player.position.set(375,heightAt(375,0),0);
  camera.target=new BABYLON.Vector3(375,heightAt(375,0)+1.6,0);
  camera.radius=80;

  const quality=document.getElementById("quality"),shadowToggle=document.getElementById("shadows"),stats=document.getElementById("stats");
  let shadowGenerator=null;
  function applyQuality(level){
    const s={low:{scale:1.7,hemi:.9,sun:.95},medium:{scale:1.35,hemi:.82,sun:1.2},high:{scale:1.05,hemi:.78,sun:1.35}}[level];
    engine.setHardwareScalingLevel(s.scale);hemi.intensity=s.hemi;sun.intensity=s.sun;scene.fogDensity=level==="low"?.0011:.00075;
    if(shadowGenerator){shadowGenerator.dispose();shadowGenerator=null;}
    if(shadowToggle.checked&&level!=="low"){shadowGenerator=new BABYLON.ShadowGenerator(level==="high"?1024:512,sun);shadowGenerator.useBlurExponentialShadowMap=true;shadowGenerator.blurKernel=level==="high"?12:6;[torso,pelvis,head,neck,armL,armR,legL,legR,bootL,bootR].forEach(part=>shadowGenerator.addShadowCaster(part));
      [bodySource,body2,body3,roofSource,roofDark,pitchedRoofA,pitchedRoofB,warehouse,hangar,terminal,trunk,crown].forEach(m=>{if(m)shadowGenerator.addShadowCaster(m);});
      player.receiveShadows=true;}
    stats.textContent="Режим: "+({low:"Эконом",medium:"Баланс",high:"Максимум"}[level])+" · большой остров · цель 30 FPS";
  }
  quality.addEventListener("change",()=>applyQuality(quality.value));shadowToggle.checked=false;shadowToggle.addEventListener("change",()=>applyQuality(quality.value));applyQuality("medium");
  // Settings gear removed from the play HUD; quality remains on balanced mobile defaults.
  document.getElementById("closeSettings").addEventListener("click",()=>document.getElementById("settings").classList.add("hidden"));
  document.getElementById("hud").classList.remove("hidden");
  scene.executeWhenReady(()=>{document.getElementById("loading").classList.add("done");setTimeout(()=>document.getElementById("loading").remove(),600);});
  engine.runRenderLoop(()=>scene.render());window.addEventListener("resize",()=>engine.resize());
  document.addEventListener("visibilitychange",()=>{if(document.hidden)engine.stopRenderLoop();else engine.runRenderLoop(()=>scene.render());});
})();