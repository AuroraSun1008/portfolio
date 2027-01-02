// All pivots, masks and ink strokes use the coordinates of aroma-tales.png.
// Clip the paper first, then move each piece so it can travel past its tile.
export function vignette(key,[x,y,w]){
 const id=`aroma-${x}-${y}`
 const tile=`M${x} ${y}h${w}v${w}h-${w}Z`
 let defs=`<image id="${id}" href="assets/form/aroma.webp" width="1254" height="1254"/>`
 function piece(name,path=tile){
  const mask=`${id}-${name}`
  defs+=`<clipPath id="${mask}"><path clip-rule="evenodd" d="${path}"/></clipPath>`
  return `<g data-part="${name}"><use href="#${id}" clip-path="url(#${mask})"/></g>`
 }
 const still=(cut='')=>piece('base',tile+cut)
 const lines=(left,right)=>`<g fill="none" stroke="#674a30" stroke-width="3.5" stroke-linecap="round">
   <path data-part="left" d="${left}"/><path data-part="right" d="${right}"/></g>`
 let art
 switch(key){
  case '花茶':
   art=piece('base','M100 317H194L206 323L215 317H307V416H100Z')+
    piece('sprig','M36 18H400V317H217L205 325L193 317H36Z')+
    `<g data-part="pollen" fill="#bd893e" opacity="0">
      <circle cx="257" cy="66" r="7"/><circle cx="279" cy="45" r="4"/><circle cx="294" cy="70" r="5"/></g>`
   break
  case '梨果':{
   const door='M573 401L571 354Q571 316 597 316Q621 316 622 351V395Q602 394 573 401Z'
   art=still()+`<g data-part="light" opacity="0">
     <circle cx="677" cy="275" r="44" fill="#ffda7b" opacity=".45"/>
     <path d="M673 250V271H653Q655 254 673 250 M681 250V271H701Q700 254 681 250
       M673 299V279H653Q655 296 673 299 M681 299V279H701Q700 296 681 299" fill="#fffde6"/>
     <path d="M709 234l9 -12 M724 253l15 -6 M689 222l2 -12" stroke="#ffe4a2" stroke-width="6" stroke-linecap="round"/>
     <path d="${door}" fill="#ffdd91"/>
     <path d="M582 398Q578 390 585 379L583 360L594 368Q599 366 605 368L614 359L613 379Q620 390 615 395Z" fill="#533524"/>
     <path d="M593 379h1 M604 379h1" stroke="#fff4ce" stroke-width="5" stroke-linecap="round"/>
    </g>`+piece('door',door)
   break
  }
  case '柑橘':
   art=still('M1040 201H1050V113H1060V136H1130V94H1140V156H1160V191H1149V218H1040Z')+
    lines('M1055 112V204','M1135 93V169')+
    piece('bird','M1040 201H1060V136H1130V165H1140V156H1160V191H1149V218H1040Z')
   break
  case '核果':
   art=lines('M170 695L191 745','M275 693L249 745')+
    piece('peach','M35 426H395V676H315L263 700L224 726L197 712L143 685H35Z')+
    piece('basket','M149 750L209 736H231L285 750V820H149Z')
   break
  case '浆果':{
   // The berries are hand-drawn ovals. Keep the outlines fixed where
   // they meet the forks and spin the complete painted discs inside.
   const rear='M450 693.5a71.5 71.5 0 1 0 143 0a71.5 71.5 0 1 0 -143 0'
   const front='M655 693.5a72.5 72.5 0 1 0 145 0a72.5 72.5 0 1 0 -145 0'
   art=still()+piece('rear',rear)+piece('front',front)
   break
  }
  case '可可':{
   const foam='M863 748L1004 768L1075 762L1131 743H1190V807H863Z'
   art=piece('waves',foam)+piece('boat',tile+foam)
   break
  }
  case '坚果':{
   const back='M185 1012C157 1032 124 1053 119 1106Q116 1141 132 1164'
   const tail=back+'H37V873H199V997Z'
   art=`<path d="M101 1155Q108 1168 133 1172L130 1151Z" fill="#e0aa80"/>
    <g data-part="tuft">${piece('tail',tail)}
     <path d="${back}" fill="none" stroke="#4e3021" stroke-width="2.6"/></g>`+
     still(tail)+`<path d="${back}" fill="none" stroke="#412719" stroke-width="2.4"/>`
   break
  }
  case '糖香':{
   const bee='M648 959H744V1048H648Z'
   art=still(bee)+piece('bee',bee)
   break
  }
  case '奶香':
   art=piece('jug')+`<path data-part="drop" opacity="0" fill="#fff3d7" stroke="#73513b" stroke-width="4"
    d="M0 0C-2 11 -15 19 -15 29A15 15 0 0 0 15 29C15 19 2 11 0 0Z"/>`
   break
  default:art=still()
 }
 return `<defs>${defs}</defs>${art}`
}

const {sin,cos,PI}=Math
function smooth(x){
 const p=Math.min(1,Math.max(0,x))
 return p*p*(3-2*p)
}
const move=(x,y)=>`translate(${x} ${y})`
const turn=(a,x,y)=>`rotate(${a} ${x} ${y})`
const pose=(el,value)=>el.setAttribute('transform',value)
const fade=(el,value)=>el.setAttribute('opacity',value)

// t is local time in seconds. p eases in on entry and out from the current
// pose on leave. Lines are attached to the moving ends, not scaled artwork.
const animate={
 '花茶'({sprig,pollen},t,p){
  const breeze=p*(6.7*sin(3.1*t)+1.4*sin(5.3*t))
  pose(sprig,turn(breeze,203,323))
  const lift=(t%2)/2
  pose(pollen,move(18*sin(PI*lift)+50*lift,-48*lift))
  fade(pollen,p*sin(PI*lift)**2)
 },
 '梨果'({door,light},t,p){
  const open=p*smooth((t-.12)/.58)
  fade(light,p)
  pose(door,move(571,401)+`scale(${1-.87*open} 1) skewY(${12*open})`+move(-571,-401))
 },
 '柑橘'({bird,left,right},t,p){
  const a=.21*p*sin(4.2*t)*(.84+.16*cos(2.1*t))
  const x=92*sin(a),y=92*(cos(a)-1)
  left.setAttribute('d',`M1055 112l${x} ${92+y}`)
  right.setAttribute('d',`M1135 93l${x} ${76+y}`)
  pose(bird,move(x,y))
 },
 '核果'({peach,basket,left,right},t,p){
  const lift=smooth(t/1.24)
  const x=p*(-16*lift+8*sin(t*2.3)),y=-p*(41*lift+5*sin(t*2.8))
  const lag=p*(10*sin(3.5*t)-6*sin(2*t))
  const dy=5*p*(lift-smooth((t-.14)/1.24))
  pose(peach,move(x,y))
  // The cup hangs from the crown of its rim, following the balloon with a delay.
  const a=-lag*.49
  const bx=x+lag,by=y+dy
  pose(basket,move(bx,by)+turn(a,220,744))
  const tilt=29*sin(a*PI/180)
  left.setAttribute('d',`M${170+x} ${695+y}L${191+bx} ${745+by-tilt}`)
  right.setAttribute('d',`M${275+x} ${693+y}L${249+bx} ${745+by+tilt}`)
 },
 '浆果'({rear,front},t,p,state,dt){
  // Integrate speed, not position, so the wheels coast forward on exit.
  state.angle=(state.angle+dt*p*212)%360
  pose(rear,turn(state.angle,521.5,693.5))
  pose(front,turn(state.angle,727.5,693.5))
 },
 '可可'({boat,waves},t,p){
  const swell=t*3.65
  pose(boat,move(p*7*sin(swell),-p*(10+9*sin(swell-.6)))+turn(5.6*p*cos(swell),1036,708))
  pose(waves,move(-p*23*sin(swell),p*4*cos(swell)))
 },
 '坚果'({tuft},t,p){
  // A flick, a smaller answering flick, then a pause.
  const u=t%2.45
  const flick=(start,duration)=>sin(PI*smooth((u-start)/duration))
  pose(tuft,turn(p*(-12*flick(.03,.65)-7*flick(.62,.58)),108,1164))
 },
 '糖香'({bee},t,p){
  const a=2*PI*t/1.85
  pose(bee,move(p*34*(1-cos(a)),p*(-25*sin(a)-7*(1-cos(a))))+turn(p*13*sin(a),694,1003))
 },
 '奶香'({jug,drop},t,p){
  const u=t%3
  const tilt=-20*p*(smooth(u/.76)-smooth((u-1.21)/.86))
  pose(jug,turn(tilt,997,1040))
  const fall=smooth((u-1.02)/.63)
  const size=p*smooth((u-.61)/.43)*(1-smooth((u-1.45)/.27))
  fade(drop,size)
  pose(drop,move(879-13*fall,1031+112*fall**2)+`scale(${size})`)
 }
}

// A single frame loop serves the hovered petal and any that are settling.
// Touch has no hover-out event, so a tap plays for a bounded interval.
export function aromaMotion(host,motion){
 const scenes=new Map()
 let frame=0,visible=true
 function tick(now){
  frame=0
  for(const scene of scenes.values()){
   if(!scene.active)continue
   const dt=Math.max(0,Math.min(.075,(now-scene.last)/1000))
   scene.last=now
   scene.time+=dt
   const step=now<scene.until?dt/.34:-dt/scene.release
   scene.progress=Math.max(0,Math.min(1,scene.progress+step))
   scene.draw(scene.parts,scene.time,smooth(scene.progress),scene,dt)
   scene.active=scene.progress>0||now<scene.until
   // An open apple door stays still until the pointer leaves.
   if(scene.settled&&scene.progress===1&&scene.time>.76&&scene.until===Infinity)scene.active=false
   if(scene.active)schedule()
  }
 }
 function schedule(){
  if(!frame&&visible)frame=requestAnimationFrame(tick)
 }
 const visibility=new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting
  if(visible&&scenes.size)schedule()
 })
 visibility.observe(host)
 function reset(){
  cancelAnimationFrame(frame)
  frame=0
  for(const scene of scenes.values()){
   scene.angle=0
   scene.draw(scene.parts,0,0,scene,0)
  }
  scenes.clear()
 }
 return {
  play(petal,key,tap=false){
   if(!motion.matches||!animate[key])return
   let scene=scenes.get(petal)
   if(!scene){
    const parts=Object.fromEntries(Array.from(petal.querySelectorAll('[data-part]'),el=>[el.dataset.part,el]))
    scene={parts,draw:animate[key],progress:0,time:0,angle:0,settled:key==='梨果',
     release:key==='核果' ? .92 : key==='浆果' ? .68 : .46}
    scenes.set(petal,scene)
   }
   if(!scene.progress)scene.time=0
   scene.last=performance.now()
   scene.until=tap?scene.last+2150:Infinity
   scene.active=true
   schedule()
  },
  leave(petal){
   const scene=scenes.get(petal)
   if(!scene||scene.until!==Infinity)return
   scene.last=performance.now()
   scene.until=0
   scene.active=true
   schedule()
  },
  reset,
  destroy(){
   reset()
   visibility.disconnect()
  }
 }
}
