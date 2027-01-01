// The room camera and the signal field share a vanishing point once the
// selected station has turned into view. No second copy of the room is used.
const clamp=x=>Math.min(1,Math.max(0,x))
function smooth(x){
 x=clamp(x)
 return x*x*(3-2*x)
}
function packets(canvas,id){
 const g=canvas.getContext('2d')
 const w=innerWidth,h=innerHeight,d=Math.min(1.5,devicePixelRatio),span=Math.hypot(w,h)
 canvas.width=w*d;canvas.height=h*d
 g.setTransform(d,0,0,d,w/2*d,h/2*d)
 const inks=['#78fff2','#80caff','#f7ffff','#ff668a','#b6abff']
 const rays=Array.from({length:820},(_,i)=>{
  const a=Math.random()*Math.PI*2
  return {x:Math.cos(a),y:Math.sin(a),z:Math.random(),length:.02+Math.random()**4*.53,
   ink:inks[i%5],code:i%9===0?((i+id.charCodeAt(0))*417).toString(16).toUpperCase().padStart(5,'0'):null}
 })
 const core=g.createRadialGradient(0,0,0,0,0,span*.5)
 core.addColorStop(0,'#d3ffff');core.addColorStop(.06,'#427e94');core.addColorStop(.28,'#122332');core.addColorStop(1,'#070918')
 return t=>{
  g.clearRect(-w/2,-h/2,w,h)
  const speed=t*t,opacity=smooth(t*2.8)
  g.globalAlpha=smooth((t-.04)*2.15)
  g.fillStyle=core;g.fillRect(-w/2,-h/2,w,h)
  g.globalCompositeOperation='lighter'
  g.font='12px monospace'
  for(const p of rays){
   const z=1-((p.z+speed*1.9)%1)
   const r=span*.033/(z+.028)
   const x=p.x*r,y=p.y*r
   if(Math.abs(x)>w/2+60||Math.abs(y)>h/2+20)continue
   g.globalAlpha=opacity*(1-z)*.92
   g.strokeStyle=g.fillStyle=p.ink
   const length=p.length*(.08+speed)
   g.lineWidth=.5+1.8*(1-z)**5
   g.beginPath();g.moveTo(x,y);g.lineTo(x*(1+length),y*(1+length));g.stroke()
   if(p.code&&z<.38)g.fillText(p.code,x+4,y-4)
   else g.fillRect(x,y,1+4*(1-z),1.5)
  }
  g.globalCompositeOperation='source-over'
  const exit=smooth((t-.62)/.38)
  if(exit){
   const light=g.createRadialGradient(0,0,0,0,0,span*(.08+exit))
   light.addColorStop(0,'#fffefa');light.addColorStop(.55,'#fbfaf7');light.addColorStop(1,'#effdff00')
   g.globalAlpha=smooth(exit*2);g.fillStyle=light;g.fillRect(-w/2,-h/2,w,h)
  }
 }
}
export function transfer(room,id,[x,y,z,yaw,pitch,fov],[cx,cy,cz],href,restore){
 const canvas=document.createElement('canvas')
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483646'
 canvas.setAttribute('aria-hidden','true')
 document.body.append(canvas)
 const controller=new AbortController(),signal=controller.signal
 const sound=phase=>document.dispatchEvent(new CustomEvent('project-signal',{detail:{phase,signal}}))
 let raf,timer,field,elapsed=0,last,warping=false
 sound('glitch')
 function finish(){
  controller.abort();cancelAnimationFrame(raf);clearTimeout(timer)
  canvas.remove();room.motion(false);restore()
 }
 addEventListener('pageshow',event=>{if(event.persisted)finish()},{signal})
 addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.stopImmediatePropagation();finish()}
 },{capture:true,signal})
 const dx=cx-x,dy=cy-y,dz=cz-z
 const da=Math.atan2(-dx,-dz)-yaw
 const turn=Math.atan2(Math.sin(da),Math.cos(da))
 const tilt=Math.atan2(dy,Math.hypot(dx,dz))-pitch
 function enter(){
  timer=setTimeout(finish,6000)
  location.assign(href)
 }
 function step(now){
  // Cap the first shader-compilation hitch so the object phase is visible.
  elapsed+=Math.min(85,now-(last??now));last=now
  const t=clamp(elapsed/1750)
  if(!warping&&t>=.18){warping=true;sound('warp')}
  try{
   if(t<.76){
    const face=smooth(t/.44),slide=.78*smooth((t-.08)/.77)
    room.render(x+dx*slide,y+dy*slide,z+dz*slide,yaw+turn*face,pitch+tilt*face,
     fov*(1-.56*smooth(t/.8)),id,t)
   }
   if(t>.4)field((t-.4)/.6)
  }catch(error){console.warn(error);enter();return}
  raf=requestAnimationFrame(t<1?step:enter)
 }
 try{
  field=packets(canvas,id)
  room.motion(true)
  raf=requestAnimationFrame(step)
 }catch{enter()}
}
