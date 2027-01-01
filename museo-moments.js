(()=>{
 const one=(selector,parent=document)=>parent.querySelector(selector)
 const all=(selector,parent=document)=>[...parent.querySelectorAll(selector)]
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const zh=document.documentElement.lang.startsWith('zh')
 const study=one('.study'),board=one('.art-board'),plate=one('.layer-plate')
 const range=one('.layer-tools input'),base=one('[data-base]')
 const layers=()=>{
  const v=range.valueAsNumber
  board.style.setProperty('--disc',Math.min(1,v/50))
  board.style.setProperty('--dots',Math.max(0,v/50-1))
  range.setAttribute('aria-valuetext',(zh?'几何 ':'Geometry ')+Math.min(v*2,100)+'%, '+(zh?'拼贴 ':'Collage ')+Math.max(0,(v-50)*2)+'%')
 }
 range.addEventListener('input',()=>{
  board.classList.add('sliding')
  const v=range.valueAsNumber
  const step=v===0?0:v<=50?1:2
  if(Number(study.dataset.active)!==step){
   one('[data-index="'+step+'"]',study).click()
   range.value=v
  }
  compare(false);layers()
 })
 range.addEventListener('change',()=>board.classList.remove('sliding'))
 function compare(show){
  plate.classList.toggle('comparing',show)
  base.setAttribute('aria-pressed',String(show))
 }
 let hold=0,wasBase=false
 base.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  base.setPointerCapture(e.pointerId)
  hold=performance.now()
  wasBase=plate.classList.contains('comparing')
  compare(!wasBase)
 })
 base.addEventListener('pointerup',()=>{if(performance.now()-hold>250)compare(wasBase)})
 base.addEventListener('pointercancel',()=>compare(false))
 base.addEventListener('click',e=>{
  if(range.valueAsNumber===0){one('[data-index="2"]',study).click();return}
  if(e.detail===0)compare(!plate.classList.contains('comparing'))
 })
 study.addEventListener('mvchange',({detail:i})=>{
  compare(false)
  range.value=[0,50,100,100][i]
  base.textContent=i===0?(zh?'叠加拼贴':'Add collage'):(zh?'对照底图':'Compare base')
  layers()
 })
 board.addEventListener('pointermove',e=>{
  if(reduced.matches||e.pointerType==='touch')return
  const b=board.getBoundingClientRect()
  board.style.setProperty('--mx',(e.clientX-b.left)/b.width*2-1)
  board.style.setProperty('--my',(e.clientY-b.top)/b.height*2-1)
 })
 board.addEventListener('pointerleave',()=>{
  board.style.removeProperty('--mx');board.style.removeProperty('--my')
 })
 study.dispatchEvent(new CustomEvent('mvchange',{detail:0}))

 // The page owns scrolling. Hold the exhibit under the chapter menu for
 // four equal stretches of the document, with the same path in reverse.
 const track=study.closest('.study-track')
 const stops=all('.studio [data-index]',study)
 let pinned=false,top=0,changeFrame=0,following=false
 const scrollStep=()=>{
  changeFrame=0
  if(!pinned)return
  const r=track.getBoundingClientRect()
  const length=r.height-study.offsetHeight
  if(length<=0)return
  const progress=(top-r.top)/length
  const index=Math.max(0,Math.min(stops.length-1,Math.floor(progress*stops.length)))
  if(index===Number(study.dataset.active))return
  following=true
  stops[index].click()
  following=false
 }
 const scheduleStep=()=>{
  if(pinned&&!changeFrame)changeFrame=requestAnimationFrame(scrollStep)
 }
 function fitStudy(){
  const h=study.offsetHeight
  const bar=one('.contents').offsetHeight
  const viewport=document.documentElement.clientHeight
  pinned=!reduced.matches&&h+bar+20<=viewport
  top=Math.round((viewport+bar-h)/2)
  track.style.setProperty('--study-top',top+'px')
  track.toggleAttribute('data-pinned',pinned)
  scheduleStep()
 }
 // Keep the scroll position in sync after picking a tab, including via
 // keyboard. Never move the range control under a dragging pointer.
 function alignStudy(){
  if(!pinned||following)return
  const r=track.getBoundingClientRect()
  const distance=r.height-study.offsetHeight
  const index=Number(study.dataset.active)
  const pos=top-r.top
  if(pos>=distance*index/stops.length&&pos<distance*(index+1)/stops.length)return
  window.scrollTo({top:scrollY-pos+distance*(index+.5)/stops.length,behavior:'instant'})
 }
 study.addEventListener('mvchange',()=>{
  if(!board.classList.contains('sliding'))alignStudy()
 })
 range.addEventListener('change',alignStudy)
 addEventListener('scroll',scheduleStep,{passive:true})
 addEventListener('resize',fitStudy)
 addEventListener('pageshow',fitStudy)
 reduced.addEventListener('change',fitStudy)
 new ResizeObserver(fitStudy).observe(study)
 fitStudy()

 const walk=one('.walk'),scene=one('.scene-box'),meeting=one('.meet-pair'),reading=one('.reading-pair')
 const receivers=all('[data-receiver]'),clue=one('.pearl-clue'),piece=one('.keepsake')
 const first=all('[data-first]'),carry=one('.carry'),arrows=all('[data-move]')
 let guide=0,step=0,place=1,drag=null,swipe=null,flight=null
 const press=(list,n)=>list.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)))
 function respond(n,delivered=false){
  flight?.cancel()
  if(step===1) scene.dataset.speaker=n
  press(receivers,n)
  all('[data-remark]').forEach((s,i)=>s.hidden=i!==n)
  clue.setAttribute('aria-pressed','false')
  if(step===2&&n>=0)one('[data-hint="2"]').textContent=salonHint
  if(n<0||step!==2||reduced.matches)return
  const from=piece.getBoundingClientRect(),to=receivers[n].getBoundingClientRect()
  const x=to.left+to.width/2-from.left-from.width/2,y=to.top+to.height/2-from.top-from.height/2
  flight=piece.animate([{transform:'translate(-50%,-50%)'},{transform:'translate(-50%,-50%) translate('+x+'px,'+y+'px) scale(.25)',opacity:.4,offset:.58},{opacity:0,offset:.6},{opacity:1}],{duration:650,easing:'ease-in-out'})
  if(delivered)flight.currentTime=365
 }
 function hang(position){
  place=Math.min(2,Math.max(0,position))
  const order=['sky','jar']
  order.splice(place,0,'girl')
  order.forEach((name,i)=>walk.style.setProperty('--'+name,[17,50,83][i]+'%'))
  arrows[0].disabled=place===0;arrows[1].disabled=place===2
  const label=zh?['左侧','中间','右侧']:['left','center','right']
  one('[data-hint="3"]').textContent=(zh?'少女的位置 · ':'Girl · ')+label[place]
 }
 arrows.forEach(b=>b.addEventListener('click',()=>hang(place+Number(b.dataset.move))))
 first.forEach((b,i)=>b.addEventListener('click',()=>{
  guide=i;press(first,i)
  one('[data-hint="0"]').textContent=b.innerText.trim()+(zh?'先开口':' speaks first')
 }))
 receivers.forEach((b,i)=>b.addEventListener('click',()=>respond(i)))
 clue.addEventListener('click',e=>{
  if(e.detail&&moved)return
  const armed=clue.getAttribute('aria-pressed')!=='true'
  if(armed)respond(-1)
  clue.setAttribute('aria-pressed',String(armed))
  one('[data-hint="2"]').textContent=armed?(zh?'轻点一位同行者':'Tap a guide'):salonHint
 })
 const salonHint=one('[data-hint="2"]').textContent
 let moved=false
 clue.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return
  moved=false;drag=e;clue.setPointerCapture(e.pointerId)
 })
 const target=e=>receivers.findIndex(b=>{
  const r=b.getBoundingClientRect()
  return e.clientX>=r.left-8&&e.clientX<=r.right+8&&e.clientY>=r.top-8&&e.clientY<=r.bottom+8
 })
 clue.addEventListener('pointermove',e=>{
  if(e.pointerId!==drag?.pointerId)return
  const dx=e.clientX-drag.clientX,dy=e.clientY-drag.clientY
  if(!moved&&Math.hypot(dx,dy)<5)return
  moved=true
  scene.classList.add('dragging')
  scene.style.setProperty('--dx',dx+'px');scene.style.setProperty('--dy',dy+'px')
  const to=target(e)
  receivers.forEach((b,i)=>b.classList.toggle('target',i===to))
 })
 function drop(e){
  if(e.pointerId!==drag?.pointerId)return
  drag=null
  scene.classList.remove('dragging')
  receivers.forEach(b=>b.classList.remove('target'))
  if(moved&&e.type==='pointerup'&&target(e)>=0)respond(target(e),true)
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])clue.addEventListener(type,drop)
 walk.addEventListener('mvchange',({detail:i})=>{
  step=i
  swipe=null
  delete scene.dataset.speaker
  meeting.inert=i!==0
  reading.hidden=i!==1&&i!==2
  clue.hidden=i!==2
  one('.hang').hidden=i!==3
  one('[data-hint="2"]').textContent=salonHint
  all('[data-hint]').forEach((s,n)=>s.hidden=i!==n)
  all('[data-go]').forEach((s,n)=>s.hidden=i!==n)
  respond(i===1?guide:-1)
  if(i===0)hang(1)
 })
 // Swiping the enlarged painting changes speaker, never the page's vertical scroll.
 scene.addEventListener('pointerdown',e=>{
  if(step===1&&e.isPrimary&&e.button===0&&!e.target.closest('button')){
   swipe=e
   scene.setPointerCapture(e.pointerId)
  }
 })
 scene.addEventListener('pointercancel',()=>{swipe=null})
 scene.addEventListener('pointerup',e=>{
  if(e.pointerId!==swipe?.pointerId)return
  const dx=e.clientX-swipe.clientX,dy=e.clientY-swipe.clientY
  swipe=null
  if(Math.abs(dx)>Math.max(32,Math.abs(dy)*1.5))respond(1-Number(scene.dataset.speaker))
 })
 carry.addEventListener('click',()=>one('[data-index="'+((step+1)%4)+'"]',walk).click())
 hang(1)
 const duet=one('.duet')
 duet.addEventListener('mvchange',({detail:i})=>{
  one('.pearl input').checked=false
  all('[data-task]').forEach(el=>el.hidden=Number(el.dataset.task)!==i)
 })
 const wall=one('.final-show img')
 if(wall&&'IntersectionObserver' in window){
  const seen=new IntersectionObserver(entries=>{
   if(entries[0].isIntersecting){wall.classList.add('settled');seen.disconnect()}
  },{threshold:.32})
  seen.observe(wall)
 }
})()

// Keep the glint registered to the artwork, even after a tab change or resize.
;(()=>{
 const q=s=>document.querySelector(s), motion=matchMedia('(prefers-reduced-motion: reduce)')
 const pearl=document.createElement('i')
 pearl.className='travelling-pearl'
 pearl.setAttribute('aria-hidden','true')
 document.body.append(pearl)
 const board=q('.art-board'), walk=q('.walk'), scene=q('.scene-box'), crop=q('.crop'), wall=q('.final-show img')
 const anchors=[board,scene,crop,wall]
 const rows=[...document.querySelectorAll('main .chapter .lead, .cast-study, .object-plate, .revisions, .final-show')]
 const clamp=v=>Math.min(1,Math.max(0,v))
 const smooth=v=>{const n=clamp(v);return n*n*(3-2*n)}
 let frame,until=0
 function draw(){
  frame=0
  if(motion.matches){pearl.hidden=true;return}
  const H=innerHeight,W=document.documentElement.clientWidth
  const rects=anchors.map(el=>el.getBoundingClientRect())
  const gap=W>=1060&&H>=560?W-28:Math.min(34,W*.025)
  let x=gap,y=H*.52,opacity=0,scale=.7
  const reach=rects.map(r=>r.top+r.height/2)
  const blend=smooth((H*.52-reach[0])/(reach[3]-reach[0]))
  y+=H*.06*Math.sin(blend*Math.PI*4)
  opacity=smooth((H*.8-reach[0])/(H*.25))*smooth((reach[3]-H*.17)/(H*.28))
  for(let i=0;i<anchors.length;i++){
   const r=rects[i],mid=reach[i]
   const dock=smooth(1-Math.abs(mid-H*.52)/(H*.39))
   if(!dock)continue
   const image=i===1?q('.keepsake img'):i===2?q('.sheet img'):null
   const b=image?image.getBoundingClientRect():r
   const [u,v]=image?[.625,.55]:i===3?[.53,.59]:q('.study').dataset.active==='3'?[.592,.516]:[.36,.58]
   const targetX=Math.max(r.left,Math.min(r.right,b.left+b.width*u))
   const targetY=Math.max(r.top,Math.min(r.bottom,b.top+b.height*v))
   x+=(targetX-x)*dock
   y+=(targetY-y)*dock-Math.sin(dock*Math.PI)*H*.095
   scale+=dock*.55
   opacity*=1-smooth((dock-.80)/.2)
  }
  pearl.hidden=opacity<.01
  pearl.style.opacity=opacity
  pearl.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) scale('+scale+')'
  for(const row of rows){
   const r=row.getBoundingClientRect()
   if(r.bottom<0||r.top>H+80)continue
   row.style.setProperty('--unfold',smooth((H-r.top)/Math.min(180,H*.23)))
  }
  if(performance.now()<until)queue()
 }
 function queue(){if(!frame)frame=requestAnimationFrame(draw)}
 function track(){until=performance.now()+920;queue()}
 for(const type of ['scroll','resize','pageshow'])addEventListener(type,queue,{passive:true})
 document.addEventListener('mvchange',track,true)
 walk.addEventListener('click',track)
 motion.addEventListener('change',queue)
 new ResizeObserver(queue).observe(document.body)
 queue()
})()
