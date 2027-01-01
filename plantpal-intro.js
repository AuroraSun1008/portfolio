// Use the case's existing action links, project facts and recording.
export function makeIntro(zh) {
 const overview = document.querySelector('#overview')
 if (!overview || overview.querySelector('.intro-film')) return
 const cover = overview.querySelector('.cover')
 const name = cover.querySelector('h1')
 const actions = cover.querySelector('.actions')
 const contribution = overview.querySelector('#contribution')
 const facts = Array.from(contribution.children, fact => fact.lastChild.textContent.trim())

 name.textContent = 'PlantPal'
 const headline = document.createElement('h2')
 headline.innerHTML = zh ? '今天，该给哪一盆<br>植物浇水？' : 'Which plant needs <br>water today?'
 const summary = document.createElement('p')
 summary.textContent = zh
  ? 'PlantPal 把每盆植物的照片和浇水时间放在一起。提醒响起时，对照照片就能找到该浇水的那一盆。浇完水，轻点一下水滴，就能记下这次养护。'
  : 'PlantPal pairs each watering reminder with a photo of your plant. When it’s time to water, match the photo to the pot and tap the droplet to record it.'
 const [live,tour] = actions.querySelectorAll('a')
 live.textContent = zh ? '体验 PlantPal' : 'Try PlantPal'
 tour.href = '#tour'
 tour.textContent = zh ? '产品演示' : 'Product tour'

 const metadata = ['SCAD MVP Lab · '+facts[0],facts[1]+' · '+facts[2],facts[3]]
 contribution.replaceChildren(...metadata.map(text=>{
  const fact = document.createElement('span')
  fact.textContent = text
  return fact
 }))
 cover.replaceChildren(name,headline,summary,actions,contribution)

 const film = document.createElement('div')
 film.className = 'intro-film'
 for (const [view,cn,en] of [['garden','我的花园','My Garden'],['home','首页','Home'],['watering','浇水清单','Watering']]) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'preview-phone'
  button.setAttribute('aria-haspopup','dialog')
  button.setAttribute('aria-label',zh ? '放大'+cn+'演示' : 'Enlarge '+en+' demo')
  const clip = document.createElement('video')
  clip.autoplay = clip.muted = clip.defaultMuted = clip.playsInline = clip.loop = true
  clip.preload = 'metadata'
  clip.poster = 'assets/plantpal-current/'+view+'.png'
  clip.src = 'assets/plantpal-recordings/'+view+'.mp4'
  clip.setAttribute('aria-hidden','true')
  button.append(clip)
  film.append(button)
 }
 const toggle = document.createElement('button')
 toggle.type = 'button'
 toggle.className = 'preview-toggle'
 cover.after(film,toggle)

 const appear = new IntersectionObserver(entries=>{
  if (entries[0].isIntersecting) {
   film.classList.add('playing-in')
   appear.disconnect()
  }
 })
 appear.observe(film)
}
