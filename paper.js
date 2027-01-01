(()=>{
const $=s=>document.querySelector(s),root=document.documentElement,zh=root.lang.startsWith('zh'),t=(a,b)=>zh?b:a
const map=$('.cosmos'),sky=$('.sky'),pilot=$('#pilot'),book=$('#book'),play=$('#play'),pause=$('#pause'),canvas=$('#dust'),ctx=canvas.getContext('2d')
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
let dx=0,dy=0,tx=0,ty=0
let paused=reduced,day=false,w,h,particles=[],stars=[],frame=0,time=0,prev=0,drag=null,won=false,flight,travel
const rand=(a,b)=>a+Math.random()*(b-a)
function animate(el,frames,duration,delay=0){
 if(reduced||paused)return
 return el.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.21,.74,.32,1)'})
}
function size(){
 w=map.clientWidth;h=map.clientHeight
 const d=Math.min(devicePixelRatio,2)
 canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)
 stars=Array.from({length:w*h/1250},(_,i)=>[Math.random()*w,Math.random()*h,rand(.4,1.45),i%22===0,i%7])
 draw()
}
function star(x,y,r,col){
 ctx.fillStyle=col;ctx.beginPath()
 for(let i=0;i<8;i++){let a=i*Math.PI/4,l=i%2?r*.23:r;ctx.lineTo(x+l*Math.cos(a),y+l*Math.sin(a)*1.35)}
 ctx.fill()
}
function draw(){
 ctx.clearRect(0,0,w,h)
 const ink=day?'#233564':'#fff3cf'
 ctx.save();ctx.translate(w*.5,h*.49);ctx.rotate(-.22)
 ctx.strokeStyle=ink
 for(let i=0;i<3;i++){
 ctx.globalAlpha=i===0?.32:.21;ctx.setLineDash(i===1?[]:[4,7]);ctx.beginPath()
 ctx.ellipse(0,0,w*(.345+i*.136),h*(.285+i*.098),i===2?.52:0,0,Math.PI*2);ctx.stroke()
 }
 ctx.restore()
 for(const [x,y,r,big,p] of stars){
 ctx.globalAlpha=.57+.32*Math.sin(time*.0018+p)
 if(big)star(x,y,3+r*2,p<3?'#f38058':ink)
 else {ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x,y,r*.75,0,7);ctx.fill()}
 }
 if(collected.length){
 ctx.save();ctx.globalAlpha=.7;ctx.strokeStyle=day?'#b42e17':'#ffda64';ctx.setLineDash([3,5]);ctx.beginPath()
 for(const [x,y] of collected)ctx.lineTo(x,y)
 if(won)ctx.closePath()
 ctx.stroke()
 for(const [x,y] of collected)star(x,y,8,ctx.strokeStyle)
 ctx.restore()
 }
 for(const a of particles){
 const age=(time-a.start)/a.life
 if(age>=1)continue
 ctx.globalAlpha=1-age;star(a.x+a.dx*age,a.y+a.dy*age+age*age*42,a.r*(1-age),a.c)
 }
 particles=particles.filter(a=>time<a.start+a.life);ctx.globalAlpha=1
}
function tick(now){
 if(now-prev>32){time+=Math.min(now-prev,50);prev=now
 if(Math.abs(tx-dx)+Math.abs(ty-dy)>.05){
 dx+=(tx-dx)*.12;dy+=(ty-dy)*.12
 sky.style.setProperty('--dx',dx+'px');sky.style.setProperty('--dy',dy+'px')
 }
 draw()}
 frame=requestAnimationFrame(tick)
}
function motion(){
 cancelAnimationFrame(frame);map.classList.toggle('paused',paused)
 pause.textContent=paused?t('▶  Play','▶  播放'):t('Ⅱ  Pause','Ⅱ  暂停')
 if(!paused)frame=requestAnimationFrame(tick)
 else {particles=[];draw();sky.getAnimations({subtree:true}).forEach(a=>{if(!a.animationName)a.cancel()})}
}
pause.onclick=()=>{paused=!paused;motion()}
function burst(x,y,n=22,range=105){
 if(paused)return
 for(let i=0;i<n;i++){
 const a=rand(0,6.28),v=rand(range*.2,range)
 particles.push({x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v-30,r:rand(2,9),c:['#ffcd36','#ff7859','#ffefca','#a6d5ff'][i%4],start:time,life:rand(400,1150)})
 }
}
const center=e=>{const b=e.getBoundingClientRect(),m=map.getBoundingClientRect();return [b.left+b.width/2-m.left,b.top+b.height/2-m.top]}
$('.day').onclick=e=>{
 day=!day;root.classList.toggle('light',day);e.currentTarget.setAttribute('aria-pressed',day)
 burst(...center(e.currentTarget),80,w*.42);draw()
 animate(map,[{filter:'brightness(1.6)'},{filter:'brightness(1)'}],600)
}
function launch(){
 const rocket=$('.rocket')
 burst(...center(rocket))
 animate(rocket,[{transform:'translate(-105vw,70vh) rotate(14deg)'},{transform:'translate(-51vw,15vh) rotate(38deg)'},{transform:'none'}],1600)
}
$('.hand').onclick=launch
$('.whale').onclick=e=>{
 burst(...center(e.currentTarget),38,145)
 animate(e.currentTarget,[{transform:'none'},{transform:'translateY(-15vh) rotate(160deg)'},{transform:'rotate(360deg)'}],1650)
}
const collected=[]
const goals=[]
function score(){
 const n=goals.filter(g=>g.hidden).length
 play.textContent=won?t('★ All five! Play again','★ 集齐了！再玩一次'):t('Drag the astronaut  ·  ★ ','拖动宇航员收集星星  ·  ★ ')+n+' / 5'
}
function reset(){
 collected.length=0;won=false;goals.forEach(g=>g.hidden=false)
 pilot.style.left=pilot.style.top='';score()
}
function place(){
 const points=innerWidth>innerHeight?[[8,22],[47,10],[76,48],[69,75],[32,53]]:[[27,10],[88,28],[29,37],[55,70],[27,86]]
 goals.forEach((g,i)=>{g.style.left=points[i][0]+'%';g.style.top=points[i][1]+'%'})
 reset()
}
function collect(g){
 if(g.hidden)return
 collected.push(center(g));burst(...center(g));g.hidden=true;draw()
 if(goals.every(a=>a.hidden)){
 won=true;launch();$('.whale').click()
 for(let i=0;i<10;i++)burst(rand(0,w),rand(0,h),20,160)
 }
 score()
}
function move(x,y){
 const r=sky.getBoundingClientRect()
 pilot.style.left=Math.min(r.width-22,Math.max(22,x-r.left))+'px'
 pilot.style.top=Math.min(r.height-22,Math.max(22,y-r.top))+'px'
 const [px,py]=center(pilot)
 for(const g of goals){
 if(g.hidden)continue
 const [gx,gy]=center(g)
 if(Math.hypot(px-gx,py-gy)<Math.max(30,pilot.offsetWidth*.56))collect(g)
 }
}
for(let i=0;i<5;i++){
 let g=document.createElement('button');g.className='spark';g.textContent='✦';g.style.animationDelay=-i*.45+'s'
 g.setAttribute('aria-label',t('Fly to star ','飞向星星 ')+(i+1))
 g.onclick=()=>{
 const b=g.getBoundingClientRect(),p=pilot.getBoundingClientRect()
 move(b.x+b.width/2,b.y+b.height/2)
 animate(pilot,[{transform:'translate('+(p.x-pilot.getBoundingClientRect().x)+'px,'+(p.y-pilot.getBoundingClientRect().y)+'px) rotate(-30deg)'},{transform:'none'}],430)
 }
 goals.push(g);sky.append(g)
}
pilot.onpointerdown=e=>{pilot.setPointerCapture(e.pointerId);drag=e.pointerId}
pilot.onlostpointercapture=()=>drag=null
pilot.onkeydown=e=>{
 const a={ArrowLeft:[-22,0],ArrowRight:[22,0],ArrowUp:[0,-22],ArrowDown:[0,22]}[e.key]
 if(!a)return
 e.preventDefault();const b=pilot.getBoundingClientRect();move(b.x+b.width/2+a[0],b.y+b.height/2+a[1])
}
play.onclick=()=>{
 if(won)reset()
 pilot.focus({preventScroll:true})
 animate(pilot,[{scale:1},{scale:1.6,rotate:'18deg'},{scale:1}],760)
}
let lastTrail=0
map.onpointermove=e=>{
 if(!paused && !reduced && e.pointerType==='mouse'){
 tx=(e.clientX/w-.5)*19;ty=(e.clientY/h-.5)*15
 }
 if(drag===e.pointerId)move(e.clientX,e.clientY)
 if(time-lastTrail>45){lastTrail=time;burst(e.clientX,e.clientY-map.getBoundingClientRect().top,2,14)}
}
canvas.onclick=e=>burst(e.offsetX,e.offsetY)
function enter(e){
 if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||paused||reduced)return
 e.preventDefault();if(travel)return
 const link=e.currentTarget,img=link.querySelector('img'),b=img.getBoundingClientRect()
 if(book.open)book.close()
 const veil=document.createElement('div')
 veil.style.cssText='position:fixed;inset:0;background:#112151;z-index:100;pointer-events:none'
 const clone=img.cloneNode()
 clone.style.cssText='position:absolute;left:'+b.x+'px;top:'+b.y+'px;width:'+b.width+'px'
 veil.append(clone);document.body.append(veil)
 animate(veil,[{background:'transparent'},{background:'#112151'}],540)
 const dx=innerWidth/2-b.x-b.width/2,dy=innerHeight/2-b.y-b.height/2
 clone.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) rotate(9deg) scale('+Math.min(innerWidth,innerHeight)*.52/b.width+')'}],{duration:590,fill:'forwards',easing:'cubic-bezier(.65,0,.23,1)'})
 travel=setTimeout(()=>{try{sessionStorage.paperArrival=JSON.stringify([link.pathname,Date.now()])}catch{}location.assign(link.href)},600)
 window.addEventListener('pagehide',()=>{clearTimeout(travel);travel=null;veil.remove()},{once:true})
}
const worlds=[...document.querySelectorAll('.world')]
worlds.forEach((a,i)=>{
 a.style.setProperty('--delay',-i*.76+'s');a.style.setProperty('--depth',i%2?'.65':'1.1');a.onclick=enter
 a.onpointerenter=()=>burst(...center(a),12,a.offsetWidth*.75)
 const entry=document.createElement('a');entry.href=a.href;entry.onclick=enter
 const label=document.createElement('div'),detail=document.createElement('small')
 label.textContent=a.textContent;detail.textContent=a.dataset.field;label.append(detail)
 entry.append(a.querySelector('img').cloneNode(),label);book.append(entry)
 if(location.hash==='#project-'+a.dataset.route)a.classList.add('return')
})
$('#index').onclick=()=>book.showModal()
$('.home-links a[href="#projects"]').onclick=e=>{e.preventDefault();book.showModal()}
book.querySelector('button').onclick=()=>book.close()
book.onclick=e=>{if(e.target!==book)return;const r=book.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)book.close()}
const pin=()=>$('.site-header').classList.toggle('pinned',scrollY>30)
addEventListener('scroll',pin);pin()
size();place();motion()
addEventListener('resize',()=>{if(w!==map.clientWidth||h!==map.clientHeight){size();place()}})
if(root.dataset.sunrise){
 const pieces=[...sky.querySelectorAll('.world,.spark,.whale,.hand,#pilot,.rocket')]
 delete root.dataset.sunrise
 const intro=[]
 intro.push(animate($('.identity'),[{transform:'rotate(-95deg) scale(.04)',opacity:0},{transform:'rotate(-5deg) scale(1)'}],1200))
 pieces.forEach((el,i)=>{
 const [x,y]=center(el)
 intro.push(animate(el,[{transform:'translate('+(w*.5-x)+'px,'+(h*.45-y)+'px) rotate(-180deg) scale(.03)',opacity:0},{transform:'none',opacity:1}],1050,380+i*55))
 })
 const skip=$('#skip');skip.style.display='block'
 for(const el of [$('.dock'),$('.site-header')])intro.push(animate(el,[{opacity:0},{opacity:1}],380,1900))
 const finish=()=>{intro.forEach(a=>a?.finish());skip.style.display=''}
 skip.onclick=finish;setTimeout(finish,2350)
 burst(w*.5,h*.45,120,w*.5)
}
})()
