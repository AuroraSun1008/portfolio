// Keep the selected demo aligned with the caption and the active tab.
export function makeScenes(plates,refresh){
 const tabs=[...document.querySelectorAll('.steps-nav a')]
 function select(n){
  if(n<0||n>=plates.length)return
  plates.forEach((el,i)=>{
   el.classList.toggle('current-scene',n===i)
   if(i===n)tabs[i].setAttribute('aria-current','true')
   else tabs[i].removeAttribute('aria-current')
  })
  refresh()
 }
 select(0)
 const list=document.querySelector('.capabilities')
 const observer=new IntersectionObserver(([entry])=>{
  if(entry.isIntersecting){
   list.classList.add('shown')
   observer.disconnect()
  }
 },{rootMargin:'0px 0px -40px'})
 observer.observe(list)
 return {select}
}
