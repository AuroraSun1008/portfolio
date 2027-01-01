import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

// Interior side of the curtain wall. Reflect only the room; the sky itself
// and the approach from the street already have their own draw calls.
export function windows(scene){
 const amount={value:0},env={value:null}
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{interior:env,strength:amount},
  vertexShader:`
   varying vec3 world,N;
   varying vec2 st;
   void main(){
    st=uv;
    N=normalize(mat3(modelMatrix)*normal);
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`
   uniform samplerCube interior;
   uniform float strength;
   varying vec3 world,N;
   varying vec2 st;
   void main(){
    vec3 v=normalize(cameraPosition-world);
    float u=fract(st.x*10.);
    vec3 n=normalize(N+vec3(.003*sin(6.283185*u),.003*sin(st.y*6.283185),0.));
    vec3 r=reflect(-v,n);
    vec3 reflected=textureCube(interior,r).rgb;
    float fresnel=pow(max(0.,1.-dot(v,n)),3.);
    float edge=1.-smoothstep(.01,.07,min(u,1.-u));
    vec3 pane=reflected*vec3(.88,.9,.94)+vec3(.01,.016,.02);
    gl_FragColor=vec4(pane,(.81+.19*edge)*strength*(1.+1.8*fresnel));
    #include <colorspace_fragment>
   }`
 })
 const glazing=new T.Mesh(new T.PlaneGeometry(11.565,2.91),m)
 glazing.rotation.y=-Math.atan2(4.45,10.7)
 glazing.position.set(10.,1.505,2.395)
 glazing.raycast=()=>{}
 scene.add(glazing)
 glazing.visible=false
 return (on,hour)=>{
  glazing.visible=on
  amount.value=[.056,.095,.174][hour]
  env.value=on?scene.environment:null
 }
}

// A pair of bent-ply outdoor loungers on the terrace. The shell tapers at
// the head and foot with a gently crowned cushion along the centreline.
export function terrace(scene,steel,linen){
 const mat=linen.clone()
 mat.vertexColors=false;mat.color.set(0xf6e5ca);mat.side=T.DoubleSide
 const points=[[0,.085],[.075,.145],[.27,.168],[.53,.105],[.78,.223],[.94,.371],[1,.363]]
 const rail=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x-.5,y,0)))
 const g=new T.PlaneGeometry(1,1,54,30),v=g.attributes.position
 for(let i=0;i<v.count;i++){
  const u=v.getX(i)+.5,t=2*v.getY(i)
  const p=rail.getPoint(u),ease=Math.sqrt(1-Math.max(0,1-8*Math.min(u,1-u))**2)
  const a=t*Math.PI
  const z=Math.sin(a)*.208*(.92+.08*Math.cos(6*u))*ease
  v.setXYZ(i,p.x,p.y+.045*Math.cos(a)*ease,z)
 }
 g.computeVertexNormals()
 for(const x of [8.69,9.83]){
  const group=new T.Group()
  const seat=new T.Mesh(g,mat)
  seat.castShadow=seat.receiveShadow=true;group.add(seat)
  for(const side of [-1,1]){
   const path=new T.CatmullRomCurve3([[-.39,.12],[-.33,.005],[.278,.005],[.38,.31]].map(([x,y])=>new T.Vector3(x,y,side*.135)))
   const leg=new T.Mesh(new T.TubeGeometry(path,38,.012,10),steel)
   leg.castShadow=true;group.add(leg)
  }
  group.rotation.y=-.39;group.position.set(x,0,1.63+(x-8.69)*.39)
  scene.add(group)
 }
}
