import * as T from './assets/sway/live/vendor/three/three.module.min.js'
export {T}
export function universe(canvas,camera){
 const scene=new T.Scene()
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false})
 if(!gl)return null
 const renderer=new T.WebGLRenderer({canvas,context:gl})
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
 renderer.setClearColor(0x091939)
 const tex=new T.TextureLoader().load('./assets/voyage/sky.webp')
 const nebula=new T.Mesh(new T.SphereGeometry(390,64,42),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{sky:{value:tex}},
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D sky;varying vec3 dir;
  void main(){
   vec3 d=normalize(dir);
   float az=atan(d.x,-d.z)/6.2831853;
   float ht=asin(d.y)/3.14159265;
   vec2 coord=vec2(az*2.+.5,.5+ht*1.46);
   vec2 uv=1.-abs(mod(coord,2.)-1.);
   vec3 color=texture2D(sky,uv).rgb;
   float edge=smoothstep(.21,.29,abs(az));
   vec3 other=texture2D(sky,vec2(1.-uv.x,1.-uv.y)).rgb;
   color=mix(color,other.bgr*vec3(.7,.82,1.45),edge*.57);
   color=mix(color,vec3(.022,.056,.15),smoothstep(.28,.50,abs(ht)));
   gl_FragColor=vec4(color*.88,1.);
  }`
 }))
 scene.add(nebula)
 const pts=[],seeds=[]
 for(let i=0;i<3800;i++){
  const v=new T.Vector3().randomDirection().multiplyScalar(6+Math.random()**.72*95)
  pts.push(v.x,v.y,v.z);seeds.push(Math.random())
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geometry.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
 const dust=new T.Points(geometry,new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0},ratio:{value:renderer.getPixelRatio()}},
 vertexShader:`uniform float time,ratio;attribute float seed;varying float brightness;void main(){
 vec4 pos=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*pos;
 brightness=.64+.32*sin(time*(.64+seed)+seed*540.);
 gl_PointSize=ratio*(1.3+pow(seed,8.)*5.+18./max(2.,-pos.z));}`,
 fragmentShader:`varying float brightness;void main(){vec2 p=abs(gl_PointCoord-.5)*2.;float f=1.-length(p);gl_FragColor=vec4(1.,.89,.66,brightness*(max(f,0.)+max(0.,1.-min(p.x,p.y)*10.)*max(f,0.)));}`
 }))
 scene.add(dust)
 return {resize(w,h){renderer.setSize(w,h,false)},draw(t){nebula.position.copy(camera.position);dust.material.uniforms.time.value=t;renderer.render(scene,camera)}}
}
