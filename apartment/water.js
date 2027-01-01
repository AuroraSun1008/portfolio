import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

// Loft the outer body, rolled porcelain rim and inner bowl in one mesh.
// [height, half width, half length, corner radius], in metres.
function vessel() {
 const profile=[
  [.009,.37,.60,.15],[.036,.37,.60,.15],[.037,.395,.63,.15],
  [.041,.412,.65,.16],[.059,.427,.668,.17],[.095,.437,.68,.18],
  [.19,.458,.701,.18],[.34,.478,.723,.18],[.525,.493,.738,.18],
  [.581,.495,.74,.18],[.593,.49,.735,.175],[.598,.479,.724,.164],
  [.598,.443,.688,.128],[.595,.432,.677,.117],[.584,.428,.673,.113],
  [.54,.423,.668,.108],[.25,.378,.623,.108],[.192,.364,.609,.12],
  [.156,.344,.589,.13],[.137,.319,.564,.14],[.13,.288,.533,.14],
  [.13,.26,.50,.14]
 ]
 const xyz=[],idx=[],steps=16,ring=4*(steps+1)
 for(const [y,w,d,r] of profile) {
  for(let k=0;k<4;k++){
   for(let j=0;j<=steps;j++){
    const a=(k+j/steps)*Math.PI*.5
    xyz.push((k===0||k===3?1:-1)*(w-r)+r*Math.cos(a),y,
             (k<2?1:-1)*(d-r)+r*Math.sin(a))
   }
  }
 }
 const last=(profile.length-1)*ring
 for(let i=0;i<ring;i++){
  const j=(i+1)%ring
  for(let p=0;p<last;p+=ring)
   idx.push(p+i,p+i+ring,p+j,p+j,p+i+ring,p+j+ring)
  if(i>0&&j!==0)idx.push(last,last+j,last+i)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setIndex(idx);geo.computeVertexNormals()
 return geo
}

// A shared height field for displacement, refraction and specular response.
// z is elevation, xy is its analytic gradient.
const waves=`
 vec3 swell(vec2 p, vec2 k, float a, float phase) {
  float f=dot(p,k)+phase;
  return a*vec3(k*cos(f),sin(f));
 }
 vec3 ripple(vec2 p,float t) {
  vec2 center=p+vec2(.0,.563);
  float r=length(center)+.0001;
  return swell(p,vec2(16.,-12.),.0019,2.3*t)
       + swell(p,vec2(11.,29.),.0016,-3.2*t)
       + swell(p,vec2(39.,17.),.00091,-2.7*t)
       + swell(p,vec2(-21.,48.),.00063,3.8*t)
       + vec3(center/r*76.*cos(76.*r-5.*t),sin(76.*r-5.*t))*.00058*exp(-r*2.5);
 }`

export function installWater({scene,bath}) {
 const outer=new T.Mesh(vessel(),new T.MeshPhysicalMaterial({
  color:0xfffaf0,roughness:.21,clearcoat:.66,clearcoatRoughness:.105
 }))
 outer.position.set(bath.position.x,0,bath.position.z)
 outer.castShadow=true;outer.receiveShadow=true
 scene.add(outer)
 // Stretch a regular grid to follow the bowl's fillets. The last millimetre
 // slips behind the ceramic so the waterline has no cracks.
 const surface=new T.PlaneGeometry(.853,1.343,68,106)
 surface.rotateX(-Math.PI/2)
 const points=surface.attributes.position
 for(let i=0;i<points.count;i++){
  const x=points.getX(i),z=points.getZ(i)
  const dx=Math.max(-.315,Math.min(.315,x)),dz=Math.max(-.56,Math.min(.56,z))
  const m=Math.max(1,Math.hypot(x-dx,z-dz)/.1115)
  points.setXYZ(i,dx+(x-dx)/m,0,dz+(z-dz)/m)
 }
 const uniforms={clock:{value:0},tint:{value:new T.Color()},interior:{value:null}}
 const water=new T.ShaderMaterial({
  uniforms,
  vertexShader:`
   uniform float clock;
   varying vec3 world,local;
   ${waves}
   void main(){
    local=position;
    local.y+=ripple(position.xz,clock).z;
    world=(modelMatrix*vec4(local,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   uniform float clock;
   uniform vec3 tint;
   uniform samplerCube interior;
   varying vec3 world,local;
   ${waves}
   // Negative inside the rounded ceramic cross section.
   float wall(vec2 p,float depth){
    vec2 d=abs(p)-vec2(.315,.56)+vec2(depth*.16);
    return length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-.108;
   }
   // Rippling lens cells concentrate small ribbons of light along boundaries.
   float caustic(vec2 uv,float t){
    vec2 p=uv*vec2(10.,11.);
    p+=.23*vec2(sin(p.y*1.9+t*.72),cos(p.x*1.74-t*.51));
    p+=.12*vec2(sin(p.x*1.7-p.y*2.6+t*.81),cos(p.y*2.3+p.x*2.7+t*.73));
    p+=.035*vec2(sin(p.y*6.+t),cos(p.x*6.-t));
    vec2 cell=floor(p),f=fract(p);
    vec2 closest=vec2(5.);
    for(int i=-1;i<=1;i++){
     for(int j=-1;j<=1;j++){
      vec2 b=vec2(float(i),float(j));
      vec2 id=cell+b;
      vec2 phase=mat2(37.1,12.4,21.6,86.7)*id;
      vec2 d=b-f+.5+.39*sin(phase+t*.71);
      float v=dot(d,d);
      closest=vec2(min(v,closest.x),min(max(v,closest.x),closest.y));
     }
    }
    float edge=closest.y-closest.x;
    float focus=.5+.5*sin(p.y*2.65+p.x+t)*cos(p.x*3.85-t*.85);
    float width=.044+.058*focus;
    float blur=fwidth(edge);
    float light=1.-smoothstep(.0,width+blur,edge);
    return light*(.28+focus)*width/(width+.54*blur);
   }
   void main(){
    vec2 p=local.xz;
    float gap=-wall(p,0.);
    vec2 slope=ripple(p,clock).xy;
    slope+=swell(p,vec2(108.,-48.),.00015,4.7*clock).xy;
    slope+=swell(p,vec2(-67.,-133.),.0001,-5.8*clock).xy;
    slope+=normalize(p-clamp(p,-vec2(.315,.56),vec2(.315,.56))+1e-6)
           *(.39*exp(-max(0.,gap)*260.));
    vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 v=normalize(cameraPosition-world);
    vec3 ray=refract(-v,n,.7502);
    vec2 fall=ray.xz/max(.1,-ray.y);
    // Trace the refracted ray to either the sloped wall or the porcelain floor.
    float floorDepth=.41+local.y;
    float hit=floorDepth;
    for(int k=0;k<4;k++){
     float error=max(wall(p+fall*hit,hit),0.);
     hit-=error/(.16+length(fall));
    }
    vec2 q=p+fall*hit;
    float path=hit*length(vec3(fall,1.));
    float bottom=smoothstep(.39,.409,hit);
    float corner=smoothstep(.0,.093,-wall(q,hit));
    vec3 stone=mix(vec3(.47,.49,.47),vec3(.63,.66,.63),corner);
    float sunlight=smoothstep(-.44,.15,q.x-.72*q.y+.12*sin(q.y*4.));
    stone*=.71+.29*sunlight;
    // Pop-up chrome drain, seen underneath the refracting surface.
    vec2 drain=q+vec2(0.,.423);
    float dist=length(drain);
    float aa=max(.001,fwidth(dist));
    vec3 metal=vec3(.21+.23*sin(drain.y*135.))+.42*smoothstep(.026,.032,dist);
    stone*=1.-.55*bottom*(1.-smoothstep(.033,.045,dist));
    stone=mix(stone,metal,bottom*(1.-smoothstep(.032-aa,.032+aa,dist)));
    vec3 absorb=exp(-vec3(.97,.44,.38)*path);
    vec3 under=stone*absorb+vec3(.034,.11,.13)*(1.-absorb);
    float light=caustic(q+fall*.025,clock);
    under+=hit*(.27+.73*sunlight)*(.68*light+.08*caustic(q.yx*1.48,clock*.75))*vec3(1.,1.,.91);
    float shade=length((q-vec2(-.088,-.592))*vec2(2.2,.72));
    under*=.77+.23*smoothstep(.0,.16,shade);
    under*=.65+.35*smoothstep(0.,.04,gap);
    // The cube camera in the lounge supplies shifting room and window glints.
    vec3 r=reflect(-v,n);
    vec3 reflected=textureCube(interior,r).rgb;
    vec2 w=r.xz/max(.015,r.y);
    vec2 edge=abs((w-vec2(-.21,.24))/vec2(.31,.62));
    float pane=1.-smoothstep(.93,1.,max(edge.x,edge.y));
    pane*=smoothstep(.009,.025,abs(w.x+.21))*smoothstep(.01,.026,abs(w.y-.24));
    reflected+=pane*vec3(1.76,1.95,2.08);
    // Narrow linear reflections break into points along the tiny ripples.
    vec2 ceiling=p+2.51*w;
    float strip=abs(ceiling.x+2.93);
    reflected+=vec3(5.,4.55,3.94)*(1.-smoothstep(.025,.105,strip))*
                 (1.-smoothstep(1.35,1.5,abs(ceiling.y)));
    float fresnel=.0204+.9796*pow(1.-clamp(dot(n,v),0.,1.),5.);
    vec3 col=mix(under,reflected,min(fresnel,.86));
    col+=vec3(1.,.89,.75)*.79*pow(max(0.,dot(r,normalize(vec3(-.22,1.,.15)))),325.);
    gl_FragColor=vec4(tint*col,1.);
    #include <colorspace_fragment>
   }`
 })
 bath.material.dispose()
 bath.geometry=surface;bath.material=water
 bath.position.y=.54
 bath.castShadow=false
 // Cube captures temporarily remove scene.environment. Never sample the
 // render target while drawing its own six faces.
 bath.onBeforeRender=()=>{
  uniforms.interior.value=scene.environment?.isCubeTexture?scene.environment:null
 }
 const colors=[new T.Color(1,.99,.96),new T.Color(.93,.64,.43),new T.Color(.32,.315,.31)]
 return (seconds,index=0)=>{
  uniforms.clock.value=seconds
  uniforms.tint.value.copy(colors[index])
 }
}
