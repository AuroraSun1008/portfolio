// APT. SUN | editorial portrait. Art is in a 1536 × 1024 registration space.
// The eye openings stay fixed. A projected iris moves on each globe behind
// the lid, so a saccade does not move the lashes or deform the photograph.
const eyes=[
 [709.8,333.6,'M680 337 Q706 320 724 330 Q730 333 734 342 Q706 350.5 680 337Z'],
 [834.6,331.9,'M810 341 Q818 323 839 326.8 Q849 327.5 859 334 Q844 348.5 810 341Z']
].map(([x,y,path])=>({x,y,opening:new Path2D(path)}))
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
function disc(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
}
function irisTexture(){
 const img=document.createElement('canvas')
 img.width=img.height=128
 const c=img.getContext('2d')
 c.translate(64,64)
 const grad=c.createRadialGradient(0,0,13,0,0,64)
 for(const [n,col] of [[0,'#2e1c18'],[.37,'#785342'],[.72,'#644538'],[.946,'#382623'],[1,'#36221f58']])grad.addColorStop(n,col)
 disc(c,0,0,64,grad)
 for(let i=1;i<176;i++){
  c.rotate(2.4);c.fillStyle=i%3?'#38171228':'#d2a5882f'
  c.fillRect(-.7,17+i%18,1.45,12+(i%13))
 }
 disc(c,0,0,23,'#211718');disc(c,0,0,20.5,'#150f13')
 return img
}
const iris=irisTexture()
function cornea(c,{x,y,opening},yaw,pitch){
 c.save()
 c.clip(opening)
 const dx=33*Math.sin(yaw),dy=32*Math.sin(pitch)
 const white=c.createRadialGradient(x,y+1,6,x,y,26)
 white.addColorStop(0,'#cdc1c3');white.addColorStop(.67,'#b89995');white.addColorStop(1,'#885651')
 c.fillStyle=white;c.fillRect(x-31,y-14,62,30)
 c.save()
 c.translate(x+dx,y+dy)
 c.scale(Math.cos(yaw),Math.cos(pitch))
 c.drawImage(iris,-13.8,-13.8,27.6,27.6)
 c.restore()
 const lid=c.createLinearGradient(x,y-8,x,y+14)
 for(const [p,col] of [[0,'#200e14ea'],[.2,'#31171c7a'],[.63,'#411d2410'],[1,'#6d3c4227']])lid.addColorStop(p,col)
 c.fillStyle=lid;c.fillRect(x-31,y-13,65,32)
 disc(c,x+dx*.89+.6,y+dy*.75-2.8,2.9,'#ede6fa29')
 disc(c,x+dx*.89+.6,y+dy*.75-2.8,1.26,'#fff9f5ea')
 disc(c,x+dx*.89+2.73,y+dy*.75-2.1,.51,'#fff6dbab')
 c.restore()
}
// Each expression is a separate CG take in the same lighting. Register
// local regions by the inner canthi and lip centre. No face stretching.
function take(sheet,sx,sy,x,y,w,h,scale=.49,edge=.61,mark=null){
 const image=document.createElement('canvas')
 image.width=w;image.height=h
 const c=image.getContext('2d')
 c.drawImage(sheet,sx-w/scale/2,sy-h/scale/2,w/scale,h/scale,0,0,w,h)
 // A single lid landmark moves across all takes. Mask any duplicate baked
 // into the expression sprite before compositing onto the portrait.
 if(mark){
  const px=w/2+(mark[0]-sx)*scale,py=h/2+(mark[1]-sy)*scale
  c.save()
  c.beginPath();c.arc(px,py,1.96,0,Math.PI*2);c.clip()
  c.drawImage(sheet,mark[0]+5,mark[1]-5,10,10,px-2.5,py-2.5,5,5)
  c.restore()
 }
 c.globalCompositeOperation='destination-in'
 c.translate(w/2,h/2);c.scale(w/2,h/2)
 const feather=c.createRadialGradient(0,0,edge,0,0,1)
 feather.addColorStop(0,'#fff');feather.addColorStop(1,'#fff0')
 c.fillStyle=feather;c.fillRect(-1,-1,2,2)
 return (ctx,a)=>{
  if(a<.002)return
  ctx.globalAlpha=clamp(a);ctx.drawImage(image,x-w/2,y-h/2);ctx.globalAlpha=1
 }
}
export function editorial(button,wake){
 const poster=button.querySelector('[data-portrait]')
 if(!poster)return null
 const sheet=new Image()
 sheet.src=poster.dataset.expressions
 const layer=document.createElement('canvas')
 layer.className='editorial'
 layer.setAttribute('aria-hidden','true')
 layer.width=1536;layer.height=1024
 const c=layer.getContext('2d')
 poster.after(layer)
 let rest=false,frames
 poster.decode().then(()=>{
  c.drawImage(poster,0,0)
  rest=true;wake()
 }).catch(()=>{})
 sheet.decode().then(()=>{
  frames={
   right:take(sheet,140,383,703,335,104,57,.48,.67,[123,345]),
   left:take(sheet,409,382,835,333,106,58,.48,.67),
   smile:take(sheet,794,658,774,474,154,83,.477,.66),
   oh:take(sheet,1305,672,774,476,152,87,.47),
   raiseR:take(sheet,1154,260,705,286,111,63,.45,.78,[1149,304]),
   raiseL:take(sheet,1436,255,836,285,103,63,.45,.78)
  }
  wake()
 }).catch(()=>{})
 function paint({x,y,blink,wink,smile,brow},visible,zoom=1,textile=false){
  if(!rest)return false
  if(!visible){button.classList.remove('on-cover');return false}
  c.clearRect(636,241,268,305)
  c.drawImage(poster,636,241,268,305,636,241,268,305)
  // Short eye rotations, with a smaller pitch range and upper-lid occlusion.
  for(const eye of eyes)cornea(c,eye,.32*x,-.155*y)
  const close=Math.max(blink,wink)
  if(frames){
   frames.right(c,close);frames.left(c,blink)
   frames.smile(c,smile);frames.oh(c,brow)
   frames.raiseR(c,brow);frames.raiseL(c,brow)
  }
  disc(c,709.5,317.1+6*close,1.12,'#4c2824cd')
  layer.style.transformOrigin=textile?'43% 95%':'50% 32.5%'
  layer.style.transform='translateX(-50%) scale('+zoom+')'
  button.classList.add('on-cover')
  return true
 }
 return {paint}
}

