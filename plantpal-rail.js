// The same links move into a modal menu when there is no side margin.
export function makeRail(rail, motion) {
  const buttons = [...rail.querySelectorAll('a')]
  const toggle = document.querySelector('#section-toggle')
  const menu = document.querySelector('#section-menu')
  const compact = matchMedia('(max-width: 1059px), (max-height: 530px)')
  const NS = 'http://www.w3.org/2000/svg'
  function svg(parent, tag, attrs) {
    const node = document.createElementNS(NS, tag)
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
    parent.append(node)
    return node
  }
  const drawing = svg(rail, 'svg', {'aria-hidden':true, class:'rail-drawing'})
  let current = -1, hovered = -1, focused = -1, arc, route = '', visible = true
  function bridge() {
    if(compact.matches)return
    const dest = hovered >= 0 ? hovered : focused
    const row = buttons[0].getBoundingClientRect().height
    const id = [current,dest,row].join('/')
    if (id === route) return
    route = id
    if (arc) {
      const old = arc
      arc = null
      if (motion.matches || !row) old.remove()
      else {
        old.classList.add('retiring')
        setTimeout(() => old.remove(), 380)
      }
    }
    if (current < 0 || dest < 0 || dest === current || !row) return
    const y = (current + .5) * row, to = (dest + .5) * row
    const radius = Math.abs(to - y) / 2
    const width = Math.min(32,radius)
    const path = 'M 4 '+y+' A '+width+' '+radius+' 0 0 '+Number(to>y)+' 4 '+to
    arc = svg(drawing,'g',{class:'rail-arc'})
    for(let dy=row;dy<radius*2-.5;dy+=row) {
      const x = width/radius*Math.sqrt(dy*(radius*2-dy))
      svg(arc,'path',{class:'chord', d:'M 5 '+(y+Math.sign(to-y)*dy)+' h '+(x-1)})
    }
    svg(arc,'path',{d:path})
    svg(arc,'path',{d:path,class:'glint',pathLength:100})
  }
  buttons.forEach((button,i)=>{
    button.setAttribute('aria-controls',button.hash.slice(1))
    button.onpointerenter=e=>{if(e.pointerType!=='touch'){hovered=i;bridge()}}
    button.onpointerleave=()=>{hovered=-1;bridge()}
    button.onfocus=()=>{if(button.matches(':focus-visible')){focused=i;bridge()}}
    button.onblur=()=>{focused=-1;bridge()}

  })
  toggle.onclick=()=>menu.showModal()
  menu.querySelector('button').onclick=()=>menu.close()
  menu.addEventListener('click',event=>{
    if(event.target===menu || event.target.closest('a'))menu.close()
  })
  function layout(){
    if(menu.open)menu.close()
    if(compact.matches)menu.append(rail)
    else menu.before(rail)
    hovered=focused=-1
    route=''
    drawing.replaceChildren()
    arc=null
    update(current,visible)
  }
  function update(index, show){
    visible=show
    rail.hidden=!show
    toggle.hidden=!compact.matches || !show
    if(current!==index){
      current=index
      buttons.forEach((link,i)=>{
        if(i===index)link.setAttribute('aria-current','location')
        else link.removeAttribute('aria-current')
      })
    }
    bridge()
  }
  compact.addEventListener('change',layout)
  layout()
  return {update}
}
