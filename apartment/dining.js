import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'

const {PI:pi,sin,cos,exp,pow,abs}=Math
const tau=2*pi
const v=(...p)=>new T.Vector3(...p)
const turn=(profile,n=64)=>new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n)
function add(scene,x,y,z,g,m,name){
 const obj=new T.Mesh(g,m)
 obj.name=name;obj.position.set(x,y,z)
 obj.castShadow=!m.transparent;obj.receiveShadow=true
 scene.add(obj)
 return obj
}
function rng(seed){
 return ()=>((seed=seed*16807%2147483647)/2147483647)
}

// A continuous cut of Breccia. Project the same field through the upper lip
// and reverse bevel to keep the dark mineral veins aligned across the edge.
function breccia(){
 const size=768,canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d'),img=ctx.createImageData(size,size)
 const rand=rng(275),noise=Float32Array.from({length:65536},rand)
 const smooth=x=>x*x*(3-2*x)
 const sample=(x,y)=>{
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),w=smooth(y-j)
  const lo=(i+j*257)&65535
  return (noise[lo]*(1-u)+noise[lo+1&65535]*u)*(1-w)+(noise[lo+257&65535]*(1-u)+noise[lo+258&65535]*u)*w-.5
 }
 const square=x=>x*x
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const u=i/size,w=j/size
  const broad=sample(u*6,w*4)
  const cloud=sample(u*17+21,w*26)+.43*sample(u*35,w*41)
  const fine=sample(u*89,w*125)+.33*sample(u*372,w*315)
  const tone=broad*12+cloud*9+fine*10+(rand()-.5)*7
  const a=u+.084*cloud+.018*fine+.003*rand()
  const b=w+.34*broad+.07*cloud+.01*fine
  const seam=sample(a*3.9+16,b*5.7+a*3.4)
  const hair=sample(a*9.3,b*13-53)
  const line=.62*exp(-square(seam*44))+.32*exp(-square(seam*12))+
              .34*exp(-square(hair*76))+.2*exp(-square(hair*21))
  const scale=line*pow(.63+.94*sample(u*3-14,w*3+11),1.4)
  const k=(i+j*size)*4
  img.data[k]=242+tone-132*scale
  img.data[k+1]=234+tone-171*scale
  img.data[k+2]=220+tone-145*scale
  img.data[k+3]=255
 }
 ctx.putImageData(img,0,0)
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
 return texture
}

export function tulipTable(scene,maps){
 const lathe=(g,m,title)=>add(scene,6.41,0,4.85,g,m,title)
 const map=breccia()
 const top=new T.MeshPhysicalMaterial({map,bumpMap:map,bumpScale:.00046,roughness:.33,clearcoat:.28,clearcoatRoughness:.24})
 const slab=turn([[0,.76],[.41,.76],[.492,.76],[.507,.762],[.556,.781],[.589,.793],[.595,.799],[.598,.807],[.597,.813],[.595,.817],[.59,.82],[0,.82]],112)
 const {uv,position:p}=slab.attributes
 for(let i=0;i<p.count;i++){
  const c=.755+(1-p.getY(i)/.82)*.38
  uv.setXY(i,.5+c*p.getX(i),.5-c*p.getZ(i))
 }
 lathe(slab,top,'Breccia · rolled edge')
 const base=maps.marble_01.clone()
 base.color.setRGB(1.52,1.64,2)
 base.normalScale.setScalar(.75)
 base.roughness=.78
 const stone=turn([[0,.019],[.292,.019],[.299,.024],[.3,.034],[.298,.041],[.288,.052],[.26,.073],[.237,.101],
 [.217,.133],[.2,.174],[.186,.22],[.167,.32],[.15,.46],[.148,.53],[.151,.577],[.161,.615],
 [.182,.65],[.216,.682],[.254,.706],[.292,.724],[.303,.731],[.303,.739],[0,.739]],168)
 const {position:q,uv:st}=stone.attributes
 for(let i=0;i<q.count;i++){
  const x=q.getX(i),y=q.getY(i),z=q.getZ(i)
  const relief=1-.021*(1-cos(Math.atan2(x,z)*28))*Math.min(1,Math.max(0,(y-.034)*12),Math.max(0,(.74-y)*11))
  q.setXYZ(i,x*relief,y,z*relief)
  st.setXY(i,.08+.26*st.getX(i),.061+y*.44)
 }
 stone.computeVertexNormals()
 lathe(stone,base,'Canellé · pedestal')
 const brass=new T.MeshStandardMaterial({color:0xd7a16e,roughness:.265,metalness:.83})
 lathe(mergeGeometries([turn([[0,.003],[.277,.003],[.283,.005],[.283,.019],[.279,.023],[0,.023]]),
  turn([[0,.735],[.29,.735],[.295,.74],[.295,.755],[.299,.761],[0,.761]])]),brass,'Brass shadow reveals')
}

// A compact vertex-colour mesh for all stems, leaves, stamens and petals.
// The GLB can therefore be moved or exported without a separate texture atlas.
function patchwork(){
 const pos=[],rgb=[],idx=[]
 function grid(cols,rows,point){
  const start=pos.length/3
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const [p,c]=point(i/cols,j/rows)
   pos.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b)
   if(i&&j){
    const k=start+j*(cols+1)+i
    idx.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)
   }
  }
 }
 function geo(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx);g.computeVertexNormals()
  return g
 }
 return {grid,geo}
}

export function florals(scene,x,y,z){
 const island=z<3,rand=rng(island?537:917)
 const put=(g,m,name)=>add(scene,x,y,z,g,m,name)
 const glass=new T.MeshPhysicalMaterial({color:island?0xc7a272:0x9ec5b5,roughness:.092,metalness:.09,
  clearcoat:1,clearcoatRoughness:.066,transparent:true,opacity:island?.43:.29,depthWrite:false,side:T.DoubleSide})
 // Preserve transparency through the centre and catch narrow window
 // reflections at grazing angles without a separate transmission pass.
 glass.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float glancing=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.7);
   outgoingLight+=vec3(.48,.52,.5)*glancing;
   diffuseColor.a+=.34*glancing;
   #include <opaque_fragment>
  `)
 }
 glass.customProgramCacheKey=()=>'opticGlass'
 const water=new T.MeshPhysicalMaterial({color:0x89a094,roughness:.074,clearcoat:1,transparent:true,opacity:.36,depthWrite:false})
 const lip=glass.clone()
 lip.color.set(island?0xe1b26e:0xc3d6cf);lip.opacity=.69
 const vHeight=island?.227:.238
 const body=turn([[.058,.009],[.071,.011],[.077,.02],[.08,.032],[.084,.065],[.091,.115],[.091,.146],[.088,.17],
  [.08,.188],[.063,.208],[.055,vHeight-.009],[.054,vHeight],[.049,vHeight],[.05,vHeight-.007],[.058,.207],
  [.075,.188],[.083,.17],[.086,.145],[.086,.115],[.08,.065],[.076,.032],[.063,.018],[0,.018]],144)
 const p=body.attributes.position
 for(let i=0;i<p.count;i++){
  const xx=p.getX(i),yy=p.getY(i),zz=p.getZ(i)
  const flute=1+.013*sin(36*Math.atan2(xx,zz))*Math.max(0,Math.min(1,(yy-.015)*23,(.208-yy)*22))
  p.setXYZ(i,xx*flute,yy,zz*flute)
 }
 body.computeVertexNormals()
 put(turn([[0,.021],[.069,.021],[.074,.036],[.079,.065],[.085,.119],[.085,.136],[.084,.141],[.076,.137],[0,.137]]),water,'Water · meniscus').renderOrder=1
 put(body,glass,'Optic glass · 36 reeds').renderOrder=2
 put(mergeGeometries([turn([[0,0],[.066,0],[.071,.002],[.074,.008],[.073,.013],[.071,.017],[0,.017]]),
  new T.TorusGeometry(.0516,.0029,7,64).rotateX(pi/2).translate(0,vHeight,0),
  new T.TorusGeometry(.085,.0013,6,64).rotateX(pi/2).translate(0,.14,0)]),lip,'Glass foot and rim').renderOrder=3
 const {grid,geo}=patchwork()
 const col=hex=>new T.Color(hex)
 const petals=island?[0xf79d58,0xe97634,0xffd5aa,0xd94615]:[0xffc692,0xef6432,0xff8831,0xffe1b5,0xdc4519]
 const stems=[0x627338,0x415524,0x607a47,0x71803b]
 const vertical=v(0,1,0)
 const axis=a=>v(cos(a),0,sin(a))
 const count=island?10:13
 for(let i=0;i<count;i++){
  const angle=i*2.39996+rand()*.2
  const t=Math.sqrt((i+.2)/count)
  const radius=(island?.137:.162)*t
  const bud=i===count-1||i===count-4
  const height=(island?.455:.486)-.1*t*t+(rand()-.5)*.057+(bud?.064:0)
  const dir=axis(angle),side=axis(angle+pi/2)
  const center=dir.clone().multiplyScalar(radius).setY(height)
  const bend=(rand()-.5)*.046
  const stem=new T.CatmullRomCurve3([
   dir.clone().multiplyScalar(-.043).setY(.026),dir.clone().multiplyScalar(-.011).setY(.142),
   dir.clone().multiplyScalar(radius*.215).setY(vHeight),
   dir.clone().multiplyScalar(radius*.62).addScaledVector(side,bend).setY(height*.53+.12),center])
  const jade=col(stems[i%stems.length])
  const points=stem.getPoints(13)
  grid(6,13,(u,t)=>{
   const a=u*tau
   return [points[Math.round(t*13)].clone().addScaledVector(dir,.0036*cos(a)).addScaledVector(side,.0036*sin(a)),
           jade.clone().multiplyScalar(.52+.47*t+.23*sin(a))]
  })
  const start=stem.getPoint(.56+rand()*.055)
  const reach=.121+rand()*.102
  const rise=.078+rand()*.084
  const leafAxis=axis(angle+.5*sin(i)),across=axis(angle+.5*sin(i)+pi/2)
  grid(6,11,(u,t)=>{
   const width=.031*pow(sin(pi*t),.74),s=2*u-1
   const fold=.01*abs(s)*sin(pi*t)
   const p=start.clone().addScaledVector(leafAxis,t*reach+.008*s*s*sin(pi*t)).addScaledVector(across,width*s+bend*t)
   p.y+=t*rise+fold+.068*sin(pi*t)-.019*s*t*sin(i)*sin(pi*t)
   const value=.45+.42*t+.09*s+(abs(s)<.01?.3:0)
   return [p,jade.clone().multiplyScalar(value)]
  })
  const tilt=(.32+.52*rand())*t
  const up=vertical.clone().multiplyScalar(cos(tilt)).addScaledVector(dir,sin(tilt))
  const acrossBloom=dir.clone().multiplyScalar(cos(tilt)).addScaledVector(vertical,-sin(tilt))
  const offset=(a,r,h)=>center.clone().addScaledVector(up,h).addScaledVector(acrossBloom,r*cos(a)).addScaledVector(side,r*sin(a))
  const color=col(petals[i%petals.length])
  const scale=(.83+.34*rand())*(island?.92:1)
  const openness=bud?.22:.58+rand()*.64
  const layers=bud?1:i%3===1?3:2
  const phase=rand()*tau
  // Offset successive whorls. The papery rims curl back and wrinkle near
  // their tips, while the lower petal walls stay tightly overlapped.
  for(let layer=0;layer<layers;layer++){
   const lobes=bud?4:5
   for(let j=0;j<lobes;j++){
    const a=phase+tau*j/lobes+.63*layer+.115*rand()
    const factor=.88+rand()*.2
    const tint=color.clone().lerp(col(0xffecd7),.026*rand()+.019*layer)
    grid(8,8,(u,t)=>{
     const s=u*2-1
     const edge=pow(t,3)
     const curl=(.003*sin(s*7+a*4)+.0017*cos(s*12-a*8))*edge
     const b=a+s*(.49+.38*sin(t*2.48))+.119*t+.027*sin(9*s)*edge
     const r=(.003+.022*sin(2.93*t)+.036*openness*pow(t,1.22)+curl)*
            (1-layer*.204)*factor*scale*(bud?.69:1)
     const h=(.069*t-.028*edge*openness+.009*layer*t-.012*s*s*t+curl)*factor*scale
     const lum=(.46+.96*t+.17*abs(s)+.11*sin(17*s+j+.7*t))*(1-.078*layer)
     const petal=tint.clone().lerp(col(0xffe2ad),.23*edge+.062*s*s).multiplyScalar(lum)
     return [offset(b,r,h),petal]
    })
   }
  }
  if(bud)continue
  grid(10,4,(u,t)=>[offset(tau*u,.012*sin(t*pi),.012+.014*t),col(0x48342a).multiplyScalar(.45+t)])
  for(let j=0;j<12;j++){
   const a=j*tau/12,r=.014*(1+.15*rand()),h=.023+.008*rand()
   grid(4,5,(u,t)=>{
    const bulb=Math.max(0,(t-.6)*2.5)
    const fil=Math.min(1,t/.6)
    const pos=offset(a,r*(.36+.64*fil),.012+(h-.012)*fil+.006*bulb)
    return [pos.addScaledVector(axis(u*tau),.00056+.0023*sin(bulb*pi)),col(j%2?0xffb511:0xaa5106)]
   })
  }
 }
 const tissue=new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.73,sheen:.23,sheenColor:0xffebc7,sheenRoughness:.7})
 tissue.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float rim=pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.);
   outgoingLight+=diffuseColor.rgb*(.119+.087*rim);
   #include <opaque_fragment>
  `)
 }
 tissue.customProgramCacheKey=()=>'petalScattering'
 put(geo(),tissue,island?'Apricot stems':'Fleura · Iceland poppies')
}
