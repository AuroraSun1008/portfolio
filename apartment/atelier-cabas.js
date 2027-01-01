// The flat bag pattern uses u across the panel and h in centimetres above its base.
// All appliqué, seams and finishing share this mapping, including the arm tuck.
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

export function cabas(root){
 const bag=new T.Group()
 bag.name='Coco Beach • ice denim'
 root.add(bag)
 const {sin,cos,PI,pow,abs,min,max}=Math
 const V=(x,y,z)=>new T.Vector3(x,y,z),tau=PI*2
 const ease=t=>(t=min(max(t,0),1),t*t*(3-2*t))
 const batches=[]
 function surface(label,hex,roughness,metalness=0){
  const xyz=[],tri=[],colors=[],base=new T.Color(hex)
  batches.push(()=>{
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   geo.setIndex(tri);geo.computeVertexNormals()
   const material=new T.MeshStandardMaterial({vertexColors:true,metalness,roughness,side:T.DoubleSide})
   material.name=label
   const mesh=new T.Mesh(geo,material)
   mesh.name=label;bag.add(mesh)
  })
  return (w,h,sample,light=()=>1,flip=false)=>{
   const offset=xyz.length/3
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
    const u=i/w,v=j/h,p=sample(u,v),k=light(u,v,p)
    xyz.push(p.x,p.y,p.z);colors.push(k*base.r,k*base.g,k*base.b)
    if(i<w&&j<h){
     const a=offset+i+j*(w+1),b=a+1,c=a+w+1,d=c+1
     if(flip)tri.push(a,c,b,b,c,d)
     else tri.push(a,b,c,b,d,c)
    }
   }
  }
 }
 const cloth=surface('Washed cotton',0xd8e6f4,.87),
       welt=surface('Bound edges',0xc3d6e5,.77),
       seam=surface('Quilt stitches',0xa0b7ca,.82),
       hide=surface('Cognac calfskin',0xb77745,.46),
       wax=surface('Saddle thread',0xe2a36e,.68),
       gold=surface('Fine brass links',0xeeb169,.22,.73)
 function pipe(draw,n,path,r,sides=5){
  const frames=[]
  let side=V(0,1,0)
  for(let i=0;i<=n;i++){
   const t=i/n,p=path(t)
   const along=path(min(1,t+.0001)).sub(path(max(0,t-.0001))).normalize()
   if(abs(side.dot(along))>.99)side=abs(along.x)>.5?V(0,0,1):V(1,0,0)
   const a=V().crossVectors(along,side).normalize()
   side=V().crossVectors(a,along).normalize()
   frames.push([p,side,a])
  }
  draw(n,sides,(u,v)=>{
   const [p,a,b]=frames[Math.round(n*u)]
   return p.clone().addScaledVector(a,r*cos(tau*v)).addScaledVector(b,r*sin(tau*v))
  },undefined,true)
 }

 // High gathered wings and the smooth, low bound opening between them.
 const pattern=[[-1,21.7],[-.82,25.5],[-.59,27.5],[-.42,28.3],[-.36,27.7],[-.28,23.6],[-.14,20.6],[.05,19],[.23,19.3],[.39,20.7],[.49,23.5],[.57,29],[.66,29],[.85,27.2],[1,22.6]]
 function rise(u){
  let i=0
  while(i<pattern.length-2&&u>pattern[i+1][0])i++
  const b=pattern[i],c=pattern[i+1],a=pattern[max(i-1,0)],d=pattern[min(pattern.length-1,i+2)]
  const w=c[0]-b[0],t=(u-b[0])/w
  return b[1]+(c[1]-b[1])*ease(t)+t*(1-t)*w*((1-t)*(c[1]-a[1])/(c[0]-a[0])-t*(d[1]-b[1])/(d[0]-b[0]))
 }
 function clothPoint(u,h,q,extra=0){
  const s=h/30,v=h/rise(u),edge=abs(u)
  const arch=sin(v*PI),gather=ease((edge-.25)/.3)*v**6
  const pinch=.32*sin(7*u+4*s)+.35*sin(14*u+2.7*s)+.16*cos(21*u-2*s)
  const fold=arch*(1.12*pinch+.71*sin(8*s+7*u)*edge+.41*edge*sin(26*s-9*u))+gather*(.28*sin(100*u+3*s)+.17*cos(64*u))
  const rounded=.62*(ease((edge-.9)/.1)+ease((.06-v)/.06))
  const depth=(6.75*pow(max(0,1-v),.85)+1.06+arch*1.15+fold-rounded)
  let x=-24.1+4.35*u+6.3*s+1.3*u*s
  let z=-14.75+18.4*u+9.05*s+.7*arch*sin(4*u)+.5*u*arch
  // Compress only the inside corner where the sleeve traps the cloth.
  const y=102.7-8.15*u+h+.25*arch*cos(6*u)+.2*gather*cos(100*u)
  const arm=ease((z+5.8+.18*(y-114))/6)*ease((y-96)/8)
  const gatherSide=(1-q*q)*edge**6
  x=x*(1-arm)+(-14.61+.12*(y-115))*arm
  const frontWing=ease((u-.29)/.26)*ease((s-.56)/.38)
  x-=2.15*frontWing
  z+=3.08*frontWing
  const half=depth*(1-.83*arm)+.64*frontWing
  x-=q*half+extra
  z+=q*half*.2+extra*.2+u*gatherSide*(1.03+.84*arch+.32*v*sin(5*q+v*8))
  z-=u*.6*ease((edge-.9)/.1)
  return V(x,y+.4*gatherSide*cos(v*PI),z)
 }
 const face=(u,h,q=1,lift=0)=>clothPoint(u,h,q,q*lift)
 const rim=(u,q)=>face(u,rise(u),q)
 for(const side of [-1,1]){
  cloth(124,45,(i,v)=>face(2*i-1,rise(2*i-1)*v,side),
   (i,v,p)=>{
    const ul=2*i-1
    const armShadow=.27*ease((p.z+10)/8)*ease((p.y-98)/8)
    const folds=(.038+.06*abs(ul))*cos(16*ul+v*3.5)*sin(v*PI)
    const pleats=.15*ease((abs(ul)-.28)/.2)*(1-cos(ul*100+3*v))*v**5
    return .97+folds-pleats-.16*(1-v)**15-.09*v**18-armShadow
   },side<0)
  cloth(16,30,(i,v)=>clothPoint(side,v*rise(side),1-2*i),
   (i,v)=>.92-.15*sin(PI*v)*sin(PI*i),side<0)
  const along=t=>rim(2*t-1,side)
  pipe(welt,150,along,.135,7)
  pipe(seam,150,t=>face(2*t-1,rise(2*t-1)-.33,side,.04),.031)
  pipe(welt,44,t=>face(side,t*rise(side),side),.10)
  pipe(welt,84,t=>face(2*t-1,0,side),.126,6)
  pipe(welt,34,t=>clothPoint(side,rise(side),1-2*t),.15,7)
  pipe(welt,28,t=>clothPoint(side,0,1-2*t),.115)
  // Continue the quilting across the soft tapered gussets.
  for(let k=-2;k<5;k++)for(const direction of [-1,1]){
   let a,b
   const height=t=>k*6.2+direction*t*13
   for(let i=0;i<=96;i++){
    const t=i/96
    if(height(t)<.15||height(t)>rise(side)-.22)continue
    if(a===undefined)a=t
    b=t
   }
   if(b>a)pipe(seam,18,u=>{
    const t=a+(b-a)*u,p=clothPoint(side,height(t),1-2*t)
    p.z+=side*.017
    return p
   },.033,4)
  }
  // Diamond seams are modelled on the surface, clipped at the cut edge.
  for(const slope of [-1,1])for(let k=-3;k<10;k++){
   const height=u=>6.2*k+slope*20*u
   const ok=u=>height(u)>0&&height(u)<rise(u)-.19
   let first
   for(let i=0;i<=321;i++){
    const u=i/160-1
    if(i<=320&&ok(u)){
     if(first===undefined)first=u
    }else if(first!==undefined){
     const start=first,span=u-start-.00625
     if(span>.01)pipe(seam,Math.ceil(span*56),t=>{
      const a=start+t*span
      return face(a,height(a),side,.018)
     },.034,4)
     first=undefined
    }
   }
  }
 }
 cloth(50,12,(i,j)=>clothPoint(2*i-1,0,2*j-1),()=>.84)

 // Raised interlocked leather pieces. At the two crossings invert the stack.
 for(const c of [-1,1]){
  function mark(t,r,lift){
   const a=(t-.5)*4.93
   const x=c*(2.67-r*cos(a)),y=r*sin(a)
   const over=.205*ease((c*y+2)/4)
   return face(x/20-.064,10.25+y,1,.125+over+lift)
  }
  hide(80,8,(t,v)=>mark(t,4.29+v*1.9,.072*sin(PI*v)),(t,v)=>.94+.065*sin(v*PI))
  for(const r of [4.29,6.19]){
   hide(80,2,(t,v)=>mark(t,r,-.20*v),()=>.59)
   const edge=r===4.29?r+.145:r-.145
   pipe(wax,96,t=>mark(t,edge,.026),.037,4)
  }
  for(const t of [0,1]){
   hide(8,2,(i,v)=>mark(t,4.29+i*1.9,.072*sin(i*PI)-.20*v),()=>.67)
   pipe(wax,6,i=>mark(.008+.984*t,4.44+1.59*i,.034),.036,4)
  }
 }
 // Two short, separately threaded curb chains. Frames are transported with
 // the strap over the coat's epaulet and terminate at the four gathered hems.
 for(const q of [-1,1]){
  const x=-15.32-q*.8
  const rail=new T.CatmullRomCurve3([rim(-.42,q),V(x-1.6,136.45,-9),V(x,137.57,-4.1),V(x,138.46,-1.8),
   V(x,138.62,.15),V(x,138.34,2.4),V(x,137.08,4.4),V(x,134.95,6.72),V(x+.02,131.2,8.08),rim(.62,q)])
  const count=Math.round(rail.getLength()/1.29)
  function frame(t){
   const along=rail.getTangentAt(t),b=V().crossVectors(along,V(1,0,0)).normalize()
   return [rail.getPointAt(t),V().crossVectors(b,along),b,along]
  }
  const frames=Array.from({length:count*6+1},(_,i)=>frame(i/(count*6)))
  hide(count*6,8,(u,v)=>{
   const [p,a,b]=frames[Math.round(u*count*6)]
   return p.clone().addScaledVector(a,.35*cos(tau*v)).addScaledVector(b,.17*sin(tau*v)+.135*cos(count*u*PI))
  },undefined,true)
  for(let i=0;i<count;i++){
   const [p,a,b,along]=frame((i+.5)/count)
   const angle=(i%2?-1:1)*.74
   const across=a.multiplyScalar(cos(angle)).addScaledVector(b,sin(angle))
   pipe(gold,18,t=>p.clone().addScaledVector(across,.55*cos(tau*t)).addScaledVector(along,.91*sin(tau*t)),.135,6)
  }
 }
 batches.forEach(build=>build())
 return bag
}
