// APT. SUN • tailored, high-rise bootcut with a leather cinch and platform sandals.
// All surfaces share the same centimetre coordinate system as the shirt and coat.
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
const {sin,cos,PI,exp,pow,abs,sqrt,min,max}=Math, TAU=2*PI
const V=(...a)=>new T.Vector3(...a),mix=(a,b,k)=>a+(b-a)*k
const clamp=t=>min(max(t,0),1), smooth=t=>clamp(t)**2*(3-2*clamp(t))
const bump=x=>exp(-x*x)
function profile(rows){
 return y=>{
  const j=max(1,rows.findIndex(r=>r[0]>=min(y,rows.at(-1)[0])))
  const a=rows[max(0,j-2)],b=rows[j-1],c=rows[j],d=rows[min(rows.length-1,j+1)]
  const h=c[0]-b[0],t=clamp((y-b[0])/h)
  return b.slice(1).map((v,k)=>{
   k++
   return mix(v,c[k],smooth(t))+t*(1-t)*h*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-v)/(d[0]-b[0]))
  })
 }
}
const waist=profile([[77,15.7,9.25],[85,16.5,10.3],[94,15,10],[100,13.18,9.62],[103,12.3,9.2],[105,12.1,9.1]])
const leg=profile([[4,8.38,10.2,8.93,1.6],[10,8.08,9.38,8.6,.87],[18,7.52,8.3,8.17,.1],
 [32,6.45,7.2,7.6,-.4],[42,5.64,6,7.15,.35],[49,5.25,5.63,7.15,1.32],[53,5.38,5.76,7.22,1.45],
 [60,5.94,6.72,7.41,.8],[71,7.18,8.05,7.88,.34],[78,7.69,8.82,7.95,.13],[88,8.1,9.6,8.1,0]])
// Waist, yoke and fly all sample the same surface as the two hip panels.
function hip(a,y,d=0){
 const [w,z]=waist(y)
 return [(w+d)*sin(a),y,(z+d)*cos(a)-bump((y-85)/7)*.44]
}
function side(s,a,y,d=0){
 const [rx,rz,cx,cz]=leg(y),t=smooth((y-76)/9)
 const k=smooth((83-y)/12)
 const q=y+1.9*sin(a)+1.63*cos(a)+s*.7
 const knee=bump((y-49)/6)*(.224*sin(q*1.39)+.095*sin(2.8*q))
 const fold=k*(.14*cos(7*a+.09*y)+knee+.19*bump((y-72)/6)*sin(.87*y+4*cos(a)))
 const phi=PI/2-Math.sign(a)*min(PI/2,abs(a)*.68)
 const H=hip(phi,y,d)
 const z=cz-s*8.3*smooth((81-y)/68)
 return [s*mix(cx+(rx+fold+d)*cos(a),H[0],t),y,mix(z+(rz+fold+d)*sin(a),H[2],t)]
}
// Hand-built indexed patches, batched per material after transforming into local space.
export function denim(root){
 const lower=new T.Group();lower.name='Aurora • Denim and platforms';root.add(lower)
 const sets=new Map()
 function mat(name,col,roughness=.73,metalness=0,params={}){
  return new T.MeshStandardMaterial({name,color:col,roughness,metalness,side:T.DoubleSide,...params})
 }
 function put(m,g){
  if(!m.map)g.deleteAttribute('uv')
  if(!sets.has(m))sets.set(m,[])
  sets.get(m).push(g)
 }
 function grid(m,U,D,fn,shade){
  const p=[],idx=[],colors=[]
  for(let j=0;j<=D;j++)for(let i=0;i<=U;i++){
   const q=fn(i/U,j/D),n=p.length/3
   p.push(...q)
   if(shade){const k=shade(q,i/U,j/D);colors.push(k,k,k)}
   if(j<D&&i<U)idx.push(n,n+1,n+U+1,n+1,n+U+2,n+U+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  if(shade)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(m.map){
   const uv=[]
   for(let j=0;j<=D;j++)for(let i=0;i<=U;i++)uv.push(i/U*6,p[(j*(U+1)+i)*3+1]/8)
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
  g.setIndex(idx);g.computeVertexNormals();put(m,g)
 }
 function line(m,r,N,f,closed=false){
  const pts=Array.from({length:N+(closed?0:1)},(_,i)=>V(...f(i/N)))
  put(m,new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed),N,r,4,closed))
 }
 function oval(m,p,a,b,c,r=0){
  put(m,new T.SphereGeometry(1,12,8).scale(a,b,c).rotateY(r).translate(...p))
 }
 const cotton=mat('Inky indigo • worn twill',0x202944,.86,0,{vertexColors:true})
 const tile=new Uint8Array(128*128*4)
 for(let j=0;j<128;j++)for(let i=0;i<128;i++){
  const n=4*(j*128+i),k=236+9*cos((j-2*i)*PI/4)+6*sin(j*PI/2)+4*sin(28*i+17*j)
  tile[n]=tile[n+1]=tile[n+2]=k;tile[n+3]=255
 }
 const weave=new T.DataTexture(tile,128,128)
 weave.wrapS=weave.wrapT=T.RepeatWrapping
 weave.colorSpace=T.SRGBColorSpace;weave.generateMipmaps=true
 weave.minFilter=T.LinearMipmapLinearFilter;weave.magFilter=T.LinearFilter
 weave.needsUpdate=true;cotton.map=weave
 const seam=mat('Indigo binding',0x131e36),light=mat('Worn edge',0x364462)
 const thread=mat('Honey topstitch',0xab7440),belt=mat('Midnight leather',0x172438,.39)
 const gilt=mat('Brushed brass',0xcf9e59,.25,.84)
 const edge=mat('Dark outsole',0x391f1a),foot=mat('Sandals • skin',0xefbfaa)
 const red=mat('Oxblood platforms',0x9e3826,.38),band=mat('Persimmon straps',0xb74530,.34)
 const piping=mat('Burnished edging',0xd27355,.4),nail=mat('Peach polish',0xe8a596,.42)
 for(const s of [-1,1]){
  const hem=a=>6.3+1.32*sin(a)+.14*cos(4*a)
  grid(cotton,56,83,(u,v)=>{
   const a=s*TAU*(.5-u)
   return side(s,a,mix(hem(a),104.92,v))
  },([x,y,z],u,v)=>{
   const a=TAU*(.5-u)*s
   return .81+.22*sin(a)**2+.28*bump((y-65)/18)*max(0,sin(a))
    +.13*sin(19*u+5*v)+.04*cos(108*u+8*v)+.08*sin(7*x+31*y+11*z)
  })
  // Lap-felled seam and ochre topstitch fall from the waistband to the boot.
  for(const [a,m,r] of [[-.034,seam,.098],[.018,light,.077],[.059,thread,.042]]){
   line(m,r,85,t=>side(s,a,mix(hem(a),104.8,t),r*.47))
  }
  for(const [h,m,r] of [[0,seam,.115],[.42,thread,.058],[.61,light,.047]]){
   line(m,r,68,t=>{const a=TAU*(t-.5);return side(s,a,hem(a)+h,.034)},true)
  }
  // Front pocket and back patch pocket. Each follows the hip curve.
  const front=(t,dy)=>hip(s*(.46+1.01*pow(t,1.48)),100.9-5.9*sin(1.57*t)+dy,.086)
  line(seam,.15,35,t=>front(t,0))
  for(const dy of [-.23,-.43])line(thread,.041,35,t=>front(t,dy))
  for(const t of [.015,.92])oval(gilt,front(t,-.28),.28,.28,.24)
  const back=(t,v)=>hip(s*(2.08+.88*t),94.2-1.45*t-v*(9.2+1.7*sin(PI*t)),.105)
  grid(light,24,12,back)
  for(const k of [0,1]){
   line(thread,.042,24,t=>back(t,k))
   line(thread,.042,14,t=>back(k,t))
  }
  line(thread,.042,28,t=>back(t,.36+.12*sin(PI*t)))
  line(thread,.047,28,t=>hip(s*(PI/2+PI*t/2),100-3.58*t,.07))
  // Centre fly and slightly curved waistband.
  line(thread,.037,30,t=>hip(s*.013,85.2+15.8*t,.054))
  platform(s)
 }
 // Inseam gusset, widening from the crotch point toward the fly and seat.
 grid(seam,6,26,(u,v)=>{
  const y=76+9*abs(2*v-1),a=v<.5?-PI:PI
  const L=side(-1,a,y),R=side(1,a,y)
  return L.map((k,i)=>mix(k,R[i],u))
 })
 line(thread,.053,42,t=>hip(.176*(1-(1-t)**6),86+t*14.8,.062))
 line(seam,.075,32,t=>hip(0,85+t*16,.04))
 grid(belt,96,12,(u,v)=>hip(TAU*u,103+1.62*cos(TAU*v),.22+.235*sin(TAU*v)))
 for(const dy of [-1.61,1.61]){
  line(belt,.109,88,t=>hip(TAU*t,103+dy,.225),true)
  line(light,.037,88,t=>hip(TAU*t,103+dy*.87,.344),true)
  line(thread,.039,88,t=>hip(TAU*t,103+dy*1.145,.037),true)
 }
 for(const a of [-2.6,-1.48,-.55,.55,1.48,2.6,PI]){
  const at=(u,t)=>hip(a+(u-.5)*.095,100.67+4.29*t,.12+.46*pow(max(0,sin(PI*t)),.29))
  grid(seam,6,18,at)
  for(const u of [.1,.9])line(light,.047,18,t=>at(u,t))
  for(const t of [.061,.953])line(thread,.06,4,u=>at(u,t))
 }
 // Square buckle with radiused corners, central tongue and adjustment holes.
 line(gilt,.157,56,t=>{
  const a=TAU*t,round=x=>Math.sign(x)*pow(abs(x),.22)
  return [2.22*round(sin(a)),103+1.88*round(cos(a)),9.825]
 },true)
 line(gilt,.1,7,t=>[2.27*t,103,9.825+.19*sin(PI*t)])
 for(let j=0;j<3;j++)oval(seam,hip(-.234-j*.119,103,.454),.124,.124,.065)
 function platform(s){
  // Last, insole, toe platform and free-standing block heel share a common foot frame.
  const yaw=s*.127, point=(x,y,z)=>[s*8.7+x*cos(yaw)+z*sin(yaw),y,-s*8.3-x*sin(yaw)+z*cos(yaw)]
  const last=profile([[-4.6,0,9.5,8.6],[-3,3,9.5,8.58],[.5,3.38,9.4,8.48],
   [3.2,3.22,8.6,7.7],[6,3.14,6.78,5.92],[9,3.73,4.45,3.21],[11.6,4.24,3.07,.22],
   [14.55,4.52,2.74,.02],[17.4,4.27,2.78,.16],[19,3.42,2.83,.27],[20.08,0,2.88,.47]])
  const sole=(u,v)=>{
   const z=mix(-4.6,20.08,u),[w,high,low]=last(z)
   const a=TAU*v,k=x=>Math.sign(x)*pow(abs(x),.29)
   return point(w*k(sin(a)),mix(max(.105,low),high,.5+.5*k(cos(a))),z)
  }
  grid(red,44,20,sole)
  for(const a of [.336,.664])line(edge,.099,54,t=>sole(t,a))
  for(const a of [.12,.88])line(piping,.061,54,t=>sole(t,a))
  function heel(u,y){
   const a=u*TAU,k=x=>Math.sign(x)*pow(abs(x),.27),t=y/8.92
   return point((1.42+.53*t**3)*k(sin(a)),y,-1.78+.91*t+(1.38+.51*t**3)*k(cos(a)))
  }
  grid(red,24,9,(u,v)=>heel(u,.23+8.65*v))
  grid(edge,24,2,(u,v)=>heel(u,v*.38))
  grid(edge,24,2,(u,v)=>heel(u,0).map((q,k)=>mix(point(0,0,-1.78)[k],q,v)))
  // Forefoot and toe shapes with a span of rolled red leather across the instep.
  grid(foot,28,38,(u,v)=>{
   const z=-4.25+21.85*v,[w,h]=last(z),a=u*TAU
   const r=(2.14+2.36*bump((z-1.4)/4.3)-.067*z)*smooth(v*10)
   const fore=1-smooth((z-12)/5.6),taper=1-smooth((z-14)/3.6)
   const b=mix(.61,r,fore)
   return point(w*(.738+.219*taper)*sin(a)*smooth(v*10)-s*.43*(1-taper),h-.15+b*(1+cos(a)),z-.97*s*sin(a)*(1-taper))
  })
  oval(foot,point(0,14,0),3.05,5,3.41,yaw)
  for(let j=0;j<5;j++){
   const x=s*[-2.83,-.94,.76,2.12,3.31][j],w=[1.065,.884,.775,.663,.573][j]
   const z=[19.16,19,18.51,17.77,16.85][j],l=(z-13.1)*.5
   oval(foot,point(x,2.69+w*.81,z-l),w,w*.84,l,yaw)
   oval(nail,point(x,2.62+w*1.5,z-.97*w),w*.65,.154,w*.63,yaw)
  }
  function strap(u,v){
   const a=PI*(u-.5),z=11.85+3.28*v+.48*cos(a),[w,h]=last(z)
   return point(w*1.026*sin(a),h-.15+(3.19-.96*v)*pow(max(0,cos(a)),.7),z)
  }
  grid(band,28,7,strap)
  for(const v of [0,1])line(piping,.074,38,t=>strap(t,v))
  grid(red,26,8,(u,v)=>{
   const a=PI*(u-.5)
   return point(3.61*sin(a),9.29+3.34*v,-.08-4.51*cos(a)+.53*v)
  })
 }
 for(const [material,parts] of sets){
  const geo=parts.length>1?mergeGeometries(parts):parts[0]
  const obj=new T.Mesh(geo,material);obj.name=material.name
  lower.add(obj)
 }
 return lower
}
