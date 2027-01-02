import {vignette,aromaMotion} from './assets/form/aroma.js'
const all=sel=>Array.from(document.querySelectorAll(sel))
const photos=all('.photo'), tabs=all('[role="tab"]')
const chapter=document.querySelector('.bar details')
document.addEventListener('click',event=>{
 if (!event.target.closest('.bar summary'))chapter.open=false
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&chapter.open){
  chapter.open=false
  chapter.querySelector('summary').focus()
 }
})
const highlight=index=>photos.forEach((link,i)=>link.classList.toggle('current',i===index))
function select(index){
 tabs.forEach((tab,i)=>{
  tab.setAttribute('aria-selected',String(index===i))
  tab.tabIndex=i===index?0:-1
  const panel=document.getElementById(tab.getAttribute('aria-controls'))
  panel.hidden=index!==i
  if(!panel.hidden)panel.querySelector('img').loading='eager'
 })
 highlight(index)
}
photos.forEach((link,i)=>{
 link.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(i)}
 link.onfocus=()=>highlight(i)
 link.onclick=event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
  select(i)
  tabs[i].focus({preventScroll:true})
 }
})
tabs.forEach((tab,i)=>{
 tab.onclick=()=>select(i)
 tab.onkeydown=event=>{
  const target={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[event.key]
  if(target===undefined)return
  event.preventDefault()
  select(target)
  tabs[target].focus({preventScroll:true})
 }
})
const viewer=document.querySelector('#viewer'),large=viewer.querySelector('img')
for(const zoom of all('.zoom'))zoom.onclick=()=>{
 const img=zoom.querySelector('img')
 large.src=img.src
 large.alt=img.alt
 viewer.showModal()
}
viewer.onclick=e=>{if(e.target===viewer)viewer.close()}
const illustrations=[[16,14,403],[428,36,388],[840,30,391],[13,422,406],[426,440,400],[842,432,385],[30,842,397],[451,826,390],[840,834,389]]
const host=document.querySelector('.aromas'),aromas=all('.aromas button')
const motion=matchMedia('(prefers-reduced-motion:no-preference)')
const scenes=aromaMotion(host,motion)
motion.addEventListener('change',()=>scenes.reset())
aromas.forEach((button,i)=>{
 const key=button.dataset.key
 button.querySelector('span').innerHTML=`<svg viewBox="${illustrations[i].join(' ')} ${illustrations[i][2]}" aria-hidden="true">${vignette(key,illustrations[i])}</svg>`
 button.onpointerenter=e=>{if(e.pointerType!=='touch')scenes.play(button,key)}
 button.onpointerleave=()=>scenes.leave(button)
 button.onfocus=()=>{if(button.matches(':focus-visible'))scenes.play(button,key)}
 button.onblur=()=>scenes.leave(button)
 button.onclick=()=>{
  for(const item of aromas)item.setAttribute('aria-pressed',String(item===button))
  document.querySelector('output').textContent=button.dataset.scent
  scenes.play(button,key,true)
 }
})
const lang=document.getElementById('lang')
lang.addEventListener('click',()=>{
 const target=all('main section,footer').findLast(section=>section.getBoundingClientRect().top<innerHeight*.46)
 const url=new URL(lang.href)
 url.hash=target&&target.id!=='cover'?target.id:''
 if(target?.id==='experience')url.searchParams.set('view',photos[tabs.findIndex(t=>t.tabIndex===0)].dataset.id)
 lang.href=url
})
const initial=new URLSearchParams(location.search).get('view')
if(initial)select(Math.max(0,photos.findIndex(a=>a.dataset.id===initial)))
