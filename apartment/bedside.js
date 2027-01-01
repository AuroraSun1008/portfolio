import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {bevel} from './furniture.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'

const half=Math.PI*.5
const block=(w,h,d,r)=>bevel(w,h,d,r).clone()
const paint=(color,roughness=.7,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
function canvas(w,h,draw){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 draw(el.getContext('2d'))
 const map=new T.CanvasTexture(el)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return map
}
function batches(scene,name){
 const parts=new Map()
 function add(mat,geo,x,y,z,yaw=0){
  if(!parts.has(mat))parts.set(mat,[])
  geo.rotateY(yaw).translate(x,y,z)
  parts.get(mat).push(geo)
 }
 function finish(){
  for(const [mat,list] of parts){
   const m=new T.Mesh(list.length===1?list[0]:mergeGeometries(list),mat)
   m.name=name+' '+mat.name
   m.castShadow=!mat.transparent;m.receiveShadow=true
   scene.add(m)
  }
 }
 return {add,finish}
}

// Faded wool, woven with a small floral repeat and palmettes set between
// alternating guard borders. The noise represents wear in the pile.
function carpet(){
 return canvas(1024,1024,c=>{
  const flax='#ddcbb0',earth='#8a6450',sky='#797569',madder='#ab775c',warm='#c5a384'
  let seed=63
  const random=()=>((seed=seed*16807%2147483647)/2147483647)
  const rect=(n,color)=>{c.fillStyle=color;c.fillRect(n,n,1024-2*n,1024-2*n)}
  const diamond=(x,y,r,h,color)=>{
   c.fillStyle=color;c.beginPath()
   c.moveTo(x-r,y);c.lineTo(x,y-h);c.lineTo(x+r,y);c.lineTo(x,y+h);c.fill()
  }
  const bloom=(x,y,r,color)=>{
   c.save();c.translate(x,y)
   for(let i=0;i<8;i++){
    c.rotate(Math.PI/4)
    diamond(0,r*.55,r*.22,r*.47,i%2?color:flax)
   }
   diamond(0,0,r*.46,r*.46,earth)
   diamond(0,0,r*.24,r*.24,warm)
   c.restore()
  }
  rect(0,earth);rect(5,flax);rect(17,madder);rect(22,warm)
  rect(30,sky);rect(34,earth);rect(92,flax);rect(99,sky);rect(104,flax)
  rect(114,madder);rect(120,warm)
  for(let k=0;k<4;k++){
   for(let x=64;x<966;x+=56){
    diamond(x,63,31,27,madder);bloom(x,63,22,sky)
    diamond(x+28,63,10,16,flax);diamond(x+28,63,5,10,sky)
   }
   for(let x=14;x<1010;x+=12)diamond(x,11,5,4,sky)
   for(let x=110;x<917;x+=18)diamond(x,109,8,4,earth)
   c.translate(1024,0);c.rotate(half)
  }
  for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
   const x=512+i*60,y=512+j*60
   if((i+j)%2){
    diamond(x,y,13,20,flax);diamond(x,y,8,14,sky)
   }else{
    diamond(x,y,38,39,earth);diamond(x,y,34,35,j%2?sky:madder)
    bloom(x,y,26,j%2?madder:warm)
   }
  }
  for(const [r,col] of [[266,earth],[248,flax],[234,sky],[200,madder],[149,earth]])diamond(512,512,r,r,col)
  bloom(512,512,116,warm)
  c.fillStyle='#dfcbb458';c.fillRect(0,0,1024,1024)
  for(let i=0;i<64000;i++){
   c.fillStyle=random()>.5?'#543a2a23':'#fffbe537'
   c.fillRect(random()*1024,random()*1024,2+random()*9,1+random())
  }
  for(let i=0;i<1024;i+=3){
   c.fillStyle='#fffbe524';c.fillRect(i,0,1,1024)
   c.fillStyle='#543a2a1c';c.fillRect(0,i,1024,1)
  }
 })
}
function cover(){
 return canvas(512,640,c=>{
  c.fillStyle='#e6d6bf';c.fillRect(0,0,512,640)
  c.fillStyle='#2c2421';c.font='bold 80px Arial';c.fillText('OBJECTS',40,165)
  c.font='24px Arial';c.fillText('DESIGN    /    VOL. 06',44,65)
  c.beginPath();c.arc(254,395,176,.53,Math.PI+.53);c.fill()
  c.fillStyle='#a04726';c.beginPath();c.arc(270,371,176,Math.PI+.53,.53);c.fill()
  c.fillStyle='#564e4440';c.fillRect(18,0,5,640)
 })
}
export function nightTable(scene,maps){
 const {add,finish}=batches(scene,'Walnut nightstand')
 const rug=paint(0xefdacd,.97)
 rug.map=carpet();rug.normalMap=maps.rough_linen.normalMap;rug.normalScale.setScalar(.84)
 add(rug,block(2.43,.038,2.44,.013),2.43,.023,6.95)
 const wood=maps.american_walnut_veneer,legs=paint(0x271c19),brass=paint(0xe0b47d,.27,.88)
 const paper=paint(0xf4e3cc),leather=paint(0x823d30)
 const x=1.42,z=6.89
 add(legs,block(.447,.113,1.72,.023),x,.095,z)
 add(wood,block(.502,.375,1.83,.032),x-.009,.329,z)
 add(legs,block(.504,.015,1.847,.006),x,.511,z)
 add(wood,block(.54,.036,1.88,.017),x,.532,z)
 add(legs,block(.016,.317,1.732,.007),1.662,.322,z)
 for(let n=-1;n<=1;n++){
  const at=z+n*.574
  add(wood,block(.023,.306,.562,.01),1.676,.322,at)
  for(let j=-8;j<=8;j++)add(wood,new T.CylinderGeometry(.014,.014,.283,9),1.679,.322,at+j*.031)
  for(const s of [-1,1])add(brass,new T.CylinderGeometry(.006,.006,.032,10).rotateZ(half),1.702,.389,at+s*.056)
  add(brass,new T.CylinderGeometry(.0065,.0065,.159,16).rotateX(half),1.719,.389,at)
 }
 // Two volumes with separate endpapers, boards, and a rounded cloth spine.
 for(let i=0;i<2;i++){
  const a=i?1.51:1.71,w=i?.193:.21,d=i?.247:.28,y=i?.602:.569
  const binding=i?paper:leather
  add(paper,block(w-.006,.026,d-.01,.003),1.394,y,6.943,a)
  for(const s of [-1,1])add(binding,block(w,.004,d,.0017),1.394,y+s*.015,6.943,a)
  add(binding,new T.CylinderGeometry(.016,.016,d,20).rotateX(half),
    1.394-.5*w*Math.cos(a),y,6.943+.5*w*Math.sin(a),a)
 }
 const book=paint(0xffffff);book.map=cover()
 add(book,new T.PlaneGeometry(.192,.246).rotateX(-half),1.394,.6195,6.943,1.51)
 finish()
}

function labels(){
 return canvas(1536,512,c=>{
  for(let i=0;i<3;i++){
   c.save();c.translate(i*512,0)
   c.fillStyle=['#f3e5cd','#272220','#e9d8bd'][i];c.fillRect(0,0,512,512)
   c.fillStyle=i===1?'#f9dcb1':'#2e251e'
   c.strokeStyle='#c29861';c.lineWidth=5;c.strokeRect(16,16,480,480)
   c.textAlign='center';c.font='34px Georgia';c.fillText('N°  0'+(i+1),256,100)
   c.font='italic 82px Georgia';c.fillText(['Ambre','Néroli','Bois'][i],256,230)
   c.fillRect(226,285,60,3)
   c.font='bold 26px Arial';c.fillText('P A R F U M S',256,369)
   c.font='24px Georgia';c.fillText('EAU DE PARFUM',256,439)
   c.restore()
  }
 })
}
function turned(profile,n=42){
 return new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n)
}
export function scent(scene,maps){
 const {add,finish}=batches(scene,'Parfums')
 const glass=new T.MeshPhysicalMaterial({color:0xfff4e1,roughness:.052,ior:1.53,
   metalness:.85,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:2.1,transparent:true,depthWrite:false,opacity:.35,side:T.DoubleSide})
 const gilt=paint(0xedc48a,.18,.95),chrome=paint(0xece6e3,.16,.99)
 const ebony=new T.MeshPhysicalMaterial({color:0x1e1817,roughness:.18,clearcoat:.67})
 gilt.envMapIntensity=1.65;chrome.envMapIntensity=1.5
 const label=paint(0xffffff,.64);label.map=labels()
 const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(128,128,c=>{
  const radial=c.createRadialGradient(64,64,0,64,64,64)
  radial.addColorStop(0,'#281300ca');radial.addColorStop(.6,'#211100a6');radial.addColorStop(1,'#22110800')
  c.fillStyle=radial;c.fillRect(0,0,128,128)
 })})
 const juice=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.29,roughness:.15,clearcoat:.9,clearcoatRoughness:.11})
 for(let i=0;i<3;i++){
  // Face the approach from the bedroom. Each silhouette has its own
  // shoulders and heavy glass heel, plus a separate tinted liquid volume.
  const a=[1.64,1.88,2.11][i],x=1.44+(i-1)*.084,z=7.56+(i-1)*.119
  const place=(m,g,y=0,f=0)=>{
   add(m,g,x+f*Math.sin(a),.55+y,z+f*Math.cos(a),a)
  }
  const rim=(m,r,t,y)=>place(m,new T.TorusGeometry(r,t,5,40).rotateX(half),y)
  const r=[.052,.047,.053][i],h=[.138,.163,.122][i]
  place(shade,new T.PlaneGeometry(3.1*r,3.1*r).rotateX(-half),.0006)
  const outline=[[0,.002],[r-.007,.002],[r-.003,.003],[r,.009],[r,.018],[r,h-.027],
   [r-.002,h-.015],[r-.008,h-.008],[r-.018,h-.003],[.021,h],[.019,h+.006],[.019,h+.019],[0,h+.019]]
  const bottle=turned(outline,i===2?16:48)
  place(glass,bottle)
  rim(glass,r-.003,.0025,.007)
  rim(glass,r-.002,.0016,.017)
  const liquid=turned([[0,.017],[r-.01,.017],[r-.006,.021],[r-.004,.026],
    [r-.004,h-.034],[r-.006,h-.023],[r-.009,h-.018],[0,h-.019]],i===2?16:48)
  const color=new T.Color([0xd77e20,0xf6b640,0x932f18][i]),tints=[]
  const pos=liquid.attributes.position
  for(let k=0;k<pos.count;k++){
   const y=pos.getY(k)/h
   const value=.23+1.66*Math.sin(Math.PI*y)**2+.16*Math.cos(5*Math.atan2(pos.getX(k),pos.getZ(k)))
   tints.push(color.r*value,color.g*value,color.b*value)
  }
  liquid.setAttribute('color',new T.Float32BufferAttribute(tints,3))
  place(juice,liquid)
  const tag=new T.CylinderGeometry(r+.0006,r+.0006,.059,24,1,true,-.67,1.34)
  const uv=tag.attributes.uv
  for(let n=0;n<uv.count;n++)uv.setX(n,(i+.005+.99*uv.getX(n))/3)
  place(label,tag,h*.495)
  place(i===1?chrome:gilt,turned([[0,0],[.021,0],[.022,.002],[.022,.014],[.02,.016],[0,.016]],36),h+.004)
  rim(gilt,.022,.0011,h+.007)
  if(i===1){
   // Uncapped atomizer, exposed silver collar, actuator and recessed nozzle.
   place(chrome,turned([[0,0],[.008,0],[.008,.009],[.015,.009],[.015,.028],[.013,.03],[0,.03]],36),h+.019)
   place(ebony,new T.CylinderGeometry(.004,.004,.0014,16).rotateX(half),h+.038,.0151)
   place(gilt,new T.CylinderGeometry(.0015,.0015,.0017,12).rotateX(half),h+.038,.0153)
  }else if(i===0){
   place(ebony,turned([[0,0],[.022,0],[.031,.003],[.033,.01],[.033,.045],[.031,.048],[.023,.05],[0,.05]]),h+.021)
   rim(gilt,.033,.0012,h+.029)
   place(gilt,new T.CylinderGeometry(.018,.018,.0018,32),h+.071)
  }else{
   const cap=turned([[0,0],[.023,0],[.031,.004],[.032,.008],[.032,.041],[.027,.045],[0,.045]],96)
   const p=cap.attributes.position
   for(let j=0;j<p.count;j++){
    const k=j%2?.967:1
    p.setXYZ(j,k*p.getX(j),p.getY(j),k*p.getZ(j))
   }
   cap.computeVertexNormals()
   place(gilt,cap,h+.021);rim(ebony,.026,.001,h+.066)
  }
 }
 finish()
}
