import {RGBELoader} from './lib/RGBELoader.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

// Coordinates are in the original camera's 1672 × 941 frame. Y is world up.
const W=1672,H=941,s=.46,c=Math.sqrt(1-s*s)
const V=T.Vector3,pi=Math.PI
const at=(x,v,y=0)=>new V(x-W/2,y,(v-H/2+y*c)/s)
function add(p,obj,x=0,y=0,z=0){p.add(obj);obj.position.set(x,y,z);return obj}
function mesh(p,g,m,...args){
 const obj=add(p,new T.Mesh(g,m.isMaterial||Array.isArray(m)?m:new T.MeshStandardMaterial({color:m})),...args)
 obj.castShadow=true;obj.receiveShadow=true
 return obj
}
function slab(p,m,w,d,h,x,y,z,r=2){
 const a=w/2,b=d/2,q=new T.Shape()
 q.moveTo(-a+r,-b);q.lineTo(a-r,-b);q.quadraticCurveTo(a,-b,a,-b+r);q.lineTo(a,b-r);q.quadraticCurveTo(a,b,a-r,b);q.lineTo(-a+r,b);q.quadraticCurveTo(-a,b,-a,b-r);q.lineTo(-a,-b+r);q.quadraticCurveTo(-a,-b,-a+r,-b)
 const e=Math.min(h*.22,.65,r*.4)
 const g=new T.ExtrudeGeometry(q,{depth:h-e*2,bevelSegments:3,bevelThickness:e,bevelSize:e}).rotateX(-pi/2)
 if(m.map){
  const {position,uv}=g.attributes
  for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/w,.5-position.getZ(i)/d)
 }
 return mesh(p,g,m,x,y-h/2+e,z)
}
function texture(w,h,paint){
 const a=document.createElement('canvas');a.width=w;a.height=h;paint(a.getContext('2d'),w,h)
 const m=new T.CanvasTexture(a);m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m
}
function surface(p,map,w,h,x,y,z){
 const m=new T.MeshBasicMaterial({map})
 return mesh(p,new T.PlaneGeometry(w,h,1,Math.ceil(h/8)).rotateX(-pi/2),m,x,y,z)
}
// Bake the fixed-view environment plate into UVs on the terrace shell.
function architecture(scene,cam,plate){
 const shell=add(scene,new T.Group()),mat=new T.MeshBasicMaterial({map:plate,side:T.DoubleSide})
 // Camera-matched architecture: keep the original finish at the fixed
 // viewpoint, but model the curved rails, woven seat and scalloped valance.
 const floor=-470
 mesh(shell,new T.PlaneGeometry(2400,2200).rotateX(-pi/2),mat,0,floor,-320)
 const pieces=[]
 function tube(points,radius,steps=64){
  const path=new T.CatmullRomCurve3(points.map(([x,v,y])=>at(x,v,y)))
  pieces.push(new T.TubeGeometry(path,steps,radius,12).toNonIndexed())
 }
 function panel(rows){
  const vertices=[]
  for(let j=1;j<rows.length;j++){
   const [a,b]=rows[j-1], [c,d]=rows[j]
   for(const point of [a,b,c,c,b,d])vertices.push(...point.toArray())
  }
  const shape=new T.BufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  shape.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(vertices.length/3*2),2))
  shape.computeVertexNormals();pieces.push(shape)
 }
 for(const x of [42,375,607,949,1232,1625]){
  const top=303+x*.009
  mesh(shell,new T.BoxGeometry(12,286,13),mat,...at(x,top+127,-327).toArray())
 }
 tube([[0,302,-184],[810,309,-184],[1672,317,-184]],5,32)
 tube([[0,453,-443],[814,485,-443],[1672,511,-443]],10,32)
 for(const [x,v,r,h] of [[141,676,58,174],[1484,601,104,246]]){
  const pos=at(x,v,floor)
  mesh(shell,new T.CylinderGeometry(r,r,h,112),mat,pos.x,floor+h/2,pos.z)
  mesh(shell,new T.TorusGeometry(r,2,12,112).rotateX(-pi/2),mat,pos.x,floor+h,pos.z)
 }
 tube([[1466,395,-224],[1480,340,-177],[1524,290,-130],[1546,225,-57],[1535,183,-26],[1567,114,35]],12)
 tube([[1545,223,-57],[1493,168,-7],[1424,140,18],[1367,99,44]],6)
 const near=[[76,357,-156],[97,459,-227],[140,496,-264],[221,507,-268],[260,532,-298],[275,585,-357],[263,636,-425],[233,652,-461],[70,621,-461],[51,605,-437],[48,573,-392],[75,523,-337]]
 const far=[[260,355,-156],[299,447,-227],[340,474,-264],[430,482,-268],[471,514,-298],[478,553,-357],[457,580,-425],[430,590,-461],[268,568,-461],[244,555,-437],[236,534,-392],[249,510,-337]]
 tube(near,6.5);tube(far,6.5)
 const sideA=new T.CatmullRomCurve3([[80,354,-156],[99,440,-235],[129,515,-310],[172,534,-321],[262,559,-321],[276,583,-344]].map(q=>at(...q)))
 const sideB=new T.CatmullRomCurve3([[247,342,-156],[277,411,-235],[304,484,-310],[351,502,-321],[434,513,-321],[451,536,-344]].map(q=>at(...q)))
 function seat(u,v){
  const point=sideA.getPoint(v).lerp(sideB.getPoint(v),u)
  point.y-=Math.sin(pi*u)*7
  return point
 }
 for(let i=0;i<38;i++){
  panel(Array.from({length:65},(_,j)=>[seat(i/38,j/64),seat((i+.8)/38,j/64)]))
 }
 for(let j=0;j<52;j++){
  panel(Array.from({length:39},(_,i)=>[seat(i/38,j/52),seat(i/38,(j+.74)/52)]))
 }
 mesh(shell,mergeGeometries(pieces),mat)
 pieces.forEach(piece=>piece.dispose())
 shell.updateMatrixWorld(true)
 shell.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=o.receiveShadow=false
  const {position,uv}=o.geometry.attributes,v=new V()
  for(let j=0;j<position.count;j++){
   v.fromBufferAttribute(position,j).applyMatrix4(o.matrixWorld).project(cam)
   uv.setXY(j,(v.x+1)/2,(v.y+1)/2)
  }
 })
 // Far buildings and foliage remain on the distant plate.
 scene.background=plate
}
function randomSource(seed){
 return ()=>((seed=seed*16807%2147483647)/2147483647)
}
// Build mineral bands at several scales; pores cut into the same height field.
function stone(){
 const rand=randomSource(547)
 const map=texture(2048,1280,(g,w,h)=>{
  const noise=document.createElement('canvas'),ctx=noise.getContext('2d')
  g.fillStyle='#eac5a5';g.fillRect(0,0,w,h)
  g.save();g.translate(w/2,h/2);g.rotate(-.17)
  for(const [cols,rows,strength] of [[12,12,.18],[15,85,.14],[48,160,.12],[135,380,.1],[590,760,.1],[1600,1200,.11]]){
   noise.width=cols;noise.height=rows
   const a=ctx.createImageData(cols,rows)
   for(let i=0;i<a.data.length;i+=4){
    const v=rand()**2
    a.data.set([255-124*v,237-165*v,212-168*v,255],i)
   }
   ctx.putImageData(a,0,0);g.globalAlpha=strength
   g.drawImage(noise,-1180,-852,2360,1704)
  }
  g.globalAlpha=1
  for(let i=0;i<37000;i++){
   const x=rand()*2360-1180,y=rand()*1704-852,r=.35+rand()**5*4
   if(i%4===0){
    g.fillStyle='#ffefd780';g.fillRect(x-r,y+1,r*2,1)
   }
   g.fillStyle=rand()<.22?'#fffae499':rand()<.12?'#652c1675':'#9248263b'
   g.beginPath();g.ellipse(x,y,r,r*(.16+rand()*.53),rand()*.6-.3,0,pi*2);g.fill()
  }
  g.restore()
 })
 map.wrapS=T.MirroredRepeatWrapping
 return map
}
function desk(scene){
 const center=at(1041,624),grain=stone()
 const profile=[[0,-47],[596,-47],[600,-46.5],[603,-45],[604.5,-42],[605,-39],[605,-9],[604.7,-6],[603,-3],[600,-1],[596,0],[595.99,0],[0,0]]
 const top=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),288).scale(1,1,390/605)
 const {uv,position}=top.attributes
 // Cylindrical projection round the edge, planar on the honed face.
 for(let i=0;i<uv.count;i++){
  const j=i%profile.length
  if(j>=11)uv.setXY(i,.5+position.getX(i)/1210,.5-position.getZ(i)/780)
  else uv.setXY(i,uv.getX(i)*4,.44+position.getY(i)/780)
 }
 const stoneMat=new T.MeshPhysicalMaterial({map:grain,bumpMap:grain,bumpScale:1.4,roughness:.62,clearcoat:.14,clearcoatRoughness:.46})
 mesh(scene,top,stoneMat,center.x,0,center.z).castShadow=false
 const oxblood=new T.MeshPhysicalMaterial({color:0x92272a,roughness:.36,clearcoat:.52,clearcoatRoughness:.24,vertexColors:true})
 const base=new T.CylinderGeometry(144,144,423,384,24)
 const col=[]
 for(let i=0;i<base.attributes.position.count;i++){
  const {position:v}=base.attributes,angle=Math.atan2(v.getX(i),v.getZ(i))
  const radius=1+.006*Math.cos(angle*64)
  v.setX(i,v.getX(i)*radius);v.setZ(i,v.getZ(i)*radius)
  const t=(211.5-v.getY(i))/423,occlusion=.19+.81*(1-Math.exp(-t*7))
  col.push(occlusion,occlusion,occlusion)
 }
 base.computeVertexNormals();base.setAttribute('color',new T.Float32BufferAttribute(col,3))
 for(const x of [676,1370])mesh(scene,base,oxblood,x-836,-258,center.z+92)
}
// Soft near-field occlusion stays at the contact point as an object rises.
function contact(scene,p,w,d,r){
 const pad=30
 const map=texture((w+pad*2)*2,(d+pad*2)*2,(g,a,b)=>{
  g.shadowColor='#391604';g.shadowBlur=22;g.fillStyle='#341405'
  g.beginPath();g.roundRect(pad*2,pad*2,a-4*pad,b-4*pad,r*2);g.fill()
  g.shadowBlur=7;g.fill()
 })
 const o=surface(scene,map,w+pad*2,d+pad*2,p.position.x+2,4.21,p.position.z+3)
 o.rotation.y=p.rotation.y;o.castShadow=false
 Object.assign(o.material,{transparent:true,depthWrite:false})
 return o
}
// Recessed edge and saddle stitching around a single writing surface.
function writingPad(scene){
 const center=at(1041,621)
 const pad=add(scene,new T.Group(),center.x,0,center.z)
 const leather=texture(1840,900,(g,w,h)=>{
  const rand=randomSource(890)
  const wash=g.createLinearGradient(0,0,w,h)
  wash.addColorStop(0,'#99715b');wash.addColorStop(.54,'#855d49');wash.addColorStop(1,'#714b3b')
  g.fillStyle=wash;g.fillRect(0,0,w,h)
  for(let i=0;i<165000;i++){
   g.fillStyle=rand()>.5?'#45281c28':'#fff2d919'
   g.fillRect(rand()*w,rand()*h,rand()*4,rand()*3)
  }
  g.strokeStyle='#573221';g.lineWidth=3;g.beginPath();g.roundRect(9,9,w-18,h-18,45);g.stroke()
  g.strokeStyle='#d9b494aa';g.lineWidth=1.8;g.setLineDash([7,5]);g.beginPath();g.roundRect(16,16,w-32,h-32,38);g.stroke()
 })
 slab(pad,0x422719,920,450,3,0,1.5,0,28)
 slab(pad,new T.MeshStandardMaterial({map:leather,bumpMap:leather,bumpScale:.55,roughness:.78}),920,450,1,0,3.5,0,28)
}

const laptopScale=1.30
function laptop(p){
 const brushed=texture(1024,690,(g,w,h)=>{
  const rand=randomSource(417),grad=g.createLinearGradient(0,h,w,0)
  ;['#fffdfa','#d1c8bf','#eee9df','#c4bfbe','#e7e2dd'].forEach((c,i)=>grad.addColorStop(i/4,c))
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  for(let j=0;j<8000;j++){
   g.fillStyle=rand()<.5?'#fff9eb22':'#79706615';g.fillRect(rand()*w,rand()*h,rand()*60,1)
  }
 })
 const metal=new T.MeshStandardMaterial({map:brushed,metalness:.49,roughness:.29})
 const black=new T.MeshStandardMaterial({color:0x141316,roughness:.49})
 slab(p,metal,259,175,3,0,2,0,9)
 slab(p,0x564c49,258,174,.6,0,3.5,0,9)
 slab(p,metal,260,176,6,0,6.6,0,9)
 slab(p,0x050405,224,90,1,0,10,-26,5)
 const rows=['esc ☼ ☀ ▣ ⌕ ♩ ☾ ◀ ▷ ▶ ◁ ▫ ▷ ⌾','~ 1 2 3 4 5 6 7 8 9 0 - = del','tab Q W E R T Y U I O P [ ] /','caps A S D F G H J K L : " return','shift Z X C V B N M , . ? shift','fn ^ ⌥ ⌘ _ ⌘ ⌥ ← ↕ →']
 const caps=[]
 const legends=texture(1760,696,g=>{
  g.textAlign='center';g.fillStyle='#e3dfd8'
  rows.forEach((row,i)=>{
   let x=0
   const names=row.split(' '),widths=names.map(k=>k==='_'?5.7:k==='shift'?2.15:k.length>1&&i?1.55:1)
   const unit=220/widths.reduce((a,b)=>a+b)
   names.forEach((k,j)=>{
    const w=widths[j]*unit,y=i*14.5+7.25
    const key=slab(p,black,w-2.2,12.3,1.75,x+w/2-110,11.1,y-69.5,1.8)
    key.updateMatrix();caps.push(key.geometry.applyMatrix4(key.matrix));p.remove(key)
    g.font=(k.length>1?19:31)+'px Arial'
    if(k!=='_')g.fillText(k,8*(x+w/2),8*y+10)
    x+=w
   })
  })
 })
 mesh(p,mergeGeometries(caps),black)
 caps.forEach(g=>g.dispose())
 const print=surface(p,legends,220,87,0,12.01,-26)
 print.material.transparent=true;print.material.depthWrite=false;print.castShadow=false
 const grille=texture(48,540,g=>{
  g.fillStyle='#342f2f'
  for(let i=0;i<6;i++)for(let j=0;j<67;j++){g.beginPath();g.arc(i*8+4,j*8+4,2.5,0,pi*2);g.fill()}
 })
 for(const x of [-120,120]){
  const dots=surface(p,grille,8,90,x,9.7,-26)
  dots.material.transparent=true;dots.castShadow=false
 }
 slab(p,black,202,6,5,0,10,-81,2)
 slab(p,0x605652,106,59,.7,0,9.55,53,4)
 slab(p,0xaaa6a2,104,57,.7,0,9.85,53,4)
 slab(p,0x756e69,45,2,3,0,8,87,1)
 for(const z of [-64,-46,-28,51])slab(p,black,1,10,3,-130,6,z,.5)
 const lid=add(p,new T.Group(),0,16,-85);lid.name="hinge";lid.rotation.x=pi
 slab(lid,metal,260,172,4,0,0,-86,8)
 slab(lid,0x131212,259,171,2,0,2.7,-86,8)
 const panel=mesh(lid,new T.PlaneGeometry(249,155.625).rotateX(-pi/2),
  new T.MeshPhysicalMaterial({color:0x060609,roughness:.2,clearcoat:1}),0,3.9,-88)
 panel.castShadow=false
 slab(lid,0x101010,20,5,1,0,4.5,-164,1)
 const mark=texture(256,256,g=>{
  g.fillStyle='#534841';g.font='220px Georgia';g.textAlign='center';g.fillText('✳',128,204)
 })
 const logo=surface(lid,mark,29,29,0,-2.18,-86)
 logo.rotation.x=pi
 logo.material.transparent=true;logo.material.depthWrite=false;logo.castShadow=false
}
function folder(p,displayName){
 slab(p,0x50171b,245,184,6,0,3,0,5)
 const paper=add(p,new T.Group());paper.name='paper'
 slab(paper,0xf6e5cb,223,163,3,0,7,-4,2)
 const heading=texture(1110,810,g=>{
  g.fillStyle='#fff4df';g.fillRect(0,0,1110,810)
  g.fillStyle='#661824';g.font='62px Georgia';g.fillText(displayName,44,90)
  g.font='22px Arial';g.fillText('PRODUCT & INTERACTION DESIGNER',46,140)
  g.fillText('SAVANNAH, GA',875,90);g.fillRect(44,161,1020,2)
  const education=document.querySelector('#education').content
  g.font='italic 48px Georgia';g.fillText(education.querySelector('h2').textContent,44,252)
  education.querySelectorAll('dt').forEach((school,i)=>{
   const y=342+205*i
   g.fillStyle='#33221e';g.font='bold 34px Arial';g.fillText(school.textContent,44,y)
   g.font='31px Arial'
   const description=school.nextElementSibling
   g.fillText(description.firstChild.textContent,44,y+57)
   g.fillText(description.lastChild.textContent,44,y+107)
  })
 })
 surface(paper,heading,222,162,0,8.6,-4)
 const rand=randomSource(723)
 const grain=texture(1470,816,(g,w,h)=>{
  const gradient=g.createLinearGradient(0,0,w,h)
  gradient.addColorStop(0,'#933f48');gradient.addColorStop(1,'#571420')
  g.fillStyle=gradient;g.fillRect(0,0,w,h)
  for(let i=0;i<75000;i++){
   const x=rand()*w,y=rand()*h
   g.fillStyle=rand()<.5?'#33051244':'#ffafa021'
   g.fillRect(x,y,rand()*6+1,rand()*4+1)
  }
  g.strokeStyle='#42111f';g.lineWidth=7;g.beginPath();g.roundRect(16,16,w-32,h-32,21);g.stroke()
  g.strokeStyle='#de957b';g.lineWidth=3;g.setLineDash([14,9])
  g.beginPath();g.roundRect(32,32,w-64,h-64,15);g.stroke()
  g.font='100px Georgia';g.fillStyle='#e4b879';g.fillText('✳',w-170,h-76)
 })
 const leather=new T.MeshPhysicalMaterial({map:grain,bumpMap:grain,bumpScale:1.2,roughness:.56,sheen:.26,sheenColor:0xffac94})
 const flap=add(p,new T.Group(),0,11,92);flap.name='flap'
 slab(flap,leather,245,136,3,0,0,-68,4)
 slab(p,0x591726,12,172,4,-117,9,-1,2)
}
function card(p,zh,displayName){
 slab(p,0x802c1c,165,92,1.8,0,1,0,1)
 const face=texture(990,552,(g,w,h)=>{
  g.fillStyle='#fff1dd';g.fillRect(0,0,w,h);g.fillStyle='#6d1e21'
  g.font=zh?'bold 141px serif':'bold 136px Georgia';g.fillText(displayName,56,320)
  g.font='38px Arial';g.fillText(zh?'产品与交互设计师':'Product & Interaction Designer',59,408)
  g.font='20px Arial';g.fillText('S A V A N N A H ,   G A     /     S C A D',59,477)
  g.fillStyle='#db4d20';g.font='115px serif';g.fillText('✳',820,145)
 })
 surface(p,face,165,92,0,2,0)
}
// A common light-space mask keeps the tree penumbra continuous across materials.
// Camera-facing local coordinates. The rail stays fixed and the canvas
// between its supports breathes slightly in the same breeze as the olive.
function rooftopAir(scene,wind){
 const foreground=add(scene,new T.Group(),0,s*900,c*900)
 foreground.rotation.x=-Math.asin(s)
 const awning=new T.PlaneGeometry(1080,315,120,20)
 const weave=texture(512,512,g=>{
  const rand=randomSource(507)
  g.fillStyle='#dac9b1';g.fillRect(0,0,512,512)
  for(let i=0;i<512;i++){
   g.fillStyle=i%2?'#fff2d83a':'#73451f23'
   g.fillRect(i,0,1,512);g.fillRect(0,i,512,1)
  }
  for(let i=0;i<14000;i++){
   g.fillStyle=rand()<.5?'#ffefd941':'#71432132'
   g.fillRect(rand()*512,rand()*512,1,rand()*7)
  }
 })
 weave.wrapS=weave.wrapT=T.RepeatWrapping
 weave.repeat.set(2.6,.8)
 const fabric=new T.MeshBasicMaterial({map:weave,vertexColors:true,side:T.DoubleSide})
 const cover=add(foreground,new T.Mesh(awning,fabric))
 const pos=awning.attributes.position,colors=[]
 for(let i=0;i<pos.count;i++){
  const u=awning.attributes.uv.getX(i),v=awning.attributes.uv.getY(i)
  const x=46+1080*u,y=282-.26*x-315*v
  pos.setXYZ(i,x-836,470.5-y,50*v)
  const fold=Math.sin(12*u-3*v), seam=Math.pow(Math.abs(Math.cos((u-.16*v)*pi*4)),90)
  const value=.69+.19*u-.27*v+.041*fold-.08*seam-.21*Math.exp(-v*19)
  colors.push(value*1.12,value,value*.86)
 }
 awning.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const rest=pos.array.slice()
 // Champagne bronze fascia with a narrow reflected lower lip.
 const trim=texture(16,128,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h)
  ;['#4b3023','#aa8665','#e1bf94','#ac8565','#72543e','#503928','#30241c','#cfa67b','#4c3427'].forEach((col,j)=>grad.addColorStop(j/8,col))
  g.fillStyle=grad;g.fillRect(0,0,w,h)
 })
 const bar=new T.BoxGeometry(1080,12,10),p=bar.attributes.position
 for(let j=0;j<p.count;j++){
  const x=p.getX(j)+586
  p.setXYZ(j,x-836,470.5-283+.26*x+p.getY(j),p.getZ(j)+4)
 }
 add(foreground,new T.Mesh(bar,new T.MeshBasicMaterial({map:trim})))
 const rand=randomSource(327)
 const sprays=[[1398,177,1220,163],[1360,151,1240,114],[1434,191,1321,225],[1358,105,1225,64],[1398,147,1294,45],[1504,154,1469,44],[1583,170,1615,67]]
 const stemMat=new T.MeshStandardMaterial({color:0x674029,roughness:.85})
 const leaf=new T.SphereGeometry(1,12,6)
 const leafMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.52})
 const branches=sprays.map(([x,y,tx,ty],j)=>{
  const group=add(foreground,new T.Group(),x-836,470.5-y,12)
  const dx=tx-x,dy=y-ty
  const path=new T.QuadraticBezierCurve3(new V(),new V(dx*.5,dy*.5-9,2),new V(dx,dy,4))
  add(group,new T.Mesh(new T.TubeGeometry(path,20,.87,6),stemMat))
  const leaves=add(group,new T.InstancedMesh(leaf,leafMat,15)),pose=new T.Object3D()
  const blades=Array.from({length:15},(_,k)=>{
   const a=Math.atan2(dy,dx)+(k%2?1:-1)*(.4+rand()*.79)
   const len=7+rand()*6
   leaves.setColorAt(k,new T.Color([0x514833,0x776844,0x433b26,0x655833][k%4]))
   return {a,len,point:path.getPoint(.13+k*.061),tilt:rand()*2}
  })
  return (t,gust)=>{
   group.rotation.z=.036*gust+.012*Math.sin(t*2.5+j)
   blades.forEach(({a,len,point,tilt},i)=>{
    const angle=a+.12*Math.sin(2.35*t+i*4+j)+.09*gust
    pose.position.copy(point);pose.position.x+=Math.cos(angle)*len;pose.position.y+=Math.sin(angle)*len
    pose.rotation.set(tilt+.36*Math.sin(3*t+i),0,angle,'ZXY')
    pose.scale.set(len,3.6,.78);pose.updateMatrix();leaves.setMatrixAt(i,pose.matrix)
   })
   leaves.instanceMatrix.needsUpdate=true
  }
 })
 return t=>{
  const gust=.72*Math.sin(.94*t)+.31*Math.sin(1.91*t+.7)+.16*Math.sin(3.5*t)
  branches.forEach((sway,i)=>sway(t, gust+.22*Math.sin(t*1.4+i)))
  wind.value.set(.028*gust,.014*Math.sin(t*1.24))
  for(let i=0;i<pos.count;i++){
   const u=awning.attributes.uv.getX(i),v=awning.attributes.uv.getY(i)
   const bow=Math.sin(v*pi)*Math.sin(u*pi)*Math.sin(t*1.4-9*u)
   pos.setY(i,rest[3*i+1]+bow*2.6)
   pos.setZ(i,rest[3*i+2]+bow*6)
  }
  pos.needsUpdate=true
 }
}

function terraceLight(scene,wind){
 const rand=randomSource(813)
 const mask=texture(1024,768,(g,w,h)=>{
  g.fillStyle='#fff';g.fillRect(0,0,w,h)
  const wash=g.createLinearGradient(740,0,1040,230)
  wash.addColorStop(0,'#fff');wash.addColorStop(1,'#d4d4d4')
  g.fillStyle=wash;g.fillRect(0,0,w,h)
  // Two soft footprints from the crown and the edge of the canopy.
  for(const [x,y,dx,dy] of [[1040,220,-275,-245],[1080,295,-180,200],[1020,104,-230,100],[-32,555,160,150]]){
   for(let i=0;i<85;i++){
    const t=rand(),a=Math.atan2(dy,dx)+(rand()-.5)*2.8
    g.beginPath();g.ellipse(x+t*dx+rand()*110-55,y+t*dy+rand()*90-45,9+12*rand(),4+rand()*4,a,0,2*pi)
    g.fillStyle='rgba(20,20,20,.14)';g.fill()
   }
  }
  // Mip levels below soften the leaf outlines in projection.
 })
 mask.colorSpace=T.NoColorSpace
 const seen=new Set()
 scene.traverse(o=>{
  const m=o.material
  if(!m?.isMeshStandardMaterial||seen.has(m))return
  seen.add(m)
  m.onBeforeCompile=shader=>{
   shader.uniforms.canopy={value:mask}
   shader.uniforms.wind=wind
   shader.vertexShader='varying vec2 sunUV;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vec3 point=(modelMatrix*vec4(transformed,1.)).xyz;
    sunUV=vec2((point.x+400.+point.y*.516)/1210.,1.-(point.z+56.+point.y*.347)/780.);
    #include <project_vertex>`)
   shader.fragmentShader='varying vec2 sunUV; uniform sampler2D canopy; uniform vec2 wind;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float sun=textureLod(canopy,sunUV+wind,2.8).r;
    outgoingLight*=mix(vec3(.42,.51,.66),vec3(1.07,1.025,1.),sun);
    #include <opaque_fragment>`)
  }
 })
}

export function mount(table,zh,photos,displayName){
 const r=new T.WebGLRenderer({alpha:true,antialias:true})
 r.domElement.setAttribute('aria-hidden','true')
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-836,836,470.5,-470.5,1,7500)
 camera.position.set(0,s*3400,c*3400);camera.lookAt(0,0,0);camera.updateMatrixWorld()
 const loader=new T.TextureLoader()
 let scheduled=false,prev=0,hover=-1,chosen=-1
 function request(){if(!scheduled){scheduled=true;requestAnimationFrame(draw)}}
 const plate=loader.load('apartment/skydeck.png',request);plate.colorSpace=T.SRGBColorSpace
 const scenery=new T.Scene()
 architecture(scenery,camera,plate)
 scenery.add(new T.HemisphereLight(0xfffaff,0xffddd1,1.35))
 // A single off-axis lens for the stone, pad and every object. The skyline
 // keeps its original calibration. The focus point stays on the pad.
 const focus=at(1041,621),distance=1710
 const lens=new T.PerspectiveCamera(2*Math.atan(H/(2*distance))*180/pi,W/H,10,6000)
 lens.position.copy(focus).add(new V(0,s,c).multiplyScalar(distance))
 lens.lookAt(focus);lens.setViewOffset(W,H,W/2-1041,H/2-621,W,H)
 lens.updateMatrixWorld()
 r.autoClear=false
 const light=new T.DirectionalLight(0xffebdc,2.05)
 light.position.set(-490,950,-330);light.castShadow=true;light.shadow.mapSize.set(2048,2048)
 Object.assign(light.shadow.camera,{left:-950,right:950,top:950,bottom:-950,near:10,far:2500})
 light.shadow.bias=-.00012;light.shadow.normalBias=.45;light.shadow.radius=5
 const sun=light.clone();sun.castShadow=false;scenery.add(sun)
 scene.add(light,new T.HemisphereLight(0xfffaff,0xffddd1,1.35))
 if(r.extensions.has('EXT_color_buffer_float')){
  new RGBELoader().load('apartment/studio/salon.hdr?studio=6',hdr=>{
   hdr.mapping=T.EquirectangularReflectionMapping
   scene.environment=hdr;scene.environmentIntensity=.48
   request()
  })
 }
 desk(scene)
 writingPad(scene)
 const makePhotos=p=>[1,4,7].forEach((n,j)=>{
  let f=add(p,new T.Group(),(j-1)*52,1.3+j*2,Math.abs(1-j)*4)
  f.rotation.y=(1-j)*.09
  slab(f,0xfff9ee,104,137,1.45,0,0,0,1)
  let map=loader.load(photos[n].querySelector('img').src,request);map.colorSpace=T.SRGBColorSpace
  surface(f,map,93,102,0,1,-11)
 })
 const parts=[
  [724,668,0,p=>card(p,zh,displayName),185],
  [1041,620,0,p=>{const body=add(p,new T.Group());body.scale.setScalar(laptopScale);laptop(body)},380],
  [724,576,0,makePhotos,225],
  [1358,620,0,p=>{const file=add(p,new T.Group());file.scale.setScalar(.91);folder(file,displayName)},249],

 ].map(([x,v,angle,build,w],index)=>{
  const p=add(scene,new T.Group());p.position.copy(at(x,v,4));p.rotation.y=angle;build(p)
  const halo=mesh(scene,new T.PlaneGeometry(w*1.65,w*1.35).rotateX(-pi/2),
   new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{lift:{value:0}},
    vertexShader:`varying vec2 v;void main(){
     v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 v;uniform float lift;void main(){
     float t=1.-smoothstep(.10,.5,length(v-.5));
     gl_FragColor=vec4(1.,.91,.73,t*lift);
    }`
   }),p.position.x,5,p.position.z)
  halo.castShadow=false
  const footprint=[[164,91,2],[334,225,12],[201,127,22],[220,165,5]][index]
  return {p,halo,shade:contact(scene,p,...footprint),lift:0}
 })
 // Anchor labels and hit areas to the actual silhouettes, including
 // the perspective shift of the objects at either end of the desk.
 const bounds=parts.map(({p})=>{
  const box=new T.Box3().setFromObject(p,true).applyMatrix4(lens.projectionMatrix.clone().multiply(lens.matrixWorldInverse))
  return [(box.min.x+1)*W/2,(1-box.max.y)*H/2,(box.max.x+1)*W/2,(1-box.min.y)*H/2]
 })
 const wind={value:new T.Vector2()}
 terraceLight(scene,wind)
 const breeze=rooftopAir(scenery,wind)
 r.shadowMap.autoUpdate=false
 r.shadowMap.needsUpdate=true
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 let elapsed=0,timer
 reduced.addEventListener('change',request)
 document.addEventListener('visibilitychange',request)
 function draw(now){
  clearTimeout(timer)
  const running=!reduced.matches&&!document.hidden&&chosen<0
  if(running)elapsed+=Math.min(100,now-prev)*.001
  breeze(reduced.matches?0:elapsed)
  scheduled=false
  const gain=reduced.matches?1:1-Math.exp(-Math.min(40,now-prev)/78)
  prev=now
  parts.forEach((o,i)=>{
   o.halo.visible=o.shade.visible=chosen!==i
   if(o.p.parent!==scene)return
   const target=hover===i&&chosen<0?1:0
   if(o.lift!==target)r.shadowMap.needsUpdate=true
   o.lift+=(target-o.lift)*gain
   if(Math.abs(target-o.lift)>.005)request();else o.lift=target
   o.shade.material.opacity=(i===2?.25:.54)*(1-o.lift*.92)
   o.p.visible=chosen!==i
   o.p.position.y=4+o.lift*32
   o.p.scale.setScalar(1+.065*o.lift)
   o.halo.material.uniforms.lift.value=o.lift*.68
  })
  r.clear()
  r.render(scenery,camera)
  r.clearDepth()
  r.render(scene,lens)
  table.classList.add("ready")
  if(running&&!scheduled)timer=setTimeout(request,32)
 }
 table.append(r.domElement)
 new ResizeObserver(()=>{
  r.setPixelRatio(Math.min(devicePixelRatio,2,3400/table.clientWidth))
  r.setSize(table.clientWidth,table.clientHeight,false);request()
 }).observe(table)
 // Animate the actual tabletop geometry in the top layer. At the end the
 // display or paper occupies the same rectangle as its interactive text.
 let closeup
 function reveal(i,dialog,detail,reverse){
  const computer=i===1
  if(!closeup){
   const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
   renderer.domElement.className='object-flight'
   closeup=renderer
  }
  const renderer=closeup,canvas=renderer.domElement
  const width=dialog.clientWidth,height=dialog.clientHeight
  const frame=table.getBoundingClientRect()
  const rect=detail.querySelector(computer?'.display':'.sheet').getBoundingClientRect()
  const world=new T.Scene(),cam=lens.clone(),model=parts[i].p.children[0].clone()
  model.scale.setScalar(1)
  world.environment=scene.environment;world.environmentIntensity=.48
  world.add(model,light.clone(),new T.HemisphereLight(0xfffaff,0xffddd1,1.35))
  const hinge=model.getObjectByName(computer?'hinge':'flap')
  const paper=model.getObjectByName('paper')
  const origin=parts[i].p.position.clone()
  const initial=parts[i].p.scale.x*parts[i].p.children[0].scale.x
  const targetWidth=rect.width/(computer?260:223)
  const start=origin.clone().project(lens)
  const x0=frame.left+frame.width*(1+start.x)/2,y0=frame.top+frame.height*(1-start.y)/2
  const x1=rect.left+rect.width/2,y1=rect.top+rect.height/2
  const initialDistance=origin.clone().applyMatrix4(lens.matrixWorldInverse).z/-initial
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,2100/width))
  renderer.setSize(width,height,false)
  dialog.append(canvas)
  const mix=T.MathUtils.lerp,step=T.MathUtils.smoothstep
  const duration=reverse?790:1350
  let id,started
  function paint(t){
   const travel=step(t,0,.42),open=step(t,.40,.83),extract=step(t,.56,.92)
   const seal=step(t,.82,1)
   const angle=computer?Math.asin(s)*(1-step(t,.52,.91)):mix(Math.asin(s),pi/2,travel)
   const zoom=mix(.8,1,open)*targetWidth
   const sx=mix(frame.width/W*distance/initialDistance,zoom,travel)
   const sy=mix(frame.height/H*distance/initialDistance,zoom,travel)
   const d=mix(initialDistance,computer?1750:1450,travel)
   const x=mix(x0,x1,travel),y=mix(y0,y1,travel)
   if(computer){
    hinge.rotation.x=pi-open*pi/2
    hinge.position.y=16-7*open
    model.position.set(0,-95*open,85*open)
   }else{
    hinge.rotation.x=2.87*open
    model.position.z=36*extract
    paper.position.z=-32*extract-19*Math.sin(pi*extract)
    paper.position.y=13*extract
   }
   cam.fov=2*Math.atan(height/(2*d*sy))*180/pi
   cam.setViewOffset(width,height,width/2-x,height/2-y,width,height)
   cam.aspect=width/height*sy/sx;cam.updateProjectionMatrix()
   cam.position.set(0,d*Math.sin(angle),d*Math.cos(angle));cam.lookAt(0,0,0)
   renderer.render(world,cam)
   canvas.style.opacity=1-seal
   detail.style.opacity=seal
   detail.style.pointerEvents=seal<.9?'none':''
  }
  let finish
  const finished=new Promise(resolve=>finish=resolve)
  function done(){
   cancelAnimationFrame(id);canvas.remove()
   detail.style.opacity=reverse?'0':'';detail.style.pointerEvents=''
   finish()
  }
  function tick(now){
   started??=now
   const time=Math.min(1,(now-started)/duration)
   paint(reverse?1-time:time)
   if(time<1)id=requestAnimationFrame(tick)
   else done()
  }
  paint(reverse?1:0)
  id=requestAnimationFrame(tick)
  return {finished,cancel:done,get inFlight(){return canvas.isConnected}}
 }
 function select(i){
  r.shadowMap.needsUpdate=true
  chosen=i;hover=-1;request()
 }
 return {bounds,reveal,select,hover(i){hover=i;request()}}
}
