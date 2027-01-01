(() => {
 const root = document.documentElement
 const reduced = matchMedia('(prefers-reduced-motion:reduce)')

 // The paper cover and the first heading share a baseline across navigation.
 if (root.classList.contains('arriving')) {
  const title = document.getElementById('title')
  // Match the apartment's title before it settles into the smaller byline.
  const fullWidth = title.getBoundingClientRect().width
  root.classList.remove('arriving')
  const rect = title.getBoundingClientRect()
  const x = (innerWidth-rect.width)/2-rect.left
  const y = (innerHeight-rect.height)/2-rect.top
  if (!reduced.matches && title.animate) {
   const timing = {duration:510,easing:'cubic-bezier(.19,.76,.25,1)'}
   const animations = [title.animate([{transform:`translate(${x}px,${y}px) scale(${fullWidth/rect.width})`},{transform:'none'}],timing)]
   for (const node of document.querySelectorAll('body > header,.opening > :not(h1),.companions,#cover .fields,.figures,.contents,.chapter,footer')) {
    animations.push(node.animate([{opacity:0},{opacity:1}],{...timing,delay:110,fill:'backwards'}))
   }
   const stop = new AbortController()
   function end() {
    stop.abort()
    animations.forEach(a=>a.cancel())
   }
   for (const name of ['pagehide','wheel','touchstart','keydown','resize']) {
    addEventListener(name,end,{signal:stop.signal,passive:true})
   }
   animations.at(-1).onfinish=end
  }
 }
 // Use the same four studies as chapter ten, even when a reader enters
 // from the cover instead of progressing through the chapter menu.
 document.querySelector('.try-pearl').addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
  const task=document.querySelector('.guides [aria-pressed=true]').dataset.study
  const control=document.querySelector('#pearl-study [data-index="'+task+'"]')
  control.click()
  control.focus({preventScroll:true})
 })
 const index=document.querySelector('#artist-index')
 function selectArtist(){
  for(const row of document.querySelectorAll('[data-record]')) row.hidden=row.dataset.record!==index.value
 }
 index.addEventListener('change',selectArtist)
 addEventListener('pageshow',selectArtist)
 selectArtist()

 const audio = document.querySelector('.audition audio')
 const transcript = document.querySelector('.audition [role=status]')
 const samples = document.querySelectorAll('[data-sample]')
 function stopSample() {
  audio.pause()
  samples.forEach(el=>el.setAttribute('aria-pressed','false'))
 }
 samples.forEach(el=>el.addEventListener('click',async()=>{
  const playing = el.getAttribute('aria-pressed')==='true'
  stopSample()
  if (playing) return
  el.setAttribute('aria-pressed','true')
  transcript.lang = el.dataset.lang
  transcript.textContent = transcript.lang==='zh' ? '再看一眼，这里的影子很有意思。' : 'Look again. There is something about that shadow.'
  audio.src = el.dataset.sample
  try { await audio.play() }
  catch {
   if (el.getAttribute('aria-pressed')!=='true') return
   stopSample()
   transcript.lang=root.lang
   transcript.textContent=root.lang==='en'?'Audio unavailable. Try again.':'试听暂时不可用，请重试。'
  }
 }))
 audio.addEventListener('ended',stopSample)
 addEventListener('pagehide',stopSample)

 for (const group of document.querySelectorAll('[data-switch]')) {
  const buttons = [...group.querySelectorAll('[data-index]')]
  const panels = group.querySelectorAll('[data-panel]')
  function choose(index) {
   if (group.classList.contains('revisions') && index!==1) stopSample()
   group.dataset.active = String(index)
   buttons.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)))
   panels.forEach((el,i)=>el.hidden = i!==index)
   group.dispatchEvent(new CustomEvent('mvchange',{detail:index}))
  }
  buttons.forEach((button,i) => {
   button.addEventListener('click',()=>choose(i))
   button.addEventListener('keydown',event=>{
    const step = {ArrowLeft:-1,ArrowRight:1}[event.key]
    if (!step) return
    event.preventDefault()
    const next = (i+step+buttons.length)%buttons.length
    buttons[next].focus()
    choose(next)
   })
  })
 }
 const picker = document.querySelector('.chapter-picker')
 const summary = picker.querySelector('summary')
 const nav = picker.closest('nav')
 const links = [...picker.querySelectorAll('.chapter-links a')]
 const chapters = links.map(a=>document.querySelector(a.hash))
 const lang = document.querySelector('#lang')
 const other = lang.href
 const prev = nav.querySelector('.step-back')
 const next = nav.querySelector('.step-next')
 let current = -1, pending
 // Use the same anchors and current chapter in the desktop margin and drawer.
 const rail=document.createElement('nav')
 const drawer=document.querySelector('#mv-drawer')
 const edge=document.querySelector('.mv-edge')
 const roomy=matchMedia('(min-width:1060px) and (min-height:560px)')
 const shortNames=['Overview','Challenge','Research','Strategy','Structure','Art direction','System','Experience','Interaction','AI dialogue','Iterations','Validation']
 rail.className='mv-rail'
 rail.setAttribute('aria-label',drawer.getAttribute('aria-label'))
 const stops=links.map((link,i)=>{
  const item=link.cloneNode(true)
  const label=link.querySelector('span').textContent
  item.setAttribute('aria-label',label)
  item.title=label
  item.querySelector('span').textContent=root.lang==='en'?shortNames[i]:label
  rail.append(item)
  return item
 })
 const dark=[document.getElementById('visual'),document.getElementById('final-show')]
 const shelf=document.getElementById('shelf')
 function dockRail(){
  if(drawer.open)drawer.close()
  if(roomy.matches)edge.before(rail)
  else drawer.append(rail)
  edge.hidden=roomy.matches
  update()
 }
 function shadeRail(){
  const atFooter=shelf.getBoundingClientRect().top<innerHeight*.73
  edge.hidden=roomy.matches||atFooter
  rail.hidden=atFooter&&!drawer.open
  if(!roomy.matches||rail.hidden)return
  const regions=dark.map(el=>el.getBoundingClientRect())
  const box=rail.getBoundingClientRect()
  for(let i=0;i<stops.length;i++){
   const y=box.top+box.height*(i+.5)/stops.length
   stops[i].classList.toggle('on-dark',regions.some(r=>r.top<=y&&r.bottom>=y))
  }
 }
 edge.addEventListener('click',()=>{
  drawer.showModal()
  edge.setAttribute('aria-expanded','true')
  stops[current]?.focus()
 })
 drawer.addEventListener('close',()=>edge.setAttribute('aria-expanded','false'))
 drawer.addEventListener('click',event=>{
  if(event.target.closest('a')||event.clientX>drawer.getBoundingClientRect().right)drawer.close()
 })
 roomy.addEventListener('change',dockRail)
 function step(link, index) {
  const dest=links[index]
  if(dest) {
   link.href=dest.hash
   link.removeAttribute('aria-disabled')
   link.title=dest.querySelector('span').textContent
  } else {
   link.removeAttribute('href')
   link.setAttribute('aria-disabled','true')
   link.removeAttribute('title')
  }
 }
 function sync() {
  pending=false
  // A fixed bar keeps focus on the active chapter when a browser scrolls a sticky
  // descendant into view. Its slot always reserves the same height in the text.
  nav.classList.toggle('pinned',nav.parentElement.getBoundingClientRect().top<=0)
  const active = chapters.reduce((last,el,i)=>el.getBoundingClientRect().top < innerHeight*.33 ? i : last,0)
  shadeRail()
  if (current===active) return
  stops[current]?.removeAttribute('aria-current')
  stops[active].setAttribute('aria-current','location')
  current=active
  links.forEach(el=>el.removeAttribute('aria-current'))
  const selected=links[current]
  lang.href = other + (current ? selected.hash : '')
  selected.setAttribute('aria-current','location')
  nav.querySelector('[data-position]').textContent=selected.querySelector('b').textContent+' / '+links.length
  nav.querySelector('[data-name]').textContent=selected.querySelector('span').textContent
  nav.style.setProperty('--read',(current+1)*100/links.length+'%')
  step(prev,current-1)
  step(next,current+1)
 }
 function closeMenu() { picker.open=false }
 picker.addEventListener('toggle',()=>{
  if (!picker.open) return
  // The menu also opens while the reader is still on the cover.
  if(nav.getBoundingClientRect().top > 0) {
   window.scrollBy(0,nav.getBoundingClientRect().top)
   sync()
  }
  const list=picker.querySelector('.chapter-links')
  const mark=links[current]
  list.scrollTop=mark.offsetTop-(list.clientHeight-mark.offsetHeight)/2
 })
 document.addEventListener('click',e=>{
  if(picker.open && (!picker.contains(e.target)||e.target.closest('a'))) closeMenu()
 })
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && picker.open){
   closeMenu()
   summary.focus({preventScroll:true})
  }
 })
 document.addEventListener('focusin',e=>{
  if(picker.open && !picker.contains(e.target)) closeMenu()
 })
 addEventListener('hashchange', closeMenu)
 addEventListener('pagehide',closeMenu)
 function update() {
  if (!pending) {pending=true;requestAnimationFrame(sync)}
 }
 addEventListener('scroll',update,{passive:true})
 addEventListener('resize',update)
 addEventListener('pageshow',update)
 // Bookmarks from the previous case study still open the relevant chapter.
 const anchor = {'#leaf-6':'#iterations','#leaf-7':'#contribution','#color-room':'#leaf-2'}[location.hash]
 if (anchor) {
  if (location.hash==='#leaf-6') document.querySelector('.revisions [data-index="4"]').click()
  history.replaceState(history.state,'',anchor)
  document.querySelector(anchor).scrollIntoView()
 }
 dockRail()
 sync()
})()
