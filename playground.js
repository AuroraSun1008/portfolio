(() => {
  const desk = document.querySelector('.table');
  const hint = document.querySelector('#desk-hint');
  const reset = document.querySelector('.tidy');
  const sound = document.querySelector('.sound');
  const audio = document.querySelector('audio');
  const petals = document.querySelector('.petals');
  const small = matchMedia('(max-width:760px) and (min-height:551px), (orientation:portrait)');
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
  function wake() { if (!frame && !document.hidden) frame = requestAnimationFrame(update) }
  function point(p, x, y) {
    return [clamp(x,p.padX,width-p.padX),clamp(y,p.padY,height-p.padY)];
  }
  function draw(p) {
    const style = p.el.style;
    style.setProperty('--x',p.x.toFixed(2)+'px');
    style.setProperty('--y',p.y.toFixed(2)+'px');
    style.setProperty('--angle',(p.angle+p.tilt).toFixed(2)+'deg');
    style.setProperty('--zoom',p.lift.toFixed(4));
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
    highlighted=undefined;hint.textContent=instruction;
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
    width=w;height=h;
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
    for (const p of pieces) {
      const held=drag?.p===p && drag.moved;
      const near=highlighted===p && !drag && !p.travel;
      const goal=quiet.matches?1:held?1.095:near?1.043:1;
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
    album.style.transform='rotate('+angle+'deg)';
    if(moving) wake();
  }
  function show(p) {
    if (drag) return;
    highlighted=p;
    hint.textContent=p?.el.getAttribute('aria-label') || instruction;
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
      if (el.classList.contains('sun')) restore(true,true);
    });
    el.addEventListener('keydown',e=>{
      const step=e.shiftKey?54:16;
      const keys={ArrowUp:[0,-step],ArrowDown:[0,step],ArrowLeft:[-step,0],ArrowRight:[step,0]};
      if (!Object.hasOwn(keys,e.key)) return;
      e.preventDefault();p.vx=p.vy=0;p.travel=null;
      const [dx,dy]=keys[e.key];
      const wasOverTarget=cue(p);
      [p.x,p.y]=point(p,p.x+dx,p.y+dy);
      if (!wasOverTarget) celebrate(p);
      draw(p);
    });
  }
  reset.addEventListener('click',()=>restore(true));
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
  quiet.addEventListener('change',wake);
  new ResizeObserver(resize).observe(desk);
  small.addEventListener('change',()=>{width=0;resize()});
  resize();
})();
