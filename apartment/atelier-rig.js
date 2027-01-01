// Aurora — front-facing performance rig. Measurements use the 1536 × 1024
// editorial plate. The jaw can occlude the neck and the collar covers the
// lower hair. Each is independent in camera space throughout the gesture.
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {headRig} from './atelier-face.js?v=31'

const s=(a,b,n)=>T.MathUtils.smoothstep(n,a,b)
const hump=(x,y)=>Math.exp(-x*x-y*y)
function skullDepth(x,y){
 const dx=x-774, u=Math.abs(dx)
 // Front of cranium, cheeks, orbital rim, nasal bridge, alae, lips, chin.
 const face=158-.0038*dx*dx-.00072*(y-354)**2
   +10*hump((u-73)/49,(y-395)/49)-11*hump((u-63)/39,(y-334)/21)
   +7*hump((u-55)/51,(y-295)/22)+22*hump(dx/24,(y-385)/60)
   +27*hump(dx/27,(y-411)/24)+9*hump((u-24)/17,(y-418)/14)
   +12*hump(dx/49,(y-469)/28)+9*hump(dx/41,(y-524)/21)
   -18*s(517,553,y)
 const temple=Math.max(-48,98-.58*(u-136)) - 26*s(395,630,y)
 const volume=T.MathUtils.lerp(face,temple,s(115,172,u))
 // The crown and acetate sit above the brow. Keep the frame rigid on pitch.
 const crown=151-.00116*dx*dx-.0018*(y-117)**2
 return T.MathUtils.lerp(crown,volume,Math.max(s(142,238,y),s(174,236,u)))
}

function coverage(){
 // Silhouettes for the crown and the seam along the raised collar.
 const c=document.createElement('canvas')
 c.width=1536;c.height=1024
 const g=c.getContext('2d')
 g.fillStyle='#000';g.fillRect(0,0,c.width,c.height)
 g.globalCompositeOperation='lighter'
 g.fillStyle='#f00'
 g.fill(new Path2D('M0 0H1536V486H924 Q940 418 900 361 C873 272 874 226 846 198 Q815 164 775 184 Q750 171 723 187 C673 206 687 269 651 366 Q628 409 631 486 H0Z'))
 g.fillStyle='#0f0'
 g.fill(new Path2D('M0 660 H427 Q449 664 476 655 L505 655 L535 635 Q507 635 515 620 Q545 582 610 521 Q651 484 682 498 L688 551 H866 L870 498 Q908 491 968 549 L1023 604 Q1032 620 1011 625 L1040 655 L1132 661 L1220 661 H1536 V1024 H0Z'))
 const map=new T.CanvasTexture(c)
 map.flipY=false
 return map
}

const common=`
 uniform vec3 angles;
 uniform vec4 posture;
 uniform vec4 curls;
 uniform float tick;
 varying vec2 art;
 varying float exposure;
 varying float gloss;
`
const vertex=common+`
 attribute vec2 rest;
 varying vec2 ribbon;
 vec2 turn(vec2 p,float angle){
   float sn=sin(angle),cs=cos(angle);
   return mat2(cs,sn,-sn,cs)*p;
 }
 void main(){
   art=rest;
   ribbon=uv;
   vec3 p=position;
   float u=p.x-774., x=abs(u), y=p.y;
   float rise=posture.x, shift=posture.y, lean=posture.z;
   float yaw=angles.x, pitch=angles.y, roll=angles.z;
   exposure=1.;
   gloss=0.;
   #ifdef BODY
     float base=1.-smoothstep(845.,1024.,y);
     float shoulder=smoothstep(125.,395.,x);
     float collar=1.-smoothstep(447.,700.,y);
     // Costal expansion goes to zero at the bottom crop. The pendants
     // hang from the clavicles and have a smaller, delayed lateral swing.
     float pendant=(1.-smoothstep(16.,73.,x))*smoothstep(695.,829.,y);
     p.z+=rise*10.*base;
     p.x+=base*(shift+lean*8.+u*.009*rise+collar*yaw*14.+posture.w*pendant);
     p.y+=base*(-rise*(10.5-3.5*shoulder-3.*collar)+lean*u*.014);
     exposure+=rise*.012*base-lean*u*.000038;
   #elif defined(NECK)
     p.y-=rise*6.;p.x+=shift+lean*8.+(1.-smoothstep(368.,575.,y))*yaw*24.;
   #else
     float hair=smoothstep(120.,185.,x)*smoothstep(129.,235.,y);
     float lengthWeight=smoothstep(159.,657.,y)*hair;
     float lag=(u<0.?curls.x:curls.y)-yaw;
     float tip=(u<0.?curls.z:curls.w)-yaw;
     float drift=mix(lag,tip,smoothstep(290.,680.,y));
     float loose=lengthWeight;
     #if defined(LOCK) || defined(TRESS)
       #ifdef TRESS
       loose+=uv.x*.42;
     #else
       loose+=uv.y*.38;
     #endif
     #endif
     float hairYaw=yaw*(1.-.55*loose)+drift*loose*.24;
     vec3 q=p-vec3(774.,379.,0.);
     // Rigid skull rotation about the top of the spine. Hair gradually
     // transfers to a damped secondary joint as it clears the cheek.
     q.xz=turn(q.xz,-hairYaw);
     q.yz=turn(q.yz,-pitch*(1.-.72*lengthWeight));
     q.xy=turn(q.xy,roll*(1.-.72*lengthWeight));
     p=q+vec3(774.+shift+lean*8.,379.-rise*4.6,0.);
     p.x+=loose*(clamp(drift,-.55,.55)*49.+5.5*sin(tick*1.61+y*.011+sign(u)*1.17));
     p.y+=loose*(2.3*sin(tick*1.35+u*.018)+drift*sign(u)*9.);
     // Directional bounce and travelling softbox reflections on the glasses.
     exposure+=clamp(-u/142.,-1.,1.)*yaw*.14-pitch*.092;
     exposure+=hair*.035*sin(y*.035+u*.02+hairYaw*4.)*abs(yaw);
     float lens=length(vec2((abs(rest.x-766.)-93.)/79.,(y-88.)/50.));
     gloss=(1.-smoothstep(.86,1.05,lens))*(.6+.4*cos(y*.04))*exp(-pow(abs((abs(rest.x-766.)-94.+yaw*142.+(y-86.)*.51)/28.),2.))*.075;
   #endif
   #ifdef BACK
     p.z-=320.;
   #endif
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p.x,-p.y,p.z,1.);
 }`

const fragment=common+`
 uniform sampler2D cloth;
 uniform sampler2D cut;
 uniform float wires;
 varying vec2 ribbon;
 const vec2 size=vec2(1536.,1024.);
 vec4 sampleArt(vec2 p){
   return texture2D(cloth,p/size);
 }
 void main(){
   vec2 v=art;
   float d=v.x-774.,a=abs(d);
   float opacity=1.,light=exposure;
   vec4 color;
   #ifdef HEAD
     opacity=texture2D(cut,v/size).r;
     opacity*=1.-smoothstep(349.,407.,v.y);
     color=sampleArt(v);
   #elif defined(BODY)
     opacity=texture2D(cut,v/size).g;
     if(opacity<.002)discard;
     // Continue the neck under the mandible. Shadow follows the chin,
     // including when it lifts or swings past the raised collar.
     color=sampleArt(v);
     float shadowX=(art.x-773.-angles.x*125.)/125.;
     float line=549.+angles.y*108.-55.*shadowX*shadowX;
     float shadow=(1.-smoothstep(line-4.,line+38.,art.y))*(1.-smoothstep(.71,1.15,abs(shadowX)));
     light*=1.-.13*shadow;
   #elif defined(NECK)
     float r=(v.x-776.-angles.x*116.)/126.;
     float y=art.y;
     float contact=552.+angles.y*103.-45.*r*r;
     float shade=(1.-smoothstep(contact-9.,contact+44.,y))*(1.-smoothstep(.58,1.33,abs(r)));
     color=sampleArt(vec2(776.+(v.x-776.)*.84,592.+(v.y-520.)*.16));
     light*=(.975-.256*shade-.14*(1.-smoothstep(420.,552.,y)))*(1.-.21*smoothstep(58.,90.,a));
     opacity=1.-smoothstep(539.,595.,art.y);
   #elif defined(BACK)
     // Where the face uncovers a tiny strip of hair, continue the inner
     // waves behind the neck, stopping well before the lapels.
     float boundary=142.+max(0.,v.y-491.)*1.016;
     float fold=1.-smoothstep(boundary,boundary+30.,a);
     float ribbonX=182.+.34*(a-145.)+.112*(v.y-443.)+sin(v.y*.033+d*.025)*5.;
     vec2 inside=vec2(774.+sign(d)*ribbonX,432.+(v.y-425.)*.57);
     vec4 wave=sampleArt(inside);
     wave.rgb*=.65-.42*(1.-smoothstep(60.,162.,a));
     color=mix(sampleArt(v),wave,fold);
     {
       vec2 train=vec2(v.x,v.y-1.47*max(0.,v.y-644.));
       color=mix(color,sampleArt(train),smoothstep(298.,350.,a));
     }
     opacity=smoothstep(324.,353.,art.y);
   #elif defined(FRINGE)
     float crossSection=abs(ribbon.x-.5)*2.;
     color=sampleArt(v);
     light*=.69+.22*sin(ribbon.x*3.14);
     opacity=(1.-smoothstep(.18,1.,crossSection))*smoothstep(.03,.31,ribbon.y)*(1.-smoothstep(.56,.932,ribbon.y));
   #elif defined(TRESS)
     color=sampleArt(v);
     float l=ribbon.x;
     float sem=sin(ribbon.y*6.283);
     light*=.978+.041*sem+.029*sin(ribbon.y*62.83+.3*sin(l*32.));
     opacity=.42*smoothstep(.07,.46,l)*(1.-smoothstep(.59,.94,l));
   #else
     color=sampleArt(v);
     opacity=smoothstep(0.,.36,ribbon.y)*(1.-smoothstep(.67,1.,ribbon.y));
     opacity*=smoothstep(0.,.28,min(ribbon.x,1.-ribbon.x))*.86;
   #endif
   if(color.a*opacity<.008)discard;
   gl_FragColor=vec4(mix(color.rgb*light+vec3(1.,.935,.914)*gloss,vec3(.43,.39,.38),wires*.58),min(1.,color.a*1.015)*opacity);
 }`

// Build in rest space only once. Shader joints transform positions in 3D,
// texture coordinates stay attached to the surface.
function surface(x0,y0,w,h,step,depth){
 const geo=new T.PlaneGeometry(1,1,Math.ceil(w/step),Math.ceil(h/step))
 const {position,uv}=geo.attributes
 const rest=new T.BufferAttribute(new Float32Array(uv.count*2),2)
 for(let i=0;i<uv.count;i++){
   const x=x0+uv.getX(i)*w,y=y0+(1-uv.getY(i))*h
   position.setXYZ(i,x,y,depth(x,y));rest.setXY(i,x,y)
 }
 geo.setAttribute('rest',rest)
 return geo
}


// Sweep fine, tapered locks along the parting and the waves at the temples.
// Each strand has its own arc and depth. Roots share the skull transform.
function lock(points,width,lift){
 const path=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)))
 const geo=new T.PlaneGeometry(1,1,4,58)
 const {position,uv}=geo.attributes, rest=new T.BufferAttribute(new Float32Array(uv.count*2),2)
 for(let i=0;i<uv.count;i++){
   const t=uv.getY(i),v=uv.getX(i)*2-1, pt=path.getPoint(t), along=path.getTangent(t)
   const fall=Math.sin(Math.PI*t), w=v*width*fall**.6
   const x=pt.x+along.y*w,y=pt.y-along.x*w
   rest.setXY(i,x,y)
   position.setXYZ(i,x+Math.sign(x-774)*lift*fall*t*.6,y,skullDepth(x,y)+fall*lift*(1-.34*v*v))
 }
 geo.setAttribute('rest',rest)
 return geo
}

// Elliptical tubes have volume at the temples even in three-quarter views.
// Longitudinal coordinates follow the centreline, not the display camera.
function tress(nodes,width,side){
 const path=new T.CatmullRomCurve3(nodes.map(p=>new T.Vector3(...p)))
 const g=new T.TubeGeometry(path,54,1,12,false)
 const {position,uv,normal}=g.attributes
 const rest=new T.BufferAttribute(new Float32Array(uv.count*2),2)
 for(let i=0;i<position.count;i++){
   const t=uv.getX(i),center=path.getPointAt(t)
   const w=width*Math.pow(Math.sin(t*Math.PI),.55)
   const x=center.x+w*normal.getX(i),y=center.y+w*normal.getY(i)
   position.setXYZ(i,x,y,center.z+.52*w*normal.getZ(i))

   rest.setXY(i,x+side*7,y-4)
 }
 g.setAttribute('rest',rest)
 return g
}
function temple(side){
 const g=new T.PlaneGeometry(1,1,12,48)
 const {uv,position}=g.attributes
 const rest=new T.BufferAttribute(new Float32Array(uv.count*2),2)
 const path=new T.CatmullRomCurve3([[130,257,151],[143,337,149],[157,386,143],[151,418,137],[141,463,116],[146,502,92],[164,549,55]].map(p=>new T.Vector3(...p)))
 for(let i=0;i<uv.count;i++){
   const t=uv.getY(i),v=uv.getX(i)*2-1,pt=path.getPoint(t)
   const w=33*Math.sin(t*Math.PI)**.6*v
   position.setXYZ(i,774+side*(pt.x+w),pt.y,pt.z-16*v*v)
   rest.setXY(i,774+side*(167+26*t+w*.63),pt.y-41)
 }
 g.setAttribute('rest',rest)
 return g
}

export function rig(canvas,poster){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 const scene=new T.Scene(), camera=new T.OrthographicCamera()
 camera.position.z=1100
 const cloth=new T.Texture(poster)
 cloth.flipY=false;cloth.needsUpdate=true
 const head=headRig(scene,cloth)
 const U={cloth:{value:cloth},cut:{value:coverage()},wires:{value:0},
   angles:{value:new T.Vector3()},posture:{value:new T.Vector4()},curls:{value:new T.Vector4()},tick:{value:0}}
 function mesh(zone,geo){
   const material=new T.ShaderMaterial({
     uniforms:U,defines:{[zone]:1},vertexShader:vertex,fragmentShader:fragment,
     side:T.DoubleSide,transparent:true,depthTest:true,depthWrite:false,forceSinglePass:true
   })
   const obj=new T.Mesh(geo,material)
   obj.name=zone
   obj.renderOrder=scene.children.length
   obj.frustumCulled=false
   scene.add(obj)
 }
 mesh('BACK',surface(248,312,1040,460,6,skullDepth))
 const column=new T.CylinderGeometry(74,100,260,64,14)
 const neckRest=[]
 const coords=column.attributes.position
 for(let i=0;i<coords.count;i++){
   const x=coords.getX(i)+777,y=466-coords.getY(i)
   neckRest.push(x,y)
   coords.setXYZ(i,x,y,coords.getZ(i)-33)
 }
 column.setAttribute('rest',new T.Float32BufferAttribute(neckRest,2))
 mesh('BODY',surface(0,424,1536,600,8,(x,y)=>-9-(x-770)**2*.00065+90*s(550,821,y)))
 mesh('NECK',column)
 mesh('HEAD',surface(262,0,1000,556,4,skullDepth))
 // The two sides have different weights and lengths, like the natural part.
 mesh('FRINGE',temple(1))
 mesh('FRINGE',temple(-1))
 mesh('LOCK',lock([[660,198],[636,283],[624,361],[613,412],[606,456],[598,495]],21,46))
 mesh('LOCK',lock([[881,199],[901,279],[924,364],[934,409],[947,442],[964,499]],23,40))
 mesh('LOCK',lock([[672,161],[609,241],[560,344],[467,406],[448,481],[472,544]],10,23))
 mesh('LOCK',lock([[665,184],[633,274],[585,372],[511,434],[489,509],[510,564]],19,14))
 mesh('LOCK',lock([[656,247],[627,349],[580,412],[542,509],[495,566]],7,24))
 mesh('LOCK',lock([[865,174],[919,253],[979,345],[1044,418],[1051,481],[1022,531]],14,18))
 mesh('LOCK',lock([[868,200],[902,308],[959,388],[1014,455],[1009,523],[1030,559]],12,27))
 mesh('LOCK',lock([[915,193],[960,262],[997,349],[1054,413],[1060,476]],6,23))
 for(const side of [-1,1]){
   const strand=(path,width)=>mesh('TRESS',tress(path.map(([x,y,z])=>[774+x*side,y,z]),width,side))
   strand([[119,196,117],[123,282,123],[137,344,119],[150,396,88],[154,432,64],[143,485,41],[158,513,39]],15)
   strand([[146,229,113],[154,292,120],[148,358,117],[158,402,104],[179,440,89],[189,492,70],[181,535,59]],8.5)
   strand([[119,241,133],[138,330,129],[169,387,114],[200,421,85],[221,470,67],[215,508,59]],2.7)
 }
 const resize=(w,h)=>renderer.setSize(w,h,false)
 function draw(state,view){
   const [x,y,span]=view, half=span/2, across=half*canvas.width/canvas.height
   Object.assign(camera,{left:x-across,right:x+across,top:-y+half,bottom:-y-half,near:1,far:2000})
   camera.updateProjectionMatrix()
   U.angles.value.set(state.yaw,state.pitch,state.roll)
   U.posture.value.set(state.breath,state.sway,state.chest,state.swing)
   U.curls.value.fromArray(state.hair)
   U.tick.value=state.time
   head.pose(state)
   renderer.render(scene,camera)
 }
 function wire(visible){
   U.wires.value=Number(visible)
   head.wire(visible)
 }
 return {resize,draw,wire}
}
