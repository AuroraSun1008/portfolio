const palMotion = matchMedia('(prefers-reduced-motion: reduce)')
;(() => {
  const one = s => document.querySelector(s)
  const all = s => [...document.querySelectorAll(s)]
  const aliases = {implementation:'impact',demo:'tour',problem:'tour',design:'tour',cover:'overview','leaf-2':'overview','leaf-3':'research','leaf-4':'tour','leaf-5':'tour','leaf-6':'tour','leaf-7':'impact','related-projects-title':'shelf'}
  const target = aliases[location.hash.slice(1)]
  if (typeof target === 'string') history.replaceState(history.state,'','#'+target)

  function select(selector, index) {
    all(selector).forEach((el,i) => {
      el.classList.toggle('active', i === index)
      if (el.matches('button')) el.setAttribute('aria-pressed', i === index)
      else el.setAttribute('aria-hidden', i !== index)
    })
  }
  all('[data-chat-tab]').forEach((tab,i) => {
    tab.onclick = () => {
      select('[data-chat-tab]',i)
      select('[data-chat-thread]',i)
      all('[data-response]').forEach((note,j) => { note.hidden = j !== i })
    }
  })
  // Topic fragments also carry the reader's place across language changes.
  const topic=all('[data-chat-thread]').find(el=>el.id===location.hash.slice(1))
  all('[data-chat-tab]')[topic?.dataset.chatThread || 0].click()
  const range = one('.compare input')
  range.oninput = () => {
    one('.compare').style.setProperty('--cut',range.value+'%')
    one('.compare b').hidden = ['0','100'].includes(range.value)
    all('[data-value]').forEach(b => b.classList.toggle('active', b.dataset.value === range.value))
  }
  range.oninput()
  all('[data-value]').forEach(b => b.onclick = () => {
    range.value = b.dataset.value
    range.oninput()
  })
  // Show the change once, yielding immediately to touch, keys or dragging.
  let compareFrame, touched = false
  const cancelSweep = () => {
    touched = true
    cancelAnimationFrame(compareFrame)
  }
  for (const event of ['pointerdown','keydown','input']) {
    one('#iteration').addEventListener(event,cancelSweep)
  }
  all('[data-value]').forEach(button => button.addEventListener('click',cancelSweep))
  let elapsed=0, lastTime=0
  function sweep(now){
    if(touched||palMotion.matches||document.hidden||elapsed>=2750)return
    if(lastTime)elapsed+=Math.min(100,now-lastTime)
    lastTime=now
    const p=Math.min(1,Math.max(0,(elapsed-650)/2100))
    const value=Math.round(50+50*Math.cos(p*Math.PI))
    if(Number(range.value)!==value){
      range.value=value
      range.oninput()
    }
    if(p<1)compareFrame=requestAnimationFrame(sweep)
  }
  let visible=false
  function updateSweep(){
    cancelAnimationFrame(compareFrame)
    lastTime=0
    if(visible)compareFrame=requestAnimationFrame(sweep)
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.55
    updateSweep()
  },{threshold:[0,.55]}).observe(range.parentElement)
  const notes=all('.observation>button')
  function chooseNote(selected){
    for(const item of notes){
      const current=item===selected
      item.setAttribute('aria-expanded',current)
      item.setAttribute('aria-disabled',current)
      item.nextElementSibling.hidden=!current
    }
  }
  const initialNote=notes.find(item=>item.id===location.hash.slice(1))
  chooseNote(initialNote||notes[0])
  for(const btn of notes)btn.onclick=()=>{
    if(!btn.nextElementSibling.hidden)return
    const previous=btn.getBoundingClientRect().top
    chooseNote(btn)
    // Keep the selected heading visible when the preceding image collapses on mobile.
    const top=btn.getBoundingClientRect().top
    const clearance=parseFloat(getComputedStyle(one('header'),'::before').height)+18
    if(one('#observations').offsetHeight>innerHeight-clearance+19 && (top<clearance || top>innerHeight-265)){
      window.scrollBy({top:top-Math.max(clearance,Math.min(previous,innerHeight*.3)),behavior:'instant'})
    }
  }
  const zoom = one('#zoom')
  all('.screens > button, .size-study button, .observation-image').forEach(btn => btn.onclick = () => {
    zoom.querySelector('img').replaceWith(btn.querySelector('img').cloneNode())
    zoom.showModal()

  })

  zoom.onclick = e => { if(!e.target.closest('.capture-options'))zoom.close() }
})()

// Positions in the original 2400 × 2354 Figma export, measured at 900px wide.
;(() => {
  const zh = document.documentElement.lang.startsWith('zh')
  const lab = document.querySelector('.detail-lab')
  const strip = lab.querySelector('.lab-strip')
  const action = lab.querySelector('.try-study')
  const status = lab.querySelector('.lab-status')
  const frames = [
    [[0,262],[580,262],[692,262],[805,262],[113,500]],
    [[113,24],[225,262],[450,262]],
    [[450,500],[562,500],[675,500]]
  ]
  const captions = zh ? [
    ['今日任务','水滴出现','水滴填满','完成确认','进度更新'],
    ['选择照片','保留照片','返回识别'],
    ['整株','叶片特写','盆栽全貌']
  ] : [
    ['Today','Drop','Fill','Confirm','Count updated'],
    ['Upload','Photo retained','Retry'],
    ['Plant','Leaf detail','Full view']
  ]
  let topic, step, timer, preview, inView = false, manual = false
  function schedulePreview() {
    clearTimeout(preview)
    if (!inView || manual || document.hidden || palMotion.matches) return
    const delay = step===0 ? 1150 : topic===0 ? 610 : 1500
    if (step < frames[topic].length-1) preview = setTimeout(() => {
      paint(step+1)
      schedulePreview()
    },delay)
  }
  new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio>=.55
    schedulePreview()
  },{threshold:[0,.55]}).observe(strip)
  document.addEventListener('visibilitychange',schedulePreview)
  palMotion.addEventListener('change',schedulePreview)
  function paint(n) {
    step = n
    const positions = frames[topic]
    const visible = topic === 0 ? [1,2,3] : [0,1,2]
    const slots = topic === 0 ? [0, Math.min(3,Math.max(1,n)), 4] : visible
    strip.replaceChildren(...slots.map(i => {
      const figure = document.createElement('figure')
      const [x,y] = positions[i]
      const screen = document.createElement('div')
      screen.style.backgroundPosition = (x/805*100)+'% '+(y/(2354*900/2400-206)*100)+'%'
      const caption = document.createElement('figcaption')
      caption.textContent = captions[topic][i]
      figure.append(screen,caption)
      if (topic===0 && i===0 && step===0) {
        const tap = document.createElement('button')
        tap.className = 'water-target'
        tap.setAttribute('aria-label', zh ? '给龟背竹浇水' : 'Water Monstera')
        tap.onclick = () => action.click()
        screen.append(tap)
      }
      figure.classList.toggle('selected', i===step)
      return figure
    }))
    status.textContent = captions[topic][step]
    const labels = zh ? [['记录一次浇水','重新演示'],['模拟识别失败','重新识别','回到上传'],['下一张照片','下一张照片','回到第一张']] :
      [['Log watering','Replay'],['Simulate a failed scan','Try again','Back to upload'],['Next photo','Next photo','First photo']]
    action.textContent = labels[topic][topic===0 ? Number(n===4) : n]+'　↗'
    lab.querySelector('.lab-caption').textContent = topic===0 ? (zh?'浇水记录　 /　 今日进度 ':'Watering　 /　 Today ')+(n===4?'2 / 3':'1 / 3') : '0'+(n+1)+'　/　03'
  }
  lab.querySelectorAll('[data-study]').forEach((button,i)=>button.onclick=()=>{
    clearInterval(timer)
    action.disabled=false
    manual=false
    topic=i
    lab.querySelectorAll('[data-study]').forEach((b,j)=>{
      b.classList.toggle('active',j===i)
      b.setAttribute('aria-pressed',j===i)
      lab.querySelectorAll('article')[j].hidden=j!==i
    })
    paint(0)
    schedulePreview()
  })
  action.onclick=()=>{
    manual=true
    clearTimeout(preview)
    if(topic!==0) return paint((step+1)%3)
    if(step===4) return paint(0)
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return paint(4)
    action.disabled=true
    if(step===0) paint(1)
    timer=setInterval(()=>{
      paint(step+1)
      if(step===4){ clearInterval(timer); action.disabled=false }
    },510)
  }
  lab.querySelector('[data-study]').click()
})()
