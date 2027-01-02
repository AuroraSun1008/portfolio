import {makeRail} from './plantpal-rail.js?v=75'
import {makeIntro} from './plantpal-intro.js?v=77'
import {makeProof} from './plantpal-proof.js?v=75'
import {makeMap} from './plantpal-map.js?v=75'
import {makeScenes} from './plantpal-scenes.js?v=75'

import {setupVideos} from './plantpal-videos.js?v=78'

const $=s=>document.querySelector(s)
const all=s=>[...document.querySelectorAll(s)]
const zh=document.documentElement.lang.startsWith('zh')
makeIntro(zh)
makeMap(zh)
makeProof(zh)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const root=document.documentElement
const plates=all('.plate')
const rail=$('#section-rail')
const chapters=all('#section-rail a').map(a=>$(a.hash))
const contents=makeRail(rail,motion)
const shelf=$('#shelf')
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const bar=()=>parseFloat(getComputedStyle($('header'),'::before').height)||0
const topOf=el=>scrollY+el.getBoundingClientRect().top
let frame=0,journey=0
const scenes=makeScenes(plates,queue)
const chat=makeConversation()
setupVideos(zh)

function cancelTravel(){
 cancelAnimationFrame(journey)
 journey=0
}
for(const event of ['wheel','touchstart','pointerdown','keydown','resize','popstate']){
 window.addEventListener(event,cancelTravel,{passive:true})
}

// A demo tab and its chapter share a screen. The most specific section wins.
function chapterFor(target){
 return chapters.findLast(chapter=>chapter.contains(target))
}
function destination(chapter,target){
 const y=chapter.id==='overview'?0:topOf(chapter)-bar()
 if(target.matches('.observation>button') && chapter.offsetHeight>innerHeight-bar()+1 && topOf(target)-y>innerHeight-275){
  return topOf(target)-bar()-24
 }
 return y
}
function travel(target,stay=false,animate=false){
 const chapter=chapterFor(target)
 if(!chapter)return
 cancelTravel()
 const startY=scrollY
 if(target.matches('.plate'))scenes.select(plates.indexOf(target))
 if(target.matches('.proof-tasks button')&&target.getAttribute('aria-pressed')!=='true')target.click()
 const end=()=>stay?startY:destination(chapter,target)
 const distance=Math.abs(end()-startY)
 const duration=!animate||motion.matches||distance<3?0:clamp(270+distance*.195,390,1000)
 const begin=performance.now()
 function glide(now){
  const t=duration?clamp((now-begin)/duration,0,1):1
  const ease=t<.5?4*t*t*t:1-4*(1-t)**3
  window.scrollTo({top:startY+(end()-startY)*ease,behavior:'instant'})
  if(t<1)journey=requestAnimationFrame(glide)
  else {journey=0;queue()}
 }
 glide(begin)
}

// The speakers stay in place, even when replaying a question mid-reply.
function makeConversation(){
 let speakers=[],startTime=null,raf=0,played=false
 function paint(speaker,alpha,scale,rise){
  const style=speaker.style
  style.setProperty('--reply-opacity',alpha)
  style.setProperty('--reply-scale',scale)
  style.setProperty('--reply-rise',rise+'px')
 }
 function tick(now){
  let complete=true
  speakers.forEach((speaker,i)=>{
   const elapsed=now-startTime-i*610
   const t=clamp(elapsed/460,0,1)
   const alpha=clamp(elapsed/175,0,1)
   // Slight overshoot at the top of the rise, then settle on the baseline.
   const u=t-1, ease=1+2.25*u*u*u+1.25*u*u
   paint(speaker,alpha,.82+.18*ease,12*(1-ease))
   if(t<1)complete=false
  })
  raf=complete?0:requestAnimationFrame(tick)
 }
 function prepare(){
  cancelAnimationFrame(raf)
  raf=0
  speakers=all('.chat-thread.active .chat-bubble')
  played=motion.matches
  for(const speaker of speakers)paint(speaker,played?1:0,1,0)
 }
 function show(){
  if(played)return
  played=true
  startTime=performance.now()
  raf=requestAnimationFrame(tick)
 }
 function onScroll(){
  if(played||journey)return
  const r=$('.chat-thread.active').getBoundingClientRect()
  if(r.top<innerHeight-76&&r.bottom>bar())show()
 }
 for(const tab of all('[data-chat-tab]'))tab.addEventListener('click',()=>{
  prepare();show();queue()
 })
 prepare()
 return {prepare,onScroll}
}


function progress(){
 const inset=bar()
 const mid=(innerHeight+inset)/2
 const i=Math.max(0,chapters.findLastIndex(el=>el.getBoundingClientRect().top<=mid))
 const current=chapters[i]
 contents.update(i,!shelf||shelf.getBoundingClientRect().top>mid)
 const topic=current.querySelector('.plate.current-scene,.chat-thread.active,.observation>button[aria-expanded=true],.proof-tasks [aria-pressed=true][id]')
 $('#lang').hash=topic?.id||current.id
 const onWhite=chapters.findLast(el=>el.getBoundingClientRect().top<=inset+1)
 root.classList.toggle('over-article',!!onWhite&&!onWhite.matches('#overview,#tour,#impact'))
 chat.onScroll()
}
function queue(){
 if(!frame)frame=requestAnimationFrame(()=>{frame=0;progress()})
}

$('.observation-list').addEventListener('click',queue)
$('#workbench').addEventListener('click',queue)
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href^="#"]')
 if(!link||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 const target=document.getElementById(link.hash.slice(1))
 if(!target||!chapterFor(target))return
 e.preventDefault()
 history.replaceState(history.state,'',link.hash)
 travel(target,!!link.closest('.steps-nav'),true)
})
function sync(){
 const target=document.getElementById(location.hash.slice(1))
 if(target)travel(target)
 queue()
}
addEventListener('popstate',sync)
addEventListener('hashchange',sync)
addEventListener('scroll',queue,{passive:true})
addEventListener('resize',queue)
motion.onchange=()=>{chat.prepare();queue()}

// WebKit can perform its native fragment jump after pageshow. Do not
// reposition a reader who has already started interacting.
if(location.hash){
 let pending=true
 for(const type of ['wheel','touchstart','pointerdown','keydown']){
  addEventListener(type,()=>{pending=false},{passive:true,once:true})
 }
 const align=()=>{if(pending)sync()}
 requestAnimationFrame(align)
 addEventListener('pageshow',event=>{
  if(event.persisted)return
  requestAnimationFrame(()=>requestAnimationFrame(align))
  document.fonts.ready.then(()=>requestAnimationFrame(align))
 },{once:true})
}
queue()
