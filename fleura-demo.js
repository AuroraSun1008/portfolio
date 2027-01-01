// Self-contained excerpts from Fleura. All edits live in this page only.
(() => {
 const zh=document.documentElement.lang.startsWith('zh')
 const dir='assets/fleura/story/engine/'
 const load=file=>new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=dir+file
  script.onload=resolve
  script.onerror=()=>reject(new Error(file))
  document.head.append(script)
 })
 function swatches(buttons,active,key){
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset[key]===active))
 }
 async function studio(root){
  const canvas=root.querySelector('canvas')
  if(!window.WebGL2RenderingContext||!canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true}))return
  const recipe=fetch(dir+'blue-silk.json').then(r=>r.json())
  const scripts=load('three.min.js').then(()=>Promise.all(['flowers.js','vessels.js','spatial.js'].map(load)))
  const [data]=await Promise.all([recipe,scripts])
  const select=root.querySelector('select'), angle=root.querySelector('input')
  const reset=root.querySelector('[data-clear]'), dyes=root.querySelectorAll('[data-dye]')
  const names={
   eucalyptus:['尤加利','Eucalyptus'],'white-nerine':['白钻石百合','Nerine'],
   'lily-valley':['铃兰','Lily of the valley'],'white-rose':['白玫瑰','White rose'],
   'indigo-hydrangea':['绣球','Hydrangea']
  }
  select.add(new Option(zh?'选择花枝':'Select stem',''))
  data.stems.forEach(({uid,id},i)=>select.add(new Option((i+1)+' · '+names[id][zh?0:1],uid)))
  data.selected=data.stems.at(-1).uid
  const art=window.createSpatial(canvas,state=>{
   angle.value=Math.round(state.angle)%360
   root.querySelector('output').value=angle.value+'°'
   const stem=state.stems.find(s=>s.uid===state.selected)
   select.value=stem?.uid||''
   reset.disabled=!stem?.dye
   for(const b of dyes)b.disabled=!stem
   swatches(dyes,stem?.dye,'dye')
  })
  art.load(data)
  const display=on=>{
   canvas.hidden=!on
   root.querySelector('.fl-tools').hidden=!on
   root.querySelector('[data-hint]').hidden=!on
   root.querySelector('[data-fallback]').hidden=on
   root.querySelector('img').hidden=on
  }
  display(true)
  canvas.addEventListener('webglcontextlost',()=>display(false))
  canvas.addEventListener('webglcontextrestored',()=>display(true))
  angle.oninput=()=>art.view(Number(angle.value))
  select.onchange=()=>art.select(select.value||null)
  for(const b of dyes)b.onclick=()=>art.dye(b.dataset.dye)
  reset.onclick=()=>art.dye(null)
  root.querySelector('[data-reset]').onclick=()=>art.load(data)
  canvas.onkeydown=e=>{
   const shifts={ArrowRight:[8,0],ArrowLeft:[-8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}
   if(!Object.hasOwn(shifts,e.key))return
   e.preventDefault()
   const [dx,dy]=shifts[e.key]
   if(e.shiftKey||dy)art.move(dx,dy)
   else art.view(Number(angle.value)+dx)
  }
 }
 async function postcard(root){
  const picture=async path=>{
   const img=new Image()
   img.src='assets/fleura/story/'+path
   await img.decode()
   return img
  }
  const [art,stamp,grain]=await Promise.all([
   picture('pearl.webp'),picture('engine/red-anemone.webp'),picture('engine/grain.png'),
   load('card-paper.js'),document.fonts.load('italic 36px Cormorant'),document.fonts.load('500 22px Cormorant'),document.fonts.load('500 14px DM')
  ])
  const mobile=matchMedia('(max-width:580px)')
  const canvas=root.querySelector('canvas'),note=root.querySelector('input'),papers=root.querySelectorAll('[data-stock]')
  let stock='4'
  function draw(){
   const d=cardPaper.layout(mobile.matches)
   cardPaper.paper(canvas,d,Number(stock),zh,stamp,grain)
   const c=canvas.getContext('2d')
   const [x,y,w,h]=d.art,side=Math.min(w,h)
   c.drawImage(art,x+(w-side)/2,y+(h-side)/2,side,side)
   c.fillStyle='#422e28'
   c.font='italic 500 29px Cormorant, "Songti SC", Georgia, serif'
   c.fillText(zh?'小葵':'Mia',d.to[0],d.first-11)
   c.fillText(zh?'夏':'Aurora',d.from[0],d.last-11)
   const [mx,my,mw,mh]=d.message
   const chinese=/\p{Script=Han}/u.test(note.value)
   const tokens=note.value.match(/[a-zA-Z0-9’'-]+|./gu)||[]
   let size=chinese?29:36,lines
   do{
    c.font=(chinese?'':'italic ')+'500 '+size+'px Cormorant,"Songti SC",Georgia,serif'
    lines=['']
    for(const token of tokens){
     const parts=c.measureText(token).width>mw?Array.from(token):[token]
     for(const part of parts){
      if(c.measureText(lines.at(-1)+part).width>mw)lines.push('')
      if(lines.at(-1)||part!==' ')lines[lines.length-1]+=part
     }
    }
    if(lines.length*size*1.35<=mh)break
    size--
   }while(size>=12)
   lines.forEach((line,i)=>c.fillText(line,mx,my+size*(1+i*1.35)))
   swatches(papers,stock,'stock')
  }
  for(const b of papers)b.onclick=()=>{stock=b.dataset.stock;draw()}
  note.oninput=draw
  mobile.addEventListener('change',draw)
  root.querySelector('[data-save]').onclick=()=>{
   const download=document.createElement('a')
   download.download='Fleura-postcard.png'
   download.href=canvas.toDataURL('image/png')
   download.click()
  }
  draw()
  root.querySelector('a').hidden=true
  root.querySelector('.fl-letter').hidden=canvas.hidden=false
 }
 function book(root){
  const pages=root.querySelector('.fl-pages')
  const [prev,next]=root.querySelectorAll('button')
  const mobile=matchMedia('(max-width:580px)')
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const leaves=[...pages.children]
  let index=0
  function turn(direction){
   const size=mobile.matches?1:2
   const dest=Math.max(0,Math.min(leaves.length-size,index-index%size+direction*size))
   if(direction&&dest===index)return
   index=dest
   leaves.forEach((leaf,i)=>{
    leaf.hidden=i<index||i>=index+size
    if(!leaf.hidden&&direction&&!reduced.matches){
     leaf.animate([{opacity:0,transform:'translateX('+(direction*18)+'px)'},{opacity:1,transform:'none'}],{duration:330,easing:'ease-out'})
    }
   })
   const number=n=>String(n).padStart(2,'0')
   root.querySelector('output').value=number(index+1)+(size===2?' – '+number(index+2):'')+' / '+number(leaves.length)
   prev.disabled=index===0
   next.disabled=index+size===leaves.length
  }
  turn(0)
  mobile.addEventListener('change',()=>turn(0))
  prev.onclick=()=>turn(-1)
  next.onclick=()=>turn(1)
  pages.onkeydown=e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
  }
  let start=null
  pages.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return
   start=e.clientX
   pages.setPointerCapture(e.pointerId)
  }
  pages.onpointerup=e=>{
   if(start!==null&&Math.abs(e.clientX-start)>32)turn(Math.sign(start-e.clientX))
   start=null
  }
  pages.onpointercancel=()=>{start=null}
  // The portfolio scrolls vertically. Only claim deliberate horizontal flicks.
  let last=0,dx=0,sent=false
  pages.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return
   e.preventDefault()
   if(e.timeStamp-last>160||e.deltaX*dx<0){dx=0;sent=false}
   last=e.timeStamp
   dx+=e.deltaX*(e.deltaMode?18:1)
   if(!sent&&Math.abs(dx)>=32){turn(Math.sign(dx));sent=true}
  },{passive:false})
 }
 function playback(root){
  const clip=root.querySelector('video'),toggle=root.querySelector('[data-play]')
  function label(){
   toggle.textContent=clip.paused?(zh?'▷ 播放演示 · 6 秒':'▷ Play demo · 6s'):(zh?'Ⅱ 暂停':'Ⅱ Pause')
  }
  clip.controls=false
  toggle.hidden=false
  clip.onplay=clip.onpause=label
  label()
  toggle.onclick=clip.onclick=()=>{
   if(clip.paused)clip.play().catch(()=>{clip.controls=true;toggle.hidden=true})
   else clip.pause()
  }
 }
 book(document.querySelector('.fl-book'))
 playback(document.querySelector('.fl-demo'))
 const film=document.querySelector('.fl-film video')
 const cues=[...document.querySelectorAll('[data-sec]')]
 // Static preview servers sometimes ignore Range headers. A local blob
 // makes the chapter links seekable without changing the native player.
 let localFilm,request=0
 async function playFrom(second){
  const id=++request
  if(second && !film.src.startsWith('blob:') && (!film.seekable.length || film.seekable.end(0)<second)){
   try{
    localFilm??=fetch(film.src).then(r=>{
     if(!r.ok)throw new Error(r.status)
     return r.blob()
    }).then(blob=>URL.createObjectURL(blob))
    const src=await localFilm
    if(id!==request)return
    film.src=src
   }catch{localFilm=null}
  }
  film.currentTime=second
  film.play().catch(()=>{film.controls=true})
 }
 document.querySelector('[data-watch]').addEventListener('click',()=>{
  playFrom(0)
 })
 cues.forEach(cue=>cue.onclick=()=>playFrom(Number(cue.dataset.sec)))
 film.addEventListener('timeupdate',()=>{
  const active=cues.filter(b=>Number(b.dataset.sec)<=film.currentTime).pop()
  cues.forEach(b=>b.setAttribute('aria-current',active===b?'step':'false'))
 })
 const pins=document.querySelectorAll('[data-pin]')
 pins.forEach(pin=>pin.onclick=()=>{
  for(const other of pins)other.setAttribute('aria-pressed',String(pin.dataset.pin===other.dataset.pin))
 })
 const model=document.querySelector('.fl-live')
 const start=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return
  start.disconnect()
  studio(model).catch(err=>console.warn('Fleura model unavailable',err))
 },{rootMargin:'700px'})
 start.observe(model)
 const preview=document.querySelector('.fl-card')
 const observer=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return
  observer.disconnect()
  postcard(preview).catch(err=>{
   preview.querySelector('figcaption').hidden=true
   console.warn('Fleura paper unavailable',err)
  })
 },{rootMargin:'640px'})
 observer.observe(preview)
})()

