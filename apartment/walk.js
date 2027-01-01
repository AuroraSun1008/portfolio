const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const smooth=t=>t*t*(3-2*t)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const rooms=[
 {z:5.725,name:['Bedroom','卧室'],count:3,look:[2.02,.83,7.94],
  path:[[4.52,5.88],[4.1,5.73],[3.79,5.77],[3.73,6.39],[3.74,7.27]]},
 {z:3.92,name:['Bathroom','浴室'],count:1,look:[2.94,.976,4.31],
  path:[[4.49,5.55],[4.45,4.76],[4.44,4.13],[4.09,3.91],[3.64,3.58],[3.32,3.06]]}
]

// Approach from the open side of the curved divider, then round the
// curtain. The tightest section is between the bed and the window wall.
function route([x,y,z],door,room){
 const points=[[x,z]]
 if(x<6){
  points.push([4.8,3.67],[4.47,3.89])
  if(door.z>5)points.push([4.45,4.65],[4.49,5.43])
  points.push(...door.path.slice(1))
 }
 else {
  if(x>11.9)points.push([11.65,5.94])
  if(x>10.1)points.push([10.13,6.04])
  if(x>8.55)points.push([8.77,6.08])
  if(x<8.55&&z<5.5)points.push([7.48,5.72])
  points.push([6.98,6.12],[5.94,6.19],[5.16,6.14],...door.path)
 }
 const curve=room.walkCurve(points,y)
 const [tx,ty,tz]=door.look
 const stop=curve.getPoint(1)
 const yaw=Math.atan2(tx-stop.x,stop.z-tz)
 const pitch=Math.atan2(ty-y,Math.hypot(tx-stop.x,tz-stop.z))
 return {curve,yaw,pitch,length:curve.getLength(),bedroom:door.z>5}
}

// The counter is behind the curved partition. Approach along the aisle,
// then pass above the low stools, keeping the machine in view.
function coffeePath(room,[x,y,z],stop){
 if(x<4.2||Math.hypot(x-stop[0],z-stop[2])<1.05)return null
 const points=[[x,z]]
 if(x<5.25){
  points.push([4.49,5.82],[4.46,4.77],[4.49,3.92],[4.83,3.65])
 }else{
  if(x>10.3)points.push([10.16,6.04])
  if(x>8.85)points.push([8.79,6.05])
  if(x>8.05||x<7.15)points.push([7.54,5.91])
  points.push([7.44,4.28],[7.08,3.20],[6.53,3.205],[5.91,3.18],[5.58,3.26],[5.32,3.42])
 }
 points.push([stop[0],stop[2]])
 const curve=room.walkCurve(points,y)
 for(let i=0;i<=160;i++){
  const q=curve.getPointAt(i/160)
  if(!room.canWalk(q.x,q.z,true))return null
 }
 return curve
}

export function doorWalk(main,l,reduced,redraw){
 let paths=[],target,trip,frame=0,last=0
 const signs=rooms.map(door=>{
  const el=document.createElement('div')
  el.className='door-sign'
  el.hidden=true
  main.append(el)
  return el
 })
 function translate(){
  signs.forEach((el,i)=>{
   const door=rooms[i]
   el.innerHTML='<span>'+l(...door.name)+'</span><small>'+l(door.count+' project'+(door.count>1?'s':''),door.count+' 件作品')+'</small><i></i>'
  })
 }
 translate()
 function hide(){signs.forEach(el=>el.hidden=true);target=null}
 function reset(eye,room){
  cancelAnimationFrame(frame);frame=0;trip=null;hide()
  paths=eye&&eye[0]>4.15?rooms.map(door=>{
   const path=route(eye,door,room)
   // Validate the actual spline, including the bends between waypoints.
   for(let i=0;i<=160;i++){
    const {x,z}=path.curve.getPointAt(i/160)
    if(!room.canWalk(x,z))return null
   }
   return path
  }):[]
 }
 function layout(room,taken,view){
  hide()
  if(trip||Math.abs(view.p)>.4)return
  // On narrow screens keep the door nearest the centre when badges overlap.
  const candidates=[]
  paths.forEach((path,i)=>{
   if(!path)return
   const pt=room.project([4.19,2.55,rooms[i].z],12)
   if(!pt)return
   const [x,top]=pt
   if(x<57||x>innerWidth-57||top>innerHeight-110)return
   if(top<65){
    const mid=room.project([4.19,1.63,rooms[i].z],12)
    if(!mid||mid[1]<118)return
   }
   const y=Math.max(top,innerWidth<600?174:139)
   if(x>innerWidth-145&&y<225) return
   candidates.push({i,x,y,distance:Math.abs(x-innerWidth/2)})
  })
  candidates.sort((a,b)=>a.distance-b.distance)
  for(const {i,x,y,distance} of candidates){
   if(taken.some(([a,b])=>Math.abs(x-a)<112&&Math.abs(y-28-b)<50))continue
   const el=signs[i]
   el.style.left=x+'px';el.style.top=y+'px';el.hidden=false
   taken.push([x,y-28])
   if(target==null&&distance<Math.min(innerWidth*.145,innerHeight*.16))target=i
  }
  signs.forEach((el,i)=>el.classList.toggle('aim',i===target))
 }
 function hint(){
  if(trip?.focus)return l('Pinch to return','双指捏合，返回原位')
  if(trip)return trip.t===1?l('Pinch in to walk back','双指捏合，原路返回'):l('Spread to walk in · Pinch to step back','双指张开前进 · 捏合后退')
  if(target==null)return ''
  const door=rooms[target]
  return l('Spread two fingers to enter the '+door.name[0].toLowerCase(),'双指张开，走进'+door.name[1])
 }
 function tick(now){
  frame=0
  const dt=clamp((now-last)/1000,0,.08)
  last=now
  if(document.querySelector('dialog[open]'))trip.goal=trip.t
  const diff=trip.goal-trip.t
  // Bound the travel speed even if the trackpad sends one very large delta.
  const speed=clamp(3.05/trip.length,.31,.54)
  trip.t+=clamp(diff*(1-Math.exp(-9*dt)),-dt*speed*1.16,dt*speed)
  if(reduced||Math.abs(diff)<.001)trip.t=trip.goal
  if(trip.t!==trip.goal)frame=requestAnimationFrame(tick)
  else if(!trip.t){
   trip.view.zoom=trip.zoom
   if(trip.focus)Object.assign(trip.view,{a:trip.a,p:trip.p})
   trip=trip.previous??null
  }
  redraw()
 }
 function push(delta,view,focus,eye,room){
  if(focus&&delta>0&&trip?.focus?.id!==focus.id){
   const start=pose(eye,view)
   const curve=focus.id==='cafe'?coffeePath(room,start.eye,focus.stop):null
   // Suspend an unfinished door walk. Reversing the focus restores
   // the exact point and angle where the new gesture began.
   if(trip)trip.goal=trip.t
   trip={focus,start,curve,length:curve?.getLength()||1,previous:trip,view,
    t:0,goal:0,a:view.a,p:view.p,zoom:view.zoom}
   view.zoom=0
   hide()
  }
  if(!delta)return false
  if(!trip){
   if(target==null||delta<0)return false
   trip={...paths[target],view,t:0,goal:0,a:view.a,p:view.p,zoom:view.zoom}
   view.zoom=0
   hide()
  }
  if(view.zoom>0){
   // Use any remaining pinch distance to reverse the walk in one gesture.
   if(delta>=-view.zoom)return false
   delta+=view.zoom
   view.zoom=0
  }
  if(trip.t===1&&delta>0&&trip.goal===1)return false
  trip.goal=clamp(trip.goal+delta*1.94,0,1)
  if(!frame&&trip.goal!==trip.t){last=performance.now();frame=requestAnimationFrame(tick)}
  return true
 }
 function pose(eye,view){
  if(!trip)return {eye,...view}
  const {curve,t,a,p,yaw,pitch}=trip
  if(trip.focus){
   const {start,focus}=trip
   const mix=smooth(t)
   const [x,y,z]=curve?curve.getPointAt(t).toArray():start.eye
   const [tx,ty,tz]=focus.aim
   const aim=Math.atan2(tx-x,z-tz)
   const pitch=Math.atan2(ty-y,Math.hypot(tx-x,tz-z))
   const pan=curve?smooth(Math.min(1,t*3)):mix
   const zoom=curve?.24:Math.min(1.95,start.zoom+1.08)
   return {eye:[x,y,z],a:start.a+wrap(aim-start.a)*pan+(view.a-a),
    p:clamp(start.p+(pitch-start.p)*pan+(view.p-p),-1.33,1.33),
    zoom:start.zoom+(zoom-start.zoom)*mix+view.zoom,wide:(start.wide||0)*(1-mix)}
  }
  const at=curve.getPointAt(t),ahead=curve.getPointAt(Math.min(1,t+.135))
  const end=smooth(clamp((t-.70)/.30,0,1))
  const direction=t===1?yaw:Math.atan2(ahead.x-at.x,at.z-ahead.z)
  // In portrait, centre the bed between the bike and the nightstand.
  const portrait=trip.bedroom?clamp((1.25-innerWidth/innerHeight)*1.6,0,1):0
  const angle=direction+wrap(yaw+portrait*.22-direction)*end
  const blend=smooth(Math.min(1,t/.26))
  return {eye:at.toArray(),bedroom:trip.bedroom,wide:portrait*end,a:view.a+wrap(angle-a)*blend,
    zoom:view.zoom+trip.zoom*(1-blend),p:clamp(view.p+((-.08-p)*blend+(pitch+.08)*end),-1.33,1.33)}
 }
 return {reset,translate,layout,hint,push,pose,get moving(){return !!frame}}
}
