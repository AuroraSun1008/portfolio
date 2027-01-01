(()=>{
 const stage=document.querySelector('#case-stage'),toggle=document.querySelector('#room-toggle')
 if(stage && toggle){
  const initial=toggle.textContent,quiet=matchMedia('(prefers-reduced-motion:reduce)')
  function show(full){
   stage.classList.toggle('screens',full)
   toggle.textContent=full?toggle.dataset.alt:initial
   toggle.setAttribute('aria-pressed',String(full))
  }
  toggle.onclick=()=>show(!stage.classList.contains('screens'))
  stage.querySelector('video')?.addEventListener('play',()=>show(true))
  stage.addEventListener('pointermove',e=>{
   if(quiet.matches||e.pointerType!=='mouse')return
   const rect=stage.getBoundingClientRect()
   stage.style.setProperty('--drift',(0.5-(e.clientX-rect.x)/rect.width)*16+'px')
  })
  stage.onpointerleave=()=>stage.style.removeProperty('--drift')
 }
 const index=document.querySelector('.apt-index'),label=index.querySelector('.map-tag')
 const pins=[...index.querySelectorAll('[data-room]')]
 const items=[...index.querySelectorAll('.shelves a')]
 function locate(id){
  const pin=pins.find(p=>p.dataset.room===id)
  for(const p of [...pins,...items])p.classList.toggle('live',p.href===pin.href)
  label.textContent=pin.getAttribute('aria-label')
  label.style.left='clamp(80px,'+pin.style.left+',100% - 80px)'
  label.style.top=pin.style.top
 }
 function reset(){locate(document.documentElement.dataset.theme)}
 reset()
 for(const a of [...items,...pins]){
  const sync=()=>locate(pins.find(p=>p.href===a.href).dataset.room)
  a.onpointerenter=sync
  a.onfocus=sync
 }
 index.onpointerleave=reset
 index.onfocusout=e=>{if(!index.contains(e.relatedTarget))reset()}
})()
