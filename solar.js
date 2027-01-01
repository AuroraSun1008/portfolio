// Home only. Each planet owns its destination and preview.
(() => {
  const root = document.documentElement;
  const zh = root.lang.startsWith("zh");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const TAU = Math.PI * 2;

  const clock = document.querySelector(".local-time time");
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", hour: "2-digit", minute: "2-digit", timeZoneName: "short",
  });
  const tellTime = () => { clock.textContent = formatter.format(new Date()); };
  tellTime();
  setInterval(tellTime, 30000);

  const hero=document.querySelector(".home-hero");
  const byline=document.getElementById("byline");
  const header=document.querySelector(".site-header");
  const params=new URLSearchParams(location.search);
  let barHeight=header.offsetHeight,runway=0,push=0,preview="",scrollFrame=0;
  function syncTheme(){
    if(preview)root.dataset.theme=preview;
    else delete root.dataset.theme;
  }
  function project(){
    scrollFrame=0;
    header.classList.toggle("in-work",scrollY>hero.parentElement.offsetHeight-barHeight-4);
    const next=runway?clamp(scrollY/runway):0;
    if(push===next)return;
    push=next;
    hero.style.setProperty("--exit",push.toFixed(4));
    followScroll();
  }
  function requestScroll(){
    if(!scrollFrame)scrollFrame=requestAnimationFrame(project);
  }
  function updateLayout(){
    barHeight=header.offsetHeight;
    runway=Math.max(0,hero.parentElement.offsetHeight-hero.offsetHeight);
    requestScroll();
  }
  addEventListener("scroll",requestScroll,{passive:true});
  addEventListener("resize",updateLayout);
  new ResizeObserver(updateLayout).observe(hero.parentElement);

  // Orbit map and preview links.
  const sky = document.querySelector(".solar-map");
  const canvas = sky.querySelector("canvas");
  const satellites = sky.querySelector(".satellites");
  const nodes = [...satellites.querySelectorAll(".satellite")];
  const directory = [...document.querySelectorAll(".project-list a")];
  const pause = sky.querySelector(".motion");
  const core = sky.querySelector(".star-core");
  const compass=sky.querySelector(".bearing");
  const needle=compass.querySelector("svg");
  const cam={x:0,y:0,z:28,yaw:0,fov:60};
  const sun={X:0,Y:0,Z:0,size:3.64};
  let renderer,width,height,unit,dpr,focal,initialized=false;
  let frame=0,last=0,time=0,travel=0,bloom=0,phase=0;
  let selected=-1,hovering=false,visible=false,paused=motion.matches;
  let yaw=0,targetYaw=0,drag=null,drift=0,aim=0;
  const walk={x:0,z:0},destination={x:0,z:0};
  const replay=visit==='reload'&&!!root.dataset.sunrise;
  if(replay){
    history.scrollRestoration='manual';
    scrollTo({top:0,behavior:'instant'});
    addEventListener('pageshow',()=>{
      scrollTo({top:0,behavior:'instant'});
      requestAnimationFrame(()=>{history.scrollRestoration='auto'});
    },{once:true});
  }
  const opening=document.querySelector('.sunrise');
  let approach=root.dataset.sunrise?0:1;
  let openingStart,drawOpening;
  const openingEvents=new AbortController();
  function finishOpening(){
    openingEvents.abort();
    approach=1;
    delete root.dataset.sunrise;
    opening.remove();
    drawOpening=null;
    if(hero.classList.contains('introducing')){
      setTimeout(()=>hero.classList.remove("introducing"),1900);
    }
    paint();
  }
  if(!approach){
    const field=opening.querySelector('canvas'),ctx=field.getContext('2d');
    const random=randomSequence();
    const stars=Array.from({length:780},()=>[random()*TAU,random(),random()]);
    const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
    drawOpening=now=>{
      openingStart??=now;
      const t=(now-openingStart)/1000;
      if(t>=3.65||!root.dataset.sunrise||motion.matches||scrollY>1)return finishOpening();
      approach=ease((t-1.42)/2.1);
      const rush=ease((t-1.58)/.82);
      // Pull back from the eclipsed limb, then accelerate into the real scene.
      const close=Math.pow(1-clamp(t/1.15),4);
      const flare=Math.exp(-(((t-1.86)/.21)**2));
      const scale=1+close*9+.26*(1-ease((t-1.64)/.64));
      const styles=opening.style;
      styles.setProperty('--word',ease((t-.51)/.51)*(1-ease((t-1.58)/.42)));
      styles.setProperty('--scale',scale);
      styles.setProperty('--glint',(-105*(1-ease(t/1.35))+rush*22)+'deg');
      styles.setProperty('--flare',flare);
      styles.setProperty('--mask',1-.12*ease(t/1.2)-.88*ease((t-1.68)/1.03));
      styles.setProperty('--reveal',ease((t-1.95)/.48));
      styles.setProperty('--rush',rush);
      if(t>2.83&&root.dataset.sunrise==='opening'){
        root.dataset.sunrise='landing';
        hero.classList.add('introducing');
      }
      const ratio=Math.min(devicePixelRatio,2);
      if(field.width!==Math.round(width*ratio)||field.height!==Math.round(height*ratio)){
        field.width=Math.round(width*ratio);field.height=Math.round(height*ratio);
      }
      ctx.setTransform(ratio,0,0,ratio,width*ratio/2,height*ratio/2);
      ctx.clearRect(-width/2,-height/2,width,height);
      if(t>2.8)return;
      const reach=Math.hypot(width,height)*.52;
      const streak=Math.sin(Math.PI*ease((t-1.52)/1.14));
      const fade=1-ease((t-2.03)/.74);
      ctx.lineCap='round';
      for(const [a,u,light] of stars){
        const r=reach*Math.sqrt(u)*(.78+t*.04+close*.36+rush*(.44+light*1.35));
        const bearing=a+.105*close+.018*t;
        const x=Math.sin(bearing)*r,y=Math.cos(bearing)*r;
        const trail=streak*.24*light;
        ctx.globalAlpha=fade*(.1+light**3*.76);
        ctx.strokeStyle=light>.84?'#ffdfaf':'#c2d6ff';
        ctx.lineWidth=.4+light**3*1.15;
        ctx.beginPath();ctx.moveTo(x*(1-trail),y*(1-trail));ctx.lineTo(x+.1,y+.1);ctx.stroke();
      }
      // The arc tips travel at different speeds around a shared tilted plane.
      const ink=ease((t-.14)/.64)*(1-ease((t-1.59)/.52));
      if(ink>0){
        const unit=Math.min(width*.119,height*.092)*(1+close*4+rush*2.2);
        ctx.save();
        ctx.rotate(-.32+.06*t);
        ctx.globalCompositeOperation='lighter';
        for(let i=0;i<3;i++){
          const rx=unit*(2.14+i*.68),ry=unit*(.83+i*.21);
          const end=t*(1.74-i*.32)+i*2.48;
          ctx.lineWidth=.84;
          ctx.strokeStyle=i===1?'#b3dfff':'#ffc67b';
          ctx.globalAlpha=ink*.27;
          ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,TAU);ctx.stroke();
          for(let j=0;j<23;j++){
            ctx.globalAlpha=ink*.82*(1-j/23)**2;
            ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,end-.045*(j+1),end-.045*j);ctx.stroke();
          }
          const x=rx*Math.cos(end),y=ry*Math.sin(end);
          const glow=ctx.createRadialGradient(x,y,0,x,y,12);
          glow.addColorStop(0,'#fff');glow.addColorStop(.17,ctx.strokeStyle);glow.addColorStop(1,'transparent');
          ctx.globalAlpha=ink;ctx.fillStyle=glow;ctx.fillRect(x-12,y-12,24,24);
        }
        ctx.restore();
      }
    };
    opening.addEventListener('click',finishOpening);
    const skip=e=>{
      if(!drawOpening)return;
      if(e.type==='keydown'&&e.key==='Tab')return finishOpening();
      if(e.type==='keydown'&&!['Escape','Enter',' '].includes(e.key))return;
      if(e.type==='keydown')e.preventDefault();
      finishOpening();
    };
    addEventListener('keydown',skip,{signal:openingEvents.signal});
    addEventListener('wheel',skip,{passive:true,once:true,signal:openingEvents.signal});
    addEventListener('touchmove',skip,{passive:true,once:true,signal:openingEvents.signal});
    addEventListener('pagehide',finishOpening,{once:true,signal:openingEvents.signal});
    addEventListener('hashchange',finishOpening,{once:true,signal:openingEvents.signal});
  }else opening.remove();
  // Starting coordinates, radius, orbital speed, rise at a quarter orbit.
  // The observer starts between the inner and outer orbits, at (0, 0, 28).
  const orbits={
    plantpal:    [-7.4, 2.95,13,   1.56,.011, 2],
    skillswap:   [ 5.64,-1.38,17.5, 1.34,.006,-3],
    kohler:      [14,   7,  -8,    1.64,.012,-3],
    nightshift:  [16,   2,  29,    2.55,.006, 6],
    peloton:     [-10, -6.65,-9,   1.58,.011, 4],
    deafconnect: [-8,   3,  41,    1.83,.005, 3],
    sway:        [-19, -2,  25,    2.43,.007,-4],
    fleura:      [ 7.7,-2,  42,    2.04,.004, 2]
  };
  function randomSequence() {
    let seed = 7083;
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  }

  const planets = nodes.map((el,i)=>{
    const label=el.querySelector(".node-name");
    const card=document.createElement("span");
    card.className="orbit-card";
    card.setAttribute("aria-hidden","true");
    const intro=document.createElement("span");
    intro.className="orbit-copy";
    const title=document.createElement("strong");
    title.textContent=el.getAttribute("aria-label");
    const field=document.createElement("span");
    field.textContent=el.dataset.field;
    const pitch=document.createElement("span");
    pitch.textContent=el.dataset.pitch;
    pitch.id="summary-"+el.dataset.route;
    el.setAttribute("aria-describedby",pitch.id);
    intro.append(field,title,pitch);
    card.append(el.querySelector(".miniature"),intro,directory[i].querySelector(".north-east").cloneNode(true));
    el.append(card);
    return {el,label,card,name:el.dataset.route,size:orbits[el.dataset.route][3],
      tint:getComputedStyle(el).getPropertyValue("--signal").trim()};
  });
  const rand=randomSequence();
  const rocks=[
    [-5.7,1.34,21.8,.69],[6.5,2.1,20.7,.51],[-5.7,-2,19,.33],
    [-5.8,1.9,36,.49],[2.7,-2.88,39,.43],[3.6,1.8,30,.29],[-2,-1,32,.19],
    [5.4,.35,34,.26],[10,-2.35,27,.74],[-8,2.3,26,.53],[-4,1.64,40,.49],
    [5,3.4,12,.28],[-3,-1.4,12,.29],[10,7,8,.19],[-10,3,-1,.55]
  ];
  for(let i=0;i<550;i++){
    const a=rand()*TAU, r=22+rand()*3;
    const y=Math.sin(a+.26)*5.9+(rand()-.5)*(rand()*4.8+.85);
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    // Keep the opening sightlines clear without fixing the belt to the screen.
    const d=28-z, u=x/d,v=y/d;
    if(Math.hypot(u,v)<.19 || Math.hypot(u+.47,v-.2)<.19 ||
      Math.hypot(u-.54,v+.13)<.21 || Math.hypot(u-.39,v-.19)<.11) continue;
    rocks.push([x,y,z,.018+.17*rand()**5]);
  }
  sky.classList.add("in-orbit");

  // A deliberate push follows one world, even as it moves away from the pointer.
  // Keep the original viewpoint intact so the same path also works in reverse.
  let flight=null;
  const aboutLink=header.querySelector('.home-links a[href^="./about"]');
  const hint=sky.querySelector(".orbit-hint").lastChild;
  const defaultHint=hint.textContent;
  function aimedPlanet(e){
    if(!renderer || root.dataset.caseTurn || scrollY>runway*.92 || e.target.closest(".map-toolbar")) return;
    const direct=nodes.indexOf(e.target.closest(".satellite"));
    if(direct>=0 && planets[direct].visible) return planets[direct];
    // Allow a little leeway on a ring or a near planet centred in the view.
    // Empty sky, including the Sun, retains native page scrolling.
    if(e.target===core) return;
    const x=e.clientX, y=e.clientY-sky.getBoundingClientRect().top;
    let match, best=Infinity;
    for(const b of planets){
      if(!b.visible) continue;
      const d=Math.hypot(x-b.left,y-b.top);
      const near=d<Math.max(25,b.r*1.22);
      const aligned=Math.abs(b.x)<width*.1 && Math.abs(b.y)<height*.27 &&
        b.r>unit*.085 && d<b.r+unit*.21;
      if((near || aligned) && d<best){match=b;best=d;}
    }
    return match;
  }
  function beginFlight(body,mode,direction){
    flight={body,mode,direction,link:body===sun?aboutLink:body.el,
      progress:0,goal:0,heading:Math.atan2(body.x,focal)};
    hovering=false;
    light(-1);
    preview=body===sun?"sun":body.name;
    syncTheme();
    if(body===sun){
      hero.classList.add("to-about");
      flight.startBloom=phase;
    }
    hero.classList.add("approaching");
    if(body.name==="plantpal" && !motion.matches) root.dataset.passage="dive";
    paint();
  }
  function advance(amount){
    const f=flight;
    if(f.committed) return;
    f.goal=clamp(amount);
    f.lastInput=performance.now();
    if(f.goal===1){
      f.committed=true;
      f.from=f.progress;
      f.duration=f.body.name==="plantpal" ? 1.58-1.08*f.from : f.body===sun ? 1.88-.52*f.startBloom : .35+.58*(1-f.from);
    }
    paint();
  }
  function cancelFlight(){
    if(!flight) return;
    flight=null;
    delete root.dataset.passage;
    root.style.removeProperty("--crossing");
    hero.classList.remove("approaching","to-about");
    for(const name of ["--world-alpha","--world-size"])
      hero.style.removeProperty(name);
    preview="";
    syncTheme();
    paint();
  }
  function arrive(){
    const {link}=flight;
    flight.leaving=true;
    history.replaceState({...history.state,homeLink:null,homeScroll:null,
      orbit:{name:flight.body.name,yaw,x:walk.x,z:walk.z,drift,travel,time,paused,scroll:scrollY}},"");
    if(link===aboutLink){
      if(!motion.matches) {
        try {
          sessionStorage.setItem("aurora:sun-entry",JSON.stringify({path:link.pathname,time:Date.now()}));
        }catch { /* The link works without storage. */ }
      }
      location.assign(link.href);
    }else if(window.enterFromPlanet) window.enterFromPlanet(link,false);
    else location.assign(link.href);
  }
  function updateFlight(now,dt){
    const f=flight;
    if(f.leaving) return;
    if(f.reverse){
      if(!f.started) f.started=now;
      const u=clamp((now-f.started)/1400);
      f.progress=1-u*u*(3-2*u);
      if(u===1) return cancelFlight();
    }else if(f.committed){
      const u=motion.matches?1:clamp((now-f.lastInput)/(1000*f.duration));
      if(f.body===sun){
        phase=clamp(f.startBloom+(now-f.lastInput)/740);
        // Give the petals time to open before accelerating through the disk.
        const t=clamp((u-.12*(1-f.startBloom))/(1-.12*(1-f.startBloom)));
        f.progress=t*t*(2-t);
      }else f.progress=f.from+(1-f.from)*u*u*(3-2*u);
    }else{
      if(f.mode==="wheel" && now-f.lastInput>760) f.goal=0;
      f.progress+=(f.goal*.74-f.progress)*(1-Math.exp(-dt*14));
      if(!f.goal && f.progress<.004) return cancelFlight();
    }
    const p=f.progress;
    if(root.dataset.passage==="dive"){
      root.style.setProperty("--crossing",clamp((p-.57)/.4).toFixed(3));
      if(p>=1 && !f.reverse && !f.leaving) arrive();
      return;
    }
    hero.style.setProperty("--world-alpha",clamp((p-.66)/.25));
    hero.style.setProperty("--world-size",(clamp((p-.66)/.31)*108)+"%");
    if(p>=1) arrive();
  }
  function dive(){
    const {body,progress,heading}=flight;
    const p=motion.matches?0:progress;
    const dx=body.X-cam.x,dz=body.Z-cam.z;
    const dist=Math.hypot(dx,dz);
    // A logarithmic dolly gives the farthest worlds the same apparent pace
    // as the closest ones. Translate to their altitude without tilting the horizon.
    const stop=body.size*(body===sun ? .71 : 1.002);
    const ratio=Math.pow(Math.min(1,stop/dist),p);
    const align=1-(1-p)**4;
    cam.yaw+=heading*align;
    if(body.name==="plantpal"){
      // Arc across the lit limb, keeping the centre within the field of view.
      const arc=Math.sin(Math.PI*p)**2;
      cam.x+=Math.cos(cam.yaw)*dist*ratio*.24*arc;
      cam.z+=Math.sin(cam.yaw)*dist*ratio*.24*arc;
      cam.yaw-=.13*arc;
    }
    cam.x=body.X-dx*ratio;
    cam.z=body.Z-dz*ratio;
    cam.y=body.Y*(1-ratio*(1-align));
  }
  function restoreOrbit(event){
    if(replay&&!event.persisted)return;
    let state=history.state?.orbit;
    if(params.has("pal")){
      try {
        const saved=JSON.parse(sessionStorage.getItem("pal-return"));
        sessionStorage.removeItem("pal-return");
        if(saved && Date.now()-saved.at<15000) state=saved.orbit;
      } catch {}
    }
    if(!state) return;
    cancelFlight();
    approach=1;
    yaw=targetYaw=state.yaw;
    walk.x=destination.x=state.x;
    walk.z=destination.z=state.z;
    aim=drift=state.drift;
    travel=state.travel;
    time=state.time;
    paused=state.paused || motion.matches;
    motionLabel();
    const {orbit,...rest}=history.state||{};
    history.replaceState(rest,"");
    if(state.scroll!==scrollY) scrollTo({top:state.scroll,behavior:"instant"});
    if(state.name==="plantpal" && !motion.matches){
      movePlanets();
      beginFlight(planets.find(b=>b.name==="plantpal"),"return",1);
      Object.assign(flight,{reverse:true,committed:true,progress:1});
      root.style.setProperty("--crossing","1");
    }
    paint();
  }

  function followScroll() {
    if(!flight?.reverse) cancelFlight();
    light(-1);
    if (push && toggle.getAttribute("aria-expanded")==="true") showIndex(false);
    satellites.inert=push>.12;
    satellites.style.setProperty("--visibility",clamp(1-(push-.1)*2.4));
    paint();
  }
  function sizeMap(){
    const w=sky.clientWidth,h=sky.clientHeight;
    const ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(2300000/(w*h)));
    if (!w || !h || (width===w && height===h && ratio===dpr)) return;
    width=w; height=h; dpr=ratio; unit=Math.min(w,h);
    focal=Math.min(.86*h,.64*w);
    cam.fov=2*Math.atan(h/(2*focal))*360/TAU;
    renderer?.resize(w,h,dpr);
    updateLayout();
    measureNames();
    movePlanets();
    if(selected>=0 && planets[selected].visible) positionCard(planets[selected]);
    paint();
  }
  function measureNames() {
    for (const b of planets) {
      b.labelWidth=b.label.offsetWidth;
      b.labelHeight=b.label.offsetHeight;
    }
  }

  // Independent translation and horizontal rotation. Reversing the view
  // reveals the hemisphere behind the viewer. The horizon never tilts.
  function movePlanets(){
    const intro=1-approach;
    cam.yaw=yaw+Math.atan2(7*intro,28+19*intro);
    cam.y=0;
    const forward=paused?0:push*16;
    cam.x=walk.x+Math.sin(cam.yaw)*forward+Math.cos(cam.yaw)*drift-7*intro;
    cam.z=28+walk.z-Math.cos(cam.yaw)*forward+Math.sin(cam.yaw)*drift+19*intro;
    if(flight) dive();
    const cos=Math.cos(cam.yaw),sin=Math.sin(cam.yaw);
    const bearing=Math.atan2(-cam.x,cam.z)-cam.yaw;
    needle.style.transform='rotate('+bearing+'rad)';
    byline.style.transform='translateX('+(-drift*5)+'px)';
    // Project the very same world positions as the WebGL camera for the
    // accessible HTML links, occlusion tests and card placement.
    function locate(b){
      const x=b.X-cam.x,z=b.Z-cam.z;
      b.depth=sin*x-cos*z;
      const scale=focal/Math.max(.05,b.depth);
      b.x=(cos*x+sin*z)*scale;
      b.y=(cam.y-b.Y)*scale;
      b.r=scale*b.size;
      b.left=width/2+b.x;
      b.top=height/2+b.y;
      b.show=b.depth>0 && Math.abs(b.x)<width/2+b.r*1.6 && Math.abs(b.y)<height/2+b.r;
      b.visible=b.show && Math.abs(b.x)<width/2 && Math.abs(b.y)<height/2;
    }
    locate(sun);
    core.hidden=!sun.show;
    if(sun.show){
      core.style.left=sun.left+'px';
      core.style.top=sun.top+'px';
      core.style.width=2*sun.r*Math.max(1,1.85*bloom)+'px';
    }
    for(const b of planets){
      const [x,y,z,,rate,rise]=orbits[b.name];
      const a=travel*rate,c=Math.cos(a),s=Math.sin(a);
      b.X=x*c+z*s;
      b.Z=z*c-x*s;
      b.Y=y*c+rise*s;
      locate(b);
    }
    const bodies=[sun,...planets];
    for(const b of planets){
      b.visible=b.visible && !bodies.some(p=>p.show && p.depth<b.depth &&
        Math.hypot(p.x-b.x,p.y-b.y)<p.r+b.r*.12);
      if(b.shown!==b.visible) {
        b.shown=b.visible;
        b.el.inert=!b.visible;
        b.el.style.visibility=b.visible?"visible":"hidden";
      }
      if(!b.visible) continue;
      const hit=clamp(Math.ceil(b.r*2.08),44,unit*.58);
      if(hit!==b.hit){
        b.hit=hit;
        b.el.style.width=b.el.style.height=hit+"px";
      }
      b.el.style.transform="translate3d("+(b.left-hit/2)+"px,"+(b.top-hit/2)+"px,0)";
    }
    if(!flight || flight.progress<.1) placeNames();
  }
  // Keep labels on screen and clear of nearby planets during conjunctions.
  function placeNames() {
    const placed=[];
    for (const b of planets) {
      if(!b.visible) continue;
      const w=b.labelWidth, h=b.labelHeight, gap=b.r+Math.max(4,unit*.008);
      const left=clamp(b.x-w/2,9-width/2,width/2-w-9);
      const top=b.y+gap, above=b.y-gap-h, mid=b.y-h/2;
      const options=[[left,top],[left,above],[b.x+gap,mid],[b.x-gap-w,mid]];
      if (width<540) {
        // On a phone the shorter orbit axis can be narrower than a name.
        for (const dx of [-.34,.34]) {
          const shifted=clamp(left+dx*w,9-width/2,width/2-w-9);
          options.push([shifted,top],[shifted,above]);
        }
      }
      let fit;
      for (const [x,y] of options) {
        if (x<7-width/2 || x+w>width/2-7 || y<9-height/2 || y+h>height/2-10) continue;
        if (y+h>height/2-78) continue;
        if (y+h>height/2-Math.min(height*.24,Math.max(126,unit*.235)) && x<-width*.03) continue;
        if (y+h>height/2-149 && width>890 && x+w>width/2-280) continue;
        if (y<barHeight+52-height/2 && (x<-width*.5+150 || x+w>width*.5-195)) continue;
        if (y<barHeight-height/2+7) continue;
        if (y<54-height/2 && x+w>width/2-66) continue;
        if (sun.show && Math.hypot(sun.x-clamp(sun.x,x,x+w),sun.y-clamp(sun.y,y,y+h))<sun.r*(1.08+.39*bloom)) continue;
        if (planets.some(p=>p!==b && p.show && Math.hypot(p.x-clamp(p.x,x,x+w),p.y-clamp(p.y,y,y+h))<p.r+4)) continue;
        if (placed.some(p=>x<p.x+p.w+5 && x+w+5>p.x && y<p.y+p.h+4 && y+h+4>p.y)) continue;
        fit={x,y,w,h};
        break;
      }
      b.label.classList.toggle("eclipsed",!fit);
      if (fit) {
        placed.push(fit);
        const dx=Math.round((fit.x+width/2)*dpr)/dpr-b.left;
        const dy=Math.round((fit.y+height/2)*dpr)/dpr-b.top;
        b.label.style.transform="translate("+dx.toFixed(2)+"px,"+dy.toFixed(2)+"px)";
      }
    }
  }

  // Find room beside the selected globe, preferring a clear view of the Sun.
  function positionCard(b) {
    const w=b.card.offsetWidth, h=b.card.offsetHeight;
    const gap=b.hit/2+5, x=b.left, y=b.top;
    const fits=[
      [x+gap,y-h/2,"right"], [x-w-gap,y-h/2,"left"],
      [x-w/2,y+gap,"bottom"], [x-w/2,y-h-gap,"top"]
    ];
    let best, min=Infinity;
    const obstacles=[...document.querySelectorAll("#byline,.role,.map-toolbar,.local-time,.directory")]
      .map(el=>el.getBoundingClientRect()).filter(box=>box.width && box.height);
    for (const [left,top,side] of fits) {
      const u=clamp(left,9,width-w-9), v=clamp(top,barHeight+12,height-h-9);
      const dist=(cx,cy)=>Math.hypot(cx-clamp(cx,u,u+w),cy-clamp(cy,v,v+h));
      if (dist(x,y)<gap-1) continue;
      let penalty=Math.abs(u-left)+Math.abs(v-top);
      if(sun.show) penalty+=Math.max(0,sun.r*1.3-dist(sun.left,sun.top))*4;
      if (v<barHeight+65 && (u+w>width-185 || u<150)) penalty+=200;
      let overlaps=false;
      for(const box of obstacles){
        if(u<box.right+6 && u+w>box.left-6 && v+h>box.top-6 && v<box.bottom+6){
          penalty+=1500;
          overlaps=true;
        }
      }
      for (const p of planets) {
        if (p!==b && p.show) penalty+=Math.max(0,p.r+4-dist(p.x+width/2,p.y+height/2));
      }
      if (penalty<min) { min=penalty;best={u,v,side,overlaps}; }
    }
    if(!best) best={u:(width-w)/2,v:height-h-18,side:"bottom",overlaps:true};
    sky.classList.toggle("card-overlaps",best.overlaps);
    b.card.style.left=(b.hit/2+Math.round(best.u)-x)+"px";
    b.card.style.top=(b.hit/2+Math.round(best.v)-y)+"px";
    b.card.style.transformOrigin=clamp(x-best.u,0,w)+"px "+clamp(y-best.v,0,h)+"px";
    b.card.dataset.side=best.side;
    if(b.name==="plantpal"){
      const lx=best.side==="left"?w:0, ly=best.side==="top"?h:0;
      const dx=x-best.u-lx, dy=y-best.v-ly;
      b.card.style.setProperty("--lx",lx+"px");
      b.card.style.setProperty("--ly",ly+"px");
      b.card.style.setProperty("--reach",Math.max(0,Math.hypot(dx,dy)-b.r*.79)+"px");
      b.card.style.setProperty("--tilt",Math.atan2(dy,dx)+"rad");
    }
  }

  function paint() {
    if (!frame && visible && renderer && !document.hidden) frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!visible || document.hidden) return;
    if(drawOpening)drawOpening(now);
    const turning=Math.abs(targetYaw-yaw)+Math.hypot(destination.x-walk.x,destination.z-walk.z)+Math.abs(aim-drift)>.001;
    // Hover unfolds the outer petals. Leave the final opening for the click.
    const target=hovering ? .74 : 0;
    if(!flight && !paused && !drag && !turning && !push && approach===1 && target===phase && now-last<29){
      paint(); return;
    }
    const dt=clamp((now-last)/1000,.001,.09);
    last=now;
    if(!paused && !flight?.reverse){
      time+=dt;
      if(selected<0 && !drag && !flight)travel+=dt;
    }
    const k=paused?1:1-Math.exp(-dt*(drag?25:12));
    if(selected<0 && !flight){
      yaw+=(targetYaw-yaw)*k;
      walk.x+=(destination.x-walk.x)*k;
      walk.z+=(destination.z-walk.z)*k;
      drift+=(aim-drift)*k;
    }
    if(flight) updateFlight(now,dt);
    if(flight?.leaving) return;
    if(flight?.body!==sun) phase=paused?target:phase+clamp(target-phase,-dt*1.65,dt*1.65);
    bloom=phase*phase*(3-2*phase);
    movePlanets();
    if(drawOpening){
      opening.style.setProperty('--diameter',2*sun.r+'px');
      opening.style.setProperty('--sun-x',sun.left+'px');
      opening.style.setProperty('--sun-y',sun.top+'px');
    }
    renderer.render(cam,time,bloom,selected);
    if(!paused || flight || drawOpening) paint();
  }
  function motionLabel() {
    const label = paused ? (zh ? "播放动画" : "Play motion") : (zh ? "暂停动画" : "Pause motion");
    pause.setAttribute("aria-label", label);
    pause.title=label;
    pause.querySelector("path").setAttribute("d", paused ? "M5 3 16 10 5 17Z":"M6 4v12m8-12v12");
  }
  const toggle=document.querySelector(".index-toggle");
  const menu=toggle.closest(".directory");
  function showIndex(open) {
    toggle.setAttribute("aria-expanded",open);
    if (!open) light(-1);
  }
  toggle.hidden=false;
  // Work opens the existing orbit directory, including keyboard access to
  // planets currently behind the camera.
  for(const link of document.querySelectorAll('a[href="#projects"]')){
    link.addEventListener('click',event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      scrollTo({top:0,behavior:"instant"});
      project();
      showIndex(true);
      toggle.focus({preventScroll:true});
    });
  }
  function restoreLegacyLink(){
    if(!/^#project-/.test(location.hash))return;
    const name=location.hash.slice(9);
    if(Object.hasOwn(orbits,name)){
      const [x,,z]=orbits[name];
      yaw=targetYaw=Math.atan2(x,28-z);
      paint();
    }
    history.replaceState(history.state,"","#projects");
    scrollTo({top:0,behavior:"instant"});
  }
  restoreLegacyLink();
  addEventListener("hashchange",restoreLegacyLink);
  toggle.addEventListener("click",()=>showIndex(toggle.getAttribute("aria-expanded")!=="true"));
  menu.addEventListener("keydown",e=>{
    if (!["ArrowUp","ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    showIndex(true);
    const start=directory.indexOf(document.activeElement);
    const index=start<0 && e.key==="ArrowUp" ? directory.length-1 : (start+directory.length+(e.key==="ArrowDown"?1:-1))%directory.length;
    directory[index].focus();
  });
  menu.addEventListener("focusout",e=>{
    if(toggle.getAttribute("aria-expanded")==="true" && !menu.contains(e.relatedTarget)) showIndex(false);
  });
  menu.addEventListener("click",e=>{ if(e.target.closest("a")) showIndex(false); });
  document.addEventListener("pointerdown",e=>{
    if(!menu.contains(e.target) && toggle.getAttribute("aria-expanded")==="true") showIndex(false);
  },true);
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && toggle.getAttribute("aria-expanded")==="true") {
      showIndex(false);
      toggle.focus({preventScroll:true});
    }
  });
  pause.hidden=compass.hidden=false;
  pause.addEventListener("click",()=>{
    paused=!paused;
    approach=1;
    motionLabel();
    paint();
  });
  motionLabel();

  function steer(angle,step=0){
    if(flight?.committed) return;
    cancelFlight();
    light(-1);
    hovering=false;
    targetYaw=angle;
    destination.x+=Math.sin(angle)*step;
    destination.z-=Math.cos(angle)*step;
    const factor=Math.max(1,Math.hypot(destination.x,destination.z)/6.5);
    destination.x/=factor;
    destination.z/=factor;
    paint();
  }
  compass.addEventListener("click",()=>{
    aim=0;
    destination.x=destination.z=0;
    steer(Math.round(yaw/TAU)*TAU);
    if(push) scrollTo({top:0,behavior:paused?"instant":"smooth"});
  });
  let blockClick=false;
  sky.addEventListener("pointerdown",e=>{
    blockClick=false;
    if(flight?.committed) return;
    cancelFlight();
    if(!e.isPrimary || e.button || e.target.closest(".map-toolbar,.orbit-card")) return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:targetYaw,lastY:e.clientY,
      candidate:e.pointerType==="mouse"?aimedPlanet(e):null};
  });
  sky.addEventListener("dragstart",e=>e.preventDefault());
  sky.addEventListener("pointermove",e=>{
    if(drag && e.pointerId===drag.id){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved && Math.hypot(dx,dy)<6) return;
      if(!drag.moved){
        drag.moved=true;
        sky.setPointerCapture(e.pointerId);
        sky.classList.add("turning");
        blockClick=true;
        if(drag.candidate && -dy>Math.abs(dx)*1.35) beginFlight(drag.candidate,"drag",1);
        else aim=0;
      }
      if(flight?.mode==="drag"){
        advance(-dy/(.245*height));
        return;
      }
      const step=e.pointerType==="touch"?0:(drag.lastY-e.clientY)/height*23;
      steer(drag.yaw-dx/width*Math.PI*1.24,step);
      drag.lastY=e.clientY;
      return;
    }
    if(e.pointerType==="touch" || drag || flight) return;
    const node=e.target.closest(".satellite");
    const stable=Math.abs(targetYaw-yaw)<.018 && approach>.65;
    if(stable && node && !satellites.inert) light(nodes.indexOf(node));
    hovering=stable && e.target===core;
    if(!node && !paused && !hovering && !e.target.closest(".map-toolbar"))
      aim=(e.clientX/width-.5)*1.8;
    paint();
  });
  function release(e){
    if(e.pointerId!==drag?.id) return;
    if(flight?.mode==="drag" && !flight.committed) advance(0);
    drag=null;
    sky.classList.remove("turning");
    paint();
  }
  for(const event of ["pointerup","pointercancel","lostpointercapture"])
    window.addEventListener(event,release);
  sky.addEventListener("pointerleave",()=>{aim=0;hovering=false;paint();});
  sky.addEventListener("wheel",e=>{
    if(e.ctrlKey || e.metaKey || e.altKey || !e.cancelable || drag) return;
    const unit=e.deltaMode===1?16:e.deltaMode===2?height:1;
    if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){
      if(flight?.committed) return e.preventDefault();
      if(e.target.closest(".orbit-card")) return;
      e.preventDefault();
      cancelFlight();
      steer(targetYaw+e.deltaX*unit*.003);
      return;
    }
    if(!e.deltaY) return;
    if(flight?.committed) return e.preventDefault();
    if(!flight){
      const b=aimedPlanet(e);
      if(!b) return;
      beginFlight(b,"wheel",Math.sign(e.deltaY));
    }
    e.preventDefault();
    advance(flight.goal+flight.direction*e.deltaY*unit/230);
  },{passive:false});
  document.addEventListener("keydown",e=>{
    if(flight && e.key==="Escape"){
      cancelFlight();
      return;
    }
    if(!visible || push>.1 || e.metaKey || e.ctrlKey || e.altKey || e.target.closest(".directory,input,textarea") || e.defaultPrevented) return;
    const key=e.key.toLowerCase();
    const direction={a:-1,d:1,arrowleft:-1,arrowright:1}[key];
    if(!direction && key!=="w" && key!=="s") return;
    e.preventDefault();
    steer(targetYaw+(direction||0)*Math.PI/8,direction?0:key==="w"?1:-1);
  });
  core.addEventListener("pointerleave",()=>{hovering=false;paint();});
  core.addEventListener("click",()=>{
    if(!flight && !core.hidden){
      beginFlight(sun,"sun",1);
      advance(1);
    }
  });
  function light(index){
    if((flight && index>=0) || selected===index) return;
    hint.textContent=index>=0 && planets[index].visible ? (zh?"滚动进入作品":"Scroll to enter") : defaultHint;
    selected=index;
    preview=nodes[index]?.dataset.route || "";
    syncTheme();
    if(index>=0 && planets[index].visible) positionCard(planets[index]);
    else sky.classList.remove("card-overlaps");
    nodes.forEach((el,i)=>{
      el.classList.toggle("lit",i===index && planets[i].visible);
      directory[i].classList.toggle("lit",i===index);
    });
    paint();
  }
  // First tap inspects a planet, second tap opens its case study. Drags never
  // activate the link or the sunflower underneath the initial pointer.
  let touchPreview=false;
  document.addEventListener("pointerdown",e=>{
    if(e.pointerType!=="touch") return;
    const node=e.target.closest(".satellite");
    touchPreview=!!node && node!==nodes[selected];
    light(nodes.indexOf(node));
  },true);
  sky.addEventListener("click",e=>{
    const planet=e.target.closest(".satellite");
    if(e.detail && (blockClick || flight || touchPreview && planet)){
      e.preventDefault();
      e.stopPropagation();
    } else if(planet && renderer && !motion.matches && !flight &&
      !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey){
      e.preventDefault();
      beginFlight(planets[nodes.indexOf(planet)],"click",1);
      advance(1);
    } else if(planet) light(-1);
    touchPreview=blockClick=false;
  },true);
  for(const list of [nodes,directory]) list.forEach((el,i)=>{
    if(list===directory) el.addEventListener("pointerenter",e=>{
      if(e.pointerType!=="touch" && !drag) light(i);
    });
    el.addEventListener("pointerleave",e=>{
      if(e.pointerType!=="touch" && selected===i) light(-1);
    });
    el.addEventListener("pointercancel",()=>light(-1));
    el.addEventListener("focus",()=>{if(el.matches(":focus-visible")) light(i);});
    el.addEventListener("blur",()=>{if(selected===i) light(-1);});
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape") light(-1);
  });
  addEventListener("blur",()=>{drag=null;hovering=false;light(-1);});
  motion.addEventListener("change",()=>{
    approach=1;
    paused=motion.matches;
    aim=drift=0;
    motionLabel();updateLayout();followScroll();paint();
  });
  document.fonts.ready.then(()=>{measureNames();paint();});
  new ResizeObserver(sizeMap).observe(sky);
  new IntersectionObserver(([item])=>{
    visible=item.isIntersecting;
    if(!visible) {cancelFlight(); light(-1);}
    else if(!initialized) {
      initialized=true;
      setup();
    } else paint();
  }).observe(sky);
  window.addEventListener("pageshow",restoreOrbit);
  window.addEventListener("pagehide",()=>{
    drag=null;
    sky.classList.remove("turning");
    cancelFlight();
    phase=bloom=0;
    hovering=false;
  });
  document.addEventListener("visibilitychange",paint);
  sizeMap();

  const scene={planets,rocks,sun,rand,paint};
  async function setup(){
    // Reuse this context in Three. On browsers with 3D disabled, start
    // directly with the 2D sky instead of loading and retrying the 3D renderer.
    if (canvas.getContext("webgl2", {alpha:true,antialias:true,powerPreference:"high-performance"})) {
      try {
        const {createGalaxy}=await import("./galaxy.js?v=7c83fd72e7");
        renderer=createGalaxy(canvas,scene);
      } catch (error) {
        console.warn("Loading the 2D starfield",error);
      }
    }
    if (!renderer) {
      const fresh=canvas.cloneNode(false);
      canvas.replaceWith(fresh);
      const {createGalaxy}=await import("./galaxy-fallback.js?v=355aab6325");
      renderer=createGalaxy(fresh,scene);
    }
    renderer.resize(width,height,dpr);
    paint();
  }
})();
