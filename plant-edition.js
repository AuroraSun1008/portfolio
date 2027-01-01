// Keep the orbit's existing destination, artwork and bilingual copy.
function projectEdition(ch,actions,zh){
  const id=ch.id.slice(8);
  ch.classList.add('edition');
  const t=(en,cn)=>zh?cn:en;
  const original=ch.querySelector('.case-link');
  const src='./assets/plantpal-current/';
  const image=(file,label)=>'<img src="'+src+file+'.png" alt="'+label+'" draggable="false">';
  const notes=items=>'<div class="bot-notes">'+items.map(([a,b])=>'<p><strong>'+a+'</strong>'+b+'</p>').join('')+'</div>';
  const feature=(name,text,media,extra='')=>`<div class="bot-item">
    <h3>${name}</h3><div class="bot-description">${text}</div>${extra}<div class="bot-media">${media}</div>
    <button type="button" aria-label="${t('Inspect','查看')} ${name.replace(/<[^>]*>/g,'')}" aria-expanded="false"></button></div>`;
  const orbit=original.querySelector('.chapter-copy');
  const title=orbit.querySelector('h2'), pitch=orbit.querySelector('.pitch');
  if(id!=='plantpal'){
    const [question,facts,first,second]=editionContent(id,zh);
    const sources=[...original.querySelectorAll('.project-art img')].map(img=>img.getAttribute('src'));
    const art=(index,alt='')=>{
      const url=typeof index==='number'?sources[index]:'./assets/'+index;
      return '<img loading="lazy" decoding="async" draggable="false" src="'+url+'" alt="'+alt+'">';
    };
    const hero=id==='sway'?original.querySelector('picture').outerHTML:art(0,title.textContent);
    const preview=([name,copy,index])=>feature(name,copy,art(index,name));
    const intro=feature('<span class="discipline">'+orbit.querySelector('.discipline').textContent+'</span>',pitch.outerHTML,hero);
    ch.innerHTML=`<div class="bot-strip">
      <div class="bot-row bot-title"><div class="bot-constellation" aria-hidden="true">${art(0)}${art(first[2])}${art(second[2])}<i></i></div>${title.outerHTML}</div>
      <div class="bot-row bot-lead">${intro}</div>
      <div class="bot-row bot-research"><h3>${question[0]}</h3><p>${question[1]}</p>
        ${notes([0,2,4,6].map(i=>facts.slice(i,i+2)))}</div>
      <div class="bot-row bot-pair">${preview(first)}${preview(second)}</div>
      <div class="bot-row bot-end"></div></div>`;
  }else{
  const intro=feature('<span class="discipline">'+orbit.querySelector('.discipline').textContent+'</span>',pitch.outerHTML,
    '<video muted loop playsinline preload="none" poster="'+src+'home.png" src="'+src+'screen-tour.mp4"></video>',
    '<a href="https://grounded-stack-321448.framer.app/" target="_blank" rel="noopener noreferrer">'+t('Try PlantPal','体验 PlantPal')+' ↗</a>');
  const facts=notes([
    [t('My role','我的角色'),t('Solo product designer. Research, UX, UI and AI flow.','独立产品设计。负责研究、用户体验、界面和 AI 流程。')],
    [t('Research','研究'),t('Six plant enthusiasts described how they remember to care for their plants.','访谈六位植物爱好者，了解他们如何记住养护任务。')],
    [t('Timeline','时间'),t('Eight weeks. The finished app runs in a mobile browser.','项目周期八周。成品在手机浏览器中运行。')],
    [t('Build','开发'),t('Framer for the interface, OpenAI for identification and Supabase for storage.','用 Framer 搭建界面，OpenAI 识别植物，Supabase 保存记录。')]
  ]);
  const findings=notes([
    [t('Search','搜索'),t('The name stays in a browser tab, away from the plant photo.','搜索结果留在网页里，和植物照片分开。')],
    [t('Alarms','闹钟'),t('An alarm says when to water, but misses the last watering.','闹钟提醒何时浇水，却没有上一次的记录。')],
    [t('Notes','备忘录'),t('Light and water instructions live apart from the plant they describe.','光照和浇水说明需要和植物逐一对照。')],
    [t('Calendar','日历'),t('A recurring event can fire while the soil is still wet.','到了日历提醒的时间，土壤可能还是湿的。')]
  ]);
  const identify=feature(t('Identify a leaf','识别一片叶子'),t('Start with a photo. Check the suggested match before saving it to your garden.','拍下叶片，核对识别结果，再把这株植物存入花园。'),image('identify','01')+image('identify-result','02'));
  const water=feature(t('Plan the next watering','安排下一次浇水'),t('Keep each reminder beside the plant it belongs to.','让每一次提醒都能对应到具体的植物。'),image('watering',t('Watering','浇水')));
  const journal=feature(t('See what changed','看见生长的变化'),t('Save up to six photos per entry and revisit them in a private journal.','每篇日记可存六张照片，随时回看植物的变化。'),image('journal-gallery',t('Journal','日记')));
  const garden=feature(t('Why I removed the shop','为什么移除商店'),t('Feedback flagged confusing navigation and distracting buttons. I made the garden the place to return to for care, instead of sending people shopping.','反馈指出导航难懂、按钮容易分散注意力。我移除了商店，把养护任务集中到花园，让人回来时知道下一步做什么。'),image('garden',t('Garden','花园'))+image('journal',t('Photo journal','照片日记')));
  ch.innerHTML=`<div class="bot-strip">
    <div class="bot-row bot-title"><div class="bot-constellation" aria-hidden="true">${image('garden','')}${image('identify-result','')}${image('watering','')}<i></i></div>${title.outerHTML}</div>
    <div class="bot-row bot-lead">${intro}</div>
    <div class="bot-row">${facts}</div>
    <div class="bot-row bot-research"><h3>${t('One plant, four different tools','一株植物，四种工具')}</h3>${findings}</div>
    <div class="bot-row bot-wide">${identify}</div>
    <div class="bot-row bot-pair">${water}${journal}</div>
    <div class="bot-row bot-wide">${garden}</div>
    <div class="bot-row bot-end"></div></div>`;
  }
  original.replaceChildren(original.querySelector('.case-cta'));
  original.querySelector('span').firstChild.textContent=t('Read the full case study','查看完整案例');
  ch.querySelector('.bot-end').append(original);
  const items=[...ch.querySelectorAll('.bot-item')];
  const pair=ch.querySelector('.bot-pair');
  const last=pair.lastElementChild;
  const next=document.createElement('div');
  next.className='bot-row bot-pair';
  const narrow=matchMedia('(max-width:720px)');
  const rows=[];
  function pairLayout(){
    if(narrow.matches){pair.after(next);next.append(last)}
    else {pair.append(last);next.remove()}
    rows.splice(0,rows.length,...ch.querySelectorAll('.bot-row'));
  }
  pairLayout();
  narrow.addEventListener('change',pairLayout);
  const video=ch.querySelector('video'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,previousMode;
  const camera=actions.querySelector('.camera');
  const buttons=items.map(item=>item.querySelector('button'));
  ch.addEventListener('click',event=>{
    if(!ch.closest('.perspective')||event.target.closest('a')||event.defaultPrevented||event.ctrlKey||event.metaKey)return;
    const button=event.target.closest('.bot-item button');
    if(!button)return camera.click();
    const opened=button.getAttribute('aria-expanded')==='true';
    actions.parentElement.querySelector('.bot-item [aria-expanded=true]')?.setAttribute('aria-expanded','false');
    if(!opened){
      const row=button.closest('.bot-row');
      const rect=row.getBoundingClientRect();
      const header=document.querySelector('.site-header').offsetHeight;
      // A partial panel at the foot of the screen needs room for its hinge.
      if(rect.bottom>innerHeight-12||rect.bottom-row.clientHeight<header){
        const top=ch.closest('.project-run').getBoundingClientRect().top+scrollY;
        scrollTo({top:top+ch.offsetTop+row.offsetTop+row.offsetHeight/2-(innerHeight+header)/2,behavior:'instant'});
      }
    }
    button.setAttribute('aria-expanded',String(!opened));
    if(!opened)button.dataset.anchor=String(scrollY);
  });
  const labels=items.map(item=>{
    const tag=document.createElement('span');
    tag.className='bot-label';tag.hidden=true;tag.setAttribute('aria-hidden','true');
    tag.textContent=item.querySelector('h3').textContent;actions.append(tag);return tag;
  });
  function paint(enabled,eye,h,project,paper,spread,zoom,projectRow){
    if(buttons[0].hidden===enabled)buttons.forEach(btn=>{btn.hidden=!enabled});
    const visible=eye>-h && eye<ch.offsetHeight+h*2;
    if(!visible&&!frame&&enabled===previousMode)return;
    previousMode=enabled;
    if(!enabled||!visible)buttons.forEach(btn=>btn.setAttribute('aria-expanded','false'));
    frame=visible?1:0;
    const mobile=innerWidth<=720;
    const lead=rows[1], playing=visible && Math.abs(lead.offsetTop+lead.offsetHeight/2-eye)<h && !reduce.matches;
    if(video&&playing&&video.paused)video.play().catch(()=>{});
    if(video&&!playing&&!video.paused)video.pause();
    rows.forEach(row=>{
      const y=row.offsetTop+row.offsetHeight/2-eye;
      if(enabled)projectRow(row,y);
      else row.style.visibility='';
    });
    items.forEach((item,i)=>{
      const tag=labels[i], row=item.parentElement;
      tag.hidden=!enabled||mobile||!visible||zoom<.3;
      if(tag.hidden)return;
      const left=row.classList.contains('bot-pair')&&item===pair.firstElementChild;
      const ry=(row.offsetTop-eye)*spread;
      if(ry>h*.58 || ry< -1.6*h){tag.hidden=true;return}
      const box=item.getBoundingClientRect();
      const [edge]=project((left?-1:1)*paper*.41*spread,ry+row.offsetHeight*.025);
      const x=left?Math.max(edge,box.left):Math.min(edge,box.right);
      const y=box.top-actions.getBoundingClientRect().top-innerWidth*.0158;
      tag.hidden=y<60||y>h-28||x>innerWidth*.86||x<innerWidth*.14;
      const room=left?x-innerWidth*.145:innerWidth*.96-x;
      tag.style.maxWidth=Math.max(0,Math.min(innerWidth*.14,room))+'px';
      if(room<innerWidth*.065)tag.hidden=true;
      tag.classList.toggle('west',left);
      tag.style.transform='translate('+x+'px,'+y+'px)';
      tag.style.opacity=zoom;
    });

  }
  return {paint,rows,ch,lines:studyLines[id]?.map(path=>new Path2D(path))};
}
