import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import {bevel} from './furniture.js'

const {PI,sin,cos}=Math
const ink=0x201e1f,paper=0xf3e8cd,red=0xc13b24,blue=0x19308c
const bindings=[
 ['FORMA',ink],['Studies in Red',red],['SILENCE',paper],['Paper & Light',0xbfa288],
 ['SPACE',blue],['Moderne',0xe3cfb0],['POINT / LINE',ink],['THE CITY',0x7f2b1c],
 ['Objects',paper],['VOLUME',0x272323],['Process',paper],['Movements',red],['MONO',ink]
]

function gather(scene,name){
 const batches=new Map()
 function put(m,g,color){
  if(!batches.has(m))batches.set(m,[])
  if(color!=null){
   const tint=new T.Color(color),n=g.attributes.position.count,rgb=new Float32Array(n*3)
   for(let i=0;i<n;i++)tint.toArray(rgb,i*3)
   g.setAttribute('color',new T.BufferAttribute(rgb,3))
  }
  batches.get(m).push(g)
 }
 function finish(){
  const root=new T.Group();root.name=name
  for(const [m,parts] of batches){
   const mesh=new T.Mesh(mergeGeometries(parts),m)
   mesh.name=name;mesh.castShadow=!m.isMeshBasicMaterial;mesh.receiveShadow=true
   root.add(mesh)
  }
  scene.add(root)
 }
 return {put,finish}
}

function jacket(texture){
 const atlas=texture(1024,1536,g=>{
  g.textBaseline='middle'
  for(const [i,[title,c]] of bindings.entries()){
   const y=i*64,light=c===paper||c===0xbfa288||c===0xe3cfb0
   g.fillStyle='#'+c.toString(16).padStart(6,'0');g.fillRect(0,y,1024,64)
   g.fillStyle=light?'#211916':'#fff1dc'
   g.font=i%2?'italic 46px Georgia':'bold 43px Arial'
   g.fillText(title,76,y+33)
   g.font='bold 19px Arial';g.fillText('APT. SUN',743,y+33)
   g.fillRect(878,y+9,2,46);g.fillRect(885,y+9,2,46)
   g.font='bold 29px Arial';g.fillText(String(i+1).padStart(2,'0'),927,y+33)
  }
  g.save();g.translate(0,848)
  g.fillStyle='#efe1c4';g.fillRect(0,0,1024,688)
  g.fillStyle='#161819';g.font='bold 148px Arial';g.fillText('MONO',43,111)
  g.font='bold 26px Arial';g.fillText('ARCHIVE OF FORMS',695,75);g.fillText('APT. SUN      VOL. 03',695,117)
  g.fillRect(47,200,925,4)
  g.beginPath();g.arc(248,429,189,0,2*PI);g.fill()
  g.fillStyle='#eb4b19';g.fillRect(244,237,307,383)
  g.fillStyle='#182981';g.beginPath();g.arc(564,430,193,-PI/2,PI/2);g.fill()
  g.fillStyle='#171612'
  for(let i=0;i<9;i++)g.fillRect(797+20*i,237,8,383)
  g.restore()
 })
 atlas.anisotropy=8
 return new T.MeshStandardMaterial({map:atlas,roughness:.72})
}

// Keep the same bindery profile on both shelves. Local y is the spine
// thickness, with the label on the +z edge and the boards on either face.
export function editions(scene,steel,texture){
 const {put,finish}=gather(scene,'Bound editions')
 const board=new T.MeshStandardMaterial({vertexColors:true,roughness:.78})
 const page=new T.MeshStandardMaterial({vertexColors:true,roughness:.88})
 const print=jacket(texture)
 function book(id,x,y,z,w,h,d,angle,standing){
  const color=bindings[id][1]
  function add(m,g,tint){
   if(standing)g.rotateZ(-PI/2).rotateY(PI)
   g.rotateY(angle).translate(x,y,z)
   put(m,g,tint)
  }
  const pages=bevel(w-.006,h-.0044,d-.006,.0012).clone()
  add(page,pages,id%3===0?0xe8d4ad:0xfff0d9)
  for(const side of [-1,1]){
   add(board,bevel(w,.0022,d,.00069).clone().translate(0,side*(h/2-.0011),0),color)
  }
  add(board,bevel(w,h,.009,.0033).clone().translate(0,0,d/2-.0035),color)
  const spine=new T.PlaneGeometry(w-.006,h-.005)
  const st=spine.attributes.uv
  for(let j=0;j<st.count;j++)st.setY(j,1-(id*64+61-st.getY(j)*58)/1536)
  add(print,spine.translate(0,0,d/2+.0012))
  // Quarter-depth bands pick out the folded signatures on the fore-edge.
  for(let j=1;j<4;j++){
   const band=new T.BoxGeometry(w-.008,.0003,.0002).translate(0,(h-.005)*(j/4-.5),-.5*d+.003)
   add(page,band,0xb9a385)
  }
  if(id===12){
   const face=new T.PlaneGeometry(w-.003,d-.003)
   const uv=face.attributes.uv
   for(let j=0;j<uv.count;j++)uv.setY(j,(uv.getY(j)*682+3)/1536)
   add(print,face.rotateX(-PI/2).translate(0,h/2+.0002,0))
  }
 }
 // Vertical line occupies x=11.985..12.296, resting on the .69 m console.
 let x=11.985
 for(const [i,width] of [.039,.027,.03,.023,.031,.035,.019,.039,.025,.027].entries()){
  const height=.31+.084*(.5+.5*cos(1.23*i)),depth=.29+.034*sin(i*2.4)
  book(i,x+width/2,.69+height/2,6.532+.01*cos(i*4)+depth/2,
   height,width,depth,0,true)
  x+=width+.0018
 }
 // The desk stack sits to the left of both interactive tablets.
 let level=.83
 for(const [i,h] of [.029,.037,.025].entries()){
  book(10+i,12.779+i*.015,level+h/2,4.344+i*.012,.26-i*.004,h,.176-i*.004,-.39+i*.16,false)
  level+=h
 }
 finish()
}

export function lamps(scene,steel,bulb){
 const {put,finish}=gather(scene,'Opaline')
 const brass=steel.clone();brass.color.set(0xb58a59);brass.metalness=.79;brass.roughness=.24
 const satin=steel.clone();satin.color.set(0xe2dacf);satin.roughness=.27
 const opal=bulb.clone()
 opal.color=bulb.color
 opal.vertexColors=true
 // Keep tint coupled to the room's daylight control. The lower part of
 // each globe glows around the socket and fades towards the opal crown.
 for(const [x,y,z,r] of [[8.29,.69,6.7,.15],[14.15,.83,4.98,.155]]){
  function turn(m,profile){
   const g=new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),48)
   put(m,g.translate(x,y,z))
  }
  turn(brass,[[0,.0001],[.078,.0001],[.082,.002],[.082,.007],[.079,.009],[0,.009]])
  turn(satin,[[0,.008],[.084,.008],[.09,.011],[.094,.016],[.094,.023],
   [.09,.029],[.077,.034],[.058,.037],[.046,.041],[.036,.049],[.029,.061],
   [.024,.081],[.022,.126],[.025,.151],[.034,.163],[.05,.17],[.056,.176],[.056,.185],[0,.185]])
  turn(brass,[[.056,.178],[.058,.18],[.058,.186],[.054,.19],[0,.19]])
  turn(brass,[[.024,.068],[.027,.069],[.027,.073],[.024,.074]])
  const globe=new T.SphereGeometry(r,56,40)
  const p=globe.attributes.position,colors=[]
  for(let j=0;j<p.count;j++){
   const h=p.getY(j)/r,t=.76+.17*(1-h)+.09*Math.exp(-((h+.35)**2)*7)
   colors.push(t,t*(.93+.06*h),t*(.84+.14*h))
  }
  globe.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  globe.scale(1,.91,1);put(opal,globe.translate(x,y+.314,z))
  // A tiny radial switch with a knurled cap.
  const button=new T.CylinderGeometry(.006,.006,.019,20).rotateX(PI/2)
  put(brass,button.translate(x,y+.061,z+.033))
 }
 finish()
}
