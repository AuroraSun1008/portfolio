// A drafting plane under the slab, projected with the live cutaway lens.
export function viewport(world,reduced){
 const layer=document.createElement('div')
 layer.id='drawing'
 layer.setAttribute('aria-hidden','true')
 layer.innerHTML=`<canvas></canvas><div id="axes">
  <svg viewBox="-54 -54 108 108">
   <g fill="#e26953"><path/><circle r="9"/><text>X</text></g>
   <g fill="#588d68"><path/><circle r="9"/><text>Y</text></g>
   <g fill="#557eda"><path/><circle r="9"/><text>Z</text></g>
   <circle r="13" fill="#ff9940" stroke="#fff5dd" stroke-width="1.6"/>
   <g class="face" fill="#542213"><circle cx="-4" cy="-2" r="1.45"/><circle cx="4" cy="-2" r="1.45"/>
    <path d="M-3 2Q0 6 3 2" stroke="#542213" stroke-width="1.3" fill="none" stroke-linecap="round"/></g>
  </svg><span>0<b>1 m</b></span></div>`
 world.before(layer)
 const canvas=layer.querySelector('canvas'),ctx=canvas.getContext('2d')
 const axes=layer.querySelector('#axes'),face=axes.querySelector('.face')
 const arms=[...axes.querySelectorAll('g:not(.face)')]
 if(!reduced)window.addEventListener('pointermove',e=>{
  if(!document.body.matches('.plan.orbit:not(.closeup)')||e.pointerType==='touch')return
  const rect=axes.firstElementChild.getBoundingClientRect()
  const x=e.clientX-rect.x-rect.width/2,y=e.clientY-rect.y-rect.height/2
  const scale=3/Math.max(85,Math.hypot(x,y))
  face.setAttribute('transform','translate('+x*scale+' '+y*scale+')')
 })
 function orient(angle,tilt,unit){
  const c=Math.cos(angle),s=Math.sin(angle),v=Math.max(.66,Math.cos(tilt))
  const ends=[[38*c,38*s*v],[-15,-37-6*Math.sin(tilt)],[-38*s,38*c*v]]
  // Shorten the rear arm as it passes behind the height marker.
  for(const i of [0,2]){
   const [x,y]=ends[i]
   const distance=Math.hypot(x-ends[1][0],y-ends[1][1])
   const k=Math.min(1,.56+distance/50)
   ends[i]=[x*k,y*k]
  }
  arms.forEach((g,i)=>{
   const [x,y]=ends[i], [line,dot,text]=g.children
   line.setAttribute('d','M0 0L'+x+' '+y)
   line.setAttribute('stroke',g.getAttribute('fill'))
   dot.setAttribute('cx',x);dot.setAttribute('cy',y)
   text.setAttribute('x',x);text.setAttribute('y',y+3.5)
  })
  axes.querySelector('span').style.width=unit+'px'
 }
 return (room,{angle,tilt})=>{
  const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,2)
  const unit=room.metresToPixels(1)
  orient(angle,tilt,unit)
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  ctx.setTransform(dpr,0,0,dpr,0,0)
  ctx.clearRect(0,0,w,h)
  // At grazing angles the top corners approach the horizon. Fade
  // before the projected grid becomes unbounded.
  if(tilt>=1.33)return
  ctx.globalAlpha=1
  const fade=Math.min(1,(1.33-tilt)/.19)
  const floor=-.23
  const corners=[[0,0],[0,h],[w,0],[w,h]].map(([x,y])=>room.onPlane(x,y,floor))
  if(corners.some(c=>!c))return
  const step=2**Math.round(Math.log2(43/unit))
  const bounds=(k,o)=>{
   const values=corners.map(p=>(p[k]-o)/step)
   return [Math.floor(Math.min(...values)),Math.ceil(Math.max(...values))]
  }
  const [x0,x1]=bounds('x',8),[z0,z1]=bounds('z',4)
  const point=(i,j)=>room.gridPoint(8+i*step,floor,4+j*step)
  const night=document.body.dataset.time==='2'
  const ink=night?'#e5ebff':'#776d63'
  const stroke=(color,width,alpha)=>{
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha*fade;ctx.stroke()
  }
  const line=(a,b)=>{ctx.moveTo(...a);ctx.lineTo(...b)}
  for(const major of [false,true]){
   ctx.beginPath()
   for(let i=x0;i<=x1;i++)if(i&&(i%4===0)===major)line(point(i,z0),point(i,z1))
   for(let j=z0;j<=z1;j++)if(j&&(j%4===0)===major)line(point(x0,j),point(x1,j))
   stroke(ink,major?.92:.7,major?.2:.105)
  }
  ctx.beginPath()
  for(let i=x0;i<=x1;i++)if(i%4===0){
   for(let j=z0;j<=z1;j++)if(j%4===0){
    const [x,y]=point(i,j)
    line([x-3,y],[x+3,y]);line([x,y-3],[x,y+3])
   }
  }
  stroke(ink,1,.38)
  ctx.beginPath();line(point(x0,0),point(x1,0));stroke('#eb7551',1,.45)
  ctx.beginPath();line(point(0,z0),point(0,z1));stroke('#6187cf',1,.42)
 }
}
