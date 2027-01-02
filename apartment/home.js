import {transfer} from './project-transfer.js?studio=50'
import {viewport} from './viewport.js?studio=16'
import {doorWalk} from './walk.js?studio=16'
import {projectNotes,interiorNotes,copy} from './notes.js?studio=24'
import {planLabels} from './labels.js?studio=14'
const $=s=>document.querySelector(s),body=document.body
let zh=document.documentElement.lang.startsWith('zh')
const l=(en,cn)=>zh?cn:en
const plan=$('#plan'),world=$('#world'),enter=$('#enter'),guide=$('#guide'),list=$('#list')
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const projects=[
 ['plantpal','PlantPal',12.03,1.12,3.936],
 ['kohler','Kohler Konnect',2.94,1.06,4.31],
 ['nightshift','NightShift',1.47,.717,6.645],
 ['peloton','Peloton',1.73,1.28,8.42],
 ['deafconnect','Deaf Connect',13.36,.97,4.66],
 ['skillswap','SkillSwap',13.557,1.57,4.287],
 ['sway','SWAY',9.49,.96,6.7],
 ['fleura','Fleura',6.41,1.24,4.85],
 ['cafe','FORM',4.93,1.44,2.56],
 ['museo','Museo Vivo',11.16,1.24,6.88],
 ['parfums','Parfums',1.44,.79,7.58]
]
const pointers=new Map()
let state='plan',room,eye,mode=0,run=0,drag
let view={a:0,p:-.15,zoom:0},sharp=true
const aperture=document.createElement('button')
aperture.id='aperture'
aperture.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><path d="M13.6 2.13l5.34 9.25M21.3 8.4H10.6M20 18l-5.35-9.27M10.4 21.87l-5.34-9.25M2.7 15.6h10.7M4 6l5.35 9.27"/></svg>'
aperture.title=l('Depth of field','景深')
aperture.setAttribute('aria-label',aperture.title)
aperture.setAttribute('aria-pressed','false')
aperture.onclick=()=>{
 if(!active())return
 sharp=!sharp;room.lensMode(!sharp);aperture.setAttribute('aria-pressed',String(!sharp))
 reticle.hidden=true;guide.textContent=insideGuide()
 draw()
}
$('#times').before(aperture)
const reticle=document.createElement('i')
reticle.id='reticle';$('main').append(reticle)
let waterFrame,lastWater=0
function animateWater(now){
 if(!active() || reduced || document.hidden || !room.canSeeBath()){waterFrame=0;return}
 if(now-lastWater>=55&&!pending&&!walk.moving){lastWater=now;draw(false)}
 waterFrame=requestAnimationFrame(animateWater)
}
function animateVisible(){
 if(!waterFrame&&!walk.moving&&!reduced&&active()&&room.canSeeBath())waterFrame=requestAnimationFrame(animateWater)
}
document.addEventListener('visibilitychange',animateVisible)
const icons=['<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>','<path d="M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v3M3 7l2 2m14 0 2-2"/>','<path d="M20 16A9 9 0 0 1 8 4a9.5 9.5 0 1 0 12 12Z"/>']
icons.forEach((icon,i)=>{
 const b=document.createElement('button');b.title=l(['Daylight','Golden hour','Night'][i],['日光','黄昏','夜晚'][i]);b.setAttribute('aria-label',b.title)
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65">'+icon+'</svg>'
 b.onclick=()=>light(i);$('#times').append(b)
})
function light(i){
 mode=i;body.dataset.time=i;[...$('#times').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 room?.time(i);if(room&&state==="plan")paintPlan();if(state==='inside')draw()
}
light(0)
const spots=projects.map(([id,title,x,y,z])=>{
 const a=document.createElement('a')
 a.href='./case-'+id+(zh?'-zh':'')+'.html'+(id==='plantpal'?'?pal=1':'')
 a.textContent=title
 const link=a.cloneNode(true)
 link.innerHTML+='<span>↗</span>';link.id='project-'+id
 $('#links').append(link);a.hidden=true;$('#spots').append(a);return a
})
const notes=projectNotes($('main'))
const interior=interiorNotes(notes,projects,spots,world,active,()=>room)
// The case pages use these same three groupings. Keep the original room anchors
// and links, including their language and project-specific query parameters.
const categories=[
 ['All','全部'],['Everyday products','日常产品'],['Services & systems','服务与系统'],['Interactive experiments','互动实验']
]
const section={plantpal:1,skillswap:1,nightshift:1,kohler:2,deafconnect:2,peloton:2,sway:3,fleura:3,cafe:3,museo:3,parfums:3}
const filters=$('#filters'),preview=$('#preview')
let category=0,selected
function workShot(id){
 if(id==='cafe')return 'assets/form/cover-'+l('en','zh')+'.webp'
 if(id==='museo')return 'assets/apartment-cases/mv-lobby'+(zh?'-zh':'')+'.jpg'
 return 'assets/apartment-rooms/work-'+id+'.webp'
}
function showWork(id){
 if(id===selected)return
 selected=id
 const row=$('#project-'+id)
 for(const a of $('#links').children)a.classList.toggle('picked',a===row)
 const shot=workShot(id)
 preview.innerHTML=`<a class="work-shot" href="${row.getAttribute('href')}"><img src="assets/apartment-rooms/${id}.jpg" alt=""><img src="${shot}" alt=""><strong>${row.querySelector('b').textContent} ↗</strong></a>
 <p>${copy[id][zh?1:3]}</p><a class="read-case" href="${row.getAttribute('href')}#contribution">${l('My contribution & business rationale','我的贡献与商业考量')} ↗</a>`
}
function filterWorks(i,id){
 category=i
 Array.from(filters.children).forEach((el,j)=>el.setAttribute('aria-pressed',j===i))
 for(const [key] of projects){
  const node=$('#project-'+key)
  node.hidden=i!==0&&section[key]!==i
 }
 $('#links').scrollTop=0
 selected=null
 showWork(id&&(!i||section[id]===i)?id:projects.find(([key])=>!i||section[key]===i)[0])
}
function directory(){
 filters.setAttribute('aria-label',l('Project type','作品类型'))
 filters.replaceChildren(...categories.map((labels,i)=>{
  const button=document.createElement('button')
  button.type='button'
  button.textContent=l(...labels)
  button.onclick=()=>filterWorks(i)
  return button
 }))
 for(const [key,title] of projects){
  const row=$('#project-'+key)
  row.innerHTML=`<img src="${workShot(key)}" alt="" loading="lazy"><div><b>${title}</b><small>${copy[key][zh?0:2]}</small></div><span aria-hidden="true">↗</span>`
  row.onfocus=()=>showWork(key)
  row.onpointerenter=e=>{if(e.pointerType!=='touch')showWork(key)}
 }
 $('#list form button').setAttribute('aria-label',l('Close','关闭目录'))
 $('#list > a[href^="mailto:"]').textContent=l('Contact ↗','联系 ↗')
}
directory()
function openList(){
 interior.clear()
 if(state==='intro')back()
 tags.clear()
 const key=projects.find(([id])=>'#project-'+id===location.hash)?.[0]
 filterWorks(key?0:category,key)
 list.showModal()
 list.scrollTop=0
}

$('#index').onclick=openList
for(let d of document.querySelectorAll('dialog'))d.onclick=e=>{if(e.target===d)d.close()}
function hash(){
 if(location.hash==='#projects'||location.hash.startsWith('#project-')){openList();document.getElementById(location.hash.slice(1))?.focus()}
}
window.onhashchange=hash
list.onclose=()=>{animateVisible();paintPlan();if(location.hash)history.replaceState(null,'',location.pathname+location.search)}
const walk=doorWalk($('main'),l,reduced,()=>{
 if(state!=='inside')return
 interior.clear()
 movingCamera()
 draw()
})
function labels(bedroom){
 let taken=[]
 walk.layout(room,taken,view)
 const doors=taken.length
 projects.forEach(([id],i)=>{
 let b=spots[i],pt=room.project(room.anchor(id,projects[i].slice(2,5)))
 if(pt){
  // Keep makers' marks, touch displays and small controls unobscured.
  const shift={museo:-.307,nightshift:-.266,cafe:-.235,peloton:-.165,kohler:-.18,fleura:-.21,sway:-.13,skillswap:-.11,plantpal:-.15}
  pt[1]=Math.max(pt[1]+(shift[id]??-.065)*innerHeight,Math.min(98,pt[1]))
 }
 if(pt&&taken.slice(0,doors).some(([x,y])=>Math.abs(x-pt[0])<117&&Math.abs(y-pt[1])<61))pt[1]+=78
 if(pt&&bedroom&&pt[0]>10&&pt[0]<innerWidth-10)pt[0]=clamp(pt[0],68,innerWidth-68)
 if(!pt||pt[1]<85||pt[1]>innerHeight-105||pt[0]<68||pt[0]>innerWidth-68){b.hidden=true;return}
 if(taken.some(([a,b])=>Math.abs(pt[0]-a)<130&&Math.abs(pt[1]-b)<38)){b.hidden=true;return}
 taken.push(pt);b.hidden=false;b.style.left=pt[0]+'px';b.style.top=pt[1]+'px'
 })
 const hint=walk.hint()
 if((hint||guide.hasAttribute('data-walk'))&&guide.textContent!==hint)guide.textContent=hint
 guide.toggleAttribute('data-walk',!!hint)
}
// Each station has clear space for a small physical dolly move.
const stations={
 cafe:[5.14,1.65,3.63],fleura:[7.45,1.56,5.16],kohler:[3.32,1.55,3.06],
 nightshift:[2.085,1.18,6.73],parfums:[2.45,1.46,7.23],peloton:[3.68,1.54,7.41],
 deafconnect:[12.25,1.54,5.78],skillswap:[12.25,1.54,5.78],plantpal:[11.69,1.40,6.28],
 sway:[9.83,1.66,5.74],museo:[10.62,1.56,5.33]
}
function cameraPose(pose=walk.pose(eye,view)){
 const {a,p,eye:origin,zoom,wide=0}=pose
 const step=zoom*.46
 let x=origin[0],z=origin[2]
 for(let n=1;n<=12;n++){
  const X=origin[0]+Math.sin(a)*step*n/12,Z=origin[2]-Math.cos(a)*step*n/12
  if(!room.canWalk(X,Z))break
  x=X;z=Z
 }
 return [x,origin[1],z,-a,p,(field()+20*wide)*Math.exp(-zoom*.36)]
}
function draw(overlay=true){
 const pose=walk.pose(eye,view)
 room.render(...cameraPose(pose))
 if(overlay){labels(pose.bedroom);animateVisible()}
}
function field(){return innerWidth<innerHeight?80:(view.fov||63)}
let settle=0
function movingCamera(){
 room.motion(true)
 clearTimeout(settle)
 settle=setTimeout(()=>{
  room.motion(false)
  if(state==='inside')draw()
  else paintPlan()
 },145)
}
function insideGuide(){
 return sharp ? l('Look around · Spread two fingers toward a doorway','滑动环顾 · 对准房门，双指张开走进去') : l('Depth of field · Tap to focus','景深已开 · 轻点对焦')
}
function setState(next){
 interior.clear()
 tags.clear()
 clearTimeout(settle)
 room?.motion(next==='intro'||next==='entering')
 walk.reset(next==='inside'?eye:null,room)
 guide.removeAttribute('data-walk')
 if(state==='intro'&&next!=='intro'){
  finishLift()
  document.dispatchEvent(new Event('lift-stop'))
 }
 state=next;body.className=state
 updateDirections()
 if(state!=='inside')spots.forEach(b=>b.hidden=true)
}
function updateDirections(){
 const text=state==='plan'?l('Enter apartment','进入公寓'):l('Floor plan','返回户型图')
 enter.innerHTML='<b>'+(state==='plan'?'↳':'↰')+'</b>'+text
 plan.disabled=state!=='plan';world.tabIndex=state==='inside'?0:-1
 guide.textContent=state==='inside'?walk.hint()||insideGuide():state==='plan'?l('Click the model to enter · Drag to rotate','点击户型进入公寓 · 拖动旋转'):''
}
// Capture the opening click before the new plan becomes interactive.
window.addEventListener('click',e=>{
 if(e.target.closest?.('#home-sound')||state!=='intro')return
 e.preventDefault();e.stopImmediatePropagation()
 back()
},true)
const lift=$('#lift')
let street,cancelStart
function stopStreet(){
 cancelStart?.()
 street?.terminate()
 street=null
 lift.remove()
}
function back(){
 body.dataset.ready=''
 stopStreet()
 if(editing)arrange(false)
 run++;drag=null;pointers.clear();room?.endFly();room?.setFocus();reticle.hidden=true
 setState('plan');paintPlan();world.style.opacity=1;plan.style.opacity='';plan.style.transform=''
}
function animate(ms,frame,done,explicit=false,lead){
 const id=++run
 let last,elapsed=0
 function tick(now){
 if(run!==id)return
 // Background tabs and shader compilation must not eat the ascent.
 if(document.hidden){last=undefined;requestAnimationFrame(tick);return}
 if(lead){
  // Synchronize after the first full-scene shader compilation.
  elapsed=lead()
  stopStreet()
  lead=null
 }
 elapsed+=Math.min(100,Math.max(0,now-(last??now)))
 last=now
 const t=reduced&&!explicit?1:Math.min(1,elapsed/ms)
 frame(t);if(t<1)requestAnimationFrame(tick);else done()
 }
 requestAnimationFrame(tick)
}
let arrived=false
function finishLift(){
 if(!arrived)document.dispatchEvent(new Event('lift-end'))
 arrived=true
}
// Sound follows rendered camera time, including the worker's head start.
function openingPosition(ms){
 document.dispatchEvent(new CustomEvent('lift-position',{detail:ms}))
}
function openingFrame(t){
 openingPosition(t*11000)
 if(t>=.735)finishLift()
 if(t<.735){
  room.fly(t/.735)
  if(!body.hasAttribute('data-ready'))body.dataset.ready=''
 }else{
  room.endFly()
  room.uncover(orbit,(t-.735)/.265)
 }
}
function intro(lead){
 if(editing)arrange(false)
 Object.assign(orbit,{angle:0,tilt:.195,zoom:1,pivot:null,live:true})
 room.setFocus()
 setState('intro')
 if(lead)room.fly(lead()/8085)
 animate(11000,openingFrame,back,true,lead)
}
function positionFor(e){
 if(e?.currentTarget!==plan||!e.detail)return
 const rect=plan.getBoundingClientRect()
 const hit=room&&orbit.live?room.pick(e.clientX,e.clientY):{x:(e.clientX-rect.left)*15.86/rect.width,z:(e.clientY-rect.top)*9.92/rect.height}
 if(!hit)return null
 if(hit.item)return hit.item
 const {x,z}=hit
 if(x<4.2&&z>4.65)return z>7.8?'peloton':z>7.18&&x<2?'parfums':'nightshift'
 if(x<4.1&&z>2.65)return 'kohler'
 if(x<7.2&&z<3.4)return 'cafe'
 if(x<7.35&&z>3.4)return 'fleura'
 if(x>12.3)return 'deafconnect'
 if(z>6.1)return x>10.48?'museo':'sway'
 if(x>11.2)return 'plantpal'
}
async function visit(e,selected){
 if(editing)return
 if(state!=='plan'){back();return}
 const id=selected??positionFor(e),token=++run; if(id===null)return
 guide.textContent=l('Preparing the apartment…','正在准备公寓…')
 const ok=await ready
 if(token!==run||state!=='plan'||list.open)return
 if(!ok){openList();return}
 const target=id?room.anchor(id,projects.find(o=>o[0]===id).slice(2,5)):[9.18,.89,3.27]
 eye=stations[id]??[10.69,1.58,5.82]
 const dx=target[0]-eye[0],dz=target[2]-eye[2]
 view={a:Math.atan2(dx,-dz),p:Math.atan2(target[1]-eye[1],Math.hypot(dx,dz)),zoom:0,fov:63}
 if(id==='peloton'){
  const aim=room.anchor(id,[2.035,.775,8.42])
  view={a:Math.atan2(aim[0]-eye[0],eye[2]-aim[2]),p:Math.atan2(aim[1]-eye[1],Math.hypot(aim[0]-eye[0],eye[2]-aim[2])),zoom:0,fov:51}
 }
 if(id==='nightshift')view.fov=42
 if(id==='plantpal')view.fov=69
 if(id==='parfums'){view.fov=39}
 if(id==='kohler'){
  const aim=room.anchor(id,[2.94,.976,4.31])
  view.p=Math.atan2(aim[1]-eye[1],Math.hypot(dx,dz));view.fov=51
 }
 if(id==='sway'){
  const aim=room.anchor(id,[9.49,.815,6.716])
  const dx=aim[0]-eye[0],dz=aim[2]-eye[2]
  view={a:Math.atan2(dx,-dz),p:Math.atan2(aim[1]-eye[1],Math.hypot(dx,dz)),zoom:0,fov:59}
 }
 if(id==='cafe'&&!placements.has('cafe')){
  view={a:-.20,p:-.36,zoom:0,fov:54}
 }
 setState('entering');guide.textContent=''
 animate(1650,t=>{
  const s=t*t*t*(10+t*(-15+6*t))
  room.descend(orbit,eye,-view.a,view.p,field(),s)
 },()=>{setState('inside');draw();world.focus()})
}
plan.onclick=e=>{if(ignoreClick&&e.detail)return;visit(e)};enter.onclick=visit
$('#home').onclick=$('#logo').onclick=e=>{e.preventDefault();back();reset.click()}
const orbit={angle:0,tilt:.195,zoom:1,pivot:null,live:true}
const reset=document.createElement('button')
reset.textContent=l('Reset view','恢复俯视')
reset.id='reset'
$('footer').append(reset)
function inPlan(){return state==='plan'&&room&&!document.querySelector('dialog[open]')}
const drawGrid=viewport(world,reduced)
function renderPlan(hover){room.orbit(orbit.angle,orbit.tilt,orbit.zoom,orbit.pivot,hover)}
const tags=planLabels(plan,projects,(e,id)=>{
 if(!ignoreClick||!e.detail)visit(e,id)
},renderPlan,reduced,notes)
function paintPlan(){
 if(!inPlan())return
 body.classList.toggle('orbit',orbit.live)
 body.classList.toggle('closeup',orbit.zoom>1.08)
 body.classList.toggle('turned',!!orbit.angle||orbit.tilt!==.195||orbit.zoom!==1)
 if(orbit.live){
  renderPlan(tags.hover)
  drawGrid(room,orbit)
  if(!editing)tags.layout(room,orbit.zoom)
 }
 if(editing)updateMarker()
}
function turn(dx,dy=0,zoom=orbit.zoom){
 tags.clear()
 movingCamera()
 orbit.live=true
 orbit.angle=(orbit.angle+dx)%(Math.PI*2)
 orbit.tilt=clamp(orbit.tilt+dy,0,Math.PI/2)
 orbit.zoom=clamp(zoom,.68,3.4)
 if(orbit.zoom<=1)orbit.pivot=null
 if(!pending)pending=requestAnimationFrame(()=>{pending=0;paintPlan()})
}
reset.onclick=()=>{
 tags.clear()
 Object.assign(orbit,{angle:0,tilt:.195,zoom:1,pivot:null,live:true})
 paintPlan()
}
// Arrangement is local to this preview. Project links always follow their own object.
const layout=document.createElement('button'),tools=document.createElement('div')
layout.id='layout';tools.id='arrange'
$('footer').append(layout,tools)
const choose=document.createElement('select')
choose.setAttribute('aria-label',l('Object','选择物件'))
for(const [id,name] of projects)choose.add(new Option(name,id))
choose.value='cafe'
let editing=false,grab=null
const placements=new Map()
const current=()=>placements.get(choose.value)??{x:0,z:0,size:1}
function adjust({x,z,size}){
 const id=choose.value
 // Keep every base on its own support. Extents in metres are measured
 // from the group's pivot, including the undercut and lip of each slab.
 const max={cafe:1.22,kohler:1.08,fleura:1.45,deafconnect:1.35,sway:1.035,
            museo:1.065,nightshift:1.30,parfums:1.35,plantpal:1.075,peloton:1.08,skillswap:1.14}
 const s=clamp(size,.6,max[id])
 const bounds={
  cafe:[-.58+.39*s,.54-.4*s,-.398+.315*s,.354-.29*s],
  peloton:[-.15,.01,-.34+.333*s,.383-.333*s],
  nightshift:[-.16,.219-.096*s,-.12+.09*s,.155-.12*s],
  parfums:[-.28+.17*s,.24-.197*s,-.35,.23-.202*s],
  sway:[-1.03+.764*s,.85-.764*s,-.234+.225*s,.242-.225*s],
  museo:[-.8+.748*s,.81-.748*s,-.17,.028],
  kohler:[-.45+.4385*s,.53-.4385*s,-.235+.207*s,.187-.1805*s],
  fleura:[-.29,.29,-.29,.29],
  plantpal:[-.06,.865-.80*s,.441*s-.475,.10],
  deafconnect:[-.4997+.423*s,.6893-.423*s,-.3797+.12*s,.3203-.12*s],
  skillswap:[-.935+.799*s,1.005-.799*s,-.055,.055]
 }
 const [u0,u1,v0,v1]=bounds[id]
 // Desk and window are set on different diagonals.
 const angle=id==='plantpal'?.3941:(id==='skillswap'||id==='deafconnect')?.38:0
 const c=Math.cos(angle),t=Math.sin(angle)
 const u=clamp(x*c+z*t,u0,u1),v=clamp(z*c-x*t,v0,v1)
 const next={x:c*u-t*v,z:t*u+c*v,size:s}
 if(!next.x&&!next.z&&s===1)placements.delete(id)
 else placements.set(id,next)
 room.transform(id,next.x,next.z,next.size);paintPlan()
}
const marker=document.createElement('span')
marker.id='marker';$('main').append(marker)
function updateMarker(){
 const [x,y]=room.marker(choose.value)
 marker.style.left=x+'px';marker.style.top=y+'px'
 marker.textContent=Math.round(current().size*100)+'%'
}
choose.onchange=()=>{paintPlan()}
tools.append(choose)
function tool(label,action){
 const b=document.createElement('button');b.textContent=label;b.onclick=action;tools.append(b)
}
function scaleItem(factor){const v=current();adjust({...v,size:v.size*factor})}
tool('−',()=>scaleItem(1/1.1));tool('+',()=>scaleItem(1.1))
tool(l('Reset','还原'),()=>adjust({x:0,z:0,size:1}))
function arrange(on){
 tags.clear()
 editing=on;grab=null;body.classList.toggle('editing',on)
 layout.textContent=on?l('Done','完成'):l('Arrange','摆放')
 paintPlan()
}
layout.onclick=()=>arrange(!editing)
arrange(false)

// Keep the WebGL scene, camera, active route and furniture in place.
$('#lang').onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 const url=new URL(e.currentTarget.href)
 url.search=location.search;url.hash=location.hash
 history.replaceState(history.state,'',url)
 zh=!zh
 document.documentElement.lang=zh?'zh-CN':'en'
 const page=name=>'./'+name+(zh?'-zh':'')+'.html'
 const label=(el,text)=>{el.title=text;el.setAttribute('aria-label',text)}
 interior.clear();tags.clear()
 $('#logo').href=page('index')
 $('#home').textContent=l('Home','首页')
 $('#index').textContent=l('Projects','作品')
 const about=$('nav a')
 about.href=page('about');about.textContent=l('About','关于')
 $('nav a[href^="mailto:"]').textContent=l('Contact','联系')
 $('#lang').textContent=l('EN / 中','中 / EN')
 $('#lang').href=l('./index-zh.html?intro=0','./index.html?intro=0')
 $('#list h2').textContent=l('Projects','作品目录')
 $('#list > a').href=page('playground')
 $('#list > a[href^="mailto:"]').textContent=l('Contact ↗','联系 ↗')
 plan.setAttribute('aria-label',l('Enter apartment','进入公寓'))
 world.setAttribute('aria-label',l('Apartment. Swipe to look, spread two fingers toward a doorway to enter, pinch to return.','公寓，滑动环顾，对准房门双指张开进入，捏合返回'))
 label(aperture,l('Depth of field','景深'))
 Array.from($('#times').children).forEach((b,i)=>label(b,l(['Daylight','Golden hour','Night'][i],['日光','黄昏','夜晚'][i])))
 reset.textContent=l('Reset view','恢复俯视')
 choose.setAttribute('aria-label',l('Object','选择物件'))
 tools.lastElementChild.textContent=l('Reset','还原')
 layout.textContent=editing?l('Done','完成'):l('Arrange','摆放')
 projects.forEach(([id],i)=>{
  const link=$('#project-'+id)
  link.href=spots[i].href=page('case-'+id)+(id==='plantpal'?'?pal=1':'')
  notes.describe(spots[i],id)
  notes.describe($('[data-project="'+id+'"]'),id)
 })
 directory()
 walk.translate()
 updateDirections()
 if(inPlan())paintPlan()
 else if(active())draw()
}

let swipe,ignoreClick=false,planPinch
const fingers=new Map()
tags.layer.onpointerdown=plan.onpointerdown=e=>{
 if(!inPlan())return
 if(e.pointerType==='touch'){
  fingers.set(e.pointerId,e)
  e.target.setPointerCapture(e.pointerId)
  if(fingers.size===2){
   const [a,b]=fingers.values()
   planPinch={distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1,zoom:editing?current().size:orbit.zoom}
   if(!orbit.pivot)orbit.pivot=room.pick((a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)
   ignoreClick=true;swipe=grab=null;return
  }
 }
 if(!e.isPrimary)return
 if(editing){
  ignoreClick=true
  const hit=room.pick(e.clientX,e.clientY)
  const onTarget=Math.hypot(parseFloat(marker.style.left)-e.clientX,parseFloat(marker.style.top)-e.clientY)<9
  if(hit?.item&&!onTarget)choose.value=hit.item
  const height=room.items.get(choose.value).position.y
  grab={height,start:room.onPlane(e.clientX,e.clientY,height),value:current()}
  e.target.setPointerCapture(e.pointerId);paintPlan();return
 }
 ignoreClick=false
 swipe={x:e.clientX,y:e.clientY}
 e.target.setPointerCapture(e.pointerId)
}
$('main').onpointerleave=()=>tags.point(null)
tags.layer.onpointermove=plan.onpointermove=e=>{
 if(!editing&&!swipe&&!e.buttons&&e.pointerType!=='touch'&&inPlan())tags.point(e,room)
 if(fingers.has(e.pointerId))fingers.set(e.pointerId,e)
 if(planPinch&&fingers.size===2){
  const [a,b]=fingers.values(),value=planPinch.zoom*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/planPinch.distance
  if(editing)adjust({...current(),size:value});else turn(0,0,value)
  return
 }
 if(grab&&editing&&e.isPrimary){
  movingCamera()
  const v=room.onPlane(e.clientX,e.clientY,grab.height).sub(grab.start)
  adjust({...grab.value,x:grab.value.x+v.x,z:grab.value.z+v.z});return
 }
 if(!swipe||!e.isPrimary||!inPlan())return
 const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
 if(!ignoreClick&&Math.hypot(dx,dy)<4)return
 ignoreClick=true;swipe={x:e.clientX,y:e.clientY}
 turn(-dx*.007,dy*.005)
}
tags.layer.onlostpointercapture=plan.onlostpointercapture=e=>{fingers.delete(e.pointerId);swipe=grab=planPinch=null}
// A reload restarts the exterior shot. A fresh room link or Back still
// lands at the selected project without replaying the ride.
const navigationType=performance.getEntriesByType('navigation')[0]?.type
if(navigationType==='reload'||(!navigationType&&performance.navigation?.type===1)){
 const url=new URL(location.href)
 if(url.searchParams.get('intro')==='0')url.searchParams.delete('intro')
 url.searchParams.delete('room')
 url.hash=''
 const {fromStation,...state}=history.state??{}
 history.replaceState(state,'',url)
}
const params=new URLSearchParams(location.search)
const detailRequested=params.get('view')==='atelier'
// A project deep link or deliberate reduced-motion preference may
// bypass the arrival on either language homepage.
const returning=navigationType==='back_forward'
const requestedRoom=(returning && history.state?.fromStation)||params.get('room')
const destination=projects.some(([id])=>id===requestedRoom)?requestedRoom:null
const autoIntro=!destination && !location.hash && params.get('intro')!=='0' && (!reduced || params.get('intro')==='1')
setState(autoIntro?'intro':'plan')
if(autoIntro)document.dispatchEvent(new Event('lift-start'))
if(document.documentElement.dataset.elevator)document.addEventListener('apartment-arrived',hash,{once:true})
else hash()
function streetSize(){
 const ratio=Math.min(devicePixelRatio,2,Math.sqrt(2800000/(innerWidth*innerHeight)))
 return {width:Math.round(innerWidth*ratio),height:Math.round(innerHeight*ratio)}
}
function startLift(){
 if(!autoIntro||!lift.transferControlToOffscreen||!window.Worker)return
 return new Promise(resolve=>{
  const timer=setTimeout(stopStreet,1200)
  cancelStart=()=>{clearTimeout(timer);cancelStart=null;resolve()}
  try{
   street=new Worker(new URL('lift.js?studio=13',import.meta.url),{type:'module'})
   street.onerror=stopStreet
   street.onmessage=({data:start})=>{
    clearTimeout(timer)
    cancelStart=null
    if(!start){stopStreet();resolve();return}
    const lead=()=>Math.min(4550,Math.max(0,performance.timeOrigin+performance.now()-start))
    if(state==='intro')openingPosition(lead())
    resolve(lead)
   }
   const canvas=lift.transferControlToOffscreen()
   street.postMessage({canvas,...streetSize()},[canvas])
  }catch{stopStreet()}
 })
}
const started=startLift()
const ready=import('./room.js?studio=49').then(async ({apartment})=>{
 const lead=await started
 room=await apartment(world)
 if(detailRequested&&!autoIntro&&state==='plan')Object.assign(orbit,room.detailView())
 room.time(mode);paintPlan()
 if(autoIntro&&state==='intro')intro(lead)
 return true
}).catch(e=>{console.error(e);back();guide.textContent=l('3D unavailable · Browse Index','3D 暂不可用，请浏览作品目录');return false})
if(destination)ready.then(ok=>{
 if(ok && state==='plan' && !list.open && !editing && !run)visit(null,destination)
})
world.addEventListener('skyready',()=>{if(state==='inside')draw();else paintPlan()})
window.onresize=()=>{street?.postMessage(streetSize());room?.resize();paintPlan();if(state==='inside')draw()}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
let pending=0
function move(a,p,zoom){
 if(state!=='inside'||document.querySelector('dialog[open]'))return
 guide.textContent=''
 interior.clear()
 room.setFocus();reticle.hidden=true
 movingCamera()
 const limit=1.33
 Object.assign(view,{a:a%(2*Math.PI),p:clamp(p,-limit,limit),zoom:clamp(zoom,-.35,1.25)})
 if(!pending)pending=requestAnimationFrame(()=>{pending=0;if(state==='inside')draw();else paintPlan()})
}
// Capture the actual project once per gesture, before the camera moves
// under the cursor or the preview disappears.
function focusAt(x,y){
 const id=interior.hovered||document.elementFromPoint(x,y)?.closest('[data-spot]')?.dataset.spot||room.insideHit(x,y)
 if(!id)return null
 const coords=projects.find(p=>p[0]===id).slice(2,5)
 if(id==='cafe')coords[1]=1.27
 return {id,aim:room.anchor(id,coords),stop:stations[id]}
}
function push(delta,focus){
 if(!active()||!Number.isFinite(delta)||!delta)return
 if(walk.push(delta,view,focus,eye,room)){
  interior.clear();room.setFocus();reticle.hidden=true
  return
 }
 // Do not cross zero in a single update when backing out of a close-up.
 const next=view.zoom+delta
 move(view.a,view.p,view.zoom*next<0?0:next)
}
function active(){return state==='inside'&&!document.querySelector('dialog[open]')}
// Trackpad deltas are applied directly, including OS inertia and reversal.
let wheelFocus,lastWheel=-Infinity
window.addEventListener('wheel',e=>{
 if(!active()&&!inPlan())return
 e.preventDefault()
 const k=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1
 if(inPlan()){
  if(editing){scaleItem(Math.exp(-(e.deltaY||e.deltaX)*k*.003));return}
  if((e.ctrlKey||e.metaKey)&&!orbit.pivot)orbit.pivot=room.pick(e.clientX,e.clientY)
  if(e.ctrlKey||e.metaKey)turn(0,0,orbit.zoom*Math.exp(-e.deltaY*k*.006))
  else if(e.shiftKey)turn(0,(e.deltaY||e.deltaX)*k*.003)
  else if(Math.abs(e.deltaX)>Math.abs(e.deltaY))turn(e.deltaX*k*.0035)
  else if(e.altKey)turn(e.deltaY*k*.0035)
  else {
   if(!orbit.pivot)orbit.pivot=room.pick(e.clientX,e.clientY)
   const next=clamp(orbit.zoom*Math.exp(e.deltaY*k*.00125),.68,3.4)
   turn(0,.135*Math.log(next/orbit.zoom),next)
  }
  return
 }
 const pinch=e.ctrlKey||e.metaKey
 if(pinch||Math.abs(e.deltaY)>Math.abs(e.deltaX)*1.5&&!e.shiftKey){
  if(e.timeStamp-lastWheel>170||interior.hovered&&interior.hovered!==wheelFocus?.id)
   wheelFocus=focusAt(e.clientX,e.clientY)
  lastWheel=e.timeStamp
  if(pinch||wheelFocus||walk.hint()){
   push(e.deltaY*k*(pinch?-.012:.00165),wheelFocus)
   return
  }
 }else lastWheel=-Infinity
 move(view.a+e.deltaX*k*.0024,view.p-e.deltaY*k*.00165,view.zoom)
},{passive:false})
let initialZoom=0,gestureScale=1,gestureFocus
// Safari sends an absolute scale. Apply the change since the previous
// event so a new gesture can continue a partially completed walk.
window.addEventListener('gesturestart',e=>{
 if(inPlan()){
  e.preventDefault()
  if(planPinch)return
  initialZoom=editing?current().size:orbit.zoom
  if(!orbit.pivot)orbit.pivot=room.pick(e.clientX||innerWidth/2,e.clientY||innerHeight/2)
 }else if(active()){
  e.preventDefault();gestureScale=1
  gestureFocus=pointers.size<2?focusAt(e.clientX||innerWidth/2,e.clientY||innerHeight/2):null
 }
},{passive:false})
window.addEventListener('gesturechange',e=>{
 if(inPlan()){
  e.preventDefault()
  if(planPinch)return
  if(editing)adjust({...current(),size:initialZoom*e.scale})
  else turn(0,0,initialZoom*e.scale)
 }else if(active()){
  e.preventDefault()
  if(e.scale>0){
   if(pointers.size<2)push(Math.log(e.scale/gestureScale),gestureFocus)
   gestureScale=e.scale
  }
 }
},{passive:false})

function fingerDistance(){const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
let tap,blockSpotTap=false
// Touch may begin over a project label. Keep taps on the label but
// handle the two-finger gesture across the whole interior.
const spotLayer=$('#spots')
spotLayer.addEventListener('click',e=>{
 if(blockSpotTap&&e.detail){e.preventDefault();e.stopPropagation()}
},true)
spots.forEach((link,index)=>link.addEventListener('click',e=>{
 if(!active()||e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
 const [id,,x,y,z]=projects[index]
 try{history.replaceState({...history.state,fromStation:id},'')}catch{}
 if(reduced)return
 e.preventDefault()
 const pose=cameraPose()
 clearTimeout(settle)
 cancelAnimationFrame(pending);pending=0
 interior.clear()
 state=body.className='entering'
 spotLayer.hidden=true
 document.querySelectorAll('.door-sign').forEach(sign=>sign.hidden=true)
 guide.textContent=''
 body.inert=true
 const aim=room.anchor(id,[x,id==='sway'?.815:id==='cafe'?1.27:y,z])
 transfer(room,id,pose,aim,link.href,()=>{
  state=body.className='inside'
  spotLayer.hidden=false
  body.inert=false
  guide.textContent=insideGuide()
  draw()
 })
}))
spotLayer.onpointerdown=world.onpointerdown=e=>{
 if(e.currentTarget===spotLayer&&e.pointerType!=='touch'){blockSpotTap=false;return}
 if(!active())return
 e.target.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 tap=pointers.size===1 && e.button===0?{x:e.clientX,y:e.clientY}:null
 blockSpotTap=pointers.size>1
 if(pointers.size===2){
  const [a,b]=pointers.values()
  drag={distance:Math.max(1,fingerDistance()),focus:focusAt((a.x+b.x)/2,(a.y+b.y)/2)}
 }
}
spotLayer.onpointermove=world.onpointermove=e=>{
 const prev=pointers.get(e.pointerId);if(!prev||!active())return
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>4){tap=null;blockSpotTap=true}
 if(pointers.size===2&&drag){
  const distance=Math.max(1,fingerDistance())
  push(Math.log(distance/drag.distance),drag.focus);drag.distance=distance
 }
 else move(view.a-(e.clientX-prev.x)*.004,view.p+(e.clientY-prev.y)*.003,view.zoom)
}
spotLayer.onlostpointercapture=spotLayer.onpointercancel=world.onlostpointercapture=world.onpointercancel=e=>{pointers.delete(e.pointerId);tap=null}
spotLayer.onpointerup=world.onpointerup=e=>{
 pointers.delete(e.pointerId)
 if(e.currentTarget===spotLayer||!tap||!active())return
 tap=null
 if(sharp){
  const hit=room.insideHit(e.clientX,e.clientY)
  const link=hit&&spots.find(a=>a.dataset.spot===hit)
  if(link)link.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,
    ctrlKey:e.ctrlKey,metaKey:e.metaKey,shiftKey:e.shiftKey,altKey:e.altKey}))
  return
 }
 if(!room.setFocus(e.clientX,e.clientY))return
 guide.textContent='';reticle.hidden=false
 reticle.style.left=e.clientX+'px';reticle.style.top=e.clientY+'px'
 reticle.animate([{opacity:1,scale:1.3},{opacity:1,scale:.94,offset:.3},{opacity:0,scale:.94}],{duration:reduced?100:810,fill:'forwards'})
 draw()
}
window.onblur=()=>{pointers.clear();tags.point(null)}
document.fonts.ready.then(()=>{if(inPlan()&&!editing)tags.layout(room,orbit.zoom)})
window.onkeydown=e=>{
 if(e.target.closest?.('#home-sound')&&['Enter',' '].includes(e.key))return
 if(document.querySelector('dialog[open]'))return
 if(inPlan()){
  if(e.key==='Escape'){if(editing)arrange(false);else reset.click()}
  if(['+','=','-'].includes(e.key)&&!e.metaKey&&!e.ctrlKey){const factor=e.key==='-'?1/1.17:1.17;if(editing)scaleItem(factor);else turn(0,0,orbit.zoom*factor)}
  if(e.key.startsWith('Arrow')){
   e.preventDefault();turn(e.key==='ArrowLeft'?-.12:e.key==='ArrowRight'?.12:0,e.key==='ArrowUp'?-.06:e.key==='ArrowDown'?.06:0)
  }
  return
 }
 if(state==='intro'&&['Enter',' '].includes(e.key)){e.preventDefault();back();return}
 if(e.key==='Escape'){back();return}
 if(!active())return
 const d={a:[-.09,0,0],d:[.09,0,0],arrowleft:[-.09,0,0],arrowright:[.09,0,0],arrowup:[0,.04,0],arrowdown:[0,-.04,0],w:[0,0,.1],s:[0,0,-.1],'+':[0,0,.1],'-':[0,0,-.1]}[e.key.toLowerCase()]
 if(d){e.preventDefault();if(d[2])push(d[2]);else move(view.a+d[0],view.p+d[1],view.zoom)}
}
