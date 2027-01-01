import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'

// Local u follows the sloping window, v runs towards the lounge. Keep the
// new plants in the same movable group as the original split-leaf plant.
export function windowGarden(scene,texture){
 let seed=431
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const pi=Math.PI,V=(...p)=>new T.Vector3(...p)
 const origin=V(11.78,0,3.72)
 const parts=new Map()
 function add(mat,geo){
  if(!parts.has(mat))parts.set(mat,[])
  parts.get(mat).push(geo)
 }
 const clay=texture(384,384,(g,w)=>{
  g.fillStyle='#ece4d5';g.fillRect(0,0,w,w)
  for(let i=0;i<10000;i++){
   g.fillStyle=rand()<.85?'#9f795431':'#47200766'
   g.fillRect(rand()*w,rand()*w,rand()*2,rand()*2)
  }
 })
 const earth=new T.MeshStandardMaterial({color:0x30231d,roughness:1})
 const perlite=new T.MeshStandardMaterial({color:0xa28961,roughness:.93})
 function pot(x,z,r,h,color,ribs){
  const mat=new T.MeshPhysicalMaterial({color,map:clay,bumpMap:clay,bumpScale:.002,
   clearcoat:ribs?.22:.04,roughness:ribs?.4:.73,side:T.DoubleSide})
  const profile=[[0,.005],[.68,.005],[.7,.035],[.68,.084],[.76,.09],
   [.81,.13],[.87,.24],[.95,.55],[1,.93],[1,.985],[.99,1],[.93,1],[.91,.97],[.91,.83]]
  const geo=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*h)),ribs?224:64)
  const p=geo.attributes.position
  if(ribs)for(let i=0;i<p.count;i++){
   const t=Math.atan2(p.getX(i),p.getZ(i))
   const k=p.getY(i)<.92*h?1+.019*Math.cos(t*32):1
   p.setXYZ(i,p.getX(i)*k,p.getY(i),p.getZ(i)*k)
  }
  geo.computeVertexNormals()
  add(mat,geo.translate(x,0,z))
  add(earth,new T.CylinderGeometry(.92*r,.92*r,.02,48).translate(x,.9*h,z))
  for(let j=0;j<63;j++){
   const t=j*2.4,d=r*Math.sqrt(rand())*.83
   add(j%6?earth:perlite,new T.SphereGeometry(.004+rand()*.012,6,4).scale(1,.63,.7)
     .translate(x+d*Math.cos(t),.9*h+.01,z+d*Math.sin(t)))
  }
 }
 pot(.578,-.047,.219,.442,0xe3cfb6,false)
 pot(.32,.512,.198,.31,0xbb6640,true)

 const stem=new T.MeshStandardMaterial({color:0x607334,roughness:.53})
 const rib=new T.MeshStandardMaterial({color:0xb4be66,roughness:.48})
 function vein(points,r,mat){
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),16,r,7,false)
  // TubeGeometry has an index, as do the other pieces in each batch.
  add(mat,g)
 }
 // Tall Strelitzia and a lower rosette. Each blade bends along its own
 // petiole with folded halves, longitudinal ribs and a rolled margin.
 for(const tall of [true,false]){
  const n=tall?12:27
  const veins=texture(384,768,(g,w,h)=>{
   g.fillStyle=tall?'#5c8443':'#96b953';g.fillRect(0,0,w,h)
   for(const s of [-1,1]){
    for(let j=-6;j<88;j++){
     const y=j*10+rand()*4
     g.beginPath();g.moveTo(w/2,y)
     g.bezierCurveTo(w/2+s*60,y-30,w/2+s*125,y-36,w/2+s*w*.5,y-89)
     g.strokeStyle=j%3?'#d7df8655':'#20351966';g.lineWidth=1+rand()*2;g.stroke()
    }
   }
   g.fillStyle='#d2d98b';g.fillRect(w/2-2,0,4,h)
  })
  const blade=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map:veins,bumpMap:veins,bumpScale:.001,roughness:.44})
  for(let j=0;j<n;j++){
   const level=j/n,theta=j*2.4+(tall?.25:.8),a=Math.cos(theta),b=Math.sin(theta)
   const x=tall?.578:.32,z=tall?-.047:.512
   const height=tall?1.05+.72*level+.12*rand():.34+.17*level
   const spread=tall?.11+.105*(1-level):.05+.09*(1-level)
   const length=tall?.58+.25*rand():.24+.15*rand()
   const wide=tall?.09+.054*rand():.043+.031*rand()
   const lean=tall?.53+.49*level:.11+1.03*level
   const base=V(x+a*spread,height,z+b*spread*.73)
   vein([V(x+a*.07,tall?.38:.265,z+b*.05),V(x+a*spread*.64,height*.79,z+b*spread*.43),base],tall?.009:.004,stem)
   const geo=new T.PlaneGeometry(1,1,12,36),p=geo.attributes.position,colors=[]
   const tint=.63+rand()*.56
   function surface(t,s){
    const width=wide*Math.pow(Math.sin(t*pi),tall?.58:.84)*(1.16-.32*t)
    const reach=length*t*(Math.cos(lean)+.22*t)
    const y=length*t*(Math.sin(lean)-.52*t*t)
    const fold=width*(.29*Math.abs(s)+.16*s*Math.sin(j+t*6)+.04*s*s*Math.sin(41*t))
    const v=base.clone().add(V(a*reach-b*s*width,y+fold,b*reach+a*s*width))
    // Limit backward reach continuously as the leaf nears the window.
    if(tall&&v.z<-.15)v.z=-.15-.23*Math.tanh((-v.z-.15)/.23)
    if(tall&&v.x>.85)v.x=.85+.18*Math.tanh((v.x-.85)/.18)
    return v
   }
   for(let i=0;i<p.count;i++){
    const t=geo.attributes.uv.getY(i),s=p.getX(i)*2,q=surface(t,s)
    p.setXYZ(i,q.x,q.y,q.z)
    const light=tint*(.51+.49*t)*(s<0?.91:1.05)
    colors.push(light*(tall?.69:1),light,light*(tall?1.25:.74))
   }
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geo.computeVertexNormals()
   add(blade,geo)
   vein(Array.from({length:9},(_,i)=>surface(.108*i,0)),tall?.0032:.0015,rib)
  }
 }
 for(const [material,geometries] of parts){
  const obj=new T.Mesh(mergeGeometries(geometries),material)
  obj.rotation.y=-.3941;obj.position.copy(origin)
  obj.castShadow=obj.receiveShadow=true
  scene.add(obj)
 }
}
