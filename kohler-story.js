(()=>{
 const reduce=matchMedia('(prefers-reduced-motion:reduce)')
 const reveal=(el,x=0,y=16,delay=0)=>{
  if(!reduce.matches)el.animate([{opacity:0,translate:x+'px '+y+'px'},{opacity:1,translate:'0 0'}],{duration:510,delay,easing:'cubic-bezier(.2,.68,.23,1)',fill:'backwards'})
 }
 const visible=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   target.classList.add('kk-visible')
   Array.from(target.children).forEach((c,i)=>reveal(c,0,20,i*72))
   visible.unobserve(target)
  }
 },{rootMargin:'0px 0px -7% 0px'})
 document.querySelectorAll('.kk,.kk-choice').forEach(el=>visible.observe(el))
 const lang=document.querySelector('#lang')
 const params=new URLSearchParams(location.search)
 const groups=document.querySelectorAll('[data-choices]')
 groups.forEach(group=>{
  const buttons=[...group.querySelectorAll('.kk-pick button')]
  let current=0
  function pick(i){
   if(i===current||!buttons[i])return
   const direction=i>current?1:-1
   current=i
   buttons.forEach((b,j)=>{
    const panel=document.getElementById(b.getAttribute('aria-controls'))
    panel.hidden=j!==i
    b.setAttribute('aria-pressed',i===j)
    if(panel.hidden)panel.querySelector('video')?.pause()
    else [...panel.children].forEach((c,n)=>reveal(c,direction*18,0,n*70))
   })
  }
  pick(Number(params.get(group.dataset.choices)))
  buttons.forEach((button,i)=>{
   button.onclick=()=>pick(i)
   button.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft'].includes(e.key))return
    e.preventDefault()
    const j=(i+(e.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length
    pick(j);buttons[j].focus()
   }
  })
  lang.addEventListener('click',()=>{
   const dest=new URL(lang.href)
   if(current)dest.searchParams.set(group.dataset.choices,current)
   else dest.searchParams.delete(group.dataset.choices)
   lang.href=dest
  })
 })
 document.querySelectorAll('.kk input').forEach(input=>{
  input.oninput=()=>{
   input.parentElement.querySelector('output').textContent=input.value+'%'
   input.closest('.kk-dial')?.querySelector('.kk-ring').style.setProperty('--fill',input.value+'%')
  }
 })
 document.querySelectorAll('[data-try]').forEach(button=>{
  const box=button.closest('.kk-sim'),start=box.querySelector('.kk-start'),result=box.querySelector('.kk-result')
  const copy=button.textContent
  button.onclick=()=>{
   const done=result.hidden
   start.hidden=done;result.hidden=!done
   button.textContent=done?button.dataset.again:copy
   if(box.querySelector('input'))result.querySelector('output').textContent=start.querySelector('output').textContent
   reveal(done?result:start)
  }
 })
})()
