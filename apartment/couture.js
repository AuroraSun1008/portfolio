import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'

const {cos,sin,PI,abs}=Math
const start=1.57+9*.114,end=1.57+31*.114+.115
function curve(t){
 const point=new T.Vector3(6.16+1.34*cos(t),0,4.86+1.47*sin(t))
 const normal=new T.Vector3(cos(t)/1.34,0,sin(t)/1.47).normalize()
 return {point,normal}
}

// Sweep a rounded, solid cross-section along the divider. The surface on each
// side tracks distance along its own ellipse rather than the angle parameter.
function panel(a,b,bottom,top,half,bevel,grain=0,shift=0){
 const variable=typeof top==='function'||typeof bottom==='function'
 const resolve=(f,t)=>typeof f==='function'?f(t):f
 const points=[],uv=[],normals=[],indices=[],profile=[]
 const count=Math.max(1,Math.ceil((b-a)*(variable?92:31)))
 for(let corner=0;corner<4;corner++){
  const x=(corner<2?1:-1)*(half-bevel)
  const high=corner===0||corner===3
  for(let k=0;k<=2;k++){
   const angle=(1-corner-k/2)*PI/2
   profile.push([shift+x+bevel*cos(angle),bevel*((high?-1:1)+sin(angle)),cos(angle),sin(angle),high?top:bottom])
  }
 }
 const n=profile.length
 const previous=[],dist=new Array(n).fill(0)
 for(let i=0;i<=count;i++){
  const t=a+(b-a)*i/count
  const {point,normal}=curve(t)
  const tangent=new T.Vector3(-normal.z,0,normal.x)
  profile.forEach(([offset,dy,nx,ny,edge],k)=>{
   const y=resolve(edge,t)+dy
   const p=point.clone().addScaledVector(normal,offset).setY(y)
   if(i)dist[k]+=p.distanceTo(previous[k])
   previous[k]=p
   points.push(p.x,p.y,p.z)
   const slope=typeof edge==='function' ? (edge(t+.0001)-edge(t-.0001))/(.0002*(Math.hypot(1.34*sin(t),1.47*cos(t))+offset)) : 0
   const face=normal.clone().multiplyScalar(nx).setY(ny).addScaledVector(tangent,-slope*ny).normalize()
   normals.push(face.x,face.y,face.z)
   // The long grain of this particular veneer runs horizontally in its image.
   if(abs(ny)>.7)uv.push(offset*1.47+grain,dist[k]*.76)
   else uv.push(y*.84,dist[k]*.76+grain)
   if(i){
    const u=(i-1)*n+k,v=(i-1)*n+(k+1)%n
    indices.push(u,u+n,v,v,u+n,v+n)
   }
  })
 }
 for(const isEnd of [false,true]){
  const t=isEnd?b:a,midY=(resolve(top,t)+resolve(bottom,t))/2
  const {point,normal}=curve(t)
  const tangent=new T.Vector3(-normal.z,0,normal.x).multiplyScalar(isEnd?1:-1)
  const center=points.length/3
  points.push(point.x+shift*normal.x,midY,point.z+shift*normal.z)
  normals.push(...tangent.toArray());uv.push(midY*.84,grain+shift*.76)
  profile.forEach(([offset,dy,,,edge],k)=>{
   const y=resolve(edge,t)+dy
   const p=point.clone().addScaledVector(normal,offset).setY(y)
   points.push(p.x,p.y,p.z);normals.push(...tangent.toArray())
   uv.push(y*.84,offset*.76+grain)
   const u=center+1+k,v=center+1+(k+1)%n
   if(isEnd)indices.push(center,v,u)
   else indices.push(center,u,v)
  })
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 return g
}

const curtainEnd=start+17*.038
function railPoint(u){
 const {point}=curve(start+(curtainEnd-start)*u)
 return point.add(new T.Vector3(.135,2.151,-.15))
}
function drape(){
 const points=[],indices=[],uv=[],colors=[]
 const cols=192,rows=32
 for(let j=0;j<=rows;j++){
  const v=j/rows
  let previous,s=0
  for(let i=0;i<=cols;i++){
   const u=i/cols
   const {normal}=curve(start+(curtainEnd-start)*u)
   const p=railPoint(u)
   // Folds pinch near the header, gradually relaxing into a fuller hem.
   const phase=PI*2*12*u+(1-v)*(.96*sin(u*23+v*4)+.21*sin(u*65+v*5))
   const fold=sin(phase)+.12*sin(phase*2)
   const fullness=.036+.011*(1-v)+.0035*sin(13*u+v*7)
   const sway=(1-v)*(.007*sin(15*u+v*7)+.009*sin(v*6))
   p.addScaledVector(normal,sway-fold*fullness)
   p.y=.029+v*2.102+.011*(1-v)*sin(phase+.65)+.004*sin(32*u)
   if(previous)s+=p.distanceTo(previous)
   previous=p
   points.push(p.x,p.y,p.z)
   uv.push(s*.6,p.y*.57)
   const depth=(.76+.26*fold)*(.95+.05*sin(11*u))*((i===0||i===cols||j===0||j===rows) ? .68 : 1)
   colors.push(depth,depth,depth)
   if(j&&i){
    const last=j*(cols+1)+i
    indices.push(last-cols-2,last-cols-1,last-1,last-1,last-cols-1,last)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setIndex(indices)
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 return g
}

export function atelier({scene,divider,wood,linen,steel}){
 function add(name,geometry,material,occludes=false){
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.castShadow=mesh.receiveShadow=true
  scene.add(mesh)
  if(occludes)divider.push(mesh)
 }
 // The rail returns to a full-height cabinet. Past the pleats its cornice
 // rolls down continuously into a narrow shelf, opening views to the bar.
 const drop=curtainEnd+.073,open=4.097
 const height=t=>{
  const x=Math.min(1,Math.max(0,(t-drop)/(open-drop)))
  return 2.2-1.09*x*x*x*(10-15*x+6*x*x)
 }
 const below=dy=>t=>height(t)-dy
 const panels=[],trim=[],shadow=[]
 const reveal=new T.MeshStandardMaterial({color:0x301e13,roughness:.54})
 const brass=steel.clone()
 brass.color.set(0xd8ab72);brass.roughness=.3
 const warm=new T.MeshStandardMaterial({color:0xffc779,emissive:0xffb558,emissiveIntensity:1.21,roughness:.51})
 const pos=(t,y,o=0)=>{
  const {point,normal}=curve(t)
  return point.addScaledVector(normal,o).setY(y)
 }
 const post=(t,lo,hi,offset,r)=>{
  const p=pos(t,(lo+hi)/2,offset)
  return new T.CylinderGeometry(r,r,hi-lo,16).translate(p.x,p.y,p.z)
 }
 // A recessed kick and a narrow shadow gap carry through the entire run.
 shadow.push(panel(start+.015,end-.015,.002,.086,.096,.003,0,.049))
 trim.push(panel(start+.009,end-.009,.084,.094,.118,.001,0,.049))
 shadow.push(panel(start+.003,end-.003,.094,.743,.123,.002,0,.049))
 const bays=[start,2.95,3.313,3.652,3.933,4.23,4.56,4.89,end]
 for(let i=1;i<bays.length;i++){
  const a=bays[i-1],b=bays[i]
  for(const [y,h] of [[.099,.484],[.489,.736]]){
   panels.push(panel(a+.0018,b-.0018,y,h,.137,.004,.37*i,.049))
  }
  // Fine brass thumb pulls on the dry side only.
  if(i>4){
   const t=(a+b)/2
   trim.push(panel(t-.042,t+.042,.683,.691,.014,.002,0,-.1))
  }
 }
 panels.push(panel(start,end,.746,.779,.15,.006,.76,.049))
 trim.push(panel(start,end,.737,.744,.133,.002,0,.049))
 // Lower doors remain straight-grained. The curved upper return is divided
 // into wider matching leaves on the outside, fine tambour on the inside.
 shadow.push(panel(start+.004,open-.003,.775,below(.033),.116,.002,0,.049))
 for(let i=0;i<6;i++){
  const t=start+(open-start)*i/6
  panels.push(panel(t+.0018,t+(open-start)/6-.0018,.783,below(.037),.013,.002,.27*i,.175))
 }
 const reeds=44
 for(let i=0;i<reeds;i++){
  const t=start+(open-start)*i/reeds
  panels.push(panel(t+.0016,t+(open-start)/reeds-.0016,.781,below(.035),.012,.005,.23*i,-.075))
 }
 // End cheeks meet the raised cover and conceal the substrate.
 panels.push(panel(start,start+.015,.778,below(.034),.133,.004,.16,.048))
 panels.push(panel(open-.019,open,.778,below(.034),.133,.004,.32,.048))
 panels.push(panel(start,end,below(.031),height,.146,.006,.12,.049))
 trim.push(panel(start,end,below(.036),below(.031),.138,.001,.14,.049))
 // Two inset brass pins support the free end without a continuous back.
 for(const t of [4.566,end-.064]){
  for(const o of [-.043,.149]){
   trim.push(post(t,.777,1.077,o,.008))
   for(const y of [.778,1.064])trim.push(post(t,y,y+.011,o,.016))
  }
 }
 add('Cabinet · bookmatched walnut',mergeGeometries(panels),wood,true)
 add('Cabinet · recessed frame',mergeGeometries(shadow),reveal,true)
 add('Shelf · concealed light',panel(open+.012,end-.023,1.069,1.075,.004,.001,0,-.061),warm)
 // Two cloth-bound monographs with a wrapped spine, inset paper block
 // and a tipped-in marker. The books sit between the shelf supports.
 const pages=[],jackets=[[],[]]
 const books=[[4.347,.779,.282,.037,.199,.018],[4.331,.816,.24,.031,.177,-.046]]
 books.forEach(([t,y,w,h,d,skew],i)=>{
  const p=pos(t,y,.039)
  const n=curve(t).normal
  const a=Math.atan2(-n.x,-n.z)+skew
  const local=(W,H,D,x,y,z)=>new T.BoxGeometry(W,H,D).translate(x,y,z).rotateY(a).translate(p.x,p.y,p.z)
  pages.push(local(w-.01,h-.006,d-.009,0,h/2,-.001))
  const cover=jackets[i]
  for(const dy of [.0015,h-.0015])cover.push(local(w,.003,d,0,dy,0))
  cover.push(local(w,h,.006,0,h/2,d/2-.003))
  for(const dx of [-.41,.41])trim.push(local(.002,h-.007,.002,w*dx,h/2,d/2))
  trim.push(local(.074,.003,.002,0,h/2,d/2))
 })
 add('Vellum',mergeGeometries(pages),new T.MeshStandardMaterial({color:0xeadabf,roughness:.87}),true)
 jackets.forEach((pieces,i)=>add('Clothbound volume '+(i+1),mergeGeometries(pieces),
  new T.MeshStandardMaterial({color:i?0xcd5628:0x1b2f39,roughness:.79}),true))
 // A single hand-built stoneware loop, with an eccentric central opening.
 const porcelain=new T.MeshPhysicalMaterial({color:0xe9d6b8,roughness:.41,clearcoat:.34,clearcoatRoughness:.24})
 const form=new T.TorusGeometry(.081,.026,13,64)
 const p=form.attributes.position
 for(let i=0;i<p.count;i++){
  const u=p.getX(i),v=p.getY(i),w=p.getZ(i),a=Math.atan2(v,u)
  p.setXYZ(i,u*.78+.18*v*v*10+.009*cos(a*2),Math.max(-.111,v*1.18),w+.012*sin(a*2))
 }
 form.computeVertexNormals()
 const foot=pos(4.838,.89,.057)
 form.rotateY(-.37).translate(foot.x,foot.y,foot.z)
 add('Ceramic study',form,porcelain,true)
 const path=new T.CatmullRomCurve3(Array.from({length:12},(_,i)=>railPoint(i/11)))
 trim.push(new T.TubeGeometry(path,52,.012,12,false))
 for(let i=0;i<=12;i++){
  const u=i/12,p=railPoint(u)
  const hook=curve(start+(curtainEnd-start)*u)
  // Captive brass glides with two short returns connecting the rail to the timber.
  if(i===0||i===12)trim.push(new T.TubeGeometry(new T.LineCurve3(p,hook.point.setY(p.y)),1,.006,8,false))
  trim.push(new T.TubeGeometry(new T.LineCurve3(p,p.clone().setY(2.109)),1,.004,8,false))
  const ring=new T.TorusGeometry(.017,.0037,6,12)
  ring.rotateY(Math.atan2(hook.normal.z,-hook.normal.x))
  trim.push(ring.translate(p.x,p.y-.005,p.z))
 }
 add('Brass beads and track',mergeGeometries(trim),brass)
 const textile=new T.MeshPhysicalMaterial({
  map:linen.map,normalMap:linen.normalMap,normalScale:new T.Vector2(.7,.7),
  roughnessMap:linen.roughnessMap,roughness:.95,side:T.DoubleSide,vertexColors:true,
  sheen:.62,sheenColor:0xeea745,sheenRoughness:.76
 })
 // Compensate for the blue threads of the shared linen albedo in linear light.
 textile.color.setRGB(2.12,.584,.046)
 add('Ochre pleating',drape(),textile,true)
}
