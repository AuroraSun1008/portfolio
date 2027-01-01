import {nightstandDock} from './nightstand.js?studio=11'
import {windowGarden} from './window-garden.js?studio=11'
import {ascent,landing} from './ascent.js?studio=13'
import {editions,lamps as opalLights} from './books.js'
import {decks} from './decks.js'
import {basin,apothecary} from './basin.js'
import {patches} from './contact.js?studio=11'
import {loadProbes,reflectDaylight} from './probes.js?studio=6'
import {salon} from './salon.js'
import {applyIndirect,irradiance} from './indirect.js?studio=6'
import {penumbra} from './daylight.js'
import {wardrobe} from './wardrobe.js'
import {bedding,bedsideLamp} from './bedding.js'
import {kitchen} from './kitchen.js'
import {espressoIsland} from './island.js'
import {tulipTable,florals} from './dining.js'
import {nightTable,scent} from './bedside.js'
import {windows,terrace} from './glass.js'
import {Reflector} from './lib/Reflector.js'
import {envelope} from './volume.js'
import {studio} from './studio.js'
import {finish} from './finish.js?studio=49'
import {studioProps} from './details.js'
import {atelier} from './couture.js?studio=6'
import {installWater} from './water.js'
import {refineSurfaces} from './surfaces.js?studio=6'
import {furniture,bevel} from './furniture.js?studio=6'
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
export async function apartment(canvas){
 // Between expensive builds give the browser time to composite the
 // street canvas and process input, including Skip.
 const yieldFrame=()=>new Promise(resolve=>setTimeout(resolve,0))
penumbra()
const furnishing=Promise.all([furniture(),studio(),irradiance()])
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,1,.035,160)
const [painting,player,[models,{maps,place},visibility],{present,reference,motion},hdrProbes,[city,night]]=await Promise.all([
 new T.TextureLoader().loadAsync(new URL('cinema/kandinsky-1925.jpg',import.meta.url).href).catch(()=>null),
 new T.TextureLoader().loadAsync(new URL('../assets/nightshift-ui-clean/audio-player.png',import.meta.url).href),
 furnishing,finish(renderer,scene),loadProbes(renderer),
 Promise.all(['sky.png','cinema/night.jpg'].map(name=>new T.TextureLoader().loadAsync(new URL(name,import.meta.url).href)))
])
const moved=new Set()
const contactFrames=Object.keys(patches).map(()=>new T.Vector4())
function updateSupport(){
 Object.entries(patches).forEach(([id,span],i)=>{
  const m=items.get(id)
  contactFrames[i].set(...m.position.toArray(),1/(span*m.scale.x))
 })
}
let hour=0,manualFocus=null,apertureOn=false
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
function frame(camera,key,amount,focus,fstop,highlight){
 mirror.visible=camera===cam && canSeeBath()
 setWindows(camera===cam && !tower.visible && ceiling.visible,hour)
 updateWater(reduce?0:performance.now()*.001,hour)
 present(camera,key,moved.size||hour!==0?0:amount,manualFocus??focus,apertureOn?fstop:0,hour,contactFrames,highlight)
}
const PI=Math.PI,sin=Math.sin,cos=Math.cos,V=(...a)=>new T.Vector3(...a)
let seed=42
function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
const materials=new Map()
function material(color){
 if(color.isMaterial)return color
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.72}))
 return materials.get(color)
}
// Each project has its own floor/contact pivot. Meshes use local coordinates after registration.
const items=new Map()
function item(id,x,y,z,build){
 const root=new T.Group(),start=scene.children.length
 root.name=id;root.position.set(x,y,z)
 build()
 for(const child of scene.children.slice(start)){
  child.position.sub(root.position);root.add(child)
 }
 root.userData.origin=root.position.clone()
 scene.add(root);items.set(id,root)
}
function transform(id,x,z,scale){
 const root=items.get(id)
 root.position.copy(root.userData.origin).add(V(x,0,z))
 root.scale.setScalar(scale)
 if(id==='skillswap')hangPrint()
 updateSupport()
 if(!x&&!z&&scale===1)moved.delete(id)
 else moved.add(id)
 renderer.shadowMap.needsUpdate=true
}
function anchor(id,p){
 const root=items.get(id)
 return V(...p).sub(root.userData.origin).multiplyScalar(root.scale.x).add(root.position).toArray()
}
const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,24,16),cylinder=new T.CylinderGeometry(1,1,1,32)
function mesh(g,x,y,z,c,parent=scene){
 let m=new T.Mesh(g,material(c));parent.add(m);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;return m
}
function box(x,y,z,w,h,d,c,a=0,parent){
 const r=parent||Math.min(w,h,d)<.035?0:Math.min(.022,Math.min(w,h,d)*.32)
 let m=mesh(r?bevel(w,h,d,r):cube,x,y,z,c,parent);if(!r)m.scale.set(w,h,d);m.rotation.y=a;return m
}
function ball(x,y,z,w,h,d,c,a=0){
 let m=mesh(sphere,x,y,z,c);m.scale.set(w,h,d);m.rotation.y=a;return m
}
function cyl(x,y,z,r,h,c){let m=mesh(cylinder,x,y,z,c);m.scale.set(r,h,r);return m}
function line(a,b,r,c){const v=V(...a),u=V(...b),m=cyl(...v.clone().lerp(u,.5).toArray(),r,v.distanceTo(u),c);m.quaternion.setFromUnitVectors(V(0,1,0),u.sub(v).normalize());return m}
function curve(pts,r,c){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),48,r,10,false),0,0,0,c)}
function texture(w,h,paint){
 const el=document.createElement('canvas');el.width=w;el.height=h;paint(el.getContext('2d'),w,h)
 let t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
function surface(map){return new T.MeshStandardMaterial({map,roughness:.8})}
const oak=maps.herringbone_parquet,wood=maps.american_walnut_veneer
oak.normalScale.setScalar(.65)
wood.normalScale.setScalar(.4)
const cream=0xf4eee2,black=0x181718,white=0xfdf9f3,blue=0x123dbb,red=0xab0c0f,steel=new T.MeshStandardMaterial({color:0xc8c5c0,roughness:.19,metalness:.92})
const porcelain=new T.MeshPhysicalMaterial({color:0xfff8ed,roughness:.18,clearcoat:.8,side:T.DoubleSide})
const marble=surface(texture(512,512,(g,w)=>{g.fillStyle='#f7f1e9';g.fillRect(0,0,w,w);for(let i=0;i<36;i++){g.beginPath();let x=random()*650-150;g.moveTo(x,0);for(let y=0;y<=512;y+=14){x+=random()*29-10;g.lineTo(x,y)}g.strokeStyle='#70433522';g.lineWidth=random()*2;g.stroke()}}))
function plane(points,y,c){
 const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,-z)))
 let m=mesh(new T.ShapeGeometry(shape),0,y,0,c);m.rotation.x=-PI/2;m.castShadow=false;return m
}
const outline=[[1,2.65],[2.8,2.65],[2.27,.774],[4.65,.07],[15.35,4.62],[12.2,7],[7.66,7],[7.66,7.5],[6.3,7.5],[6.3,6.65],[4.9,6.65],[4.9,7],[3.07,9],[1,8.78]]
plane(outline,0,oak)
const walls=[],blocks=[],shell=new T.Group();scene.add(shell)
// A full-height shadow caster remains outside the architectural cutaway.
const clerestory=new T.Group();scene.add(clerestory)
const blind=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
function shadowBeam(x,y,z,w,h,d,a){
 const m=box(x,y,z,w,h,d,blind,a,clerestory)
 m.raycast=()=>{}
}
function wall(x,z,X,Z,win=false,solid=true){
 const length=Math.hypot(X-x,Z-z),a=Math.atan2(z-Z,X-x)
 if(solid)walls.push([x,z,X,Z])
 const beam=(h,y,d,c)=>box((x+X)/2,y,(z+Z)/2,length+.02,h,d,c,a,shell)
 if(!win){beam(3.05,1.525,.1,cream);beam(.12,.06,.13,white);return}
 beam(.1,.05,.13,black);beam(.12,2.98,.12,black);beam(.04,2.48,.1,black)
 const count=Math.ceil(length/1.28)
 for(let i=0;i<=count;i++){
  const X0=x+(X-x)*i/count,Z0=z+(Z-z)*i/count
  box(X0,1.5,Z0,.049,3,.095,black,a,shell)
  shadowBeam(X0,1.5,Z0,.055,3,.108,a)
 }
 shadowBeam((x+X)/2,2.48,(Z+z)/2,length,.044,.1,a)
 shadowBeam((x+X)/2,5.96,(Z+z)/2,length,6,.15,a)
}
outline.forEach(([x,z],i)=>wall(x,z,...outline[(i+1)%outline.length],[3,12].includes(i)))
wall(1,4.66,4.08,4.66);wall(4.08,4.66,4.08,4.36);wall(4.08,3.48,4.08,2.65);wall(4.08,2.65,2.8,2.65)
wall(4.08,4.66,4.08,5.25);wall(4.08,6.2,4.08,7.87)
plane([[1,2.65],[4,2.65],[4,4.66],[1,4.66]],.008,maps.marble_01)
const ceiling=plane(outline,3.05,new T.MeshBasicMaterial({color:0xfffaf0,side:T.DoubleSide}));ceiling.castShadow=false
function block(x,z,w,d,low=false){blocks.push([x-w/2,z-d/2,x+w/2,z+d/2,low])}
// Soft grounding under furniture
const ao=new T.MeshBasicMaterial({map:texture(128,128,g=>{const grad=g.createRadialGradient(64,64,3,64,64,64);grad.addColorStop(0,'#2c100698');grad.addColorStop(.65,'#25070043');grad.addColorStop(1,'#23060000');g.fillStyle=grad;g.fillRect(0,0,128,128)}),transparent:true,opacity:.26,depthWrite:false})
function shade(x,z,w,d,y=.018){let m=mesh(new T.PlaneGeometry(w,d),x,y,z,ao);m.rotation.x=-PI/2;m.castShadow=false}
function cabinet(x,z,w,h,d,c=wood){
 box(x,h/2,z,w,h,d,c);block(x,z,w,d);shade(x,z,w*1.45,d*1.65)
}

// Rug and ribbed modular sofa along glazing
const rug=surface(texture(1024,768,(g,w,h)=>{
 g.fillStyle='#eee5d6';g.fillRect(0,0,w,h);g.fillStyle='#19171c';g.beginPath();g.moveTo(88,180);g.bezierCurveTo(236,39,360,327,660,350);g.bezierCurveTo(980,390,561,570,411,501);g.bezierCurveTo(-110,670,340,397,142,313);g.fill()
 g.translate(830,609);g.rotate(-.27);g.fillStyle='#c9b1cd';g.fillRect(-136,-106,260,226)
 for(let i=0;i<130000;i++){g.fillStyle=i%2?'#261b160e':'#ffffff14';g.fillRect(random()*1450-900,random()*1200-900,2,2)}
}))
const rugGeo=new T.PlaneGeometry(4.2,3.06,64,48)
const rp=rugGeo.attributes.position
for(let i=0;i<rp.count;i++){
 const x=rp.getX(i),y=rp.getY(i),bx=T.MathUtils.clamp(x,-1.45,1.45),by=T.MathUtils.clamp(y,-.88,.88)
 const k=Math.max(1,Math.hypot(x-bx,y-by)/.65)
 rp.setXY(i,bx+(x-bx)/k,by+(y-by)/k)
}
rug.bumpMap=weaveTexture();rug.bumpScale=.002
function weaveTexture(){const t=texture(128,128,(g,w)=>{for(let i=0;i<18000;i++){g.fillStyle=random()>.5?'#333':'#aaa';g.fillRect(random()*w,random()*w,1,2)}});t.repeat.set(24,18);return t}
const carpet=mesh(rugGeo,9.56,.012,4.52,rug);carpet.rotation.x=-PI/2
const weave=texture(256,256,(g,w)=>{
 g.fillStyle='#ccc';g.fillRect(0,0,w,w)
 for(let i=0;i<38000;i++){g.fillStyle=random()>.5?'#fff6':'#1115';g.fillRect(random()*w,random()*w,1,2)}
})
weave.repeat.set(13,8)
const velvet=new T.MeshPhysicalMaterial({map:maps.velour_velvet.map,normalMap:maps.velour_velvet.normalMap,normalScale:new T.Vector2(.5,.5),color:0xca7767,vertexColors:true,roughness:.91,sheen:1,sheenColor:0xbd6a62,sheenRoughness:.68,bumpMap:weave,bumpScale:.0015})
mesh(models.serpentine,0,0,0,velvet)
for(let [x,z] of [[8.2,3],[8.9,3],[9.56,3.4],[10.34,3.6],[10.94,4]]){
 block(x,z,.8,.84);shade(x,z,1.95,1.65,.025)
}
place(scene,'throw_pillows_01',8.49,.43,3.05,.5,.427,.25,-.14,0)
place(scene,'throw_pillows_01',10.46,.437,3.77,.52,.409,.23,-.54,1)
const glass=new T.MeshPhysicalMaterial({color:0x779398,transparent:true,opacity:.52,roughness:.1,depthWrite:false})
ball(9.41,.445,4.67,.68,.035,.46,glass,-.3)
block(9.4,4.67,1.16,.76);shade(9.4,4.67,1.9,1.1)
salon(scene,maps);block(9.34,5.52,.38,.38)
function chair(x,z,a,c){
 if(c===black)place(scene,'mid_century_lounge_chair',x,0,z,.77,.81,.82,a+PI)
 else if(c===blue)place(scene,'modern_arm_chair_01',x,0,z,.61,.86,.6,a+PI)
 else place(scene,'dining_chair_02',x,0,z,.498,.843,.51,a+PI)
 shade(x,z,.91,.9);block(x,z,.45,.46)
}
chair(8.28,5.18,-.74,black);chair(13.15,5.39,-.32,blue)
box(7.35,.21,3.18,.24,.42,.27,marble)
curve([[7.35,.4,3.18],[7.37,1.77,3.18],[7.78,2.08,3.22],[8.6,1.98,3.35],[8.95,1.66,3.45]],.018,steel)
const dome=new T.MeshPhysicalMaterial({color:0xd5cfbd,metalness:1,roughness:.095,side:T.DoubleSide})
lathe([[.169,0],[.17,.012],[.168,.039],[.159,.075],[.143,.105],[.119,.131],[.084,.152],[.047,.166],[.018,.172],[0,.172]],8.95,1.5,3.45,dome)
cyl(8.95,1.68,3.45,.022,.027,steel)
const diffuser=new T.MeshBasicMaterial({color:0xffdbad})
ball(8.95,1.505,3.45,.164,.008,.164,diffuser)
for(let j=0;j<10;j++){
 const a=j*PI/5
 ball(8.95+.055*sin(a),1.663,3.45+.055*cos(a),.005,.003,.005,black)
}
const bulb=new T.MeshBasicMaterial({color:0xffecbb})
function art(x,y,z,w,h,a,print){
 const map=print??texture(1536,960,g=>{g.scale(3,3);g.fillStyle='#ffefd5';g.fillRect(0,0,512,320);g.fillStyle='#183eac';g.fillRect(20,180,330,120);g.beginPath();g.arc(180,145,125,0,PI*2);g.fill();g.fillStyle='#ff5315';g.fillRect(360,20,120,280);g.fillStyle='#1c1821';g.fillRect(30,20,20,120)
 if(x>12){
 g.fillStyle='#f4e9cc';g.fillRect(0,0,512,320)
 g.fillStyle='#151314';g.fillRect(58,30,82,260);g.fillRect(286,155,84,135)
 g.fillStyle='#ed5812';g.fillRect(150,30,120,260)
 g.fillStyle='#1542a7';g.beginPath();g.arc(393,89,58,0,PI*2);g.fill()
 }
 g.fillStyle='#292520';g.font='500 4px Arial';g.textAlign='right'
 g.fillText(x>12?'STUDY IN BALANCE     /     No. 02':'FORM & FIELD     /     No. 01',480,311)
 })
 let printWidth=w-.041,printHeight=h-.041
 if(print){
  print.colorSpace=T.SRGBColorSpace
  print.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  print.name='Wassily Kandinsky · Gelb-Rot-Blau · 1925'
  const aspect=print.image.width/print.image.height
  printWidth=Math.min(w-.106,(h-.082)*aspect)
  printHeight=printWidth/aspect
 }
 // A recessed float mount with a shadow gap, cotton mat and a thin oak lip.
 const paper=new T.MeshStandardMaterial({map,roughness:.82,bumpMap:weave,bumpScale:.00016})
 const mount=new T.MeshStandardMaterial({color:0xfff6e3,roughness:.86})
 const frame=wood.clone()
 frame.color.set(0xc09570)
 const offset=(d,mat,W,H)=>{
  const sheet=mesh(new T.PlaneGeometry(W,H),x+sin(a)*d,y,z+cos(a)*d,mat)
  sheet.rotation.y=d>0?a:a+PI
 }
 box(x,y,z,w+.056,h+.056,.053,frame,a)
 box(x,y,z,w+.025,h+.025,.055,0x38251b,a)
 for(const side of [-1,1]){
  offset(.028*side,mount,w+.015,h+.015)
  offset(.029*side,paper,printWidth,printHeight)
  for(const dir of [-1,1]){
   const along=(w+.04)*dir*.5,dist=side*.03
   box(x+sin(a)*dist+cos(a)*along,y,z+cos(a)*dist-sin(a)*along,.016,h+.024,.009,frame,a)
   box(x+sin(a)*dist,y+dir*(h+.04)*.5,z+cos(a)*dist,w+.056,.016,.009,frame,a)
  }
 }
}
await yieldFrame()
editions(scene,steel,texture)
opalLights(scene,steel,bulb)
place(scene,'modern_wooden_cabinet',10.13,0,6.72,4.4,.69,.49,PI)
block(10.13,6.72,4.4,.47);shade(10.13,6.72,5.2,1.2)
item('museo',11.16,.69,6.88,()=>{
art(11.16,1.158,6.88,1.44,.88,0,painting)
})
item('sway',9.49,.69,6.716,()=>decks(scene,steel,texture))
box(13.48,.79,4.68,1.91,.08,.74,wood,-.38);block(13.48,4.66,1.8,.73)
for(const side of [-1,1]){
 const c=cos(.38),s=sin(.38)
 const at=(v,h)=>[13.48+.755*c*side-s*v,h,4.68+.755*s*side+c*v]
 const rail=new T.CurvePath()
 const path=[[-.27,.75],[-.27,.085],[-.27,.031],[-.215,.031],[.215,.031],[.27,.031],[.27,.085],[.27,.75]].map(([v,h])=>V(...at(v,h)))
 for(const j of [0,3,6])rail.add(new T.LineCurve3(path[j],path[j+1]))
 rail.curves.splice(1,0,new T.QuadraticBezierCurve3(...path.slice(1,4)))
 rail.curves.splice(3,0,new T.QuadraticBezierCurve3(...path.slice(4,7)))
 rail.updateArcLengths()
 mesh(new T.TubeGeometry(rail,112,.018,14,false),0,0,0,steel)
 for(const v of [-.186,.186])cyl(...at(v,.009),.022,.018,black)
 box(...at(0,.74),.052,.02,.63,steel,-.38)
}
box(13.48,.716,4.68,1.538,.072,.13,wood,-.38)
item('deafconnect',13.4,.83,4.68,()=>{
for(let i of [-1,1]){
 const x=13.4+i*.236,z=4.68+i*.1
 mesh(bevel(.33,.014,.225,.006),x,.837,z,steel).rotation.y=-.39
 mesh(bevel(.326,.004,.221,.0019),x,.846,z,black).rotation.y=-.39
 const display=texture(512,320,g=>{
 g.fillStyle=i<0?'#152a36':'#224464';g.fillRect(0,0,512,320)
 g.fillStyle='#f4efe9';g.font='bold 37px Arial';g.fillText(i<0?'Deaf Connect':'Hello.',32,72)
 for(let j=0;j<44;j++){const h=12+96*Math.abs(sin(j*.24)*cos(j*.69));g.fillStyle=j<26?'#95e3e6':'#f8be61';g.fillRect(35+j*10,192-h/2,5,h)}
 })
 const screen=new T.MeshPhysicalMaterial({map:display,emissiveMap:display,emissive:0xffffff,emissiveIntensity:.42,roughness:.22,clearcoat:.64,clearcoatRoughness:.17})
 const displayFace=mesh(new T.PlaneGeometry(.303,.2),x,.8482,z,screen)
 displayFace.rotation.set(-PI/2,-.39,0,'YXZ')
 cyl(x+.041,.8483,z-.096,.0019,.00055,black)
 cyl(x+.041,.8486,z-.096,.00085,.0002,0x415671)
}
})

item('skillswap',13.557,1,4.287,()=>{
 art(13.557,1.38,4.287,1.54,.73,-.39)
})
// Cables run from the moving frame to the ceiling, with a fixed wire gauge.
const suspension=[-1,1].map(side=>({
 side,cable:cyl(0,0,0,.003,1,steel),clamp:cyl(0,0,0,.009,.036,steel),
 rose:cyl(0,0,0,.022,.015,steel)
}))
function hangPrint(){
 for(const {side,cable,clamp,rose} of suspension){
  const [x,y,z]=anchor('skillswap',[13.557+side*.536,1.773,4.287+side*.220])
  cable.position.set(x,(y+3.05)/2,z);cable.scale.y=3.05-y
  clamp.position.set(x,y+.014,z);rose.position.set(x,3.043,z)
 }
}
hangPrint()
// Dining alcove, walnut screen and pleated divider
const divider=[]
for(let i=9;i<=31;i++){
 let a=1.57+i*.114,b=a+.115
 const pos=t=>[6.16+1.34*cos(t),4.86+1.47*sin(t)]
 let [x,z]=pos(a),[X,Z]=pos(b)
 walls.push([x,z,X,Z])
}
atelier({scene,divider,wood,linen:maps.rough_linen,steel})
tulipTable(scene,maps)
block(6.41,4.85,1,1);chair(6.64,4.06,PI,red);chair(5.68,4.81,-PI/2,cream);chair(6.45,5.59,0,cream)
function lathe(points,x,y,z,c){
 return mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),64),x,y,z,c)
}
item('fleura',6.41,.82,4.85,()=>{
florals(scene,6.41,.82,4.85)
})
// Fold each leaf around its own midrib, with side lobes, slits and veins.
const leafGeo=new T.PlaneGeometry(1,1,36,70)
const pos=leafGeo.attributes.position
for(let i=0;i<pos.count;i++){
 const t=.5-pos.getY(i),u=2*pos.getX(i)
 const edge=Math.abs(u)
 const lobes=Math.pow(Math.abs(Math.sin((t-edge*.12)*Math.PI*6)),16)
 const w=Math.pow(Math.sin(t*PI),.56)*(.29-.129*t)*(1-.59*lobes*edge**4)
 pos.setXYZ(i,t*.63,u*u*.067+.156*sin(t*PI)-.087*t+.013*sin(t*27)*edge,u*w)
}
leafGeo.computeVertexNormals()
const leafMap=texture(512,512,(g,w)=>{
 const grad=g.createLinearGradient(0,0,w,0)
 ;['#436a2c','#305529','#557835','#264920','#52702b'].forEach((c,i)=>grad.addColorStop(i/4,c))
 g.fillStyle=grad;g.fillRect(0,0,w,w)
 g.strokeStyle='#b7bb7588';g.lineWidth=3;g.beginPath();g.moveTo(256,0);g.lineTo(256,512);g.stroke()
 for(let i=0;i<35;i++){
  g.lineWidth=i%5===0?1.6:.5
  for(const x of [0,512]){g.beginPath();g.moveTo(256,i*16);g.quadraticCurveTo((256+x)/2,i*16+18,x,i*16+81);g.stroke()}
 }
})
const leaves=[0xffffff,0xc2dc99,0x97b686].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide,map:leafMap,roughness:.39,bumpMap:leafMap,bumpScale:.002}))
function plant(x,z,s){
 cyl(x,.24*s,z,.29*s,.48*s,cream);cyl(x,.48*s,z,.261*s,.01,wood)
 for(let i=0;i<16;i++){
 let a=i*2.4,r=(.08+random()*.34)*s,X=x+r*cos(a),Z=z+r*sin(a),Y=s*(1.12+random()*.65-r*.8)
 curve([[x,.4*s,z],[x+.38*r*cos(a),Y*.81,z+.38*r*sin(a)],[X,Y,Z]],.008*s,0x47602a)
 const leaf=mesh(leafGeo,X,Y,Z,leaves[i%3]);leaf.scale.setScalar(s*(.7+random()*.47));leaf.rotation.set(.31*sin(a),-a,.55-r*2,'YXZ')
 }block(x,z,.44,.44);shade(x,z,1,1)
}
await yieldFrame()
item('plantpal',11.78,0,3.72,()=>{
const start=scene.children.length
plant(11.78,3.72,1)
// Give the stems room to spread along the glass without crossing the pane.
for(const branch of scene.children.slice(start+2)){
 if(branch.material===ao)continue
 branch.updateMatrix()
 const g=branch.geometry.clone().applyMatrix4(branch.matrix)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)-11.78,z=p.getZ(i)-3.72
  const u=(.92334*x+.38401*z)*.83,v=-.38401*x+.92334*z
  const reach=v<0?v*.53:v
  p.setXYZ(i,11.78+.92334*u-.38401*reach,p.getY(i),3.72+.38401*u+.92334*reach)
 }
 g.computeVertexNormals()
 branch.geometry=g;branch.position.set(0,0,0);branch.rotation.set(0,0,0);branch.scale.setScalar(1)
}
windowGarden(scene,texture)
})
block(12.33,3.9,.45,.45);block(11.88,4.31,.41,.41)
plant(2.89,8.58,.55)
// Kitchen
await yieldFrame()
kitchen(scene,maps);block(3.08,1.40,.88,.97);block(4.48,1.03,2.24,.74)
espressoIsland(scene,maps);block(5.43,2.57,2.5,.99);shade(5.43,2.57,3.5,1.68)
item('cafe',4.53,1.027,2.44,()=>{
for(const x of [4.22,4.84])for(const z of [2.19,2.63])cyl(x,1.0315,z,.031,.009,black)
for(let x of [4.34,4.7]){
 for(let j=0;j<4;j++)cyl(x-.085+j*.052,1.608,2.59,.014,.02,black)
 const dial=cyl(x,1.51,2.66,.057,.026,black);dial.rotation.x=PI/2
 const face=cyl(x,1.51,2.678,.048,.009,white);face.rotation.x=PI/2
 line([x,1.51,2.685],[x+.022,1.54,2.685],.004,red)
 const handle=mesh(new T.TorusGeometry(.043,.009,6,18),x+.066,1.166,2.52,white)
 cyl(x,1.217,2.52,.061,.006,0xa46636)
}
curve([[4.88,1.44,2.64],[4.95,1.34,2.66],[4.97,1.16,2.73]],.012,steel)
for(let i=0;i<23;i++)box(4.185+i*.031,1.109,2.55,.008,.009,.237,black)
box(4.53,1.07,2.41,.75,.07,.57,steel);box(4.53,1.31,2.22,.75,.44,.17,black);box(4.53,1.5,2.4,.78,.2,.51,steel)
for(let x of [4.34,4.7]){
 cyl(x,1.37,2.53,.081,.092,steel);line([x,1.36,2.56],[x,1.33,2.84],.023,black)
 lathe([[0,0],[.039,0],[.044,.009],[.045,.024],[.059,.047],[.068,.11],[.065,.116],[.061,.11],[.054,.055],[.037,.026],[0,.026]],x,1.115,2.52,porcelain)
 for(let z of [2.33,2.49])lathe([[.061,0],[.064,.003],[.056,.061],[.039,.081],[.039,.09],[0,.09]],x,1.601,z,porcelain)
}
for(const x of [4.34,4.7]){
 for(let i=-5;i<=5;i++){
  const a=i*.4
  line([x+.038*sin(a),1.51+.038*cos(a),2.684],[x+.044*sin(a),1.51+.044*cos(a),2.684],.0016,black)
 }
 for(let j=0;j<4;j++)cyl(x,1.32+j*.022,2.53,.078+(j%2)*.011,.012,steel)
 for(const z of [2.33,2.49]){
  mesh(new T.TorusGeometry(.038,.008,8,24),x+.068,1.653,z,white)
  cyl(x,1.691,z,.031,.003,0xded7ce)
 }
}
for(const x of [4.19,4.87]){
 cyl(x,1.602,2.23,.009,.13,steel)
 line([x,1.66,2.23],[x,1.66,2.54],.007,steel)
 cyl(x,1.277,2.26,.016,.33,steel)
}
line([4.19,1.66,2.23],[4.87,1.66,2.23],.008,steel)
for(let x of [4.34,4.7]){
 const dialMark=texture(256,256,g=>{
  g.fillStyle='#ede7d6';g.fillRect(0,0,256,256);g.fillStyle='#2e2522';g.textAlign='center';g.font='bold 16px Arial'
  for(let i=0;i<=10;i++){let a=(i-5)*.407;g.fillText(i,128+76*sin(a),133-76*cos(a))}
  g.font='bold 21px Georgia';g.fillText('SUN',128,180);g.font='12px Arial';g.fillText('ESPRESSO',128,197)
 })
 mesh(new T.CircleGeometry(.044,64),x,1.51,2.683,surface(dialMark))
 mesh(new T.TorusGeometry(.056,.006,10,64),x,1.51,2.678,steel)
 for(let z of [2.62,2.65,2.68])line([x,1.36-(z-2.56)*.11,z],[x,1.36-(z-2.56)*.11,z+.012],.026,steel)
}
box(4.52,1.505,2.66,.121,.048,.008,black)
for(let i=0;i<6;i++)box(4.48+i*.016,1.505,2.665,.008,.021,.002,steel)
})
florals(scene,6.20,1.03,2.58)
for(const x of [4.72,5.34])block(x,3.19,.405,.405,true)
// Private suite
block(2.08,4.99,1.98,.57)
await yieldFrame()
wardrobe(scene,maps)
shade(2.07,5.08,3,1.03)
shade(2.59,6.89,2.8,3.25,.048)
block(2.59,6.89,1.7,2.22);bedding(scene,maps)
block(1.42,6.89,.54,1.88);nightTable(scene,maps)
item('nightshift',1.46,.55,6.665,()=>{
nightstandDock(scene,player,maps.rough_linen)
})
item('parfums',1.44,.55,7.59,()=>{
scent(scene,maps)
})
item('peloton',2.05,0,8.42,()=>{
const pad=new T.MeshStandardMaterial({color:0x242327,roughness:.94,bumpMap:weave,bumpScale:.00054})
mesh(bevel(1.39,.048,.53,.009),2.05,.024,8.42,pad).rotation.y=-.1;block(2.05,8.42,1.35,.5)
let tire=cyl(1.68,.335,8.42,.276,.1,black);tire.rotation.x=PI/2
let hub=cyl(1.68,.335,8.42,.19,.108,red);hub.rotation.x=PI/2
for(let [x,y,X,Y] of [[1.68,.3,1.63,1.153],[1.68,.34,2.35,.75],[1.69,.115,2.57,.115],[2.54,.1,2.1,.37],[2.1,.37,2.33,1.01]])line([x,y,8.42],[X,Y,8.42],.043,black)
const saddle=new T.MeshPhysicalMaterial({color:0x302e2d,roughness:.64,sheen:.5,sheenColor:0x948884})
ball(2.345,1.023,8.42,.128,.052,.088,saddle)
ball(2.238,1.011,8.42,.126,.04,.037,saddle)
for(const side of [-1,1]){
 const oz=8.42+side*.035
 curve([[2.18,.997,oz],[2.247,.964,oz],[2.36,.952,oz],[2.422,1.011,oz]],.006,steel)
}
box(1.63,1.29,8.42,.047,.29,.439,black);box(1.78,1.04,8.42,.09,.08,.51,black)
for(const x of [1.66,2.54])line([x,.09,8.19],[x,.09,8.66],.034,black)
for(const side of [-1,1]){
 const z=8.42+side*.073
 cyl(2.1,.37,z,.1,.033,black).rotation.x=PI/2
 line([2.1,.37,z],[2.1+side*.135,.32,z],.013,steel)
 box(2.1+side*.135,.32,z+side*.052,.096,.026,.105,black)
 curve([[1.8,1,8.42],[1.83,1,8.42+.2*side],[1.7,1.11,8.42+.21*side],[1.64,1.18,8.42+.2*side]],.019,black)
}
const lacquer=new T.MeshPhysicalMaterial({color:0x242325,metalness:.45,roughness:.32,clearcoat:.55})
const crimson=new T.MeshPhysicalMaterial({color:0xc82828,metalness:.2,clearcoat:.36})
cyl(1.98,.661,8.42,.018,.15,steel)
cyl(1.98,.761,8.42,.041,.055,crimson)
cyl(1.98,.794,8.42,.037,.012,black)
for(const i of [-1,1]){
 const z=8.42+i*.058
 for(const [r,s,c] of [[.262,.009,steel],[.241,.005,crimson],[.183,.007,black],[.08,.006,steel]]){
  mesh(new T.TorusGeometry(r,s,8,80),1.68,.335,z,c)
 }
 for(const [r,c,depth] of [[.172,lacquer,.011],[.048,steel,.022],[.029,black,.026]]){
  cyl(1.68,.335,z+i*depth*.52,r,depth,c).rotation.x=PI/2
 }
 cylinderJoint(1.665,.86,z,steel)
 cylinderJoint(2.309,.932,z,steel)
 line([1.702,.401,z],[2.22,.714,z],.021,lacquer)
 curve([[1.767,.968,z],[1.971,.817,z],[1.954,.65,z],[1.847,.54,z]],.005,black)
 for(const x of [1.66,2.54]){
  cyl(x,.064,8.42+i*.194,.032,.03,lacquer)
  cyl(x,.09,8.42+i*.234,.036,.014,steel).rotation.x=PI/2
 }
}
function cylinderJoint(x,y,z,mat){cyl(x,y,z,.016,.015,mat).rotation.x=PI/2}
line([1.636,.817,8.42],[1.64,1.058,8.42],.044,steel)
box(1.764,1.067,8.42,.076,.051,.117,lacquer)
const dash=texture(768,448,g=>{
 const sky=g.createLinearGradient(0,0,768,412)
 sky.addColorStop(0,'#1d2835');sky.addColorStop(1,'#070a11');g.fillStyle=sky;g.fillRect(0,0,768,448)
 g.fillStyle='#f7f4ee';g.font='600 23px Arial';g.fillText('PELOTON',36,49)
 g.fillStyle='#e4504c';g.fillRect(680,33,50,8)
 g.strokeStyle='#384453';g.lineWidth=3
 for(let y of [91,143,195]){g.beginPath();g.moveTo(36,y);g.lineTo(730,y);g.stroke()}
 g.beginPath();g.strokeStyle='#fc5748';g.lineWidth=6
 for(let j=0;j<90;j++){
  const y=214-40*(1+sin(j*.168))-.62*j+cos(j*3.5)*9
  g.lineTo(36+j*7.78,y)
 }
 g.stroke()
 for(let i=0;i<3;i++){
  g.fillStyle='#f9f6f1';g.font='550 74px Arial';g.fillText(['87','160','42'][i],39+236*i,340)
  g.fillStyle='#a8b0b9';g.font='21px Arial';g.fillText(['CADENCE','OUTPUT','RESISTANCE'][i],40+236*i,388)
 }
})
const display=new T.MeshPhysicalMaterial({map:dash,emissiveMap:dash,emissive:0xffffff,emissiveIntensity:.61,roughness:.26,clearcoat:.67})
mesh(new T.PlaneGeometry(.4,.235),1.655,1.29,8.42,display).rotation.y=PI/2
ball(1.655,1.42,8.42,.003,.004,.004,steel)
})
await yieldFrame()
block(1.67,3.57,.99,1.48);shade(1.67,3.57,1.45,2.3)
const bath=new T.Mesh()
bath.position.set(1.67,.49,3.57)
scene.add(bath)
const updateWater=installWater({scene,bath,renderer})
curve([[1.67,.52,2.745],[1.67,.823,2.766],[1.67,.806,3.007]],.021,steel)
box(1.67,.62,4.27,.387,.05,.16,cream);box(1.67,.5,4.33,.387,.23,.047,cream)
cabinet(2.94,4.34,1.46,.7,.46,wood)
box(2.94,.736,4.34,1.5,.072,.49,marble)
for(let x of [2.58,3.3]){
 box(x,.387,4.1,.709,.59,.022,wood)
 box(x,.606,4.077,.19,.013,.022,steel)
}
apothecary(scene,steel,porcelain,texture)
box(2.94,1.55,4.56,1.21,1,.041,steel)
const mirror=new Reflector(new T.PlaneGeometry(1.18,.97),{
 color:0xb3b4b8,textureWidth:1024,textureHeight:768,clipBias:.002,multisample:0
})
mirror.rotation.y=PI;mirror.position.set(2.94,1.55,4.536);mirror.visible=false;scene.add(mirror)
for(let x of [2.29,3.59]){
 line([x,1.24,4.54],[x,1.856,4.54],.023,diffuser)
 for(let y of [1.233,1.863])cyl(x,y,4.54,.024,.02,steel)
}
item('kohler',2.94,.772,4.34,()=>basin(scene,steel,porcelain,texture))
// Manhattan beyond windows
const skyMat=new T.MeshBasicMaterial({side:T.BackSide})
city.colorSpace=T.SRGBColorSpace;city.wrapS=T.RepeatWrapping;city.repeat.x=2;city.offset.x=.29
night.colorSpace=T.SRGBColorSpace;night.wrapS=T.RepeatWrapping;night.repeat.copy(city.repeat);night.offset.copy(city.offset)
skyMat.map=city
const skyline={value:city}
skyMat.userData.skyline=skyline
const sky=mesh(new T.CylinderGeometry(58,58,190,128,16,true),7,0,4,skyMat);sky.castShadow=false
const skyUV=sky.geometry.attributes.uv
for(let i=0;i<skyUV.count;i++){
 const t=skyUV.getY(i)-.5
 skyUV.setY(i,.5+Math.tanh(t*4.65)*.5)
}
const tower=new T.Group();scene.add(tower)
let approach
function fly(t){
 restore();ceiling.visible=true
 approach??=ascent(tower,city)
 const z=approach(cam,t)
 tower.visible=z<.1
 sky.visible=!tower.visible
 renderer.setClearColor(0xcee2ed,1)
 frame(cam,tower.visible?'building':'loft',0,0,0)
}
function endFly(){tower.visible=false;renderer.setClearColor(0,0)}
endFly()

// Peel the roof away only once the eye is tilted down. Widen the framing
// around the lounge, then align to the exact same lens as the live plan.
function uncover(view,t){
 const {angle,tilt,zoom,pivot}=view
 if(t>=1){orbit(angle,tilt,zoom,pivot);return}
 const {start,unit,slope}=fit(angle,tilt,zoom,pivot)
 const ease=(lo,hi)=>T.MathUtils.smoothstep(t,lo,hi),mix=T.MathUtils.lerp
 const u=ease(0,1)
 const fov=61+19*(1-T.MathUtils.smoothstep(cam.aspect,.48,1))
 const tangent=Math.tan(fov*PI/360)
 const height=1.55*tangent*(innerHeight*unit/(2*1.55*tangent))**u
 const aperture=mix(tangent,slope,ease(.23,1))
 const spin=mix(landing.yaw,angle,ease(.11,1))
 const pitch=mix(landing.tilt,tilt-PI/2,ease(0,.68))
 const focus=V(0,0,-1.55).applyEuler(new T.Euler(landing.tilt,landing.yaw,0,'YXZ'))
 focus.add(landing.eye).lerp(start,ease(.22,.94))
 cam.rotation.set(pitch,spin,0,'YXZ')
 cam.position.set(0,0,height/aperture).applyQuaternion(cam.quaternion).add(focus)
 cam.fov=360/PI*Math.atan(aperture)
 cam.near=Math.max(.035,cam.position.y-6)
 cam.far=Math.max(160,height/aperture+26)
 cam.updateProjectionMatrix()
 sky.visible=ceiling.visible=cam.position.y<2.995
 const wallHeight=1-.68*ease(.21,.7)
 if(shell.scale.y!==wallHeight){shell.scale.y=wallHeight;renderer.shadowMap.needsUpdate=true}
 cut=true
 frame(cam,t<.47?'loft':'plan',.87*ease(.7,1),0,0)
}
// Capture the actual windows and interior for brushed metal and glass.
const probe=new T.WebGLCubeRenderTarget(512,{type:T.HalfFloatType})
const capture=new T.CubeCamera(.05,120,probe)
capture.position.set(7.6,1.55,4.44)
function reflect(){
 const visible=[sky.visible,ceiling.visible,tower.visible,shell.scale.y,mirror.visible];mirror.visible=false
 sky.visible=ceiling.visible=true;tower.visible=false;shell.scale.y=1
 setWindows(false,hour)
 scene.environment=null;capture.update(renderer,scene)
 scene.environment=probe.texture;probe.texture.needsPMREMUpdate=true
 ;[sky.visible,ceiling.visible,tower.visible,shell.scale.y,mirror.visible]=visible
 renderer.shadowMap.needsUpdate=true
}
const ambient=new T.HemisphereLight(0xfffaf1,0xe6c8ac,1.82),sun=new T.DirectionalLight(0xfff2e0,2.3)
// Broad north light entering the bedroom. A cool fill separates similar
// warm material values on jackets and the folds of the duvet.
const north=new T.DirectionalLight(0xe7f2ff,.85)
north.position.set(.25,4.85,9.7);north.target.position.set(2.1,1.2,5.55)
scene.add(north,north.target)
scene.add(ambient,sun,sun.target);sun.target.position.set(7,0,5)
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-9,top:9,near:.1,far:45});sun.shadow.camera.updateProjectionMatrix()
const mapSize=Math.min(renderer.capabilities.maxTextureSize,innerWidth<760?2048:4096)
sun.shadow.mapSize.set(mapSize,mapSize);sun.shadow.bias=-.000065;sun.shadow.normalBias=.004;sun.shadow.radius=2.05
const lamps=[[1.47,1.15,6.4],[4.8,2.3,2],[8.95,1.44,3.45],[14.15,1.4,4.98],[6.4,2.2,4.8],[8.29,1.32,6.7],[2.4,2,3.6]].map(p=>{let light=new T.PointLight(0xffb368,0,5);light.position.set(...p);scene.add(light);return light})
function time(i){
 const changed=hour!==i
 hour=i
 setDaylight(i)
 north.intensity=[.94,.42,.095][i]
 sun.position.set(...[[11.3,9.6,-9],[16,4.1,-8.5],[14,8,-9]][i])
 sun.color.set([0xffecd3,0xff9f57,0x98baff][i])
 sun.intensity=[3.95,4.6,.54][i]
 ambient.intensity=[1.20,.65,.32][i];ambient.color.set([0xe8efff,0xdddcff,0x839fff][i])
 scene.environmentIntensity=[.54,.39,.31][i]
 skyMat.map=skyline.value=i===2?night:city
 skyMat.color.set([0xfff4e2,0xffbc95,0xffffff][i]).multiplyScalar([1.28,1.05,1.26][i])
 lamps.forEach((l,j)=>l.intensity=[.115,.61,2.65][i]*[.51,1.2,.6,.6,1.03,.45,.8][j])
 diffuser.color.set(0xffd69d).multiplyScalar([1.4,2.5,4][i])
 bulb.color.set(0xffe6b5).multiplyScalar([1.2,2,3.2][i])
 ceiling.material.color.set([0xc9bba8,0xb89176,0x454059][i])
 setInterior(i);updateWater(0,i)
 if(changed)reflect()
 renderer.shadowMap.needsUpdate=true
}
function canWalk(x,z,aboveStools=false){
 let inside=false
 outline.forEach(([a,b],i)=>{let [c,d]=outline[(i+1)%outline.length];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside})
 if(!inside)return false
 for(let [a,b,c,d] of walls){
 const u=c-a,v=d-b,t=T.MathUtils.clamp(((x-a)*u+(z-b)*v)/(u*u+v*v),0,1)
 if(Math.hypot(x-a-t*u,z-b-t*v)<.17)return false
 }
 return !blocks.some(([a,b,c,d,low])=>!(aboveStools&&low)&&x>a-.08&&x<c+.08&&z>b-.08&&z<d+.08)
}
// The cutaway uses the same furniture as the street fly-through.
const overhead=new T.OrthographicCamera(-8,8,5,-5,.1,90)
const lens=new T.PerspectiveCamera(24,1,.035,180)
const ray=new T.Raycaster()
function marker(id){
 const group=items.get(id)
 const bounds=new T.Box3().setFromObject(group)
 const center=bounds.getCenter(V()),span=bounds.getSize(V())
 const screen=p=>{p.project(lens);return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]}
 const main=screen(center.clone())
 if(pick(...main)?.item===id)return main
 // The middle of a pair of tablets is bare wood. Select a visible part,
 // including when a raised foreground wall masks the box centre.
 for(const [u,v,w] of [[-.28,0,-.18],[.28,0,.18],[0,.34,0],[-.29,.39,0],[.3,.37,0],[0,-.34,0]]){
  const point=screen(V(u,v,w).multiply(span).add(center))
  if(pick(...point)?.item===id)return point
 }
 return main
}
function onPlane(x,y,height){
 ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},lens)
 return ray.ray.intersectPlane(new T.Plane(V(0,1,0),-height),V())
}
const slabShape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
const base=mesh(new T.ExtrudeGeometry(slabShape,{depth:.22,bevelEnabled:false}),0,-.225,0,0xb19a86)
base.rotation.x=-PI/2
base.castShadow=false
// Align the terrace with the same four bays seen from the street.
const facadeAngle=-Math.atan2(4.55,10.7),bayWidth=Math.hypot(10.7,4.55)/10
const deckPoint=(i,d)=>[10+cos(facadeAngle)*i*bayWidth+sin(facadeAngle)*d,
                         2.345-sin(facadeAngle)*i*bayWidth+cos(facadeAngle)*d]
const deck=[deckPoint(-3,-.04),deckPoint(-3,-1.16),deckPoint(1,-1.16),deckPoint(1,-.04)]
const [bx,bz]=deckPoint(-1,-.6)
box(bx,-.113,bz,4*bayWidth,.216,1.12,marble,facadeAngle)
const balustrade=new T.MeshPhysicalMaterial({color:0xd0ebf0,roughness:.11,metalness:.3,transparent:true,opacity:.19,depthWrite:false})
for(let i=0;i<3;i++){
 const [x,z]=deck[i],[X,Z]=deck[i+1]
 const span=Math.hypot(X-x,Z-z)
 line([x,.937,z],[X,.937,Z],.014,steel)
 box((x+X)/2,.016,(z+Z)/2,span,.048,.047,steel,Math.atan2(z-Z,X-x))
 const panes=i===1?4:1
 for(let j=0;j<panes;j++){
  const k=(j+.5)/panes
  const pane=box(x+(X-x)*k,.483,z+(Z-z)*k,span/panes-.009,.89,.012,balustrade,Math.atan2(z-Z,X-x))
  pane.castShadow=false
 }
}
terrace(scene,steel,maps.rough_linen)
const setWindows=windows(scene)
for(let i=0;i<5;i++)for(let j=0;j<4;j++)
 box(6.46+i*.259,.017,6.78+j*.196,.259,.022,.196,(i+j)%2?black:cream)
const bounds=outline.concat(deck).flatMap(([x,z])=>[-.25,1.4].map(y=>V(x,y,z)))
let cut=false
function cutHeight(tilt){return .32-.235*T.MathUtils.smoothstep(tilt,1,PI/2)}
function orbit(angle,tilt,zoom,pivot,hover){
 cut=true
 sky.visible=false;ceiling.visible=false;tower.visible=false;shell.visible=true
 const height=cutHeight(tilt)
 if(shell.scale.y!==height){shell.scale.y=height;renderer.shadowMap.needsUpdate=true}
 fit(angle,tilt,zoom,pivot)
 const detail=1-T.MathUtils.smoothstep(Math.abs(tilt-.195),.08,.65)
 const grain=.87*detail*(1-T.MathUtils.smoothstep(zoom,1.1,2.14))
 const root=items.get(hover?.id)
 if(!root||!hover.amount)return frame(lens,'plan',grain,20,0)
 // Scale around the physical support only for this draw. Picking, the
 // user's arrangement and the descent all keep the unmodified transform.
 const scale=root.scale.x
 const lift={sway:.035,museo:.04,skillswap:.045,plantpal:.05,peloton:.05}[root.name]??.072
 function size(value){
  root.scale.setScalar(value)
  if(root.name==='skillswap')hangPrint()
 }
 try{
  size(scale*(1+lift*hover.amount))
  frame(lens,'plan',grain,20,0,{root,amount:hover.amount,exclude:ao})
 }finally{
  size(scale)
  root.updateMatrixWorld(true)
 }
}
let planUnit=1
function walkCurve(points,y){
 return new T.CatmullRomCurve3(points.map(([x,z])=>V(x,y,z)))
}
function gridPoint(x,y,z){
 const v=V(x,y,z).project(lens)
 return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
}
function metresToPixels(metres){return metres/planUnit}
function fit(angle,tilt,zoom,pivot,w=innerWidth,h=innerHeight,margin=194){
 overhead.rotation.set(tilt-PI/2,angle,0,'YXZ')
 overhead.position.set(0,0,30).applyQuaternion(overhead.quaternion)
 overhead.updateMatrixWorld()
 const corners=bounds.map(p=>p.clone().applyMatrix4(overhead.matrixWorldInverse))
 const bbox=new T.Box3().setFromPoints(corners)
 const size=bbox.getSize(V()),mid=bbox.getCenter(V())
 // In elevation the near end of the slab can be several metres
 // closer than the centre. Fit the projected corners, not just its span.
 const slope=.166,frameWidth=w*.91,frameHeight=Math.max(h*.55,h-margin-58*Math.abs(sin(angle)))
 const span=Math.max(size.x/frameWidth,size.y/frameHeight)
 let required=span
 for(const corner of corners){
  const lateral=Math.abs(corner.x-mid.x)/frameWidth
  const vertical=Math.abs(corner.y-mid.y)/frameHeight
  required=Math.max(required,2*(Math.max(lateral,vertical)+slope*(corner.z-mid.z)/h))
 }
 const unit=T.MathUtils.lerp(span,required,T.MathUtils.smoothstep(tilt,.78,1.34))/zoom
 planUnit=unit
 const start=mid.applyMatrix4(overhead.matrixWorld)
 if(pivot&&zoom>1)start.lerp(pivot,1-1/zoom)
 lens.near=Math.max(.1,h*unit/(2*slope)-14);lens.far=h*unit/(2*slope)+20;lens.aspect=w/h;lens.fov=360/PI*Math.atan(slope)
 lens.rotation.copy(overhead.rotation)
 lens.position.set(0,0,h*unit/(2*slope)).applyQuaternion(lens.quaternion).add(start)
 lens.updateProjectionMatrix();lens.updateMatrixWorld()
 return {start,unit,slope}
}
function detailView(){
 const angle=.295,tilt=.903
 const {unit,start}=fit(angle,tilt,1)
 const distance=21*Math.max(1,1.422*innerHeight/innerWidth)
 const target=V(9.906,13.294,19.689).sub(V(0,0,21).applyQuaternion(lens.quaternion))
 const zoom=T.MathUtils.clamp(unit*innerHeight/(.332*distance),1.12,3.4)
 const pivot=start.lerp(target,1/(1-1/zoom))
 return {angle,tilt,zoom,pivot}
}
function descend({angle,tilt,zoom,pivot},eye,yaw,pitch,fov,s){
 if(s===0){orbit(angle,tilt,zoom,pivot);return}
 if(s===1){render(...eye,yaw,pitch,fov);return}
 const mix=T.MathUtils.lerp
 const {start,unit,slope}=fit(angle,tilt,zoom,pivot)
 const end=V(...eye),dir=V(0,0,-1).applyEuler(new T.Euler(pitch,yaw,0,'YXZ'))
 const spin=Math.atan2(sin(yaw-angle),cos(yaw-angle))
 const u=T.MathUtils.smoothstep(s,.36,1)
 // Rise above the rim before descending from a side elevation.
 const approach=mix(tilt,Math.min(tilt,.92),T.MathUtils.smoothstep(s,0,.32))
 const rot=new T.Euler(mix(approach-PI/2,pitch,u),angle+spin*s,0,'YXZ')
 const focus=start.lerp(end.addScaledVector(dir,1.18),1-(1-s)**3)
 const height=(innerHeight*unit/2)**(1-s)*(1.18*Math.tan(fov*PI/360))**s
 const distance=height/mix(slope,Math.tan(fov*PI/360),s)
 const pos=V(0,0,distance).applyEuler(rot).add(focus)
 // Drop through the open roof directly over the chosen standing point.
 const land=T.MathUtils.smoothstep(s,.43,.76)
 pos.x=mix(pos.x,eye[0],land);pos.z=mix(pos.z,eye[2],land)
 const indoors=s>.43&&pos.y<3.03
 sky.visible=indoors;ceiling.visible=indoors
 const heightScale=mix(cutHeight(approach),1,T.MathUtils.smoothstep(s,.28,.65))
 if(shell.scale.y!==heightScale){renderer.shadowMap.needsUpdate=true;shell.scale.y=heightScale}
 if(indoors)restore()
 cam.near=Math.max(.035,pos.y-5);cam.far=Math.max(160,distance+30);cam.position.copy(pos);cam.rotation.copy(rot)
 cam.fov=360/PI*Math.atan(height/distance);cam.updateProjectionMatrix()
 if(s<.36)frame(cam,'plan',.87*(1-T.MathUtils.smoothstep(s,0,.29)),distance,0)
 else frame(cam,'loft',0,0,0)
}
function restore(){
 sky.visible=true;shell.visible=true
 if(shell.scale.y!==1||cut){shell.scale.y=1;cut=false;renderer.shadowMap.needsUpdate=true}
}
// The cutaway has its own lens. Pin the small displays to visible
// surfaces, including the right tablet rather than the space between them.
const mapPoints={plantpal:[11.97,1.48,3.9],deafconnect:[13.636,.848,4.78],museo:[11.16,1.43,6.88],
 peloton:[1.83,.71,8.42],cafe:[4.96,1.63,2.54],sway:[9.49,.806,6.716]}
function planPoint(id,point){
 const v=V(...anchor(id,mapPoints[id]??point)).project(lens)
 if(Math.abs(v.z)>1||Math.abs(v.x)>1||Math.abs(v.y)>1)return null
 return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
}
// Cache the bounds in local space. Most pointer moves miss all eleven
// boxes and never have to intersect the detailed interior.
const hitBoxes=new Map()
function localBounds(root){
 if(!hitBoxes.has(root)){
  hitBoxes.set(root,new T.Box3().setFromObject(root).applyMatrix4(root.matrixWorld.clone().invert()))
 }
 return hitBoxes.get(root)
}
// Leave room around the complete silhouette, especially when zoomed in.
function projectBounds(id,camera=lens){
 const root=items.get(id)
 const {min,max}=localBounds(root)
 const rect=new T.Box2()
 for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
  const v=V(x,y,z).applyMatrix4(root.matrixWorld).project(camera)
  rect.expandByPoint(new T.Vector2((1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2))
 }
 return new DOMRect(rect.min.x,rect.min.y,rect.max.x-rect.min.x,rect.max.y-rect.min.y)
}
function hoverItem(x,y,camera=lens){
 ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
 const box=new T.Box3()
 for(const root of items.values()){
  if(ray.ray.intersectsBox(box.copy(localBounds(root)).applyMatrix4(root.matrixWorld))){
   // Some browsers round a pointer to the corner of a CSS pixel. Test
   // the same pixel's centre too for small controls and narrow rims.
   return pick(x,y,camera)?.item || pick(Math.floor(x)+.5,Math.floor(y)+.5,camera)?.item
  }
 }
}
function pick(x,y,camera=lens){
 ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera)
 const hit=ray.intersectObjects(scene.children,true).find(({object})=>object.visible&&object.parent.visible&&object!==sky&&object.material!==ao&&!(object.material.isMeshBasicMaterial&&object.material.transparent))
 if(hit){
  let root=hit.object
  while(root.parent && root.parent!==scene)root=root.parent
  hit.point.item=items.get(root.name)===root?root.name:null
 }
 return hit?.point
}
function resize(){
 const pixels=innerWidth*innerHeight
 const budget=innerWidth<680?3900000:7200000
 renderer.setPixelRatio(Math.min(2,Math.max(1.4,devicePixelRatio),Math.sqrt(budget/pixels)))
 renderer.setSize(innerWidth,innerHeight,false)
 cam.aspect=innerWidth/innerHeight
}
function setFocus(x,y){
 if(x==null){manualFocus=null;return}
 ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},cam)
 const hits=ray.intersectObjects(scene.children,true)
 const hit=hits.find(h=>h.object.visible && h.object.parent.visible && h.object.material!==ao && h.object.material.opacity>.45)
 if(hit)manualFocus=T.MathUtils.clamp(-hit.point.applyMatrix4(cam.matrixWorldInverse).z,.38,42)
 return manualFocus
}
function canSeeBath(){
 return cam.position.x<4.15 && cam.position.z<4.8 && cam.position.z>2.5
}
function lensMode(on){apertureOn=on;if(!on)manualFocus=null}
function render(x,y,z,yaw,pitch,fov,selected,streamTime){
 restore();ceiling.visible=true
 cam.near=.035;cam.far=160;cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,0,'YXZ');cam.fov=fov;cam.updateProjectionMatrix()
 frame(cam,'loft',0,0,manualFocus!=null?.0024:.0015,selected?{root:items.get(selected),exclude:ao,streamTime}:null)
}
function project(p,range=5){
 const offset=V(...p).sub(cam.position),length=offset.length()
 if(length>range)return null
 ray.set(cam.position,offset.normalize())
 if(ray.intersectObjects(shell.children.concat(divider)).some(hit=>hit.distance<length-.14))return null
 let v=V(...p).project(cam);return v.z>1||v.z<0?null:[(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]}
function floor(x,y){let v=V(2*x/innerWidth-1,1-2*y/innerHeight,.3).unproject(cam).sub(cam.position);return v.y<0?cam.position.clone().addScaledVector(v,-cam.position.y/v.y):null}
await yieldFrame()
studioProps({items,steel,wood,porcelain,texture})
// All espresso accessories are authored around the same local bar datum.
const machine=items.get('cafe')
machine.position.add(V(.43,0,.13))
machine.userData.origin.copy(machine.position)
const setInterior=envelope({scene,shell,outline,wood,steel,marble,texture,ceiling})
updateSupport()
await yieldFrame()
resize();refineSurfaces(scene)
await yieldFrame()
applyIndirect({scene,items,sky,tower,ceiling,base,carpet,ao,shell,clerestory},visibility)
// The orange lamp is now decor. Add it after the baked receiver list,
// which originally excluded the movable lamp.
bedsideLamp(scene)
const setDaylight=reflectDaylight(scene,hdrProbes)
await yieldFrame()
time(0);reflect()
sky.visible=ceiling.visible=false;shell.scale.y=.32;cut=true
fit(0,.195,1,null,1440,960,156)
await yieldFrame()
reference(lens)
renderer.shadowMap.needsUpdate=true
return {canSeeBath,setFocus,walkCurve,gridPoint,metresToPixels,planPoint,projectBounds,hoverItem,insideHit:(x,y)=>hoverItem(x,y,cam),insideBounds:id=>projectBounds(id,cam),motion,lensMode,detailView,marker,onPlane,items,transform,anchor,descend,orbit,pick,renderer,fly,uncover,endFly,render,resize,project,time,canWalk,floor}
}
