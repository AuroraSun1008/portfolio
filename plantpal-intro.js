// Keep each recording loaded so the phone can switch views without a blank frame.
// The shared video observer handles playback, manual pauses and the modal viewer.
export function makeIntro(zh) {
 const phone=document.querySelector('.preview-display')
 const controls=document.querySelector('.preview-controls')
 const views=[['garden','我的花园','My Garden'],['home','首页','Home'],['watering','浇水清单','Watering']]
 const slides=views.map(([view,cn,en],index)=>{
  const title=zh?cn:en
  const screen=document.createElement('button')
  screen.type='button'
  screen.className='preview-phone'
  screen.setAttribute('aria-haspopup','dialog')
  screen.setAttribute('aria-label',zh?'放大'+title+'演示':'Enlarge '+title+' demo')
  const video=document.createElement('video')
  video.muted=video.defaultMuted=video.playsInline=true
  video.preload='metadata'
  video.poster='assets/plantpal-current/'+view+'.png'
  video.src='assets/plantpal-recordings/'+view+'.mp4'
  video.setAttribute('aria-hidden','true')
  screen.append(video)
  phone.append(screen)

  const select=document.createElement('button')
  select.type='button'
  select.className='preview-step'
  select.title=title
  select.setAttribute('aria-label',title)
  controls.insertBefore(select,controls.lastElementChild)
  select.onclick=()=>show(index)
  video.onended=()=>show((index+1)%views.length)
  return {screen,select,video}
 })
 function show(index){
  slides.forEach(({screen,select,video},i)=>{
   screen.hidden=i!==index
   select.setAttribute('aria-pressed',String(i===index))
   if(i===index)video.currentTime=0
   else video.pause()
  })
 }
 show(0)
}
