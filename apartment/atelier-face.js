import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {landmarks,topology} from './atelier-scan.js?v=31'

// Right and left refer to the resident. Units are the same as the scan.
// Pairs on the two lid margins share the same contact curve during closure.
const eyes=[
 {x:709.8,y:335.3,z:111,top:[33,246,161,160,159,158,157,173,133],bottom:[33,7,163,144,145,153,154,155,133]},
 {x:834.6,y:333.4,z:113,top:[263,466,388,387,386,385,384,398,362],bottom:[263,249,390,373,374,380,381,382,362]}
]
const lowerLip=[78,95,88,178,87,14,317,402,318,324,308]
const upperLip=[78,191,80,81,82,13,312,311,310,415,308]
const browline=[127,162,21,54,103,67,109,10,338,297,332,284,251,389,356]
const mandible=[356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127]
const bell=(x,y)=>Math.exp(-x*x-y*y)
const smooth=(a,b,v)=>T.MathUtils.smoothstep(v,a,b)
const mix=T.MathUtils.lerp
const radius=41

function build(){
 const points=landmarks.slice(0,468).map(([x,y,z])=>[x,y,147-.762*z])
 const triangles=topology.map(t=>t.slice())
 // Keep the UV boundary slightly inside the jaw's original contact shadow.
 for(const i of mandible){
   const p=points[i]
   p[0]+=Math.sign(775-p[0])*smooth(370,425,p[1])*5.8
   p[1]-=smooth(444,505,p[1])*1.8
 }
 for(const eye of eyes){
   for(let k=0;k<9;k++){
     const up=points[eye.top[k]],lo=points[eye.bottom[k]]
     const breadth=Math.sin(k*Math.PI/8)
     up[1]+=.85*breadth;lo[1]-=.84*breadth
     for(const pt of [up,lo]){
       const dx=pt[0]-eye.x,dy=pt[1]-eye.y
       pt[2]=eye.z+Math.sqrt(Math.max(1,radius**2-dx*dx-dy*dy))+1.8
     }
   }
 }
 // Finish the brow and skull beyond the face detector's field. Join the
 // forehead, temples and jaw to an occipital shell instead of a flat cap.
 let rim=browline
 const sides=[]
 for(let i=1;i<=8;i++){
   const t=i/8
   const row=browline.map(j=>{
     const [x,y,z]=points[j]
     return points.push([774+(x-774)*(1-.17*t*t),y*(1-t)+(88+.0024*(x-774)**2)*t,
       z*(1-t)+(93-.0022*(x-774)**2)*t+Math.sin(t*Math.PI)*32])-1
   })
   for(let j=1;j<row.length;j++){
     triangles.push([rim[j-1],rim[j],row[j]],[rim[j-1],row[j],row[j-1]])
   }
   sides.push([row[0],row.at(-1)])
   rim=row
 }
 const frontCount=points.length
 rim=[...mandible,...sides.slice(0,-1).map(p=>p[0]),...rim,...sides.slice(0,-1).reverse().map(p=>p[1])]
 // Last ring point to first is the short seam at the right temple.
 const edge=rim
 for(let i=1;i<=12;i++){
   const a=(i/13)*Math.PI/2
   const row=edge.map(j=>{
     const [x,y,z]=points[j]
     const jaw=smooth(351,453,y)
     return points.push([774+(x-774)*Math.cos(a)*(1-.64*jaw*Math.sin(a)),303+(y-303)*Math.cos(a)-jaw*49*Math.sin(a),
       z*(1-Math.sin(a))-196*Math.sin(a)])-1
   })
   for(let j=0;j<row.length;j++){
     const k=(j+1)%row.length
     triangles.push([rim[j],row[k],rim[k]],[rim[j],row[j],row[k]])
   }
   rim=row
 }
 const pole=points.push([774,303,-196])-1
 rim.forEach((j,i)=>triangles.push([j,pole,rim[(i+1)%rim.length]]))
 // Five independent controls on the fitted vertex cage. Distances are
 // evaluated once in neutral space, never from the current screen pixels.
 const cage=points.map(([x,y,z],i)=>{
   const d=x-775,u=Math.abs(d),isFront=i<frontCount
   const p=[x-774,379-y,z,x/1536,y/1024,isFront?0:1]
   const eyelids=[0,0,0,0,0,0]
   for(const [n,e] of eyes.entries()){
     const it=e.top.indexOf(i),ib=e.bottom.indexOf(i)
     const k=Math.max(it,ib)
     if(k>=0){
       const up=points[e.top[k]],lo=points[e.bottom[k]]
       const cy=mix(up[1],lo[1],.82),cx=mix(up[0],lo[0],.5)
       const cz=e.z+Math.sqrt(radius**2-(cx-e.x)**2-(cy-e.y)**2)+2.05
       eyelids.splice(n*3,3,cx-x,y-cy,cz-z)
     }else if(isFront){
       const falloff=bell((x-e.x)/23,(y-e.y+16)/10)
       eyelids[3*n+1]=-5.6*falloff
       eyelids[3*n+2]=.9*falloff
     }
   }
   const grin=bell((u-47)/35,(y-475)/28)
   const cheek=bell((u-72)/40,(y-420)/46)
   const smile=[Math.sign(d)*grin*7,grin*10+cheek*4-1.8*bell(d/27,(y-485)/17),3*cheek-3*grin]
   const lift=bell((u-62)/47,(y-290)/20)
   const jawWeight=upperLip.includes(i)?0:lowerLip.includes(i)?1:smooth(474.5,483,y)
   const aperture=bell(d/34,(y-478)/35)
   const surprise=[-Math.sign(d)*grin*5,11*lift+2.7*aperture*(1-jawWeight),3*grin+2*lift]
   // Jaw hinge just in front of the ears. Each chin and lower lip vertex
   // rotates round the same axis, without dragging the upper lip down.
   const a=-.052*jawWeight
   const jaw=[0, (379-y)*(Math.cos(a)-1)+z*Math.sin(a),-(379-y)*Math.sin(a)+z*(Math.cos(a)-1)]
   return p.concat(isFront?[...eyelids,...smile,...surprise,...jaw]:new Array(15).fill(0))
 })
 // Subdivide the neutral surface and all five pose vectors together.
 // Preserve open boundaries at the eyelids and lip seam.
 let faces=triangles
 for(let pass=0;pass<2;pass++){
   const vertices=new Map(), next=[]
   function edgePoint(a,b){
     const key=Math.min(a,b)*65536+Math.max(a,b)
     if(!vertices.has(key)){
       const pt=cage[a].map((v,k)=>(v+cage[b][k])*.5)
       vertices.set(key,cage.push(pt)-1)
     }
     return vertices.get(key)
   }
   for(const [a,b,c] of faces){
     const ab=edgePoint(a,b),bc=edgePoint(b,c),ca=edgePoint(c,a)
     next.push([a,ab,ca],[ab,b,bc],[ca,bc,c],[ab,bc,ca])
   }
   // Relax the subdivided cage while keeping the eyelid and lip seam
   // topology open. Subdivide in all poses so each lid still meets its mate.
   const neighbours=Array.from(cage,()=>new Set())
   const boundary=new Map()
   for(const tri of next){
     for(let j=0;j<3;j++){
       const a=tri[j],b=tri[(j+1)%3]
       neighbours[a].add(b);neighbours[b].add(a)
       const reverse=b*65536+a
       if(!boundary.delete(reverse))boundary.set(a*65536+b,[a,b])
     }
   }
   const edgeLinks=new Map()
   for(const [a,b] of boundary.values()){
     if(!edgeLinks.has(a))edgeLinks.set(a,[])
     if(!edgeLinks.has(b))edgeLinks.set(b,[])
     edgeLinks.get(a).push(b);edgeLinks.get(b).push(a)
   }
   const prev=cage.slice()
   for(let i=0;i<cage.length;i++){
     const links=edgeLinks.get(i)||neighbours[i]
     const count=links.size||links.length
     const q=prev[i].slice()
     if(!count)continue
     for(const other of links){
       const weight=(edgeLinks.has(i) ? .3 : .48)/count
       for(let j=0;j<q.length;j++){
         if(j===5||prev[other][5]!==prev[i][5])continue
         q[j]+=weight*(prev[other][j]-prev[i][j])
       }
     }
     cage[i]=q
   }
   faces=next
 }
 const geo=new T.BufferGeometry()
 const attr=(idx,n=3)=>new T.Float32BufferAttribute(cage.flatMap(p=>p.slice(idx,idx+n)),n)
 geo.setAttribute('position',attr(0))
 geo.setAttribute('uv',attr(3,2))
 geo.setAttribute('back',attr(5,1))
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=[6,9,12,15,18].map(i=>attr(i))
 geo.setIndex(faces.flat())
 geo.computeVertexNormals()
 return geo
}

const faceVertex=`
 #include <morphtarget_pars_vertex>
 attribute float back;
 varying vec2 st;
 varying float outside;
 varying vec3 lightNormal;
 varying vec3 neutral;
 void main(){
   #include <begin_vertex>
   #include <morphtarget_vertex>
   st=uv;outside=back;
   neutral=normal;
   lightNormal=normalMatrix*normal;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(transformed,1.);
 }`
const faceFragment=`
 uniform float inspect;
 uniform vec2 closeLids;
 uniform sampler2D cloth;
 varying vec2 st;
 varying float outside;
 varying vec3 lightNormal;
 varying vec3 neutral;
 void main(){
   vec3 n=normalize(lightNormal),n0=normalize(neutral);
   vec3 lamp=normalize(vec3(-.45,.54,.75));
   vec2 pos=st*vec2(1536.,1024.);
   vec3 skin=texture2D(cloth,st).rgb;
   float temple=smoothstep(95.,124.,abs(pos.x-774.))*smoothstep(371.,411.,pos.y);
   float band=1.-smoothstep(375.,424.,pos.y);
   vec3 contour=texture2D(cloth,vec2((774.+sign(pos.x-774.)*84.)/1536.,min(st.y,.446))).rgb;
   skin=mix(skin,contour*.86,temple);
   skin=mix(skin,contour*.79,smoothstep(.0,.5,outside));
   float under=1.-smoothstep(411.,450.,pos.y);
   skin=mix(skin,vec3(.39,.251,.185),smoothstep(.1,1.,outside)*under*.69);
   float blink=pos.x<774.?closeLids.x:closeLids.y;
   vec2 local=pos-(pos.x<774.?vec2(710.,334.):vec2(835.,332.));
   local.x*=pos.x<774.?-1.:1.;
   float lid=smoothstep(-19.,-9.,local.y)*(1.-smoothstep(-6.,-1.,local.y))*(1.-smoothstep(17.,32.,abs(local.x)));
   skin=mix(skin,vec3(.80,.613,.55),blink*lid*.71);
   skin=mix(skin,vec3(.20,.123,.095),smoothstep(.05,.98,outside)*band);
   // The neutral complexion contains the studio key. Only add changes
   // relative to rest, plus a moving soft specular response.
   float light=1.+.19*(dot(n,lamp)-dot(n0,lamp));
   vec3 h=normalize(lamp+vec3(0,0,1));
   float highlight=pow(max(0.,dot(n,h)),25.)-pow(max(0.,dot(n0,h)),25.);
   vec2 delta=st*vec2(1536.,1024.)-vec2(709.5,317.1);
   skin=mix(skin,vec3(.27,.13,.11),1.-smoothstep(.55,1.56,length(delta)));
   light*=1.-smoothstep(88.,142.,abs(pos.x-774.))*smoothstep(345.,397.,pos.y)*(1.-smoothstep(426.,490.,pos.y))*.18;
   // Roll the soft key off at the lower jaw. Skin along the underside
   // receives diffuse bounce from the collar rather than direct light.
   float jawU=abs(pos.x-777.);
   float jawLine=546.5-.0068*jawU*jawU+.000012*jawU*jawU*jawU;
   float edge=smoothstep(jawLine-21.,jawLine+3.,pos.y);
   light*=1.-edge*(.088+.065*smoothstep(22.,105.,jawU));
   light*=1.-.068*smoothstep(.24,.84,-n.y)*smoothstep(472.,524.,pos.y);
   vec3 col=skin*light+vec3(.039,.033,.029)*highlight;
   vec3 clay=vec3(.78,.73,.68)*(.65+.4*max(0.,dot(n,lamp)))+.04*max(0.,n.z);
   gl_FragColor=vec4(mix(col,clay,inspect),1.);
 }`

function globe(eye){
 const material=new T.ShaderMaterial({
   vertexShader:`varying vec3 local,viewN;
   void main(){
     local=normal;viewN=normalMatrix*normal;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec3 local,viewN;
   void main(){
     vec3 n=normalize(local),v=normalize(viewN);
     float r=length(n.xy)*2.84;
     float a=atan(n.y,n.x);
     float fiber=sin(a*75.+sin(a*37.)*2.+r*5.)*.022+sin(a*139.-r*3.)*.023;
     vec3 iris=vec3(.333,.214,.16)+fiber+vec3(.063,.041,.03)*cos(r*7.);
     iris=mix(vec3(.06,.041,.053),iris,smoothstep(.34,.42,r));
     iris*=1.-smoothstep(.72,1.,r)*.53;
     vec3 col=mix(iris,vec3(.745,.636,.627)-.19*abs(n.x),smoothstep(.945,1.05,r));
     col*=.98-.53*smoothstep(-.02,.23,mix(n.y,v.y,.44));
     col+=vec3(1.,.93,.88)*(.79*exp(-990.*dot(n.xy-vec2(.046,.078),n.xy-vec2(.046,.078)))+
       .21*exp(-180.*dot(n.xy-vec2(-.04,.064),n.xy-vec2(-.04,.064))));
     gl_FragColor=vec4(col,1.);
   }`
 })
 const object=new T.Mesh(new T.SphereGeometry(radius,64,40),material)
 object.position.set(eye.x-774,379-eye.y,eye.z-4.3)
 object.name=eye.x<774?'Right eye':'Left eye'
 return object
}
// Lash margins ride the exact lid vertices, including the individual
// blink targets. The lashes curl forward from the upper rim as it closes.
function lashBand(geo,eye){
 const arc=eye.top.map(i=>new T.Vector3().fromBufferAttribute(geo.attributes.position,i))
 const band=new T.BufferGeometry(),indices=[]
 const cols=48
 const generate=(pose=-1)=>{
   const spline=new T.CatmullRomCurve3(arc.map((p,i)=>{
     const q=p.clone()
     if(pose!==-1)q.add(new T.Vector3().fromBufferAttribute(geo.morphAttributes.position[pose],eye.top[i]))
     return q
   }))
   const verts=[]
   for(let i=0;i<=cols;i++){
     const u=i/cols,pt=spline.getPoint(u)
     const width=Math.sin(u*Math.PI)**.55*(3.96-3.1*u)
     verts.push(pt.x,pt.y-.38,pt.z+.9,pt.x,pt.y+width,pt.z+2.15)
     if(i<cols&&pose===-1){
       const j=i*2
       indices.push(j,j+1,j+2,j+2,j+1,j+3)
     }
   }
   return new T.Float32BufferAttribute(verts,3)
 }
 band.setAttribute('position',generate())
 band.morphAttributes.position=[0,1,2,3,4].map(generate)
 band.setIndex(indices)
 const mat=new T.MeshBasicMaterial({color:0x291618,side:T.DoubleSide})
 const mesh=new T.Mesh(band,mat)
 mesh.name='Upper lash line'
 return mesh
}

export function headRig(scene,cloth){
 const skull=new T.Group()
 skull.name='Cervical joint'
 const skin=new T.Mesh(build(),new T.ShaderMaterial({
   vertexShader:faceVertex,fragmentShader:faceFragment,uniforms:{cloth:{value:cloth},inspect:{value:0},closeLids:{value:new T.Vector2()}},side:T.DoubleSide
 }))
 skin.name='Aurora • facial mesh'
 skull.add(skin)
 for(const eye of eyes){
   const band=lashBand(skin.geometry,eye)
   band.morphTargetInfluences=skin.morphTargetInfluences
   skull.add(band)
 }
 const eyes3=eyes.map(globe)
 skull.add(...eyes3)
 const mouth=new T.Mesh(new T.SphereGeometry(1,40,20),new T.MeshBasicMaterial({color:0x531e25}))
 mouth.scale.set(53,23,10)
 mouth.position.set(.5,-101,132)
 skull.add(mouth)
 const teeth=new T.Mesh(new T.SphereGeometry(1,40,16),new T.MeshBasicMaterial({color:0xb99488}))
 teeth.scale.set(33,6,9);teeth.position.set(1,-94,141)
 skull.add(teeth)
 scene.add(skull)
 // Inspect the same live morph targets and z-buffer, without the albedo.
 const lines=new T.Mesh(skin.geometry,new T.MeshBasicMaterial({
   color:0x43242a,wireframe:true,transparent:true,opacity:.36,depthWrite:false
 }))
 lines.name='Facial topology'
 lines.morphTargetInfluences=skin.morphTargetInfluences
 lines.visible=false
 lines.renderOrder=-1
 lines.position.z=.85
 skull.add(lines)
 return {wire(visible){
   lines.visible=visible
   skin.material.uniforms.inspect.value=Number(visible)
 },pose(state){
   skull.rotation.set(state.pitch,state.yaw,-state.roll,'ZXY')
   skull.position.set(774+state.sway+8*state.chest,-379+state.breath*4.6,0)
   for(const e of eyes3)e.rotation.set(-.123*state.y,.201*state.x,0,'YXZ')
   const w=skin.morphTargetInfluences
   w[0]=Math.max(state.blink,state.wink)
   w[1]=state.blink
   w[2]=state.smile
   w[3]=state.brow
   w[4]=state.brow
   skin.material.uniforms.closeLids.value.set(w[0],w[1])
 }}
}
