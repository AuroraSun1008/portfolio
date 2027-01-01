import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

// The floor datum is the apartment. Only the entrance has a double-height bay.
// This group is part of the exterior so the room probes and plan omit it.
export function lobby(group,city){
 const root=new T.Group()
 root.name='APT. SUN | entrance'
 root.position.y=-43*3.22
 group.add(root)

 const masonry=[],glass=[]
 const brass=0xb9905c,bronze=0x574538,sill=0x403b36,shadow=0x211f20,
       limestone=0xcdbda8,ivory=0xffe7ad,walnut=0x643d26
 const part=(x,y,z,w,h,d,color,angle=0,pitch=0)=>masonry.push([x,y,z,w,h,d,color,angle,pitch])
 const horizontal=(x,y,z,w,d,c)=>part(x,y,z,w,.048,d,c)
 const floor=6.44
 part(0,.028,11,27.9,.056,22,0x77685b)
 part(0,floor-.24,11,27.9,.48,22,bronze)
 part(0,6.24,11,27.9,.24,22.28,limestone)
 part(0,5.93,11,27.9,.1,22.15,shadow)
 horizontal(0,6.055,11,27.9,22.26,brass)
 // Deep reveals in the stone, lit walls and pendant clusters behind glass.
 part(0,3,11,22,6,15,0x573925)
 for(let j=-10;j<=10;j++){
  part(j,2.93,3.435,.984,5.75,.135,j%4===0?0x895630:0x744726)
  if(j%2===0)part(j+.45,2.78,3.35,.04,4.66,.03,ivory)
 }
 for(const side of [-1,1]){
  for(let j=0;j<6;j++){
   const x=side*(5.87+j*1.28)
   const y=3.68+.46*Math.cos(j*2.33)
   part(x,(y+5.96)/2,1.4,.024,5.96-y,.024,bronze)
   part(x,y,1.4,.24,.95,.24,ivory)
   horizontal(x,y+.47,1.4,.32,.32,brass)
  }
  for(let j=0;j<8;j++)part(11.104*side,2.79,4+j*2,.05,4.65,.11,ivory)
 }
 part(0,.53,2.4,5.2,1,.6,0xad8d65)
 horizontal(0,1.05,2.4,5.32,.71,ivory)
 part(0,3,21.93,27.9,6,.14,sill)

 // Local facade x runs along each wall and depth is positive into the lobby.
 function wall(X,Z,angle,bays,pitch){
  const c=Math.cos(angle),s=Math.sin(angle)
  function block(x,y,z,w,h,d,tint){part(X+c*x+s*z,y,Z-s*x+c*z,w,h,d,tint,angle)}
  function pane(x,y,z,w,h){glass.push([X+c*x+s*z,y,Z-s*x+c*z,w,h,1,0xffffff,angle+Math.PI])}
  for(let i=0;i<=bays;i++){
   const x=(i-bays/2)*pitch
   if(angle===0&&i===bays/2)continue
   const a=x+(i===0 ? .42 : i===bays ? -.42 : 0)
   block(a,2.99,.26,.84,5.98,.78,bronze)
   for(let j=0;j<5;j++){
    block(a,.74+j*1.14,-.144,.8,1.124,.106,j%2===0?limestone:0xc9b9a3)
   }
   block(a,.169,-.034,.88,.338,.48,sill)
   for(const side of [-1,1])block(a+side*.384,3.04,-.208,.032,5.38,.044,brass)
   if(angle===0){
    block(a,2.52,-.267,.32,2.72,.145,bronze)
    block(a,2.53,-.352,.148,2.31,.063,ivory)
    for(const y of [1.35,3.7])block(a,y,-.355,.30,.086,.123,brass)
   }
  }
  for(let i=0;i<bays;i++){
   const x=(i+.5-bays/2)*pitch
   if(angle===0&&Math.abs(x)<pitch)continue
   const l=x-pitch/2+(i===0 ? .84 : .42),r=x+pitch/2-(i===bays-1 ? .84 : .42)
   const middle=(l+r)*.5,w=r-l
   block(middle,.235,.195,w,.47,.36,sill)
   block(middle,.46,.136,w,.045,.283,brass)
   block(middle,4.33,.231,w,.12,.18,bronze)
   for(let j=0;j<=3;j++){
    block(l+j*w/3,3.18,.226,.088,5.43,.202,bronze)
    block(l+j*w/3,3.18,.119,.019,5.43,.018,brass)
    if(j<3)pane(l+(j+.5)*w/3,3.16,.245,w/3,5.46)
   }
  }
  if(angle!==0)return
  // Centre doors in a recessed vestibule, with paired metal pull handles.
  const width=pitch-.42
  for(let i=-3;i<=3;i++){
   const x=i*width/3
   block(x,2.97,.64,.081,5.94,.154,bronze)
   block(x,1.56,.55,.036,3.04,.034,brass)
   if(i<3)pane(x+width/6,2.98,.652,width/3,5.89)
  }
  for(const y of [.12,3.06,4.42])block(0,y,.625,2*width,.139,.206,bronze)
  for(const i of [-1,1]){
   block(i*.165,1.33,.423,.048,1.72,.048,brass)
   for(const y of [.53,2.13])block(i*.165,y,.529,.058,.058,.197,brass)
   block(i*width,3,.381,.111,5.91,.84,bronze)
  }
 }
 wall(0,0,0,6,4.65)
 for(const side of [-1,1])wall(13.69*side,11,-side*Math.PI/2,4,5.5)

 // Projecting folded-bronze canopy, raised fascia, coffered soffit.
 part(0,3.544,-1.763,9.94,.55,4.88,shadow)
 part(0,3.67,-4.179,9.93,.741,.127,0x241e19)
 for(const y of [3.29,4.047])horizontal(0,y,-4.176,9.95,.161,brass)
 for(let i=-10;i<=10;i++)part(i*.468,3.263,-1.74,.434,.037,4.72,bronze)
 for(let i=0;i<4;i++)horizontal(0,3.229,-.42-i*1.12,9.84,.05,ivory)
 for(const side of [-1,1]){
  part(side*4.929,3.673,-1.764,.125,.737,4.82,shadow)
  horizontal(side*4.932,4.047,-1.77,.14,4.88,brass)
  // Two suspension straps on each side attach above the transom.
  for(const d of [-.062,.062])part(side*4.19+d,4.814,-1.937,.044,4.173,.044,brass,0,Math.atan2(3.56,2.174))
  part(side*4.19,5.869,-.137,.294,.215,.346,bronze)
 }

 // Opaque details and glazing are batched separately to keep the skyline
 // reflections camera-dependent without hundreds of individual draw calls.
 const vertexShader=`
  varying vec3 P,N,C;
  varying vec2 st;
  varying float h;
  void main(){
   vec4 p=instanceMatrix*vec4(position,1.);
   P=(modelMatrix*p).xyz;
   N=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
   C=instanceColor;
   st=uv;h=p.y;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`
 function batch(parts,geo,fragmentShader,transparent){
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{city:{value:city}},transparent,depthWrite:!transparent})
  const m=new T.InstancedMesh(geo,material,parts.length)
  const transform=new T.Object3D(),tint=new T.Color()
  parts.forEach(([x,y,z,w,h,d,c,angle,pitch=0],i)=>{
   transform.position.set(x,y,z)
   transform.rotation.set(pitch,angle,0,'YXZ')
   transform.scale.set(w,h,d);transform.updateMatrix()
   m.setMatrixAt(i,transform.matrix);m.setColorAt(i,tint.set(c))
  })
  m.raycast=()=>{}
  root.add(m)
 }
 batch(masonry,new T.BoxGeometry(),`
  varying vec3 P,N,C;
  varying float h;
  void main(){
   vec3 light=normalize(vec3(.82,.48,-.3));
   float sun=max(0.,dot(N,light));
   vec3 color=C*(vec3(.47,.51,.56)+sun*vec3(.91,.74,.52));
   color*=.55+.45*smoothstep(0.,1.4,h);
   color*=1.-.45*exp(-abs(h-5.88)*5.);
   if(C.r>.94)color=C*1.54;
   else if(C.r>.53){
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    color*=.975+.05*grain;
   }
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
  }`,false)
 batch(glass,new T.PlaneGeometry(),`
  varying vec3 P,N;
  varying vec2 st;
  uniform sampler2D city;
  void main(){
   vec3 view=normalize(cameraPosition-P);
   vec3 ray=reflect(-view,normalize(N+vec3(.002,.0025,.002)*sin(st.y*6.283)));
   vec3 reflection=texture2D(city,vec2(.39+atan(ray.x,ray.z)/3.14159,.42+.72*ray.y)).rgb;
   float spec=pow(1.-clamp(dot(N,view),0.,1.),3.);
   float edge=smoothstep(.0,.18,min(st.x,1.-st.x));
   vec3 color=reflection*vec3(.42,.56,.66)*(.72+.28*edge)+vec3(.011,.015,.024);
   gl_FragColor=vec4(color,.405+.47*spec);
   #include <colorspace_fragment>
  }`,true)

 const canvas=typeof document==='undefined'?new OffscreenCanvas(1024,128):document.createElement('canvas')
 canvas.width=1024;canvas.height=128
 const g=canvas.getContext('2d')
 g.fillStyle='#fff1c6'
 g.font='600 115px Arial, sans-serif'
 g.textAlign='center';g.textBaseline='middle'
 const text='APT. SUN'
 for(let i=0;i<text.length;i++)g.fillText(text[i],512+(i-3.5)*116,69)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const sign=new T.Mesh(new T.PlaneGeometry(5.64,.705),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 sign.rotation.y=Math.PI;sign.position.set(0,3.658,-4.25)
 sign.raycast=()=>{}
 root.add(sign)
}
