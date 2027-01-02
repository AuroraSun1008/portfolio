import {vignette,aromaMotion} from './assets/form/aroma.js'
import {setupJourney} from './assets/form/journey.js'
import {makeRail} from './plantpal-rail.js'

const find=selector=>document.querySelector(selector)
const all=selector=>[...document.querySelectorAll(selector)]
const zh=document.documentElement.lang.startsWith('zh')
const params=new URLSearchParams(location.search)
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const marked=(items,active)=>items.forEach(item=>item.setAttribute('aria-pressed',String(item===active)))
const chapters=all('#section-rail a').map(link=>find(link.hash))
const rail=makeRail(find('#section-rail'),reduce)
const shelf=find('#shelf')
let frame=0,chapter=0
function updateRail(){
 frame=0
 chapter=Math.max(0,chapters.findLastIndex(section=>section.getBoundingClientRect().top<=innerHeight*.38))
 rail.update(chapter,shelf.getBoundingClientRect().top>innerHeight*.73)
}
function update(){frame ||= requestAnimationFrame(updateRail)}
window.addEventListener('scroll',update,{passive:true})
window.addEventListener('resize',update)
setupJourney(find('#motion'))
updateRail()

const cups=all('.cups button')
function taste(cup){
 marked(cups,cup)
 find('.response').style.setProperty('--n',cups.indexOf(cup))
 find('.response').textContent=cup.dataset.description
 find('.compare').href=cup.dataset.url
}
cups.forEach(cup=>cup.onclick=()=>taste(cup))
const tabs=all('.photo')
function select(index){
 tabs.forEach((tab,i)=>{
  tab.setAttribute('aria-selected',String(index===i))
  tab.tabIndex=i===index?0:-1
  const panel=document.getElementById(tab.getAttribute('aria-controls'))
  panel.hidden=index!==i
  if(!panel.hidden)panel.querySelector('img').loading='eager'
 })
}
let hover
tabs.forEach((tab,i)=>{
 tab.onpointerenter=e=>{
  if(e.pointerType==='mouse' && innerWidth>760 && !find('.panels :focus-visible')){
   clearTimeout(hover)
   hover=setTimeout(()=>select(i),135)
  }
 }
 tab.onpointerleave=()=>clearTimeout(hover)
 tab.onclick=()=>{clearTimeout(hover);select(i)}
 tab.onkeydown=event=>{
  const target={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[event.key]
  if(target===undefined)return
  event.preventDefault()
  clearTimeout(hover)
  select(target)
  tabs[target].focus({preventScroll:true})
 }
})

const dec=find('[data-step="-1"]'), inc=find('[data-step="1"]')
const send=find('.send-recipe')
let dose=18
function brew(g){
 if(!Number.isInteger(g)||g<12||g>24||g%3)return
 dose=g
 const water=Math.round(dose*250/15),unit=zh?' 克':' g'
 dec.disabled=dose===12
 inc.disabled=dose===24
 find('#mass').textContent=dose+unit
 find('#bloom').textContent=water/5+unit
 find('#water').textContent=water+unit
 send.hash='#origins/tools/tarrazu-honey/filter/'+dose
}
for(const b of [dec,inc])b.onclick=()=>brew(dose+Number(b.dataset.step)*3)
const topics=all('.filters button'),questions=all('.faq details')
function topic(button,open=0){
 marked(topics,button)
 let index=0
 questions.forEach(detail=>{
  detail.hidden=detail.dataset.category!==button.dataset.group
  detail.open=!detail.hidden&&index++===open
 })
}
topics.forEach(button=>button.onclick=()=>topic(button))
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
const replay=find('#replay')
const largeScene=aromaMotion(replay,motion)
function displayScent(index,play){
 largeScene.reset()
 const item=aromas[index],key=item.dataset.key
 replay.innerHTML=item.querySelector('span').innerHTML.replaceAll('aroma-','preview-')
 replay.onpointerenter=e=>{if(e.pointerType==='mouse')largeScene.play(replay,key)}
 replay.onpointerleave=()=>largeScene.leave(replay)
 replay.onclick=()=>largeScene.play(replay,key,true)
 replay.disabled=!motion.matches
 if(play)replay.onclick()
}
motion.addEventListener('change',()=>{scenes.reset();largeScene.reset();replay.disabled=!motion.matches})
aromas.forEach((button,i)=>{
 const key=button.dataset.key
 button.querySelector('span').innerHTML=`<svg viewBox="${illustrations[i].join(' ')} ${illustrations[i][2]}" aria-hidden="true">${vignette(key,illustrations[i])}</svg>`
 button.onpointerenter=e=>{if(e.pointerType!=='touch')scenes.play(button,key)}
 button.onpointerleave=()=>scenes.leave(button)
 button.onfocus=()=>{if(button.matches(':focus-visible'))scenes.play(button,key)}
 button.onblur=()=>scenes.leave(button)
 button.onclick=()=>{
  for(const item of aromas)item.setAttribute('aria-pressed',String(item===button))
  displayScent(i,true)
  find('.stages').style.setProperty('--x',i%3)
  find('.stages').style.setProperty('--y',Math.floor(i/3))
  find('.scent output').textContent=button.dataset.scent
  scenes.play(button,key,true)
 }
})

displayScent(4,false)
const lang=find('#lang')
const selected=(items,key)=>items.find(item=>item.getAttribute('aria-pressed')==='true').dataset[key]
lang.addEventListener('click',()=>{
 const url=new URL(lang.href)
 const page=shelf.getBoundingClientRect().top<=innerHeight*.38?'shelf':chapters[chapter].id
 url.hash=page==='cover'?'':page
 const cup=selected(cups,'id')
 if(cup!=='flat-white')url.searchParams.set('cup',cup)
 const tab=tabs.find(t=>!t.tabIndex)
 if(tab!==tabs[0])url.searchParams.set('view',tab.dataset.id)
 if(dose!==18)url.searchParams.set('dose',dose)
 const index=aromas.findIndex(a=>a.getAttribute('aria-pressed')==='true')
 if(index!==4)url.searchParams.set('scent',index)
 if(page==='guide'){
  url.searchParams.set('topic',selected(topics,'group'))
  url.searchParams.set('answer',questions.filter(q=>!q.hidden).findIndex(q=>q.open))
 }
 lang.href=url
})
if(params.has('cup'))taste(cups.find(c=>c.dataset.id===params.get('cup'))||cups[2])
if(params.has('view'))select(Math.max(0,tabs.findIndex(t=>t.dataset.id===params.get('view'))))
if(params.has('dose'))brew(Number(params.get('dose')))
if(params.has('scent'))aromas[Number(params.get('scent'))]?.click()
if(params.has('topic'))topic(topics[Number(params.get('topic'))]||topics[0],Number(params.get('answer')))
