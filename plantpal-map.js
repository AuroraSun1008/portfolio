// Each label has a landscape position and a separate position for the narrow,
// top-to-bottom reading path. The lines stop at the bounds of the actual type.
const branches = [
 ['add', '添加植物', 'Add a plant', [27,21,32,19], [
  ['植物名称', 'Plant name', 8,9,74,11],
  ['手动添加', 'Manual entry', 7,24,83,18],
  ['摆放位置', 'Location', 10,38,79,25],
  ['浇水间隔', 'Watering interval', 32,4,15,10]
 ]],
 ['watering', '今日浇水', 'Watering', [65,18,68,37], [
  ['植物照片', 'Plant photos', 54,4,24,31],
  ['待浇列表', 'Due today', 75,5,18,37],
  ['水滴打卡', 'Tap to log', 88,14,20,43],
  ['今日进度', 'Daily progress', 92,27,83,30]
 ]],
 ['identify', '拍照识别', 'Identify', [76,48,32,55], [
  ['上传照片', 'Upload photo', 87,38,74,49],
  ['识别结果', 'Plant match', 92,47,83,55],
  ['养护建议', 'Care guide', 90,58,77,61],
  ['重新拍摄', 'Retake', 85,66,15,48]
 ]],
 ['garden', '我的花园', 'My garden', [59,78,68,73], [
  ['照片列表', 'Photo grid', 78,82,24,67],
  ['植物详情', 'Plant details', 71,93,18,73],
  ['养护记录', 'Care history', 54,96,20,79]
 ]],
 ['journal', '照片日记', 'Photo journal', [23,74,32,91], [
  ['日期', 'Date', 7,63,78,84],
  ['照片集', 'Gallery', 7,83,83,90],
  ['生长笔记', 'Growth notes', 19,96,75,97],
  ['叶片特写', 'Leaf close-up', 35,91,14,98]
 ]]
]

export function makeMap(zh) {
 const section = document.querySelector('#connections')
 const label = (cn, en) => zh ? cn : en
 const point = ([x,y,mx,my]) => '--x:'+x+'%;--y:'+y+'%;--mx:'+mx+'%;--my:'+my+'%'
 const link = (id,name,position,kind) =>
  '<a href="#'+id+'" class="map-link '+kind+'" style="'+point(position)+'">'+name+'</a>'
 section.setAttribute('aria-labelledby','map-title')
 section.innerHTML = '<h2 id="map-title">'+label('看看 PlantPal 能做什么','See what PlantPal can do')+'</h2>'+
  '<a href="#details" class="map-link map-action">'+label('体验交互细节','Try the interactions')+' <span aria-hidden="true">→</span></a>'+
  '<div class="map-field"><svg class="map-lines" aria-hidden="true"></svg>'+
  '<span class="map-word" style="'+point([48,49,50,4])+'">Plant<em>Pal</em></span>'+
  branches.map(([id,cn,en,position,notes])=>'<div class="map-branch">'+
   link(id,label(cn,en),position,'map-feature')+
   notes.map(([cn,en,...coords])=>link(id,label(cn,en),coords,'map-note')).join('')+
  '</div>').join('')+'</div>'

 const field = section.querySelector('.map-field')
 const svg = field.querySelector('svg')
 const root = field.querySelector('.map-word')
 const groups = [...field.querySelectorAll('.map-branch')]
 const links = groups.map(group=>group.querySelector('.map-feature'))
 // Mark secondary links as mouse/touch shortcuts. The five primary anchors
 // provide the same destinations without nineteen duplicate tab stops.
 field.querySelectorAll('.map-note').forEach(a=>{a.tabIndex=-1})

 // Measure type only on layout changes. The same offsets drive links and line ends.
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const nodes=[root,...field.querySelectorAll('a')]
 const cells=new Map()
 const edges=[]
 let narrow=false, pointer=null, frame=0, near=-1, hover=-1, lastFrame=0
 function draw(){
  const bounds=field.getBoundingClientRect()
  if(!bounds.width)return
  narrow=getComputedStyle(field).getPropertyValue('--vertical').trim()==='1'
  pointer=null
  for(const el of nodes)el.style.removeProperty('translate')
  for(const el of nodes){
   const r=el.getBoundingClientRect(), space=narrow?3:9
   const x=r.left+r.width/2-bounds.left, y=r.top+r.height/2-bounds.top
   cells.set(el,{el,x,y,cx:x,cy:y,w:r.width/2+space,h:r.height/2+space,
    strength:el===root?14:links.includes(el)?8:4})
  }
  const layer=document.createDocumentFragment()
  edges.length=0
  function connect(first,second,i,kind){
   const line=document.createElementNS('http://www.w3.org/2000/svg','line')
   line.setAttribute('pathLength','1')
   line.setAttribute('class',kind)
   edges.push({a:cells.get(first),b:cells.get(second),line,i})
   layer.append(line)
  }
  groups.forEach((group,i)=>{
   connect(narrow&&i?links[i-1]:root,links[i],i,'map-stem')
   for(const note of group.querySelectorAll('.map-note'))connect(links[i],note,i,'map-twig')
   if(!narrow&&i)connect(links[i-1],links[i],i,'map-stem map-cross')
  })
  paintLines()
  svg.replaceChildren(layer)
  highlight(-1,-1)
 }
 function paintLines(){
  for(const {a,b,line} of edges){
   const dx=b.cx-a.cx,dy=b.cy-a.cy
   const inset=c=>Math.min(c.w/Math.abs(dx),c.h/Math.abs(dy))
   const start=inset(a),end=Math.max(start,1-inset(b))
   line.setAttribute('x1',a.cx+dx*start)
   line.setAttribute('y1',a.cy+dy*start)
   line.setAttribute('x2',a.cx+dx*end)
   line.setAttribute('y2',a.cy+dy*end)
  }
 }
 function highlight(index,focused){
  near=index
  hover=focused
  field.toggleAttribute('data-center',index===-2)
  groups.forEach((group,i)=>{
   group.toggleAttribute('data-near',index===i)
   group.toggleAttribute('data-dim',focused>=0&&focused!==i)
  })
  for(const {line,i} of edges){
   line.toggleAttribute('data-near',i===index)
   line.toggleAttribute('data-dim',focused>=0&&focused!==i)
  }
 }
 // Follow the direction from the wordmark even when the pointer is in empty space.
 function branchAt(x,y){
  const hub=cells.get(root),dx=x-hub.x,dy=y-hub.y
  if(Math.hypot(dx,dy)<40)return -2
  let best=-Infinity, index=-1
  links.forEach((link,i)=>{
   const node=cells.get(link),vx=node.x-hub.x,vy=node.y-hub.y
   const projection=(dx*vx+dy*vy)/Math.hypot(vx,vy)
   if(projection>best){best=projection;index=i}
  })
  return index
 }
 function tick(now){
  frame=0
  const follow=1-Math.exp(-(lastFrame?now-lastFrame:16)/84)
  lastFrame=now
  let moving=false
  for(const c of cells.values()){
   const dx=pointer?pointer.x-c.x:0,dy=pointer?pointer.y-c.y:0
   const scale=c.strength/Math.hypot(125,dx,dy)
   const x=c.x+dx*scale, y=c.y+dy*scale
   if(reduce.matches||Math.hypot(x-c.cx,y-c.cy)<.09){
    c.cx=x;c.cy=y
   }else{
    c.cx+=(x-c.cx)*follow;c.cy+=(y-c.cy)*follow
    moving=true
   }
   c.el.style.translate=c.cx===c.x&&c.cy===c.y?'':(c.cx-c.x)+'px '+(c.cy-c.y)+'px'
  }
  paintLines()
  if(moving)frame=requestAnimationFrame(tick)
  else lastFrame=0
 }
 function reset(){
  if(pointer){
   pointer=null
   if(!frame)frame=requestAnimationFrame(tick)
  }
  if(near!==-1){
   const keyboard=groups.findIndex(group=>group.querySelector(':focus-visible'))
   highlight(keyboard,keyboard)
  }
 }
 field.addEventListener('pointermove',e=>{
  if(narrow||e.pointerType==='touch'||!cells.size)return
  const bounds=field.getBoundingClientRect()
  const x=e.clientX-bounds.left,y=e.clientY-bounds.top
  const direct=groups.indexOf(e.target.closest('.map-branch'))
  const index=direct>=0?direct:branchAt(x,y)
  if(index!==near||direct!==hover)highlight(index,direct)
  if(reduce.matches)return
  pointer={x,y}
  if(!frame)frame=requestAnimationFrame(tick)
 })
 field.addEventListener('pointerleave',reset)
 field.addEventListener('pointercancel',reset)
 window.addEventListener('blur',reset)
 window.addEventListener('scroll',reset,{passive:true})
 reduce.addEventListener('change',reset)
 groups.forEach((group,i)=>{
  group.addEventListener('focusin',()=>highlight(i,i))
  group.addEventListener('focusout',()=>highlight(-1,-1))
 })
 draw()
 const resize = new ResizeObserver(draw)
 resize.observe(field)
 resize.observe(root)
 document.fonts.ready.then(draw)
 const reveal = new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting||!document.documentElement.classList.contains('reading'))return
  field.dataset.shown=''
  setTimeout(()=>delete field.dataset.shown,1000)
  reveal.disconnect()
 })
 reveal.observe(field)
}
