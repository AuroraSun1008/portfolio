import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

// Project the two views onto a continuous radial depth mesh. The centre of
// projection is the eye, so nearby surfaces move faster during a dolly.
const rad=Math.PI/180, clamp=T.MathUtils.clamp
const views=[{file:'lounge',start:-100,span:200},{file:'suite',start:100,span:160}]
const pins={
 plantpal:[0,1216,448],kohler:[1,1440,551],nightshift:[1,496,517],peloton:[1,237,563],
 deafconnect:[0,1376,476],skillswap:[0,1410,414],sway:[0,1617,506],fleura:[0,258,463],
 cafe:[0,452,450],museo:[0,1660,388],parfums:[1,1110,505]
}
function point(side,u,v){
 const {start,span}=views[side],a=(start+u*span)*rad,h=(.5-v)*(side?2.02:2.16)
 const blob=(x,y,w,r)=>Math.exp(-(((u-x)/w)**4+((v-y)/r)**4))
 let depth=side?4.8:4.3
 if(!side){
  depth+=4*blob(.52,.399,.21,.096)
  depth-=1.86*blob(.523,.59,.156,.067)+1.92*blob(.51,.718,.09,.066)+1.24*blob(.34,.79,.069,.086)
  depth-=1.12*blob(.257,.52,.07,.1)+1.3*blob(.918,.63,.079,.125)
 }else depth-=1.5*blob(.16,.64,.09,.1)+1.65*blob(.4,.65,.118,.081)+1.1*blob(.63,.63,.08,.085)
 depth=Math.min(depth,1.55/Math.max(.001,Math.abs(h)))
 return new T.Vector3(Math.sin(a)*depth,h*depth,-Math.cos(a)*depth)
}
export function panorama(renderer){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.03,30)
 const focus={value:3},amount={value:0},light={value:0}
 const loader=new T.TextureLoader()
 const ready=Promise.all(views.map(async({file},side)=>{
  const map=await loader.loadAsync('./apartment/'+file+'.png')
  map.anisotropy=4
  const geo=new T.PlaneGeometry(1,1,260,136),{position,uv}=geo.attributes
  for(let i=0;i<position.count;i++){
   const p=point(side,uv.getX(i),1-uv.getY(i))
   position.setXYZ(i,p.x,p.y,p.z)
  }
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{tex:{value:map},focus,amount,light},
   vertexShader:`
    varying vec2 st;
    varying float depth;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      depth=-eye.z;
      st=uv;
      gl_Position=projectionMatrix*eye;
    }`,
   fragmentShader:`
    uniform sampler2D tex;
    uniform float focus,amount,light;
    varying vec2 st;
    varying float depth;
    void main(){
      float blur=amount*min(1.,abs(1./max(.3,depth)-1./focus)*3.);
      vec3 c=texture2D(tex,st).rgb;
      if(amount>.035){
        vec2 r=vec2(.00115,.0023)*blur;
        for(int i=0;i<8;i++){
          float a=float(i)*.785398;
          c+=texture2D(tex,st+vec2(cos(a),sin(a))*r).rgb;
        }
        c/=9.;
      }
      if(light==1.) c=c*vec3(1.08,.85,.73)+vec3(.04,.01,0.);
      if(light==2.){
        float warm=smoothstep(.66,1.,c.r-c.b*.26);
        c*=mix(vec3(.28,.34,.5),vec3(1.,.77,.53),warm);
      }
      gl_FragColor=vec4(c,1.);
    }`})
  scene.add(new T.Mesh(geo,mat))
 }))
 // Walnut jambs at the two openings hide the edge of each capture.
 for(const a of [-100*rad,100*rad]){
  const jamb=new T.Mesh(new T.BoxGeometry(.165,4,3.85),new T.MeshBasicMaterial({color:0x694632}))
  jamb.position.set(Math.sin(a)*3.25,0,-Math.cos(a)*3.25);jamb.rotation.y=-a;scene.add(jamb)
 }
 const anchors=Object.fromEntries(Object.entries(pins).map(([id,[side,x,y]])=>[id,point(side,x/1774,y/887)]))
 function aim(id){
  const p=anchors[id]
  return p?{a:Math.atan2(p.x,-p.z),p:Math.atan2(p.y,Math.hypot(p.x,p.z))}:{a:.075,p:-.15}
 }
 function render({a,p,zoom},mode){
  camera.aspect=innerWidth/innerHeight
  camera.fov=(camera.aspect<1?68:Math.min(58,95/camera.aspect))-zoom*18
  const tilt=Math.max(.08,.77-camera.fov*rad/2)
  camera.rotation.set(clamp(p,-tilt,tilt),-a,0,'YXZ')
  camera.position.set(Math.sin(a),0,-Math.cos(a)).multiplyScalar(.22*zoom)
  camera.updateProjectionMatrix()
  light.value=mode;amount.value=Math.max(0,zoom)
  focus.value=clamp(3.65+4*p,1.48,5.2)
  renderer.render(scene,camera)
 }
 function project(id){
  const v=anchors[id].clone().project(camera)
  if(v.z>1||v.z<0)return null
  return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
 }
 return {ready,aim,render,project}
}
