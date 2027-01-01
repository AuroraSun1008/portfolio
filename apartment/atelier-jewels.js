// All dimensions in cm. Local +Z points away from the chest.
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
const V=(...p)=>new T.Vector3(...p), pi=Math.PI, tau=2*pi
function part(parent,name){
 const o=new T.Group();o.name=name;parent.add(o);return o
}
// Bake the individually oriented links into a mesh per material per necklace.
function workshop(parent){
 const sets=new Map()
 function place(geometry,material,p,rot){
  const g=geometry.clone();g.deleteAttribute('uv')
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  if(rot)g.applyQuaternion(rot)
  g.translate(...p)
  if(!sets.has(material))sets.set(material,[])
  sets.get(material).push(g)
 }
 function finish(){
  for(const [material,set] of sets){
   const g=mergeGeometries(set)
   const o=new T.Mesh(g,material);o.name=material.name;parent.add(o)
   set.forEach(g=>g.dispose())
  }
 }
 return {place,finish}
}
function alloy(name,color,roughness,metalness){
 const m=new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
 m.name=name;return m
}
function crystal(){
 const vertices=[],shades=[]
 function facet(a,b,c,k){
  vertices.push(...a,...b,...c)
  const col=new T.Color([0xeefcff,0x8296ba,0xffffff,0xfaffff,0x465980,0xd5e7ff,0xffffff,0xbac7d4][k%8])
  for(let j=0;j<3;j++)shades.push(...col.toArray())
 }
 const ring=(r,i,z,off=0)=>[r*Math.cos((i+off)*pi/4),r*Math.sin((i+off)*pi/4),z]
 for(let i=0;i<8;i++){
  const a=ring(.087,i,.09),b=ring(.087,i+1,.09),c=ring(.045,i,.124,.5),d=ring(.045,i-1,.124,.5)
  facet(a,b,c,i*3);facet(a,c,d,7-i);facet(c,d,[0,0,.124],2);facet(a,[0,0,0],b,i+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 g.computeVertexNormals();return g
}
function ring(r,t,stretch=1){
 return new T.TorusGeometry(r,t,5,12).scale(stretch,1,1)
}
export function necklaces(body,chestZ){
 const silver=alloy('Rhodium | polished silver',0xe6ecf4,.2,.89)
 const cut=alloy('Pavé | brilliant cuts',0xffffff,.075,.32)
 cut.vertexColors=true;cut.emissive.set(0x565d6d);cut.envMapIntensity=1.42
 const collet=new T.CylinderGeometry(.1,.085,.096,12).rotateX(pi/2),stone=crystal(),claw=new T.SphereGeometry(.019,6,4)
 const ball=new T.SphereGeometry(.063,9,6)
 const chain=ring(.059,.0175,1.47)
 const face=V(0,0,1)
 const rise=(x,y)=>chestZ(x,y)+.095
 function chainHalf(s,anchor,long,place){
  const pts=[anchor]
  for(let i=1;i<=28;i++){
   const t=i/28
   const bend=long?Math.pow(Math.sin(t*1.29)/.961,.67):Math.pow(t,.79)
   const x=s*(Math.abs(anchor[0])+((long?3.94:3.69)-Math.abs(anchor[0]))*bend)
   const y=anchor[1]+(140.6-anchor[1])*t
   pts.push([x,y,rise(x,y)])
  }
  pts.push([s*3.95,141.35,rise(3.95,141.35)],[s*4.24,142.02,.7],[s*4.13,142.25,-1.35],[s*3.03,142.55,-3.42],[s*1.34,142.64,-4.27],[0,142.69,-4.43])
  const path=new T.CatmullRomCurve3(pts.map(p=>V(...p)))
  const n=Math.ceil(path.getLength()/.125)
  for(let i=0;i<n;i++){
   const t=i/n,point=path.getPointAt(t),dir=path.getTangentAt(t)
   const q=new T.Quaternion().setFromUnitVectors(V(1,0,0),dir)
   q.premultiply(new T.Quaternion().setFromAxisAngle(dir,(i%2?1:-1)*.76))
   place(chain,silver,point.toArray(),q)
   if(!long&&i%13===8)place(ball,silver,point.toArray())
  }
 }
 const short=part(body,'01 | Clash · silver finish')
 const bar=workshop(short)
 const peg=new T.CylinderGeometry(.024,.113,.168,10)
 const stud=new T.CylinderGeometry(.017,.19,.143,4,1,false,pi/4).rotateX(pi/2)
 const base=new T.BoxGeometry(.272,.268,.082)
 const pos=x=>[x,132.8+.080*x*x,rise(x,132.8+.080*x*x)+.04]
 for(let i=0;i<14;i++){
  const x=(i-6.5)*.288,p=pos(x)
  const q=new T.Quaternion().setFromEuler(new T.Euler(.218,x*.046,Math.atan(.16*x),'YXZ'))
  bar.place(base,silver,p,q)
  bar.place(stud,silver,V(0,0,.101).applyQuaternion(q).add(V(...p)).toArray(),q)
  if(i<13)for(const s of [-1,1]){
   const tilt=q.clone().multiply(new T.Quaternion().setFromAxisAngle(face,s>0?0:pi))
   bar.place(peg,silver,V(.144,s*.211,.023).applyQuaternion(q).add(V(...p)).toArray(),tilt)
  }
 }
 for(const s of [-1,1]){
  bar.place(ring(.072,.025),silver,pos(s*2.055))
  chainHalf(s,pos(s*2.1),false,bar.place)
 }
 bar.finish()
 const long=part(body,'02 | Initial A · silver and pavé')
 const fine=workshop(long),cy=126.6,top=cy+1.188
 for(const s of [-1,1])chainHalf(s,[.051*s,top,rise(0,top)+.021],true,fine.place)
 fine.place(ring(.115,.032,1.25),silver,[0,top-.07,rise(0,top)+.07],new T.Quaternion().setFromAxisAngle(V(0,1,0),.94))
 fine.place(ring(.082,.03),silver,[0,top-.232,rise(0,top-.232)+.091])
 fine.finish()
 const letter=part(long,'A | diamond initial')
 letter.position.set(0,cy,rise(0,cy)+.153)
 letter.rotation.x=Math.atan2(chestZ(0,cy-.8)-chestZ(0,cy+.8),1.6)
 const seat=workshop(letter)
 // The bail passes through the lower jump ring and meets the apex.
 seat.place(new T.CylinderGeometry(.046,.071,.155,12),silver,[0,.905,-.015])
 seat.place(ring(.078,.024),silver,[0,.98,-.025],new T.Quaternion().setFromAxisAngle(V(0,1,0),1.28))
 const outline=new T.Shape()
 const shape=(path,pts)=>{path.moveTo(...pts[0]);for(const p of pts.slice(1))path.lineTo(...p);path.closePath()}
 shape(outline,[[-.84,-.964],[-.117,.86],[.117,.86],[.84,-.964],[.6,-.964],[.368,-.389],[-.368,-.389],[-.6,-.964]])
 const hole=new T.Path();shape(hole,[[0,.5],[-.268,-.174],[.268,-.174]])
 outline.holes.push(hole)
 const mount=new T.ExtrudeGeometry(outline,{depth:.095,bevelSegments:2,bevelSize:.024,bevelThickness:.021})
 seat.place(mount,silver,[0,0,-.063])
 function gem(x,y,i){
  seat.place(collet,silver,[x,y,.034])
  seat.place(stone,cut,[x,y,.015],new T.Quaternion().setFromAxisAngle(face,i*1.7))
  for(const s of [-1,1])seat.place(claw,silver,[x+s*.078,y+.04,.098])
 }
 gem(0,.777,1)
 for(const s of [-1,1])for(let i=1;i<=9;i++)gem(s*(.044+.067*i),.777-.166*i,i*s)
 for(let i=-1;i<=1;i++)gem(i*.184,-.28,i)
 seat.finish()
}
