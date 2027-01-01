import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {bevel} from './furniture.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'

// A single stone cut across the top and rounded nose. Several scales of
// broken calcite and iron seams draw from the same fault field.
function breccia(){
 const w=896,h=448,field=new Float32Array(w*h),slab=new Uint8ClampedArray(w*h*4)
 let seed=292
 // 31-bit Park–Miller with a split integer product, avoiding double
 // remainders for the larger noise octaves at startup.
 function random(){
  const hi=(seed>>>16)*16807
  const n=(hi&32767)*65536+(hi>>>15)+(seed&65535)*16807
  seed=n>=2147483647?n-2147483647:n
  return seed/2147483647
 }
 for(let octave=0;octave<9;octave++){
  const n=3<<octave,m=n*2,gain=.54**(octave*.89)
  const noise=new Float32Array(n*m)
  for(let j=0;j<noise.length;j++)noise[j]=random()-.5
  for(let y=0;y<h;y++){
   const v=y*n/h,j=Math.floor(v),a=m*j,b=m*((j+1)%n)
   let t=v-j;t=t*t*(3-2*t)
   for(let x=0;x<w;x++){
    const u=x*m/w,i=Math.floor(u),k=(i+1)%m
    let s=u-i;s=s*s*(3-2*s)
    field[y*w+x]+=gain*((1-t)*((1-s)*noise[a+i]+s*noise[a+k])+t*((1-s)*noise[b+i]+s*noise[b+k]))
   }
  }
 }
 const ridge=(x,scale)=>1/(1+x*x*scale)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,c=field[i],v=field[(i+218971)%field.length]
  const vein=c+.093*Math.sin(x*.028+y*.018+v*5)
  const cut=ridge(vein,720)+.34*ridge(vein+.049+v*.1,3200)
  const mineral=.65*ridge(vein,12000)+.43*ridge(c+v*.05-.23,5800)
  const pigment=178*cut*(.71+.61*v+.29*random())+73*mineral
  const grain=c*20+v*16+(random()-.5)*12
  slab[4*i]=243+grain-pigment*.76;slab[4*i+1]=232+grain-pigment
  slab[4*i+2]=219+grain-pigment*.86;slab[4*i+3]=255
 }
 const tex=new T.DataTexture(new Uint8Array(slab.buffer),w,h)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.generateMipmaps=true;tex.anisotropy=8;tex.needsUpdate=true
 return tex
}

export function espressoIsland(scene,maps){
 const {sin,cos,PI}=Math
 const stone=new T.MeshStandardMaterial({map:breccia(),roughness:.32,
  normalMap:maps.marble_01.normalMap,normalScale:new T.Vector2(.19,.19),
  roughnessMap:maps.marble_01.roughnessMap})
 const satin=new T.MeshStandardMaterial({color:0xe6d4bc,metalness:.79,roughness:.29})
 const bronze=new T.MeshStandardMaterial({color:0xd9ad79,metalness:.8,roughness:.2})
 const enamel=new T.MeshStandardMaterial({color:0x23211f,metalness:.36,roughness:.28})
 const bean=new T.MeshStandardMaterial({color:0x663b29,roughness:.44})
 const glass=new T.MeshPhysicalMaterial({color:0xb8ada0,transparent:true,opacity:.24,
  depthWrite:false,side:T.DoubleSide,roughness:.06,clearcoat:1})
 const group=new T.Group(),batches=new Map()
 group.name='Espresso bar'
 function add(material,g,x=0,y=0,z=0){
  if(!batches.has(material))batches.set(material,[])
  batches.get(material).push(g.translate(x,y,z))
  return g
 }
 function block(m,x,y,z,w,h,d,r){
  return add(m,r?bevel(w,h,d,r).clone():new T.BoxGeometry(w,h,d),x,y,z)
 }
 function lathe(m,x,y,z,profile,segments=48){
  const g=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),segments)
  return add(m,g,x,y,z)
 }
 function ring(m,x,y,z,r,t){
  add(m,new T.TorusGeometry(r,t,10,64).rotateX(PI/2),x,y,z)
 }
 function link(m,a,b,r){
  const p=new T.Vector3(...a),q=new T.Vector3(...b),mid=p.clone().lerp(q,.5)
  const g=new T.CylinderGeometry(r,r,p.distanceTo(q),12)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),p.sub(q).normalize()))
  add(m,g,mid.x,mid.y,mid.z)
 }

 // Follow the diagonal kitchen aisle at the back and scoop out knee space
 // between two rounded shoulders at the front. The machine stands level at
 // 1.027 m. The crown, bullnose and lower shadow line have continuous normals.
 const path=new T.CatmullRomCurve3([
  [3.784,2.51],[3.877,2.26],[4.156,2.086],[4.657,2.018],[5.433,1.894],
  [5.927,1.937],[6.191,2.156],[6.236,2.469],[6.073,2.783],[5.756,2.901],
  [5.253,2.877],[4.776,2.842],[4.34,2.933],[4.082,2.965],[3.852,2.804]
 ].map(([x,z])=>new T.Vector3(x,0,z)),true)
 const rim=[[.115,.936],[.045,.936],[.026,.942],[.012,.952],[.003,.968],[0,.986],
  [.0006,1.003],[.003,1.016],[.009,1.024],[.017,1.027],[.035,1.027]]
 const pos=[],uv=[],idx=[],N=128
 for(let j=0;j<rim.length;j++){
  const [offset,y]=rim[j]
  for(let i=0;i<N;i++){
   const u=i/N,p=path.getPoint(u),d=path.getTangent(u)
   const x=p.x-offset*d.z,z=p.z+offset*d.x,wrap=y-1.027
   pos.push(x,y,z)
   uv.push((x-3.726+.21*wrap)/2.65,(z-1.75-wrap*.84)/1.325)
   const a=j*N+i,b=j*N+(i+1)%N
   if(j)idx.push(a-N,a,b,b,b-N,a-N)
  }
 }
 const next=pos.length/3
 for(const y of [.936,1.027]){
  pos.push(5.05,y,2.431);uv.push((5.05-3.726)/2.65,(2.431-1.75)/1.325)
 }
 for(let i=0;i<N;i++){
  const j=(i+1)%N,t=(rim.length-1)*N
  idx.push(next,i,j,next+1,j+t,i+t)
 }
 const slab=new T.BufferGeometry()
 slab.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 slab.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 slab.setIndex(idx);slab.computeVertexNormals()
 add(stone,slab)
 // Turned stone drums with recessed brass plinths. Keep the entire aisle
 // clear between the two columns and the existing kitchen cabinetry.
 for(const x of [4.266,5.763]){
  const z=x<5?2.515:2.392
  lathe(bronze,x,0,z,[[0,0],[.198,0],[.201,.004],[.201,.031],[.192,.042],[0,.042]])
  const base=lathe(stone,x,0,z,[[0,.035],[.215,.035],[.229,.04],[.236,.049],[.238,.063],
    [.23,.172],[.214,.63],[.215,.811],[.222,.872],[.248,.906],[.269,.919],[.271,.926],[0,.926]],72)
  const {position:p,uv:st}=base.attributes
  for(let i=0;i<p.count;i++){
   st.setXY(i,st.getX(i)+x*.24,p.getY(i)*.76)
   p.setX(i,2*x-p.getX(i))
   p.setZ(i,z-(p.getZ(i)-z)*1.16)
  }
  base.computeVertexNormals()
  lathe(bronze,x,0,z,[[0,.926],[.263,.926],[.265,.93],[.264,.937],[0,.937]])
   .translate(-x,0,-z).scale(1,1,1.16).translate(x,0,z)
 }

 // Spun champagne steel, a shallow dish and a structural foot ring.
 for(const x of [4.29,4.91]){
  const z=3.06
  lathe(enamel,x,0,z,[[0,.002],[.164,.002],[.168,.005],[.168,.013],[0,.013]])
  lathe(satin,x,0,z,[[0,.011],[.168,.011],[.177,.016],[.179,.022],[.177,.026],
   [.157,.032],[.114,.043],[.078,.06],[.065,.079],[.061,.106],[.052,.203],
   [.044,.42],[.044,.542],[.048,.583],[.066,.606],[.097,.627],[.137,.638],
   [.169,.65],[.193,.666],[.203,.68],[.204,.694],[.199,.704],[.184,.71],
   [.172,.71],[.129,.7],[.069,.691],[0,.689]],72)
  ring(bronze,x,.664,z,.191,.003)
  ring(satin,x,.229,z,.188,.009)
  for(let i=0;i<3;i++){
   const a=i*PI*2/3+.19
   link(satin,[x+.048*sin(a),.215,z+.048*cos(a)],[x+.188*sin(a),.229,z+.188*cos(a)],.007)
  }
 }

 // Conical burr grinder and the dosing cup under its angled chute.
 const x=5.21,z=2.43,h=1.027
 block(enamel,x,h+.014,z+.047,.268,.028,.381,.012)
 block(satin,x,h+.029,z+.149,.237,.006,.159,.002)
 block(enamel,x,h+.185,z-.024,.208,.329,.191,.026)
 for(let i=0;i<14;i++){
  const a=PI*(.35+i*.1)
  add(enamel,new T.CylinderGeometry(.004,.004,.166,8),x+.109*cos(a),h+.13,z-.034+.077*sin(a))
 }
 lathe(enamel,x,h,z,[[0,.227],[.104,.227],[.12,.245],[.123,.302],[.122,.347],
  [.113,.356],[.102,.356],[.102,.388],[0,.388]])
 ring(satin,x,h+.24,z,.115,.005)
 lathe(satin,x,h,z,[[.099,.344],[.122,.354],[.122,.378],[.115,.382],[.062,.382],[0,.378]])
 for(let i=0;i<46;i++){
  const a=2*PI*i/46
  add(enamel,new T.BoxGeometry(.0025,i%5 ? .01 : .017,.002).rotateY(a),x+.122*sin(a),h+.366,z+.122*cos(a))
 }
 link(satin,[x,h+.255,z+.076],[x,h+.176,z+.15],.031)
 link(enamel,[x,h+.203,z+.133],[x,h+.172,z+.157],.027)
 lathe(satin,x,h,z+.158,[[0,.033],[.042,.033],[.046,.04],[.053,.135],[.056,.14],[.052,.144],[.047,.138],[.042,.049],[0,.049]])
 ring(bronze,x,h+.125,z+.158,.053,.0023)
 for(const dx of [-.032,.009,.049]){
  add(satin,new T.CylinderGeometry(.012,.012,.021,16).rotateX(PI/2),x+dx,h+.293,z+.12)
 }
 lathe(glass,x,h,z,[[.058,.378],[.062,.405],[.114,.483],[.123,.571],[.123,.6],[.119,.6],[.11,.487],[.057,.409]])
 lathe(bean,x,h,z,[[0,.38],[.056,.38],[.058,.407],[.107,.487],[.108,.509],[0,.509]])
 for(let i=0;i<78;i++){
  const a=i*2.39996,r=.1*Math.sqrt(i/78)
  const g=new T.SphereGeometry(1,9,6).scale(.014,.009,.008).rotateX(i*.58).rotateY(i*1.88)
  add(bean,g,x+r*cos(a),h+.513+.015*sin(i*7)*(1-r*4),z+r*sin(a))
 }
 lathe(enamel,x,h,z,[[0,.594],[.122,.594],[.126,.597],[.126,.607],[.12,.612],[.108,.612],[.103,.608],[0,.608]])
 ring(bronze,x,h+.599,z,.126,.0018)
 for(const [m,parts] of batches){
  const mesh=new T.Mesh(mergeGeometries(parts),m)
  mesh.castShadow=!m.transparent;mesh.receiveShadow=true
  group.add(mesh)
 }
 group.position.set(.43,0,.13)
 scene.add(group)
}
