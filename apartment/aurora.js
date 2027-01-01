// APT. SUN — resident portrait. Coordinates in sculpt space, origin between the eyes.
// No photographs, raster face maps, video or tracking libraries are used at runtime.
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {dressAurora} from './aurora-runway.js?v=24'
import {mergeGeometries} from './lib/BufferGeometryUtils.js'
const {sin,cos,PI,abs,exp,sqrt,pow,max,min}=Math, tau=PI*2
const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t
const sq=x=>x*x,g=(x,y)=>exp(-x*x-y*y), smooth=x=>clamp(x)**2*(3-2*clamp(x))
const V=(...p)=>new T.Vector3(...p),C=c=>new T.Color(c)
const mat=(color,roughness=.77,extra={})=>new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide,...extra})
const skin=mat(0xffffff,.84,{vertexColors:true}),black=mat(0x19141a)
const metal=mat(0xf0c17c,.22,{metalness:.79})
metal.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 R=reflect(normalize(-vViewPosition),normal);
 float studioLight=smoothstep(.17,.24,R.y)* .31+.038+smoothstep(.8,.96,cos(R.x*6.+R.y*2.))*.78+.52*(1.-smoothstep(.0,.35,abs(R.y+.41)));
 outgoingLight+=vec3(1.,.7,.35)*studioLight;
 #include <opaque_fragment>`)
}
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
const skull=profile([
 [-139,.1,1,63],[-136,16,15,57],[-129,30,26,52],[-116,47,40,42],[-98,66,61,24],
 [-76,79,79,7],[-48,90,94,-8],[-20,97,100,-15],[8,96,104,-20],[37,98,108,-20],[74,98,106,-22],[103,89,94,-23],[130,66,69,-22],[147,38,41,-24],[155,.1,.1,-23]
])
function relief(x,y){
 const a=abs(x)
 return 7*g((a-52)/31,(y+28)/20) // cheek planes
  -6.4*g((a-43)/27,(y-2)/16)+3.8*g((a-40)/32,(y-22)/12)
  +14*g(x/13,(y+21)/34)+20*g(x/13,(y+48)/12)+8*g(x/8,(y+55)/8)
  +6*g((a-12)/6,(y+52)/7)-2.3*g((a-17)/4,(y+56)/6)
  +4*g(x/36,(y+82)/22)+1.4*g((a-4)/3,(y+68)/7)
  -2.5*g(x/19,(y+99)/5)+4*g(x/24,(y+115)/13)
}
function faceZ(x,y){
 const [w,d,z]=skull(y)
 return z+d*pow(max(0,1-sq(x/w)),.39)+relief(x,y)
}
function sculpt(head,drivers,pose){
 const base=C(0xddc1b6),blush=C(0xc3766f),contour=C(0x774945),light=C(0xe8cbc0)
 patch(head,skin,260,210,(u,v)=>{
  const y=mix(-139,155,v),a=(u-.5)*tau,[w,d,z]=skull(y),x=w*sin(a),f=cos(a)
  return [x,y,z+(f>0?d*pow(f,.78)+relief(x,y)*smooth(f*2):d*f)]
 },(x,y,z)=>{
  const a=abs(x),c=base.clone()
  if(z<20)return c.multiplyScalar(.81)
  c.lerp(blush,.41*g((a-66)/33,(y+24)/17)+.29*g(x/16,(y+50)/12)+.36*g(x/22,(y+83)/10))
   .lerp(contour,.49*g((a-44)/33,y/15)+.24*g((a-44)/30,(y-12)/15)+.57*g(x/19,(y+59)/4)+.21*g(x/21,(y+98)/6))
   .lerp(light,.2*g(x/12,(y+41)/18)+.25*g((a-47)/22,(y+22)/6))
  return c.multiplyScalar(1-.13*smooth((y+16)/99)-.16*smooth((a-69)/25))
 })
 const nostril=mat(0x6e423f)
 for(const s of [-1,1]){
  patch(head,nostril,26,6,(u,v)=>{
   const x=s*(5+8*u),y=-57+.9*sin(PI*u)-1.4*u+(v-.5)*2.05*sin(PI*u)
   return [x,y,faceZ(x,y)+.28]
  })
  const ear=group(head,95*s,-19,-2);ear.rotation.y=s*.7
  ell(ear,mat(0xc89383),0,0,0,14,28,11)
  ell(ear,mat(0x975d52),0,3,7,9,17,6)
  strand(ear,[[-4*s,0,12],[-1*s,12,13],[5*s,8,12],[1*s,-7,12]],t=>2*sin(t*PI),mat(0xd7a496))
  // A single folded, polished gold ribbon crossing behind the lobe.
  const drop=group(ear,3*s,-22,14)
  drop.rotation.z=-s*.14;drop.rotation.y=-s*.52;drop.scale.setScalar(.84)
  patch(drop,metal,18,76,(u,v)=>{
   const a=tau*v,c=tau*u
   const radius=4.8+2.55*sin(a+.85)+1.4*sin(2*a+.5)
   const twist=.6*sin(a)+.7
   const w=radius*1.55*cos(c),h=radius*.73*sin(c)
   const r=cos(twist)*w-sin(twist)*h
   return [(10+r)*cos(a)+3*sin(a),-10+(15+r)*sin(a),sin(2*a)*3.6+sin(twist)*w+cos(twist)*h]
  })
  ell(drop,metal,0,4,0,5,5,4)
  ell(drop,metal,-4*s,9,2,2,2,2)
  eyes(head,s,drivers,pose)
 }
 const beauty=mat(0x583a38)
 for(const [x,y,r] of [[56,-20,1.19]])ell(head,beauty,x,y,faceZ(x,y),r,r,.6)
 const line=u=>-82.7+3*u*u+.64*u-.43*cos(2*PI*u)*exp(-u*u*16)+pose.smile*5.4*u*u
 const mouth=(up,material)=>{
  drivers.push(patch(head,material,72,12,(i,v)=>{
   const u=i*2-1,x=(26+pose.smile*4)*u,f=pow(max(0,1-u*u),.76)
   const y=line(u)+(up?1:-1)*f*(.15+v*(up?6.4+1.1*g((abs(u)-.29)/.19,0):8.75))
   return [x,y,faceZ(x,y)+.23+f*(3.5*(1-v)+sin(v*PI)*3)]
  },(x,y,z,u,v)=>C(up?0xa34a4d:0xd67a7a).lerp(base,v**3*.83).multiplyScalar(.88+.16*sin(PI*u))))
 }
 const lipstick=mat(0xffffff,.53,{vertexColors:true})
 mouth(true,lipstick);mouth(false,lipstick)
 drivers.push(patch(head,mat(0x643636),64,3,(i,v)=>{
  const u=i*2-1,x=(26+pose.smile*4)*u,f=pow(max(0,1-u*u),.76),y=line(u)+f*(v-.5)*1.6
  return [x,y,faceZ(x,y)+.5+f*(3.5)]
 }))
}

function eyes(head,s,drivers,pose){
 // Convex cornea fitted to the socket. The lids crop it along two independent curves.
 const side=s<0?'left':'right',opening=()=>1-pose[side]
 const bounds=t=>{
  const k=sin(PI*t)**.78,mid=-4.3+8.4*t-.66*k+pose.smile*3.1*k,h=opening()
  return [mid+10.5*k*h*(1.12-.25*t),mid-6.5*k*h*(.79+.51*t)]
 }
 function surface(x,y,t){
  return faceZ(x,y)+.1+.46*smooth(t*7)*smooth((1-t)*6)+max(.02,sin(PI*t))*(4-.014*(y-1)**2)
 }
 const lens=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{look:{value:new T.Vector2()},top:{value:1}},
  vertexShader:'varying vec3 P;varying vec2 st;void main(){P=position;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   uniform vec2 look;
   varying vec3 P;varying vec2 st;
   void main(){
    vec2 a=P.xy-vec2(sign(P.x)*42.,1.)-look;
    float r=length(a),l=atan(a.y,a.x);
    float strands=sin(l*51.+.28*sin(l*83.))*cos(l*36.+r*.24);
    vec3 iris=mix(vec3(.165,.085,.057),vec3(.037,.016,.02),smoothstep(-9.,4.,a.y));
    iris+=.019*strands;
    iris=mix(iris,vec3(.017,.011,.016),smoothstep(8.55,10.4,r));
    iris=mix(vec3(.006,.004,.009),iris,smoothstep(5.0,5.65,r));
    vec3 sclera=mix(vec3(.37,.20,.17),vec3(.55,.47,.46),pow(sin(st.x*3.14159),.7));
    vec3 c=mix(iris,sclera,smoothstep(10.1,10.8,r));
    c*=.36+.41*smoothstep(0.,.67,1.-st.y);
    c+=vec3(.048,.05,.055)*exp(-pow(abs(a.y-4.)*.28,2.))*step(r,10.);
    c+=vec3(.72)*(1.-smoothstep(.6,1.67,length(a-vec2(-3.4,3.4))));
    c+=vec3(.28)*(1.-smoothstep(.36,.88,length(a-vec2(3.6,-5.1))));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })
 const eye=patch(head,lens,52,15,(t,v)=>{
  const [a,b]=bounds(t),x=s*(20.5+44*t),y=mix(b,a,v)
  return [x,y,surface(x,y,t)]
 })
 const uv=[]
 for(let j=0;j<=15;j++)for(let i=0;i<=52;i++)uv.push(i/52,j/15)
 eye.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 pose.irises.push(lens.uniforms.look.value);drivers.push(eye)
 const lid=mat(0xffffff,.86,{vertexColors:true})
 for(const top of [true,false]){
  drivers.push(patch(head,lid,52,10,(t,v)=>{
   const x=s*(20.5+44*t),[a,b]=bounds(t),y=mix(top?a:b,top?16:-14,v)
   return [x,y,mix(surface(x,y,t)+.04,faceZ(x,y)-1.9,smooth(v))+.13-2.4*v*(1-smooth(t*8)*smooth((1-t)*6))]
  },(x,y,z,t,v)=>C(top?0x855958:0xb68984).lerp(C(top?0xc3a29e:0xcab3ae),smooth(v*1.4))))
 }
 const eyebrow=mat(0xffffff,.98,{vertexColors:true})
 drivers.push(patch(head,eyebrow,44,5,(t,v)=>{
  const x=s*(18+55*t),y=23.4+6.2*sin(PI*.84*t)+t-1.62*t*t+pose.brow*(1-t)*s*6+pose.brow*3+5.8*(v-.48)*pow(sin(PI*t),.48)*(1.3-t)
  return [x,y,faceZ(x,y)+.45]
 },(x,y,z,t,v)=>C(0x4b3029).lerp(C(0xaf8072),.47*(1-smooth(t*3.3))+.19*v*v)))
 for(const top of [true,false]){
  drivers.push(patch(head,top?black:mat(0x805752),58,3,(q,v)=>{
   const t=q*(top?1.23:1),x=s*(20.5+44*t),[a,b]=bounds(min(1,t)),ext=max(0,t-1)
   const y=(top?a:b)+ext*27+(v-.2)*(top?(.26+3.1*smooth(t*1.55))*smooth((1.23-t)*4):.84)*sin(q*PI)**.4
   return [x,y,surface(x,y,min(1,t))+.76]
  }))
 }
 for(let j=0;j<17;j++){
  const h=.29+.697*j/16,sz=(j%3?5.6:7.4)*h
  drivers.push(patch(head,black,2,4,(u,v)=>{
   const x=s*(21+44*h+sz*v*h+(u-.5)*(1-v)*1.25),y=bounds(h)[0]+v*v*sz+.8
   return [x,y,surface(s*(21+44*h),bounds(h)[0],h)+v*4+1]
  }))
 }
}
// A side part, one side tucked behind the ear, the long side falling over
// the near shoulder. Each lock carries its own root-to-tip grain and sheen.
function hair(head,lower){
 const shell=mat(0x341f1a,.92)
 const fibre=mat(0xffffff,.71,{vertexColors:true})
 fibre.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 flow; varying vec3 hairFlow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   hairFlow=flow;
   #include <begin_vertex>`)
  shader.fragmentShader='varying vec3 hairFlow;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float distanceAlong=hairFlow.y;
   float s=hairFlow.x+.07*sin(distanceAlong*8.+hairFlow.z*3.);
   float sweep=.5+.5*cos(6.28318*s);
   float fine=sin(64.*s+hairFlow.z)+sin(129.*s-distanceAlong);
   float soft=sin(26.*s+distanceAlong*4.)+sin(13.*s);
   float gloss=pow(max(0.,dot(normal, normalize(vec3(-.28,.28,1.)))),12.);
   float bounce=pow(max(0.,dot(normal, normalize(vec3(.68,.23,.83)))),15.);
   float shine=(gloss*.056+bounce*.034)*(.5+.5*sweep);
   outgoingLight+=shine*vec3(1.,.76,.64);
   outgoingLight*=1.+.114*soft+.13*fine*(1.-smoothstep(.02,.09,fwidth(s)));
   #include <opaque_fragment>`)
 }
 let seed=335
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const palette=[0x40231c,0x4d2e26,0x59352a,0x4f2e24,0x603b2c,0x462a21].map(C)
 const fly=[0x563229,0x714834,0x41271f].map(c=>mat(c,.75))
 // Width and depth are independent so a sweep can flatten at the temple
 // then turn into a loose, tapered wave.
 function lock(path,width,depth,tone,root=head,twist=0,threads=3){
  const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)))
  const n=28,h=path.length*6,phase=rand()*6
  const center=curve.getSpacedPoints(h)
  const tangent=center.map((_,i)=>center[min(i+1,h)].clone().sub(center[max(i-1,0)]).normalize())
  const axis=tangent.map((a,i)=>V(0,0,1).cross(a).normalize().applyAxisAngle(a,twist*sin(i/h*PI*1.5)))
  const normal=tangent.map((a,i)=>a.clone().cross(axis[i]).normalize())
  const sample=(u,v,lift=0)=>{
   const k=Math.round(v*h),angle=u*tau
   const f=(.07+.93*smooth(v*5+.04))*(1-.995*pow(v,3.5))
   const r=f*(1+.022*cos(7*angle+2*v+phase)+.011*sin(15*angle-5*v))
   return center[k].clone().addScaledVector(axis[k],width*r*cos(angle)).addScaledVector(normal[k],depth*r*sin(angle)+lift).toArray()
  }
  const flow=[]
  const obj=patch(root,fibre,n,h,sample,(x,y,z,u,v)=>{
   flow.push(u*3+phase,v,phase)
   const c=palette[tone].clone()
   return c.multiplyScalar((.59+.48*smooth(3*v))*(.88+.15*cos(8*tau*u+phase)+.14*sin(12*tau*u+phase+v*5)))
  })
  obj.geometry.setAttribute('flow',new T.Float32BufferAttribute(flow,3))
  for(let j=0;j<threads;j++){
   const t=rand()*.44+.03,r=.12+rand()*.18,f=rand()*tau
   const pts=center.map((_,i)=>sample(t+.024*sin(i/h*6+f),i/h,.1+rand()*.14))
   strand(root,pts,v=>r*sin(PI*v)**.5,fly[j%3],1,h,4)
  }
 }
 // The front of the cap stops at the hairline.
 ell(head,shell,0,28,-57,106,126,109)
 ell(head,shell,0,102,-20,90,47,88)
 ell(head,shell,0,-56,-85,107,130,84)
 for(const side of [-1,1]){
  for(let i=0;i<7;i++){
   const s=side,k=i/6,q=i%3
   lock([[12,122,-55],[s*(42+9*k),123-16*k,-55-38*k],[s*(78+2*k),88-21*k,-55-62*k],
    [s*(100-39*k),32,-58-85*k],[s*(96-26*k),-78,-79-56*k],
    [s*(122-48*k),-144,-71-90*k],[s*(110-35*k),-236,-99-63*k],
    [s*(139-50*k),-310-9*q,-67-71*k],[s*(139-60*k),-390,-77-92*k]],29,32,q,lower,.25,1)
  }
 }
 // Continuous hairline along the part, with a shallow trough between the two sweeps.
 ell(head,shell,3,105,-25,78,53,83)
 ell(head,shell,0,-135,-105,121,152,72)
 for(const side of [-1,1]){
  const flow=[]
  const crown=patch(head,fibre,60,54,(u,v)=>{
   const q=PI*.71*v,t=u*PI*.53
   const offset=side<0?12:4
   return [21-13*v+side*(95-side*17)*sin(t),
     104+54*sin(q)+sin(t*2.3)*(13+offset)*(1-.72*v)-63*u*u*(1-.28*v)-2*exp(-u*42),
     80-134*v+sin(PI*v)*8+(side<0?20:8)*sin(PI*u)-44*u*u]
  },(x,y,z,u,v)=>{
   flow.push(5*v+u*.21,u,side*6)
   return palette[side>0?1:3].clone().multiplyScalar((.42+.55*smooth(u*7))*(1+.09*cos(v*293+2*u)))
  })
  crown.geometry.setAttribute('flow',new T.Float32BufferAttribute(flow,3))
 }

 // Lining under the part prevents the forehead showing through the swept-back locks.
 lock([[22,103,73],[7,115,80],[-19,120,83],[-49,105,76],[-72,77,67],[-89,36,34]],14,9,0,head,.16,0)
 // Back-to-front layers meet at the parting.
 for(let i=0;i<7;i++){
  const q=i/6,lift=sin(q*PI),part=[21-15*q,103+43*q+24*lift,77-147*q]
  lock([part,[-4,136+16*lift,78-143*q],[-45+12*q,140+5*lift-5*q,68-137*q],
   [-87,107-7*q,45-110*q],[-112,60+5*q,28-94*q],[-115-3*q,-6,27-79*q],
   [-110,-81,35-98*q],[-140,-153,51-140*q],[-130,-218,96-176*q],[-150,-301,70-177*q]],24,21,[1,2,3,1,3,0,0][i],lower,-.21,2)
  lock([part,[43-13*q,127+16*lift,71-137*q],[83-6*q,109-6*q,46-113*q],
   [107,66,21-87*q],[109,13,-9-77*q],[102,-44,-45-67*q],[113,-112,-41-56*q],
   [112,-181,-69-43*q],[132,-241,-20-87*q]],19,21,[1,3,0,2,3,0,1][i],lower,.19,2)
 }
 // The small side is combed around the right temple.
 for(let i=0;i<5;i++){
  const u=i/4
  lock([[21-u*4,106+25*u,76-26*u],[42+8*u,112+22*u,79-22*u],[74+9*u,88+21*u,65-18*u],
   [88+13*u,47+22*u,41-13*u],[98+11*u,23+11*u,13-23*u],[94+7*u,-8,-29-27*u],
   [93,-69,-48-33*u],[109,-119,-65-32*u]],14,14,[1,2,0,1,4][i],head,.28)
 }
 // Soft S waves over the folded shoulder.
 for(let i=0;i<6;i++){
  const k=i/5,z=16*cos(i*1.9)
  lock([[-72,98,40],[-100-20*k,29,30-41*k],[-97-24*k,-54,40-20*k],
   [-111-29*k,-118,40+z],[-93-34*k,-191,111+z],
   [-128-27*k,-251+19*k,163+z],[-114-39*k,-305,181+z],
   [-78-52*k-14*sin(i*3),-353+23*sin(i*2),184+z],[-115-38*k+27*sin(i*1.4),-457+40*sin(i*2.3),176+z]],
   24,24,[2,1,3,0,1,2][i],lower,.33,4)
 }
 const sweep=[[21,105,76],[3,125,94],[-29,123,99],[-56,96,91],[-89,61,70],[-100,11,56],
   [-94,-51,56],[-115,-113,71],[-102,-172,123],[-93,-197,147],[-106,-243,169],
   [-135,-273,199],[-119,-325,196],[-82,-363,190],[-89,-409,192]]
 lock(sweep,21,19,1,lower,-.42,7)
 lock(sweep.map(([x,y,z],i)=>[x-min(19,i*3),y+10*sin(i),z-7]),18,18,3,lower,.17,4)
 lock([[21,105,76],[6,119,93],[-14,107,106],[-48,73,99],[-78,47,75],[-89,10,65],
   [-82,-48,71],[-87,-76,69],[-109,-111,86],[-99,-166,141],[-64,-211,155],[-72,-262,162]],9,8,2,lower,.09,6)
 // A short veil at the parting, a few independent hairs, and a long face-framing curl.
 lock([[20,104,78],[2,111,93],[-12,97,108],[-31,70,110],[-64,44,93],[-87,7,73],
   [-80,-43,86],[-87,-71,98],[-104,-91,111],[-108,-120,104]],6.3,5.7,2,lower,.4,6)
 for(let j=0;j<11;j++){
  const t=j/10
  strand(lower,[[19,103,80],[5,108+t*6,94],[-11,90+4*t,112],[-23-12*t,68,114],
   [-52-10*t,47,109],[-78-6*t,23,91],[-83-5*t,-17,91],[-78-6*t,-41,93],[-94-4*t,-81,100]],
   v=>(.18+.32*t)*sin(PI*v)**.55,fly[j%3],1,58,4)
 }
 lock([[25,105,76],[45,102,81],[66,82,84],[75,58,76],[79,29,68],[86,6,56],[87,-29,53],[82,-48,56]],4,3,1,head,.12,3)
 for(let j=0;j<6;j++){
  const t=j/6
  strand(head,[[26,105,80],[45+t*3,101,86],[65-6*t,78,88],[72-7*t,50,81],[81-3*t,20,77],[85-3*t,3,71],[86-2*t,-22,69]],v=>(.14+t*.26)*sin(PI*v)**.5,fly[j%3],1,46,4)
 }

 // Loose underlayer between neck and the tucked side.
 for(let i=0;i<4;i++){
  lock([[69,31,-56],[76+7*i,-39,-35],[74+6*i,-83,-24],[78+8*i,-134,-34],
   [91+5*i,-174,-33],[91+5*i,-210,-41],[83+6*i,-245,-46]],16,14,[0,5,1,0][i],lower,.22,1)
 }
 // Ribbons at the outer edge of the wave break up the outline.
 lock([[-88,74,33],[-123,8,20],[-119,-74,35],[-150,-137,59],[-146,-180,104],[-165,-217,158],[-183,-253,178],[-163,-299,181],[-173,-330,180]],11,9,1,lower,.12,3)
 lock([[-48,93,69],[-87,39,88],[-86,-6,76],[-82,-44,73],[-105,-103,84],[-102,-152,118],
   [-81,-192,146],[-87,-233,173],[-119,-289,210],[-114,-321,201],[-83,-350,196],[-77,-377,187]],6,5,2,lower,-.15,4)
 lock([[85,63,10],[97,0,-26],[93,-66,-48],[98,-116,-68],[112,-166,-59],[103,-231,-76],[113,-284,-72]],19,18,1,lower,.17)
 for(let j=0;j<9;j++){
  const t=j/9
  strand(lower,[[-64,105,79],[-99-13*t,51,83],[-103-14*t,-9,74],[-98-11*t,-52,78],
   [-127-12*t,-108,96],[-116-13*t,-152,138],[-103-25*t,-199,185],[-136-26*t,-260,205],
   [-139-16*t,-316,200],[-90-28*t,-369,200],[-91-30*t,-409,197]],v=>(.22+.19*t)*sin(PI*v)**.66,fly[j%3],1,84,5)
 }
 for(let j=0;j<10;j++){
  const s=j%2?1:-1,t=j/10,o=rand()*4
  strand(head,[[17,113,77],[s*33,151+t*6,64],[s*69,135+o,31-41*t],[s*(113+o),80,19-51*t],[s*(117+o),23,3-62*t],[s*106,-21,13-55*t]],v=>.14*sin(PI*v)**.6,fly[j%3],1,45,4)
 }

 for(let i=0;i<10;i++){
  const a=i/10
  strand(lower,[[18,105,76],[3,118+8*a,98],[-37,89+14*a,112],[-73-9*a,46,86],
   [-86-10*a,0,72],[-78-11*a,-48,74],[-101-11*a,-112,90],[-84-18*a,-178,149],[-69-18*a,-212-20*a,167]],
   t=>(.15+.22*a)*sin(PI*t)**.45,fly[i%3],1,58,5)
 }
 for(let i=0;i<5;i++){
  const k=i/5
  strand(head,[[74,73,60],[87+k*2,28,44],[85+6*k,-7,42],[92,-38,37],[89+k*6,-63+24*k,42]],
   t=>(.17+.4*k)*sin(PI*t)**.5,fly[i%3],1,32,4)
 }
}


function shoulders(root){
 // Keep a continuous neck-to-shoulder surface under the shirt.
 const form=profile([[-258,76,62],
  [-244,78,66],[-228,78,67],[-215,75,64],[-202,63,59],[-186,48,49],[-150,43,46],[-111,46,51],[-65,51,51]])
 patch(root,skin,188,152,(u,v)=>{
  const y=mix(-258,-65,v),a=(u-.5)*tau,[w,d]=form(y),x=w*sin(a),f=cos(a)
  const tendon=2.2*g((abs(x)-31-(y+165)*.19)/7,(y+192)/30)
  const bone=3.8*g((abs(x)-62)/52,(y+234-abs(x)*.086)/5)
  const hollow=5*g(x/17,(y+225)/9)+2.2*g((abs(x)-82)/37,(y+220)/9)
  const z=f>0?d*pow(f,.77)+tendon+bone-hollow:d*f
  return [x,y-.012*x*smooth((-y-152)/80),z]
 },(x,y,z)=>C(0xd8bcae).lerp(C(0xbd8981),.24*g((abs(x)-165)/34,(y+247)/25))
   .multiplyScalar(.98-.51*smooth((y+190)/70)-.22*smooth((-y-229)/60)-.15*g(x/17,(y+225)/7)))
}

function batch(group,drivers){
 const sets=new Map()
 for(const obj of group.children){
  if(obj.isGroup){batch(obj,drivers);continue}
  if(drivers.includes(obj))continue
  if(!sets.has(obj.material))sets.set(obj.material,[])
  sets.get(obj.material).push(obj)
 }
 for(const [m,items] of sets)if(items.length>1){
  const parts=items.map(obj=>{
   obj.updateMatrix()
   const geo=obj.geometry
   geo.applyMatrix4(obj.matrix);geo.deleteAttribute('uv')
   if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i))
   group.remove(obj)
   return geo
  })
  add(group,mergeGeometries(parts),m)
 }
}
export async function studio(button){
 const canvas=button.querySelector('canvas')
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:false})
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-293,293,221,-429,1,2000)
 cam.position.z=950
 const root=group(scene),head=group(root,0,-68,0),skullGroup=group(head,0,68,0)
 const drivers=[],pose={smile:0,brow:0,left:0,right:0,irises:[]}
 sculpt(skullGroup,drivers,pose)
 const fall=group(root)
 hair(skullGroup,fall)
 shoulders(root)
 dressAurora(root,skullGroup,{patch,strand,mat,metal,ell})
 batch(root,drivers)
 // Turn the roots with the head and gradually anchor the lengths to the shoulders.
 const hairMeshes=fall.children.map(mesh=>{
  mesh.updateMatrix();const geometry=mesh.geometry.applyMatrix4(mesh.matrix)
  mesh.position.set(0,0,0);mesh.scale.setScalar(1);mesh.rotation.set(0,0,0)
  const {position:pos,normal}=geometry.attributes
  pos.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage)
  const weights=Float32Array.from({length:pos.count},(_,i)=>1-smooth((-pos.getY(i)-48)/182)*.96)
  return {pos,normal,rest:pos.array.slice(),restNormals:normal.array.slice(),weights}
 })
 const lastTurn=new T.Quaternion(0,0,0,0),rotation=new T.Matrix4()
 function followHead(){
  if(lastTurn.equals(head.quaternion))return
  lastTurn.copy(head.quaternion)
  const m=rotation.makeRotationFromQuaternion(lastTurn).elements
  // Blend the offset from the rest pose, rotating normals about the same axis.
  const a=m[0]-1,b=m[4],c=m[8],d=m[1],e=m[5]-1,f=m[9],g=m[2],h=m[6],j=m[10]-1
  for(const {pos,normal,rest,restNormals,weights} of hairMeshes){
   const p=pos.array,n=normal.array
   for(let i=0;i<pos.count;i++){
    const k=i*3,w=weights[i],x=rest[k],y=rest[k+1]+68,z=rest[k+2]
    p[k]=x+w*(a*x+b*y+c*z)
    p[k+1]=rest[k+1]+w*(d*x+e*y+f*z)
    p[k+2]=z+w*(g*x+h*y+j*z)
    const nx=restNormals[k],ny=restNormals[k+1],nz=restNormals[k+2]
    n[k]=nx+w*(a*nx+b*ny+c*nz)
    n[k+1]=ny+w*(d*nx+e*ny+f*nz)
    n[k+2]=nz+w*(g*nx+h*ny+j*nz)
   }
   pos.needsUpdate=true;normal.needsUpdate=true
  }
 }
 const ambient=new T.HemisphereLight(0xfffcfa,0xedd9df,1.15)
 scene.add(ambient)
 function sun(x,y,z,c,intensity){
  const light=new T.DirectionalLight(c,intensity);scene.add(light);light.position.set(x,y,z);return light
 }
 const key=sun(-256,421,565,0xfff7f0,1.5)
 sun(240,136,-205,0xffe6d5,2.72)
 sun(200,43,340,0xe9efff,.35)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 key.shadow.radius=11
 key.castShadow=true
 key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{top:290,bottom:-590,left:-410,right:410,far:1460})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=3.6;key.shadow.bias=-.00036
 root.traverse(o=>{if(o.isMesh){o.castShadow=!o.material.transparent&&!drivers.includes(o);o.receiveShadow=true}})
 const quiet=matchMedia('(prefers-reduced-motion:reduce)')
 let x=-.57,y=-.08,tx=-.57,ty=-.08,gazeX=.42,gazeY=0,action=-1,began=-5000,frame,last=0,nextBlink=performance.now()+2450
 let timer,pointed=false,visible=true,dirty=true,wasMoving=false
 function resize(){
  const box=canvas.getBoundingClientRect()
  if(!box.width)return
  renderer.setPixelRatio(min(2,devicePixelRatio))
  renderer.setSize(box.width,box.height,false)
  cam.left=-(cam.right=325*box.width/box.height)
  cam.updateProjectionMatrix()
  dirty=true;wake()
 }
 function step(now){
  frame=0
  if(!visible||document.hidden)return
  clearTimeout(timer)
  const dt=clamp(now-last,1,50);last=now
  const calm=quiet.matches
  const follow=calm?1:1-exp(-dt/153),catchup=calm?1:1-exp(-dt/57)
  x=mix(x,tx,follow);y=mix(y,ty,follow)
  gazeX=mix(gazeX,pointed?tx:.42,catchup);gazeY=mix(gazeY,ty,catchup)
  // A pointer event can arrive just after this frame's timestamp.
  const t=max(0,now-began)/1000
  const f=smooth(t/.22)*smooth((1.55-t)/.48)
  const wink=action===0?f:0,curious=action===1?f:0,happy=action===2?f:0
  if(now>nextBlink+130)nextBlink=now+3100+Math.random()*2450
  const blink=calm?0:exp(-sq((now-nextBlink)/57))
  const moving=f>0||blink>.002
  if(moving||wasMoving||dirty){
   pose.left=max(blink,wink,happy*.28);pose.right=max(blink,happy*.28,wink*.13)
   pose.smile=wink*.47+happy*.82+.2*curious;pose.brow=wink*.54+curious*.86
   drivers.forEach(mesh=>mesh.rebuild())
  }
  wasMoving=moving
  for(const iris of pose.irises)iris.set(6.2*gazeX,3.05*gazeY+curious*1.3)
  head.rotation.order='YXZ'
  head.rotation.y=x*(calm?.06:.39)+(calm?.042:.37)*curious*(1-.78*max(0,x))-.036*happy
  head.rotation.x=-y*(calm?.04:.137)+.05+happy*.042
  head.rotation.z=.04-x*.025+(calm?0:.065*wink-.097*curious+.02*happy)
  root.rotation.y=.032*x
  root.position.y=calm?0:1.7*happy
  followHead()
  renderer.render(scene,cam)
  button.classList.add("live")
  dirty=false
  if(moving||t<=.22||abs(tx-x)+abs(ty-y)>.002)wake()
  else if(!calm){
   clearTimeout(timer)
   timer=setTimeout(wake,max(12,nextBlink-now-134))
  }
 }
 function wake(){if(!frame&&visible)frame=requestAnimationFrame(step)}
 function aim(e){
  pointed=true
  const r=canvas.getBoundingClientRect()
  tx=clamp((e.clientX-r.left-r.width/2)/(r.width*.6),-1,1)
  ty=clamp((r.top+r.height*.334-e.clientY)/(r.height*.51),-1,1)
  wake()
 }
 function reset(){pointed=false;tx=-.57;ty=-.08;wake()}
 window.addEventListener('pointermove',aim,{passive:true})
 window.addEventListener('blur',reset)
 document.documentElement.addEventListener('pointerleave',reset)
 button.addEventListener('click',()=>{
  action=(action+1)%3;began=performance.now();nextBlink=began+3500
  button.dataset.expression=['wink','curious','smile'][action];reset();dirty=true
 })
 new ResizeObserver(resize).observe(canvas)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(canvas)
 document.addEventListener('visibilitychange',wake)
 function illuminate(){
  const level=Number(document.querySelector('#times [aria-pressed="true"]')?.dataset.mode||0)
  key.color.set([0xfff7f0,0xffd4af,0xd5e1ff][level])
  ambient.intensity=[1.28,1.14,1.1][level]
  dirty=true;wake()
 }
 document.querySelector('#times')?.addEventListener('click',illuminate)
 illuminate();resize()
 canvas.addEventListener("webglcontextlost",()=>button.classList.remove("live"))
 canvas.addEventListener("webglcontextrestored",()=>{dirty=true;wake()})
}

