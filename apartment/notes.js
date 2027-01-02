// Both views share the case-study summaries. Credit team research and
// proposals separately from the interfaces and prototypes Aurora built.
export const copy={
 plantpal:[
  '移动应用 · 独立设计与开发',
  '我把拍照识别、浇水提醒和生长日记整合到每株植物的档案里，减少养护时切换工具的麻烦。',
  'Mobile app · Solo design & build',
  'I brought photo ID, watering reminders and growth notes into one plant profile so owners could manage care in one place.'],
 kohler:[
  '智能家居 App · SCADpro 用户研究',
  '我结合展厅观察与访谈，研究家人共用浴室时，哪些个人偏好值得在 App 里保存和调用。',
  'Smart home app · SCADpro UX research',
  'I used showroom observations and interviews to explore which settings families would save and reuse in a shared bathroom.'],
 nightshift:[
  '移动端助眠原型 · 交互设计',
  '我根据团队访谈设计了睡前便签。用户记下心事、选好声音就能锁屏，第二天再回顾。',
  'Mobile sleep UX · Prototyping',
  'After team interviews, I designed a flow to jot down worries, preview a sound and lock the phone until morning.'],
 peloton:[
  '健身 App 概念 · 团队产品策略',
  '我们把单次训练串成每周联赛，探索如何让没有单车的会员也能参赛，并有理由下周再来。',
  'Fitness app concept · Team strategy',
  'We proposed a weekly league to give members a reason to return and a way to compete without owning a bike.'],
 deafconnect:[
  '移动端医疗概念 · 无障碍设计',
  '我为听障患者和医生设计了双向阅读界面，让双方隔着桌子也能在同一部手机上核对信息。',
  'Mobile health · Accessibility concept',
  'I designed a phone interface that lets a Deaf patient and a clinician read the same message from opposite sides of a desk.'],
 skillswap:[
  '移动端 MVP · 界面与预约流程',
  '我为校园技能交换设计了移动界面，区分「待确认」和「已接受」，让双方都能看懂预约状态。',
  'Mobile MVP · UI & booking flows',
  'I designed the booking UI for a skill exchange so students can tell a pending request from a confirmed session.'],
 sway:[
  '网页乐器 · 手势设计与开发',
  '我把 14 个控件简化成 4 种手势，并用收手动作区分两次敲击，避免一次挥手打出两拍。',
  'Web instrument · Gesture design & code',
  'I reduced 14 controls to four hand gestures and added a pullback between drum hits to prevent double triggers.'],
 fleura:[
  '线上插花室 · 产品与交互设计、开发',
  '如果只知道对方喜欢哪幅画，该怎么选花？我把 AI 的建议做成一束可以逐枝调整的花，让送花人决定最后寄出的样子。',
  'Digital floral studio · Product design and development',
  'What if all you know is their favorite painting? I turned AI flower suggestions into a 3D arrangement the sender can edit, stem by stem.'],
 cafe:[
  '咖啡互动指南 · 设计与开发',
  '我让杯口随着滚动变成地球。选一个产区，就能比较咖啡豆、调整冲煮配方，还可以向 AI 追问。',
  'Interactive coffee guide · Design & build',
  'I built a bilingual guide where a coffee cup becomes a globe as you scroll. Pick a region, compare beans, adjust a recipe or ask the AI guide a question.'],
 museo:[
  '画外 · AI 艺术导览',
  '从一只找画的色轮，到一座有 28 位艺术家同行的美术馆。我如何用试用反馈改写看展体验？',
  'AI art guide · Interaction design',
  'How I used feedback to turn a color wheel into a bilingual gallery with 28 artist companions.'],
 parfums:[
  '香氛网站 · 视觉与动效设计',
  '我用逐层展开的植物动效表现不同香调，让访客横向滑动就能比较香气，再进入香水档案。',
  'Fragrance site · Visual & motion design',
  'I used unfolding botanical scenes to represent scent families. Visitors swipe sideways to compare them before choosing a perfume.']
}
export function projectNotes(layer){
 const note=document.createElement('aside')
 note.id='project-note'
 note.setAttribute('role','tooltip')
 note.innerHTML='<b></b><strong></strong><p></p>'
 layer.append(note)
 const language=()=>document.documentElement.lang.startsWith('zh')?0:2
 function describe(button,id){
  const lang=language()
  button.setAttribute('aria-description',copy[id].slice(lang,lang+2).join(lang?' — ':'。'))
 }
 function show(tag,tags,bounds,point){
  if(!tag){note.classList.remove('visible');return}
  const lang=language()
  const {id,b}=tag
  const px=b.hidden?point?.x??Math.max(0,Math.min(innerWidth,bounds.x+bounds.width/2)):tag.px
  const py=b.hidden?point?.y??Math.max(0,Math.min(innerHeight,bounds.y+bounds.height/2)):tag.py
  // A cropped model may be visible even when its label is off screen.
  note.children[0].hidden=!b.hidden
  note.children[0].textContent=b.textContent
  note.children[1].textContent=copy[id][lang]
  note.children[2].textContent=copy[id][lang+1]
  const r=b.hidden?new DOMRect(px,py,0,0):b.getBoundingClientRect(),w=note.offsetWidth,h=note.offsetHeight
  const gap=12,cx=r.x+(r.width-w)/2,cy=r.y+(r.height-h)/2
  const other=tags.filter(t=>t!==tag&&!t.b.hidden).map(t=>t.b.getBoundingClientRect())
  const fixed=[...document.querySelectorAll('#logo,nav,footer,#reset,#guide')].map(el=>el.getBoundingClientRect()).filter(o=>o.width)
  const positions=[]
  for(const x of [cx,r.left,r.right-w,r.left-w-gap,r.right+gap]){
   positions.push([x,r.top-h-gap],[x,r.bottom+gap])
  }
  for(const y of [cy,r.top,r.bottom-h]){
   positions.push([r.right+gap,y],[r.left-w-gap,y])
  }
  // In the room a plant or framed print may span most of the screen.
  // Keep the note beside its label, even if the silhouette is larger.
  if(!point)positions.push([bounds.right+gap,cy],[bounds.left-w-gap,cy],[cx,bounds.top-h-gap],[cx,bounds.bottom+gap])
  let best=Infinity
  for(const [u,v] of positions){
   const x=Math.max(12,Math.min(u,innerWidth-w-12)),y=Math.max(12,Math.min(v,innerHeight-h-12))
   const hit=o=>o.left<x+w+4&&o.right>x-4&&o.top<y+h+4&&o.bottom>y-4
   const near=(X,Y)=>X>x-28&&X<x+w+28&&Y>y-28&&Y<y+h+28
   const coverage=Math.max(0,Math.min(bounds.right,x+w)-Math.max(bounds.left,x))*
    Math.max(0,Math.min(bounds.bottom,y+h)-Math.max(bounds.top,y))/(w*h)
   const cost=(hit(r)?10000:0)+coverage*(point?290:600)+(near(px,py)?1200:0)+fixed.filter(hit).length*3000+
    other.filter(hit).length*1300+tags.filter(t=>!t.b.hidden&&near(t.px,t.py)).length*150+
    Math.hypot(x-cx,y-cy)*.2+Math.hypot(x-u,y-v)
   if(cost<best){best=cost;note.style.left=x+'px';note.style.top=y+'px'}
  }
  note.classList.add('visible')
 }
 return {describe,show}
}

// Labels and meshes share one tooltip. Only the canvas needs ray casting.
export function interiorNotes(notes,projects,spots,world,active,getRoom){
 const tags=spots.map((b,i)=>({b,id:projects[i][0]}))
 let current,frame
 function clear(){
  cancelAnimationFrame(frame)
  if(!current)return
  current.b.classList.remove('previewing')
  current=null
  notes.show()
 }
 function preview(tag,x,y){
  if(!active()||!tag){clear();return}
  if(current===tag)return
  current?.b.classList.remove('previewing')
  current=tag
  tag.b.classList.add('previewing')
  notes.show(tag,tags,getRoom().insideBounds(tag.id),{x,y})
 }
 for(const tag of tags){
  const {b,id}=tag
  notes.describe(b,id)
  b.dataset.spot=id
  b.onpointerenter=b.onpointermove=e=>{
   if(e.pointerType==='touch'||e.buttons)return
   cancelAnimationFrame(frame)
   preview(tag)
  }
  b.onfocus=()=>{if(b.matches(':focus-visible'))preview(tag)}
  b.onpointerleave=b.onblur=clear
  b.addEventListener('click',clear,true)
 }
 world.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||e.buttons||!active()||world.hasPointerCapture(e.pointerId))return
  cancelAnimationFrame(frame)
  const {clientX:x,clientY:y}=e
  frame=requestAnimationFrame(()=>{
   if(!active())return
   const id=getRoom().insideHit(x,y)
   preview(tags.find(t=>t.id===id),x,y)
  })
 })
 world.addEventListener('pointerleave',clear)
 world.addEventListener('pointerdown',clear)
 window.addEventListener('blur',clear)
 window.addEventListener('resize',()=>{
  clear()
  if(!active())return
  frame=requestAnimationFrame(()=>{
   if(!active())return
   const over=tags.find(t=>!t.b.hidden&&t.b.matches(':hover,:focus-visible'))
   if(over)preview(over)
  })
 })
 document.addEventListener('visibilitychange',clear)
 return {clear,get hovered(){return current?.id}}
}
