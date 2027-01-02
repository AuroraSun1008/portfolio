// Only visible demos play. Manual pauses survive scrolling and opening the viewer.
export function setupVideos(zh) {
 const viewer=document.querySelector('#movie')
 const player=viewer.querySelector('video')
 const previews=[...document.querySelectorAll('.preview-phone video')]
 const demo=document.querySelector('.screens video')
 const demoToggle=document.createElement('button')
 demoToggle.className='film-control'
 demoToggle.type='button'
 demo.after(demoToggle)
 const groups=[
  {videos:previews,toggle:document.querySelector('.preview-toggle'),name:zh?'演示':'demo',
   stopped:matchMedia('(prefers-reduced-motion: reduce)').matches},
  {videos:[demo],toggle:demoToggle,name:zh?'实录':'recording'}
 ]
 const visible=new Set()
 function label(group){
  const playing=group.videos.some(video=>!video.paused)
  const action=playing?(zh?'暂停':'Pause '):(zh?'播放':'Play ')
  if(group.toggle===demoToggle)demoToggle.textContent=action+group.name
  else{
   group.toggle.setAttribute('aria-label',action+group.name)
   group.toggle.toggleAttribute('data-playing',playing)
  }
 }
 function update(group){
  const active=!group.stopped&&!document.hidden&&!document.querySelector('dialog[open]')
  for(const video of group.videos){
   if(active&&visible.has(video)&&!video.parentElement.hidden){
    if(video.paused)video.play().catch(()=>label(group))
   }else{
    video.pause()
   }
  }
  label(group)
 }
 function refresh(){groups.forEach(update)}
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting)visible.add(target)
   else visible.delete(target)
  }
  refresh()
 })
 for(const group of groups){
  for(const video of group.videos){
   video.autoplay=false
   video.muted=true
   video.addEventListener('play',()=>label(group))
   video.addEventListener('pause',()=>label(group))
   observer.observe(video)
  }
  group.toggle.onclick=()=>{
   group.stopped=group.videos.some(video=>!video.paused)
   update(group)
  }
 }
 const tour=document.querySelector('.intro-tour')
 function enlarge(src,name,film=false){
  viewer.setAttribute('aria-label',name)
  viewer.classList.toggle('is-film',film)
  if(film)player.poster=tour.querySelector('img').src
  else player.removeAttribute('poster')
  if(player.src!==src)player.src=src
  player.loop=!film
  player.defaultMuted=player.muted=!film
  player.currentTime=0
  viewer.showModal()
  if(film)document.dispatchEvent(new CustomEvent('apartment-film',{detail:player}))
  refresh()
  player.play().catch(()=>{}) // Native controls remain available in low power mode.
 }
 for(const clip of previews){
  const button=clip.closest('button')
  button.onclick=()=>enlarge(clip.src,button.getAttribute('aria-label'))
 }
 tour.onclick=()=>enlarge(tour.dataset.film,tour.getAttribute('aria-label'),true)
 viewer.onclick=e=>{if(e.target!==player)viewer.close()}
 const dialogs=new MutationObserver(()=>{
  // Pause in the same turn as dismissal, before a visible phone demo resumes.
  if(!viewer.open){
   player.pause()
   if(viewer.classList.contains('is-film')){
    viewer.classList.remove('is-film')
    document.dispatchEvent(new CustomEvent('apartment-film'))
   }
  }
  refresh()
 })
 for(const node of document.querySelectorAll('dialog'))dialogs.observe(node,{attributes:true,attributeFilter:['open']})
 // Some browsers defer even silent playback until the first gesture.
 function retry(event){
  if(event.target.closest?.('.preview-toggle,.film-control'))return
  if(groups.some(g=>!g.stopped&&g.videos.some(v=>visible.has(v)&&v.paused)))refresh()
 }
 for(const name of ['wheel','pointerup','touchend','keydown']){
  window.addEventListener(name,retry,{passive:true,once:true})
 }
 document.addEventListener('visibilitychange',refresh)
 addEventListener('pageshow',refresh)
}
