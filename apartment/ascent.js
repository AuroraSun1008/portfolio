import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {streetscape} from './streetscape.js'
import {lobby} from './lobby.js?studio=13'

// All measurements are in metres, with the floor of the loft at y = 0.
// Use the actual ten-bay window datum, including its rotation in plan.
const storey=3.22, pitch=Math.hypot(10.7,4.55)/10
const bearing=-Math.atan2(4.55,10.7)
const {PI,atan2}=Math,{lerp,smoothstep}=T.MathUtils
const ease=(a,b,t)=>smoothstep(t,a,b)
const skyGLSL=`
 uniform sampler2D worldMap;
 vec3 skyColor(vec3 dir){
  vec2 uv=vec2(.29+atan(dir.x,dir.z)/3.14159265, .504+.49*tanh(dir.y*2.15));
  vec3 c=texture2D(worldMap,uv).rgb;
  float y=max(0.,dir.y);
  vec3 zenith=mix(vec3(.358,.563,.765),vec3(.078,.216,.396),smoothstep(.18,1.,y));
  vec3 blue=mix(c,zenith,smoothstep(.38,.96,y));
  float sun=clamp(dot(dir,normalize(vec3(.82,.39,-.44))),0.,1.);
  return blue*vec3(1.13,1.03,.96)+vec3(1.,.75,.51)*(.22*pow(sun,6.)+4.*pow(sun,210.));
 }
`
function atmosphere(parent,city){
 const dome=new T.Mesh(new T.SphereGeometry(1,40,22),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{worldMap:{value:city}},
  vertexShader:`
   varying vec3 dir;
   void main(){
    dir=position;
    gl_Position=(projectionMatrix*viewMatrix*vec4(cameraPosition+dir,1.)).xyww;
   }`,
  fragmentShader:`varying vec3 dir;
  `+skyGLSL+`
   void main(){
    gl_FragColor=vec4(skyColor(normalize(dir)),1.);
   }`
 }))
 dome.frustumCulled=false
 dome.renderOrder=10
 parent.add(dome)
}

// Each pane has its own bowed reflection, internal spacer, shades and
// parallax into a recessed room. The actual apartment is an open bay with
// only the thin reflection pass. Its contents stay in the main scene.
function glazing(city,through){
 return new T.ShaderMaterial({
  transparent:through,depthWrite:!through,
  uniforms:{worldMap:{value:city},reveal:{value:1}},
  defines:through?{OPEN_BAY:1}:{},
  vertexShader:`
   varying vec3 P,N;
   varying vec2 st;
   varying float cell;
   void main(){
    mat4 m=modelMatrix*instanceMatrix;
    P=(m*vec4(position,1.)).xyz;
    N=normalize(mat3(m)*normal);
    cell=float(gl_InstanceID);
    st=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:skyGLSL+`
   varying vec3 P,N;
   varying vec2 st;
   varying float cell;
   uniform float reveal;
   float hash(float s){return fract(419.38*fract(s*.1371)*fract(s*.31013));}
   void main(){
    vec3 eye=normalize(cameraPosition-P);
    vec3 x=normalize(cross(vec3(0.,1.,0.),N));
    float seed=cell+19.;
    vec2 p=st*2.-1.;
    vec3 n=normalize(N+.006*x*(sin(3.14*p.x)+.43*hash(seed))+
              vec3(0.,.0046*sin(p.y*3.14)+.002*hash(seed+1.),0.));
    vec3 reflection=reflect(-eye,n);
    float facing=clamp(dot(eye,n),.0,1.);
    float fresnel=pow(1.-facing,3.);
    // Altitude-dependent horizon parallax, including the rise past the
    // adjacent rooflines. The distant skyline is set 410 m off the glass.
    vec3 env=skyColor(normalize(reflection+vec3(0.,P.y/410.,0.)));
    float edge=smoothstep(0.,.044,min(1.-abs(p.x),2.55*(1.-abs(p.y))));
    #ifdef OPEN_BAY
      gl_FragColor=vec4(env*vec3(.80,.86,.90),reveal*(.17+.52*fresnel)*(.68+.32*edge));
    #else
      // Intersection of the ray with the far wall and the four window reveals.
      vec2 v=vec2(dot(eye,x),eye.y)/max(.04,facing);
      vec2 ray=-v*vec2(2.0,.75);
      vec2 sides=(sign(ray)-p)/(ray+vec2(1.e-6));
      float depth=min(3.45,min(abs(sides.x),abs(sides.y)));
      vec2 back=p+ray*depth;
      float top=step(.998,back.y),floorHit=step(back.y,-.998);
      float lamp=step(.79,hash(seed*.37));
      vec3 warmLight=mix(vec3(.071,.074,.070),vec3(.71,.384,.145),lamp);
      vec3 interior=warmLight*(.27+.28*top+.07*floorHit+.09*back.y+.22*hash(seed));
      float shade=hash(floor(seed/3.)*1.47+.53);
      vec2 blind=p+.13*ray;
      float drape=step(blind.y,.995)*step(1.-abs(blind.x),.025+shade*shade*.8);
      float folding=.76+.16*cos(blind.x*39.)+.055*cos(blind.x*75.);
      vec3 cloth=mix(vec3(.36,.27,.18),vec3(.67,.55,.385),hash(seed));
      interior=mix(interior,cloth*folding*(.48+.26*lamp+.1*blind.y),drape);
      float drop=step(1.03-pow(hash(seed+4.),5.)*1.74,blind.y);
      interior=mix(interior,vec3(.29,.244,.196)*(.77+.18*hash(seed+5.)),drop);
      vec3 tint=vec3(.50,.625,.73);
      float opacity=.41+.28*hash(seed+14.);
      vec3 glass=mix(interior,env*tint,opacity+.25*fresnel);
      float sunline=smoothstep(-3.,3.,P.y+.63*P.x+91.);
      glass*=mix(vec3(.62,.72,.84),vec3(1.),sunline);
      float haze=1.-exp(-length(cameraPosition-P)*.00106);
      gl_FragColor=vec4(mix(glass*(.52+.48*edge),vec3(.59,.67,.72),haze),1.);
    #endif
   }`
 })
}

// Extruded bronze rails and limestone spandrels. Keep real depths for
// silhouettes and traveling highlights when the camera passes each slab.
function skin(){
 return new T.ShaderMaterial({
  vertexColors:false,
  vertexShader:`
   varying vec3 P,N,base;
   varying vec2 st;
   void main(){
    mat4 m=modelMatrix*instanceMatrix;
    P=(m*vec4(position,1.)).xyz;
    N=normalize(mat3(m)*normal);
    base=instanceColor;
    st=uv;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:`
   varying vec3 P,N,base;
   varying vec2 st;
   void main(){
    vec3 view=normalize(cameraPosition-P);
    vec3 light=normalize(vec3(.92,.44,-.25));
    float key=max(0.,dot(light,N));
    float metal=1.-smoothstep(.19,.57,base.r);
    float shine=max(0.,dot(reflect(-view,N),light));
    float bounce=max(0.,N.y);
    float glint=.20*pow(shine,8.)+1.15*pow(shine,110.);
    float edge=smoothstep(.0,.032,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
    float cloud=.25+.75*smoothstep(-3.,3.,P.y+.63*P.x+91.);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 c=base*(vec3(.39,.458,.56)*(.63+.37*N.y)+key*vec3(1.55,1.18,.85)*cloud);
    c+=(glint*vec3(1.,.77,.53)+.048*bounce)*metal;
    c*=mix(.83,1.,edge)*(.976+grain*.048);
    float haze=1.-exp(-length(cameraPosition-P)*.00086);
    gl_FragColor=vec4(mix(c,vec3(.60,.66,.71),haze),1.);
   }`
 })
}

function building(group,city){
 const trim=[],glass=[],suite=[]
 const stone=0xc8b6a0,shadow=0x282729,bronze=0x604634,satin=0xb78c5e,ivory=0xead8ba
 const glazingMat=glazing(city,true)
 const height=storey*45
 // Four continuous sides. The south-east room occupies 10 central bays.
 function wall(originX,originZ,angle,count,step,front=false){
  const c=Math.cos(angle),s=Math.sin(angle)
  const local=(x,y,z,w,h,d,color)=>[originX+c*x+s*z,y,originZ-s*x+c*z,w,h,d,color,angle]
  const block=(...args)=>trim.push(local(...args))
  const width=step*count
  for(let i=-41;i<4;i++){
   const y=i*storey
   for(let j=-count/2;j<count/2;j++){
    const open=front&&i===0&&j>=-5&&j<5
    const x=(j+.5)*step
    ;(open?suite:glass).push(local(x,y+1.493,-.07,step,3.,1,0xffffff))
   }
   block(0,y-.07,.01,width,.32,.33,bronze)
   block(0,y-.16,-.147,width,.112,.2,shadow)
   block(0,y+.061,-.15,width,.053,.21,satin)
   block(0,y+2.47,-.088,width,.045,.089,shadow)
   block(0,y+2.971,-.106,width,.18,.089,shadow)
   if(i%9===1||i===-41||i===0){
    block(0,y-.188,-.11,width,.17,.42,stone)
    block(0,y-.106,-.325,width,.026,.025,ivory)
   }
  }
  for(let j=-count/2;j<=count/2;j++){
   const x=j*step,mid=-18.5*storey
   const main=j%4===0,flank=Math.abs(j)>=count/2-1
   block(x,mid,-.085,.082,height,.172,shadow)
   block(x,mid,-.188,.046,height,.057,satin)
   if(!main&&!flank)continue
   const thick=flank?.47:.338
   // The central stone fin stops at the balcony slab and resumes
   // above the lintel. Leave just the thin window mullion in this suite.
   const runs=front&&j===0 ? [[-41*storey,-.196],[3.05,4*storey]] : [[-41*storey,4*storey]]
   for(const [bottom,top] of runs){
    const y=(top+bottom)*.5,h=top-bottom
    block(x,y,-.15,thick+.125,h,.52,bronze)
    block(x,y,-.3,thick,h,.53,stone)
    block(x+.39*thick,y,-.567,.022,h,.028,ivory)
    block(x-.39*thick,y,-.567,.018,h,.028,bronze)
   }
   for(let n=-41;n<4;n++){
    if(front&&j===0&&n===0)continue
    block(x,n*storey-.15,-.57,thick,.025,.022,0x685243)
   }
   block(x,4*storey+.35,-.224,thick,1.11,.43,stone)
  }
  block(0,4*storey+.09,0,width+.3,.87,.77,stone)
  block(0,4*storey+.48,0,width+.48,.084,1.02,satin)
 }
 wall(0,0,0,24,pitch,true)
 wall(13.95,11,-PI/2,20,1.1)
 wall(-13.95,11,PI/2,20,1.1)
 wall(0,22,PI,24,pitch)
 // Stepped crown with a recessed louvered lantern.
 for(let j=0;j<3;j++){
  const w=24-j*6,d=18-j*5,y=13.35+2.63*j
  trim.push([0,y+1.32,11,w,2.64,d,bronze,0])
  for(let i=0;i<11;i++)trim.push([0,y+.15+i*.237,11,w+.28,.086,d+.28,i===10?stone:satin,0])
  for(let i=-w/2;i<=w/2;i+=2)trim.push([i,y+1.34,10.87-d/2,.22,2.59,.43,stone,0])
 }
 function batch(geo,mat,list){
  const m=new T.InstancedMesh(geo,mat,list.length)
  const matrix=new T.Matrix4(),color=new T.Color()
  list.forEach(([x,y,z,w,h,d,c,a],i)=>{
   matrix.makeRotationY(a).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
   m.setMatrixAt(i,matrix)
   if(list===trim)m.setColorAt(i,color.set(c))
  })
  group.add(m)
 }
 const pane=new T.PlaneGeometry(1,1).rotateY(PI)
 batch(new T.BoxGeometry(1,1,1),skin(),trim)
 batch(pane,glazing(city,false),glass)
 batch(pane,glazingMat,suite)
 return glazingMat.uniforms.reveal
}

// End pose is shared by the two shots. Cross between two mullions, turn
// toward the lounge, then look down over the coffee table as the roof opens.
const origin=new T.Vector3(10,0,2.345),up=new T.Vector3(0,1,0)
function point(x,y,z){return new T.Vector3(x,y,z).applyAxisAngle(up,bearing).add(origin)}
const windowX=pitch/2
export const landing={eye:point(windowX-.19,1.56,1.48),yaw:PI+bearing-.91,tilt:-.36}
export function ascent(tower,city){
 tower.position.copy(origin)
 tower.rotation.y=bearing
 atmosphere(tower,city)
 streetscape(tower,city)
 lobby(tower,city)
 const reveal=building(tower,city)
 tower.traverse(o=>{o.raycast=()=>{}})
 return function approach(camera,t){
  const portrait=1-smoothstep(camera.aspect,.48,1.)
  // At street level the entire crown and the pavement fit in one shot.
  // Leave the pavement with upward velocity from the very first frame.
  const u=Math.min(t/.634,1)
  const rise=1-(1-u)**2.24*(1+1.86*u)
  const approach=ease(0,.64,t)+.28*u*(1-u)**2
  const push=ease(.61,1,t)
  const extra=portrait*ease(.65,.88,t)
  const pivot=ease(.885,1,t)
  const ex=lerp(22,1.72,approach)
  const setback=lerp(47,8.23+extra*3,approach)
  const x=lerp(ex,windowX,push)-.19*pivot
  const z=lerp(-setback,1.48,push)
  const height=lerp(-43*storey+1.64,1.5,rise)+.06*push
  const pitchUp=.601
  const tilt=pitchUp*(1-ease(.18,.631,t))-.046*ease(.46,.63,t)-.06*push-.254*pivot
  const angle=lerp(atan2(ex,setback),.138,approach)
  const yaw=PI+bearing-angle*(1-push)-.91*pivot
  camera.position.copy(point(x,height,z))
  camera.rotation.set(tilt,yaw,0,'YXZ')
  camera.fov=lerp(83,51+extra*17,ease(.0,.627,t))+(10+extra*2)*push
  camera.near=lerp(.66,.032,ease(.33,.58,t))
  camera.far=460
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  reveal.value=1.-ease(.61,.882,t)
  return z
 }
}
