const $=s=>document.querySelector(s)
const root=document.documentElement
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const menu=$('details'),modal=$('dialog'),lang=$('#lang')
const zh=root.lang.startsWith('zh')
const archive=root.dataset.study
if(archive && location.hash && !document.getElementById(location.hash.slice(1)) && /^#[a-z][\w-]*$/i.test(location.hash)){
 location.replace(archive+location.search+location.hash)
}
const anchors=[...document.querySelectorAll('nav a')]
const route=[...document.querySelectorAll('.route a')]
const track=[...document.querySelectorAll('main section,main .case-value,main .field-sheet,main .kk-evolution,footer')]
let last
function update(){
 const section=track.findLast(s=>s.getBoundingClientRect().top<innerHeight*.42)||track[0]
 if(last!==section){
  last=section
  const hash='#'+section.id, active=route[section.closest('section')?.dataset.part]?.hash||hash
  for(const a of [...anchors,...route]){
   if(a.hash===active)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
  }
  lang.hash=hash
 }
 $('.progress').style.scale=(scrollY/Math.max(1,root.scrollHeight-innerHeight))+' 1'
}
addEventListener('scroll',update,{passive:true})
addEventListener('resize',update)
addEventListener('load',update)

function select(step){
 for(const button of step.parentElement.children){
  const frame=document.getElementById(button.getAttribute('aria-controls'))
  button.setAttribute('aria-pressed',String(step===button))
  frame.hidden=step!==button
  if(frame.hidden)frame.querySelector('video')?.pause()
  else if(!reduced.matches)frame.animate([{opacity:.6},{opacity:1}],180)
 }
}
document.addEventListener('click',e=>{
 if(!e.target.closest('details')||e.target.closest('nav a'))menu.open=false
 const step=e.target.closest('.steps button')
 if(step){select(step);update()}
 const a=e.target.closest('.enlarge')
 if(a&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){
  e.preventDefault()
  const img=modal.querySelector('img')
  modal.querySelectorAll('a').forEach(link=>link.href=a.href)
  img.src=a.href;img.alt=a.firstElementChild.alt
  modal.querySelector('.zoom').setAttribute('aria-pressed','false')
  modal.showModal()
 }
})
modal.addEventListener('click',e=>{
 const zoom=e.target.closest('.zoom')
 if(!zoom){if(!e.target.closest('a'))modal.close();return}
 const img=zoom.querySelector('img')
 const rect=img.getBoundingClientRect()
 const viewer=$('.viewer')
 const expanding=zoom.getAttribute('aria-pressed')==='false'
 zoom.style.setProperty('--expanded',Math.max(rect.width*2,img.naturalWidth)+'px')
 zoom.setAttribute('aria-pressed',String(expanding))
 if(expanding){
  const x=e.detail?(e.clientX-rect.left)/rect.width:.5
  const y=e.detail?(e.clientY-rect.top)/rect.height:.5
  viewer.scrollTo(x*img.width-viewer.clientWidth/2,y*img.height-viewer.clientHeight/2)
 }
})
document.addEventListener('keydown',e=>{if(menu.open&&e.key==='Escape'){menu.open=false;$('summary').focus()}})
document.addEventListener('play',e=>{for(const v of document.querySelectorAll('video'))if(v!==e.target)v.pause()},true)
const observer=new IntersectionObserver(list=>list.forEach(({target,isIntersecting})=>{if(!isIntersecting)target.pause()}))
document.querySelectorAll('video').forEach(v=>observer.observe(v))

const compareAt={skillswap:3,sway:4,fleura:4,deafconnect:7}[root.dataset.theme]
if(compareAt && $('#leaf-'+compareAt+' .steps')){
 const section=$('#leaf-'+compareAt)
 const art=[...section.querySelectorAll('figure img')].slice(0,2)
 const tray=section.querySelector('.steps')
 const toggle=document.createElement('button')
 toggle.textContent=zh?'拖动比较':'Drag to compare'
 toggle.setAttribute('aria-pressed','false')
 toggle.setAttribute('aria-controls','comparison')
 tray.append(toggle)
 const frame=document.createElement('figure')
 frame.id='comparison'
 frame.hidden=true
 const plate=document.createElement('div')
 plate.className='plate'
 const box=document.createElement('div')
 box.className='compare'
 const slider=document.createElement('input')
 slider.type='range';slider.value=50;slider.setAttribute('aria-label',toggle.textContent)
 const fit=()=>box.style.setProperty('--ratio',art[0].naturalWidth/art[0].naturalHeight||1)
 fit();art[0].addEventListener('load',fit)
 box.append(...art.map(img=>img.cloneNode()),slider)
 slider.oninput=()=>box.style.setProperty('--cut',slider.value+'%')
 const caption=document.createElement('figcaption')
 caption.textContent=tray.children[0].textContent+'  /  '+tray.children[1].textContent
 plate.append(box);frame.append(plate,caption)
 section.querySelector('.gallery').append(frame)
}
const brew=$('.brew button')
if(brew){
 const labels=brew.dataset.labels.split('|')
 const states=[...$('.brew [aria-live]').children]
 let i=0
 brew.onclick=()=>{
  states[i].hidden=true
  i=(i+1)%states.length
  states[i].hidden=false
  brew.textContent=labels[i]
 }
}
// Keep the selected frame as well as the chapter when changing languages.
lang.addEventListener('click',()=>{
 const target=new URL(lang.href)
 const step=last?.querySelector('.steps [aria-pressed=true]')
 if(step)target.searchParams.set('frame',step.getAttribute('aria-controls'))
 else target.searchParams.delete('frame')
 lang.href=target.href
})
const frame=new URLSearchParams(location.search).get('frame')
if(frame){
 const button=[...document.querySelectorAll('.steps button')].find(el=>el.getAttribute('aria-controls')===frame)
 if(button)select(button)
}
update()
