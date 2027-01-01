import {coiffure} from './atelier-hair.js?v=30'
// APT. SUN — resident portrait. Coordinates in sculpt space, origin between the eyes.
// No photographs, raster face maps, video or tracking libraries are used at runtime.
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

import {mergeGeometries} from './lib/BufferGeometryUtils.js'
const {sin,cos,PI,abs,exp,sqrt,pow,max,min}=Math, tau=PI*2
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t
const sq=x=>x*x,g=(x,y)=>exp(-x*x-y*y), smooth=x=>clamp(x)**2*(3-2*clamp(x))
const V=(...p)=>new T.Vector3(...p),C=c=>new T.Color(c)
const mat=(color,roughness=.77,extra={})=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide,...extra})
const skin=mat(0xffffff,.84,{vertexColors:true}),black=mat(0x2a1412)
function grain(material,scale,amount){
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 p=floor(vViewPosition*${scale.toFixed(2)});
  float grain=fract(sin(dot(p,vec3(12.9898,78.233,23.937)))*43758.5453);
  outgoingLight*=1.+(grain-.5)*${amount.toFixed(2)};
  #include <opaque_fragment>`)
 }
 material.customProgramCacheKey=()=>String(scale)+':'+amount
}
grain(skin,2.5,.042)
const group=(root,x=0,y=0,z=0)=>{const o=new T.Group();root.add(o);o.position.set(x,y,z);return o}
function add(root,geo,m,x=0,y=0,z=0){
 const item=new T.Mesh(geo,m)
 root.add(item);item.position.set(x,y,z);return item
}
function ell(root,m,x,y,z,w,h,d){
 const obj=add(root,new T.SphereGeometry(1,36,26),m,x,y,z)
 obj.scale.set(w,h,d);return obj
}
// Parametric patches. Animated eyelids and lips share the same landmarks as the face.
function patch(root,material,n,m,sample,paint){
 const geo=new T.BufferGeometry(),positions=new Float32Array((n+1)*(m+1)*3),index=[]
 const pos=new T.BufferAttribute(positions,3)
 geo.setAttribute('position',pos)
 const color=paint?new T.BufferAttribute(new Float32Array(positions.length),3):null
 if(color)geo.setAttribute('color',color)
 const update=(initial=false)=>{
  let k=0
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++,k++){
   const [x,y,z]=sample(i/n,j/m)
   pos.setXYZ(k,x,y,z)
   if(initial&&color){const c=paint(x,y,z,i/n,j/m);color.setXYZ(k,c.r,c.g,c.b)}
   if(initial&&i<n&&j<m)index.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
  }
  if(initial)geo.setIndex(index)
  pos.needsUpdate=true;geo.computeVertexNormals()
 }
 update(true)
 const obj=add(root,geo,material);obj.rebuild=()=>update()
 return obj
}
function strand(root,points,width,m,depth=1,detail=24,sides=10){
 const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)))
 const frames=curve.computeFrenetFrames(detail,false)
 const path=curve.getSpacedPoints(detail)
 return patch(root,m,sides,detail,(u,v)=>{
  const i=Math.round(v*detail),r=typeof width==='function'?width(v):width
  return path[i].clone().addScaledVector(frames.normals[i],r*cos(tau*u)).addScaledVector(frames.binormals[i],r*depth*sin(tau*u)).toArray()
 })
}
// Cross sections use Hermite tangents to keep cheekbones, temples and jaw continuous.
function profile(rows){
 return y=>{
  let i=0
  while(i<rows.length-2&&y>rows[i+1][0])i++
  const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(rows.length-1,i+2)]
  const h=c[0]-b[0],t=clamp((y-b[0])/h)
  return b.slice(1).map((p,j)=>{
   const k=j+1
   return mix(p,c[k],smooth(t))+t*(1-t)*h*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-p)/(d[0]-b[0]))
  })
 }
}
// Cross sections use the interpupillary midpoint as their datum. Depth is
// graduated separately from width so the mandible can roll under the chin.
const skull=profile([
 [-141,.1,.1,64],[-140.3,8.7,8,58],[-138,17.5,15,55],[-134,27.4,23,51],
 [-124,43.4,37,41],[-109,60,53,27.5],[-89,74,68,15],
 [-68,83.5,82,3],[-43,90.4,95,-9.8],[-22,93,101,-15.8],[-5,93.7,104,-20.2],
 [16,96.2,106.3,-21.1],[40,98.5,108.6,-20],[72,98,106,-22],
 [103,89,94,-23],[130,66,69,-22],[147,38,41,-24],[155,.1,.1,-23]
])
const faceCache=new Map()
const dims=y=>{
 // Most vertices in an eyelid or arc query the same cross section.
 let d=faceCache.get(y)
 if(!d){d=skull(y);if(faceCache.size<11000)faceCache.set(y,d)}
 return d
}
function relief(x,y){
 const a=abs(x),q=(a-42.8)/25
 const cheeks=6.6*g((a-53)/33,(y+31)/25)+4.6*g((a-43)/31,(y+54)/29)
  -9.35*g(q,(y-3.7)/18)+4.1*g((a-46)/34,(y-22.5)/12)
  +1.77*g(q,(y+13.2)/4.1)-.6*g(q,(y+17.1)/3.5)
  -2.4*g((a-27)/9,(y+6)/10)+1.4*g((a-14)/15,(y-20)/20)
 // Curved bridge with a narrower root, round projecting tip, recessed
 // nostrils with a raised rim, and a soft transition to the philtrum.
 const flare=smooth((-y-37)/18)
 const nose=12.4*g(x/(11.8+1.4*flare),(y+27)/35)+5.6*g(x/16,(y+43)/18)
  +14.75*g(x/12.6,(y+56)/10.8)+3.8*g((a-3.9)/6.5,(y+56)/6.5)
  +8.4*g((a-15.2)/7.4,(y+58.6)/8.1)-1.54*g((a-21.6)/3.4,(y+59)/8.6)
  +8.45*g(x/6.9,(y+64.6)/5.7)-3.7*g((a-11.4)/4.1,(y+64)/2.9)
  -2.4*g((a-11)/11,(y+68.3)/2.6)+.72*g((a-15)/6,(y+65.9)/2)
 const lips=5.9*g(x/34,(y+91)/21)+1.64*g((a-5.2)/3.9,(y+78.6)/8)
  -1.07*g(x/3.6,(y+78.3)/6.5)-3.4*g((a-27)/6.5,(y+94.7)/5.9)
  +3.35*g(x/21,(y+95)/10)-3.82*g(x/18,(y+111.9)/5.5)+4.58*g(x/23,(y+124)/11.9)
 return cheeks+nose+lips
}
function faceZ(x,y){
 const [w,d,z]=dims(y),f=max(0,1-sq(x/w))
 return z+d*pow(f,.403)+relief(x,y)*smooth(2*sqrt(f))
}
const base=C(0xeec6bb),rose=C(0xd87d80),wine=C(0x663440),taupe=C(0x764447),milk=C(0xffeddf)
function complexion(x,y){
 const a=abs(x),c=base.clone()
 const orbit=(a-44)/29
 // Skin colour varies in soft fields. Broad, cool half tones across the
 // orbit and jaw and warmer convex cheek pads retain detail at web scale.
 const valley=g((a-44)/34,(y-2)/17)
 const under=g((a-41)/24,(y+10+.003*(a-43)**2)/6.7)
 const alar=g((a-16)/9,(y+62)/9.4)
 c.lerp(rose,
   .43*g((a-61)/33,(y+30)/21)+.13*g((a-45)/37,(y+42)/31)
   +.43*g(x/21,(y+56)/12)+.50*g(x/28,(y+95)/13)+.16*alar)
 c.lerp(taupe,clamp(.46*valley+.36*g(orbit,(y-9)/10)+.19*under
   +.18*g((a-14)/6.8,(y+33)/23)+.34*g((a-20)/3.2,(y+59)/7.4)
   +.47*g((a-27)/5.2,(y+95)/4.1)+.39*g(x/17,(y+110)/4.8)
   +.18*g(x/11,(y+78)/6.7)+.36*g((a-46)/27,(y-26)/6.4)))
 c.lerp(wine,.69*g((a-11)/6,(y+64.2)/4.1)+.47*g(x/14,(y+68.4)/3.1)+.35*g((a-63)/12,y/9))
 c.lerp(milk,.53*g(x/5.3,(y+53.3)/3.7)+.132*g((a-47)/19,(y+14.1)/2.3)
   +.23*g(x/5.3,(y+27)/15)+.18*g(x/18,(y+122)/7)+.11*g((a-35)/16,(y-16)/5.2)
   +.29*g((a-5)/3,(y+82)/3.4))
 c.lerp(C(0x927e8e),.12*g((a-69)/25,(y+82)/32)+.095*g(x/37,(y-38)/45)+.1*under)
 return c.multiplyScalar(1-.27*smooth((y-12)/77)-.32*smooth((a-57)/39)-.11*g((a-59)/24,(y-63)/27)
   -.14*g((a-67)/17,(y+70)/35)-.23*valley-.09*under-.12*alar-.16*g(x/24,(y+70)/6)-.16*g(x/17,(y+111)/5.7))
}
function sculpt(head,drivers,pose){
 skin.name='Porcelain skin'
 skin.roughness=.49
 skin.metalness=0
 const mask=patch(head,skin,336,264,(u,v)=>{
  // Direct more loops toward the nasolabial and orbital regions.
  const y=mix(-141,155,v-.119*sin(PI*v)),a=(u-.5)*tau-.62*sin((u-.5)*tau)
  const [w,d,z]=dims(y),x=w*sin(a),f=cos(a)
  return [x,y,f>0?faceZ(x,y):z+d*f]
 },(x,y,z)=>z<5?base.clone().multiplyScalar(.75):complexion(x,y))
 mask.name='Aurora · facial planes'
 for(const s of [-1,1]){
  const nares=mat(0xffffff,.93,{vertexColors:true})
  nares.name='Nasal sill'
  patch(head,nares,36,9,(u,v)=>{
   const k=sin(PI*u)**.72
   const x=s*(6.85+9.37*u),y=-65.75+.94*u+1.82*k+(v-.52)*3.22*k
   return [x,y,faceZ(x,y)+.115]
  },(x,y,z,u,v)=>C(0x562b2e).lerp(complexion(x,y),1-.87*pow(sin(PI*v)*sin(PI*u),.69)))
  const ear=group(head,95*s,-19,-2);ear.rotation.y=s*.7
  ell(ear,mat(0xc89383),0,0,0,14,28,11)
  ell(ear,mat(0x975d52),0,3,7,9,17,6)
  strand(ear,[[-4*s,0,12],[-1*s,12,13],[5*s,8,12],[1*s,-7,12]],t=>2*sin(t*PI),mat(0xd7a496))
  eyes(head,s,drivers,pose)
 }
 const lipstick=mat(0xffffff,.32,{vertexColors:true})
 lipstick.name='Rose silk'
 const seam=u=>-94.8+.29*u-.46*g(u/.18,0)+.47*g((abs(u)-.34)/.24,0)
              +(-1.6+pose.smile*11.3)*u*u*u*u+pose.smile*1.22*u*u
 const breadth=()=>28.36+pose.smile*6.52
 const power=u=>pow(max(0,1-u*u),.95)
 const pout=(u,v,top)=>(1.96*(1-v)+(top?1.51:2.84)*sin(PI*v)*pow(1-v,.32)+.5*sin(PI*v*2)*(1-v))*power(u)
 for(const top of [true,false]){
  const lip=patch(head,lipstick,104,19,(i,v)=>{
   const u=i*2-1,a=abs(u),x=breadth()*u
   const peak=top?12.82+2.17*g((a-.29)/.24,0)-1.19*g(u/.18,0):14.65+1.03*g((a-.38)/.27,0)
   const f=power(u)*(1-.13*pose.smile)*(1-.49*smooth((a-.63)/.38))
   const y=seam(u)+(top?1:-1)*f*(.03+peak*v)
   const etch=.075*sin(127*u+2.6*sin(15*u)+v*1.42)*sin(PI*v)*power(u)
   return [x,y,faceZ(x,y)+.079+pout(u,v,top)+etch]
  },(x,y,z,i,v)=>{
   const u=i*2-1
   const c=C(top?0xb85659:0xdc7874).lerp(C(0x81373c),.49*(1-v)**4)
   c.lerp(complexion(x,y),max(smooth((v-.27)/.68),smooth((abs(u)-.57)/.42)))
   c.lerp(milk,(top?.04*g(u/.32,(v-.61)/.17):.29*g((u+.025)/.32,(v-.325)/.093))*(.73+.27*sin(105*u)))
   return c.multiplyScalar(1-(1-v)*(.16*u*u+.046*sin(139*u+sin(28*u)+1.6*v)))
  })
  lip.name=top?'Cupid bow':'Lower lip';drivers.push(lip)
 }
 const line=mat(0xffffff,.72,{vertexColors:true})
 line.name='Lip seam'
 drivers.push(patch(head,line,88,5,(i,v)=>{
  const u=i*2-1,x=breadth()*u,f=power(u)
  const y=seam(u)+f*(v-.5)*(1.28+.7*cos(3.4*PI*u))
  return [x,y,faceZ(x,y)+.218+2.21*f]
 },(x,y,z,t,v)=>C(0x672e36).lerp(C(0xa85851),max(.72*abs(2*v-1),smooth((abs(t*2-1)-.62)/.36)))))
}

// One indexed mesh per fringe. The base of each fibre follows the actual
// lid or brow surface while its free end bends away from the eye.
function fringe(root,material,count,segments,point){
 const geometry=new T.BufferGeometry(),index=[]
 const n=count*(segments+1)*2
 const p=new T.BufferAttribute(new Float32Array(n*3),3)
 const color=new T.BufferAttribute(new Float32Array(n*3),3)
 geometry.setAttribute('position',p);geometry.setAttribute('color',color)
 const mesh=add(root,geometry,material)
 mesh.rebuild=(initial=false)=>{
  let k=0
  for(let j=0;j<count;j++){
   const sample=point(j)
   for(let r=0;r<=segments;r++){
    const [x,y,z,dx,dy,c]=sample(r/segments)
    p.setXYZ(k,x-dx,y-dy,z);p.setXYZ(k+1,x+dx,y+dy,z)
    if(initial){
     color.setXYZ(k,c.r,c.g,c.b);color.setXYZ(k+1,c.r,c.g,c.b)
     if(r<segments)index.push(k,k+1,k+2,k+1,k+3,k+2)
    }
    k+=2
   }
  }
  if(initial)geometry.setIndex(index)
  p.needsUpdate=true;geometry.computeVertexNormals()
 }
 mesh.rebuild(true)
 return mesh
}
function eyes(head,s,drivers,pose){
 const side=s<0?'left':'right',opening=()=>1-pose[side]
 const x0=22.3,w=41.7,at=t=>s*(x0+w*t)
 const arch=t=>pow(max(0,sin(PI*t)),.79)
 const bounds=t=>{
  const k=arch(t),h=opening()
  const line=-3.93+2.91*t-2.97*k+.16*sin(t*2*PI)+pose.smile*1.67*k
  const lift=(12.02+.09*s-.78*pose.smile)*(1.08-.1*t)*h*k
  return [line+lift,line-(3.43-1.54*pose.smile)*k*h*(.82+.38*t)]
 }
 function cap(t,y){
  const k=arch(t)
  return .106+smooth(7*t)*smooth((1-t)*7)*.11+k*(5.62-.024*(y+.21)**2)
 }
 const surface=(t,y)=>faceZ(at(t),y)+cap(t,y)
 const lens=mat(0xffffff,.405,{map:irisMap(),vertexColors:true})
 lens.name='Tea cornea'
 lens.onBeforeCompile=shader=>{
  // Catchlights travel with the iris. Keep the larger key reflection translucent.
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
    'outgoingLight -= .79 * (reflectedLight.directSpecular + reflectedLight.indirectSpecular);\n#include <opaque_fragment>')
 }
 
 const eye=patch(head,lens,64,21,(t,v)=>{
  const [a,b]=bounds(t),y=mix(b,a,v)
  return [at(t),y,surface(t,y)]
 },(x,y,z,t,v)=>C(0xf0e6e6).lerp(C(0xba7067),.82*pow(abs(2*t-1),4))
   .multiplyScalar((.25+.54*arch(t))*(1-.8*v**1.65-.28*(1-v)**5)))
 eye.name=s<0?'Iris.R':'Iris.L'
 const geo=eye.geometry,{position:P}=geo.attributes
 const uv=new T.BufferAttribute(new Float32Array(P.count*2),2)
 geo.setAttribute('uv',uv)
 function move(dx,dy){
  for(let i=0;i<P.count;i++)uv.setXY(i,.5+(P.getX(i)-s*42.77-dx)/61.6,.5+(P.getY(i)+.34-dy)/61.6)
  uv.needsUpdate=true
 }
 move(0,0);pose.irises.push(move);drivers.push(eye)
 const lid=mat(0xffffff,.58,{vertexColors:true})
 lid.name='Orbital skin'
 const lidDepth=(t,top,v)=>{
  const e=bounds(t)[top?0:1],k=arch(t)
  const y=mix(e,top?mix(e+1.8,21.4,k):mix(e-1.75,-17.9,k),v)
  const extra=top?(.84*g((v-.16)/.15,0)-.52*g((v-.334)/.085,0)):.93*g((v-.37)/.265,0)
  const edge=smooth(6*t)*smooth(6*(1-t))
  const drop=smooth(v)**.75
  const z=faceZ(at(t),y)+(cap(t,e)+.085)*(1-drop)**1.52*mix(1,edge,smooth(v/.35))+k*extra*edge-.12*drop
  return [at(t),y,z]
 }
 for(const top of [true,false]){
  const invert=top?s<0:s>0
  const piece=patch(head,lid,64,18,(t,v)=>lidDepth(invert?1-t:t,top,v),(x,y,z,q,v)=>{
   const t=invert?1-q:q
   const shade=top?C(0x62353a):C(0x824547)
   const tone=complexion(x,y)
   const softness=arch(t)**.65*smooth(t*7)*smooth((1-t)*7)
   const c=tone.clone().lerp(shade,softness*(1-smooth(v*1.48))*(.93-.53*sin(v*PI*2.1)))
   if(top)c.lerp(C(0x68383c),.76*g((v-.335)/.053,0)*softness)
   else c.lerp(milk,.12*g((v-.47)/.146,0)*softness)
   return c
  })
  // Feather lid normals into the cheek and brow plane. Match each
  // vertex to a sample on the underlying facial surface.
  const nativeUpdate=piece.rebuild
  const smoothLid=()=>{
   const {position,normal}=piece.geometry.attributes
   for(let i=0;i<position.count;i++){
    const v=Math.floor(i/65)/18,t=(i%65)/64
    const fade=smooth((v-.22)/.44)+(1-smooth(9*min(t,1-t)))*(1-smooth((v-.22)/.44))
    if(!fade)continue
    const x=position.getX(i),y=position.getY(i)
    const a=(faceZ(x-.36,y)-faceZ(x+.36,y))/.72,b=(faceZ(x,y-.36)-faceZ(x,y+.36))/.72
    const l=Math.hypot(a,b,1)
    normal.setXYZ(i,mix(normal.getX(i),a/l,fade),mix(normal.getY(i),b/l,fade),mix(normal.getZ(i),1/l,fade))
   }
   normal.needsUpdate=true
  }
  smoothLid()
  piece.rebuild=()=>{nativeUpdate();smoothLid()}
  piece.name=top?'Upper eyelid':'Lower eyelid'
  drivers.push(piece)
 }
 // Warm waterline with a pale, almost translucent wet edge.
 const rim=mat(0xffffff,.31,{vertexColors:true})
 rim.name='Waterline'
 drivers.push(patch(head,rim,60,4,(t,v)=>{
  const [x,y,z]=lidDepth(t,false,.02+v*.114)
  return [x,y,z+.095]
 },(x,y,z,t,v)=>C(0x9a4f4c).lerp(C(0xffc3af),.59*sin(v*PI)*arch(t))))
 if(s<0){
  const mole=patch(head,mat(0x492527),24,5,(u,v)=>{
   const x=-43.2+1.01*v*cos(tau*u),t=(-x-x0)/w
   const y=bounds(.49)[0]+5.78+v*1.02*sin(tau*u)
   const a=bounds(t)[0],p=lidDepth(t,true,clamp((y-a)/mix(1.8,21.4-a,arch(t))))
   return [x,y,p[2]+.2+.17*(1-v*v)]
  })
  mole.name='Beauty mark | right upper eyelid';drivers.push(mole)
 }
 const pencil=mat(0xffffff,.72,{vertexColors:true})
 pencil.name='Lash line'
 drivers.push(patch(head,pencil,92,6,(u,v)=>{
  const t=u*1.079,r=min(1,t),tail=max(0,t-1)
  const x=at(t),y=bounds(r)[0]+tail*(6+19*tail)+(.35+2.49*smooth(1.69*t))*(v-.29)*smooth(t*6)*(1-smooth((t-.81)/.269))
  const e=bounds(r)[0]
  const z=faceZ(x,y)+cap(r,e)+.51
  return [x,y,z]
 },(x,y,z,u,v)=>C(0x2b1419).lerp(C(0x88615b),.56*v*v+.38*(1-smooth(u*3.4)))))
 const hairs=mat(0xffffff,.71,{vertexColors:true})
 hairs.name='Silk lashes'
 for(const top of [true,false]){
  const n=top?58:25
  const lashes=fringe(head,hairs,n,8,j=>{
   const f=(j+.34+.306*sin(j*5.384))/(n+1),t=.096+.898*f
   const h=(top?4.51+1.57*cos(j*1.91)+.91*sin(j*1.62):1.97+.54*sin(j*8.12))*(.68+.54*f)
   const base=bounds(t)[top?0:1],x=at(t),z=surface(t,base)
   const spread=(top?.84:.49)*f+.21*sin(j*4.77)
   const start=top?.72:-.34
   const c=C(top?0x341d22:0x754f49).multiplyScalar(.74+.52*f+.31*sin(j*13))
   return v=>{
    const dx=(top?.345:.147)*(1-v**1.4)*(.76+.21*cos(j*3.91))
    const curl=top?(v*v*.83+.17*v)*(.18+.82*opening()):-v
    return [x+s*h*spread*v+.21*s*sin(v*PI),base+start+h*curl-(top?(1-opening())*3*v:0),z+.57+(top?5.99:2.42)*v*(1.4-.55*v),dx,-s*dx*spread*.55,c]
   }
  })
  lashes.name=top?'Upper lash fan':'Lower lash fan'
  drivers.push(lashes)
 }
 // A fine, tapered brow powder base and individually combed hairs.
 const brow=mat(0xffffff,.92,{vertexColors:true});brow.name='Velvet brow'
 const browPoint=(t,v)=>{
  const x=s*(20.85+53.9*t),wave=sin(PI*.974*t)
  const mid=25.05+4.6*wave-2.95*t*t+.59*s*wave+pose.brow*((1-t)*s*6+3)
  const y=mid+(v-.49)*10.27*pow(max(0,sin(PI*t)),.44)*(1.26-.81*t)
  return [x,y,faceZ(x,y)]
 }
 const bed=patch(head,brow,64,9,(t,v)=>{
  const [x,y,z]=browPoint(t,v);return [x,y,z+.24]
 },(x,y,z,t,v)=>complexion(x,y).lerp(C(0x5c3d38),(.37+.47*smooth(t*2.35))*pow(sin(v*PI)*sin(t*PI),.48)))
 drivers.push(bed)
 const fibres=fringe(head,brow,94,6,i=>{
  const j=i/94,a=.02+.935*j,tint=(1+sin(i*33.11))*.5
  const k=.048+.24*smooth(a*3)
  const start=.027+.58*(.5+.5*cos(11.917*i+3.3*sin(i*7.29)))
  const shade=C(0x67443c).lerp(C(0xcc9e8b),.17+.26*tint+.27*(1-smooth(3*a)))
  return v=>{
   const t=a+v*k*(1-a),y=start+(.624-.37*j)*sin(v*1.94)-.19*j*v
   const [px,py,z]=browPoint(t,y)
   const depth=(.092+.045*tint)*(1-v*v)
   return [px,py,z+.45+.22*sin(v*PI),-s*depth*(1-t),depth,shade]
  }
 })
 fibres.name='Brow hairs';drivers.push(fibres)
}
let iris
function irisMap(){
 if(iris)return iris
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 c.translate(256,256)
 const fill=(r,f,x=0,y=0)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
 c.fillStyle='#dfcfcf';c.fillRect(-256,-256,512,512)
 const grad=c.createRadialGradient(0,0,28,0,0,89)
 for(const [t,f] of [[0,'#46312b'],[.23,'#916a4d'],[.54,'#6e503c'],[.76,'#49302c'],[.88,'#331f23'],[1,'#dfcfcf']])grad.addColorStop(t,f)
 fill(90,grad)
 for(let i=0;i<420;i++){
  c.rotate(2.4);c.fillStyle=i%4?'#16081336':'#f2b17b44';c.fillRect(-1,33+i%25,.65+i%2,9+i%20)
 }
 c.setTransform(1,0,0,1,256,256)
 fill(38,'#30191c');fill(33,'#120d13')
 const shade=c.createLinearGradient(0,-66,0,66)
 shade.addColorStop(0,'#1d1119c4');shade.addColorStop(1,'#371d1f00')
 fill(87,shade)
 fill(22,'#fff4f518',-17,-23);fill(8.5,'#fff9ed',-19,-19);fill(3.1,'#fff0e5cd',-7,-26);fill(3.9,'#fff3f67a',40,39)
 iris=new T.CanvasTexture(canvas);iris.colorSpace=T.SRGBColorSpace
 return iris
}

function sunglasses(root){
 const frame=mat(0x241919,.21,{metalness:.23}),silver=mat(0xcdc7c0,.19,{metalness:.85})
 const lens=mat(0xffffff,.11,{metalness:.42,vertexColors:true})
 lens.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
   vec3 r=reflect(normalize(-vViewPosition),normal);
   float panel = smoothstep(.93,.98,cos(12.0*r.x+3.0*r.y))*smoothstep(.44,.57, r.y)*(1.-smoothstep(.63,.67,r.y));
   outgoingLight+=vec3(.2,.19,.21)*panel;
   #include <opaque_fragment>`)
 }
 for(const s of [-1,1]){
  const point=(u,r,d)=>{
   const a=tau*u,k=x=>Math.sign(x)*abs(x)**.78
   const x=56+51*k(cos(a))*r,y=33*k(sin(a))*r+x*.11-5
   return [s*x,148+y,113-.0036*x*x-.67*y+d]
  }
  patch(root,lens,80,14,(u,v)=>point(u,v,5*(1-v*v)),(x,y)=>C(0x231617).lerp(C(0x90634d),clamp((172-y)/58)))
  patch(root,frame,80,12,(u,v)=>point(u,1+.081*cos(v*tau),4.6*sin(v*tau)))
  strand(root,[[106*s,158,64],[109*s,145,33],[107*s,103,-14],[105*s,54,-38],[104*s,2,-47]],3.5,frame,1.35)
  for(let i=0;i<2;i++)ell(root,silver,...point(.042+i*.022,1,4.9),1.25,1.25,1.25)
 }
 strand(root,[[-9,149,111],[0,151,111],[9,149,111]],4,frame)
}
function batch(root,drivers){
 const sets=new Map()
 for(const m of root.children){
  if(m.isGroup){batch(m,drivers);continue}
  if(drivers.includes(m))continue
  if(!sets.has(m.material))sets.set(m.material,[])
  sets.get(m.material).push(m)
 }
 for(const [material,items] of sets)if(items.length>1){
  const parts=items.map(obj=>{
   obj.updateMatrix();const geo=obj.geometry.applyMatrix4(obj.matrix)
   geo.deleteAttribute('uv');root.remove(obj)
   return geo
  })
  add(root,mergeGeometries(parts),material)
 }
}
export function portrait(body){
 const pivot=group(body,0,148.8,.3),head=group(pivot,0,6.2,0)
 pivot.name='Atlas | turn and tilt';head.name='Portrait'
 head.scale.set(.078,.079,.078)
 const pose={smile:0,brow:0,left:0,right:0,irises:[]},drivers=[]
 sculpt(head,drivers,pose)
 const locks=group(head),glasses=group(head)
 locks.name='Chestnut | layered waves';glasses.name='Espresso acetate'
 coiffure(locks,locks,{mat,ell,patch,strand,add,C,V});sunglasses(glasses)
 batch(head,drivers)
 // Cache each extreme pose once. The live page slides between vertex arrays
 // rather than re-evaluating sculpt coordinates on every animation frame.
 function snapshot(){
  return drivers.map(o=>{
   const {position,normal}=o.geometry.attributes
   return [position.array.slice(),normal.array.slice()]
  })
 }
 const rest=snapshot(),poses=new Map()
 const channels=drivers.map(o=>[o.geometry.attributes.position,o.geometry.attributes.normal])
 function blend(type,strength){
  if(!poses.has(type)){
   pose.smile=.93*(type==='smile'?1:type==='wink'?.45:0)
   pose.brow=type==='brow'?1:type==='wink'?.52:0
   pose.left=Number(type==='blink'||type==='wink')
   pose.right=Number(type==='blink')
   for(const mesh of drivers)mesh.rebuild()
   poses.set(type,snapshot())
  }
  const dest=poses.get(type)
  for(let i=0;i<channels.length;i++)for(let c=0;c<2;c++){
   const attr=channels[i][c],array=attr.array,a=rest[i][c],b=dest[i][c]
   for(let j=0;j<array.length;j++)array[j]=a[j]+strength*(b[j]-a[j])
   attr.needsUpdate=true
  }
 }
 let key='',lastStep='0'
 function play({x=0,y=0,smile=0,blink=0,wink=0,brow=0,interactive=false}={}){
  if(interactive){
   const type=wink?'wink':brow?'brow':smile?'smile':'blink'
   const strength=max(wink,brow,smile,blink)
   const state=strength>.001?type+strength.toFixed(3):'0'
   if(lastStep!==state){
    blend(state==='0'?(poses.keys().next().value||type):type,state==='0'?0:strength)
    lastStep=state;key=''
   }
  }else{
   const state=[smile,blink,wink,brow].map(n=>n.toFixed(3)).join()
   if(key!==state){
    key=state;pose.smile=smile*.93;pose.brow=brow
    pose.left=max(blink,wink);pose.right=blink
    for(const mesh of drivers)mesh.rebuild()
   }
  }
  for(const set of pose.irises)set(6.4*x,3.9*y)
  pivot.rotation.set(.009-.09*y,.186*x,-.027*x+.073*wink,'YXZ')
 }
 play()
 return {play,pivot,head,drivers}
}
