import {rig} from './atelier-rig.js?v=31'

const clamp=(v,lo=-1,hi=1)=>Math.max(lo,Math.min(hi,v))
const sat=v=>clamp(v,0,1)
const ease=v=>sat(v)**2*(3-2*sat(v))
const poses={
 portrait:[768,512,1024], beauty:[774,309,639],
 textile:[603,763,522], jewels:[779,749,365], bag:[453,824,400]
}

// A damped joint. Bound the integration step for low-refresh displays and
// when gestures arrive between animation frames.
class Joint {
 value=0
 speed=0
 move(goal,rate,damping,dt,instant){
   if(instant){this.value=goal;this.speed=0;return goal}
   const count=Math.ceil(dt*150),step=dt/count
   for(let i=0;i<count;i++){
     this.speed+=step*(rate*rate*(goal-this.value)-2*damping*rate*this.speed)
     this.value+=this.speed*step
   }
   return this.value
 }
}

export async function studio(button,{viewer=false}={}){
 const canvas=button.querySelector('canvas')
 const poster=button.querySelector('[data-portrait]')
 const surface=viewer?canvas:button
 const quiet=matchMedia('(prefers-reduced-motion: reduce)')
 const reset=document.querySelector('[data-home]')
 const [eyesX,eyesY,neck,tilt,roll,spine,chain,...waves]=Array.from({length:11},()=>new Joint())
 let press,dragged=false,goalX=0,goalY=0,action=-1,started=-10000
 let active=true,lost=false,pending=0,timer=0,prior=0,clock=0,nextBlink=3.25,blinkStart=-1
 let choice='portrait',scale=1,view,goalView,aspect=1
 await poster.decode()
 const actor=rig(canvas,poster)
 function wake(){
   if(!active||lost||document.hidden||pending)return
   clearTimeout(timer)
   pending=requestAnimationFrame(frame)
 }
 function frame(now){
   pending=0
   if(!active||lost||document.hidden||!view)return
   const dt=clamp((now-prior)/1000,.001,.055)
   prior=now
   const still=quiet.matches
   if(!still)clock+=dt
   const age=(now-started)/1000
   const strength=age<1.18?(still?1:ease(age/.175)*ease((1.18-age)/.38)):0
   const wink=action===0?strength:0,smile=action===1?strength:0,brow=action===2?strength:0
   if(clock>=nextBlink){blinkStart=clock;nextBlink=clock+2.9+Math.random()*2.6}
   const b=clock-blinkStart
   const blink=still?0:ease(b/.067)*ease((.203-b)/.104)*(1-strength)
   const phase=clock*1.47+.17*Math.sin(clock*.71)
   const breath=still?0:.47-.49*Math.cos(phase)+.089*Math.sin(phase*2)
   const drift=still?0:Math.sin(clock*1.06)+.32*Math.sin(clock*2.01)
   // Eyes lead the neck, then re-centre a little as the head catches up.
   // Looking at the top corner should not force the chin to the ceiling.
   const gazeX=eyesX.move(goalX,39,.91,dt,still)
   const gazeY=eyesY.move(goalY,38,.92,dt,still)
   const yaw=neck.move(goalX*.466+.009*drift,press?.moved?17:10.5,.94,dt,still)
   const pitch=tilt.move(goalY*(goalY<0 ? .205 : .158)*(1-.6*Math.abs(goalX))+.009*drift+
     .031*wink-.034*brow+.032*smile,press?.moved?16:10,.95,dt,still)
   const bank=roll.move(-yaw*.055+.006*drift+(still?0:-.077*wink+.106*brow+.029*smile),11,.87,dt,still)
   const chest=spine.move(yaw,7,.94,dt,still)
   const swing=chain.move(-chest*3.5,8,.53,dt,still)
   const h1=waves[0].move(yaw,13,.65,dt,still)
   const h2=waves[1].move(yaw,12,.64,dt,still)
   const t1=waves[2].move(h1,9,.61,dt,still)
   const t2=waves[3].move(h2,8,.59,dt,still)
   const k=still?1:1-Math.exp(-dt*11)
   view=view.map((a,i)=>a+(goalView[i]-a)*k)
   actor.draw({
     x:clamp(gazeX*1.17-yaw*.97),y:clamp(-gazeY*1.26+pitch*1.6+brow*.12),
     blink,wink:Math.min(1,1.5*wink),smile:Math.max(smile,.95*wink),brow,
     yaw,pitch,roll:bank,chest,swing,breath,sway:drift*1.7,hair:[h1,h2,t1,t2],time:clock
   },view)
   button.classList.add('live')
   if(still){
     if(strength)timer=setTimeout(wake,Math.max(16,1190-age*1000))
   }else wake()
 }
 function reframe(){
   const [cx,cy,size]=poses[choice]
   const base=viewer&&choice==='portrait'?Math.max(1024,676/aspect):size
   const h=base*scale
   const anchorY=choice==='portrait'?337:cy
   goalView=[cx,Math.min(1024-h/2,anchorY+(cy-anchorY)*scale),h]
   if(!view)view=goalView.slice()
   wake()
 }
 function fit(){
   const {width,height}=canvas.getBoundingClientRect()
   if(!width||!height)return
   const r=Math.min(2,window.devicePixelRatio,2048/Math.max(width,height))
   aspect=width/height
   actor.resize(Math.round(width*r),Math.round(height*r))
   reframe()
 }
 function aim(x,y,manual=false){
   goalX=clamp(x);goalY=clamp(y)
   if(!viewer){
     button.classList.toggle('rotated',manual)
     button.classList.toggle('key-pose',manual&&!press)
   }
   wake()
 }
 function home(){aim(0,0)}
 function react(){
   action=(action+1)%3
   started=performance.now()
   nextBlink=clock+3.1
   button.dataset.expression=['wink','smile','curious'][action]
   wake()
 }
 function follow(e){
   if(!active||!e.isPrimary||!view)return
   if(press){
     if(e.pointerId!==press.id)return
     const dx=e.clientX-press.x,dy=e.clientY-press.y
     if(!press.moved&&Math.hypot(dx,dy)<6)return
     press.moved=dragged=true
     aim(Math.tanh(press.u+dx/press.range),Math.tanh(press.v+dy/(press.range*.82)),true)
   }else if(e.pointerType!=='touch'){
     const rect=canvas.getBoundingClientRect()
     const unit=rect.height/view[2]
     const x=rect.left+rect.width*.5+(774-view[0])*unit
     const y=rect.top+rect.height*.5+(350-view[1])*unit
     aim(Math.tanh((e.clientX-x)/Math.min(innerWidth*.30,unit*440)),
         Math.tanh((e.clientY-y)/Math.min(innerHeight*.35,unit*330)))
   }
 }
 function release(e){
   if(!press||e.pointerId!==press.id)return
   if(press.moved||e.type==='pointercancel')home()
   press=null
 }
 surface.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||press)return
   dragged=false
   const b=surface.getBoundingClientRect()
   press={x:e.clientX,y:e.clientY,id:e.pointerId,u:goalX,v:goalY,moved:false,
     range:Math.max(65,Math.min(b.width*.33,b.height*.228))}
   surface.setPointerCapture(e.pointerId)
 })
 addEventListener('pointermove',follow,{passive:true})
 for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,release)
 document.documentElement.addEventListener('pointerleave',()=>{if(!press)home()})
 window.addEventListener('blur',()=>{press=null;home()})
 surface.addEventListener('click',e=>{
   if(!dragged||e.detail===0)react()
   dragged=false
 })
 surface.addEventListener('keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey)return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')aim(goalX+(e.key==='ArrowLeft'?-.5:.5),goalY,true)
   else if(e.key==='ArrowUp'||e.key==='ArrowDown')aim(goalX,goalY+(e.key==='ArrowUp'?-.5:.5),true)
   else if(e.key==='Home'||e.key==='Escape')reset.click()
   else if(viewer&&(e.key==='Enter'||e.key===' '))react()
   else return
   e.preventDefault();e.stopPropagation()
 })
 reset.onclick=()=>{
   home()
   if(viewer){scale=1;reframe()}
   else button.focus({preventScroll:true})
 }
 if(viewer){
   const wire=document.querySelector('[data-wire]')
   wire.onclick=()=>{
     const visible=wire.getAttribute('aria-pressed')!=='true'
     wire.setAttribute('aria-pressed',visible)
     actor.wire(visible)
     if(visible)select('beauty')
     else home()
   }
   const controls=document.querySelectorAll('[data-view]')
   function select(name){
     choice=name;scale=1;button.dataset.viewing=choice
     for(const b of controls)b.setAttribute('aria-pressed',b.dataset.view===name)
     home();reframe()
   }
   for(const b of controls)b.onclick=()=>select(b.dataset.view)
   select(choice)
   document.querySelector('[data-smile]').onclick=react
   function zoom(by){
     scale=clamp(scale*by,Math.min(.78,256/poses[choice][2]),1024/poses[choice][2])
     reframe()
   }
   canvas.addEventListener('wheel',e=>{
     if(e.ctrlKey)return
     e.preventDefault();zoom(Math.exp(clamp(e.deltaY,-110,110)*.0018))
   },{passive:false})
   for(const b of document.querySelectorAll('[data-zoom]'))b.onclick=()=>zoom(+b.dataset.zoom)
 }
 new ResizeObserver(fit).observe(canvas)
 new IntersectionObserver(([entry])=>{
   active=entry.isIntersecting
   if(active)wake()
   else clearTimeout(timer)
 }).observe(canvas)
 quiet.addEventListener('change',wake)
 document.addEventListener('visibilitychange',wake)
 canvas.addEventListener('webglcontextlost',e=>{
   e.preventDefault();lost=true;button.classList.remove('live')
 })
 canvas.addEventListener('webglcontextrestored',()=>{lost=false;fit()})
 fit()
}
