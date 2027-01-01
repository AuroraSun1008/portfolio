import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'

// A single atlas for the two pours. Keep the foam mottling deterministic so
// neither drink flickers between the environment capture and the main pass.
function pours(texture){
 return texture(512,256,g=>{
  let seed=653
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  for(let i=0;i<2;i++){
   g.save();g.translate(128+i*256,128)
   const base=g.createRadialGradient(-18,9,8,0,0,127)
   base.addColorStop(0,i?'#51260f':'#a44e20')
   base.addColorStop(.63,i?'#692d10':'#ae5620')
   base.addColorStop(.85,i?'#9e4c17':'#c7844e')
   base.addColorStop(.94,'#e6ae6b');base.addColorStop(1,'#5a2409')
   g.fillStyle=base;g.fillRect(-128,-128,256,256)
   for(let j=0;j<94;j++){
    const a=rand()*6.28,r=rand()*100+12
    g.beginPath();g.arc(0,0,r,a,a+rand()*1.66)
    g.lineWidth=.5+rand()*3;g.strokeStyle=j%2?'#ffda9133':'#48170025';g.stroke()
   }
   if(i===0){
    // The alternating trails taper inward, with a final pull through the milk.
    g.rotate(.36)
    for(let j=0;j<=7;j++){
     const y=78-j*16,w=87-j*5.8,h=68-j*4.3
     for(const s of [-1,1]){
      g.save();g.scale(s,1);g.translate(0,y)
      g.beginPath();g.moveTo(-2,0)
      g.bezierCurveTo(w*.44,6,w*1.18,-h*.49,w,-h)
      g.bezierCurveTo(w*.93,-h*.44,w*.55,-20,0,-14)
      g.closePath();g.fillStyle=j%2?'#ffe9c9':'#fff4df';g.fill();g.restore()
     }
    }
    g.fillStyle='#fff8e7';g.beginPath();g.moveTo(0,-29)
    g.bezierCurveTo(-65,-61,-26,-104,0,-75)
    g.bezierCurveTo(28,-106,61,-61,0,-29)
    g.lineTo(-1,101);g.lineTo(-7,-44);g.lineTo(7,-44);g.lineTo(0,101);g.fill()
   }
   for(let j=0;j<3500;j++){
    const a=rand()*6.283,r=(1-rand()**2)*124
    g.fillStyle=j%4?'#ffd99c48':'#33180445'
    g.beginPath();g.arc(Math.cos(a)*r,Math.sin(a)*r,.3+rand()**5*(r>100?2.4:1),0,Math.PI*2);g.fill()
   }
   g.restore()
  }
 })
}

export function studioProps({items,steel,wood,porcelain,texture}){
 const machine=items.get('cafe'),pivot=machine.userData.origin
 const copper=new T.MeshStandardMaterial({metalness:.83,roughness:.29,color:0xea9c58})
 const bakelite=new T.MeshPhysicalMaterial({color:0x191614,roughness:.36,clearcoat:.34})
 const amber=new T.MeshStandardMaterial({emissive:0xfa7522,emissiveIntensity:1.8,color:0xf89a23})
 const crema=new T.MeshPhysicalMaterial({map:pours(texture),roughness:.36,clearcoat:.17})
 const badgeMap=texture(512,192,g=>{
  g.fillStyle='#67170f';g.fillRect(0,0,512,192)
  g.strokeStyle='#d3a267';g.lineWidth=4;g.strokeRect(9,9,494,174)
  g.fillStyle='#fff0ce';g.textAlign='center'
  g.font='italic bold 104px Georgia';g.fillText('Aurora',256,111)
  g.font='bold 23px Arial';g.fillText('S U N    •    E S P R E S S O',256,151)
 })
 const enamel=new T.MeshPhysicalMaterial({map:badgeMap,roughness:.29,clearcoat:.3})
 // Bake offsets in local space. Merge by finish so selection, scale and
 // orbital focus still operate on the same cafe group, with no extra pivots.
 const parts=new Map(),half=Math.PI/2
 function add(m,geo,x,y,z){
  geo.translate(x-pivot.x,y-pivot.y,z-pivot.z)
  if(!parts.has(m))parts.set(m,[])
  parts.get(m).push(geo)
 }
 const ring=(m,x,y,z,r,t,angle=0)=>add(m,new T.TorusGeometry(r,t,6,40).rotateX(angle),x,y,z)
 const disc=(m,x,y,z,r,h,angle=half)=>add(m,new T.CylinderGeometry(r,r,h,24).rotateX(angle),x,y,z)
 const bar=(m,x,y,z,w,h,d,a=0)=>add(m,new T.BoxGeometry(w,h,d).rotateZ(a),x,y,z)
 const profile=(p,n=40)=>new T.LatheGeometry(p.map(v=>new T.Vector2(...v)),n)

 // Fired enamel maker's plate and a row of tiny control lenses.
 bar(copper,4.52,1.505,2.667,.127,.052,.005)
 add(enamel,new T.PlaneGeometry(.12,.045),4.52,1.505,2.6697)
 for(let i=0;i<2;i++){
  const x=i?4.7:4.34,k=i?4.828:4.212
  for(let j=0;j<4;j++){
   const a=x-.085+j*.052
   disc(steel,a,1.602,2.59,.018,.003,0)
   disc(j===i?amber:steel,a,1.6186,2.59,.005,.0018,0)
  }
  // Set the pressure needles on a brass hub, with a thin retaining ring.
  disc(copper,x,1.51,2.687,.007,.005)
  disc(bakelite,x,1.51,2.69,.003,.002)
  ring(copper,x,1.51,2.682,.0485,.0016)
  // Scalloped steam valves with a polished return on the outer lip.
  disc(steel,k,1.51,2.658,.044,.011)
  ring(copper,k,1.51,2.664,.039,.002)
  const knob=profile([[0,0],[.031,0],[.029,.009],[.033,.019],[.034,.038],
   [.032,.044],[.027,.047],[.021,.047],[.02,.044],[0,.044]],96)
  const pos=knob.attributes.position
  for(let v=0;v<pos.count;v++){
   const a=pos.getX(v),b=pos.getZ(v)
   const f=Math.hypot(a,b)>.026?1+.055*Math.cos(16*Math.atan2(a,b)):1
   pos.setXYZ(v,a*f,pos.getY(v),b*f)
  }
  knob.computeVertexNormals()
  add(bakelite,knob.rotateX(half),k,1.51,2.661)
  disc(steel,k,1.51,2.706,.018,.004)
  ring(copper,k,1.51,2.708,.015,.001)
  bar(copper,k,1.536,2.708,.003,.009,.0018)
  for(let j=0;j<2;j++){
   const a=i?4.884:4.176,b=j?1.565:1.436
   disc(steel,a,b,2.656,.005,.003)
   bar(bakelite,a,b,2.6577,.0075,.001,.0007,i*.58+j*1.3)
  }
  // The turned walnut sleeves follow the pitch of the two portafilters.
  const angle=half+Math.atan(.03/.28)
  const grip=profile([[.023,0],[.025,.001],[.027,.012],[.026,.032],
   [.024,.065],[.026,.102],[.029,.129],[.029,.139],[.027,.144],[.021,.148],[0,.148]])
  add(wood,grip.rotateX(angle),x,1.345,2.7)
  for(const d of [0,.011,.138])ring(copper,x,1.345-d*.107,2.7+d,d>.1?.029:.026,.0014,angle-half)
  disc(steel,x,1.309,2.53,.049,.014,0)
  disc(copper,x,1.3,2.53,.017,.011,0)
  disc(bakelite,x,1.294,2.53,.01,.003,0)
  const liquid=new T.CircleGeometry(.0607,64)
  const uv=liquid.attributes.uv
  for(let v=0;v<uv.count;v++)uv.setX(v,(i+uv.getX(v))*.5)
  add(crema,liquid.rotateX(-half),x,1.221,2.52)
  ring(porcelain,x,1.228,2.52,.064,.0038,half)
  ring(porcelain,x,1.119,2.52,.041,.003,half)
  for(let z of [2.33,2.49])ring(porcelain,x,1.69,z,.036,.003,half)
 }
 // Folded tray edging, back-panel coolant slots and steam-wand ferrules.
 for(let side of [-1,1])bar(steel,4.53+side*.364,1.112,2.55,.011,.017,.243)
 bar(steel,4.53,1.11,2.675,.728,.014,.011)
 bar(copper,4.53,1.425,2.656,.716,.0025,.002)
 for(let j=0;j<13;j++)bar(steel,4.458+j*.012,1.224,2.307,.004,.145,.003)
 disc(steel,4.88,1.442,2.644,.023,.026,0)
 disc(copper,4.969,1.174,2.725,.015,.023,-.35)
 for(const [mat,geos] of parts){
  const m=new T.Mesh(mergeGeometries(geos),mat)
  m.castShadow=m.receiveShadow=true
  machine.add(m)
 }
}
