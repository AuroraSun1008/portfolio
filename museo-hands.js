(() => {
 'use strict'
 const root = document.querySelector('.mv-hands')
 if (!root) return
 // Adapted from the exhibition’s atelier-light.js for the 1546 × 2300 Cleveland photo.
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b));
 const smooth=x=>{const p=clamp(x);return p*p*(3-2*p)};
 function canvas(w,h){
   const el=document.createElement('canvas');el.width=w;el.height=h;return el;
 }
 const silhouette='M700 398L702 369 711 332Q727 260 765 245Q770 240 797 237Q856 219 937 245Q1000 262 1015 345Q1054 409 1044 462L1090 477 1142 508Q1165 534 1168 565L1175 674C1177 731 1138 740 1162 823L1168 856 1167 891 1177 1017 1177 1116 1143 1154Q1129 1194 1058 1247Q1067 1284 1046 1324L1049 1446Q1085 1438 1082 1509L1088 1544 1103 1580Q1106 1642 1087 1678L1103 1744 1104 1812 1120 1852 1137 1861 1125 1879 1150 1944 1170 1989 1186 2055 1208 2087 1220 2118 1237 2125 1238 2148Q1087 2217 600 2220Q546 2221 444 2202L355 2196 350 2125 373 2007 392 1900 399 1798 392 1780 399 1766C349 1660 322 1621 318 1572L303 1441Q299 1388 280 1343Q275 1309 329 1237L370 1207 407 1136 421 1088 446 1046 471 956 462 896Q440 874 438 788L427 699Q424 638 454 602L487 559Q525 487 585 484L661 452 690 435 688 400Q689 394 700 398Z M1005 959Q1004 1029 968 1090L963 1110 969 1117Q991 1082 1018 1048L1021 1008Z';
 function crop(img){
   const el=canvas(1024,2048),c=el.getContext('2d');
   c.translate(-252,-192);
   const outline=new Path2D(silhouette);
   c.save();c.clip(outline,'evenodd');c.drawImage(img,0,0,1546,2300);c.restore();
   // Trim the few photographic edge pixels that include the old pale wall.
   c.globalCompositeOperation='destination-out';c.lineWidth=5;c.stroke(outline);
   return el;
 }

 // Broad surface orientation, independently painted for each overlapping mass.
 // This is an impression of the relief in this view, not a measured 3D scan.
 function surface(w,h){
   const scale=w/1024;
   const nx=new Float32Array(w*h),ny=new Float32Array(w*h);
   const volume=(x,y,a,b,angle,weight=1)=>{
     const t=angle*Math.PI/180,s=Math.sin(t),co=Math.cos(t),r=Math.ceil(Math.max(a,b)*scale);
     const X=(x-252)*scale,Y=(y-192)*scale;
     for(let j=Math.max(0,Math.floor(Y-r));j<Math.min(h,Y+r);j++){
       for(let i=Math.max(0,Math.floor(X-r));i<Math.min(w,X+r);i++){
         const u=((i-X)*co+(j-Y)*s)/(a*scale),v=((j-Y)*co-(i-X)*s)/(b*scale),d=u*u+v*v;
         if(d>=1)continue;
         const k=weight*smooth((1-d)*3.6),id=j*w+i;
         nx[id]+=k*(u*co-v*s-nx[id]);ny[id]+=k*(v*co+u*s-ny[id]);
       }
     }
   };
   // Rock, torso, thighs and legs.
   volume(757,1794,525,645,-7);
   volume(616,892,277,448,-13);
   volume(780,598,391,173,-4,.85);
   volume(501,1298,253,196,-31);
   volume(429,1315,164,160,21);
   volume(430,1576,144,301,-15);
   volume(517,1869,111,273,-22);
   volume(570,2095,134,137,-17);
   volume(887,1305,207,290,15);
   volume(927,1579,133,383,18);
   volume(857,1888,96,218,16);
   volume(849,2041,137,93,-22);
   // Shoulders, upper arms, forearms, wrist, individual fingers.
   volume(1052,611,146,176,-9);
   volume(1083,848,108,274,-9);
   volume(1008,1141,105,251,49);
   volume(890,1312,100,165,47);
   for(let i=0;i<4;i++)volume(792+41*i,1381,27,98,24,.86);
   volume(563,657,158,177,22);
   volume(648,855,141,337,-39);
   volume(840,1051,144,136,7);
   volume(915,934,96,254,20);
   volume(919,721,120,93,36);
   volume(812,719,44,117,-72,.9);
   // Skull, cheek planes, brow, nose, and chin.
   volume(859,393,188,182,8);
   volume(850,507,149,150,19,.72);
   volume(804,533,81,91,-25,.75);
   volume(939,515,54,80,26,.7);
   volume(850,447,145,44,7,.66);
   volume(898,561,28,72,10,.84);
   volume(818,609,63,39,-9,.65);
   const nz=new Float32Array(w*h);
   for(let i=0;i<nx.length;i++){
     nz[i]=Math.sqrt(Math.max(.04,1-nx[i]*nx[i]-ny[i]*ny[i]))
   }
   return {nx,ny,nz}
 }
 // Nine fixed-temperature plates, blended continuously while dragging.
 function plates(photo,target){
   const c=target.getContext('2d'),w=target.width,h=target.height;
   const {nx,ny,nz}=surface(w,h);
   const samples=Array.from({length:9},(_,i)=>i/4-1).map(t=>{
     const el=canvas(w,h),ctx=el.getContext('2d'),pixels=ctx.createImageData(w,h),p=pixels.data;
     const sun=t*75*Math.PI/180,L=Math.sin(sun),Z=Math.cos(sun);
     for(let j=0;j<nx.length;j++){
       const lit=clamp(nx[j]*L-ny[j]*.32+nz[j]*Z),specular=lit*lit*lit*lit;
       const shade=lit*1.08-.75;
       const i=j*4;
       if(shade>0){
         p[i]=p[i+1]=p[i+2]=255;
         p[i+3]=shade*75+specular*specular*36;
       }else p[i+3]=-shade*255;
     }
     // Lay the translucent shading over just the bronze silhouette.
     // Avoid reading image pixels so the same control works on local files.
     ctx.putImageData(pixels,0,0);
     ctx.globalCompositeOperation='destination-atop';
     ctx.drawImage(photo,0,0,w,h);
     return el;
   });
   return x=>{
     const v=(x+1)*4,j=Math.min(7,Math.floor(v));
     c.clearRect(0,0,target.width,target.height);
     c.globalCompositeOperation='lighter';
     for(const k of [j,j+1]){
       c.globalAlpha=(1-Math.abs(v-k));
       c.drawImage(samples[k],0,0,target.width,target.height);
     }
   };
 }

 const reduce=matchMedia('(prefers-reduced-motion:reduce)')
 const zh=root.matches(':lang(zh)')

 // All three studies use real range inputs. The larger artwork is also draggable.
 function bind(selector,draw,axis) {
   const demo=root.querySelector(selector)
   const stage=demo.querySelector('.mh-stage')
   const range=demo.querySelector('input')
   const presets=demo.querySelectorAll('[data-value]')
   const output=demo.querySelector('output')
   let animation,drag
   function show(value){
     range.value=value
     const caption=draw(range.valueAsNumber,stage)
     if(output) output.textContent=caption
     range.setAttribute('aria-valuetext',caption)
     if(selector==='.mh-carlton') presets.forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.value===range.valueAsNumber)))
   }
   function stop(){cancelAnimationFrame(animation)}
   function change(){stop();show(range.value)}
   range.addEventListener('input',change)
   range.addEventListener('pointerdown',stop)
   presets.forEach(button=>button.addEventListener('click',()=>{
     stop()
     const from=range.valueAsNumber,to=+button.dataset.value
     if(from===to||reduce.matches) return show(to)
     const start=performance.now(),duration=selector==='.mh-carlton'?950:430
     function tick(time){
       const p=clamp((time-start)/duration)
       show(from+(to-from)*smooth(p))
       if(p<1)animation=requestAnimationFrame(tick)
     }
     animation=requestAnimationFrame(tick)
   }))
   function move(event){
     if(!drag||event.pointerId!==drag.id) return
     if(drag.pending){
       const dx=Math.abs(event.clientX-drag.x),dy=Math.abs(event.clientY-drag.y)
       if(Math.max(dx,dy)<6)return
       if(dy>dx){ drag=null;return }
       drag.pending=false
     }
     const p=clamp((event.clientX-drag.left)/drag.width)
     show(+range.min+p*(range.max-range.min))
   }
   stage.addEventListener('pointerdown',event=>{
     if(event.button!==0||!event.isPrimary)return
     stop()
     const rect=stage.querySelector(axis)?.getBoundingClientRect()||stage.getBoundingClientRect()
     const pad=selector==='.mh-light' ? 24/360 : selector==='.mh-composition' ? .13 : 0
     const fraction=selector==='.mh-composition' ? .63 : 1-2*pad
     // Defer a touch until the gesture resolves into a tap or horizontal drag.
     // Scrolling down the case must leave the experiment as the visitor set it.
     drag={id:event.pointerId,left:rect.left+rect.width*pad,width:rect.width*fraction,
       pending:event.pointerType==='touch',x:event.clientX,y:event.clientY}
     stage.setPointerCapture(drag.id)
     if(event.pointerType==='mouse')range.focus({preventScroll:true})
     move(event)
   })
   stage.addEventListener('pointermove',move)
   stage.addEventListener('pointerup',event=>{
     if(drag?.id!==event.pointerId)return
     drag.pending=false
     move(event)
     drag=null
   })
   stage.addEventListener('lostpointercapture',()=>drag=null)
   change()
   return change
 }
 bind('.mh-carlton',(value,stage)=>{
   stage.style.setProperty('--city',value/100)
   return (zh?'室内到城市 ':'Room to city ')+value+'%'
 },'.mh-road')
 bind('.mh-composition',(value,stage)=>{
   stage.style.setProperty('--line',value+'%')
   return value+'%'
 },'.mh-study')

 let light
 const refresh=bind('.mh-light',(degrees,stage)=>{
   const d=degrees/75
   stage.querySelector('g').setAttribute('transform','translate('+(180+156*d)+' '+(13+27*d*d)+')')
   stage.style.setProperty('--beam',(50+d*35)+'%')
   if(light) light(d)
   return (zh?'模拟光照 ':'Simulated light ')+(degrees>0?'+':'')+degrees+'°'
 },'.mh-arc')
 const photo=root.querySelector('.mh-bronze')
 function prepare(){
   const screen=photo.parentNode.querySelector('canvas')
   if(!photo.naturalWidth||light)return
   try{
     light=plates(crop(photo),screen)
     refresh()
     screen.hidden=false
     photo.hidden=true
   }catch{
     // If canvas is unavailable, keep the photograph visible.
     photo.classList.add('mh-static')
   }
 }
 if(photo.complete)prepare()
 else photo.addEventListener('load',prepare,{once:true})

 const jury=root.querySelector('.mh-vote')
 const seal=jury.querySelector('.mh-seal')
 const votes=jury.querySelectorAll('[data-vote]')
 const results=jury.querySelectorAll('figcaption span')
 votes.forEach((choice,index)=>choice.addEventListener('click',()=>{
   votes.forEach(button=>button.setAttribute('aria-pressed',String(button===choice)))
   results.forEach((text,i)=>text.hidden=i!==index+1)
   seal.textContent=choice.textContent
   seal.dataset.result=index
   seal.hidden=false
   if(!reduce.matches && seal.animate) {
     seal.animate([
       {transform:'rotate(-22deg) scale(1.75)',opacity:0},
       {transform:'rotate(-11deg) scale(.9)',opacity:1,offset:.62},
       {transform:'rotate(-12deg) scale(1)'}
     ],{duration:310,easing:'ease-out'})
   }
 }))
})()
