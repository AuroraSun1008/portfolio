import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'

// Tileable multiscale plaster. Fine aggregate and wider trowel marks share a
// single atlas. UV density remains constant as the lengths of walls change.
function limewash(texture){
 return texture(768,768,(ctx,w,h)=>{
  const image=ctx.createImageData(w,h)
  let seed=431
  function random(){seed=seed*16807%2147483647;return seed/2147483647-.5}
  const tone=new Float32Array(w*h)
  for(const [n,gain] of [[4,14],[12,9],[48,7],[192,6]]){
   const atlas=Float32Array.from({length:n*n},random)
   for(let y=0;y<h;y++){
    const v=y*n/h,j=Math.floor(v),j0=j*n,j1=(j+1)%n*n,f=v-j
    for(let x=0;x<w;x++){
     const u=x*n/w,i=Math.floor(u),next=(i+1)%n,a=u-i
     const left=atlas[j0+i]*(1-f)+atlas[j1+i]*f,right=atlas[j0+next]*(1-f)+atlas[j1+next]*f
     tone[y*w+x]+=gain*(left*(1-a)+right*a)
    }
   }
  }
  for(let i=0;i<w*h;i++){
   const v=Math.floor(i/w)/h
   const value=235+tone[i]+random()*17-24*Math.exp(-v*17)-16*Math.exp((v-1)*16)
   image.data[i*4]=image.data[i*4+1]=image.data[i*4+2]=value
   image.data[i*4+3]=255
  }
  ctx.putImageData(image,0,0)
 })
}
const downlights=[
 [1.79,3.6],[3.32,3.6],[2.07,5.69],[3.5,7.26],
 [3.76,1.65],[5.15,1.72],[6.41,4.85],[6.89,6.28],
 [8.45,5.94],[10.26,5.94],[12,5.94],[13.41,4.97]
]
function soffit(texture,outline){
 // Match the existing ceiling ShapeGeometry's (x, -z) coordinates.
 const map=texture(1024,640,g=>{
  g.fillStyle='#efe9e5';g.fillRect(0,0,1024,640)
  g.beginPath()
  for(const [x,z] of outline)g.lineTo(x*64,z*64)
  g.closePath()
  for(const [lineWidth,blur,alpha] of [[16,18,.14],[5,7,.19]]){
   g.lineWidth=lineWidth;g.filter='blur('+blur+'px)'
   g.strokeStyle='rgba(75,45,30,'+alpha+')';g.stroke()
  }
  g.filter='none';g.globalCompositeOperation='screen'
  for(const [x,z] of downlights){
   const glow=g.createRadialGradient(x*64,z*64,2,x*64,z*64,45)
   glow.addColorStop(0,'#ffde99fa');glow.addColorStop(.38,'#ffd29450');glow.addColorStop(1,'#ffc88200')
   g.fillStyle=glow;g.fillRect(x*64-45,z*64-45,90,90)
  }
 })
 map.repeat.set(1/16,1/10);map.offset.y=1
 return map
}
export function envelope({scene,shell,outline,wood,steel,marble,texture,ceiling}){
 const patina=limewash(texture)
 const plaster=new T.MeshStandardMaterial({color:0xfbf2e5,map:patina,bumpMap:patina,bumpScale:.00075,roughness:.91})
 const base=new T.MeshStandardMaterial({color:0xd1bc9f,roughness:.64})
 const bronze=steel.clone()
 bronze.color.set(0xb99b78);bronze.roughness=.42;bronze.metalness=.64
 const edge=new T.MeshStandardMaterial({color:0x604e3f,roughness:.74})
 function part(x,y,z,w,h,d,angle=0){return new T.BoxGeometry(w,h,d).rotateY(angle).translate(x,y,z)}
 function batch(parent,name,pieces,material){
  if(!pieces.length)return
  const obj=new T.Mesh(mergeGeometries(pieces),material)
  obj.name=name;obj.receiveShadow=true
  obj.raycast=()=>{} // Decorative liners never obscure project selection.
  if(parent===ceiling)obj.rotation.x=Math.PI/2
  parent.add(obj)
 }
 const seams=[],edges=[],stone=[]
 for(const wall of shell.children){
  const {x,y,z}=wall.position,{x:w,y:h,z:d}=wall.scale,a=wall.rotation.y
  if(h===.12&&d===.13){wall.material=base;continue}
  if(h!==3.05||d!==.1)continue
  wall.material=plaster
  wall.geometry=wall.geometry.clone()
  const {uv,normal}=wall.geometry.attributes
  for(let i=0;i<uv.count;i++){
   const width=Math.abs(normal.getX(i))>.5?d:w
   uv.setX(i,uv.getX(i)*width/3.05+x*.34+z*.11)
  }
  // A narrow reveal separates plaster and skirting. The second line is the
  // underside of the head trim and follows the actual non-orthogonal plan.
  seams.push(part(x,.125,z,w-.003,.011,.115,a))
  edges.push(part(x,3.001,z,w-.003,.018,.141,a))
  if(w<1.24)continue
  const bays=Math.ceil(w/1.46)
  for(let i=1;i<bays;i++){
   const s=(i/bays-.5)*w
   seams.push(part(x+s*Math.cos(a),1.561,z-s*Math.sin(a),.004,2.858,.106,a))
  }
 }
 batch(shell,'Shadow reveals',seams,edge)
 batch(shell,'Bronze perimeter',edges,bronze)
 // Full-height stone slabs line only the wet side of the walls. Use the
 // existing marble PBR set, including its pore and roughness maps.
 const tile=scene.children.find(o=>o.material?.map?.image?.src?.includes('/marble_01/'))?.material||marble
 const travertine=tile.clone()
 travertine.color.setRGB(1.68,1.88,2.17);travertine.roughness=.79
 travertine.normalScale.setScalar(1.4)
 function lining(x,z,length,angle){
  const slab=part(x+Math.cos(angle)*length/2,1.557,z-Math.sin(angle)*length/2,length,2.84,.013,angle)
  const uv=slab.attributes.uv
  for(let j=0;j<uv.count;j++)uv.setXY(j,(uv.getX(j)*length+x)*.81,uv.getY(j)*2.28+z*.33)
  stone.push(slab)
 }
 lining(1.061,2.71,1.89,-Math.PI/2)
 lining(1.06,2.711,2.96,0)
 lining(1.06,4.6,2.96,0)
 lining(4.02,2.71,.765,-Math.PI/2)
 lining(4.02,4.36,.24,-Math.PI/2)
 batch(shell,'Honed bath stone',stone,travertine)

 // Place the lintels and ceiling hardware in ceiling-local coordinates. Their
 // visibility and reflections then follow the room's own cutaway switch.
 ceiling.material.map=soffit(texture,outline)
 ceiling.material.needsUpdate=true
 const headers=[],jambs=[],bridges=[],baffles=[],lenses=[]
 for(const [start,end] of [[3.48,4.36],[5.25,6.2]]){
  const z=(start+end)/2
  headers.push(part(4.08,-.302,z,.099,.603,end-start))
  bridges.push(part(4.08,-.049,z,.141,.018,end-start-.017))
  jambs.push(part(4.08,-.624,z,.14,.041,end-start+.066))
  for(const side of [start,end])jambs.push(part(4.08,-1.846,side,.14,2.408,.041))
 }
 batch(ceiling,'Cased openings',headers,plaster)
 batch(ceiling,'Head trims',bridges,bronze)
 batch(ceiling,'Walnut returns',jambs,wood)
 const glow=new T.MeshBasicMaterial()
 for(const [x,z] of downlights){
  baffles.push(new T.CylinderGeometry(.067,.066,.012,32).translate(x,-.008,z))
  lenses.push(new T.CircleGeometry(.042,32).rotateX(Math.PI/2).translate(x,-.015,z))
 }
 batch(ceiling,'Recessed collars',baffles,bronze)
 batch(ceiling,'Opal diffusers',lenses,glow)
 return hour=>{
  glow.color.set([0xffefd5,0xffce99,0xffc58b][hour]).multiplyScalar([1.1,2.2,3.3][hour])
 }
}
