import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {bevel} from './furniture.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'

// A phone in a bedside audio dock, angled up and toward the pillow.
// The existing project screen is displayed at its original aspect ratio.
export function nightstandDock(scene,screen,linen){
 const base=new T.Group()
 base.rotation.y=1.48
 base.position.set(1.46,.55,6.665)
 const mat=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
 const metal=mat(0xd5bfa1,.26,.87),ink=mat(0x171a24,.28),rubber=mat(0x302c2c,.86)
 const knit=mat(0xccc2b3,.81)
 knit.normalMap=linen.normalMap
 knit.normalScale.setScalar(1.2)
 const opal=new T.MeshStandardMaterial({color:0xffe5b5,emissive:0xffad62,emissiveIntensity:1.7})
 const add=(geo,m,x,y,z,rx=0)=>{
  const o=new T.Mesh(geo,m)
  o.position.set(x,y,z);o.rotation.x=rx
  o.castShadow=o.receiveShadow=true;base.add(o)
  return o
 }
 // Radiused speaker housing with a recessed light band and brass thumbwheel.
 add(bevel(.211,.009,.144,.004),rubber,0,.005,0)
 add(bevel(.231,.02,.166,.009),metal,0,.018,0)
 add(bevel(.223,.006,.16,.0025),opal,0,.03,0)
 add(bevel(.235,.062,.17,.024),knit,0,.063,0)
 add(bevel(.163,.011,.123,.005),rubber,-.018,.094,0)
 const holes=[]
 for(let j=0;j<6;j++)for(let i=-20;i<=20;i++){
  holes.push(new T.CircleGeometry(.00117,8).translate((i+.5*(j%2))*.0041,.051+j*.004,.0851))
 }
 add(mergeGeometries(holes),rubber,0,0,0)
 add(new T.CylinderGeometry(.023,.023,.004,64),ink,.082,.094,.023)
 add(new T.CylinderGeometry(.021,.021,.013,64),metal,.082,.101,.023)
 add(new T.CylinderGeometry(.019,.019,.0015,64),knit,.082,.108,.023)
 add(bevel(.0015,.001,.009,.0004),ink,.082,.109,.01)
 for(let i=0;i<3;i++)add(new T.CylinderGeometry(.003,.003,.002,18),i?metal:opal,.082,.094,-.017-i*.011)
 const tilt=-.89
 add(bevel(.089,.079,.033,.012),metal,-.021,.126,-.037,-.21)
 add(bevel(.118,.023,.017,.006),metal,-.021,.102,.084,-.1)
 add(bevel(.108,.21,.015,.007),metal,-.021,.169,0,tilt)
 const face=(w,h,r,d,m)=>{
  const x=w/2,y=h/2,path=new T.Shape()
  path.moveTo(-x+r,-y);path.lineTo(x-r,-y);path.quadraticCurveTo(x,-y,x,-y+r)
  path.lineTo(x,y-r);path.quadraticCurveTo(x,y,x-r,y)
  path.lineTo(-x+r,y);path.quadraticCurveTo(-x,y,-x,y-r)
  path.lineTo(-x,-y+r);path.quadraticCurveTo(-x,-y,-x+r,-y)
  const geo=new T.ShapeGeometry(path)
  const {position,uv}=geo.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+position.getX(i)/w,.5+position.getY(i)/h)
  add(geo,m,-.021,.169-Math.sin(tilt)*d,Math.cos(tilt)*d,tilt)
 }
 face(.105,.207,.012,.0077,ink)
 screen.colorSpace=T.SRGBColorSpace;screen.anisotropy=8
 const display=new T.MeshBasicMaterial({map:screen})
 face(.09,.09*screen.image.height/screen.image.width,.009,.0082,display)
 base.updateMatrixWorld()
 for(const object of [...base.children])scene.attach(object)
}
