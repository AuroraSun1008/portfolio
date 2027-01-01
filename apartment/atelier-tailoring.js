// APT. SUN • resort tailoring, in centimetres. +Z faces the camera.
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
const {abs,min,max,exp,sin,cos,PI,sqrt,asin}=Math
const tau=2*PI, clamp=x=>max(0,min(1,x)),mix=(a,b,k)=>a+(b-a)*k
const smooth=x=>clamp(x)**2*(3-2*clamp(x)), bell=(x,r)=>exp(-(x*x)/(r*r))
const P=(...a)=>new T.Vector3(...a)
function sections(rows){
 return y=>{
  const i=max(1,rows.findIndex(r=>r[0]>=min(y,rows.at(-1)[0])))
  const a=rows[max(i-2,0)],b=rows[i-1],c=rows[i],d=rows[min(rows.length-1,i+1)]
  const h=c[0]-b[0],t=clamp((y-b[0])/h)
  return b.slice(1).map((v,k)=>{
   k++
   return mix(v,c[k],smooth(t))+t*(1-t)*h*((1-t)*(c[k]-a[k])/(c[0]-a[0])-t*(d[k]-v)/(d[0]-b[0]))
  })
 }
}
// The neck, sternum and V are constructed on the same reference surface as the jewelry.
const torso=sections([[103,11.6,8.45],[106,12.4,9],[111,12.15,8.3],[116,13,8.6],[121,14.4,9.05],
 [125,15,8.65],[129,15.55,7.85],[133,16.5,6.98],[135,16,6.35],[137,13,5.55],[139.5,6.2,4.6],[141.7,4.2,4.2],[144,4,4.25],[150,4.35,4.48]])
function body(x,y,a,d){
 const t=abs(x)
 return d*max(0,1-(x/a)**2)**.42
  +2.78*bell(t-6.8,4.5)*bell(y-122.3,4.8)
  +.24*bell(y-135-t*.15,.59)*bell(t-5.6,4.6)-.18*bell(x,1.3)*bell(y-135.7,1.7)
  +.13*bell(t-2.4-.18*(y-139),.72)*bell(y-139,3.5)
}
export function chestZ(x,y){return body(x,y,...torso(y))}
// The gabardine has a diagonal cord. The shirt is finer, with paired warps.
// A fixed seed keeps the surface the same when the studio view is reopened.
function clothTexture(shirt){
 const N=256,a=new Uint8Array(N*N*4)
 let seed=157
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5)
 const yarn=Array.from({length:N},rand)
 const weave=i=>{
  const k=abs(i-128)
  return (k<4?.34:k<7?.14:k>106?.13:.0)+(abs(k-18)<2?.3:0)+(abs(k-82)<1.5?.19:0)
 }
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const n=(j*N+i)*4,x=tau*i/N,y=tau*j/N
  const grain=rand()*10+yarn[i]*5+yarn[j]*4
  if(shirt){
   const k=1-(1-weave(i))*(1-weave(j))
   const l=grain+5*cos(23*x)*cos(19*y)+6*sin(17*x)+3*sin(16*y)
   a[n]=202-136*k+l;a[n+1]=220-124*k+l;a[n+2]=min(255,245-97*k+l)
  }else{
   const cord=sin(14*x-11*y+.24*sin(3*x)+.19*sin(4*y))
   const nap=grain+3.2*sin(35*y)*sin(17*x)+1.2*sin(6*x+8*y)
   const l=min(255,246+nap+9*cord)
   a[n]=a[n+1]=a[n+2]=l
  }
  a[n+3]=255
 }
 const tex=new T.DataTexture(a,N,N,T.RGBAFormat)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true
 tex.name=shirt?'Windowpane Oxford':'Ivory gabardine'
 return tex
}
const fold=(a,y)=>.36*sin(10*a+.34*y)*bell(y-107,4)+.21*sin(14*a-.87*y)*bell(y-109,4.2)+.24*sin(4*a+.83*y)*bell(y-115,5)+.24*sin(5*a-1.56*y)*bell(y-112,4)*bell(abs(a)-.72,.48)
const vneck=sections([[103,0],[120,0],[121,0],[125,2.28],[129,4.02],[133,4.84],[136,4.62],[139.5,4.6]])
const opening=sections([[59,16.1],[69,15.1],[87,12.9],[102,9.3],[109,8.3],[120,8.45],[131,7.45],[135,6.51],[139,5.9]])
const coat=sections([[59,24,16,-4.4],[73,22,14,-3.5],[87,19.4,12.65,-1.92],[102,15.36,11,-.88],
 [110,14.12,10,-.52],[122,16.48,11.2,-.13],[133,18.52,7.95,-.23],[136.56,18.88,6.08,0],[137.98,16.91,3.4,0],[139.04,8,.38,0]])
export function tailoring(root){
 const sets=new Map()
 const mat=(name,color,roughness=.82,other={})=>new T.MeshStandardMaterial({name,color,side:T.DoubleSide,roughness,vertexColors:true,...other})
 const gab=mat('Porcelain trench',0xfffcf5,.88,{map:clothTexture(false)})
 gab.bumpMap=gab.map;gab.bumpScale=.027
 const edge=mat('Bound seams',0xeee6dd),thread=mat('Top stitching',0xb3a296)
 const shirt=mat('Windowpane poplin',0xffffff,.89,{map:clothTexture(true)}),blue=mat('Cornflower piping',0x92a7ca)
 shirt.bumpMap=shirt.map;shirt.bumpScale=.013
 const pearl=mat('Shell buttons',0xece8ee,.34),horn=mat('Tortoise buttons',0x583c33,.32),steel=mat('Smoked buckles',0x91705f,.24,{metalness:.51})
 const skin=mat('Neck and clavicle',0xefbfaa),hand=mat('Hands',0xefbfaa),nail=mat('Sheer blush nails',0xffddda,.4)
 function add(m,g,shade=1){
  if(!sets.has(m))sets.set(m,[])
  if(!g.hasAttribute('color'))g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(shade),3))
  if(!m.map)g.deleteAttribute('uv')
  sets.get(m).push(g)
 }
 function cut(m,n,h,point,reverse=false){
  const pos=[],idx=[],uv=[],col=[]
  for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
   const [x,y,z,c=1,u=x/4,v=y/4]=point(i/n,j/h)
   pos.push(x,y,z);col.push(c,c,c);uv.push(u,v)
   if(i<n&&j<h){let k=j*(n+1)+i
    if(!reverse)idx.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
    else idx.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
   }
  }
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',pos,3],['color',col,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  g.setIndex(idx);g.computeVertexNormals();add(m,g)
 }
 function line(m,path,r,n=16,closed=false){
  const pts=typeof path==='function'?Array.from({length:closed?n:n+1},(_,i)=>P(...path(i/n).slice(0,3))):path.map(p=>P(...p))
  const c=new T.CatmullRomCurve3(pts,closed,'catmullrom',.46)
  add(m,new T.TubeGeometry(c,n,r,6,closed))
 }
 function orb(m,x,y,z,w,h,d,c=1,ax=0,ay=0,az=0){
  add(m,new T.SphereGeometry(1,16,10).scale(w,h,d).rotateZ(az).rotateX(ax).rotateY(ay).translate(x,y,z),c)
 }
 function button(x,y,z,r,m,angle=0){
  const start=sets.get(m)?.length||0
  orb(m,x,y,z,r,r,.22)
  add(m,new T.TorusGeometry(r*.8,r*.084,6,26).translate(x,y,z+.142))
  for(const a of [-1,1])for(const b of [-1,1])orb(m,x+a*r*.22,y+b*r*.22,z+.21,r*.088,r*.088,.035,.22)
  if(angle) for(const g of sets.get(m).slice(start))g.translate(-x,-y,-z).rotateY(angle).translate(x,y,z)
 }
 cut(skin,112,64,(u,v)=>{
  const a=(u-.5)*tau,y=mix(118,150,v),[w,d]=torso(y),x=w*sin(a)
  return [x,y,cos(a)>0?body(x,y,w,d):d*cos(a),.98-.28*smooth((y-139)/7)-.16*smooth((abs(x)-3)/3)]
 })
 const blouse=(s,y,t)=>{
  const [w,d]=torso(y),m=vneck(y)[0],a=mix(asin(m/w),PI,t),x=w*sin(a),f=cos(a)
  const extra=.34+fold(a*s,y)*smooth((y-104)/2)+.13*bell(x,1.7)-.47*smooth((105.56-y)/1.04)+.22*bell(y-105.82,.55)
  return [s*(x+sin(a)*extra),y,(f>0?body(x,y,w,d):d*f)+extra*f,
   (1-.43*smooth((x-4)/4.3)-.32*smooth((y-130)/8)-.16*bell(y-105,.7)-.045*bell(x,1.72))
    *(1-.32*bell(x-5.85,1.9)*bell(y-132,3.1)-.22*bell(x-1.22,.28)*smooth((121-y)/2)),
   s*a*w/4,y/4+.14*bell(x-6,4.8)*bell(y-123,4.5)]
 }
 for(const s of [-1,1]){
  cut(shirt,64,81,(u,v)=>blouse(s,103.1+36.2*v,u),s<0)
  line(blue,t=>blouse(s,121+t*18.1,0),.075,25)
 }
 const band=(u,v)=>{
  const y=104+17*v,x=2.28*(u-.5)
  return [x,y,chestZ(x,y)+.57+fold(x/12,y)*smooth((y-104)/2)-.47*smooth((105.56-y)/1.04)+.22*bell(y-105.82,.55),.99,x/4,y/4]
 }
 cut(shirt,8,38,band)
 for(const u of [.02,.98])line(blue,v=>band(u,v),.036,31)
 for(const y of [107.1,113,119.1])button(0,y,band(.5,(y-104)/17)[2]+.04,.57,pearl)

 // A contiguous pair of skirts and fronts. The coat swings further away at its vented hem.
 function outer(s,y,u){
  const [rx,rz,cz]=coat(y),a=mix(asin((opening(y)[0]+(s>0?2.25*bell(y-89,11.5):0))/rx),PI,u)
  const low=smooth((114-y)/49),f=cos(a)
  const pleat=low*(.95*cos(7*a+.112*s+.025*y)+.43*sin(12*a+s-.04*y))+.23*bell(y-106,6)*sin(9*a-.51*y)
  const x=(rx+pleat)*sin(a)
  const z=(rz+pleat)*f+cz+(.88+1.7*low)*bell(u,.14)-(s>0?1.42*bell(y-91,11.4)*bell(u,.21):0)
    +1.27*bell(y-122,5.5)*bell(x-8.0,4.5)*smooth(f*4)
  const dy=low*(.81*cos(6*a)+1.25*f+s*.82*bell(u,.12))+smooth((y-134)/4)*(.91*bell(x-7,4)-1.1*smooth((x-12)/5))
  const notch=.45*bell(y-133.35,1.8)*bell(u-.067,.141)
  const roll=.33*bell(u-.092,.066)*bell(y-124.7,8.75)
  const dark=.26*bell(u-.236,.062)*bell(y-128,12)
  const cavity=.99-.15*bell(u-.32,.078)-.13*bell(y-135.2,3.1)-.09*bell(u-.82,.083)-.12*bell(y-79,24)*smooth((u-.18)/.55)
  return [x*s,y+dy,z,cavity*(1-notch-roll-dark),s*u*10,y/4]
 }
 for(const s of [-1,1]){
  const side=s<0
  cut(gab,58,117,(u,v)=>outer(s,62+76.93*v,u),side)
  line(edge,v=>outer(s,62+76.7*v,0),.098,85)
  line(edge,u=>outer(s,62,u),.098,51)
  line(edge,u=>outer(s,63.55,u),.035,53)
  line(edge,v=>outer(s,62+74.65*v,.012),.042,63)
  line(edge,v=>outer(s,62+69*v,.318),.044,55)
  line(edge,v=>outer(s,62+75*v,.763),.038,55)
  if(s<0){
   for(const y of [72,83,94,105,115]){
    const loc=y>108?.081:.056
    const [x,b,z]=outer(s,y,loc)
    const p=outer(s,y,loc-.003),q=outer(s,y,loc+.003)
    const angle=Math.atan((q[2]-p[2])/(p[0]-q[0]))
    button(x+.247*sin(angle),b,z+.247*cos(angle),.93,horn,angle)
   }
  }
  // Placket-side shirt collar. Bias-cut checks turn with the fold at the point.
  const collarGuide=sections([[0,4.01,142.08,-1,6.57,140,-1],[.47,4.05,139.36,4.06,6.84,138.75,5.16],[.75,4.47,136.3,6.86,7.74,135.6,7.89],[1,4.84,133.84,7.48,6.95,130.55,9.39]])
  const point=(u,v)=>{
   const [ix,iy,iz,ox,oy,oz]=collarGuide(v)
   const x=mix(ix,ox,u)+.2*sin(PI*u)
   const y=mix(iy,oy,u)+.44*sin(PI*u)
   const z=mix(iz,oz,u)+.94*sin(PI*u)*v
   return [s*x,y,z,1-.39*bell(u-.99,.25)-.085*v-.12*bell(u-.04,.14),s*(x-.46*y)/4,(y+.46*x)/4]
  }
  cut(shirt,16,23,point,!side)
  line(blue,t=>point(1,t),.067,20);line(blue,t=>point(t,1),.06)
  line(blue,t=>point(0,t),.05)
  const [px,py,pz]=point(.24,.91)
  button(px,py,pz+.075,.46,pearl)
  // Trench lapel and break line roll outwards from the waist, up to the notch.
  function lapel(u,v){
   const y=110+23.25*v-4.3*u*v*v
   const x=opening(y)[0]+u*(.08+6.79*v**1.45)+.16*sin(PI*v)-.2*v
   const [w,d,c]=coat(y)
   const z=outer(s,y,0)[2]+.05+.51*v+.75*sin(PI*u)*v-.65*u*v
    +d*(sqrt(max(0,1-(x/w)**2))-sqrt(max(0,1-(opening(y)[0]/w)**2)))*.73
    +u*v*.95
   const shading=1.03+.055*sin(PI*u)-.14*bell(v-.971,.038)-.115*bell(u-.898,.04)-.1*bell(u,.089)
   return [s*x,y,z,shading]
  }
  cut(gab,22,43,lapel,side)
  line(edge,t=>lapel(1,t),.12,36)
  line(edge,t=>lapel(t,1),.109)
  line(edge,t=>lapel(.9,t),.034,34)
  line(edge,t=>lapel(t,.976),.033)
  line(thread,t=>{
   const [x,y,z]=lapel(.47+.29*t,.913)
   return [x,y,z+.026]
  },.065)
  // Collar stands around nape, folding over the lapel in an arc.
  const stand=sections([[0,0,143,-5.73,0,135.83,-7.89],[.22,4.6,143,-4.76,8.73,136.64,-6.49],[.41,5.77,142.48,-1.39,11.69,138.74,-1.75],
   [.62,5.89,140.89,3.66,12.74,138.94,3.47],[.79,6.40,137.47,6.73,13.39,136.61,6.02],[1,7.41,133.09,9.02,13.76,133.91,7.24]])
  function collar(u,v){
   const [ix,iy,iz,ox,oy,oz]=stand(v)
   const x=mix(ix,ox,u),y=mix(iy,oy,u)+.79*sin(u*PI)
   const z=mix(iz,oz,u)+.47*sin(u*PI)*v
   const shading=.98+.08*sin(PI*u)-.33*bell(u,.23)-.21*bell(v-.63,.17)-.13*bell(u-.906,.049)-.1*bell(v-.974,.031)
   return [x*s,y,z,shading,s*(x+.28*z)/4,(y-.6*z)/4]
  }
  cut(gab,22,43,collar,!side)
  cut(edge,23,4,(u,v)=>{
   const [x,y,z]=collar(u,1)
   return [x,y-.21*v,z-.56*sin(PI/2*v),.75]
  },side)
  line(edge,t=>collar(0,t),.13,35);line(edge,t=>collar(1,t),.13,35)
  line(edge,t=>collar(t,1),.12,20);line(edge,t=>collar(t,.976),.042,19)
  line(edge,t=>collar(.917,t),.046,35)
  // Shoulder tab and shell buttons
  function epaulet(u,v){
   const x=9.85+8.83*u-.93*abs(2*v-1)*(1-u)**16,z=3.6*(v-.5)-.13
   return [s*x,138.18-.13*z*z+.64*bell(x-10,3)-.128*max(x-15,0)**2,z]
  }
  cut(gab,22,8,epaulet,!side)
  for(const j of [0,1])line(edge,t=>epaulet(t,j),.105)
  line(edge,t=>epaulet(0,t),.105)
  orb(horn,s*10.83,138.9,0,.69,.14,.69)
  // Raglan sleeves and tabbed cuffs. The left hand grazes the jean pocket.
  const sleeve=sections(side?[
   [84,20.87,10.67,3.88,4.13],[91,20.53,10.03,3.75,3.87],[102,20.2,8,3.8,4.02],[111,19.95,4.34,4.04,4.3],
   [124,18.71,2.3,4.35,4.78],[132,17.86,.55,4.84,5.57],[135,17.25,.23,4.2,4.13],[137,16.16,0,2.73,2.7],[138.03,15.33,0,.19,.25]
  ]:[
   [96.8,14.32,9.72,4.15,4.4],[103,17.59,7.98,4.27,4.42],[112.55,22.19,2.38,4.31,4.83],
   [120,20,.59,4.57,5.11],[132,17.86,.17,4.88,5.49],[135,17.23,0,4.2,4.13],[137,16.14,0,2.73,2.7],[138.03,15.32,0,.19,.25]
  ])
  const wrist=side?85.5:98.4
  function sleevePt(u,y,lift=0){
   const a=tau*u,[xx,zz,w,d]=sleeve(y),r=sin(a),f=cos(a)
   const cuff=smooth((wrist+8-y)/6)
   const elbow=y-(side?110:112)
   const wrinkles=(.32+.26*f)*sin(1.38*elbow+2.68*r)*bell(elbow,4.8)
     +.25*cos(5*a+.3*y)*bell(y-131,10)+.34*sin(.91*y-2.44*f)*bell(y-wrist-10,4)
   const x=xx+(w+wrinkles+lift)*r,z=zz+(d+wrinkles+lift)*f
   return [s*x,y+cuff*(side?-.59*f:-1.53*r+.83*f),z,
     1-.17*bell(elbow,3)*max(0,f)-.21*bell(y-wrist-3,1.34)-.25*bell(y-127,19)*smooth(-r)
       +.21*wrinkles-.165*bell(y-136,1.85)*bell(z,3),6*u,y/4]
  }
  cut(gab,36,72,(u,v)=>sleevePt(u,mix(wrist,138,v)),side)
  cut(shirt,38,6,(u,v)=>sleevePt(u,wrist-1.46+2*v,-.58),side)
  line(blue,t=>sleevePt(t,wrist-1.46,-.58),.063,40,true)
  cut(blue,40,4,(u,v)=>sleevePt(u,wrist-1.46+.02*v,-.58-2.82*v),side)
  cut(edge,40,4,(u,v)=>sleevePt(u,wrist+.1*v,-2.38*v),side)
  line(edge,u=>sleevePt(u,wrist),.093,38,true)
  line(edge,u=>sleevePt(u,wrist+1),.048,38,true)
  line(edge,v=>sleevePt(.26,mix(wrist,135,v)),.047,32)
  cut(gab,40,6,(u,v)=>sleevePt(u,wrist+2.75+2.16*v,.23),side)
  for(const y of [2.73,4.89])line(edge,u=>sleevePt(u,wrist+y,.22),.092,38,true)
  const buckle=(u,v)=>sleevePt(.066+.063*u,wrist+3.8+1.27*v,.43)
  line(steel,[[-1,-.8],[-.91,-1],[.84,-1],[1,-.83],[1,.84],[.87,1],[-.86,1],[-1,.8]].map(([u,v])=>buckle(u,v).slice(0,3)),.196,32,true)
  line(steel,t=>buckle(-1+2*t,0),.12,8)

  // Relaxed hands. Cross sections run down the wrist into a fan of knuckles.
  const angle=side?1.0:.53
  const ax=cos(angle),az=-sin(angle),nx=sin(angle),nz=cos(angle)
  const wristX=side?20.91:14.71,wristZ=side?10.7:9.41
  function handPt(u,t,d){
   const x=wristX+u*ax+d*nx-(side?.085*t:.186*t+2.8*Math.tanh(.163*t))
   const z=wristZ+u*az+d*nz+(side?.051*t:1.3*Math.tanh(t*.19)-2.07*smooth((t-3)/11))
   return [s*x,wrist-t,z]
  }
  const palm=sections([[-3,2.49,2.05],[1.6,2.32,1.67],[4.2,2.91,1.67],[6.95,3.25,1.12],[8.5,3.08,.91],[9.21,2.6,.62],[9.47,.025,.025]])
  // Join palm, knuckles and fingertips as a single smooth implicit surface.
  const fingers=[0,1,2,3].map(k=>[-2.26+k*1.49,[7.13,7.52,7.44,6.53][k],
   [7.32,7.96,7.45,6.28][k],[.803,.816,.778,.708][k],(k-1.66)*(side?.18:.435)])
  fingers.push([-1.02,2.86,7.96,.93,side?-2.63:-2.2])
  const digit=([i,j,L,r,spread],v,thumb)=>{
   const u=i+spread*(v+.16*sin(PI*v))
   const d=thumb?-.43-(side?.77:2.11)*v:-.013*i*i-.041*v-(side?.983:.27)*v*v+.10*bell(v-.33,.13)
   const w=r*(1.02-.314*v+.039*bell(v-.46,.08))
   return [u,d,w]
  }
  const jump=.214,nxg=49,nyg=93,nzg=34,step=[1,nxg,nxg*nyg]
  const sdf=new Float32Array(nxg*nyg*nzg),cells=new Int32Array(sdf.length)
  const pos=[],idx=[],shades=[]
  for(let j=0;j<nyg;j++){
   const t=j*jump-3.42,[rw,rh]=palm(t)
   const joints=[]
   fingers.forEach((finger,k)=>{
    const v=(t-finger[1])/finger[2]
    if(v>=0&&v<=1){
     const [u,d,w]=digit(finger,v,k===4)
     const k0=max(0,1-v*6,(v-.905)/.095)
     joints.push([u,d,w*sqrt(1-k0*k0)])
    }
   })
   for(let i=0;i<nxg;i++)for(let k=0;k<nzg;k++){
    const u=i*jump-5.31,d=k*jump-4.45
    const round=.019*u*u
    let dst=(sqrt((u/rw)**2+((d+round)/rh)**2)-1)*max(.76,rh)
    dst=max(dst,-3-t,t-9.4+.12*u)
    const blend=.163+.54*bell(t-8,1.46)
    for(const [p,q,r] of joints){
     const b=sqrt((u-p)**2+(d-q)**2)-r,h=clamp(.5+.5*(b-dst)/blend)
     dst=mix(b,dst,h)-blend*h*(1-h)
    }
    sdf[i+j*nxg+k*step[2]]=dst
   }
  }
  const corners=[0,1,nxg,nxg+1,step[2],step[2]+1,step[2]+nxg,step[2]+nxg+1]
  for(let k=0;k<nzg-1;k++)for(let j=0;j<nyg-1;j++)for(let i=0;i<nxg-1;i++){
   const n=i+j*nxg+k*step[2],inside=sdf[n]<0
   let mask=0
   for(let b=0;b<8;b++)if(sdf[n+corners[b]]<0)mask|=1<<b
   if(!mask||mask===255)continue
   let count=0
   const p=[0,0,0]
   for(let a=0;a<3;a++)for(let b=0;b<8;b++){
    if(b&(1<<a))continue
    const c=n+corners[b],v=sdf[c],w=sdf[c+step[a]]
    if((v<0)===(w<0))continue
    for(let l=0;l<3;l++)p[l]+=b>>l&1
    p[a]+=v/(v-w);count++
   }
   const t=(j+p[1]/count)*jump-3.42
   cells[n]=pos.length/3
   pos.push(...handPt((i+p[0]/count)*jump-5.31,t,(k+p[2]/count)*jump-4.45))
   const tone=.97-.049*bell(t-8,1.21)-.097*bell(t+1,2.55)
   shades.push(tone,tone,tone)
   for(let a=0;a<3;a++){
    if((sdf[n+step[a]]<0)===inside)continue
    const r=step[(a+1)%3],q=step[(a+2)%3]
    const A=cells[n],B=cells[n-r],C=cells[n-r-q],D=cells[n-q]
    if(inside===side)idx.push(A,B,C,C,D,A)
    else idx.push(A,D,C,C,B,A)
   }
  }
  const surface=new T.BufferGeometry()
  surface.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  surface.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  surface.setIndex(idx);surface.computeVertexNormals();add(hand,surface)
  for(const finger of fingers.slice(0,4)){
   const [u,d,w]=digit(finger,.899,false)
   orb(nail,...handPt(u,finger[1]+finger[2]*.899,d+w*.886),w*.665,.562,.135,.978,side?.278:.09,s*angle,s*(finger[4]-.65)/finger[2])
  }
 }
 // The inner poplin stand turns under the outer collar at the back.
 cut(shirt,44,18,(u,v)=>{
  const a=(u-.5)*1.1*PI,r=7.21-2.82*v
  return [r*sin(a),137+5.11*v,-.32-cos(a)*r,.76,u*4,v]
 },true)
 for(const [material,parts] of sets){
  const g=parts.length===1?parts[0]:mergeGeometries(parts)
  const mesh=new T.Mesh(g,material);mesh.name=material.name
  root.add(mesh)
 }
}
