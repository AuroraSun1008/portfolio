/* A browser-playable walkthrough of the tested Deaf Connect V3 prototype.
   The clinical examples and AI recommendation are demonstration states. */
(() => {
  'use strict';
  const phone = document.getElementById('demo-phone');
  const caption = document.getElementById('demo-caption');
  const data = { itchy:false, dry:false, duration:false, time:'2:00 PM', state:'home' };
  const assets = './assets/deafconnect/mint-v4/';
  let generation = 0;
  if (new URLSearchParams(location.search).has('record')) document.body.classList.add('recording');
  const b = (label,x,y,w,h,next) => `<button class="hotspot" type="button" aria-label="${label}" title="${label}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" data-next="${next}"></button>`;
  const chip = (label,x,y,w,selected,action) => `<button class="chip-native${selected?' selected':''}" style="left:${x}px;top:${y}px;width:${w}px" data-action="${action}" aria-pressed="${selected}">${selected?'✓ ':''}${label}</button>`;
  const action = (label,x,y,w,next,tone='') => `<button class="native-action ${tone}" style="left:${x}px;top:${y}px;width:${w}px" data-next="${next}">${label}</button>`;
  const photo = n => `<img src="${assets}${String(n).padStart(2,'0')}.webp" alt="">`;
  const summaries = {home:'Find care in your own words.',departments:'Choose a department, or ask the AI guide.',symptoms:'Start with a symptom. Select a tag or describe it.',followup:'Short questions make the next step clearer.',loading:'Turning your description into a starting point.',suggestion:'Understand why this department was suggested.',doctor:'Choose your care team and a time.',review:'Review the details before confirming.',confirmed:'A clear confirmation. Support stays visible.',guide:'One phone, placed between two people.',draft:'Review privately before sharing.',shared:'The same message faces both readers.',provider:'Each person controls when their reply is shared.',reply:'Both people see the same response.',record:'Save the parts of your visit you want to keep.',saved:'Keep the conversation with your care record.'};
  function show(state) {
    data.state=state; generation++; phone.dataset.state=state; caption.textContent=summaries[state]||'';
    let html='', n=4;
    if(state==='home') html=photo(4)+b('Book a visit',24,225,354,54,'departments')+b('AI guide',210,530,168,166,'departments')+b('Face-to-face',24,530,174,166,'guide');
    if(state==='departments') html=photo(19)+b('Need a little guidance?',24,170,354,106,'symptoms')+b('Dermatology',207,362,171,144,'doctor')+b('Back to home',16,52,44,44,'home');
    if(state==='symptoms') {
      html=photo(20)+(data.itchy?'':'<div class="mask" style="left:204px;top:354px;width:174px;height:48px"></div>')+chip('Itchy skin',24,442,171,data.itchy,'itchy')+action('Continue',24,758,354,'followup',data.itchy?'dark':'dark disabled')+b('Back to departments',16,52,44,44,'departments');
    }
    if(state==='followup') html=photo(21)+chip('Dry patches',24,340,138,data.dry,'dry')+chip('2+ weeks',24,568,171,data.duration,'duration')+action('Suggest a department',24,760,354,'loading',data.dry&&data.duration?'dark':'dark disabled')+b('Back to symptoms',16,52,44,44,'symptoms');
    if(state==='loading') {
      html=photo(21)+`<div class="loading-panel"><span class="spinner"></span><h1>Finding your next step…</h1><p>Matching your description<br>with a department.</p></div>`;
      const current=generation;setTimeout(()=>{if(generation===current)show('suggestion');},1100);
    }
    if(state==='suggestion') html=photo(22)+b('See dermatology doctors',24,690,354,58,'doctor')+b('Edit answers',250,52,128,44,'followup')+b('Choose another department',24,760,354,58,'departments');
    if(state==='doctor') html=photo(23)+[['10:00 AM',24,598],['11:30 AM',207,598],['2:00 PM',24,652],['3:30 PM',207,652]].map(([label,x,y])=>chip(label,x,y,171,data.time===label,'time:'+label)).join('')+b('Continue to booking',24,760,354,58,'review')+b('Back to suggestion',16,52,44,44,'suggestion');
    if(state==='review') html=photo(7)+`<span class="time-replacement" style="left:270px;top:415px;width:90px">${data.time}</span>`+b('Confirm appointment',24,768,354,58,'confirmed')+b('Back to doctor',16,52,44,44,'doctor');
    if(state==='confirmed') html=photo(8)+`<span class="time-replacement confirmation-time" style="left:78px;top:451px;width:282px">Thu, Nov 19 · ${data.time}</span>`+b('Show appointment',24,700,354,58,'guide')+b('Back to home',24,768,354,58,'home');
    if(state==='guide') html=photo(9)+b('Start face-to-face',24,698,354,58,'draft')+b('Back to home',16,52,44,44,'home');
    if(state==='draft') html=photo(10)+b('Show to both',24,698,354,58,'shared')+b('Back to guide',16,52,44,44,'guide');
    if(state==='shared') html=photo(13)+b('Speak or type',24,64,354,58,'provider')+b('Sign or type',24,762,354,58,'draft')+b('Leave shared view',334,49,44,44,'record');
    if(state==='provider') html=photo(13)+`<div class="private-overlay"><button class="back-button" data-next="shared" aria-label="Back to shared view">‹</button><span class="back-label">Care team reply</span><span class="private-label">Private · Not shared</span><h1>A reply, at<br>your pace.</h1><div class="private-draft"><small>YOUR REPLY</small><p>Of course. Take your time.<br>We can go step by step.</p></div><p class="private-note">Your reply stays private until<br>you choose Show to both.</p>${action('Show to both',24,654,354,'reply')}</div>`;
    if(state==='reply') html=photo(14)+b('Understood',24,697,154,44,'record')+b('Explain again',192,697,186,44,'provider')+b('Speak or type',24,64,354,58,'provider')+b('Sign or type',24,762,354,58,'draft');
    if(state==='record') html=photo(15)+b('Save to My care',24,700,354,58,'saved')+b('Not now',24,768,354,58,'home');
    if(state==='saved') html=photo(5)+`<div class="save-toast" role="status"><b>✓</b> Saved to My care</div>`+b('Care records',24,367,354,64,'record')+b('Back to home',24,770,114,64,'home');
    phone.innerHTML=`<div class="screen ${['shared','reply','provider'].includes(state)?'is-shared':''}" aria-label="${summaries[state]||state}">${html}</div>`;
  }
  phone.addEventListener('click',e=>{
    const target=e.target.closest('button');if(!target)return;
    const act=target.dataset.action;
    if(act==='itchy'){data.itchy=!data.itchy;show('symptoms');}
    else if(act==='dry'){data.dry=!data.dry;show('followup');}
    else if(act==='duration'){data.duration=!data.duration;show('followup');}
    else if(act?.startsWith('time:')){data.time=act.slice(5);show('doctor');}
    else if(target.dataset.next)show(target.dataset.next);
  });
  const reset=()=>{data.itchy=false;data.dry=false;data.duration=false;data.time='2:00 PM';show('home');};
  document.getElementById('demo-reset').addEventListener('click',reset);
  document.getElementById('demo-ai').addEventListener('click',()=>{reset();show('departments');});
  document.getElementById('demo-talk').addEventListener('click',()=>show('guide'));
  // Preload the existing native design renders so clicks do not reveal blank screens.
  [4,5,7,8,9,10,13,14,15,19,20,21,22,23].forEach(n=>{const i=new Image();i.src=assets+String(n).padStart(2,'0')+'.webp';});
  show('home');
})();
