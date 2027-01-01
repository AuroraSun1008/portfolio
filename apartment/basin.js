import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import {bevel} from './furniture.js'

const {PI,sin,cos}=Math
const top=.772
const lathe=(points,n=48)=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),n)
const disc=(r,h,n=40)=>new T.CylinderGeometry(r,r,h,n)
const ring=(r,w,n=48)=>new T.TorusGeometry(r,w,6,n).rotateX(PI/2)
const rounded=(w,h,d,r)=>bevel(w,h,d,r).clone()
const solid=(color,roughness=.72,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})

// Each batch is a direct child. The project registry reparents only the
// plumbing, so a displaced or resized basin leaves the toiletries in place.
function kit(scene,name){
 const pieces=new Map()
 function place(material,geometry,x,y,z){
  if(!pieces.has(material))pieces.set(material,[])
  pieces.get(material).push(geometry.translate(x,top+y,z))
 }
 function finish(){
  for(const [mat,parts] of pieces){
   const mesh=new T.Mesh(parts.length===1?parts[0]:mergeGeometries(parts),mat)
   mesh.name=name+' · '+(mat.name||mat.type)
   mesh.castShadow=!mat.transparent;mesh.receiveShadow=true
   scene.add(mesh)
  }
 }
 return {place,finish}
}

// The large outer ellipse closes to a perfectly circular waste opening.
// The last section returns underneath the ceramic, leaving a real cavity.
function vitreous(){
 const profile=[
  [.032,0,1,.49],[.119,0,.66,.49],[.128,.0005,.65,.54],[.134,.003,.65,.61],
  [.138,.009,.65,.66],[.141,.012,.65,.7],[.168,.017,.65,.74],
  [.198,.026,.65,.79],[.223,.042,.65,.89],[.241,.061,.65,.94],
  [.255,.085,.65,.99],[.265,.111,.65,1],[.271,.136,.65,1],
  [.272,.149,.65,1],[.2718,.151,.65,1],[.2705,.1525,.65,1],
  [.268,.153,.65,1],[.2655,.1525,.65,1],[.264,.151,.65,1],
  [.2635,.148,.65,1],[.262,.135,.65,.98],[.255,.112,.65,.92],
  [.243,.089,.65,.86],[.226,.071,.65,.81],[.207,.059,.65,.8],
  [.184,.05,.65,.82],[.16,.044,.66,.87],[.12,.038,.71,.88],
  [.08,.034,.82,.89],[.046,.032,1,.87],[.039,.031,1,.76],
  [.034,.028,1,.52],[.032,.024,1,.41],[.032,0,1,.37]
 ]
 const g=lathe(profile,112),p=g.attributes.position,colors=[]
 for(let i=0;i<p.count;i++){
  const [,,ratio,ao]=profile[i%profile.length]
  p.setZ(i,p.getZ(i)*ratio)
  colors.push(ao,ao,ao)
 }
 g.computeVertexNormals()
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 return g
}

function contact(texture){
 const map=texture(128,128,g=>{
  const falloff=g.createRadialGradient(64,64,0,64,64,64)
  falloff.addColorStop(0,'#231405ee')
  falloff.addColorStop(.52,'#231405b0')
  falloff.addColorStop(.72,'#38210b43')
  falloff.addColorStop(1,'#38210b00')
  g.fillStyle=falloff;g.fillRect(0,0,128,128)
 })
 const m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 m.name='Contact occlusion'
 return m
}

function brushing(texture){
 const map=texture(320,256,(g,w,h)=>{
  let s=79
  const random=()=>((s=s*16807%2147483647)/2147483647)
  for(let y=0;y<h;y++){
   const grey=170+random()*70
   g.fillStyle='rgb('+grey+','+grey+','+grey+')';g.fillRect(0,y,w,1)
  }
  for(let i=0;i<1800;i++){
   g.fillStyle=i%2?'#ffffff21':'#20120920'
   g.fillRect(random()*w,random()*h,random()*80,1)
  }
 })
 map.colorSpace=T.NoColorSpace
 return map
}
function tops(texture){
 const material=solid(0xffffff,.26)
 material.map=texture(512,256,g=>{
  g.fillStyle='#f6f0e7';g.fillRect(0,0,512,256)
  g.fillStyle='#252421';g.textAlign='center';g.font='bold 133px Georgia'
  g.fillText('H',128,172);g.fillText('C',384,172)
  for(let i=0;i<2;i++){
   g.beginPath();g.arc(i*256+128,128,111,0,PI*2)
   g.strokeStyle=i?'#637b8c':'#a55c3f';g.lineWidth=11;g.stroke()
  }
 })
 return material
}

export function basin(scene,steel,porcelain,texture){
 const {place,finish}=kit(scene,'Basin')
 const ceramic=porcelain.clone()
 ceramic.name='Vitreous china';ceramic.vertexColors=true
 ceramic.color.set(0xfffcf6);ceramic.roughness=.126
 ceramic.clearcoat=.96;ceramic.clearcoatRoughness=.07
 const nickel=steel.clone()
 nickel.name='Satin nickel';nickel.color.set(0xede5d7)
 nickel.roughnessMap=brushing(texture);nickel.roughness=.305;nickel.metalness=.935
 const bright=solid(0xf1ebe3,.125,.95),recess=solid(0x201c19,.52,.36)
 bright.name='Polished edges';recess.name='Valve seals'
 const satin=tops(texture)
 const cx=2.94,cz=4.31
 place(ceramic,vitreous(),cx,0,cz)
 // Recessed strainer, annular slot and spring-loaded push plug.
 place(recess,disc(.032,.019),cx,.010,cz)
 place(nickel,lathe([[.029,.005],[.031,.005],[.032,.024],[.039,.030],
  [.039,.031],[.037,.0325],[.033,.0325],[.028,.027],[.028,.012],[.029,.005]],64),cx,0,cz)
 place(recess,disc(.029,.002),cx,.026,cz)
 place(bright,lathe([[0,.018],[.009,.018],[.009,.033],[.026,.033],
   [.0275,.034],[.027,.036],[.023,.037],[.016,.0377],[0,.038]],64),cx,0,cz)
 place(bright,ring(.037,.0012),cx,.0315,cz)
 // Overflow aperture in the rear wall, tilted with the bowl.
 place(bright,ring(.0105,.0018,36).rotateX(-1.174),cx,.113,4.4752)
 place(recess,disc(.0105,.0016).rotateX(-1.174),cx,.113,4.475)
 // Rear-offset mounting keeps the neck completely outside the glazed rim.
 const x=3.165,z=4.479
 place(recess,disc(.041,.002),x,.001,z)
 place(nickel,lathe([[.039,.001],[.041,.003],[.041,.007],[.040,.009],
   [.031,.012],[.029,.014],[.027,.018],[.027,.088],[.026,.092],
   [.022,.095],[.020,.098],[.020,.119],[.018,.123]]),x,0,z)
 for(const [r,y] of [[.04,.008],[.027,.024],[.026,.09],[.02,.111]])place(bright,ring(r,.0014),x,y,z)
 // Pop-up lift rod behind the riser, with a sliding sleeve and turned knob.
 const rodX=x+.029,rodZ=z+.013
 place(nickel,disc(.009,.043,20),rodX,.031,rodZ)
 place(bright,disc(.0035,.097,20),rodX,.084,rodZ)
 place(bright,lathe([[.004,0],[.007,.001],[.011,.005],[.011,.01],[.009,.012],[0,.013]],28),rodX,.13,rodZ)
 // Tangent-continuous gooseneck with a straight inlet and a vertical outlet.
 const tipX=2.959,tipZ=4.316
 const path=new T.CurvePath()
 const V=(u,y)=>new T.Vector3(x+(tipX-x)*u,y,z+(tipZ-z)*u)
 path.add(new T.LineCurve3(V(0,.119),V(0,.235)))
 path.add(new T.CubicBezierCurve3(V(0,.235),V(0,.39),V(1,.39),V(1,.269)))
 path.add(new T.LineCurve3(V(1,.269),V(1,.253)))
 place(nickel,new T.TubeGeometry(path,78,.0175,22,false),0,0,0)
 place(bright,ring(.0175,.0013),x,.124,z)
 place(recess,ring(.0177,.0012),tipX,.259,tipZ)
 place(bright,lathe([[.012,.258],[.012,.239],[.013,.236],[.017,.236],
  [.0185,.238],[.0185,.255],[.018,.258],[.017,.259]]),tipX,0,tipZ)
 place(recess,disc(.012,.003),tipX,.241,tipZ)
 for(let n=-3;n<=3;n++){
  const length=2*Math.sqrt(.011**2-(.003*n)**2)
  place(nickel,new T.BoxGeometry(length,.0008,.0008),tipX,.239,tipZ+.003*n)
  place(nickel,new T.BoxGeometry(.0008,.0008,length),tipX+.003*n,.239,tipZ)
 }
 // Matched hot and cold cartridges: turned feet, grip flutes, porcelain
 // temperature inserts and broad outward-facing paddle levers.
 for(const side of [-1,1]){
  const X=cx+side*.333,Z=4.281
  place(recess,disc(.04,.002),X,.001,Z)
  place(nickel,lathe([[.039,.001],[.04,.003],[.04,.007],[.039,.009],
    [.031,.012],[.024,.015],[.021,.021],[.021,.046],[.019,.05],[0,.05]]),X,0,Z)
  place(bright,disc(.014,.015),X,.054,Z)
  const grip=lathe([[0,.057],[.022,.057],[.025,.06],[.026,.064],[.026,.085],
    [.025,.09],[.022,.093],[.017,.094],[0,.094]],96)
  const p=grip.attributes.position
  for(let j=0;j<p.count;j++){
   const k=j%2&&p.getY(j)<.087?.959:1
   p.setXYZ(j,p.getX(j)*k,p.getY(j),p.getZ(j)*k)
  }
  grip.computeVertexNormals();place(nickel,grip,X,0,Z)
  for(const [r,y] of [[.039,.008],[.021,.046],[.024,.06],[.017,.094]])place(bright,ring(r,.0013),X,y,Z)
  const cap=new T.CircleGeometry(.0165,44)
  const uv=cap.attributes.uv
  for(let k=0;k<uv.count;k++)uv.setX(k,(uv.getX(k)+(side<0?1:0))*.5)
  place(satin,cap.rotateZ(PI).rotateX(-PI/2),X,.0943,Z)
  place(nickel,rounded(.085,.011,.017,.005),X+.06*side,.078,Z)
  place(bright,rounded(.035,.0115,.0176,.005),X+.088*side,.078,Z)
 }
 finish()
}

function paperLabels(texture){
 const paper=solid(0xfdf8ed,.76)
 paper.name='Cotton paper'
 paper.map=texture(1536,640,g=>{
  for(let i=0;i<2;i++){
   g.save();g.translate(768*i,0)
   g.fillStyle=i?'#efe3cd':'#eee6d4';g.fillRect(0,0,768,640)
   g.fillStyle='#251c18';g.textAlign='center'
   g.font='bold 25px Arial';g.fillText('S U N    /    B A T H     N °  0'+(i+1),384,90)
   g.font='italic 82px Georgia';g.fillText(i?'Hand Balm':'Hand Wash',384,240)
   g.fillRect(86,292,596,4)
   g.font='38px Georgia';g.fillText(i?'Oat & Iris':'Cedar & Neroli',384,373)
   g.font='25px Arial';g.fillText(i?'S O F T E N I N G':'P U R I F Y I N G',384,442)
   g.fillRect(86,487,596,2)
   g.font='bold 26px Arial';g.fillText('300 mL    ·    10.1 FL OZ',384,564)
   g.restore()
  }
 })
 return paper
}
export function apothecary(scene,steel,porcelain,texture){
 const {place,finish}=kit(scene,'Apothecary')
 const amber=new T.MeshPhysicalMaterial({color:0x582510,roughness:.19,clearcoat:.67,clearcoatRoughness:.076,
  metalness:.32,envMapIntensity:1.08})
 const glass=new T.MeshPhysicalMaterial({color:0xb97640,roughness:.072,metalness:.76,clearcoat:1,
  transparent:true,opacity:.29,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.23})
 const black=new T.MeshPhysicalMaterial({color:0x242120,roughness:.37,clearcoat:.34})
 const paper=paperLabels(texture),shade=contact(texture)
 const tray=porcelain.clone();tray.color.set(0xcdb9a0);tray.roughness=.43
 place(tray,rounded(.256,.016,.142,.007),2.35,.008,4.431)
 for(const side of [-1,1]){
  place(tray,rounded(.251,.01,.009,.004),2.35,.018,4.431+side*.065)
  place(tray,rounded(.009,.01,.128,.004),2.35+side*.121,.018,4.431)
 }
 for(let i=0;i<2;i++){
  const X=2.294+.112*i,Z=4.435-.008*i,A=2.575+.21*i
  const part=(mat,g,y=0,front=0)=>place(mat,g.rotateY(A),X+sin(A)*front,y+.016,Z+cos(A)*front)
  part(shade,new T.PlaneGeometry(.116,.116).rotateX(-PI/2),.0004)
  const profile=[[0,0],[.032,0],[.038,.002],[.041,.006],[.042,.015],[.042,.124],
   [.041,.132],[.038,.138],[.034,.142],[.025,.147],[.019,.148],[.018,.151],[.018,.161],[0,.161]]
  part(amber,lathe(profile).scale(.941,.978,.941))
  part(glass,lathe(profile));part(glass,ring(.039,.002),.005)
  const label=new T.CylinderGeometry(.0423,.0423,.079,34,1,true,-1.185,2.37)
  const uv=label.attributes.uv
  for(let v=0;v<uv.count;v++)uv.setX(v,(i+.99*uv.getX(v)+.005)*.5)
  part(paper,label,.074)
  const closure=lathe([[0,0],[.02,0],[.022,.002],[.022,.023],[.019,.026],[0,.026]],80)
  const p=closure.attributes.position
  for(let v=0;v<p.count;v++){
   const factor=(Math.floor(v/6)%2) ? .966 : 1
   p.setXYZ(v,p.getX(v)*factor,p.getY(v),p.getZ(v)*factor)
  }
  closure.computeVertexNormals();part(black,closure,.151)
  part(steel,ring(.0215,.00085),.153)
  part(black,disc(.008,.025,24),.185)
  part(black,disc(.015,.011,28),.198)
  part(black,rounded(.018,.009,.058,.004).rotateX(.13),.196,.022)
  part(black,disc(.005,.01,20),.189,.046)
 }
 finish()
}
