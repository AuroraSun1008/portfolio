// Bouquet coordinates persist in a 900-unit frontal frame. +Z comes toward the viewer.
// Only the camera orbits. Every flower keeps its own position, stem and local rotation.
(() => {
  'use strict';
  const T=window.THREE, V=T.Vector3, rad=Math.PI/180;
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  // Reopening a saved color edit must not perturb already normalized angles.
  const wrap=x=>x>=0&&x<360?x:((x%360)+360)%360;
  const isDye=hex=>typeof hex==='string'&&/^#[\da-f]{6}$/i.test(hex);
  const uid=()=>crypto.randomUUID?.()||Math.random().toString(36).slice(2);
  const vec=(x,y,z)=>new V(x,y,z);
  const item=id=>flora3D.items.find(a=>a.id===id);
  const vessel=id=>vessels3D.items.find(a=>a.id===id);
  // A numbered stem owns a permanent object-space flower and calyx socket.
  const indexed=s=>Number.isInteger(s.crimsonIndex)&&s.crimsonIndex>=0&&s.crimsonIndex<20;
  const vine=s=>Number.isInteger(s.crimsonPart)&&s.crimsonPart>=0&&s.crimsonPart<4;
  const numbered=s=>indexed(s)||vine(s);
  function preserveView(s,stem){
    if(!numbered(s))return;
    if(indexed(s)){stem.crimsonIndex=s.crimsonIndex;stem.bend=s.bend;stem.cup=s.cup;stem.extra=s.extra}
    else stem.crimsonPart=s.crimsonPart;
    stem.baseYaw=s.baseYaw??stem.yaw;
    stem.baseTilt=s.baseTilt??stem.tilt;
    stem.baseRoll=s.baseRoll??stem.roll;
  }
  function appearance(sprite,label){
    if(!sprite||!/^[a-z0-9-]+$/i.test(sprite))return {label};
    const variant=window.specimens?.catalog?.find(f=>f.sprite===sprite);
    return {sprite,label:label||variant?.name};
  }
  const seedFor=id=>Array.from(String(id)).reduce((s,c)=>(s*37+c.charCodeAt(0))%65521,17);
  const clones=a=>a.map(s=>({...s}));
  function example(){
    const stems=[
      ['delphinium',396,208,-112,1.04,-19],['eucalyptus',685,318,-93,1.09,39],
      ['gypsophila',562,302,-48,1.1,16],['poppy',269,325,47,.99,-18],
      ['eucalyptus',211,433,-28,.93,-37],['peony',440,319,52,1.16,3],
      ['cosmos',344,424,124,.9,-15],['poppy',559,414,110,.95,23],
      ['ranunculus',501,470,147,.8,4],['cosmos',612,228,-45,.92,23]
    ].map(([id,x,y,z,size,yaw],i)=>({uid:uid(),id,x,y,z,size,yaw,tilt:14,roll:id==='eucalyptus'?(x>450?-31:39):(i%3-1)*7,slot:(x-450)/360,seed:13+i*697}));
    return {stems,vase:'moon',angle:0,elevation:10};
  }
  function makeScene(shadows=false){
    const scene=new T.Scene();
    const key=new T.DirectionalLight(0xfff4df,2.55);
    key.position.set(-525,1430,890);
    if(shadows){
      key.castShadow=true;
      key.target.position.set(0,390,0);
      scene.add(key.target);
      key.shadow.mapSize.set(2048,2048);
      Object.assign(key.shadow.camera,{left:-505,right:505,top:545,bottom:-500,near:800,far:2220});
      key.shadow.normalBias=1.4;key.shadow.bias=-.00052;key.shadow.radius=2.4;
    }
    const rim=new T.DirectionalLight(0xfff2e6,1.14);
    rim.position.set(600,780,-550);
    scene.add(key,rim,new T.HemisphereLight(0xfffaf5,0xd8beb0,2.12));
    return scene;
  }
  function shadowPlane(){
    const surf=document.createElement('canvas');
    surf.width=surf.height=256;
    const ctx=surf.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128);
    g.addColorStop(0,'rgba(69,41,30,.55)');g.addColorStop(.44,'rgba(65,39,21,.26)');g.addColorStop(1,'rgba(65,38,23,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
    const plane=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(surf),transparent:true,side:T.DoubleSide,depthWrite:false}));
    plane.rotation.x=-Math.PI/2;
    plane.position.y=-1;plane.renderOrder=-1;
    return plane;
  }
  function frameCamera(camera,angle,elevation,mid=368){
    const radius=2200,phi=angle*rad,theta=elevation*rad;
    camera.position.set(Math.sin(phi)*radius*Math.cos(theta),mid+Math.sin(theta)*radius,Math.cos(phi)*radius*Math.cos(theta));
    camera.lookAt(0,mid,0);camera.updateMatrixWorld();
  }
  const thumbs=new Map();
  function previewIcon(renderer,id,bow){
    const flower=item(id),key=flower?id:id+bow;
    if(thumbs.has(key))return thumbs.get(key);
    const scene=makeScene();
    const subject=flower?flora3D.bloom(id,19):vessels3D.build(id,bow);
    scene.add(subject);
    if(flower)subject.rotation.set(-.18,-.23,.07);
    const box=new T.Box3().setFromObject(subject),center=box.getCenter(new V()),dim=box.getSize(new V());
    subject.position.sub(center);
    const edge=Math.max(dim.x,dim.y,dim.z*.7)*.553;
    const lens=new T.OrthographicCamera(-edge,edge,edge,-edge,1,5000);
    frameCamera(lens,0,flower?1:7,0);
    renderer.setSize(162,162,false);renderer.render(scene,lens);
    const url=renderer.domElement.toDataURL('image/webp',.87);
    if(flower)flora3D.release(subject);else vessels3D.dispose(subject);
    thumbs.set(key,url);
    return url;
  }
  window.createSpatial=(canvas,onChange=()=>{},viewer=false)=>{
    const stage=viewer?null:document.getElementById('photo-stage');
    const photoButton=viewer?null:document.getElementById('photo-view');
    let photo=true,bare=false,studyRed=false,wholeStem=false,redBase=false;
    const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.setClearColor(0x000000,0);
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    const scene=makeScene(true),camera=new T.OrthographicCamera(-450,450,450,-450,1,4800);
    const shadow=shadowPlane();scene.add(shadow);
    const ray=new T.Raycaster(),objects=new Map(),past=[],future=[];
    const marker=viewer?null:document.getElementById('flower-focus');
    const bendField=viewer?null:document.getElementById('stem-bend');
    let layers={},layerStamp='',stems=[],selected=null,angle=0,elevation=10,vase='moon',vaseDye,ribbon='#af3d48',support,look;
    let drag=null,editStart=null,orbitMode=false,queued=false,closeup=false,closeAngle=0,closeTilt=10,displayAngle;
    // Keep the empty paper when the last branch comes out. Switching to
    // the generic ivory asset here would put 13 decorative stems back.
    const isRed=()=>stems.some(numbered)||(!stems.length&&redBase&&vase==='ivory');
    const selection=()=>stems.find(s=>s.uid===selected);
    const frontElevation=()=>isRed()?9:10;
    const snapshot=()=>({version:2,photo:photo&&!isRed(),stems:clones(stems),vase,...(vaseDye?{vaseDye}:{}),ribbon,layers:structuredClone(layers),angle,elevation});
    const checkpoint=()=>({...snapshot(),selected,redBase});
    const state=()=>({...checkpoint(),closeup,bare,wholeStem,angle:closeup?closeAngle:angle,canUndo:past.length>0,canRedo:future.length>0});
    function normalize(s){
      if(indexed(s)){
        s.bend=crimsonStems.bendAngle(s.bend);
        s.cup=clamp(s.cup??crimsonMap.heads[s.crimsonIndex].cup,0,100);
      }
      // In the 2-D editor screen deltas were already constrained to its
      // printable frame. A second 3-D clamp breaks drag and hit alignment.
      if(studyRed&&numbered(s))return;
      const a=item(s.id),b=vessel(vase);
      s.size=numbered(s)?clamp(s.size,.12,2.35):clamp(s.size,.45,1.7);
      const r=a.r*s.size;
      const minY=818-b.mouthY-(b.kind==='包装'?Math.max(183,r+108):r+26);
      if(numbered(s)&&vase==='ivory')s.y=clamp(s.y,r+3,534);
      else s.y=clamp(s.y,r*1.22+6,vase==='snow-lace'&&s.id==='white-orchid'?635:b.kind==='包装'&&Math.hypot(s.x-450,s.z)>160?Math.min(382,minY):minY);
      const limit=415-r,l=Math.hypot(s.x-450,s.z);
      if(l>limit){s.x=450+(s.x-450)*limit/l;s.z*=limit/l}
      s.crystals=clamp(Math.round(s.crystals||0),0,2);s.opening=clamp(Math.round(s.opening||0),0,3);s.roll=wrap(s.roll);
      const tiltOrigin=numbered(s)?s.baseTilt:0;
      s.tilt=clamp(s.tilt,tiltOrigin-88,tiltOrigin+88);s.yaw=wrap(s.yaw);
    }
    function reconstruct(data){
      displayAngle=undefined;
      studyRed=viewer&&!!data.crimsonStudy;
      redBase=studyRed||data.plate==='sample-0'||data.provenance==='sample-0'||!!data.redBase||!!data.stems?.some(numbered);
      vase=vessel(data.vase)?.id||'moon';photo=data.photo!==false;
      vaseDye=vessel(vase).kind==='花器'&&isDye(data.vaseDye)?data.vaseDye:undefined;
      layers=structuredClone(data.layers||{});
      ribbon=/^#[0-9a-f]{6}$/i.test(data.ribbon)?data.ribbon:'#af3d48';
      angle=wrap(+data.angle||0);elevation=clamp(data.elevation??10,0,72);
      const seen=new Set();
      stems=(data.stems||[]).filter(s=>item(s.id)).map((s,i)=>{
        const key=s.uid&&!seen.has(s.uid)?s.uid:uid();
        seen.add(key);
        const stem={id:s.id,...appearance(s.sprite,s.label),uid:key,seed:s.seed??seedFor(key),x:s.x??450,y:s.y??300,z:s.z??(i%4-1.5)*55,
          crystals:s.crystals,opening:s.opening,slot:s.slot??0,flip:!!s.flip,size:s.size??1,yaw:s.yaw??((s.x??450)-450)*.11,tilt:s.tilt??15,roll:s.roll??0};
        if(isDye(s.dye))stem.dye=s.dye;
        const art=window.petalArt?.clean(s.art);
        if(art)stem.art=art;
        preserveView(s,stem);normalize(stem);return stem;
      });
      selected=seen.has(data.selected)?data.selected:null;
      change();
    }
    function removeOld(entry){
      entry.removeDetails?.();
      scene.remove(entry.head,entry.stalk);
      if(entry.crimsonIndex!=null){
        crimsonModel.release(entry.head);
        crimsonStems.dispose(entry.stalk);
      }else if(entry.crimsonPart!=null){
        crimsonWrap.dispose(entry.head);
        crimsonWrap.dispose(entry.stalk);
      }else{
        if(item(entry.id)?.src)importMesh.release(entry.head);
        else flora3D.release(entry.head);
        flora3D.release(entry.stalk);
      }
    }
    function sync(){
      if(!selected)closeup=false;
      const current=selection(),hasStem=current&&indexed(current);
      if(!closeup||!hasStem)wholeStem=false;
      if(bendField){
        bendField.hidden=!hasStem;
        document.getElementById('flower-cup').hidden=!hasStem;
      }
      renderer.shadowMap.needsUpdate=true;
      const def=vessel(vase);
      const red=isRed();
      if(!red)bare=false;
      renderer.shadowMap.enabled=!red;
      const special=red&&vase==='ivory';
      const supportId=red?'numbered/'+vase:vase;
      const stamp=ribbon+JSON.stringify(layers);
      if(look!==supportId){
        if(support){
          scene.remove(support);
          if(support.userData.crimson)crimsonWrap.dispose(support);
          else if(support.userData.imported)importMesh.release(support);
          else vessels3D.dispose(support);
        }
        look=supportId;layerStamp=stamp;
        support=def.src?importMesh.build(def):special?crimsonWrap.build(ribbon,layers):vessels3D.build(vase,ribbon,layers);
        support.userData.imported=!!def.src;
        // The generic cone has a decorative stalk bundle. Do not add it
        // below numbered flowers, whose own stems reach the cut ends.
        if(red&&!special){
          const cut=support.getObjectByName('Cut stems');
          if(cut){cut.visible=false;cut.raycast=()=>{}}
        }
        support.traverse(o=>{if(o.isMesh)o.receiveShadow=true});
        scene.add(support);
        const span={moon:305,celadon:197,bowl:358}[vase]||def.photo?.[0]||165;
        shadow.scale.set(span*1.24,span,1);
      }else if(stamp!==layerStamp){
        (special?crimsonWrap:vessels3D).update(support,ribbon,layers);layerStamp=stamp;
      }
      if(def.src)importMesh.dye(support,vaseDye);
      else if(def.kind==='花器')flowerDye.glaze(support,vaseDye,def.color);
      const keep=new Set(stems.map(s=>s.uid));
      for(const [id,m] of objects)if(!keep.has(id)){removeOld(m);objects.delete(id)}
      for(const s of stems){
        let m=objects.get(s.uid);
        if(m&&(m.art!==s.art||(s.art&&(m.dye!==s.dye||m.cup!==s.cup))||m.id!==s.id||m.seed!==s.seed||m.opening!==s.opening||m.crystals!==s.crystals||m.crimsonIndex!==s.crimsonIndex||m.crimsonPart!==s.crimsonPart)){removeOld(m);m=null}
        if(!m){
          const head=indexed(s)?crimsonModel.make(s.crimsonIndex):
            vine(s)?crimsonWrap.vine(s.crimsonPart):item(s.id).src?importMesh.build(item(s.id)):flora3D.bloom(s.id,s.seed,s.opening,s.crystals);
          head.traverse(o=>{o.userData.flower=s.uid});
          scene.add(head);m={head,id:s.id,seed:s.seed,opening:s.opening,crystals:s.crystals,crimsonIndex:s.crimsonIndex,crimsonPart:s.crimsonPart};objects.set(s.uid,m);
        }
        // Color edits leave the mesh, stem attachment and projection intact.
        if(m.dye!==s.dye){
          const model=indexed(s)?crimsonModel:vine(s)?crimsonWrap:item(s.id).src?importMesh:flora3D;
          model.dye(m.head,s.dye);
          m.dye=s.dye;
        }
        if(s.art&&!m.art){
          if(indexed(s))crimsonModel.cup(m.head,s.cup);
          m.art=s.art;m.cup=s.cup;
          m.removeDetails=petalArt.decorate(m.head,s);
        }
        const sig=[s.x,s.y,s.z,s.yaw,s.tilt,s.roll,s.size,s.flip,s.slot,vase,s.baseYaw,s.baseTilt,s.baseRoll,s.bend,s.cup,s.extra].join('/');
        if(m.sig===sig)continue;
        m.sig=sig;
        m.head.position.set(s.x-450,818-s.y,s.z);
        const radius=item(s.id).r*s.size;
        const scale=numbered(s)?radius:s.size;
        m.head.scale.set((s.flip?-1:1)*scale,scale,scale);
        if(indexed(s))crimsonModel.orient(m.head,s);
        else if(vine(s))m.head.rotation.set(-(s.tilt-s.baseTilt+9)*rad,(s.yaw-s.baseYaw)*rad,(s.roll-s.baseRoll)*rad,'YXZ');
        else m.head.rotation.set(-s.tilt*rad,s.yaw*rad,s.roll*rad,'YXZ');
        m.head.updateMatrixWorld();
        const base=vec(def.rx*.63*s.slot,def.mouthY-12,def.rx*.48*Math.sin(s.seed));
        if(m.stalk){
          scene.remove(m.stalk);
          if(indexed(s))crimsonStems.dispose(m.stalk);
          else if(vine(s))crimsonWrap.dispose(m.stalk);
          else flora3D.release(m.stalk);
        }
        if(indexed(s)){
          const end=m.head.localToWorld(vec(0,0,-crimsonModel.spec(s.crimsonIndex).base));
          const outward=vec(0,0,1).applyQuaternion(m.head.quaternion);
          m.stalk=crimsonStems.build(s.crimsonIndex,end,outward,radius,{orientation:m.head.quaternion,bend:s.bend,extra:s.extra,base:special?undefined:base});
        }else if(vine(s)){
          const end=m.head.localToWorld(m.head.userData.socket.clone());
          m.stalk=crimsonWrap.vineStalk(s.crimsonPart,end,special?null:base);
        }else{
          const end=m.head.localToWorld(item(s.id).src?new V():flora3D.socket?.(s.id)||new V());
          m.stalk=flora3D.stem(s.id,base,end,s.seed);
          if(def.kind==='包装')vessels3D.gather(m.stalk,vase,end);
        }
        m.stalk.traverse(o=>{o.userData.flower=s.uid});
        scene.add(m.stalk);
      }
    }
    let renderedPhoto=false;
    function render(pixels,rotation=displayAngle??angle,study=false,printing=false){
      if(!support)return;
      const solo=(!pixels||study)&&closeup&&selection(),red=isRed();
      const inspect=solo&&indexed(solo);
      const showSupport=!solo&&(!bare||(!study&&(!!pixels||document.getElementById('wrap-editor')?.open)));
      if(support.visible!==showSupport)renderer.shadowMap.needsUpdate=true;
      support.visible=showSupport;shadow.visible=!solo&&!red;
      for(const [id,m] of objects)m.head.visible=m.stalk.visible=!solo||id===solo.uid;
      if(solo){
        const m=objects.get(solo.uid);
        const radius=item(solo.id).r*solo.size;
        let c=m.head.position,zoom=clamp(290/radius,1.35,7);
        if(inspect&&wholeStem){
          // Fix one centre and fit the complete stalk in a sphere. Orbiting
          // the camera does not move the anchor or breathe the framing.
          const cut=m.stalk.userData.cut;
          c=cut.clone().lerp(c,.52);
          let edge=c.distanceTo(m.head.position)+radius*1.14;
          for(const p of m.stalk.userData.path)edge=Math.max(edge,c.distanceTo(p)+6);
          zoom=414/edge;
        }
        frameCamera(camera,closeAngle,closeTilt,c.y);
        camera.position.x+=c.x;camera.position.z+=c.z;
        camera.updateMatrixWorld();camera.zoom=zoom;
      }else{
        frameCamera(camera,rotation,elevation);camera.zoom=1;
      }
      camera.updateProjectionMatrix();
      const n=pixels||Math.round(clamp(canvas.clientWidth*clamp(devicePixelRatio,1.5,2.5),960,2048));
      if(canvas.width!==n||canvas.height!==n)renderer.setSize(n,n,false);
      const front=solo?wrap(closeAngle)===0&&Math.abs(closeTilt)<=18:wrap(rotation)===0&&elevation<=18;
      const usePhoto=!!(!printing&&!red&&stage&&window.paintPhotoStage&&photo&&front&&!orbitMode&&!document.getElementById('wrap-editor').open);
      if(stage&&!pixels){
        stage.hidden=!usePhoto;canvas.style.opacity=usePhoto?'0':'';
        canvas.toggleAttribute('data-crimson',red);
        photoButton.setAttribute('aria-pressed',inspect?wholeStem:red?bare:usePhoto);
        photoButton.textContent=inspect?(wholeStem?'看花朵':'看整枝'):red?(bare?'包好花束':'看花茎'):usePhoto?'看结构':'看花面';
        photoButton.title=inspect?'在花朵特写和整枝之间切换，保持当前视角':red?'移开包装，查看每枝从花托到切口的连接':usePhoto?'用立体花模查看枝条和花朵朝向':'回到正面查看花材图像';
      }
      if(usePhoto){
        if(stage.width!==n){stage.width=n;stage.height=n}
        const data=snapshot();
        if(solo){data.angle=closeAngle;data.elevation=closeTilt}
        window.paintPhotoStage(stage,data,queue,solo||null);
      }else if(red&&window.crimsonFocus){
        crimsonFocus.render(renderer,scene,camera);
      }else{
        renderer.render(scene,camera);
      }
      renderedPhoto=usePhoto;
      if(marker&&!pixels){
        const s=selection();marker.hidden=!s||closeup;
        if(s){
          const center=objects.get(s.uid).head.position.clone().project(camera);
          marker.style.left=(center.x+1)*50+'%';marker.style.top=(1-center.y)*50+'%';
          marker.style.width=(item(s.id).r*s.size+9)/4.5+'%';
        }
      }
    }
    function queue(){
      if(queued)return;
      queued=true;
      requestAnimationFrame(()=>{queued=false;if(canvas.clientWidth)render()});
    }
    function change(preview=false){
      sync();queue();onChange(state(),preview);
    }
    function commit(before){
      if(JSON.stringify(before)!==JSON.stringify(checkpoint())){
        past.push(before);if(past.length>60)past.shift();future.length=0;
      }
      change();
    }
    function bySelection(fn){
      const s=selection();if(!s)return;
      const before=checkpoint();fn(s);normalize(s);commit(before);
    }
    function project(x,y,depth){
      const r=canvas.getBoundingClientRect(),v=vec((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2,depth);
      return v.unproject(camera);
    }
    // A small depth-tested ID pass associates each visible patch with its
    // own numbered head, including overlaps and non-frontal turntable views.
    // Swipes use a small map. The editor requests a finer one at petal edges.
    let idTarget,idMaterials;
    function flowerMap(size=160){
      if(!isRed()||renderer.getContext().isContextLost())return null;
      idTarget??=new T.WebGLRenderTarget(size,size);
      idTarget.setSize(size,size);
      idMaterials??=Array.from({length:21},(_,i)=>new T.MeshBasicMaterial({
        side:T.DoubleSide,color:new T.Color().setRGB(i/255,0,0),toneMapped:false
      }));
      const pixels=new Uint8Array(4*size*size);
      const target=renderer.getRenderTarget(),saved=new Map();
      try{
        scene.traverseVisible(node=>{
          if(!node.isMesh)return;
          saved.set(node,node.material);
          const n=node.parent.userData.crimsonIndex;
          node.material=idMaterials[Number.isInteger(n)?n+1:0];
        });
        renderer.setRenderTarget(idTarget);
        renderer.render(scene,camera);
        renderer.readRenderTargetPixels(idTarget,0,0,size,size,pixels);
      }finally{
        for(const [node,original] of saved)node.material=original;
        renderer.setRenderTarget(target);
      }
      return (u,v)=>{
        const x=clamp(Math.floor(u*size),0,size-1),y=clamp(Math.floor(v*size),0,size-1);
        return pixels[4*((size-1-y)*size+x)]-1;
      };
    }
    function pick(u,v){
      ray.setFromCamera(new T.Vector2(u*2-1,1-v*2),camera);
      // Intersect only visible triangles, including the curved stems.
      // A hidden wrapper or a sibling in close-up must never steal a hit.
      const pickable=[];
      scene.traverseVisible(node=>{
        if(node.isMesh&&node!==shadow&&node.material.visible)pickable.push(node);
      });
      return ray.intersectObjects(pickable,false)[0]?.object.userData;
    }
    function hit(x,y){
      const r=canvas.getBoundingClientRect();
      const u=(x-r.left)/r.width,v=(y-r.top)/r.height;
      if(renderedPhoto&&window.hitPhotoStage)return hitPhotoStage(snapshot(),u*900,v*900);
      const result=pick(u,v);
      if(result?.partId&&document.getElementById('wrap-editor')?.open)
        window.selectWrappingPart?.(result.partId);
      return result?.flower??null;
    }
    function start(e){
      if(drag||e.button!==0)return;
      const id=closeup||orbitMode||e.altKey?null:hit(e.clientX,e.clientY);
      const p=id?objects.get(id).head.position.clone().project(camera):new V();
      drag={closeAngle,closeTilt,pointer:e.pointerId,x:e.clientX,y:e.clientY,id,before:checkpoint(),p,changed:false};
      canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';
      if(id){selected=id;change(true)}
    }
    function move(e){
      if(!drag||drag.pointer!==e.pointerId)return;
      let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.changed&&Math.hypot(dx,dy)<3)return;
      drag.changed=true;
      if(closeup){
        closeAngle=wrap(drag.closeAngle-dx*270/canvas.clientWidth);
        closeTilt=clamp(drag.closeTilt+dy*120/canvas.clientHeight,-75,82);
        queue();onChange(state(),true);return;
      }
      if(drag.id){
        const delta=project(e.clientX,e.clientY,drag.p.z).sub(project(drag.x,drag.y,drag.p.z));
        const s=selection(),base=drag.before.stems.find(s=>s.uid===drag.id);
        s.x=base.x+delta.x;s.y=base.y-delta.y;s.z=base.z+delta.z;normalize(s);
      }else{
        angle=wrap(drag.before.angle-dx*270/canvas.clientWidth);
        elevation=clamp(drag.before.elevation+dy*120/canvas.clientHeight,0,72);
        queue();onChange(state(),true);return;
      }
      change(true);
    }
    function end(e){
      if(!drag||drag.pointer!==e.pointerId)return;
      const d=drag;drag=null;canvas.style.cursor='grab';
      if(e.type==='pointercancel'){reconstruct(d.before);return}
      if(d.changed&&d.id)commit(d.before);
      else {if(!d.changed&&!d.id&&!closeup)selected=null;change()}
    }
    if(!viewer){
      canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);
      for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,end);
      canvas.style.cursor='grab';
    }
    new ResizeObserver(queue).observe(canvas);
    canvas.addEventListener('webglcontextrestored',queue);
    // Extra branches using the same masters get their own place around the tie.
    function attachMaster(s){
      const n=({'red-ranunculus':15,'red-anemone':19})[s.id];
      if(n==null)return;
      if(!indexed(s)){
        const h=crimsonMap.heads[n];
        Object.assign(s,{crimsonIndex:n,baseYaw:h.yaw,baseTilt:h.tilt,baseRoll:h.roll,cup:0});
      }
      const occupied=new Set(stems.filter(t=>t!==s).map(t=>t.extra));
      s.extra=1;
      while(occupied.has(s.extra))s.extra++;
    }
    function insert(s){
      closeup=false;
      const before=checkpoint();
      attachMaster(s);normalize(s);stems.push(s);selected=s.uid;commit(before);
    }
    function set(name,value){
      if(closeup&&name==='angle'){closeAngle=value;return}
      if(name==='angle'||name==='elevation'){
        if(name==='angle')angle=clamp(value,0,360);else elevation=clamp(value,0,72);
      }else{
        const s=selection();
        if(!s||!['yaw','roll','tilt','z','size','opening','crystals','bend','cup'].includes(name))return;
        if(name==='bend'){
          if(!indexed(s))return;
          if(closeup)wholeStem=true;
        }
        if(['opening','crystals','yaw','tilt'].includes(name))photo=false;
        s[name]=value;normalize(s);
      }
    }
    return {
      spatial:true,get ready(){
        if(support)render();
        return window.photoReady?.()||Promise.resolve();
      },example,snapshot,
      front(){this.view(0,frontElevation())},
      setBare(on){
        bare=!!on&&isRed();closeup=orbitMode=false;
        if(bare&&!viewer)document.getElementById('wrap-editor')?.close();
        change();
      },
      togglePhoto(){
        if(closeup&&selection()&&indexed(selection())){
          wholeStem=!wholeStem;queue();onChange(state(),true);return;
        }
        if(isRed())return this.setBare(!bare);
        photo=!renderedPhoto;closeup=orbitMode=false;
        if(photo){angle=0;elevation=frontElevation();document.getElementById('wrap-editor')?.close()}
        change();
      },
      landmarks(){
        render(1024);
        const rows=stems.map(s=>{
          const v=objects.get(s.uid).head.position.clone().project(camera);
          return [s.id,(v.x+1)*500,(1-v.y)*500,item(s.id).r*s.size/0.9,s.label];
        });
        const parts=vessels3D.parts(vase,ribbon).filter(p=>!layers[p.id]?.hidden);
        const wrap=parts.length?parts.map((p,i)=>{
          const q=layers[p.id]||{},a=i*2*Math.PI/Math.max(1,parts.length-1);
          return p.id==='bow'?[p.name,500,706,123]:
            [p.name,500+203*Math.sin(a)+(q.x||0),552+128*Math.cos(a)-(q.y||0),111];
        }):[[vessel(vase).name,500,785,144]];
        render();return {blooms:rows,wrap,models:clones(stems)};
      },
      get state(){return state()},
      get isWrap(){return vessel(vase).kind==='包装'},
      load(data){bare=closeup=false;editStart=drag=null;past.length=future.length=0;reconstruct(data)},
      icon(id){return previewIcon(renderer,id,window.petalArt?.ribbons[id]||'#ad3d4b')},
      flowerMap,redraw(){render()},
      renderStudy(px=1200){
        render(px,angle,true);
        return canvas;
      },
      studyPath(uid){
        const path=objects.get(uid)?.stalk?.userData.path;
        return path?.map(point=>{
          const p=point.clone().project(camera);
          return [450*(1+p.x),450*(1-p.y)];
        });
      },
      pickStudy(x,y){
        const result=pick(x/900,y/900);
        if(result?.flower)return result.flower;
        return result?.partId?(result.partId==='bow'?'bow':'paper'):null;
      },
      display(deg){displayAngle=deg;render(null,deg)},
      view(deg,up=elevation){
        if(closeup){closeAngle=wrap(deg);closeTilt=up}
        else{angle=wrap(deg);elevation=clamp(up,0,72)}
        change();
      },
      solo(){
        closeup=!!selection()&&!closeup;
        if(closeup){closeAngle=angle;closeTilt=elevation}
        change();
      },
      orbit(enabled){orbitMode=enabled;if(enabled&&closeup)closeup=false;change()},
      facePreview(s){
        if(renderedPhoto||numbered(s)||item(s.id).src)return;
        const head=flora3D.bloom(s.id,s.seed,s.opening,s.crystals);
        const scene=makeScene(),{center,span,top}=petalArt.crop(head);
        const cam=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.01,span*6);
        cam.position.set(center.x,center.y,top);
        scene.add(head);flora3D.dye(head,s.dye);
        const out=document.createElement('canvas');out.width=out.height=800;
        try{
          renderer.setSize(800,800,false);renderer.render(scene,cam);
          out.getContext('2d').drawImage(canvas,0,0);
          return out;
        }finally{flora3D.release(head);render()}
      },
      decorate(id,details){
        if(selection()?.uid!==id)return;
        bySelection(s=>{if(details)s.art=details;else delete s.art});
      },
      dye(hex,final=true){
        const s=selection();
        if(!s||(hex!==null&&!isDye(hex)))return;
        editStart??=checkpoint();
        if(hex)s.dye=hex;
        else delete s.dye;
        if(!final)return change(true);
        const before=editStart;editStart=null;commit(before);
      },
      adjust(name,value,final){
        editStart??=checkpoint();set(name,value);
        if(['angle','elevation'].includes(name)){
          if(final)editStart=null;
          queue();onChange(state(),!final);return;
        }
        if(!final)return change(true);
        const old=editStart;editStart=null;commit(old);
      },
      get printView(){return renderedPhoto?'photo':'model'},
      // Use the same heads, camera, depth buffer and lighting as the editor.
      // A temporary paper binding must not normalize the stems or touch undo.
      printModel(target,binding,light){
        let restore;
        const original={vase,layers,stems,vaseDye};
        try{
          if(binding){
            ({vase,layers,stems,vaseDye}=binding);
            sync();
          }
          restore=light?.(scene,camera);
          render(target.width,angle,false,true);
          target.getContext('2d').drawImage(canvas,0,0);
        }finally{
          restore?.();
          if(binding){
            ({vase,layers,stems,vaseDye}=original);
            sync();
          }
          if(!viewer)render();
        }
      },
      renderTo(ctx){
        render(ctx.canvas.width);ctx.drawImage(renderedPhoto?stage:canvas,0,0,900,900);render();
      },
      select(id){selected=id;change()},
      arrange(data){const old=checkpoint();reconstruct(data);commit(old)},
      undo(){if(past.length){future.push(checkpoint());reconstruct(past.pop())}},
      redo(){if(future.length){past.push(checkpoint());reconstruct(future.pop())}},
      clear(){const prev=checkpoint();stems=[];selected=null;commit(prev)},
      remove(){bySelection(s=>{stems.splice(stems.indexOf(s),1);selected=null})},
      duplicate(){const s=selection();if(s)insert({...s,uid:uid(),x:s.x+(s.x>450?-100:100),z:s.z+33,slot:-s.slot})},
      layer(dir){bySelection(s=>{s.z+=dir*42})},
      move(dx,dy){bySelection(s=>{s.x+=dx*Math.cos(angle*rad);s.z-=dx*Math.sin(angle*rad);s.y+=dy})},
      replace(id,sprite){
        if(!item(id))return;
        bySelection(s=>{
          if(numbered(s)&&s.id===id&&(s.sprite||'')===(sprite||''))return;
          s.id=id;delete s.art;delete s.sprite;delete s.label;
          delete s.crimsonIndex;delete s.crimsonPart;delete s.bend;delete s.cup;delete s.extra;
          delete s.baseYaw;delete s.baseTilt;delete s.baseRoll;
          if(sprite)Object.assign(s,appearance(sprite));
          s.opening=s.crystals=0;attachMaster(s);
        });
      },
      flip(){bySelection(s=>s.flip=!s.flip)},
      scale(factor){bySelection(s=>s.size*=factor)},
      setVaseDye(hex,final=true){
        if(vessel(vase).kind!=='花器'||(hex!==null&&!isDye(hex)))return;
        editStart??=checkpoint();
        vaseDye=hex||undefined;
        if(!final)return change(true);
        const before=editStart;editStart=null;commit(before);
      },
      setVase(id){
        if(!vessel(id)||id===vase)return;
        const old=checkpoint(),prev=vessel(vase);vase=id;vaseDye=undefined;layers={};bare=false;
        ribbon=window.petalArt?.ribbons[id]||ribbon;
        for(const s of stems){
          if(prev.kind==='花器'&&vessel(id).kind==='花器')s.y+=prev.mouthY-vessel(id).mouthY;
          normalize(s);
        }
        commit(old);
      },
      setRibbon(color){bare=false;const old=checkpoint();photo=false;ribbon=color;if(layers.bow)delete layers.bow.color;commit(old)},
      part(id,key,value,final=true){
        if(!vessels3D.parts(vase).some(p=>p.id===id))return;
        editStart??=checkpoint();
        photo=bare=false;
        if(key==='reset')delete layers[id];
        else (layers[id]??={})[key]=value;
        if(!final)return change(true);
        const old=editStart;editStart=null;commit(old);
      },
      add(id,x,y,sprite){
        if(closeup){closeup=false;render()}
        const f=item(id);if(!f)return;
        const n=stems.length,a=angle*rad;
        const pos=vec(0,515,0);
        if(Number.isFinite(x)&&Number.isFinite(y)){
          frameCamera(camera,angle,elevation);
          pos.copy(project(x,y,vec(0,465,0).project(camera).z));
        }else if(n){
          let best=-Infinity;
          for(let i=0;i<45;i++){
            const arc=(i+n*1.41)*2.39996-a;
            const r=Math.sqrt((i+1)/45)*(this.isWrap?212:238);
            const p=vec(r*Math.cos(arc),Math.max(vessel(vase).mouthY+201,555-r*.45+92*Math.cos(arc*2.23)),r*Math.sin(arc)*.82);
            const nearest=Math.min(...stems.map(s=>p.distanceTo(vec(s.x-450,818-s.y,s.z))-item(s.id).r*s.size));
            const score=Math.min(125,nearest)+.14*(p.z*Math.cos(a)+p.x*Math.sin(a))-.17*r;
            if(score>best){best=score;pos.copy(p)}
          }
        }
        const key=uid();
        insert({id,...appearance(sprite),uid:key,seed:seedFor(key),x:450+pos.x,y:818-pos.y,z:pos.z,slot:clamp(pos.x/295,-1,1),
          yaw:angle+(pos.x*Math.cos(a)-pos.z*Math.sin(a))*.13,tilt:14+Math.sin(n)*9,roll:Math.sin(n*4)*8,size:1,flip:false});
      }
    };
  };
})();
