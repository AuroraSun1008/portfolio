(()=>{
 const root=document.documentElement,key=root.dataset.theme
 const src='./assets/voyage/'+key+'.webp'
 root.style.setProperty('--world-icon','url("'+src+'")')
 for(const link of document.querySelectorAll('.project-related-card[data-theme]')){
  const art=new Image();art.alt='';art.src='./assets/voyage/'+link.dataset.theme+'.webp'
  link.querySelector('.project-related-category')?.prepend(art)
 }
 const icon=document.querySelector('.case-emblem'),header=document.querySelector('.site-header')
 if(icon){
 const art=new Image();art.src=src;art.alt=''
 icon.parentElement.classList.add('paper-tag');icon.replaceWith(art)
 }
 const work=header?.querySelector('a[href$="#projects"]')
 if(work)work.hash='project-'+key
 if(header){
 const line=document.createElement('span');line.className='paper-progress';line.ariaHidden='true';header.append(line)
 const update=()=>line.style.scale=Math.min(1,Math.max(0,scrollY/Math.max(1,root.scrollHeight-innerHeight)))+' 1'
 addEventListener('scroll',update,{passive:true});update()
 }
 try{
 const [path,when]=JSON.parse(sessionStorage.voyageArrival||'[]')
 if(path!==location.pathname||Date.now()-when>6000)return
 sessionStorage.removeItem('voyageArrival')
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return
 const portal=document.createElement('div'),planet=new Image()
 planet.src=src;planet.alt='';portal.className='paper-portal';portal.append(planet);document.body.append(portal)
 planet.animate([{transform:'rotate(9deg)'},{transform:'rotate(-12deg) scale(4)'}],{duration:720,fill:'forwards',easing:'ease-in'})
 const reveal=portal.animate([{opacity:1},{opacity:1,offset:.26},{opacity:0}],720)
 reveal.onfinish=()=>portal.remove()
 }catch{}
})()
