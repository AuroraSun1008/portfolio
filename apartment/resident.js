(()=>{
 const all=s=>[...document.querySelectorAll(s)]
 const tabs=all('.tabs button'),photos=all('.album figure'),times=all('#times button'),scenes=all('.window img')
 const params=new URL(location.href).searchParams
 let photo=Math.max(0,Math.min(photos.length-1,parseInt(params.get('photo'))||0))
 let time=Number(params.get('sun'))||0
 const quiet=matchMedia('(prefers-reduced-motion: reduce)')
 function mark(el){
  if(!quiet.matches)el.animate([{opacity:.45,transform:'translateY(8px)'},{opacity:1,transform:'none'}],300)
 }
 function sync(){
  const link=document.querySelector('#lang'),dest=new URL(link.href)
  dest.hash=location.hash
  dest.searchParams.set('sun',time)
  dest.searchParams.set('photo',photo)
  link.href=dest.href
 }
 function openPage(id,change=true){
  if(id==='archive'||id==='about-title'||!tabs.some(t=>t.getAttribute('aria-controls')===id))id='profile'
  tabs.forEach(tab=>{
   const page=document.getElementById(tab.getAttribute('aria-controls'))
   page.hidden=page.id!==id
   tab.setAttribute('aria-pressed',!page.hidden)
   if(!page.hidden&&change)mark(page)
  })
  if(change)history.replaceState(null,'','#'+id)
  sync()
 }
 function album(delta){
  photo=(photo+delta+photos.length)%photos.length
  photos.forEach((el,i)=>el.hidden=i!==photo)
  if(delta)mark(photos[photo])
  document.querySelector('.film-controls span').textContent=String(photo+1).padStart(2,'0')+' / '+photos.length
  sync()
 }
 function sunlight(i){
  time=times[i]?i:0
  document.body.dataset.time=time
  times.forEach((el,j)=>{
   el.dataset.mode=j
   el.setAttribute('aria-pressed',j===time)
   scenes[j].classList.toggle('chosen',j===time)
  })
  sync()
 }
 times.forEach((b,i)=>b.onclick=()=>sunlight(i))
 tabs.forEach(b=>b.onclick=()=>openPage(b.getAttribute('aria-controls')))
 all('.film-controls button').forEach((b,i)=>b.onclick=()=>album(i?1:-1))
 document.querySelector('.portrait').onclick=()=>{openPage('life');document.querySelector('.film-controls button:last-child').focus({preventScroll:true})}
 let start
 const film=document.querySelector('.album')
 film.ontouchstart=e=>start=e.touches[0].clientX
 film.ontouchend=e=>{const dx=e.changedTouches[0].clientX-start;if(Math.abs(dx)>40)album(dx>0?-1:1)}
 document.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.metaKey)return
  const d=e.key==='ArrowRight'?1:-1
  if(tabs.includes(e.target)){
   const next=tabs[(tabs.indexOf(e.target)+d+tabs.length)%tabs.length]
   next.focus();next.click()
  }else if(!document.querySelector('#life').hidden)album(d)
 })
 addEventListener('hashchange',()=>{
  if(['#studio','#archive'].includes(location.hash)){sync();return}
  openPage(location.hash.slice(1))
 })
 const button=document.querySelector('#aurora')
 if(location.protocol!=='file:'){
  import('./atelier-motion.js?v=31').then(({studio})=>studio(button)).catch(error=>console.warn('Using the offline portrait',error))
 }
 if(tabs.some(tab=>'#'+tab.getAttribute('aria-controls')===location.hash))
  requestAnimationFrame(()=>document.querySelector('#archive').scrollIntoView({behavior:'instant'}))
 openPage(location.hash.slice(1),false);album(0);sunlight(time)
})()
