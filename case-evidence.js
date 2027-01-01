(()=>{
 const lang=document.getElementById('lang')
 const params=new URLSearchParams(location.search)
 const calm=matchMedia('(prefers-reduced-motion:reduce)')
 function enter(el,delay=0){
  if(!calm.matches)el.animate([{opacity:.36,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:420,delay,easing:'ease-out',fill:'backwards'})
 }
 const io=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   io.unobserve(target)
   for(const [i,node] of [...target.children].entries())enter(node,i*64)
  }
 },{rootMargin:'0px 0px -4% 0px'})
 document.querySelectorAll('.spread,.field-matrix,.case-value,.plant-profiles').forEach(el=>io.observe(el))
 for(const group of document.querySelectorAll('[data-reader]')){
  const name=group.dataset.reader
  const tabs=[...group.querySelectorAll('button')]
  let current=0
  function pick(index){
   if(!tabs[index]||current===index)return
   current=index
   tabs.forEach((button,i)=>{
    const page=document.getElementById(button.getAttribute('aria-controls'))
    page.hidden=i!==index
    button.setAttribute('aria-pressed',!page.hidden)
    if(!page.hidden)enter(page)
   })
  }
  tabs.forEach((button,i)=>{
   button.onclick=()=>pick(i)
   button.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft'].includes(e.key))return
    e.preventDefault()
    const next=(i+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length
    tabs[next].focus()
    pick(next)
   }
  })
  pick(Number(params.get(name)))
  lang.addEventListener('click',()=>{
   const to=new URL(lang.href)
   if(current)to.searchParams.set(name,current)
   else to.searchParams.delete(name)
   lang.href=to
  })
 }
})()
