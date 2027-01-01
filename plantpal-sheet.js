import {makePrint} from './plantpal-print.js?v=72'
// One drawing coordinate system for the ribbon, its contents and the picking lines.
// All units below are measured on the unrolled drawing (1,200 units wide).
const half = 600
const ink = '#183b30'
const mix = (a,b,t) => a+(b-a)*t
const clamp = (n,a,b) => Math.min(b,Math.max(a,n))
function path(c,points) {
 c.beginPath()
 for (const [x,y] of points) c.lineTo(x,y)
}

export function makeSheet(canvas,items,video,invalidate){
 const c=canvas.getContext('2d')
 const article=makePrint(items,video,invalidate)
 article.layout()
 let width=0,height=0,dpr=1,hover=-1
 const frame=document.createElement('canvas')
 frame.width=390;frame.height=844
 const frameCtx=frame.getContext('2d')
 let sample,edges=[]
 function draw(w,h,offset,open=0,focus=0,replyOpacity=1){
  if(w!==width||h!==height){
   width=w;height=h;dpr=Math.min(2,window.devicePixelRatio||1)
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  const scale=(w<760?1:.60)*w/(2*half)
  const angle=(1-open)*(w<760?.83:.96)
  const start=.25*h,radius=.54*h,focal=1.26*h
  const unit=mix(scale,article.pixel,open)
  const base=mix(offset,focus,open)
  // A flat floor, a tangent circular turn, then an upright wall.
  function project(pos){
   const s=(pos-base)*unit
   const bend=clamp((-s-start)/radius,0,angle)
   const theta=angle-bend
   const floor=clamp(s,-start,.84*h)
   const y=floor*Math.cos(angle)+radius*(Math.sin(theta)-Math.sin(angle))
    +Math.min(0,s+start+radius*angle)+Math.max(0,s-floor)
   const z=floor*Math.sin(angle)+radius*(Math.cos(angle)-Math.cos(theta))
   const ratio=focal/(focal-z)
   return {y:h/2+y*ratio,k:ratio*unit}
  }
  const rows=[]
  for(let n=-220;n<=130;n++){
   const pos=base+n*h/(100*unit)
   const p=project(pos)
   if(p.y>=-.1*h && p.y<1.1*h)rows.push(p)
  }
  const edge=x=>rows.map(p=>[w/2+x*p.k,p.y])
  c.setTransform(dpr,0,0,dpr,0,0)
  c.clearRect(0,0,w,h)
  c.lineWidth=1
  const paper=c.createLinearGradient(0,0,0,h)
  paper.addColorStop(0,'#afcbbb');paper.addColorStop(.2,'#9bbba9')
  paper.addColorStop(.5,'#abc7b6');paper.addColorStop(1,'#aecbb9')
  const extent=mix(half,Math.max(half,w/(2*unit)+1),open)
  path(c,edge(-extent).concat(edge(extent).reverse()));c.fillStyle=paper;c.fill()
  c.save();c.globalAlpha=open;c.fillStyle='#f0eee6';c.fill();c.restore()
  c.strokeStyle='#ffffff35'
  for(let n=-12;n<=12;n++){path(c,edge(n*50));c.stroke()}
  c.globalAlpha=1-open; c.setLineDash([5,7]);c.strokeStyle='#ffffffaa'
  for(const x of [-532,532]){path(c,edge(x));c.stroke()}
  c.setLineDash([]);c.globalAlpha=1
  c.font='10px Menlo, monospace'
  for(let n=Math.floor((base-1.7*h/unit)/50);n*50<base+1.2*h/unit;n++){
   const p=project(n*50)
   if(p.y<0||p.y>h)continue
   const dx=p.k*half
   c.strokeStyle='#ffffff30';path(c,[[w/2-dx,p.y],[w/2+dx,p.y]]);c.stroke()
   if(n%2)continue
   for(const sign of [-1,1]){
    const x=w/2+dx*sign
    c.strokeStyle='#766f64aa';path(c,[[x,p.y],[x+sign*(n%10?5:11),p.y]]);c.stroke()
    if(n%10===0&&n>=0&&w/2-dx>55){
     c.fillStyle='#706d63';c.textAlign=sign<0?'right':'left'
     c.fillText(String(n*50).padStart(4,'0'),x+sign*15,p.y+3)
    }
   }
  }
  // Sample horizontal spans on the same curve in every browser. This also
  // projects the glyphs and playing video in WebKit without CSS layer flattening.
  edges=[]
  sample=[]
  let pos=base-1.8*h/unit
  for(let j=0;j<canvas.height;j++){
   const screenY=(j+.5)/dpr
   for(let a=0;a<4;a++){
    const p=project(pos)
    if(Math.abs(p.y-screenY)<.02)break
    pos+=(screenY-p.y)/Math.max(.02,(project(pos+1).y-p.y))
   }
   const k=project(pos).k
   sample.push({pos,k})
  }
  const centerX=w/2+article.shift*open
  function print(image,x,y,iw,ih){
   const top=Math.max(0,Math.round(project(y).y*dpr)),bottom=Math.min(canvas.height,Math.round(project(y+ih).y*dpr))
   if(top>=bottom)return
   const sh=image.naturalHeight||image.height,sw=image.naturalWidth||image.width
   c.setTransform(1,0,0,1,0,0)
   for(let j=top;j<bottom;j++){
    const {pos,k}=sample[j]
    const sy=(pos-y)*sh/ih
    const size=Math.max(1,(sample[j+1]?.pos-pos||1)*sh/ih)
    c.drawImage(image,0,clamp(sy-size/2,0,sh-size),sw,size,(centerX+x*k)*dpr,j,iw*k*dpr,1)
   }
   c.setTransform(dpr,0,0,dpr,0,0)
  }

  function media(rect,img,cut=1){
   const {x,y,w:iw,h:ih,r=iw*.11}=rect
   const arc=[]
   c.save()
   for(const [xx,yy,t] of [[iw-r,r,-1],[iw-r,ih-r,0],[r,ih-r,1],[r,r,2]]){
    for(let l=0;l<=8;l++){
     const a=(t+l/8)*Math.PI/2,p=project(y+yy+r*Math.sin(a))
     arc.push([centerX+(x+xx+r*Math.cos(a))*p.k,p.y])
    }
   }
   path(c,arc);c.clip()
   if(cut<1){
    const p=project(y+ih/2)
    const seam=Array.from({length:31},(_,i)=>{
     const q=project(y+ih*i/30)
     return [centerX+(x+iw*cut)*q.k,q.y]
    })
    c.save()
    path(c,[[0,seam[0][1]],...seam,[0,seam.at(-1)[1]]]);c.clip()
    print(img,x,y,iw,ih)
    c.restore()
    path(c,seam);c.strokeStyle=ink;c.lineWidth=2;c.stroke()
    const cx=centerX+(x+iw*cut)*p.k,rad=22*p.k*article.pixel
    c.beginPath();c.arc(cx,p.y,rad,0,2*Math.PI);c.fillStyle=ink;c.fill()
    c.fillStyle='white';c.textAlign='center';c.textBaseline='middle';c.font=rad+'px sans-serif'
    c.fillText('↔',cx,p.y)
   }else print(img,x,y,iw,ih)
   c.restore()
  }
  let questionVisible=false
  for(const item of article.blocks){
   const {x,y,w:iw,h:ih,n}=item
   // Leave room for the white drafting edge. The rim disappears as the
   // ribbon opens, without changing the content bounds or its hit targets.
   const pad=n<0?0:Math.min(28, .19*(items[1].y-items[0].h))*(1-open)
   const top=y-pad,bottom=y+ih+pad
   const a=project(top),b=project(bottom)
   const edgeAt=(pos,side)=>{const p=project(pos);return [centerX+(x+(side?iw+pad:-pad))*p.k,p.y]}
   const left=edgeAt(bottom,0)[0],right=edgeAt(bottom,1)[0]
   const depth=Math.min((project(bottom+56).y-b.y)*.73,b.k*27)*(1-open)
   if(b.y+depth<0||a.y>h)continue
   const track=side=>Array.from({length:37},(_,i)=>edgeAt(top+(bottom-top)*i/36,side))
   if(!item.bitmap)article.render(item)
   const density=Math.max(b.k,(b.y-a.y)/ih)*dpr*article.pixel
   const bitmap=density<.64?item.small:density<1.16?item.medium:item.bitmap
   if(n<0){print(bitmap,x,y,iw,ih);continue}
   c.fillStyle='#95b5a3'
   c.strokeStyle='#ffffffd9'
   c.lineWidth=1
   path(c,[[left,b.y],[right,b.y],[right-2,b.y+depth],[left+2,b.y+depth]])
   c.closePath();c.fill();c.stroke()
   if(depth>7){path(c,[[left+2,b.y+depth-3],[right-2,b.y+depth-3]]);c.stroke()}
   path(c,track(0).concat(track(1).reverse()));c.closePath()
   c.fillStyle='rgba(246,246,238,'+(.94*(1-open))+')';c.fill()
   print(bitmap,x,y,iw,ih)
   for(const reply of item.replies){
    const {layer,speaker,x,y,w:rw,h:rh,pivotX,pivotY}=reply
    if(speaker.classList.contains('question')&&project(y+rh*.65).y<h-54)questionVisible=true
    const style=speaker.style
    const alpha=Number(style.getPropertyValue('--reply-opacity')||1)
    if(alpha<=0)continue
    const scale=Number(style.getPropertyValue('--reply-scale')||1)
    const rise=parseFloat(style.getPropertyValue('--reply-rise')||0)/article.pixel
    c.globalAlpha=alpha*replyOpacity
    print(layer,x+pivotX*(1-scale),y+pivotY*(1-scale)+rise,rw*scale,rh*scale)
    c.globalAlpha=1
   }
   if(item.video&&video.readyState>=2&&video.videoWidth){
    frameCtx.drawImage(video,0,0,frame.width,frame.height)
    media(item.video,frame)
   }
   if(item.slider?.img.naturalWidth&&item.slider.range.value>0){
    media(item.slider,item.slider.img,item.slider.range.value/100)
   }
   path(c,track(0).concat(track(1).reverse()));c.closePath()
   c.strokeStyle='rgba(255,255,255,'+(1-open)+')';c.lineWidth=n===hover?2.5:1;c.stroke()
   if(n===hover&&!open){c.fillStyle='#ffffff15';c.fill()}
   const side=1
   const [px,py]=edgeAt(y+ih*(iw<600?.14:.22),side)
   edges.push({n,px,py,side,left:edgeAt(y+ih*.23,0)[0]})
   if(open<.95&&(n===2||n===4||item.el.id==='research')){
    const yy=b.y+depth+5
    c.strokeStyle='#ffffffcc';c.lineWidth=.8
    path(c,[[left,yy-6],[left,yy],[right,yy],[right,yy-6]]);c.stroke()
    path(c,[[right+9,yy],[right+43,yy],[right+43,yy-4]]);c.stroke()
    c.beginPath();c.arc(right+9,yy,18,Math.PI*1.42,Math.PI*2);c.stroke()
    c.fillStyle='#355345';c.textAlign='left';c.fillText('θ',right+27,yy-14)
   }
  }
  return {edges,questionVisible,first:project(items[0].h).y>0&&project(0).y<h}
 }
 function pick(x,y){
  const row=sample?.[Math.floor(y*dpr)]
  if(!row||Math.abs(x-width/2)>half*row.k)return -1
  const u=(x-width/2)/row.k
  const direct=items.find(el=>row.pos>=el.y&&row.pos<=el.y+el.h&&u>=el.x&&u<el.x+el.w)
  if(direct)return direct.n
  const distance=el=>Math.hypot(row.pos-el.center,Math.max(0,Math.abs(u-el.x-el.w/2)-el.w/2))
  return items.reduce((best,el,i)=>distance(el)<distance(items[best])?i:best,0)
 }
 function highlight(n){if(hover!==n){hover=n;invalidate()}}
 function hit(x,y){
  const row=sample?.[Math.floor(y*dpr)]
  if(!row)return
  const u=(x-width/2)/row.k
  for(const item of article.blocks){
   const target=item.hits?.find(t=>u>=t.x&&u<=t.x+t.w&&row.pos>=t.y&&row.pos<=t.y+t.h)
   if(target)return target.el
  }
 }
 function slider(x,y){
  const row=sample?.[clamp(Math.floor(y*dpr),0,sample.length-1)]
  const t=items.find(item=>item.slider)?.slider
  if(!row||!t)return
  t.range.value=clamp(((x-width/2)/row.k-t.x)*100/t.w,0,100)
  t.range.dispatchEvent(new Event('input',{bubbles:true}));invalidate()
 }
 return {draw,pick,highlight,hit,slider,article}
}
