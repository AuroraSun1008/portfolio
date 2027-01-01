// Offsets in CSS pixels keep the lettering readable independently of lens zoom.
// Prefer whitespace around the apartment, then try neighbouring directions.
const offsets={
 plantpal:[0,-88],kohler:[0,-54],nightshift:[-85,-21],parfums:[-80,0],
 peloton:[107,12],deafconnect:[20,57],skillswap:[20,-59],sway:[0,59],
 fleura:[0,-56],cafe:[0,-62],museo:[0,49]
}
const narrow={
 nightshift:[98,-16],parfums:[4,110],peloton:[105,57],
 plantpal:[-10,-115],skillswap:[16,-85],deafconnect:[47,80],
 sway:[-20,101],museo:[6,110],fleura:[32,-60],kohler:[-22,-108],cafe:[10,-107]
}
// Segment vs. rectangle, including grazing passes close to a label.
function crosses(x,y,X,Y,box){
 const dx=X-x,dy=Y-y
 if(Math.abs((x+X)/2-box.x)>box.w+Math.abs(dx)/2||
    Math.abs((y+Y)/2-box.y)>box.h+Math.abs(dy)/2)return false
 return Math.abs((x-box.x)*dy-(y-box.y)*dx)<=box.w*Math.abs(dy)+box.h*Math.abs(dx)
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function planLabels(plan,projects,visit,render,reduced,notes){
 const layer=document.createElement('div')
 layer.id='annotations'
 plan.after(layer)
 const tags=projects.map(([id,title,...coords])=>{
  const b=document.createElement('button'),line=document.createElement('i')
  b.dataset.project=id
  notes.describe(b,id)
  b.textContent=title
  b.append(line)
  layer.append(b)
  b.onclick=e=>visit(e,id)
  b.onfocus=()=>{if(b.matches(':focus-visible'))highlight(id)}
  b.onblur=()=>highlight()
  return {id,b,line,point:coords.slice(0,3)}
 })
 let active,hover,scene,animation=0,hitFrame=0
 function highlight(id){
  if(active===id)return
  active=id
  notes.show(tags.find(t=>t.id===id),tags,id&&scene.projectBounds(id))
  for(const tag of tags)tag.b.classList.toggle('lit',id===tag.id)
  cancelAnimationFrame(animation)
  if(id&&hover?.id!==id)hover={id,amount:0}
  if(!hover)return
  const start=performance.now(),from=hover.amount,to=id?1:0
  function step(now){
   const t=reduced?1:clamp((now-start)/(id?195:155),0,1)
   hover.amount=from+(to-from)*(1-(1-t)**3)
   if(t===1&&!id)hover=undefined
   render(hover)
   if(t<1)animation=requestAnimationFrame(step)
  }
  animation=requestAnimationFrame(step)
 }
 function clear(){
  notes.show()
  cancelAnimationFrame(hitFrame)
  cancelAnimationFrame(animation)
  for(const tag of tags)tag.b.classList.remove('lit')
  hover=active=undefined
 }
 function point(e,room){
  cancelAnimationFrame(hitFrame)
  if(!e){highlight();return}
  const id=e.target.dataset.project
  hitFrame=requestAnimationFrame(()=>highlight(id||room.hoverItem(e.clientX,e.clientY)))
 }
 function layout(room,zoom){
  scene=room
  const W=innerWidth,H=innerHeight,compact=W<620
  const safeBottom=H-(W<=900||H<=560?97:81)
  const obstacles=['#logo','nav','#reset','#guide'].map(s=>document.querySelector(s).getBoundingClientRect())
    .filter(r=>r.width).map(r=>({x:r.x+r.width/2,y:r.y+r.height/2,w:r.width/2,h:r.height/2}))
  const visible=[]
  for(const tag of tags){
   const pos=room.planPoint(tag.id,tag.point)
   tag.b.hidden=!pos
   if(pos){[tag.px,tag.py]=pos;visible.push(tag)}
  }
  for(const tag of visible){tag.w=tag.b.offsetWidth/2;tag.h=tag.b.offsetHeight/2}
  // Never drop a project to resolve a collision. Test the complete set of
  // anchors first, then reserve each chosen label rectangle in turn.
  const scale=clamp(Math.min(W/1350,H/950)*zoom,.72,1.65)
  for(const tag of visible){
   const {px,py,w,h,b,line,id}=tag
   const [dx,dy]=(compact?narrow:offsets)[id]
   const ideal=Math.atan2(dy,dx)
   let best=Infinity,X,Y
   for(const extra of [0,32,66,103,144,190]){
    for(let k=0;k<16;k++){
     const a=ideal+k*Math.PI/8
     const radius=Math.hypot(dx,dy)*scale+extra
     const x=clamp(px+Math.cos(a)*radius,w+9,W-w-9)
     const y=clamp(py+Math.sin(a)*radius,h+10,safeBottom-h)
     let cost=extra+46*(1-Math.cos(a-ideal))
     if(obstacles.some(o=>Math.abs(x-o.x)<o.w+w+6&&Math.abs(y-o.y)<o.h+h+6))cost+=10000
     if(visible.some(o=>Math.abs(x-o.px)<w+10&&Math.abs(y-o.py)<h+11))cost+=1500
     const box={x,y,w,h}
     for(const other of obstacles){
      if(crosses(px,py,x,y,other))cost+=240
      if(other.px!=null&&crosses(other.px,other.py,other.x,other.y,box))cost+=240
     }
     if(compact&&Math.abs(y-H/2)<W*.245+h)cost+=38
     if(cost<best){X=x;Y=y;best=cost}
    }
    if(best<extra+31)break
   }
   obstacles.push({x:X,y:Y,w,h,px,py})
   b.style.left=X+'px';b.style.top=Y+'px'
   line.style.width=Math.hypot(px-X,py-Y)+'px'
   line.style.transform='rotate('+Math.atan2(py-Y,px-X)+'rad)'
  }
  if(active)notes.show(visible.find(t=>t.id===active),tags,room.projectBounds(active))
 }
 return {layer,clear,layout,point,get hover(){return hover}}
}
