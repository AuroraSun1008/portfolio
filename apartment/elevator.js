// Two halves of one transition, with a real navigation behind closed doors.
(()=>{
 const root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const here=new URL(location.href)
 if(window.frameElement?.cityContext||window.frameElement?.classList.contains('terrace-host')){
  const base=document.createElement('base');base.target='_top';document.head.append(base)
  document.addEventListener('click',e=>{
   if(e.target.closest('a[href="#studio"]'))e.preventDefault()
  })
 }
 // The street entrance is 1F. Home and every project share the apartment above.
 function floorAt(path){
  if(/\/about(?:-zh)?(?:\.html)?$/.test(path))return 1
  if(/\/(?:index(?:-zh)?(?:\.html)?|case-[\w-]+(?:\.html)?)?$/.test(path))return 2
 }
 const directionTo=floor=>floor===1?'down':'up'
 const ride=here.searchParams.get('lift')
 // A shared mixer keeps the arrival cue on the context unlocked by the ride.
 const homePage=/\/(?:index(?:-zh)?(?:\.html)?)?$/.test(here.pathname)
 const soundControl=homePage||document.currentScript?.hasAttribute('data-sound-control')
 const pref='apt-sun-city-muted'
 let syncArrival
 let mixer,volume,music,button,away=false,muted=false,ascending=false,transferring=false,filmOpen=false
 const buffers=new Map()
 function readMute(){try{muted=localStorage.getItem(pref)==='yes'}catch{}}
 readMute()
 function sync(){
  if(!button)return
  const on=!muted&&mixer?.state==='running'
  button.setAttribute('aria-pressed',String(!!on))
  if(homePage){
   button.toggleAttribute('data-invite',!on&&!muted)
   button.setAttribute('aria-label',root.lang.startsWith('zh')?(on?'静音':'开启声音'):(on?'Mute':'Turn on sound'))
  }
  button.querySelector('path:last-child').setAttribute('d',on?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 9l6 6m0-6-6 6')
 }
 function level(){
  if(volume)volume.gain.setTargetAtTime(muted||away||filmOpen?0:ascending ? .034 : transferring ? .075 : .2,mixer.currentTime,filmOpen ? .025 : .16)
  sync()
 }
 function start(){
  if(muted||document.hidden)return
  try{
   if(!mixer){
    mixer=new AudioContext()
    mixer.onstatechange=()=>{sync();syncArrival?.()}
    if(homePage&&!reduced.matches){
     for(const id of ['signal-glitch','signal-warp'])sample(id).catch(()=>{})
    }
    volume=mixer.createGain();volume.gain.value=0;volume.connect(mixer.destination)
   }
   if(mixer.state!=='running')mixer.resume().catch(()=>{})
   if(soundControl&&!away&&!music){
    music=true
    sample('loft').then(buffer=>{
     const track=mixer.createBufferSource()
     track.buffer=buffer;track.loop=true;track.connect(volume);track.start()
    }).catch(()=>{music=false})
   }
   syncArrival?.()
   level()
  }catch{}
 }
 function sample(id){
  if(!buffers.has(id))buffers.set(id,fetch('apartment/'+id+'.mp3').then(r=>r.arrayBuffer()).then(b=>mixer.decodeAudioData(b)).catch(e=>{buffers.delete(id);throw e}))
  return buffers.get(id)
 }
 async function cue(id){
  readMute()
  if(muted||document.hidden)return
  start()
  const time=performance.now()
  try{
   const buffer=await sample(id)
   if(muted||document.hidden||performance.now()-time>900||mixer.state!=='running')return
   const node=mixer.createBufferSource(),gain=mixer.createGain(),now=mixer.currentTime
   node.buffer=buffer;node.connect(gain);gain.connect(mixer.destination)
   const bell=id==='bell',duration=bell?buffer.duration:1.12
   gain.gain.value=bell ? .32 : .37
   gain.gain.setTargetAtTime(0,now+duration-.25,.07)
   node.start(now,bell?0:.45,duration)
  }catch{}
 }
 function depart(){
  away=true;ascending=false;level()
  cue('ride')
 }
 function restore(){
  readMute();away=false;start();level()
 }
 if(soundControl){
  // The film has its own controls. Keep the apartment preference intact.
  if(!homePage)document.addEventListener('apartment-film',({detail:player})=>{
   filmOpen=!!player
   if(player){readMute();player.muted=muted}
   level()
  })
  document.addEventListener('DOMContentLoaded',()=>{
   button=document.createElement('button')
   button.id='home-sound'
   button.title=root.lang.startsWith('zh')?'音乐与音效':'Music and sound'
   button.setAttribute('aria-label',button.title)
   button.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path/></svg>'
   document.querySelector('header nav').append(button)
   button.onclick=()=>{
    muted=button.getAttribute('aria-pressed')==='true'
    try{localStorage.setItem(pref,muted?'yes':'no')}catch{}
    if(muted)syncArrival?.()
    else start()
    level()
    if(muted)setTimeout(()=>{if(muted)mixer?.suspend()},400)
   }
   if(homePage)start()
   sync()
  })
 }
 if(homePage){
  for(const type of ['pointerdown','keydown','click'])document.addEventListener(type,e=>{
   if(!away&&!e.target.closest?.('#home-sound')&&mixer?.state!=='running')start()
  },true)
  // Both cues follow the camera's progress, including on slower GPUs.
  document.addEventListener('project-signal',async ({detail:{phase,signal}})=>{
   readMute()
   if(muted||away||document.hidden||signal.aborted)return
   const glitch=phase==='glitch'
   if(glitch){
    transferring=true
    signal.addEventListener('abort',()=>{transferring=false;level()},{once:true})
   }
   start()
   if(!mixer)return
   const time=performance.now()
   try{
    const [buffer]=await Promise.all([sample(glitch?'signal-glitch':'signal-warp'),mixer.resume()])
    const offset=(performance.now()-time)/1000
    if(signal.aborted||muted||document.hidden||offset>=buffer.duration)return
    const node=mixer.createBufferSource(),gain=mixer.createGain()
    gain.gain.value=glitch ? .24 : .34
    node.buffer=buffer;node.connect(gain);gain.connect(mixer.destination)
    node.start(0,offset)
    signal.addEventListener('abort',()=>{
     gain.gain.setTargetAtTime(0,mixer.currentTime,.008)
     node.stop(mixer.currentTime+.04)
    },{once:true})
   }catch(error){console.warn('Project sound unavailable',error)}
  })
  // The exterior tracking shot has its own sound. Door rides between pages
  // still use the short mechanical cue and the landing bell.
  let opening=false,loading=false,bed,origin,voice
  function fadeArrival(){
   if(!voice)return
   const now=mixer.currentTime
   voice.gain.gain.setTargetAtTime(0,now,.025)
   voice.node.stop(now+.14)
   voice=null
  }
  syncArrival=()=>{
   if(!opening||away||muted||document.hidden){fadeArrival();return}
   if(!mixer)return
   if(!loading){
    loading=true
    sample('arrival').then(buffer=>{
     if(opening){bed=buffer;syncArrival()}
    }).catch(()=>{}) // An unavailable effect must never block the camera.
   }
   if(!bed||origin==null||mixer.state!=='running')return
   const offset=(performance.now()-origin)/1000
   const now=mixer.currentTime
   // Unblocking sound partway through the flight joins the current shot.
   if(voice&&Math.abs(now-voice.origin-offset)<.4)return
   fadeArrival()
   if(offset>=bed.duration-.1)return
   const node=mixer.createBufferSource(),gain=mixer.createGain()
   node.buffer=bed
   node.connect(gain);gain.connect(mixer.destination)
   gain.gain.value=0
   gain.gain.setTargetAtTime(.65,now,.035)
   node.start(now,Math.max(0,offset))
   voice={node,gain,origin:now-offset}
  }
  document.addEventListener('lift-start',()=>{
   opening=ascending=true
   level()
   syncArrival()
  },{once:true})
  document.addEventListener('lift-position',event=>{
   origin=performance.now()-event.detail
   syncArrival()
  })
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){origin=null;fadeArrival()}
  })
  document.addEventListener('lift-end',()=>{ascending=false;level()})
  document.addEventListener('lift-stop',()=>{
   opening=false;origin=bed=null;fadeArrival()
   buffers.delete('arrival')
  })
  addEventListener('pagehide',fadeArrival)
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)mixer?.suspend().catch(()=>{})
  else if(!away&&(homePage||music))restore()
 })
 addEventListener('pagehide',()=>mixer?.suspend().catch(()=>{}))
 addEventListener('pageshow',e=>{if(e.persisted&&(homePage||!soundControl||music))restore()})
 const valid=ride==='up'||ride==='down'
 if(valid){
  here.searchParams.delete('lift')
  try{history.replaceState(history.state,'',here)}catch{}
  if(!reduced.matches)root.dataset.elevator='arriving'
 }
 let busy=false,overlay
 function cleanup(){
  overlay?.remove()
  overlay=null
  busy=false
  const arrived=!!root.dataset.elevator
  delete root.dataset.elevator
  if(arrived)document.dispatchEvent(new Event('apartment-arrived'))
 }
 function build(floor){
  const direction=directionTo(floor)
  busy=true
  overlay=document.createElement('div')
  overlay.className='apt-lift'
  overlay.dataset.direction=direction
  overlay.setAttribute('aria-hidden','true')
  overlay.innerHTML='<div class="car"><div class="doors"><div></div><div></div></div><div class="indicator"><i class="'+direction+'"></i><span class="landing">'+floor+'F</span></div><div class="sill"></div></div>'
  document.body.append(overlay)
  return overlay
 }
 // Insert the doors as soon as the parser creates the body, before
 // the first paint, even if a large destination page is still loading.
 if(root.dataset.elevator){
  const mountDoors=()=>build(floorAt(here.pathname)||(ride==='down'?1:2))
  if(document.body)mountDoors()
  else{
   const observer=new MutationObserver(()=>{
    if(!document.body)return
    observer.disconnect()
    if(root.dataset.elevator&&!overlay)mountDoors()
   })
   observer.observe(root,{childList:true})
  }
 }
 function arrive(){
  if(root.dataset.elevator&&overlay)openDoors(overlay)
 }
 function openDoors(pane){
  const ring=window.frameElement?.ringArrival||cue
  setTimeout(()=>{if(overlay===pane)ring('bell')},420)
  setTimeout(()=>pane.classList.add('opening'),575)
  setTimeout(()=>{if(overlay===pane)cleanup()},1350)
 }
 addEventListener('DOMContentLoaded',arrive,{once:true})
 addEventListener('pagehide',cleanup)
 addEventListener('pageshow',e=>{if(e.persisted)cleanup()})
 // Keep the audio context created by the About click alive across the
 // elevator ride. A direct visit still uses the standalone About document.
 let terrace
 function enterTerrace(to,floor){
  const previousTitle=document.title,main=document.querySelector('main')
  const frame=document.createElement('iframe')
  depart()
  frame.ringArrival=cue
  frame.className='terrace-host'
  frame.title=document.documentElement.lang==='en'?'About Aurora Sun':'关于孙秋祺'
  frame.style.cssText='position:fixed;inset:0;display:block;border:0;width:100%;height:100%;z-index:2147483644;background:#372b24'
  try{
   if(localStorage.getItem('apt-sun-city-muted')!=='yes'){
    frame.cityContext=new AudioContext()
    frame.cityContext.resume().catch(()=>{})
    frame.cityBuffer=fetch('apartment/terrace-city.mp3')
     .then(r=>r.arrayBuffer()).then(data=>frame.cityContext.decodeAudioData(data)).catch(()=>null)
   }
  }catch{}
  terrace={frame,previousTitle,main}
  const pane=reduced.matches?null:build(floor)
  pane?.classList.add('closing')
  const target=new URL(to)
  if(pane)target.searchParams.set('lift',directionTo(floor))
  frame.src=target.href
  frame.onload=()=>{
   if(frame!==terrace?.frame)return
   const child=frame.contentDocument
   if(!child?.querySelector('#studio')){location.replace(to.href);return}
   document.title=child.title
   frame.focus()
   cleanup()
  }
  history.pushState({terrace:true},'',to.href)
  setTimeout(()=>{
   if(frame!==terrace?.frame)return
   main.inert=true
   document.body.append(frame)
  },pane?655:0)
 }
 addEventListener('popstate',e=>{
  if(e.state?.terrace){if(!terrace)location.reload();return}
  if(!terrace)return
  const {frame,previousTitle,main}=terrace
  terrace=null
  cleanup()
  function revealApartment(){
   frame.remove();restore()
   frame.cityContext?.close().catch(()=>{})
   main.inert=false;document.title=previousTitle
  }
  if(reduced.matches||!frame.isConnected){revealApartment();return}
  // Browser Back removes the About iframe without navigating the parent.
  // Keep the same doors on screen until the apartment is ready again.
  depart()
  const pane=build(floorAt(here.pathname))
  pane.classList.add('closing')
  setTimeout(()=>{
   revealApartment()
   if(overlay!==pane)return
   pane.classList.remove('closing')
   root.dataset.elevator='arriving'
   openDoors(pane)
  },655)
 })
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]')
  if(!a||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||a.target||e.defaultPrevented)return
  const to=new URL(a.href)
  const from=floorAt(location.pathname), floor=floorAt(to.pathname)
  if(to.origin!==location.origin||!from||!floor||floor===from)return
  if(floor===1&&window===top&&document.querySelector('#world')){
   e.preventDefault()
   if(!busy&&!terrace)enterTerrace(to,floor)
   return
  }
  if(reduced.matches)return
  e.preventDefault()
  if(busy)return
  a.closest('dialog[open]')?.close()
  const direction=directionTo(floor)
  depart()
  const pane=build(floor)
  to.searchParams.set('lift',direction)
  pane.classList.add('closing')
  setTimeout(()=>{if(overlay===pane)(window.frameElement?.classList.contains('terrace-host')?parent:window).location.assign(to.href)},655)
  setTimeout(()=>{if(overlay===pane)cleanup()},4500)
 })
})()
