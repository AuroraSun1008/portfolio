import {T,universe} from './voyage-space.js'
import {traveller} from './voyage-traveler.js'
const $=sel=>document.querySelector(sel), root=document.documentElement, zh=root.lang.startsWith('zh'),t=(en,cn)=>zh?cn:en
const map=$('.cosmos'),hill=$('#hill'),house=$('#cottage'),title=$('.identity'),book=$('#book'),canvas=$('#story'),ctx=canvas.getContext('2d')
const rad=Math.PI/180,tau=2*Math.PI,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)),wrap=n=>Math.atan2(Math.sin(n),Math.cos(n)),ease=n=>clamp(n)**2*(3-2*clamp(n))
const camera=new T.PerspectiveCamera(70,1,.1,500),space=universe($('#space'),camera),tmp=new T.Vector3()
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let w,h,f,portrait,scale,yaw=0,aim=0,pitch=0,tilt=0,clock=0,last=0,paused=reduced,opening=!!root.dataset.sunrise&&!reduced,age=0
let docked=0,lastHot=null
let held=null,vx=0,slip=false,px=.58,py=.78,active=false,departure=null,hot=null,homeGlow=0
let tx=.5,ty=.7,walk=.5,step=0,face=1,air=0,bank=0,wait=0
const rocket=new Image();rocket.src='./assets/voyage/rocket.webp'
const stars=[],paths=[],sprites=[],stops=[],links=[...document.querySelectorAll('.world')]
const names={plantpal:[-37,12,16,4.8],nightshift:[36,16,24,5.8],skillswap:[82,-6,18,4.9],kohler:[124,10,27,6],peloton:[164,-9,16,5.2],deafconnect:[-148,12,22,5.6],sway:[-110,-5,14,4.6],fleura:[-74,10,23,6.4]}
const home={angle:0,lat:0,name:t('Home','小屋')}
stops.push(home)
function point(angle,lat,r){
 return new T.Vector3(r*Math.sin(angle)*Math.cos(lat),r*Math.sin(lat),-r*Math.cos(angle)*Math.cos(lat))
}
const charts=[
 [16,24,[[0,0],[4,2],[6,-1],[10,0],[11,3],[8,5],[6,-1]]],
 [62,29,[[0,0],[4,1],[6,5],[9,2],[14,4],[15,0],[11,-2],[9,2]]],
 [105,-19,[[0,1],[3,0],[6,2],[11,3],[13,6],[16,0],[11,3]]],
 [150,10,[[0,0],[3,6],[6,1],[11,3],[15,1]]],
 [-93,26,[[0,1],[5,2],[8,6],[11,2],[15,5],[17,2],[11,2]]],
 [-165,-22,[[0,1],[6,2],[9,4],[12,1],[15,4]]],
 [-50,-9,[[0,1],[5,2],[9,7],[10,1],[14,0],[18,-3]]]
].map(([az,alt,pairs])=>pairs.map(([x,y])=>point((az+x)*rad,(alt+y)*rad,17)))
function project(v){
 tmp.copy(v).applyMatrix4(camera.matrixWorldInverse)
 const z=-tmp.z
 return [w/2+f*tmp.x/z,h/2-f*tmp.y/z,z]
}
function go(a){
 active=false;hot=null;vx=0;aim=yaw+wrap(a.angle-yaw);tilt=a.lat;px=.5;py=.68
}
function position(el,x,y,size){
 el.style.width=size+'px'
 el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'
}
const shelves=new Map()
for(const [title,ids] of [
 [t('Everyday products','日常产品'),['plantpal','skillswap','nightshift']],
 [t('Services & systems','服务与系统'),['kohler','deafconnect','peloton']],
 [t('Interactive experiments','互动实验'),['sway','fleura']]
]){
 const shelf=document.createElement('section'),heading=document.createElement('h3')
 heading.textContent=title;shelf.append(heading);book.append(shelf)
 for(const id of ids)shelves.set(id,shelf)
}
for(const el of links){
 const id=el.dataset.route,[degrees,latitude,distance,size]=names[id]
 const label=el.querySelector('span'),obj={el,id,name:label.textContent,angle:degrees*rad,lat:latitude*rad,distance,size}
 sprites.push(obj);stops.push(obj)
 const entry=document.createElement('a'),desc=document.createElement('div'),field=document.createElement('small')
 entry.href=el.href;desc.textContent=obj.name;field.textContent=el.dataset.field;desc.append(field);entry.append(el.querySelector('img').cloneNode(),desc);(shelves.get(id)||book).append(entry)
 label.append(field.cloneNode(true))
 el.onpointerenter=()=>hot=obj
 el.onpointerleave=()=>{if(hot===obj)hot=null}
 el.onclick=e=>enter(e,obj)
 entry.onclick=e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){book.close();enter(e,obj)}}
 el.onfocus=()=>{if(el.matches(':focus-visible'))go(obj)}
}
for(const [id,a,b,d,s,label] of [['moon',-9,30,34,5,t('Moon','月亮')],['whale',61,-15,28,9,t('Star whale','星鲸')],['balloon',-58,-16,17,2.2,t('Balloon','热气球')],['moon',138,33,42,7,t('Moon','月亮')],['whale',-177,24,32,12,t('Whale','鲸鱼')],['balloon',-126,28,20,2.5,t('Balloon','热气球')]]){
 const el=document.createElement('button');el.className='guest';el.innerHTML='<img alt="" draggable="false" src="./assets/voyage/'+id+'.webp">';el.setAttribute('aria-label',label)
 const guest={el,id,angle:a*rad,lat:b*rad,distance:d,size:s,guest:true,play:-10}
 el.onclick=()=>{guest.play=clock;spark(guest.x,guest.y,52)}
 $('#scene').append(el);sprites.push(guest)
}
stops.sort((a,b)=>a.angle-b.angle)
for(const stop of stops){
 const dot=document.createElement('button')
 dot.title=stop.name;dot.setAttribute('aria-label',stop.name);dot.textContent=stop===home?'⌂':'✦'
 dot.onclick=()=>go(stop);stop.dot=dot;$('.rail').append(dot)
}
const contact=document.createElement('a')
contact.textContent=t('Contact Aurora ↓','联系 Aurora ↓')
contact.href='#connect';contact.onclick=()=>book.close()
book.append(contact)
const start=stops.find(o=>'#project-'+o.id===location.hash)
if(start){go(start);yaw=aim;pitch=tilt}
function resize(){
 w=map.clientWidth;h=map.clientHeight;portrait=w<h*.95;scale=Math.min(w/1100,h/730)
 const d=Math.min(devicePixelRatio,2)
 canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)
 f=Math.max(h*.61,w*.374)
 camera.fov=2*Math.atan(h/2/f)/rad;camera.aspect=w/h;camera.updateProjectionMatrix()
 space?.resize(w,h)
}
resize();addEventListener('resize',resize)
function spark(x,y,n){
 if(paused)return
 for(let i=0;i<n;i++){const a=Math.random()*tau,r=Math.random()*100+12;stars.push([x,y,Math.cos(a)*r,Math.sin(a)*r,clock,Math.random()*4+1])}
}
function glint(x,y,r,alpha=1){
 ctx.globalAlpha=clamp(alpha);ctx.fillStyle='#ffe5a0';ctx.beginPath()
 for(let i=0;i<8;i++){const a=i*tau/8,s=i%2?r*.23:r;ctx.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s*1.35)}
 ctx.fill();ctx.globalAlpha=1
}
function glow(x,y,r,a){
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba(255,211,103,'+a+')');g.addColorStop(1,'rgba(255,178,45,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function enter(e,obj){
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||paused)return
 e.preventDefault();if(slip||departure)return
 finish();go(obj);departure={obj,time:clock,from:camera.position.clone()}
}
addEventListener('pageshow',e=>{if(e.persisted){if(departure)departure.obj.el.querySelector('span').style.opacity=1;departure=null;active=false;clock+=.02;map.style.opacity='1'}})
function finish(){opening=false;delete root.dataset.sunrise}
$('#skip').onclick=finish
$('#home').onclick=()=>go(home)
$('#home').setAttribute('aria-label',$('#home').title)
house.onclick=()=>{homeGlow=clock+2;go(home)}
$('#index').onclick=()=>book.showModal()
$('.home-links a[href="#projects"]').onclick=e=>{e.preventDefault();book.showModal()}
book.querySelector('button').onclick=()=>book.close()
book.onclick=e=>{const r=book.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)book.close()}
const pin=()=>$('.site-header').classList.toggle('pinned',scrollY>30)
addEventListener('scroll',pin);pin()
function pauseUI(){
 const name=paused?t('Play','播放'):t('Pause','暂停')
 $('#pause').title=name;$('#pause').setAttribute('aria-label',name)
 $('#pause path').setAttribute('d',paused?'M7 5L18 12 7 19Z':'M8 5V19M16 5V19')
}
pauseUI()
$('#pause').onclick=()=>{paused=!paused;pauseUI()}
function target(e){
 const r=map.getBoundingClientRect()
 px=clamp((e.clientX-r.left)/w);py=clamp((e.clientY-r.top)/h);active=true
}
map.ondragstart=e=>e.preventDefault()
map.onpointerdown=e=>{
 if(e.target.closest('.dock,#skip')||departure)return
 finish();target(e);slip=false;vx=0
 held={id:e.pointerId,x:e.clientX,y:e.clientY,a:aim,b:tilt,last:e.clientX}
}
map.onpointermove=e=>{
 if(departure||opening||e.target.closest('.dock')&&!held)return
 target(e)
 if(!held||held.id!==e.pointerId)return
 const dx=e.clientX-held.x,dy=e.clientY-held.y
 if(Math.hypot(dx,dy)>6)slip=true
 if(!slip)return
 map.setPointerCapture(e.pointerId)
 const rate=2.2/w
 aim=held.a-dx*rate;tilt=clamp(held.b+dy*1.65/h,-1.16,1.16)
 vx=clamp((held.last-e.clientX)*rate,-.065,.065);held.last=e.clientX
}
map.onpointerup=map.onpointercancel=e=>{
 if(!held)return
 held=null;aim+=vx*3.5
 if(!slip&&!e.target.closest('button,a'))spark(px*w,py*h,22)
 
 if(slip){hot=null;active=false}
 setTimeout(()=>slip=false,40)
}
map.onpointerleave=e=>{if(!held&&e.pointerType!=='touch')active=false}
map.addEventListener('wheel',e=>{
 if(departure||e.ctrlKey)return
 if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.shiftKey){
 e.preventDefault();aim+=clamp((e.deltaX||e.deltaY)*.0025,-.5,.5);active=false
 }
},{passive:false})
addEventListener('keydown',e=>{
 if(book.open||departure)return
 if(e.key==='Escape'){finish();go(home)}
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault();finish();active=false
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
 const dir=e.key==='ArrowLeft'?-1:1
 const next=stops.map(o=>({o,d:(dir*(o.angle-aim)+tau*100)%tau})).filter(k=>k.d>.01).sort((a,b)=>a.d-b.d)[0]
 aim+=next.d*dir;tilt=next.o.lat
 }else tilt=clamp(tilt+(e.key==='ArrowUp'?.18:-.18),-1.16,1.16)
})
function drawRocket(x,y,len,rot){
 ctx.save();ctx.translate(x,y);ctx.rotate(rot)
 glow(0,len*.51,len*.36,.7)
 ctx.fillStyle='#ffbc4c';ctx.beginPath();ctx.moveTo(-len*.056,len*.35);ctx.lineTo(0,len*(.66+.12*Math.sin(clock*36)));ctx.lineTo(len*.056,len*.35);ctx.fill()
 if(rocket.naturalWidth){let width=rocket.naturalWidth/rocket.naturalHeight*len;ctx.beginPath();ctx.ellipse(0,0,width*.44,len*.55,0,0,tau);ctx.clip();ctx.drawImage(rocket,-width/2,-len/2,width,len)}
 ctx.restore()
}
function frame(now){
 const dt=Math.min(.045,(now-last)/1000);last=now
 if((!paused&&!book.open)||departure)clock+=dt
 if(opening){age+=dt;if(age>=4.5)finish()}
 const intro=opening?1-ease(age/3.4):0
 const fly=departure?ease((clock-departure.time)/1.42):0
 const follow=paused?1:1-Math.exp(-dt*(held?16:6))
 yaw+=wrap(aim-yaw)*follow;pitch+=(tilt-pitch)*follow
 const look=yaw-intro*1.35,up=pitch+intro*.56
 camera.rotation.set(up,-look,0,'YXZ')
 const right=active&&!paused?(px-.5)*(portrait?.55:1.35):0
 camera.position.lerp(tmp.set(Math.cos(look)*right,active&&!paused?(.5-py)*.7:0,Math.sin(look)*right),follow*.45)
 if(opening)camera.position.set(0,0,6*intro)
 if(departure){
  const o=departure.obj
  camera.position.lerpVectors(departure.from,point(o.angle,o.lat,o.distance*.95),fly)
 }
 camera.updateMatrixWorld();space?.draw(clock)
 if(!space){map.style.backgroundPosition=(50-Math.sin(look)*50)+'% '+(50+up*36)+'%'}
 ctx.clearRect(0,0,w,h)
 const near=1-ease((Math.abs(wrap(look))-.08)/.63)
 const hillW=Math.max(w*1.08,h*.655)
 const hx=w/2+(portrait?Math.max(0,hillW*.313-w*.34):0)-Math.sin(look)*w*.52+camera.position.x*7
 const hy=h*(.764+(1-near)*.48+up*.48+fly*.6)
 const ground=x=>hy+hillW*(.318+Math.pow((x-hx)/hillW,2)*.49-.318)
 hill.style.width=hillW+'px';hill.style.transform='translate3d('+(hx-hillW/2)+'px,'+(hy-hillW*.318)+'px,0)'
 hill.style.opacity=house.style.opacity=near
 house.style.visibility=near<.5?'hidden':'visible'
 const windowX=hx-hillW*.313,windowY=hy-hillW*.008
 position(house,windowX,windowY,hillW*.14);house.style.height=hillW*.15+'px'
 const titleX=w*.5-Math.sin(look)*f, titleY=h*(portrait?.445:.395)+Math.sin(up)*f
 title.style.transform='translate3d('+titleX+'px,'+titleY+'px,0) translate(-50%,-50%)'
 title.style.opacity=(1-ease(Math.abs(wrap(look))/.48))*(1-ease(Math.abs(up)/.64))*(1-fly)*(opening?ease((age-2.35)/1.25):1)
 const current=stops.reduce((a,b)=>Math.abs(wrap(a.angle-look))<Math.abs(wrap(b.angle-look))?a:b)
 for(const o of stops)o.dot.classList.toggle('active',o===current)
 for(const o of sprites){
  let a=o.angle,b=o.lat
  if(portrait&&!o.guest){if(o.id==='plantpal'||o.id==='nightshift'){const adjust=1-ease(Math.abs(wrap(look))/.62);a*=1-.65*adjust;b+=.13*adjust}}
  if(o.guest&&portrait&&o.id==='moon'&&a<0){b=.51;a=-.016}
  if(o.guest&&!(portrait&&o.id==='moon'&&o.angle<0)){
   a+=.095*Math.sin(clock*.25+o.angle)
   b+=.037*Math.sin(clock*.52+o.lat)+Math.max(0,Math.sin(clamp((clock-o.play)/2.4)*Math.PI))*.29
  }
  if(departure?.obj===o){a=T.MathUtils.lerp(a,o.angle,fly);b=T.MathUtils.lerp(b,o.lat,fly)}
  const [x,y,z]=project(point(a,b,o.distance))
  const size=o.size*f/Math.max(1,z)*(portrait&&!o.guest?.68:1)
  const visible=z>1&&x>-size*.6&&x<w+size*.6&&y>-size*.7&&y<h+size*.7
  o.el.style.visibility=visible?'visible':'hidden'
  if(!visible)continue
  o.x=x;o.y=y+(departure?0:Math.sin(clock*.87+o.angle*6)*4);o.w=size
  position(o.el,x,o.y,size)
  o.el.style.opacity=departure?.obj===o?1:1-fly
  o.el.style.zIndex=departure?.obj===o?7:o.guest?1:2
  if(departure?.obj===o)o.el.querySelector('span').style.opacity=1-fly
 }
 // Tiny drifting lights and a meteor follow bearings in world space.
 for(let i=0;i<135;i++){
  const [x,y,z]=project(point(i*2.4,Math.sin(i*8.51)*1.23,9+i%31))
  if(z>0&&x>0&&x<w&&y>0&&y<h)glint(x,y,2+i%5,.52+.44*Math.sin(clock*1.4+i))
 }
 if(!opening&&!departure){
  for(const group of charts){
   const points=group.map(project)
   if(points.some(p=>p[2]<2))continue
   ctx.beginPath()
   for(const [sx,sy] of points)ctx.lineTo(sx,sy)
   if(active&&!paused&&!held&&air>.45&&points.some(([sx,sy])=>Math.hypot(sx-tx*w,sy-ty*h)<32)&&(!group.lit||clock-group.lit>4)){
    group.lit=clock
    points.forEach(([sx,sy])=>spark(sx,sy,6))
   }
   const lit=group.lit&&clock-group.lit<4
   ctx.strokeStyle=lit?'#ffdc75':'#fff1ba4f';ctx.lineWidth=lit?1.8:.8;ctx.stroke()
   points.forEach(([sx,sy],i)=>{glint(sx,sy,3+i%4,.77+.22*Math.cos(i+clock));glow(sx,sy,lit?29:12,lit?.65:.21)})
  }
 }
 const streak=clock%8
 if(streak<1.35&&!paused){
  const x=w*(.9-streak*.49),y=h*(.05+streak*.28)
  const grad=ctx.createLinearGradient(x,y,x+.16*w,y-.091*h)
  grad.addColorStop(0,'#fff7cc');grad.addColorStop(1,'transparent')
  ctx.strokeStyle=grad;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.16*w,y-.091*h);ctx.stroke();glint(x,y,5)
 }
 if(near>.1){
  glow(windowX,windowY,hillW*.056,near*(homeGlow>clock?.83:.26+.07*Math.sin(clock*4)))
  for(let i=0;i<48;i++){
   const x=hx+hillW*(Math.sin(i*768)*.5)+Math.sin(i+clock)*12
   const y=ground(x)+Math.cos(i*9)*36+Math.sin(i*4+clock*.75)*9
   glow(x,y,4+i%4,near*(.32+.3*Math.sin(clock*1.8+i)))
  }
 }
 const len=clamp(scale*95,51,134)
 let dest=active?px:.55
 // Run along the curved ground. A sustained high pointer calls the ship.
 if(active&&py*h<ground(px*w)-len*1.25)wait+=dt;else wait=0
 const flying=departure||near<.72||wait>.43||Math.abs(up)>.33
 const tick=paused||book.open?0:dt
 const delta=clamp(dest-walk,-tick*len*3.5/w,tick*len*3.5/w)
 walk+=delta;step+=Math.abs(delta*w)/len*10
 if(Math.abs(delta)>.0001)face=Math.sign(delta)
 air=clamp(air+(flying?1:-1)*tick*2.7)
 const landing=ground(walk*w),ramp=ease(air)
 let gx=active?px:.32,gy=active?py:.69
 const landingWorld=hot&&!held&&!departure&&hot.el.style.visibility==='visible'&&hot.y>hot.w*.46+len*.56&&active
 if(landingWorld){
  gx=(hot.x+hot.w*.15)/w;gy=(hot.y-hot.w*.41-len*.19)/h
  docked=lastHot===hot?docked+tick:0
 }else docked=0
 lastHot=hot
 if(departure){gx=.5;gy=.5}
 const chase=1-Math.exp(-tick*6.8)
 bank+=(Math.atan2(gx-tx,Math.max(.06,ty-gy))-bank)*chase
 tx+=(gx-tx)*chase;ty+=(gy-ty)*chase
 let x=T.MathUtils.lerp(walk*w,tx*w,ramp),y=T.MathUtils.lerp(landing-len*.45,ty*h,ramp)-Math.sin(air*Math.PI)*len*.55
 if(opening){
  const p=ease(age/3.15)
  x=w*(-.08+p*.53+Math.sin(p*3.14)*.27);y=h*(.18+p*.58-Math.sin(p*5)*.12*(1-p))-len*.45
  bank=1.42*(1-p);air=1-ease((age-3.1)/.5);walk=.45+.1*ease((age-3.5)/.95);tx=walk;ty=.76
  if(age>3.5){x=walk*w;y=ground(x)-len*.45;step=(age-3.5)*16}
 }
 if(!paused&&!book.open&&air>.25&&docked<.82)paths.push([x,y,clock])
 while(paths.length&&clock-paths[0][2]>.62)paths.shift()
 for(const [ax,ay,stamp] of paths){const fade=1-(clock-stamp)/.62;glow(ax,ay,9*fade,.26*fade);glint(ax,ay,3*fade,fade)}
 if(air<.5){
 const angle=Math.atan((x-hx)/hillW*.98)
 traveller(ctx,x,y+len*.45,len,face,step,clamp(Math.abs(dest-walk)*24),clock,angle)
 }
 if(docked>.82&&air>.9){
  if(docked-tick<=.82)spark(x,y,13)
  traveller(ctx,x,y+len*.26,len*.61,face,step,0,clock,.12)
 }else if(air>.13){
 ctx.save();ctx.globalAlpha=ease((air-.13)/.4)
 drawRocket(x,y,len*(.4+.64*air),bank);ctx.restore()
 }
 if(air>.08&&air<.8)glow(x,y,len*.7,Math.sin(air*Math.PI)*.85)
 for(let i=stars.length-1;i>=0;i--){
 const [ax,ay,dx,dy,s,r]=stars[i],a=clock-s
 if(a>1)stars.splice(i,1);else glint(ax+a*dx,ay+a*dy+45*a*a,r*(1-a),1-a)
 }
 if(departure){
  map.style.opacity=1-ease((fly-.85)/.15)
  if(fly>=1&&!departure.sent){
   departure.sent=true
   try{sessionStorage.voyageArrival=JSON.stringify([departure.obj.el.pathname,Date.now()])}catch{}
   location.assign(departure.obj.el.href)
  }
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
