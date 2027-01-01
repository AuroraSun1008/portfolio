// The screenshots also serve as their own full-resolution source links.
// Crops use the 880px-wide display scale of the 2400 × 2354 Figma export.
export function makeProof(zh) {
 const host=document.querySelector('#impact #workbench')
 if(!host || host.classList.contains('proof-browser'))return
 const title=host.querySelector('h3')
 const tools=[...host.querySelectorAll('[data-proof]')]
 const notes=[...host.querySelectorAll('.bench-list p')]
 const files=host.querySelector('.proofs')
 const links=[...files.querySelectorAll('a')]
 const name=['Figma','Framer','Supabase']
 const t=(cn,en)=>zh?cn:en
 const items=[
  [0,title.textContent,[0,0,880,863],notes[0].textContent],
  [0,t('拍照识别','Plant identification'),[110,23,313,203],
   t('上传一张叶片照片后，先对照图片、品种和养护建议，再决定要不要把它加入花园。',
     'After uploading a leaf photo, check the image, species and care tips before adding the plant to your garden.')],
  [0,t('添加植物','Adding a plant'),[220,23,313,203],
   t('识别出的名字会带入表单。补上摆放位置和浇水间隔，保存后就能在花园里找到这盆植物。',
     'The plant name carries over from identification. Add a location and watering interval, then save it to your garden.')],
  [0,t('照片日记','Photo journal'),[440,489,313,203],
   t('点下方的缩略图，可以从新叶的特写切换到整盆龟背竹的照片，同一篇日记的文字始终可见。',
     'Use the thumbnails to switch from a close-up of the new leaf to the whole Monstera. The journal note stays in view.')],
  [1,t('保存校验','Save checks'),null,
   t('我让组件核对返回的植物编号和浇水时间。用 Playwright 模拟网络延迟、保存失败和重复点按时，11 项检查全部通过。',
     'I checked the plant ID and timestamp. All 11 Playwright checks passed with mocked responses, covering slow saves, errors, repeated taps, four phone sizes and reduced motion.'),
   'assets/plantpal-recordings/framer-source.png','framer-source'],
  [1,t('照片上传','Photo upload'),null,notes[1].textContent],
  [1,t('首页画布','Home canvas'),null,
   t('我把浇水提醒放在日记上方。第一次打开花园时，原本显示提醒的位置就能用来添加第一盆植物。',
     'I placed watering above the journal. In an empty garden, the same space invites you to add your first plant.'),
   'assets/plantpal-process/image16.png'],
  [2,t('防止重复记录','Duplicate protection'),null,
   t('我把更新时间和写入日志放在同一个数据库事务里。任何一步失败，两处都不会改变。同一盆植物在 20 小时内再次提交，也只保留一条浇水记录。',
     'I update the timestamp and write the log in one transaction. If either step fails, both roll back. A second tap for the same plant within 20 hours leaves the log unchanged.'),
   'assets/plantpal-recordings/supabase-source.png','supabase-source'],
  [2,t('花园记录','Garden records'),null,notes[2].textContent]
 ]
 const el=(tag,cls,text)=>{
  const node=document.createElement(tag)
  node.className=cls
  if(text)node.textContent=text
  return node
 }
 const overview=el('div','proof-overview')
 const copy=el('div','proof-copy')
 const index=el('div','proof-index')
 const detail=el('div','proof-detail')
 const lists=[]
 // Stack the captions in one grid cell so switching tools doesn't shift the controls.
 const descriptions=items.map(([, , ,caption],i)=>{
  const text=el('p','',caption)
  text.id='proof-description-'+i
  detail.append(text)
  return text
 })
 title.setAttribute('aria-live','polite')
 title.setAttribute('aria-atomic','true')
 const originals=links.map(link=>link.getAttribute('href'))
 const crops=links.map((link,i)=>{
  const image=link.querySelector('img')
  const label=link.textContent.trim()
  const clip=el('span','proof-window')
  clip.append(image)
  link.replaceChildren(clip,el('span','proof-open',label))
  link.classList.add('proof-pick')
  link.rel='noopener'
  link.id='proof-file-'+i
  link.setAttribute('aria-label',label)
  return clip
 })
 tools.forEach((button,i)=>{
  button.textContent=name[i]
  const first=items.findIndex(item=>item[0]===i)
  button.setAttribute('aria-controls',links[i].id+' '+descriptions[first].id)
  button.classList.add('proof-pick')
  button.onclick=()=>show(first)
  const row=el('div','proof-row')
  const list=el('div','proof-tasks')
  list.setAttribute('role','group')
  list.setAttribute('aria-label',name[i])
  row.append(button,list)
  lists.push(list)
  index.append(row)
 })
 const choices=items.map(([tool,label,,,,id],i)=>{
  const button=el('button','proof-pick',label)
  button.type='button'
  if(id)button.id=id
  button.setAttribute('aria-controls','proof-preview '+descriptions[i].id)
  button.onclick=()=>show(i)
  lists[tool].append(button)
  return button
 })
 files.id='proof-preview'
 copy.append(host.parentElement.querySelector('small'),title,detail,index)
 overview.append(copy,files)
 host.classList.add('proof-browser')
 host.replaceChildren(overview)
 let current=-1
 function show(index){
  if(index===current)return
  const [tool,label,crop,,src]=items[index]
  if(tool!==0){
   const link=links[tool], img=crops[tool].firstElementChild
   const text=name[tool]+' · '+label+' ↗'
   img.src=link.href=src||originals[tool]
   img.alt=text.slice(0,-2)
   link.setAttribute('aria-label',text)
   link.querySelector('.proof-open').textContent=text
  }
  title.textContent=label
  tools.forEach((button,i)=>{
   button.setAttribute('aria-expanded',i===tool)
   links[i].hidden=i!==tool
  })
  choices.forEach((button,i)=>button.setAttribute('aria-pressed',index===i))
  descriptions.forEach((text,i)=>text.hidden=index!==i)
  if(crop){
   const [x,y,w,h]=crop
   const clip=crops[tool]
   clip.style.aspectRatio=w+' / '+h
   clip.classList.toggle('proof-map',index===0)
   const img=clip.firstElementChild
   img.style.width=(880/w*100)+'%'
   img.style.left=(-x/w*100)+'%'
   img.style.top=(-y/h*100)+'%'
  }
  if(current!==-1 && document.documentElement.classList.contains('reading')
    && !matchMedia('(prefers-reduced-motion:reduce)').matches){
   for(const animation of files.getAnimations({subtree:true}))animation.cancel()
   crops[tool].animate([{opacity:0},{opacity:1}],{duration:260,easing:'ease-out'})
  }
  current=index
 }
 show(0)
}
