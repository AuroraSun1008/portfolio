import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

export const printColor=`
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 vec3 printColor(vec3 c){
  // Luminance rolloff, with a softer shoulder on already saturated colours.
  c=max(c,vec3(0.));
  float p=max(c.r,max(c.b,c.g));
  float k=max(0.,p-.66);
  c*=p<.66?1.:(.66+.34*k/(k+.34))/max(p,.0001);
  c=mix(c,vec3(1.),.52*smoothstep(1.6,6.,p));
  // Soft paper white and an open black point, preserving shadow colour.
  vec3 film=pow(c,vec3(1.018,1.023,1.029));
  return mix(film,vec3(luma(film)),.078)+.0021*(1.-film);
 }
`

// Two camera passes. Lighting stays linear until the display transform. The
// cutaway bypasses lens blur entirely so all of the project stations stay sharp.
export async function finish(renderer,scene){
 const loader=new T.TextureLoader()
 const [ao,plan,contacts]=await Promise.all(['studio/floor-ao.png?studio=6','cinema/plan.jpg','studio/contacts.png?studio=11'].map(async(path,i)=>{
  const map=await loader.loadAsync(new URL(path,import.meta.url).href)
  if(i===1)map.colorSpace=T.SRGBColorSpace
  else map.flipY=false
  map.anisotropy=4
  return map
 }))
 const hdr=renderer.extensions.has('EXT_color_buffer_float')
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 const buffer=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:Math.min(renderer.capabilities.maxSamples,innerWidth<680?0:4),type})
 const grade=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type})
 // Keep the same pixel grid during movement. Only MSAA and the number
 // of ambient-occlusion taps change. Both passes share the full-size grade.
 const tracking=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),type})
 let moving=false
 const pass=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const size=new T.Vector2()
 const U=value=>({value})
 const uniforms={
  contacts:U(contacts),supports:U(Array.from({length:10},()=>new T.Vector4())),
  size:U(size),depth:U(buffer.depthTexture),inv:U(new T.Matrix4()),world:U(new T.Matrix4()),
  image:U(buffer.texture),radius:U(1),ground:U(ao),refColor:U(plan),projector:U(new T.Matrix4()),
  refDepth:U(null),transfer:U(0),kind:U(0),samples:U(18),hour:U(0),focus:U(2.8),aperture:U(0)
 }
 const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const common=`
 varying vec2 v;
 uniform sampler2D image,depth;
 uniform vec2 size;
 uniform mat4 inv;
 vec3 at(vec2 coord){
  vec4 p=inv*vec4(coord*2.-1.,texture2D(depth,coord).x*2.-1.,1.);
  return p.xyz/p.w;
 }
${printColor}
 `
 const main=new T.ShaderMaterial({uniforms,vertexShader,depthTest:false,depthWrite:false,
 fragmentShader:common+`
 uniform mat4 world,projector;
 uniform float radius,transfer,hour;
 uniform sampler2D ground,refColor,refDepth,contacts;
 uniform vec4 supports[10];
 float contact(vec3 p){
  float visibility=1.;
  for(int i=0;i<10;i++){
   vec4 item=supports[i];
   vec2 q=(p.xz-item.xz)*item.w;
   float h=abs(p.y-item.y);
   if(h<.005 && max(abs(q.x),abs(q.y))<.49){
    vec2 tile=vec2(mod(float(i),4.),floor(float(i)/4.));
    vec2 coord=(tile+q+.5)/vec2(4.,3.);
    float shadow=textureLod(contacts,coord,0.).r;
    visibility*=mix(shadow,1.,smoothstep(.001,.005,h));
   }
  }
  return visibility;
 }
 uniform int kind,samples;
 vec3 materialDetail(vec3 rgb,vec3 p){
  if(transfer<.001)return rgb;
  vec4 q=projector*vec4(p,1.);
  vec3 uv=.5+.5*q.xyz/max(q.w,.0001);
  float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
  if(edge<=0. || uv.z>1. || uv.z<0.)return rgb;
  vec3 src=texture2D(refColor,uv.xy).rgb;
  float weight=transfer*smoothstep(0.,.025,edge);
  // Only the distant plan uses additional paper grain, depth tested
  // against the reference. Interior and exterior use actual surface maps.
  float diff=abs(texture2D(refDepth,uv.xy).r-uv.z);
  weight*=1.-smoothstep(.0016,.0056,diff);
  vec3 soft=textureLod(refColor,uv.xy,4.).rgb;
  float diffL=length(sqrt(max(rgb,vec3(.0)))-sqrt(src));
  float match=1.-smoothstep(.115,.43,diffL);
  float textureGrain=clamp((luma(src)+.034)/(luma(soft)+.034),.82,1.18);
  float ratio=clamp((luma(soft)+.06)/(luma(rgb)+.06),.73,1.25);
  vec3 tone=rgb*mix(1.,textureGrain,.37)*mix(1.,ratio,.48);
  src=mix(tone,src,match*.63);
  return mix(rgb,src,weight);
 }
 void main(){
  vec4 c=texture2D(image,v);
  vec3 p=at(v),pos=(world*vec4(p,1.)).xyz;
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  if(c.a<.001){gl_FragColor=vec4(0.);return;}
  if(kind==2 && (p.z < -24. || pos.y < -.28 || pos.y>3.1)){
   gl_FragColor=c;return;
  }
  if(p.z> -90.){
   float r=min(90.,radius/max(.01,-p.z)),sum=0.;
   float phase=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec2 d=vec2(cos(phase),sin(phase));
   for(int i=0;i<18;i++){
    if(i>=samples)break;
    float f=(float(i)+.5)/float(samples);
    vec3 delta=at(v+d*(1.4+r*f*f)/size)-p;
    float dist=length(delta);
    float w=max(0.,dot(n,delta)/max(dist,.0001)-.075);
    sum+=w*(1.-smoothstep(.035,.44,dist));
    d=mat2(-.737369,.67549,-.67549,-.737369)*d;
   }
   c.rgb*=exp(-sum*2.79/float(samples));
  }
  if(pos.y<.062 && pos.y>-.016 && p.z>-48.){
   float occ=texture2D(ground,pos.xz/vec2(16.,10.)).r;
   c.rgb*=mix(vec3(.99),vec3(occ),.95);
  }
  c.rgb*=vec3(1.025,1.014,1.009);
  c.rgb=materialDetail(c.rgb,p);
  if(pos.y<1.04 && pos.y>-.01 && p.z>-48.)c.rgb*=contact(pos);
  if(p.z>-52. && hour<1.5 && pos.y<3.1 && (kind!=2 || pos.z>.17+(pos.x-4.65)*.425)){
   // Daylight falls away from the two banks of glass. Evaluate it in
   // metres, so the warmth stays registered while the camera moves.
   vec2 side=pos.xz-vec2(4.65,.17);
   float bay=dot(side,vec2(-.384,.923));
   float along=dot(side,vec2(.923,.384));
   float bedroom=8.84-pos.z+(pos.x-1.6)*.106;
   float east=exp(-.57*max(0.,bay))*smoothstep(-2.8,2.,along);
   float south=exp(-.61*max(0.,bedroom))*(1.-smoothstep(3.38,4.9,pos.x));
   float window=max(east,south);
   float skyLight=.50+.5*(mat3(world)*n).y;
   float opening=window*(.68+.49*skyLight);
   vec3 bounce=mix(vec3(.88,.872,.854),vec3(.95,.947,.96),smoothstep(.22,1.97,pos.y))
       + vec3(.98,.83,.70)*opening;
   float dusk=step(.5,hour);
   if(kind!=0)bounce+=vec3(.067,.048,.04);
   c.rgb*=mix(bounce,vec3(1.)+opening*vec3(.28,.146,.043),dusk);
   c.rgb+=mix(vec3(.003,.002,.001),vec3(.008,.004,.001),dusk)*opening;
  }
  gl_FragColor=c;
 }`})
 // Isolate only the visible silhouette. Read the resolved plan depth so
 // that a foreground wall can occlude the rim, even at grazing angles.
 const mask=new T.WebGLRenderTarget(1,1,{depthBuffer:false,format:T.RedFormat})
 const silhouette=new T.ShaderMaterial({
  depthWrite:false,depthTest:false,side:T.DoubleSide,uniforms:{depth:uniforms.depth,size:uniforms.size},
  vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   uniform sampler2D depth;
   uniform vec2 size;
   void main(){
    if(gl_FragCoord.z>texture2D(depth,gl_FragCoord.xy/size).r+.00014)discard;
    gl_FragColor=vec4(1.);
   }`
 })
 function drawMask(cam,{root,exclude}){
  const layers=cam.layers.mask,previous=scene.overrideMaterial
  mask.setSize(size.x,size.y)
  const meshes=[]
  root.traverse(o=>{
   if(!o.isMesh||o.material===exclude||o.material.isMeshBasicMaterial&&o.material.transparent)return
   meshes.push(o)
   o.layers.enable(1)
  })
  try{
   cam.layers.set(1)
   scene.overrideMaterial=silhouette
   renderer.setRenderTarget(mask);renderer.render(scene,cam)
  }finally{
   scene.overrideMaterial=previous
   cam.layers.mask=layers
   for(const o of meshes)o.layers.disable(1)
  }
 }
 const optics=new T.ShaderMaterial({uniforms:{...uniforms,image:U(grade.texture),streamTime:U(-1),outline:U(mask.texture),glow:U(0),pixel:U(1)},vertexShader,depthTest:false,depthWrite:false,
 fragmentShader:common+`
 uniform float focus,aperture,glow,pixel;
 uniform sampler2D outline;
 uniform float streamTime;
 // Displace horizontal packets within the selected object's depth-tested mask.
 vec3 transmit(vec3 source){
  float t=streamTime;
  float row=floor(v.y*105.);
  float seed=fract(sin(dot(vec2(row,floor(t*22.)),vec2(17.71,53.31)))*3521.);
  float gate=smoothstep(.0,.09,t);
  float burst=smoothstep(.75,.99,seed);
  float dx=(.003+.019*burst+.007*t)*gate;
  vec2 delta=vec2(dx,0.);
  float m=texture2D(outline,v).r;
  float r=texture2D(outline,v+delta).r;
  float b=texture2D(outline,v-delta).r;
  vec3 col=source*(1.-.66*smoothstep(.04,.72,t));
  if(m+r+b<.001)return col;
  vec3 a=printColor(texture2D(image,v+delta).rgb);
  vec3 c=printColor(texture2D(image,v-delta).rgb);
  float scan=exp(-abs(v.y-(1.13-1.46*t))*34.);
  float slits=.5+.5*cos(v.y*size.y*1.37);
  vec3 ink=vec3(a.r,source.g,c.b)+vec3(.06,.75,1.)*(.6*scan+.16*slits+.1*burst);
  ink+=vec3(1.,.04,.21)*abs(r-m)*.64+vec3(.02,.65,1.)*abs(b-m)*.8;
  ink=mix(ink,vec3(.12,.96,1.),burst*.34);
  return mix(col,ink,gate*max(m,max(r,b)*.82));
 }
 vec3 edgeLight(vec3 col){
  float inside=texture2D(outline,v).r;
  vec2 rim=vec2(0.);
  vec2 d=vec2(1.,0.);
  for(int i=0;i<8;i++){
   vec2 stepUV=d*pixel/size;
   rim.x+=texture2D(outline,v+stepUV*1.35).r;
   rim.y+=texture2D(outline,v+stepUV*3.4).r;
   d=mat2(.707107,.707107,-.707107,.707107)*d;
  }
  float line=clamp(rim.x*.25,0.,1.);
  float light=(1.-inside)*(.74*line+.048*rim.y)+inside*.03*(8.-rim.x);
  return mix(col,vec3(1.,.68,.32),light*glow);
 }
 void main(){
  vec4 base=texture2D(image,v);
  if(base.a<.001){gl_FragColor=vec4(0.);return;}
  vec3 col=base.rgb;
  if(aperture>0.){
   // Circle of confusion from object distance. Reject foreground leaks into
   // the subject, and preserve bright bokeh instead of averaging it away.
   float z=-at(v).z;
   // Reacquire the centre depth on every view change. A tap overrides
   // this until the next move. Keep a hard blur limit even at macro scale.
   float subject=focus>0.?focus:clamp(-at(vec2(.5)).z,.48,42.);
   float coc=min(min(4.,size.y*.002),aperture*size.y*abs(1./z-1./subject));
   vec2 d=vec2(.71,.704);
   if(coc>.56){
    vec3 total=col;float weight=1.;
    for(int i=0;i<24;i++){
     vec2 t=v+d*sqrt((float(i)+.5)/24.)*coc/size;
     vec3 s=texture2D(image,t).rgb;
     float dz=-at(t).z;
     float w=mix(.04,1.,smoothstep(.72,1.,dz/z))*(1.+1.15*min(2.,luma(s)));
     total+=s*w;weight+=w;d=mat2(-.737369,.67549,-.67549,-.737369)*d;
    }
    col=mix(col,total/weight,smoothstep(.56,1.72,coc));
   }
   vec3 bloom=vec3(0.);
   for(int i=0;i<12;i++){
    float f=(float(i)+1.)/12.;
    vec3 s=texture2D(image,v+d*size.y*(.002+.026*f*f)/size).rgb;
    bloom+=max(vec3(0.),min(s,vec3(4.))-.83)*(1.-.5*f);
    d=mat2(-.737369,.67549,-.67549,-.737369)*d;
   }
   col+=bloom*.009;
   vec2 q=(v-.5);
   col*=1.-.38*dot(q,q);
  }
  col=printColor(col);
  if(streamTime>=0.)col=transmit(col);
  if(glow>0.)col=edgeLight(col);
  gl_FragColor=vec4(col,base.a);
  #include <colorspace_fragment>
 }`})
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),main);pass.add(quad)
 const planMatrix=new T.Matrix4()
 const target=new T.WebGLRenderTarget(1536,1024,{depthTexture:new T.DepthTexture(1536,1024)})
 function reference(cam){
  planMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(null)
  uniforms.refDepth.value=target.depthTexture
 }
 function present(cam,name,strength=0,focus=0,aperture=0,hour=0,frames,highlight){
  uniforms.supports.value=frames
  uniforms.hour.value=hour
  renderer.getDrawingBufferSize(size)
  const photo=moving&&name!=='building'?tracking:buffer,film=grade
  uniforms.samples.value=moving?7:18
  photo.setSize(size.x,size.y);film.setSize(size.x,size.y)
  uniforms.depth.value=photo.depthTexture
  uniforms.image.value=photo.texture
  optics.uniforms.image.value=film.texture
  uniforms.inv.value.copy(cam.projectionMatrixInverse)
  uniforms.radius.value=.19*size.y*cam.projectionMatrix.elements[5]
  renderer.setRenderTarget(photo);renderer.render(scene,cam)
  optics.uniforms.streamTime.value=highlight?.streamTime??-1
  optics.uniforms.glow.value=highlight?.amount??0
  optics.uniforms.pixel.value=renderer.getPixelRatio()
  if(highlight)drawMask(cam,highlight)
  uniforms.world.value.copy(cam.matrixWorld)
  uniforms.kind.value=name==='plan'?0:name==='loft'?1:2
  uniforms.transfer.value=name==='plan'?strength:0
  if(name==='plan')uniforms.projector.value.multiplyMatrices(planMatrix,cam.matrixWorld)
  uniforms.focus.value=focus
  uniforms.aperture.value=aperture
  quad.material=main;renderer.setRenderTarget(film);renderer.render(pass,screen)
  quad.material=optics;renderer.setRenderTarget(null);renderer.render(pass,screen)
 }
 return {present,reference,motion:value=>{moving=value}}
}
