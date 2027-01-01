import * as T from './assets/sway/live/vendor/three/three.module.min.js'
const ink=0x645f56
const renderer=new T.WebGLRenderer({canvas:document.querySelector('.expo canvas'),alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
const scene=new T.Scene(),cam=new T.OrthographicCamera(-8,8,5,-5,.1,100)
cam.position.set(0,7,14);cam.lookAt(0,1,0)
const room=new T.Group()
scene.add(room)
const parts=[]
function beam(x,y,z,w,h,d,stage=0){
 const g=new T.EdgesGeometry(new T.BoxGeometry(w,h,d))
 const lines=new T.LineSegments(g,new T.LineBasicMaterial({color:ink,transparent:true,opacity:.32}))
 lines.position.set(x,y,z);room.add(lines);parts.push([lines,stage])
}
for(let i=0;i<15;i++)beam(-7+i,0,0,.997,.08,8,0)
for(let j=-1;j<=1;j+=2){
 for(let k=0;k<5;k++)beam(j*7.45,2,-4+2*k,.09,4,.09,.35+k*.12)
 for(let y of [.12,3.2,4])beam(j*7.45,y,0,.12,.1,8,.65)
}
for(let i=0;i<11;i++)beam(-7.45+i*1.49,2,-4,.08,4,.08,.4)
beam(0,4,-4,15,.1,.1,.6)
beam(-5.6,.46,-.75,2.75,.78,2,1.1)
beam(-5.6,1.1,-1.6,2.75,.72,.36,1.3)
for(let j=0;j<3;j++)beam(-6.5+j*.9,.9,-.53,.88,.18,1.51,1.2)
for(let j of [-1,1])beam(-5.6+j*1.4,.8,-.75,.22,.65,2,1.3)
// Botanical drafting lines. Every leaf shares its stem, midrib and vein endpoints.
const plant=new T.Group()
room.add(plant)
plant.position.set(5.98,.06,.85)
function stroke(points,opacity=.72){
 const geometry=new T.BufferGeometry().setFromPoints(points)
 plant.add(new T.Line(geometry,new T.LineBasicMaterial({color:ink,transparent:true,opacity})))
}
const v=(...a)=>new T.Vector3(...a)
const samples=(f,n=36)=>Array.from({length:n+1},(_,i)=>f(i/n))
for(const [r,h] of [[.49,.88],[.49,.81],[.445,.88],[.39,.04]]){
 stroke(samples(t=>v(r*Math.cos(t*2*Math.PI),h,r*Math.sin(t*2*Math.PI)),64))
}
for(let i=0;i<20;i++){
 const a=i*Math.PI/10
 stroke([v(.49*Math.cos(a),.81,.49*Math.sin(a)),v(.39*Math.cos(a),.04,.39*Math.sin(a))],i%10?.22:.82)
}
for(const [x,y,z,dx,dy,dz,width] of [
 [-.14,2.38,-.1,-.94,.38,-.18,.22],[.11,2.49,.02,.27,1.37,-.22,.31],
 [.33,2.18,-.1,.95,.89,.06,.27],[-.34,1.93,.2,-.85,.06,.4,.23],
 [.32,1.74,.1,1,.24,.36,.25],[-.05,1.96,.24,-.44,1.25,.28,.25],
 [.08,1.51,.25,.64,.46,.83,.24],[-.21,1.47,.25,-.65,.07,.65,.2]]){
 const root=v(x,y,z),tip=v(x+dx,y+dy,z+dz)
 const stem=new T.QuadraticBezierCurve3(v(x*.32,.82,z*.4),v(x*.28,y-.44,z),root)
 stroke(stem.getPoints(22))
 const mid=new T.QuadraticBezierCurve3(root,root.clone().lerp(tip,.49).add(v(0,.46,.18)),tip)
 stroke(mid.getPoints(36))
 const normal=v(-dy,dx,0).normalize()
 for(const side of [-1,1]){
  const edge=t=>mid.getPoint(t).addScaledVector(normal,side*width*Math.sin(Math.PI*t)**.76)
  stroke(samples(edge))
  for(let i=1;i<8;i++)stroke([mid.getPoint(i/10),edge(i/10+.15)],.34)
 }
}
let width=0,height=0
export function renderRoom(t){

 if(width!==innerWidth||height!==innerHeight){
 width=innerWidth;height=innerHeight;renderer.setSize(width,height)
 cam.top=8.4*height/width;cam.bottom=-cam.top;cam.left=-8.4;cam.right=8.4;cam.updateProjectionMatrix()
 }
 if(width<=850)return
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)t=3
 room.rotation.y=-.13+t*.075
 for(const [m,k] of parts){
   const u=T.MathUtils.clamp((t+.88-k)*1.6,0,1)
   m.geometry.setDrawRange(0,Math.floor(u*12)*2)
 }
 plant.scale.setScalar(.77+.23*Math.min(1,t/2))
 plant.position.y=.06+Math.max(0,1.6-t)*.37
 renderer.render(scene,cam)
}
