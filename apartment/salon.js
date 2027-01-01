import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
import {bevel} from './furniture.js'

const {sin,cos,PI}=Math

// Two opposed, pierced walnut castings. A turned joint locks the short
// ends, with the wider ends spread to support the edges of the glass.
function trestle(side){
 const s=new T.Shape()
 s.moveTo(.028,.266)
 s.bezierCurveTo(.122,.272,.155,.374,.281,.39)
 s.bezierCurveTo(.34,.397,.469,.395,.501,.381)
 s.bezierCurveTo(.564,.35,.546,.288,.497,.204)
 s.bezierCurveTo(.439,.103,.429,.041,.36,.032)
 s.bezierCurveTo(.307,.025,.252,.027,.218,.035)
 s.bezierCurveTo(.157,.049,.11,.118,.044,.131)
 s.bezierCurveTo(-.015,.143,-.04,.159,-.04,.202)
 s.bezierCurveTo(-.04,.242,-.012,.262,.028,.266)
 const window=new T.Path()
 window.moveTo(.204,.173)
 window.bezierCurveTo(.276,.092,.326,.087,.353,.13)
 window.bezierCurveTo(.396,.2,.436,.288,.401,.306)
 window.bezierCurveTo(.355,.33,.305,.315,.253,.274)
 window.bezierCurveTo(.181,.218,.177,.203,.204,.173)
 s.holes.push(window)
 const g=new T.ExtrudeGeometry(s,{depth:.074,curveSegments:12,
  bevelEnabled:true,bevelSize:.012,bevelSegments:5,bevelThickness:.014})
 const {position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)-.037
  // Follow the grain into the radiused edge. The stave bends away
  // from the joint and traces a sweeping arc in plan.
  const curve=.116*(1-cos(x*4.8))
  p.setXYZ(i,side*x,y,side*(z+.059+curve))
  uv.setXY(i,1.54*x+.19*y+.41*side,.87*y-.39*z+.64)
 }
 g.computeVertexNormals()
 return g
}

// Cobalt lacquer with a three-lobed seat. The transition from one lobed
// section to another is continuous around the waist and under the rim.
function lacquer(){
 const profile=[
  [0,.016,0],[.134,.016,.028],[.149,.018,.035],[.157,.024,.046],
  [.16,.031,.052],[.159,.042,.06],[.15,.053,.077],[.137,.061,.092],
  [.12,.076,.116],[.107,.097,.13],[.099,.127,.132],[.093,.177,.143],
  [.09,.212,.144],[.091,.242,.139],[.101,.295,.122],[.119,.328,.112],
  [.148,.352,.109],[.177,.366,.105],[.191,.379,.105],[.2,.397,.101],
  [.203,.412,.099],[.202,.431,.096],[.197,.444,.093],[.188,.452,.091],
  [.178,.456,.089],[.156,.457,.086],[.115,.453,.072],[.064,.448,.04],[0,.447,0]
 ]
 const g=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),96)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x)
  const scale=1+profile[i%profile.length][2]*cos(3*a-1.81*y)
  p.setXYZ(i,x*scale,y,z*scale)
 }
 g.computeVertexNormals()
 return g
}

// Artwork for the two-page spread. One stock colour keeps a common margin
// across the gutter, and all of the type is laid out in print space.
function forme(){
 const canvas=document.createElement('canvas')
 canvas.width=1440;canvas.height=912
 const g=canvas.getContext('2d')
 const black='#241c1b',red='#d83612',blue='#163691',paper='#fff8e7'
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()}
 function type(str,x,y,size,font='Arial',weight='500',color=black){
  g.fillStyle=color;g.font=weight+' '+size+'px '+font;g.fillText(str,x,y)
 }
 rect(0,0,1440,912,paper)
 type('AURORA SUN',56,62,18,'Arial','700')
 type('STUDIES IN FORM',490,62,16)
 rect(56,83,586,2,black)
 type('Forma',54,244,183,'Georgia','italic')
 circle(337,484,172,red)
 g.save();g.translate(337,484);g.rotate(-.52)
 rect(-284,-7,579,14,black);rect(-272,17,579,4,black)
 rect(-139,-198,12,388,blue);rect(108,-187,27,398,paper)
 g.restore()
 type('BALANCE',55,762,28,'Arial','700')
 type('01',490,762,21)
 type('Rhythm, mass and the open plane',56,798,19)
 type('NEW YORK',490,798,18)
 rect(56,833,586,2,black)
 type('16',56,868,18)
 type('02',785,62,18)
 type('COMPOSITION',1256,62,16)
 g.save()
 g.beginPath();g.rect(781,85,600,746);g.clip()
 rect(781,85,600,746,'#e9d6b4')
 g.translate(1080,453);g.rotate(.35)
 circle(-96,-97,251,black);rect(-341,-124,372,186,'#e9d6b4')
 circle(-29,113,187,blue)
 rect(-218,112,384,200,black);rect(-41,10,124,324,red)
 rect(79,-329,75,570,paper)
 circle(179,-247,78,red)
 rect(178,31,81,352,black)
 g.restore()
 type('PLATE II',783,868,18)
 type('17',1354,868,18)
 // Paper tooth and variable shadow in the binding.
 const pixels=g.getImageData(0,0,1440,912)
 let seed=22
 for(let x=0;x<1440;x++){
  const f=1-.48*Math.exp(-Math.abs(x-720)/25)-.09*Math.exp(-Math.abs(x-720)/66)
  for(let y=0;y<912;y++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const grain=(seed>>>28)-7
   const j=(y*1440+x)*4
   for(let k=0;k<3;k++)pixels.data[j+k]=pixels.data[j+k]*f+grain
  }
 }
 g.putImageData(pixels,0,0)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}

function book(){
 const volume=new T.Group();volume.name='Forma · open folio'
 volume.position.set(9.448,.48,4.657);volume.rotation.y=.193
 const pages=[],print=[]
 function local(g,c){
  const tint=new T.Color(c),count=g.attributes.position.count
  const pigment=new Float32Array(3*count)
  for(let i=0;i<count;i++)tint.toArray(pigment,3*i)
  g.setAttribute('color',new T.BufferAttribute(pigment,3))
  pages.push(g)
 }
 const binding=0x993024
 local(bevel(.522,.005,.332,.0019).clone().translate(0,.0025,0),binding)
 local(bevel(.023,.012,.334,.004).clone().translate(0,.0075,0),0xac3722)
 for(const side of [-1,1]){
  const depth=side<0 ? .015 : .023
  local(bevel(.247,depth,.321,.001).clone().translate(side*.131,.005+depth/2,0),0xd7c9b3)
  for(let i=0;i<7;i++){
   const f=i/6,w=.253-.003*f+.0006*sin(i*5),d=.32+.00085*sin(2*i+side)
   const sheet=new T.PlaneGeometry(w,d,28,8)
   const {position:p,uv}=sheet.attributes
   for(let j=0;j<p.count;j++){
    const t=uv.getX(j),v=uv.getY(j)
    const x=t*w,z=(.5-v)*d
    const crease=1-Math.exp(-10*t)
    const rise=(.014+.026*f)*crease*(1-.83*t)
    const curl=.008*Math.pow(t,5)*(1-v)**3*(side===1?1:.42)
    const y=.005+.010+(depth-.010)*crease+rise+.0013*i+curl*f+.0016*v*sin(7*t)
    p.setXYZ(j,side*x,y,z)
    uv.setX(j,.5+side*.5*t)
   }
   sheet.computeVertexNormals()
   if(i<6)local(sheet,i%2?0xffefd4:0xe8dabe)
   else print.push(sheet)
  }
 }
 // A narrow cloth bookmark emerges from the spine.
 const tape=new T.PlaneGeometry(.006,.091,2,12)
 const {position:p,uv}=tape.attributes
 for(let i=0;i<p.count;i++){
  const t=1-uv.getY(i)
  p.setXYZ(i,p.getX(i)+.003+.024*t*t,.022*(1-T.MathUtils.smoothstep(t,.4,.76))+.001,.11+t*.091)
 }
 tape.computeVertexNormals();local(tape,0xd34a1c)
 const stock=new T.MeshStandardMaterial({roughness:.88,side:T.DoubleSide,vertexColors:true})
 const printInk=new T.MeshStandardMaterial({roughness:.65,map:forme(),side:T.DoubleSide})
 volume.add(new T.Mesh(mergeGeometries(pages),stock),new T.Mesh(mergeGeometries(print),printInk))
 return volume
}

export function salon(scene,maps){
 const leg=new T.Group();leg.name='Bent walnut'
 leg.position.set(9.41,0,4.67);leg.rotation.y=.043
 const wood=maps.american_walnut_veneer.clone()
 wood.color.set(0xf3c798)
 leg.add(new T.Mesh(mergeGeometries([trestle(-1),trestle(1)]),wood))
 const fittings=[new T.CylinderGeometry(.018,.018,.237,32).rotateX(PI/2).translate(0,.202,0)]
 for(const side of [-1,1]){
  for(const x of [.294,.414]){
   fittings.push(new T.CylinderGeometry(.022,.022,.006,24).translate(side*x,.407,side*(.059+.116*(1-cos(x*4.8)))))
  }
  fittings.push(new T.CylinderGeometry(.043,.043,.007,24).translate(side*.292,.0155,side*.155))
 }
 const hardware=new T.MeshStandardMaterial({color:0x936643,metalness:.75,roughness:.36})
 leg.add(new T.Mesh(mergeGeometries(fittings),hardware))
 const blue=new T.MeshPhysicalMaterial({color:0x1139bb,roughness:.235,clearcoat:.98,
  clearcoatRoughness:.125,specularIntensity:.63})
 const stool=new T.Mesh(lacquer(),blue);stool.name='Ultramarine';stool.position.set(9.34,-.004,5.52)
 const folio=book()
 for(const piece of [leg,stool,folio]){
  piece.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
  scene.add(piece)
 }
}
