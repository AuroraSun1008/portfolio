import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

// One batched streetscape in the local axes of the tower. The camera rises
// past the real cornices and rooftop details, while repetitive small details
// in the windows are filtered analytically as the distance changes.
const pavement = -43*3.22
const vertexShader = `
 attribute vec3 finish;
 attribute vec3 tint;
 varying vec3 style,albedo,site,N,worldN,eyeRay;
 varying vec2 bay;
 void main(){
   style=finish;
   albedo=tint;
   site=position;
   N=normal;worldN=mat3(modelMatrix)*normal;
   bay=uv;
   vec4 w=modelMatrix*vec4(position,1.);
   eyeRay=w.xyz-cameraPosition;
   gl_Position=projectionMatrix*viewMatrix*w;
 }`
const fragmentShader = `
 varying vec3 style,albedo,site,N,worldN,eyeRay;
 varying vec2 bay;
 uniform sampler2D city;
 float hash(vec2 p) {
   vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   a+=dot(a,a.yzx+33.33);
   return fract((a.x+a.y)*a.z);
 }
 float seam(float d,float width,float aa){
   return 1.-smoothstep(width-aa,width+aa,abs(d));
 }
 float rect(vec2 p,vec2 r,vec2 aa){
   vec2 k=1.-smoothstep(r-aa,r+aa,abs(p));
   return k.x*k.y;
 }
 float joint(vec2 q,float size){
   vec2 a=abs(fract(q+.5)-.5)/max(vec2(.0001),fwidth(q));
   return 1.-smoothstep(.0,size,min(a.x,a.y));
 }
 vec3 paving(vec3 p,vec3 n){
   vec2 st=p.xz;
   float grit=.5+.45*(hash(floor(st*23.))-.5)+.37*(hash(floor(st*2.93))-.5);
   float dZ=max(fwidth(p.z),.001);
   float dX=max(fwidth(p.x),.001);
   float road=step(p.z,-9.65)*step(-35.6,p.z);
   vec2 tile=(st+vec2(0.,9.56))/vec2(1.55,1.22);
   vec3 walk=vec3(.38,.355,.335)*(.91+.12*hash(floor(tile))-.22*joint(tile,.75));
   walk*=1.-.16*seam(p.z+9.28,.037,dZ);
   walk*=1.-.17*seam(p.z+35.96,.025,dZ);
   walk*=.42+.58*max(0.,n.y);
   vec3 lane=vec3(.112,.117,.128)*(.83+.22*grit+.03*hash(floor(st*8.)));
   float centre=seam(abs(p.z+22.62)-.13,.065,dZ);
   float white=seam(abs(p.z+22.62)-11.7,.075,dZ)
               +seam(abs(abs(p.z+22.62)-5.9)-1.75,.065,dZ)*smoothstep(.48,.52,fract(p.x*.127));
   float crosswalk=seam(p.x+19.6,1.65,dX)*seam(fract(st.y*.89)-.5,.25,dZ);
   lane=mix(lane,vec3(.73,.74,.71),clamp(white+crosswalk,0.,1.)*(.54+.33*grit));
   lane=mix(lane,vec3(.85,.55,.117),centre*(.68+.25*grit));
   lane*=.61+.39*smoothstep(.0,.38,min(-p.z-9.65,p.z+35.6));
   vec2 drain=st-vec2(6.,-28.);
   lane*=1.-.68*seam(length(drain),.41,dZ)*(.72+.28*joint(drain*13.,.57));
   vec3 col=mix(walk,lane,road);
   col*=.96+.075*grit;
   // Along the base of the tower the stone is shaded by the canopy.
   col*=.54+.46*smoothstep(.0,2.6,length(max(vec2(abs(p.x)-13.94,-p.z),0.)));
   float sunlight=smoothstep(-.55,.55,p.x+p.z*.85+6.);
   sunlight*=1.-smoothstep(7.4,7.8,p.x+p.z*1.47);
   return col*mix(vec3(.50,.57,.72),vec3(1.28,1.07,.82),sunlight);
 }
 void main(){
   vec3 n=normalize(N),v=normalize(eyeRay),p=site;
   float distanceToEye=length(eyeRay);
   float sun=dot(n,normalize(vec3(.83,.65,-.51)));
   float light=smoothstep(-.05,.68,sun);
   float shadow=1.-.85*smoothstep(-.42,.42,16.-p.y-.47*p.x);
   shadow*=1.-.88*smoothstep(-.54,.54,47.-p.y-.61*p.x)*smoothstep(-.85,.85,p.x+.59*p.y-42.);
   // A narrow band of projected shade on the neighbours behind the tower.
   shadow*=1.-.67*smoothstep(.0,6.,p.z)*smoothstep(-1.,1.,13.98-abs(p.x+1.5*p.z))*smoothstep(0.,6.,152.-p.y-1.1*p.z);
   vec3 lit=vec3(.28,.355,.478)*(.84+.28*n.y)+vec3(1.57,1.09,.51)*sun*light*shadow;
   lit*=.67+.33*smoothstep(.0,12.,p.y);
   vec3 col=albedo*lit;
   float type=style.z;
   if(type<-1.5){col=vec3(1.3,.78,.39);}else if(type<-.5){
     col=paving(p,n);
   }else if(type>.5){
     bool glass=type>1.5&&type<2.5;
     bool brown=type>2.5&&type<3.5;
     bool base=type>3.5;
     vec2 grid=bay*style.xy;
     vec2 cell=floor(grid),q=fract(grid)-.5;
     vec2 aa=max(.52*fwidth(grid),vec2(.0001));
     float unit=hash(cell+style.xy*.47+N.xz*82.);
     float rise=smoothstep(-.5,.08,q.y);
     float grouped=step(1.,mod(cell.x,3.));
     vec2 opening=glass?vec2(.48,.392):base?vec2(.442,.432):brown?vec2(.265,.331):vec2(.307,.343);
     if(glass)opening.x-=.025*(1.-grouped);
     vec2 offset=q-vec2(0.,glass?.044:.004);
     float surround=rect(offset,opening+vec2(.044,.037),aa);
     float glassMask=rect(offset,opening,aa);
     float pane=rect(offset,opening-vec2(.024,.022),aa);
     vec2 u=offset/opening;
     float grit=hash(floor(p.xy*13.+p.zz*17.));
     if(glass){
       col*=.76+.15*unit+.16*rise;
       col*=1.-.56*seam(q.y+.398,.014,aa.y);
     }else{
       vec2 block=grid*(brown?vec2(10.,33.):base?vec2(3.,6.):vec2(2.,5.));
       block.x+=.5*mod(floor(block.y),2.);
       float cut=joint(block,.70)*(1.-smoothstep(.27,.9,max(aa.x,aa.y)*(brown?18.:3.)));
       col*=1.+.125*(hash(floor(block))-.5)+.055*(grit-.5)-.27*cut;
     }
     // Sills, the dark inner reveal and reflected cross street have separate depths.
     col*=1.-.43*surround*(.45+.55*rise);
     col*=1.-.35*rect(offset+vec2(.026,.064),opening+vec2(.055,.017),aa);
     vec3 ray=reflect(v,normalize(worldN));
     vec2 skyUV=vec2(.33+atan(ray.x,ray.z)/3.14159265,max(.08,.39+.58*ray.y));
     vec2 bend=.0022*sin(5.*q)+.003*(unit-.5);
     vec3 reflection=textureGrad(city,skyUV+bend,dFdx(skyUV),dFdy(skyUV)).rgb;
     float fresnel=pow(max(.0,1.-abs(dot(v,normalize(worldN)))),2.8);
     vec3 room=mix(vec3(.023,.025,.03),vec3(.117,.094,.062),smoothstep(.21,.83,unit));
     if(unit>.967)room=vec3(.59,.298,.091);
     if(base)room*=.78;
     room*=.43+.58*rise;
     float blind=smoothstep(.6,.66,unit)*smoothstep(.1,.18,u.y+sin(unit*194.)*.63);
     room+=vec3(.14,.132,.11)*blind*(.76+.24*cos(u.x*26.));
     room*=1.-.40*smoothstep(.54,1.,u.y);
     vec3 window=room+reflection*(glass?vec3(.43,.56,.69):vec3(.225,.28,.36))*(.33+fresnel+.42*unit);
     window*=mix(.63,1.,smoothstep(-.25,.47,ray.y));
     // Recessed lintel shadow, crossbar and thin vertical glazing bar.
     window*=1.-.56*smoothstep(.54,1.,u.y);
     window*=1.-.44*smoothstep(.65,1.,u.x);
     float bar=seam(u.y-(glass?.58:base?.4:-.02),.038,aa.y/opening.y);
     if(!brown)bar=max(bar,seam(u.x,.032,aa.x/opening.x));
     window=mix(window,lit*vec3(.046,.048,.055),bar*.82);
     col=mix(col,lit*vec3(.051,.044,.040),glassMask);
     col=mix(col,window,pane);
     if(!glass&&!base){
       float ledge=rect(offset+vec2(.0,opening.y+.03),vec2(opening.x+.059,.031),aa);
       col=mix(col,lit*(brown?vec3(.35,.285,.213):albedo)*1.38,ledge);
     }
     col*=1.-.50*exp(-max(0.,(1.-bay.y)*style.y*6.));
   }
   float fog=1.-exp(-.00221*max(0.,distanceToEye-27.));
   fog*=.55+.65*smoothstep(26.,150.,distanceToEye);
   gl_FragColor=vec4(mix(col,vec3(.65,.724,.807),fog),1.);
   #include <colorspace_fragment>
 }`

export function streetscape(group,city){
 const pos=[],normal=[],uv=[],tint=[],finish=[],indices=[]
 function face(a,b,c,d,color,type=0,nx=1,ny=1){
   const first=pos.length/3
   const n=new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(d,a)).normalize()
   const rgb=new T.Color(color)
   for(const p of [a,b,c,d]){
     pos.push(p.x,p.y,p.z)
     normal.push(n.x,n.y,n.z)
     tint.push(rgb.r,rgb.g,rgb.b)
     finish.push(nx,ny,type)
   }
   uv.push(0,0,1,0,1,1,0,1)
   indices.push(first,first+1,first+2,first,first+2,first+3)
 }
 function box(x,y,z,w,h,d,c,type=0,floors=1,pitch=2.6){
   const X=w/2,Z=d/2,V=(u,v,s)=>new T.Vector3(x+u,y+v,z+s)
   const bottom=[V(X,0,-Z),V(-X,0,-Z),V(-X,0,Z),V(X,0,Z)]
   const top=bottom.map(p=>p.clone().setY(y+h))
   for(let i=0;i<4;i++){
     const j=(i+1)%4
     face(bottom[i],bottom[j],top[j],top[i],c,type,Math.max(1,Math.round((i%2?d:w)/pitch)),floors)
   }
   face(top[0],top[1],top[2],top[3],c,type<0?-1:0)
   face(...bottom.reverse(),c)
 }
 const zinc=0x6a6b65, charcoal=0x413c36
 function streetLight(x){
   const steel=0x42484b, z=-8.83
   box(x,0,z,.42,.22,.42,steel)
   box(x,.22,z,.284,.91,.284,steel)
   box(x,1.12,z,.32,.17,.32,steel)
   box(x,1.29,z,.157,6.14,.157,steel)
   box(x,7.34,z,.217,.14,.217,steel)
   const path=new T.CatmullRomCurve3([[x,7.38,z],[x,8.1,z-.26],[x,8.57,z-1.24],[x,8.7,z-3.64]].map(p=>new T.Vector3(...p)))
   const ring=(k,i)=>{
     const t=k/10,a=i*Math.PI/4,r=.073-.039*t
     const tangent=path.getTangent(t),p=path.getPoint(t)
     return p.add(new T.Vector3(Math.cos(a)*r,-Math.sin(a)*tangent.z*r,Math.sin(a)*tangent.y*r))
   }
   for(let k=0;k<10;k++)for(let i=0;i<8;i++)face(ring(k,i),ring(k,i+1),ring(k+1,i+1),ring(k+1,i),steel)
   box(x,8.56,z-3.87,.43,.17,.99,steel)
   box(x,8.51,z-4.03,.335,.09,.62,0xe0dac3)
 }
 function tank(x,y,z){
   const point=(i,h,r)=>new T.Vector3(x+r*Math.cos(i*Math.PI/10),y+h,z+r*Math.sin(i*Math.PI/10))
   for(let i=0;i<20;i++){
     face(point(i+1,1.8,1.96),point(i,1.8,1.96),point(i,5.78,1.96),point(i+1,5.78,1.96),i%3?0x886953:0x856850)
     face(point(i+1,5.75,2.17),point(i,5.75,2.17),point(i,7.18,.08),point(i+1,7.18,.08),zinc)
     for(const h of [1.8,3.04,4.39,5.59])
       face(point(i+1,h,1.99),point(i,h,1.99),point(i,h+.069,1.99),point(i+1,h+.069,1.99),charcoal)
   }
   for(const i of [-1,1])for(const j of [-1,1])box(x+i*1.1,y,z+j*1.1,.19,1.92,.19,charcoal)
   box(x,y+1.65,z,3.56,.22,3.56,charcoal)
 }
 // Type 1 limestone, 2 metal and glass, 3 fired brick. Setbacks give each
 // mass an individual silhouette as it drops below the rising horizon.
 function building(x,z,w,d,tiers,c,type,pitch){
   let y=5.4
   const frame=type===3?0xb59e86:type===2?0x626568:0xc3b4a1
   const course=type===3?3.29:type===2?3.83:3.62
   box(x,0,z,w,y,d,frame,4,1,3.4)
   box(x,y-.27,z,w+.81,.3,d+.81,frame)
   box(x,y-.5,z,w+.45,.23,d+.45,charcoal)
   box(x,0,z,w+.24,.49,d+.24,zinc)
   if(z<25){
     const bays=Math.round(w/3.4)
     for(let i=0;i<=bays;i++){
       const at=x-w/2+w*i/bays
       box(at,0,z-d/2,.42,4.9,.66,frame)
       box(at,0,z-d/2,.62,1.23,.85,zinc)
       if(i===bays)continue
       const trim=type===3?0x283d3b:0x423832
       const centre=at+w/(2*bays)
       box(centre,3.33,z-d/2-.53,w/bays-.31,.132,1.17,trim)
       box(centre,3.16,z-d/2-1.06,w/bays-.31,.22,.124,trim)
       box(centre,3.27,z-d/2-.7,w/bays-.53,.04,.035,0xf8dbbd,-2)
     }
   }
   for(const floors of tiers){
     const h=course*floors
     box(x,y,z,w,h,d,c,type,floors,pitch)
     const n=Math.round(w/pitch)
     if(type!==3){
       const rib=type===1?.27:.105
       for(let k=0;k<=n;k++){
         const accent=k%3===0||k===n
         box(x-w/2+w*k/n,y,z-d/2-.062,rib*(accent?1.74:.77),h,accent?.32:.148,accent?frame:c)
       }
     }
     if(type!==2){
       for(let k=2;k<floors;k+=5)box(x,y+course*k-.16,z,w+.33,.19,d+.33,frame)
     }
     y+=h
     box(x,y-.61,z,w+.26,.28,d+.26,frame)
     box(x,y-.35,z,w+.6,.22,d+.6,charcoal)
     box(x,y-.16,z,w+.84,.32,d+.84,frame)
     box(x,y+.14,z,w,.48,d,c)
     box(x,y+.61,z,w+.1,.082,d+.1,zinc)
     w*=.775;d*=.81
   }
   box(x-.15*w,y,z,w*.56,3.2,d*.45,frame)
   box(x-.15*w,y+3.16,z,w*.56+.32,.21,d*.45+.32,zinc)
   for(let i=0;i<8;i++)box(x-.14*w,y+1.53+i*.168,z-d*.225,w*.36,.111,.074,charcoal)
   if(type===3)tank(x+.25*w,y+.68,z-.24*d)
   else{
     box(x,y+3.26,z,.155,7,.155,zinc)
     box(x,y+9.85,z,.07,3.2,.07,zinc)
     box(x+.23*w,y+.67,z-.21*d,2.5,1.22,2.1,zinc)
   }
 }
 box(0,-.37,4,698,.17,274,0xffffff,-1)
 box(0,-.23,42.7,698,.23,104.7,0xffffff,-1)
 box(0,-.23,-78.8,698,.23,86.4,0xffffff,-1)
 box(0,-.18,-9.64,698,.184,.19,0x9e978f)
 box(0,-.18,-35.61,698,.184,.19,0x9e978f)
 for(const x of [-63,-22.85,22.3,60])streetLight(x)
 building(31,12.2,21.4,26,[11,3],0xb29172,3,2.67)
 building(-36,11.5,26.6,25,[9,4,2],0xc5b9a5,1,2.94)
 building(59.8,19,25,35,[16,4],0x52616d,2,1.78)
 building(-64,14,27,29,[7,2],0x916b58,3,2.44)
 building(-93,17,24,25,[21,4,3],0xc2b297,1,2.64)
 building(-124,12,27,25,[10,3],0x906c57,3,2.72)
 building(-157,16,29,25,[18,6,2],0x47545e,2,1.64)
 building(25,52,24,25,[14,3,2],0xcab89b,1,2.86)
 building(-48,53,23,35,[24,6,2],0x57646b,2,1.66)
 building(-19,63,24.4,27,[18,4],0xc3b3a3,1,2.54)
 building(88,33,23,46,[8,3],0xa68062,3,2.44)
 building(53,67,24,27,[28,6],0x93836e,1,3.21)
 building(95,96,31,41,[33,4],0x59646c,2,1.52)
 building(-94,92,38,34,[24,5,2],0x857a70,1,2.65)
 // Carry the canyon beyond the vanishing point on wide cinema displays.
 building(-193,17,33,34,[9,4],0x987b68,3,2.72)
 building(-228,14,31,28,[18,4,2],0xb4ab95,1,2.52)
 building(-268,22,40,43,[24,5],0x545963,2,2.4)
 building(-308,10,29,21,[16,5,3],0xcabbac,1,2.95)
 building(-348,-22,31,58,[14,4],0xa28367,3,2.73)
 const geometry=new T.BufferGeometry()
 for(const [name,values] of Object.entries({position:pos,normal,uv,tint,finish}))geometry.setAttribute(name,new T.Float32BufferAttribute(values,name==='uv'?2:3))
 geometry.setIndex(indices)
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{city:{value:city}}})
 const mesh=new T.Mesh(geometry,material)
 mesh.position.y=pavement
 mesh.name='Manhattan • street and adjoining lots'
 mesh.raycast=()=>{}
 group.add(mesh)
}
