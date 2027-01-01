// Keep the authored case in document order. Only the opening shot has a camera.
(() => {
  const main=document.querySelector('.plantpal-shell');
  const hero=main.querySelector('#overview');
  const zh=document.documentElement.lang.startsWith('zh');
  const t=(en,cn)=>zh?cn:en;
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const sections=[...main.querySelectorAll(':scope > section')];
  const ids=['overview','story','problem','research','design','iteration','build','demo','system','impact'];
  sections.forEach((el,i)=>el.id=ids[i]);
  const entry=document.createElement('div');
  entry.className='arrival';
  entry.innerHTML='<div class="dew-window" aria-hidden="true"><div></div></div><div class="clearing"><p>'+t('PlantPal / Project overview','PlantPal / 项目概览')+'</p></div>';
  hero.after(entry);
  entry.lastChild.id='brief';
  entry.lastChild.append(hero.querySelector('dl'));
  hero.querySelector('a[href="#story"]').href='#brief';
  const guide=document.createElement('nav');
  guide.className='trail-guide';
  guide.setAttribute('aria-label',t('Case chapters','项目章节'));
  const names=zh?['概览','问题','研究','设计','迭代','开发','产品演示','反思']:['Overview','Problem','Research','Design','Iteration','Build','Demo','Reflection'];
  const targets=[1,2,3,4,5,6,7,9].map((n,i)=>{
    const a=document.createElement('a');
    a.href='#'+ids[n];
    a.textContent=names[i];
    guide.append(a);
    return sections[n];
  });
  entry.after(guide);

  const bar=document.querySelector('.site-header');
  const progress=document.createElement('div');
  progress.className='trail-progress';
  guide.after(progress);
  const cue=document.createElement('a');
  cue.className='follow-vein';
  cue.href='#brief';
  cue.textContent=t('Scroll along the vein ↓','向下滑动，沿叶脉探索 ↓');
  hero.append(cue);
  const flow=main.querySelector('.pp-choices');
  const hint=document.createElement('p');
  hint.className='flow-hint';
  hint.textContent=t('Select a step to preview the screen ↗','点击步骤，查看对应界面 ↗');
  flow.prepend(hint);
  // Keep every explanation visible even when another screen is selected.
  const map=main.querySelector('.research-fragment-map');
  const facts=[
    t('Search gives you a name. Care instructions stay behind in a browser tab.','搜索告诉你植物的名字，养护说明却留在浏览器里。'),
    t('A reminder gives you a date, without the history of the last watering.','提醒记住了日期，却没有上次浇水的记录。'),
    t('Light and watering instructions sit apart from the plant photo.','光照和浇水要求写在备忘录里，植物照片却存在别处。'),
    t('A calendar event can repeat even when the soil is still wet.','日历按时提醒，土壤却可能还是湿的。')
  ];
  const reading=document.createElement('p');
  reading.className='map-reading';
  reading.setAttribute('aria-live','polite');
  reading.textContent=t('Select a tool on the diagram to trace where care information gets lost.','点选图中的工具，看看养护信息散落在哪里。');
  map.previousElementSibling.append(reading);
  const nodes=[...map.querySelectorAll('.fragment-node')];
  nodes.forEach((node,i)=>{
    node.role='button';
    node.tabIndex=0;
    node.onclick=()=>{
      nodes.forEach(n=>n.setAttribute('aria-pressed',n===node));
      reading.textContent=facts[i];
    };
    node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();node.click()}};
  });
  document.body.classList.add('day-trail');
  const copy=hero.querySelector('.chapter-copy'),stage=hero.querySelector('.pp-stage');
  const dew=entry.firstChild;
  const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  let frame=0,index=-1;
  function paint(){
    frame=0;
    const p=scrollY/innerHeight;
    const z=reduced.matches?Number(p>.65):smooth(p/.94);
    main.trailDepth=z;
    hero.inert=p>.55;
    hero.style.visibility=p>=1?'hidden':'visible';
    hero.style.opacity=1-smooth((p-.44)/.39);
    copy.style.opacity=stage.style.opacity=cue.style.opacity=1-smooth(p/.4);
    dew.style.visibility=p>2?'hidden':'visible';
    dew.firstChild.style.transform=reduced.matches?'none':'scale('+(1+1.75*smooth((p-.68)/.84))+')';
    const readingCase=guide.getBoundingClientRect().top<=bar.offsetHeight+1;
    document.body.classList.toggle('reading-case',readingCase);
    const current=targets.reduce((idx,s,i)=>s.getBoundingClientRect().top<=innerHeight*.34?i:idx,0);
    if(current!==index){
      index=current;
      [...guide.children].forEach((el,i)=>el.setAttribute('aria-current',i===current?'location':'false'));
      const link=guide.children[current];
      guide.scrollLeft=link.offsetLeft-(guide.clientWidth-link.offsetWidth)/2;
    }
    progress.style.transform='scaleX('+Math.min(1,scrollY/(document.documentElement.scrollHeight-innerHeight))+')';
  }
  function queue(){if(!frame)frame=requestAnimationFrame(paint)}
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);
  reduced.addEventListener('change',queue);
  new ResizeObserver(queue).observe(main);
  paint();
})();
