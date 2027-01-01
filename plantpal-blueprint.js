import * as T from './assets/sway/live/vendor/three/three.module.min.js'
import {GLTFLoader} from './apartment/lib/GLTFLoader.js'
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
const scene=new T.Scene(),cam=new T.OrthographicCamera(-8,8,5,-5,.1,100)
cam.position.set(0,7,14);cam.lookAt(0,1,0)
const room=new T.Group()
scene.add(room)
const parts=[]
function beam(x,y,z,w,h,d,stage=0){
 const g=new T.EdgesGeometry(new T.BoxGeometry(w,h,d))
 const lines=new T.LineSegments(g,new T.LineBasicMaterial({color:0xaccbea,transparent:true,opacity:.32}))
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
const plant=new T.Group();room.add(plant);plant.position.set(5.74,.06,1.7)
scene.add(new T.HemisphereLight(0xfff8ed,0x9baaaf,2))
const sun=new T.DirectionalLight(0xffedd0,2.4);sun.position.set(4,7,4);scene.add(sun)
let width=0,height=0
window.renderRoom=t=>{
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
 plant.traverse(m=>{
   if(!m.isMesh)return
   m.material=t<1.65 ? m.userData.blueprint : m.userData.surface
   m.material.opacity=t<1.65 ? .18 : Math.min(1,.35+(t-1.65)*1.6)
 })
 renderer.render(scene,cam)
}
draw()
if(innerWidth>850)new GLTFLoader().load('apartment/models/plantpal.glb',({scene:model})=>{
 const box=new T.Box3().setFromObject(model),v=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
 const s=3.6/Math.max(size.x,size.y,size.z)
 model.scale.multiplyScalar(s);model.position.set(-v.x*s,-box.min.y*s,-v.z*s)
 model.traverse(o=>{if(o.isMesh){
  o.material.transparent=true
  o.userData.surface=o.material
  o.userData.blueprint=new T.MeshBasicMaterial({color:0x9cc5fc,wireframe:true,transparent:true})
 }})
 plant.add(model);draw()
})
