import {mount} from './cafe-scene.js?v=75'
;(()=>{
const $=s=>document.querySelector(s),zh=document.documentElement.lang.startsWith('zh')
const t=(cn,en)=>zh?cn:en
const dialog=$('dialog'),detail=$('.detail'),table=$('.tableau')
const quiet=matchMedia('(prefers-reduced-motion: reduce)')
const template=id=>$('#'+id).innerHTML
const photos=[...$('#life').content.querySelectorAll('figure')]
const name=t('孙秋祺','Aurora Sun')
let scene

// Try on entry, then unlock on a gesture if autoplay is blocked. Keep the mute
// choice across languages and suspend the loop in background tabs.
function citySound(){
 const button=document.createElement('button')
 button.id='city-sound'
 button.type='button'
 button.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="waves" d="M15.5 9a5 5 0 0 1 0 6M18.5 6a9 9 0 0 1 0 12"/><path class="silent" d="m16 10 5 5m0-5-5 5"/></svg>'
 $('#studio').append(button)
 const preference='apt-sun-city-muted'
 let muted=false,ctx,level,loop,loading
 try{muted=localStorage.getItem(preference)==='yes'}catch{}
 function update(){
  const playing=!!loop&&!muted&&ctx.state==='running'
  button.setAttribute('aria-pressed',String(playing))
  button.setAttribute('aria-label',t('街角环境音','Sidewalk café ambience'))
  button.title=playing?t('关闭环境音','Mute city sounds'):t('开启环境音','Play city sounds')
 }
 async function start(){
  if(document.hidden||muted)return
  try{
   if(!ctx){
    ctx=window.frameElement?.cityContext??new AudioContext()
    level=ctx.createGain()
    level.gain.value=0;level.connect(ctx.destination)
    ctx.onstatechange=update
   }
   const resume=ctx.state==='running'?null:ctx.resume()
   if(!loading&&window.frameElement?.cityBuffer)loading=await window.frameElement.cityBuffer
   if(!loading)loading=fetch('apartment/terrace-city.mp3').then(r=>r.arrayBuffer()).then(data=>ctx.decodeAudioData(data))
   const [buffer]=await Promise.all([loading,resume])
   if(muted||document.hidden)return
   if(!loop){
    loop=ctx.createBufferSource();loop.buffer=buffer;loop.loop=true
    loop.connect(level);loop.start()
   }
   level.gain.setTargetAtTime(.38,ctx.currentTime,.36)
  }catch(error){loading=null;console.warn('Café ambience unavailable',error)}
  update()
 }
 button.onclick=()=>{
  muted=button.getAttribute('aria-pressed')==='true'
  try{localStorage.setItem(preference,muted?'yes':'no')}catch{}
  if(muted){
   level.gain.setTargetAtTime(0,ctx.currentTime,.06)
   setTimeout(()=>{if(muted)ctx.suspend()},350)
  }else start()
  update()
 }
 function unlock(e){
  if(!e.isTrusted||e.target.closest?.('#city-sound')||muted||ctx?.state==='running')return
  start()
 }
 for(const event of ['pointerdown','touchend','keydown','click'])document.addEventListener(event,unlock,{capture:true,passive:true})
 function visibility(){
  if(document.hidden){if(ctx?.state==='running')ctx.suspend().catch(()=>{})}
  else if(!muted)start()
 }
 document.addEventListener('visibilitychange',visibility)
 window.addEventListener('pagehide',()=>{if(ctx?.state==='running')ctx.suspend().catch(()=>{})})
 window.addEventListener('pageshow',e=>{if(e.persisted)visibility()})
 update()
 start()
}
citySound()
try{scene=mount(table,zh,photos,name)}catch(error){console.warn(error);table.classList.add('no-gl')}

const portrait='<img src="assets/aurora-photo-web.jpg" alt="'+name+'">'
const role=t('产品与交互设计师','Product &amp; Interaction Designer')
const resume='assets/Qiuqi_Sun_Resume.pdf'
const shapes=[
 // Artwork coordinates keep the lifted silhouettes registered at any viewport size.
 ['identity',t('关于我','About me'),43.3,82,[641,645,807,690]],
 ['computer',t('技能与设计方向','Skills & design focus'),62.26,45,[855,547,1227,680]],
 ['memories',t('生活与旅行','Life & travel'),43.3,46,[612,537,836,615]],
 ['folder',t('简历与教育','Résumé & education'),81.2,46,[1245,576,1471,661]],
]
function identity(){
 return '<button class="flip" aria-pressed="false"><span class="faces"><span class="front"><b>✳</b><strong>'+name+'</strong><span>'+role+'</span><small>SAVANNAH, GA　 /　 SCAD</small></span><span class="back">'+portrait+'<span><strong>'+name+'</strong>'+template('profile').replace(/<\/?p>/g,'')+'</span></span></span></button><button class="turn">'+t('翻看背面','Turn over')+' ↻</button>'
}
function computer(){
 const links='<div class="reach"><a href="https://www.linkedin.com/in/qiuqisun1008" target="_blank" rel="noopener" aria-label="LinkedIn" title="LinkedIn"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect width="22" height="22" x="1" y="1" rx="2"/><path fill="#772634" d="M4.5 9h3v10.5h-3zM10 9h3v1.45C15 7.45 20 8 20 13.2v6.3h-3.1v-5.7c0-3.1-3.8-3.1-3.8.12v5.58H10z"/><circle cx="6" cy="5.8" r="1.8" fill="#772634"/></svg></a><a href="mailto:qiuqisun@gmail.com" aria-label="'+t('邮件','Email')+' qiuqisun@gmail.com" title="qiuqisun@gmail.com"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="1.5" y="4" width="21" height="16" rx="2"/><path d="m2 5 10 8L22 5"/></svg></a></div>'
 return '<div class="display"><div class="screen"><div class="mast">'+name+' <small>'+role+'</small>'+links+'</div><div class="switch"><button data-tab="tools">'+t('专业技能','Skills')+'</button><button data-tab="focus">'+t('设计方向','Design focus')+'</button></div><div class="pane"></div></div></div><div class="base"></div>'
}
function tab(id){
 const pane=$('.pane')
 detail.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===id))
 pane.innerHTML=(id==='tools'?'<p>'+t('用户研究 · 信息架构 · 交互原型 · 可用性测试 · 无障碍设计','User research · Information architecture · Prototyping · Usability testing · Accessibility')+'</p>':'')+template(id)
 pane.scrollTop=0
}
function folder(){
 return '<div class="sheet"><small>APT. SUN　 /　 CV</small><h2>'+name+'</h2><p>'+role+'</p><hr><a href="'+resume+'" target="_blank" rel="noopener">'+t('查看英文简历','View résumé')+' ↗</a><a download="Aurora_Sun_Resume.pdf" href="'+resume+'">'+t('下载 PDF','Download PDF')+' ↓</a>'+template('education')+'</div>'
}
let stopAlbum=()=>{}
function memories(){
 return '<div class="arc"></div><div class="pager"><button data-step="-1" aria-label="'+t('上一张','Previous')+'">←</button><button id="play"></button><button data-step="1" aria-label="'+t('下一张','Next')+'">→</button></div>'
}
function album(){
 const arc=$(".arc"),play=$('#play'),n=photos.length
 let position=0,playing=!quiet.matches,drag=null,frame,last=performance.now()
 const cards=photos.map((original,j)=>{
  const node=document.createElement('button')
  node.className='print'
  const f=original.cloneNode(true)
  f.hidden=false;f.querySelector('img').loading='eager'
  node.append(f);arc.append(node)
  return node
 })
 function refresh(){
  const spacing=Math.max(88,Math.min(innerWidth*.137,innerHeight*.25,215))
  const radius=spacing*6.8
  cards.forEach((card,j)=>{
   const offset=((j-position+n/2)%n+n)%n-n/2
   const angle=offset/6.8
   const size=1+.2*Math.max(0,1-Math.abs(offset))
   card.style.setProperty('--card-width',spacing*1.26+'px')
   card.style.transform='translate(-50%,-50%) translate('+Math.sin(angle)*radius+'px,'+((1-Math.cos(angle))*radius)+'px) rotate('+angle+'rad) scale('+size+')'
   card.style.zIndex=offset>=-.5&&offset<.5?110:100-Math.round(offset*8)
   card.style.opacity=Math.min(1,5-Math.abs(offset))
   card.tabIndex=Math.abs(offset)<.51?0:-1
  })
 }
 function tick(now){
  position=(position+Math.min(now-last,75)/2400)%n
  last=now;refresh();frame=requestAnimationFrame(tick)
 }
 function run(value){
  playing=value;cancelAnimationFrame(frame)
  play.textContent=playing?'Ⅱ':'▶'
  play.setAttribute('aria-label',playing?t('暂停','Pause'):t('播放','Play'))
  if(playing){last=performance.now();frame=requestAnimationFrame(tick)}
 }
 function step(d){run(false);position=(Math.round(position)+d+n)%n;refresh()}
 play.onclick=()=>playing?step(0):run(true)
 detail.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>step(+b.dataset.step))
 arc.onpointerdown=e=>{run(false);drag={x:e.clientX,start:position,card:e.target.closest('.print')};arc.setPointerCapture(e.pointerId)}
 arc.onpointermove=e=>{
  if(!drag)return
  const stride=cards[0].offsetWidth/1.26
  position=drag.start+(drag.x-e.clientX)/stride;refresh()
 }
 arc.onpointerup=e=>{
  if(!drag)return
  if(drag.card&&Math.abs(drag.x-e.clientX)<6)position=cards.indexOf(drag.card)
  drag=null;step(0)
 }
 arc.onpointercancel=()=>{drag=null;step(0)}
 dialog.onkeydown=e=>{
  if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
 }
 refresh();run(playing);addEventListener('resize',refresh)
 stopAlbum=()=>{cancelAnimationFrame(frame);removeEventListener('resize',refresh);dialog.onkeydown=null}
}
let active,opening,closing=false
const render=[identity,computer,memories,folder]
function fly(reverse){
 if(quiet.matches)return
 if(scene&&(detail.classList.contains('computer')||detail.classList.contains('folder'))){
  return scene.reveal(detail.classList.contains('computer')?1:3,dialog,detail,reverse)
 }
 const a=active.getBoundingClientRect(),b=detail.getBoundingClientRect()
 const scale=Math.min(a.width/b.width,a.height/b.height)
 const start='translate('+(a.left+a.width/2-b.left-b.width/2)+'px,'+(a.top+a.height/2-b.top-b.height/2)+'px) scale('+scale+') rotate(-9deg)'
 return detail.animate([{transform:start,opacity:.45},{transform:'none',opacity:1}],{duration:reverse?310:520,direction:reverse?'reverse':'normal',easing:'cubic-bezier(.21,.76,.27,1)'})
}
function open(i,pin){
 if(dialog.open)return
 active=pin
 dialog.setAttribute('aria-label',shapes[i][1])
 detail.className='detail '+shapes[i][0]
 detail.innerHTML=render[i]()
 if(i===1)tab('tools')
 scene?.select(i)
 if(i===2)album()
 dialog.append($('#city-sound'))
 dialog.showModal()
 opening=fly(false)
}
async function close(){
 if(closing)return
 closing=true
 const interrupted=opening?.inFlight
 opening?.cancel();opening=null
 dialog.classList.add('leaving')
 if(!interrupted)await fly(true)?.finished
 stopAlbum();scene?.select(-1)
 dialog.close()
 $('#studio').append($('#city-sound'))
 dialog.classList.remove('leaving')
 detail.classList.remove("rendered")
 detail.style.opacity=''
 detail.replaceChildren()
 closing=false
}
shapes.forEach(([kind,title,l,k,coords],i)=>{
 coords=scene?.bounds[i]??coords
 const xs=coords.filter((_,j)=>j%2===0),ys=coords.filter((_,j)=>j%2)
 const left=Math.min(...xs),top=Math.min(...ys),width=Math.max(...xs)-left,height=Math.max(...ys)-top
 const x=(left+width/2)/16.72,y=(top+height/2)/9.41,w=width/16.72,h=height/9.41

 const pin=document.createElement('button')
 pin.type='button'
 pin.className='pin '+kind+'-pin';pin.setAttribute('aria-haspopup','dialog')
 pin.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%'
 pin.innerHTML='<i></i><span>'+title+'</span>'
 pin.onpointerenter=pin.onfocus=()=>scene?.hover(i)
 pin.onpointerleave=pin.onblur=()=>scene?.hover(-1)
 const line=pin.querySelector('i'),label=pin.querySelector('span')
 new ResizeObserver(()=>{
  const rect=pin.getBoundingClientRect()
  const limit=label.offsetWidth/2+5
  const dx=Math.min(innerWidth-limit,Math.max(limit,rect.left+rect.width/2+(l-x)*table.clientWidth/100))-rect.left-rect.width/2
  const anchor=innerWidth<540&&!zh&&i===1?k-5:k
  const dy=(anchor-y)*table.clientHeight/100
  label.style.left='calc(50% + '+dx+'px)';label.style.top='calc(50% + '+dy+'px)'
  line.style.cssText='width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)'
 }).observe(table)
 pin.onclick=()=>open(i,pin)
 table.append(pin)
})
$('.dismiss').onclick=close
dialog.oncancel=e=>{e.preventDefault();close()}
dialog.onclick=e=>{
 if(e.target===dialog)return close()
 if(e.target.dataset.tab)tab(e.target.dataset.tab)

 if(e.target.closest('.turn,.flip')){
  const flipped=$('.flip').classList.toggle('flipped')
  $('.flip').setAttribute('aria-pressed',flipped)
  $('.turn').textContent=(flipped?t('翻回正面','Show front'):t('翻看背面','Turn over'))+' ↻'
 }
}
const links={profile:0,focus:1,archive:0,tools:1,life:2,education:3}
const key=location.hash.slice(1)
if(Object.hasOwn(links,key)){
 table.querySelectorAll('button')[links[key]].click()
 if(links[key]===1)tab(key)
}
})()
