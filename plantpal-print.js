// Project the actual laid-out article, including its line breaks and selected
// controls. WebKit can flatten CSS 3D surfaces containing inline video.
// Only the materials used by this page need to be printed. Native DOM takes
// over at the end of the unroll, without a second content model.
export function makePrint(items,video,invalidate){
 const source=document.getElementById('paper-content')
 const heading={el:source.querySelector('.product-index'),n:-1}
 const blocks=[heading,...items]
 const poster=new Image()
 poster.src=video.poster
 const sprite=source.querySelector('.proofs img')
 const compare=source.querySelector('.compare input')
 let scale=1,shift=0
 const dirty=block=>{block.bitmap=null;block.medium=null;block.small=null}
 const relative=(el,origin)=>{
  const r=el.getBoundingClientRect()
  return {x:r.left-origin.left,y:r.top-origin.top,w:r.width,h:r.height}
 }
 function measure(){
  const rect=source.getBoundingClientRect()
  scale=950/rect.width
  shift=rect.left+rect.width/2-innerWidth/2
  const first=items[0].el.getBoundingClientRect().top
  for(const row of blocks){
   const r=relative(row.el,rect)
   if(row.width!==r.w||row.height!==r.h||Math.abs(row.y-(r.y+rect.top-first)*scale)>.01)dirty(row)
   row.width=r.w;row.height=r.h
   row.w=r.w*scale;row.h=r.h*scale
   row.x=r.x*scale-475
   row.y=(r.y+rect.top-first)*scale
   row.center=row.y+row.h/2
  }
  source.parentElement.style.setProperty('--origin',(first-rect.top)+'px')
  const travel=Math.max(innerHeight,rect.height*.94)
  document.getElementById('demo').style.setProperty('--travel',Math.round(travel)+'px')
 }
 let needsMeasure=true
 const resize=new ResizeObserver(()=>{needsMeasure=true;invalidate()})
 resize.observe(source)
 for(const block of blocks){
  resize.observe(block.el)
  new MutationObserver(changes=>{
   if(document.documentElement.classList.contains('reading')&&block.el.matches('.plate'))return
   if(changes.every(m=>m.target.matches?.('.compare,.compare b')))return
   dirty(block);needsMeasure=true;invalidate()
  }).observe(block.el,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','aria-expanded','aria-pressed']})
 }
 function refresh(){
  blocks.forEach(dirty)
  needsMeasure=true;invalidate()
 }
 source.addEventListener('load',refresh,true)
 poster.onload=refresh
 document.fonts.ready.then(refresh)
 window.addEventListener('resize',refresh)
 function layout(){
  if(needsMeasure){measure();needsMeasure=false}
 }
 // Read the line breaks from the browser instead of re-wrapping the copy.
 function write(ctx,node,style,origin){
  const text=node.data, range=document.createRange()
  if(!text.trim())return
  const size=parseFloat(style.fontSize)
  ctx.font=style.fontStyle+' '+style.fontWeight+' '+size+'px '+style.fontFamily
  ctx.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing
  ctx.fillStyle=style.color
  ctx.textBaseline='middle'
  let start=0
  while(start<text.length){
   range.setStart(node,start)
   range.setEnd(node,text.length)
   const line=range.getClientRects()[0]
   if(!line)break
   let lo=start+1,hi=text.length
   while(lo<hi){
    const mid=Math.ceil((lo+hi)/2)
    range.setEnd(node,mid)
    if(range.getClientRects().length<=1)lo=mid
    else hi=mid-1
   }
   let str=text.slice(start,lo).trim()
   if(style.textTransform==='uppercase')str=str.toUpperCase()
   if(str&&line.width){
    ctx.save()
    ctx.translate(line.left-origin.left,line.top-origin.top+line.height*.52)
    ctx.scale(line.width/(ctx.measureText(str).width||1),1)
    ctx.fillText(str,0,0)
    ctx.restore()
   }
   start=lo
  }
 }
 function render(row){
  const origin=row.el.getBoundingClientRect()
  const card=document.createElement('canvas')
  const res=Math.min(2,1600/row.width,2350/row.height)
  card.width=Math.round(row.width*res);card.height=Math.round(row.height*res)
  const context=card.getContext('2d')
  context.scale(card.width/row.width,card.height/row.height)
  row.hits=[]
  row.replies=[]
  function box(el,c){
   const s=getComputedStyle(el)
   if(s.display==='none'||s.visibility==='hidden'||el.matches('.chat-question-label,.compare b'))return
   const {x,y,w,h}=relative(el,origin)
   if(!w||!h)return
   if(el.matches('.capabilities svg')){
    c.save()
    c.translate(x,y)
    c.scale(w/24,h/24)
    c.strokeStyle=s.color
    c.lineWidth=1.25
    c.stroke(new Path2D(el.querySelector('path').getAttribute('d')))
    c.restore()
    return
   }
   if(el.matches('svg.map-lines')){
    c.save()
    c.translate(x,y)
    for(const ln of el.querySelectorAll('line')){
     const st=getComputedStyle(ln)
     c.strokeStyle=st.stroke
     c.lineWidth=parseFloat(st.strokeWidth)||1
     c.globalAlpha=Number(st.opacity)*Number(st.strokeOpacity)
     c.beginPath()
     c.moveTo(ln.x1.baseVal.value,ln.y1.baseVal.value)
     c.lineTo(ln.x2.baseVal.value,ln.y2.baseVal.value)
     c.stroke()
    }
    c.restore()
    return
   }
   const rect={x:x*scale+row.x,y:y*scale+row.y,w:w*scale,h:h*scale}
   if(el.matches('[data-study],.try-study,.water-target,[data-value],.compare input,[data-chat-tab],[data-proof],.steps-nav a,.capabilities a,.proof-pick,.map-link,.research-link,.size-study button')){
    row.hits.push({el,...rect})
   }
   if(el.matches('input'))return
   // Keep the printed letters and bubble tail on a small transparent layer.
   // Reuse it during the pop instead of typesetting the section every frame.
   if(el.matches('.chat-bubble > .speech')){
    const pad=16, speaker=el.parentElement
    const layer=document.createElement('canvas')
    layer.width=Math.ceil((w+pad*2)*res)
    layer.height=Math.ceil((h+pad*2)*res)
    c=layer.getContext('2d')
    c.scale(res,res)
    c.translate(pad-x,pad-y)
    const mobile=innerWidth<=700
    const anchor=mobile?(speaker.classList.contains('question')?w:0):w/2
    row.replies.push({layer,speaker,
     x:rect.x-pad*scale, y:rect.y-pad*scale,
     w:layer.width/res*scale,h:layer.height/res*scale,
     pivotX:(pad+anchor)*scale,pivotY:(pad+h*(mobile?.9:1))*scale})
   }
   c.save()
   c.globalAlpha*=Number(s.opacity)
   const border=parseFloat(s.borderTopWidth)
   const radius=v=>Math.min(h/2,w/2,parseFloat(v)*(v.includes('%')?w/100:1))
   const corners=[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomRightRadius,s.borderBottomLeftRadius].map(radius)
   c.beginPath();c.roundRect(x,y,w,h,corners)
   if(el.matches('.phone,.lab-strip figure div')){
    c.shadowColor='#0d302839';c.shadowOffsetY=9*res;c.shadowBlur=18*res
   }
   c.fillStyle=s.backgroundColor;c.fill()
   c.shadowColor='transparent'
   if(border&&s.borderLeftWidth===s.borderTopWidth){
    c.strokeStyle=s.borderTopColor;c.lineWidth=border*2;c.save();c.clip();c.stroke();c.restore()
   }else{
    c.fillStyle=s.borderTopColor;c.fillRect(x,y,w,border)
    const bw=parseFloat(s.borderBottomWidth)
    c.fillStyle=s.borderBottomColor;c.fillRect(x,y+h-bw,w,bw)
   }
   if(s.overflowX==='hidden'||el===video||el.matches('.screens img'))c.clip()
   if(el.matches('.lab-strip figure div')&&sprite.naturalWidth){
    const [px,py]=s.backgroundPosition.split(' ').map(parseFloat)
    const sw=sprite.naturalWidth*95/900,sh=sprite.naturalWidth*206/900
    c.drawImage(sprite,(sprite.naturalWidth-sw)*px/100,(sprite.naturalHeight-sh)*py/100,sw,sh,x,y,w,h)
   }
   if(el.matches('.water-target')){
    c.beginPath();c.arc(x+w/2,y+h/2,w*.36,0,Math.PI*2);c.strokeStyle='#ed5d20';c.lineWidth=2;c.stroke()
   }
   if(el.matches('.speech')){
    c.beginPath()
    if(innerWidth<=700){
     const right=el.parentElement.classList.contains('question')
     const edge=right?x+w:x
     c.moveTo(edge,y+h-31);c.lineTo(edge,y+h-16);c.lineTo(edge+(right?10:-10),y+h-21)
    }else{
     c.moveTo(x+w/2-11,y+h-1);c.lineTo(x+w/2+11,y+h-1);c.lineTo(x+w/2-4,y+h+14)
    }
    c.fillStyle=s.backgroundColor;c.fill()
   }
   if(el.matches('[data-proof] span')){
    c.fillStyle=s.color;c.textBaseline='middle';c.font='500 '+s.fontSize+' '+s.fontFamily
    c.fillText(el.parentElement.getAttribute('aria-expanded')==='true'?'−':'+',x,y+h/2)
   }
   if(el.matches('.shop')){
    row.slider={...rect,img:el,range:compare}
   }else if(el.matches('img,video')){
    const img=el===video?poster:el
    const iw=w-border*2,ih=h-border*2
    if(el===video)row.video={x:rect.x+border*scale,y:rect.y+border*scale,w:iw*scale,h:ih*scale,r:(corners[0]-border)*scale}
    if(img.naturalWidth){
     const factor=s.objectFit==='contain'?Math.min(iw/img.naturalWidth,ih/img.naturalHeight):Math.max(iw/img.naturalWidth,ih/img.naturalHeight)
     const dw=img.naturalWidth*factor,dh=img.naturalHeight*factor
     c.beginPath();c.rect(x+border,y+border,iw,ih);c.clip()
     c.drawImage(img,x+(w-dw)/2,y+border+(ih-dh)*parseFloat(s.objectPosition.split(' ')[1]||0)/100,dw,dh)
    }
   }else{
    for(const node of el.childNodes){
     if(node.nodeType===3)write(c,node,s,origin)
     else if(node.nodeType===1)box(node,c)
    }
   }
   c.restore()
  }
  box(row.el,context)
  row.bitmap=card
  for(const factor of [.58,.33]){
   const level=document.createElement('canvas')
   level.width=Math.round(card.width*factor);level.height=Math.round(card.height*factor)
   const ctx=level.getContext('2d')
   ctx.imageSmoothingQuality='high'
   ctx.drawImage(card,0,0,level.width,level.height)
   if(factor>.5)row.medium=level
   else row.small=level
  }
 }
 return {refresh,layout,render,blocks,heading,get pixel(){return 1/scale},get shift(){return shift}}
}
