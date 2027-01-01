(() => {
  const root = document.querySelector('.garden');
  const $ = selector => root.querySelector(selector);
  const stage = $('.stage');
  const copy = $('.projects');
  const projects = [...copy.querySelectorAll('article[data-route]')];
  const count = projects.length;
  if (!count || !window.createSolarGarden) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const route = () => Math.max(0,projects.findIndex(p=>p.dataset.route===location.hash.slice(1)));
  const wrap = i => ((i % count) + count) % count;
  const clamp = (x,min=0,max=1) => Math.max(min,Math.min(max,x));
  const smooth = t => t*t*(3-2*t);
  const pause = $('.motion');
  const marks = projects.map(()=>$('.steps').appendChild(document.createElement('i')));
  // Additional entries can supply a transparent data-cover instead of custom animation.
  for(const project of projects) {
    if(!project.dataset.cover) continue;
    const cover=new Image();
    cover.src=project.dataset.cover;
    cover.alt='';
    cover.hidden=true;
    cover.className='cover';
    stage.append(cover);
    project.cover=cover;
  }
  const renderer = createSolarGarden(stage,wake);
  const alt = document.querySelectorAll('.portfolio-language a');
  const selectLanguage = i => {
    for(const link of alt) link.hash = '#'+projects[i].dataset.route;
  };
  let active = -1, target = route(), position = target;
  let frame = 0, previous = 0, time = 0, idle = 0;
  let stopped = reduce.matches, intro = stopped ? 1 : 0;
  let tween = null, drag = null, automatic = !location.hash, overLink = false;
  const aim = {x:0,y:0,over:0}, gaze = {x:0,y:0,over:0};
  function select(i,update){
    if(i===active && !update)return;
    const hash='#'+projects[i].dataset.route;
    if(update && location.hash!==hash) history.replaceState(history.state,'',hash);
    if(location.hash || update) selectLanguage(i);
    if(i===active)return;
    active=i;
    projects.forEach((p,k)=>{
      p.hidden=k!==i;
      if(p.cover)p.cover.hidden=p.hidden;
      marks[k].classList.toggle('on',k===i);
    });
  }
  function wake(){
    if(!frame&&!document.hidden)frame=requestAnimationFrame(paint);
  }
  function paint(now){
    frame=0;
    const dt=previous ? clamp((now-previous)/1000,0,.08) : 0;
    previous=now;
    if(!stopped){
      time+=dt;
      intro=clamp(intro+dt/1.32);
      for(const k of ['x','y','over']) gaze[k]+=(aim[k]-gaze[k])*(1-Math.exp(-dt*7));
      if(automatic&&!tween&&!drag&&!overLink&&count>1&&intro===1){
        idle+=dt;
        if(idle>8) go(target+1,true);
      }
    }
    if(tween){
      tween.t=clamp(tween.t+dt/tween.duration);
      position=tween.start+(target-tween.start)*smooth(tween.t);
      if(tween.t===1){
        tween=null;
        position=target;
        select(wrap(target),true);
      }
    }
    const nearest=Math.round(position);
    if(wrap(nearest)!==active)select(wrap(nearest),!drag);
    const offset=Math.abs(position-nearest)*2;
    const open=smooth(1-offset)*smooth(intro);
    const opacity=clamp((1-offset)*2.4);
    copy.style.opacity=opacity;
    copy.inert=opacity<.4;
    copy.style.translate='0 '+(22*(nearest-position))+'px';
    renderer.render({
      time,open,twist:position*Math.PI*1.5+(intro-1)**3*1.88,
      art:projects[active].dataset.art, cover:projects[active].cover,
      aimX:gaze.x,aimY:gaze.y,over:gaze.over});
    if(!stopped||tween) wake();
  }
  function go(next,auto=false){
    if(count<2)return;
    idle=0;
    automatic=auto;
    target=next;
    if(stopped){
      position=target;
      tween=null;
      select(wrap(target),true);
    }else {
      const duration=Math.min(1.5,.29+Math.abs(target-position)*(auto?1.21:1.02));
      tween={start:position,t:0,duration};
    }
    wake();
  }
  function step(by){ if(!drag)go(target+by); }
  function setPaused(value){
    stopped=value;
    intro=1;
    if(stopped){
      if(tween)select(wrap(target),true);
      position=target; tween=null;
    } else {idle=0;automatic=true}
    pause.setAttribute('aria-pressed',String(stopped));
    pause.setAttribute('aria-label',stopped?(zh?'播放动画':'Play animation'):(zh?'暂停动画':'Pause animation'));
    wake();
  }
  pause.addEventListener('click',()=>setPaused(!stopped));
  reduce.addEventListener('change',()=>setPaused(reduce.matches));
  $('.next').addEventListener('click',()=>step(1));
  $('.previous').addEventListener('click',()=>step(-1));
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||drag||e.repeat)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();
      step(e.key==='ArrowRight'?1:-1);
    }
  });
  // Grabbing the disc winds the flower closed. The halfway point is the sun.
  stage.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||drag||count<2)return;
    drag={id:e.pointerId,x:e.clientX,start:position,moved:false};
    stage.setPointerCapture(e.pointerId);
    idle=0;
  });
  function aimAt(e){
    const rect=stage.getBoundingClientRect(), css=getComputedStyle(stage);
    const size=Math.min(rect.width*.36,rect.height*.4);
    aim.x=clamp((e.clientX-rect.left-rect.width*parseFloat(css.getPropertyValue('--cx'))/100)/size,-1,1);
    aim.y=clamp((e.clientY-rect.top-rect.height*parseFloat(css.getPropertyValue('--cy'))/100)/size,-1,1);
    aim.over=1;
  }
  const leave=()=>{aim.x=aim.y=aim.over=0};
  stage.addEventListener('pointerleave',leave);
  stage.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return;
    aimAt(e);
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved&&Math.abs(dx)>6){
      drag.moved=true;
      drag.start=position;
      automatic=false;
      tween=null;
      intro=1;
    }
    if(!drag.moved||stopped||count<2)return;
    position=drag.start-clamp(dx/Math.min(stage.clientWidth*.64,550),-.93,.93);
    wake();
  });
  stage.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    const moved=drag.moved || Math.abs(dx)>6;
    const origin=Math.round(drag.start);
    drag=null;
    if(e.pointerType==='touch')leave();
    if(moved) go(origin+(Math.abs(dx)>Math.min(stage.clientWidth*.12,65)?-Math.sign(dx):0));
    else if(!tween)step(1);
  });
  function cancel(e){
    if(!drag||drag.id!==e.pointerId)return;
    const n=Math.round(drag.start);
    drag=null;leave();go(n);
  }
  stage.addEventListener('pointercancel',cancel);
  stage.addEventListener('lostpointercapture',cancel);
  document.addEventListener('visibilitychange',()=>{previous=0;wake()});
  window.addEventListener('hashchange',()=>{
    const next=route();
    if(next!==active)go(next);
  });
  for(const link of document.querySelectorAll('.open,.controls button,.site-header a')){
    link.addEventListener('pointerenter',()=>{overLink=true;idle=0});
    link.addEventListener('pointerleave',()=>{overLink=false});
    link.addEventListener('focus',()=>{automatic=false});
  }
  root.classList.add('live');
  $('.controls').hidden=$('.hint').hidden=count<2;
  pause.hidden=false;
  if(stopped)setPaused(true);
  select(wrap(target),false);
  function size(){renderer.resize();wake()}
  size();
  new ResizeObserver(size).observe(stage);
})();
