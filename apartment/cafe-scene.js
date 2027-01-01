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
function randomSource(seed){
 return ()=>((seed=seed*16807%2147483647)/2147483647)
}
// Build mineral bands at several scales; pores cut into the same height field.
function stone(){
 const rand=randomSource(547)
 const map=texture(2048,1280,(g,w,h)=>{
  const noise=document.createElement('canvas'),ctx=noise.getContext('2d')
  g.fillStyle='#ead0af';g.fillRect(0,0,w,h)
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
// A single bar runs past both edges. The leather mat and its objects keep
// their original shared lens, so the clickable areas follow the real geometry.
function counter(scene){
 const z=at(1041,621).z
 const grain=stone()
 const stoneMat=new T.MeshPhysicalMaterial({color:0xf6ecdc,map:grain,bumpMap:grain,bumpScale:1.05,roughness:.58,clearcoat:.12})
 const cap=slab(scene,stoneMat,2640,642,34,0,-17,z,8)
 cap.castShadow=false
 // Continue the grain down the bevel and the front edge.
 const {position,uv}=cap.geometry.attributes
 for(let i=0;i<uv.count;i++){
  const drop=position.getY(i)-33.35
  uv.setY(i,uv.getY(i)+drop/642)
 }
 const brass=new T.MeshStandardMaterial({color:0xbd874f,metalness:.8,roughness:.35})
 mesh(scene,new T.BoxGeometry(2630,6,639),brass,0,-37,z)
 const strip=new T.CylinderGeometry(11,11,440,12).toNonIndexed()
 const bars=[]
 for(let x=-1100;x<=1100;x+=20)bars.push(strip.clone().translate(x,-260,z+270))
 const walnut=new T.MeshStandardMaterial({color:0x6d3822,roughness:.42})
 mesh(scene,mergeGeometries(bars),walnut)
 mesh(scene,new T.BoxGeometry(2400,440,35),0x24160e,0,-260,z+249)
 bars.forEach(g=>g.dispose())
 // A glazed demitasse with a saucer, loop handle and small café crema.
 const cup=add(scene,new T.Group(),...at(412,614).toArray())
 const glaze=new T.MeshPhysicalMaterial({color:0xfff1d5,roughness:.26,clearcoat:.7,side:T.DoubleSide})
 const turned=(profile,mat)=>mesh(cup,new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),96),mat)
 turned([[0,0],[41,0],[60,4],[77,11],[78,13],[76,14],[58,9],[32,5],[0,5]],glaze)
 turned([[0,5],[22,5],[23,9],[31,15],[37,24],[41,35],[43,49],[43,58],[42,60],[40,60],[39,58],[38,40],[0,30]],glaze)
 const handle=new T.CatmullRomCurve3([[38,49],[54,53],[63,48],[61,36],[49,26],[36,24]].map(([x,y])=>new V(x,y,0)))
 mesh(cup,new T.TubeGeometry(handle,46,4.5,12),glaze)
 cup.rotation.y=3.45
 const coffee=texture(256,256,g=>{
  const rand=randomSource(10)
  const grad=g.createRadialGradient(116,141,10,128,128,128)
  ;['#8f4015','#6a2b10','#73331a','#9e4815','#bd6a2e','#d89b5c'].forEach((col,i)=>grad.addColorStop(i/5,col))
  g.fillStyle=grad;g.fillRect(0,0,256,256)
  for(let i=0;i<1800;i++){
   const t=rand()*2*pi,r=124-rand()**3*110
   g.fillStyle=i%2?'#ffe2ad66':'#51200866'
   g.beginPath();g.arc(128+r*Math.cos(t),128+r*Math.sin(t),.4+rand()**3*2,0,2*pi);g.fill()
  }
 })
 mesh(cup,new T.CircleGeometry(39.3,96).rotateX(-pi/2),new T.MeshStandardMaterial({map:coffee,roughness:.31}),0,52,0)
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
function canopyLight(scene,wind){
 const rand=randomSource(813)
 const mask=texture(1024,768,(g,w,h)=>{
  g.fillStyle='#fff';g.fillRect(0,0,w,h)
  const wash=g.createLinearGradient(570,0,940,230)
  wash.addColorStop(0,'#fff');wash.addColorStop(1,'#d4d4d4')
  g.fillStyle=wash;g.fillRect(0,0,w,h)
  // Light coming through the gap between storefront and awning.
  const shade=g.createLinearGradient(0,0,290,550)
  shade.addColorStop(0,'#463626aa');shade.addColorStop(.21,'#524535aa')
  shade.addColorStop(.245,'#49362500');shade.addColorStop(.67,'#5b554800')
  shade.addColorStop(.72,'#4e443a7b');shade.addColorStop(1,'#3d382f77')
  g.fillStyle=shade;g.fillRect(0,0,w,h)
  // Two soft footprints from the crown and the edge of the canopy.
  for(const [x,y,dx,dy] of [[1000,220,-275,-245],[1030,295,-180,200],[830,35,-230,100],[18,555,160,150],[-4,90,190,245]]){
   for(let i=0;i<85;i++){
    const t=rand(),a=Math.atan2(dy,dx)+(rand()-.5)*2.8
    g.beginPath();g.ellipse(x+t*dx+rand()*110-55,y+t*dy+rand()*90-45,9+12*rand(),4+rand()*4,a,0,2*pi)
    g.fillStyle='rgba(20,20,20,.24)';g.fill()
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
 const scene=new T.Scene()
 const loader=new T.TextureLoader()
 let scheduled=false,prev=0,hover=-1,chosen=-1
 function request(){if(!scheduled){scheduled=true;requestAnimationFrame(draw)}}
 // The street image stays behind the transparent renderer.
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
 scene.add(light,new T.HemisphereLight(0xfffaff,0xffddd1,1.35))
 if(r.extensions.has('EXT_color_buffer_float')){
  new RGBELoader().load('apartment/studio/salon.hdr?studio=6',hdr=>{
   hdr.mapping=T.EquirectangularReflectionMapping
   scene.environment=hdr;scene.environmentIntensity=.48
   request()
  })
 }
 counter(scene)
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
 canopyLight(scene,wind)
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
  const t=reduced.matches?0:elapsed
  wind.value.set(.019*Math.sin(.94*t)+.009*Math.sin(1.91*t+.7),.014*Math.sin(t*1.24))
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
