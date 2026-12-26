(() => {
  const desk = document.querySelector('.table');
  const hint = document.querySelector('#desk-hint');
  const reset = document.querySelector('.tidy');
  const sound = document.querySelector('.sound');
  const audio = document.querySelector('audio');
  const petals = document.querySelector('.petals');
  const small = matchMedia('(max-width:850px) and (min-height:561px), (orientation:portrait)');
  const quiet = matchMedia('(prefers-reduced-motion:reduce)');
  const zh = document.documentElement.lang.startsWith('zh');
  const copy = (en, cn) => zh ? cn : en;
  const instruction = hint.textContent;
  const pieces = [...desk.querySelectorAll('.piece')].map((el,i) => {
    el.draggable = false;
    const piece = {el, index:i, x:0, y:0, angle:0, vx:0, vy:0, lift:1, tilt:0, z:i+1};
    el.style.zIndex = piece.z;
    return piece;
  });
  const album = desk.querySelector('.disc');
  const flower = pieces.find(p => p.el.id === 'fleura');
  const record = pieces.find(p => p.el.id === 'sway');
  const hand = pieces.find(p => p.el.classList.contains('hand'));
  const card = pieces.find(p => p.el.classList.contains('postcard'));
  const clamp = (x, low, high) => Math.max(low,Math.min(x,high));
  let width, height, drag, depth = pieces.length;
  let frame = 0, previous = 0, angle = 0, spin = 0, playing = false;
  let highlighted, first = true, mutedClick, party = 0;
  const sun=pieces.find(p=>p.el.classList.contains('sun'));
  const pencil=desk.querySelector('.pencil');
  const done=document.querySelector('.done');
  const field=desk.querySelector('.field');
  const ctx=field.getContext('2d');
  const satellites=pieces.filter(p=>p!==sun);
  const tau=2*Math.PI;
  let ambientTimer=0, drawing=false, orbit=false, phase=0, lastPaint=0, orbitBlend=0;
  const dust=Array.from({length:205},()=>[Math.random(),Math.random(),Math.random()]);
  const sparks=[];
  function flare(x,y,amount=20,color='#65fcff') {
    if (quiet.matches) return;
    for (let i=0;i<amount && sparks.length<96;i++) {
      const a=Math.random()*tau, r=14+Math.random()*Math.min(height,width)*.23;
      sparks.push({x,y,dx:r*Math.cos(a),dy:r*Math.sin(a),start:performance.now(),color});
    }
    wake();
  }
  function fitField() {
    const dpr=Math.min(devicePixelRatio,2,2880/Math.max(width,height));
    field.width=Math.round(width*dpr);field.height=Math.round(height*dpr);
    ctx.setTransform(field.width/width,0,0,field.height/height,0,0);
  }
  function paint(t) {
    const sec=quiet.matches?0:t/1000;
    const x=sun.x, y=sun.y;
    ctx.clearRect(0,0,width,height);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const [a,b,c] of dust) {
      const r=.4+c*1.6;
      ctx.fillStyle=c>.9?'#fff3d4':'#90dfff';
      ctx.globalAlpha=.33+.25*Math.sin(c*137+sec*1.7);
      ctx.fillRect(a*width,b*height,r,r);
    }
    ctx.globalAlpha=1;
    const r=sun.padX;
    const halo=ctx.createRadialGradient(x,y,r*.5,x,y,r*2.95);
    halo.addColorStop(0,'#ffc43145');halo.addColorStop(.27,'#61e6ff25');halo.addColorStop(1,'#3868cf00');
    ctx.fillStyle=halo;ctx.fillRect(x-r*3,y-r*3,r*6,r*6);
    const o=orbitBlend;
    for(let i=0;i<3;i++){
      const angle=(i-1)*.33*(1-o);
      const rx=width*((.23+i*.11)*(1-o)+.39*o);
      const ry=height*((.19+i*.085)*(1-o)+.36*o);
      const speed=(i===1?-1:1)*(.09+.018*i+o*.33);
      const u=sec*speed+1.02+i*4.2;
      ctx.save();
      ctx.translate(x,y);ctx.rotate(angle);
      ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,0,tau);
      ctx.lineWidth=.85;ctx.strokeStyle=['#6fdcff48','#b7b9ff54','#8edff34a'][i];ctx.stroke();
      const color=i===1?'#cf96ff':'#52f5ff';
      ctx.strokeStyle=ctx.shadowColor=color;ctx.shadowBlur=9;
      for(let j=0;j<14;j++) {
        ctx.globalAlpha=(14-j)/20;
        const a=u-j*.017;
        ctx.beginPath();ctx.ellipse(0,0,rx,ry,0,a-.018,a);ctx.stroke();
      }
      ctx.globalAlpha=1;ctx.fillStyle='#f6ffff';
      ctx.beginPath();ctx.arc(Math.cos(u)*rx,Math.sin(u)*ry,2,0,tau);ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(x,y);ctx.rotate(sec*.22);
    ctx.strokeStyle='#7be8ff99';ctx.lineWidth=1;
    ctx.beginPath();
    for(let i=0;i<72;i++){
      const a=i*tau/72;
      const rr=r*(i%6?1.31:1.39);
      ctx.moveTo(r*1.26*Math.cos(a),r*1.26*Math.sin(a));
      ctx.lineTo(rr*Math.cos(a),rr*Math.sin(a));
    }
    ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,r*1.17,0,tau);ctx.strokeStyle='#84c9ec50';ctx.stroke();
    ctx.restore();
    const target=drag?.p || highlighted;
    if(target && target!==sun) {
      const color=target.el.href?.includes('fleura')?'#ffabcc':'#7adfff';
      const dx=target.x-x,dy=target.y-y;
      ctx.strokeStyle=ctx.shadowColor=color;ctx.shadowBlur=7;ctx.lineWidth=1.5;
      ctx.setLineDash([5,6]);ctx.lineDashOffset=-sec*44;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+dx*.5-dy*.18,y+dy*.5+dx*.18,target.x,target.y);ctx.stroke();
      ctx.setLineDash([]);
    }
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i],u=Math.max(0,(t-p.start)/740);
      if(u>=1||quiet.matches){sparks.splice(i,1);continue}
      ctx.globalAlpha=1-u;ctx.fillStyle=ctx.shadowColor=p.color;ctx.shadowBlur=6;
      ctx.fillRect(p.x+p.dx*(1-(1-u)**3),p.y+p.dy*(1-(1-u)**3),2.6,2.6);
    }
    ctx.restore();
  }
  function orbitMode(on) {
    orbit=on;
    sun.el.setAttribute('aria-pressed',String(on));
    sun.el.setAttribute('aria-label',on?copy('Pause orbit','暂停环绕'):copy('Start orbit','开启环绕'));
    sun.el.querySelector('.orbit-label').textContent=on?copy('Pause','暂停'):copy('Orbit','环绕');
    if (!drawing) hint.textContent=on?copy('Pick an object to stop it.','抓住物件，让它停下来。'):instruction;
    if (on) {
      phase=0;
      satellites.sort((a,b)=>Math.atan2(a.y-height/2,a.x-width/2)-Math.atan2(b.y-height/2,b.x-width/2));
      for (const p of pieces) {p.travel=null;p.vx=p.vy=0}
      lift(sun);
      flare(sun.x,sun.y,42,'#ffce38');
    }
    wake();
  }
  function shiftOrbit(dt) {
    if(!orbit)return;
    phase+=dt*.32;
    const ease=1-Math.exp(-dt*5.2);
    sun.x+=(width*.5-sun.x)*ease;sun.y+=(height*.5-sun.y)*ease;
    satellites.forEach((p,i)=>{
      const a=phase+(i+.5)*tau/satellites.length-Math.PI;
      const x=width*(.5+.39*Math.cos(a)),y=height*(.5+.36*Math.sin(a));
      p.x+=(x-p.x)*ease;p.y+=(y-p.y)*ease;
    });
  }
  function stir(p){
    if(quiet.matches)return;
    for(const delay of [0,165,285]){
      const wave=document.createElement('i');
      p.el.append(wave);
      wave.animate([{transform:'scale(.01)',opacity:1},{transform:'scale(1)',opacity:0}],{duration:850,delay,fill:'both'}).onfinish=()=>wave.remove();
    }
    p.el.querySelector('img').animate([{transform:'rotate(0)'},{transform:'rotate(15deg)'},{transform:'rotate(-9deg)'},{transform:'rotate(0)'}],{duration:590});
    flare(p.x,p.y,24,'#ffce38');
  }
  const links=[...document.querySelectorAll('.project-keys a')];
  for(const a of links) {
    const p=pieces.find(v=>v.el.id===a.dataset.route);
    if(!p)continue;
    for(const ev of ['pointerenter','focus']) a.addEventListener(ev,()=>{p.el.classList.add('lit');show(p)});
    for(const ev of ['pointerleave','blur']) a.addEventListener(ev,()=>{p.el.classList.remove('lit');show()});
  }
  desk.addEventListener('pointermove',e=>{
    if(quiet.matches)return;
    const box=desk.getBoundingClientRect();
    const dx=e.clientX-box.left-sun.x,dy=e.clientY-box.top-sun.y;
    const scale=13/Math.max(80,Math.hypot(dx,dy));
    sun.el.style.setProperty('--ex',dx*scale+'%');
    sun.el.style.setProperty('--ey',dy*scale+'%');
  });
  desk.addEventListener('pointerleave',()=>{
    sun.el.style.setProperty('--ex','0%');sun.el.style.setProperty('--ey','0%');
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if (drawing) penMode(false);if(orbit)orbitMode(false)}
  });

  // Draw in mat coordinates so a resize never erases a sketch.
  const inkLayer = (() => {
    const paper = desk.querySelector('.ink');
    const ctx = paper.getContext('2d');
    let pointer = null, stroke, rect, w = 0, h = 0;
    const strokes = [];
    function mark(x, y) {
      ctx.beginPath();
      ctx.arc(x, y, 1.55, 0, Math.PI*2);
      ctx.fill();
    }
    function segment(points, i, finish = false) {
      const [x,y] = points[i];
      if (!i) { mark(x*w, y*h); return; }
      const [px,py] = points[i-1];
      const [ax,ay] = points[Math.max(0,i-2)];
      const mx = (px+x)*w/2, my = (py+y)*h/2;
      ctx.beginPath();
      if (finish) {
        ctx.moveTo(mx,my);
        ctx.lineTo(x*w,y*h);
      } else {
        ctx.moveTo((ax+px)*w/2,(ay+py)*h/2);
        ctx.quadraticCurveTo(px*w,py*h,mx,my);
      }
      ctx.stroke();
    }
    function fit() {
      if (!drawing && !strokes.length) return;
      rect = paper.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dpr = Math.min(devicePixelRatio || 1, 3, 4096/Math.max(rect.width,rect.height));
      const width = Math.round(rect.width*dpr), height = Math.round(rect.height*dpr);
      if (w && paper.width===width && paper.height===height) return;
      w = rect.width; h = rect.height;
      paper.width = width; paper.height = height;
      ctx.setTransform(width/w,0,0,height/h,0,0);
      const light = ctx.createLinearGradient(w*.08,h*.22,w*.92,h*.78);
      light.addColorStop(0,'#8bffd9');
      light.addColorStop(.38,'#83f6ff');
      light.addColorStop(.7,'#96b9ff');
      light.addColorStop(1,'#d4a4ff');
      ctx.strokeStyle = ctx.fillStyle = light;
      ctx.lineWidth = 2.1;
      ctx.lineCap = ctx.lineJoin = 'round';
      for (const line of strokes) {
        for (let i=0; i<line.length; i++) segment(line,i);
        if (line.length>1 && line!==stroke) segment(line,line.length-1,true);
      }
    }
    function sample(e) {
      const x=(e.clientX-rect.left)/rect.width, y=(e.clientY-rect.top)/rect.height;
      const prev=stroke[stroke.length-1];
      if (prev && Math.hypot((x-prev[0])*w,(y-prev[1])*h)<.75) return;
      stroke.push([x,y]);
      segment(stroke,stroke.length-1);
    }
    function stop(e) {
      if (pointer===null || (e && e.pointerId!==pointer)) return;
      if (e?.type==='pointerup') sample(e);
      if (stroke.length>1) segment(stroke,stroke.length-1,true);
      if (paper.hasPointerCapture(pointer)) paper.releasePointerCapture(pointer);
      pointer=null; stroke=null;
    }
    paper.addEventListener('pointerdown', e=>{
      if (!drawing || !e.isPrimary || e.button!==0 || pointer!==null) return;
      e.preventDefault();
      fit();
      paper.setPointerCapture(e.pointerId);
      pointer=e.pointerId;
      stroke=[];
      strokes.push(stroke);
      sample(e);
    });
    paper.addEventListener('pointermove', e=>{
      if (e.pointerId!==pointer) return;
      const series=e.getCoalescedEvents?.();
      if (series) for (const event of series) sample(event);
      sample(e);
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture']) paper.addEventListener(event,stop);
    paper.addEventListener('contextmenu', e=>e.preventDefault());
    new ResizeObserver(fit).observe(paper);
    window.addEventListener('resize',fit);
    done.addEventListener('click',()=>penMode(false));
    return {fit, stop, clear() {
      stop();
      strokes.length=0;
      ctx.clearRect(0,0,w,h);
    }};
  })();
  function clearInk() { inkLayer.clear() }
  function penMode(on) {
    inkLayer.stop();
    if (on && orbit) orbitMode(false);
    drawing=Boolean(on);
    desk.classList.toggle('drawing',drawing);
    pencil.setAttribute('aria-pressed',String(drawing));
    done.hidden=!drawing;
    for (const {el} of pieces) el.inert=drawing;
    if (drawing) {
      inkLayer.fit();
      done.focus({preventScroll:true});
    }
    else if (document.activeElement===done) pencil.focus({preventScroll:true});
    hint.textContent=drawing ? copy('Draw on the mat.','在桌垫上随手画。') : instruction;
  }

  function wake() { if (!frame && !document.hidden) frame = requestAnimationFrame(update) }
  function point(p, x, y) {
    return [clamp(x,p.padX,width-p.padX),clamp(y,p.padY,height-p.padY)];
  }
  function draw(p) {
    // Avoid invalidating transforms of stationary objects on each star-field frame.
    const poseKey = [p.x.toFixed(2),p.y.toFixed(2),(p.angle+p.tilt).toFixed(2),p.lift.toFixed(4)];
    if (p.rendered && poseKey.every((value,i)=>value===p.rendered[i])) return;
    p.rendered=poseKey;
    const style = p.el.style;
    style.setProperty('--x',poseKey[0]+'px');
    style.setProperty('--y',poseKey[1]+'px');
    style.setProperty('--angle',poseKey[2]+'deg');
    style.setProperty('--zoom',poseKey[3]);
  }
  function lift(p) {
    if (depth>400) {
      [...pieces].sort((a,b)=>a.z-b.z).forEach((item,i)=>item.el.style.zIndex=item.z=i+1);
      depth=pieces.length;
    }
    p.el.style.zIndex=p.z=++depth;
  }
  // Positions are relative to the desk. Extra links without authored poses
  // get a spot on the perimeter without requiring a new row or a new layout.
  function pose(p) {
    const slot = small.matches ? p.el.dataset.small : p.el.dataset.pose;
    if (slot) return slot.split(' ').map(Number);
    const t = p.index * 2.39996;
    return [50+36*Math.sin(t),50+33*Math.cos(t),Math.sin(t)*15];
  }
  function restore(animate,shuffle=false) {
    const slots = pieces.map(pose);
    if (shuffle) {
      for (let i=slots.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*i);
        [slots[i],slots[j]]=[slots[j],slots[i]];
      }
    }
    highlighted=undefined;if(!drawing)hint.textContent=instruction;
    depth=pieces.length;
    pieces.forEach((p,i)=>{
      const [x,y,a]=slots[i];
      const [tx,ty]=point(p,width*x/100,height*y/100);
      const endAngle=shuffle?Math.random()*54-27:a;
      p.el.style.zIndex=p.z=i+1;
      p.vx=p.vy=0;
      if (animate && !quiet.matches) {
        p.travel={fromX:p.x,fromY:p.y,fromA:p.angle,tx,ty,endAngle,start:performance.now()+25*i};
      } else {
        Object.assign(p,{x:tx,y:ty,angle:endAngle,tilt:0,lift:1,travel:null});
        draw(p);
      }
    });
    if (shuffle && !quiet.matches) spin = 315;
    else if (!playing) {angle=0;spin=0}
    wake();
  }
  function resize() {
    const w=desk.clientWidth,h=desk.clientHeight;
    if (w===width && h===height) return;
    width=w;height=h;fitField();
    if (orbit) orbitMode(false);
    pieces.forEach(p=>{
      p.padX=Math.min(width*.43,p.el.offsetWidth*.49);
      p.padY=Math.min(height*.43,p.el.offsetHeight*.49);
    });
    restore(false);
    if(first) {
      first=false;
      if (!quiet.matches) pieces.forEach((p,i)=>{
        p.travel={fromX:p.x+(p.x-width/2)*.16,fromY:p.y-36,fromA:p.angle+(i%2 ? -14 : 16),tx:p.x,ty:p.y,endAngle:p.angle,start:performance.now()+i*33};
      });
    }
  }
  function update(t) {
    frame=0;
    const dt=Math.min(1/24,(t-previous)/1000||1/60);
    previous=t;
    const smooth=quiet.matches?1:1-Math.exp(-dt*15);
    let moving=false;
    orbitBlend+=((orbit?1:0)-orbitBlend)*smooth;
    if(Math.abs(orbitBlend-(orbit?1:0))>.002) moving=true;
    shiftOrbit(dt);
    for (const p of pieces) {
      const held=drag?.p===p && drag.moved;
      const near=highlighted===p && !drag && !p.travel;
      const goal=(quiet.matches?1:held?1.095:near?1.043:1)*(p===sun?1:1-orbitBlend*.36);
      const tip=quiet.matches?0:held?clamp(drag.vx*.009,-11,11):near?(p.angle<0?3:-3):0;
      if (p.travel) {
        const f=p.travel;
        const u=quiet.matches?1:clamp((t-f.start)/590,0,1);
        const mix=1-Math.pow(1-u,3);
        p.x=f.fromX+(f.tx-f.fromX)*mix;
        p.y=f.fromY+(f.ty-f.fromY)*mix-28*Math.sin(u*Math.PI);
        p.angle=f.fromA+(f.endAngle-f.fromA)*mix;
        if (u===1) p.travel=null;
        moving=true;
      } else if (!held && Math.hypot(p.vx,p.vy)>3 && !quiet.matches) {
        const x=p.x+p.vx*dt,y=p.y+p.vy*dt;
        [p.x,p.y]=point(p,x,y);
        const friction=Math.exp(-dt*6.8);
        p.vx*=friction*(p.x===x ? 1 : -.32);
        p.vy*=friction*(p.y===y ? 1 : -.32);
        p.angle+=p.vx*.033*dt;
        moving=true;
      }
      p.lift+=(goal-p.lift)*smooth;
      p.tilt+=(tip-p.tilt)*smooth;
      if (Math.abs(p.lift-goal)>.001 || Math.abs(p.tilt-tip)>.08) moving=true;
      draw(p);
    }
    if (!quiet.matches) {
      const rate=playing ? 99 : highlighted?.el.id==='sway'?24:0;
      spin+=(rate-spin)*(1-Math.exp(-dt*3.8));
      angle+=spin*dt;
      if (!rate && Math.abs(spin)<18) angle-=Math.atan2(Math.sin(angle*Math.PI/180),Math.cos(angle*Math.PI/180))*180/Math.PI*smooth*.35;
      if (Math.abs(spin)>.3 || Math.abs(Math.sin(angle*Math.PI/360))>.001) moving=true;
    }
    const rotation='rotate('+angle.toFixed(2)+'deg)';
    if (album.style.transform!==rotation) album.style.transform=rotation;
    if (playing && !quiet.matches) {
      const rate=drag?.moved && (drag.p===record || cue(drag.p)===record) ? clamp(1+drag.vx*.0006,.55,1.75) : 1;
      if (Math.abs(audio.playbackRate-rate)>.012) audio.playbackRate=rate;
    }
    if (quiet.matches || moving || orbit || t-lastPaint>34 || drag || sparks.length) {
      paint(t);lastPaint=t;
    }
    if (moving || orbit || drag || sparks.length) wake();
    else if (!quiet.matches && !ambientTimer) {
      ambientTimer=setTimeout(()=>{ ambientTimer=0;wake() },40);
    }
  }
  function show(p) {
    if (drag || drawing) return;
    highlighted=p;
    for(const a of links) a.classList.toggle('lit',Boolean(p?.el.href?.includes('case-'+a.dataset.route)));
    hint.textContent=p?.el.getAttribute('aria-label') || (orbit?copy('Pick an object to stop it.','抓住物件，让它停下来。'):instruction);
    wake();
  }
  function cue(p) {
    if (p===hand && Math.hypot(hand.x-record.x,hand.y-record.y)<record.padX) return record;
    if ((p===flower||p===card) && Math.hypot(flower.x-card.x,flower.y-card.y)<card.padX) return card;
    return null;
  }
  function celebrate(p) {
    if (quiet.matches) return;
    const target=cue(p);
    if (target===record) {
      spin=1080;
      ripple(record);
      wake();
    }
    if (target===card) scatter(card.x,card.y,24);
  }
  function tossHint(p) {
    const next=p===hand ? copy('Drag the hand over the record.','把手拖到唱片上。')
      : p===flower ? copy('Drop the bouquet on the postcard.','把花束放在明信片上。')
      : copy('Let go to toss.','松手抛出。');
    if (hint.textContent!==next) hint.textContent=next;
  }
  function ripple(p) {
    if (quiet.matches) return;
    for (const delay of [0,140,280]) {
      const wave = document.createElement('i');
      wave.style.cssText='position:absolute;inset:0;border-radius:50%;border:2px solid #f36d21;pointer-events:none';
      p.el.append(wave);
      wave.animate([{transform:'scale(.98)',opacity:.9},{transform:'scale(1.42)',opacity:0}],
        {delay,duration:760,easing:'ease-out',fill:'backwards'}).onfinish=()=>wave.remove();
    }
  }
  function scatter(x,y,n) {
    if (quiet.matches) return;
    for (let i=0; i<n && petals.childElementCount<45;i++) {
      const el=document.createElement('i');
      el.style.cssText='left:'+x+'px;top:'+y+'px;z-index:'+(depth+1);
      petals.append(el);
      const a=i*2.4+Math.random();
      const dx=(.14+Math.random()*.19)*Math.min(width,height)*Math.cos(a);
      const dy=height*.19*Math.sin(a);
      const frames=Array.from({length:18},(_,j)=>{
        const s=j/17;
        return {transform:'translate('+(dx*(1-(1-s)**3))+'px,'+(s*dy+height*(s*s*.4-.22*s))+'px) rotate('+(a+s*5)+'rad) rotateX('+(s*8+a)+'rad)',opacity:Math.min(1,(1-s)*4)};
      });
      el.animate(frames,{duration:1100+Math.random()*800}).onfinish=()=>el.remove();
    }
  }
  for (const p of pieces) {
    const el=p.el;
    el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(p)});
    el.addEventListener('pointerleave',()=>{if(highlighted===p)show()});
    el.addEventListener('focus',()=>{ if (el.matches(':focus-visible')) { lift(p);show(p) } });
    el.addEventListener('blur',()=>{if(highlighted===p)show()});
    el.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||drag)return;
      if (orbit && p!==sun) orbitMode(false);
      mutedClick=null;
      p.travel=null;p.vx=p.vy=0;
      drag={p,id:e.pointerId,startX:e.clientX,startY:e.clientY,dx:p.x-e.clientX,dy:p.y-e.clientY,t:performance.now(),vx:0,vy:0,moved:false};
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId || drag.p!==p)return;
      const d=drag;
      if(!d.moved) {
        if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)<(e.pointerType==='touch'?9:5))return;
        if (orbit) orbitMode(false);
        d.moved=true;lift(p);el.classList.add('held');
        tossHint(p);
      }
      const now=performance.now(),dt=Math.max(8,now-d.t);
      const [x,y]=point(p,e.clientX+d.dx,e.clientY+d.dy);
      d.vx=.4*d.vx+.6*(x-p.x)*1000/dt;
      d.vy=.4*d.vy+.6*(y-p.y)*1000/dt;
      if (p===record && !quiet.matches) {angle+=(x-p.x)*.95;spin=clamp(d.vx*.45,-480,480)}
      if (p===flower && now-party>95 && Math.hypot(d.vx,d.vy)>280) {
        scatter(x,y-p.padY*.38,3);party=now;
      }
      p.x=x;p.y=y;d.t=now;
      if(now-(p.lastTrail||0)>35){flare(x,y,2,p===flower?'#ff92c4':'#65e7ff');p.lastTrail=now}
      if (cue(p)===record && !quiet.matches) {
        spin=clamp(d.vx*.5,-620,620);
        angle+=spin*dt/1000;
      }
      draw(p);wake();
    });
    function release(e) {
      if(drag?.p!==p||drag.id!==e.pointerId)return;
      const d=drag;drag=null;
      if(d.moved) {
        mutedClick=el;
        if(e.type==='pointerup'){
          const gain=quiet.matches ? 0 : Math.max(0,1-(performance.now()-d.t)/115);
          p.vx=clamp(d.vx*gain,-1550,1550);
          p.vy=clamp(d.vy*gain,-1450,1450);
          if (p===flower) scatter(p.x,p.y-p.padY*.35,12);
          celebrate(p);
        }
        el.classList.remove('held');
        show();
      }
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,release);
    el.addEventListener('click',e=>{
      if (mutedClick===el && e.detail) {e.preventDefault(); mutedClick=null;return}
      if (p===sun) {
        if(quiet.matches) restore(false,true);
        else orbitMode(!orbit);
      } else if(el===pencil) penMode(!drawing);
      else if(el.classList.contains('mug')) stir(p);
    });
    el.addEventListener('keydown',e=>{
      const step=e.shiftKey?54:16;
      const keys={ArrowUp:[0,-step],ArrowDown:[0,step],ArrowLeft:[-step,0],ArrowRight:[step,0]};
      if (!Object.hasOwn(keys,e.key)) return;
      if(orbit)orbitMode(false);
      e.preventDefault();p.vx=p.vy=0;p.travel=null;
      const [dx,dy]=keys[e.key];
      const wasOverTarget=cue(p);
      [p.x,p.y]=point(p,p.x+dx,p.y+dy);
      if (!wasOverTarget) celebrate(p);
      draw(p);
    });
  }
  reset.addEventListener('click',()=>{
    if (orbit) orbitMode(false);
    penMode(false);clearInk();restore(true);
  });
  function sync(error=false) {
    playing=!audio.paused&&!error;
    sound.setAttribute('aria-pressed',String(playing));
    sound.querySelector('span').textContent=error ? copy('Retry sound','重试播放'):playing ? copy('Sound on','声音已开'):copy('Sound off','声音已关');
    wake();
  }
  sound.addEventListener('click',()=>{
    if(audio.paused)audio.play().catch(e=>{if(e.name!=='AbortError')sync(true)});
    else audio.pause();
  });
  audio.addEventListener('play',()=>sync());
  audio.addEventListener('pause',()=>sync());
  window.addEventListener('pagehide',()=>audio.pause());
  window.addEventListener('pageshow',wake);
  document.addEventListener('visibilitychange',()=>document.hidden?audio.pause():wake());
  function motionMode(){
    if(orbit)orbitMode(false);
    if (quiet.matches) {audio.playbackRate=1;angle=spin=0}
    sun.el.setAttribute('aria-label',quiet.matches?copy('Shuffle the desk','打乱桌面'):copy('Start orbit','开启环绕'));
    sun.el.querySelector('.orbit-label').textContent=quiet.matches?copy('Shuffle','打乱'):copy('Orbit','环绕');
    wake();
  }
  quiet.addEventListener('change',motionMode);
  motionMode();
  new ResizeObserver(resize).observe(desk);
  small.addEventListener('change',()=>{width=0;resize()});
  resize();
})();
