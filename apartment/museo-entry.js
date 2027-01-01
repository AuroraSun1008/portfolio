// In the room, unfold a project sheet from the bottom of the actual frame.
// Only the title crosses into the case. No artwork or screenshot is carried over.
export function approachPrint(room,[x,y,z,yaw,pitch,fov],href,restore){
 const frame=room.items.get('museo')
 const side=z>frame.position.z?1:-1
 const face=frame.children.find(mesh=>mesh.geometry?.type==='PlaneGeometry'&&
  mesh.material.map&&Math.sign(mesh.position.z)===side)
 if(!face){restore();location.assign(href);return}
 const [cx,cy,cz]=face.getWorldPosition(face.position.clone()).toArray()
 const page=document.createElement('div')
 page.className='mv-paper'
 page.setAttribute('aria-hidden','true')
 const title=document.createElement('span')
 title.className='mv-title'
 title.innerHTML=document.documentElement.lang.startsWith('zh')
  ?'画外 <i lang="en">Museo Vivo</i>':'Museo Vivo <i lang="zh">画外</i>'
 page.append(title)
 page.style.visibility='hidden'
 document.body.append(page)
 const titleWidth=title.offsetWidth
 const controller=new AbortController(),signal=controller.signal
 let raf,timeout,rect
 function finish(){
  controller.abort()
  cancelAnimationFrame(raf)
  clearTimeout(timeout)
  page.remove()
  room.motion(false)
  restore()
 }
 addEventListener('pageshow',event=>{if(event.persisted)finish()},{signal})
 addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.stopImmediatePropagation();finish()}
 },{capture:true,signal})
 const mix=(a,b,t)=>a+(b-a)*t
 const ease=t=>t*t*(3-2*t)
 const unit=t=>Math.max(0,Math.min(1,t))
 const arc=angle=>Math.atan2(Math.sin(angle),Math.cos(angle))
 const distance=Math.max(.7,Math.abs(z-cz)*.84)
 const start=performance.now()
 room.motion(true)
 function move(now){
  const elapsed=Math.max(0,now-start)
  if(!rect){
   const s=ease(unit(elapsed/360))
   const px=mix(x,cx,s),py=mix(y,cy,s),pz=mix(z,cz+side*distance,s)
   const a=yaw+s*arc(Math.atan2(px-cx,pz-cz)-yaw)
   room.render(px,py,pz,a,mix(pitch,0,s),mix(fov,52,s))
   if(s===1)rect=room.insideBounds('museo')
  }
  if(rect){
   const open=1-(1-unit((elapsed-360)/395))**3
   const expand=ease(unit((elapsed-520)/490))
   const w=mix(Math.min(rect.width*.93,innerWidth*.92),innerWidth,expand)
   const h=mix(Math.min(rect.height*.92,innerHeight*.75),innerHeight,expand)
   const bx=mix(rect.x+rect.width/2,innerWidth/2,expand)
   const by=mix(Math.min(innerHeight*.94,rect.bottom-rect.height*.04),innerHeight,expand)
   page.style.visibility='visible'
   page.style.width=w+'px'
   page.style.height=h+'px'
   page.style.transform=`translate3d(${bx-w/2}px,${by-h}px,0) perspective(${innerHeight*1.8}px) rotateX(${(1-open)*89}deg)`
   page.style.boxShadow=`0 -8px 58px rgb(34 19 6 / ${.28*(1-expand)})`
   page.style.backgroundColor=`rgb(${mix(211,248,open)} ${mix(195,245,open)} ${mix(165,237,open)})`
   title.style.transform=`scale(${Math.min(1,w*.70/titleWidth)*(.62+.38*expand)})`
   title.style.opacity=unit((open-.35)*1.7)
  }
  if(elapsed<1010){raf=requestAnimationFrame(move);return}
  raf=requestAnimationFrame(()=>{
   try{history.replaceState({...history.state,atMuseo:true},'')}catch{}
   try{sessionStorage.setItem('apt-museo-entry',String(Date.now()))}catch{}
   timeout=setTimeout(finish,6000)
   location.assign(href)
  })
 }
 raf=requestAnimationFrame(move)
}
