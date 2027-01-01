import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

// Keep the stock PBR lighting, shadow, depth and probe passes. Only the response
// of specific materials changes. Each distinct shader must have its own key.
function finish(m,id,edit){
 m.onBeforeCompile=edit
 m.customProgramCacheKey=()=>'apt-surface-'+id
}
function after(shader,chunk,body){
 const include='#include <'+chunk+'>'
 shader.fragmentShader=shader.fragmentShader.replace(include,include+'\n'+body)
}
function upholstery(sofa){
 const m=sofa.material
 m.color.set(0xb86f53)
 m.normalScale.set(1.55,1.5)
 m.roughness=.81
 m.specularIntensity=.32
 m.sheenColor.set(0xf78861)
 m.sheenRoughness=.54
 // Ease the fabric at stitch lines. V runs around the cross section, U along
 // the sofa. Small creases gather at the seam and flatten out on the crown.
 const g=sofa.geometry,{position,normal,uv,color}=g.attributes
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i),v=uv.getY(i)
  const seam=(.5+.5*Math.cos(v*Math.PI*48))**2
  const tension=Math.sin(179*u+4*Math.sin(32*u)+24*v)*Math.sin(44*u-11*v)
  const drape=.0025*Math.sin(48*u+5*Math.cos(24*v))+.0019*Math.sin(69*v-32*u)
  const r=(drape+(.0015+.005*seam)*tension)*Math.min(1,10*u,10*(1-u))
  // Soft contact falloff below the throw cushions.
  const distance=Math.min(Math.hypot(position.getX(i)-8.49,position.getZ(i)-3.05),
                          Math.hypot(position.getX(i)-10.46,position.getZ(i)-3.77))
  const occlusion=1-.57*Math.exp(-distance*distance*11-13*(position.getY(i)-.49)**2)
  const shade=color.getX(i)*occlusion
  color.setXYZ(i,shade,shade,shade)
  position.setXYZ(i,position.getX(i)+r*normal.getX(i),position.getY(i)+r*normal.getY(i),position.getZ(i)+r*normal.getZ(i))
 }
 color.needsUpdate=position.needsUpdate=true
 g.computeVertexNormals()
 finish(m,'velour',shader=>{
  // The stock normal map supersedes the bump map. Reuse the latter as the
  // direction-dependent nap signal instead of introducing another texture.
  after(shader,'lights_physical_fragment',`
   float pile = texture2D(bumpMap,vBumpMapUv).r;
   float brushing = texture2D(bumpMap,vBumpMapUv*vec2(.093,.039)).r;
   float tilt = dot(tbn[1],normalize(vViewPosition));
   float exposed = smoothstep(.36,.97,vColor.r);
   float nap = clamp(.90+.70*(pile-.48)+.37*(brushing-.48),.45,1.55);
   material.diffuseColor *= nap * (.62+.38*exposed) * (.95+.16*tilt);
   material.sheenColor *= nap * (.13+.87*exposed) * (.79+.55*tilt);
   material.specularColor *= .34+.66*exposed;
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   // Fine forward-scattering pile catches light along the rolls, even when
   // a channel faces away from the viewer.
   #if NUM_DIR_LIGHTS > 0
    float rim = pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.45);
    float up = smoothstep(-.5,.86,dot(normal,directionalLights[0].direction));
    outgoingLight += directionalLights[0].color * vec3(.204,.056,.026)
      * (.06+up) * rim * nap * exposed;
   #endif
   #include <opaque_fragment>
  `)
 })
}
function timber(m){
 m.normalScale.setScalar(1.2)
 m.roughness=.78
 finish(m,'walnut',shader=>{
  // Vary the veneer cut for each board, particularly the narrow staves of
  // the curved screen. All three maps use the same offset and orientation.
  shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vec2 slice=mat2(2.794,.378,.438,1.916)*modelMatrix[3].xz;
   vec2 board=uv*vec2(.54,1.07)+fract(slice);
   vMapUv=board;vRoughnessMapUv=board;vNormalMapUv=board;
  `)
  after(shader,'map_fragment',`
   diffuseColor.rgb *= clamp(.62+3.45*diffuseColor.r,.67,1.28);
  `)
 })
}
function brushed(m,grain){
 m.color.set(0xeee8df)
 m.metalness=.95
 m.roughness=.167
 if(!grain)return
 m.defines={...m.defines,USE_UV:''}
 finish(m,'steel',shader=>{
  shader.uniforms.grain={value:grain}
  shader.fragmentShader='uniform sampler2D grain;\n'+shader.fragmentShader
  after(shader,'roughnessmap_fragment',`
   float polish=texture2D(grain,vUv*vec2(.048,1.67)).r;
   roughnessFactor=clamp(roughnessFactor+.14*(polish-.43),.12,.25);
   diffuseColor.rgb *= .93+.14*polish;
  `)
 })
}
function tabletop(obj,sky){
 // Keep the original footprint and top height. A plane with a rolled edge
 // supports coherent reflections across the table, even when viewed low.
 const profile=[[0,-1],[.979,-1],[.993,-.94],[1,-.75],[1,.75],[.993,.94],[.979,1],[0,1]]
 obj.geometry=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),100)
 const m=obj.material.clone()
 obj.material=m
 m.color.set(0x788783)
 m.roughness=.075
 m.specularIntensity=.48
 if(!sky?.map)return
 finish(m,'table',shader=>{
  shader.uniforms.cityMap=sky.userData.skyline
  shader.uniforms.cityColor={value:sky.color}
  shader.uniforms.cityRepeat={value:sky.map.repeat}
  shader.uniforms.cityOffset={value:sky.map.offset}
  shader.fragmentShader=`
   uniform sampler2D cityMap;
   uniform vec3 cityColor;
   uniform vec2 cityRepeat,cityOffset;
  `+shader.fragmentShader
  // Intersect the reflected ray with the actual diagonal window wall, then
  // sample the same cylindrical panorama as the scene beyond the mullions.
  after(shader,'normal_fragment_maps',`
   vec3 incident=inverseTransformDirection(-normalize(vViewPosition),viewMatrix);
   vec3 hit=cameraPosition+incident*length(vViewPosition);
   vec3 ray=reflect(incident,inverseTransformDirection(normal,viewMatrix));
   vec2 edge=vec2(10.70,4.45);
   vec2 inward=normalize(vec2(-edge.y,edge.x));
   vec2 relative=hit.xz-vec2(4.65,.17);
   float along=dot(relative,inward)/max(-dot(ray.xz,inward),.0001);
   vec2 pane=vec2(dot(relative+along*ray.xz,edge)/dot(edge,edge),hit.y+along*ray.y);
   vec2 frame=min(pane,vec2(1.,2.91)-pane);
   float bar=abs(fract(pane.x*10.+.5)-.5);
   float windowLight=smoothstep(0.,.008,frame.x)*smoothstep(.1,.15,frame.y)
       *smoothstep(.012,.037,bar)*smoothstep(.01,.04,abs(pane.y-2.48));
   vec2 uvCity=vec2(atan(ray.x,ray.z)/6.2831853,
        .5+.5*tanh(.710*ray.y/max(length(ray.xz),.01)));
   vec3 viewColor=texture2D(cityMap,uvCity*cityRepeat+cityOffset).rgb*cityColor;
   float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   outgoingLight=mix(outgoingLight,viewColor*windowLight+vec3(.013),
                     (.50+.36*fresnel)*smoothstep(.08,.22,ray.y));
   diffuseColor.a=.56+.35*fresnel;
   #include <opaque_fragment>
  `)
 })
}
export function refineSurfaces(scene){
 const seen=new Set()
 let sofa,sky,glass,stone,counter,steel
 scene.traverse(obj=>{
  if(!obj.isMesh)return
  const m=obj.material
  if(m.isMeshBasicMaterial && m.side===T.BackSide && m.map)sky=m
  if(!m.isMeshStandardMaterial||seen.has(m))return
  seen.add(m)
  const path=m.map?.image?.src||''
  if(path.includes('/velour_velvet/'))sofa=obj
  else if(path.includes('/american_walnut_veneer/'))timber(m)
  else if(path.includes('/herringbone_parquet/')){
   m.normalScale.setScalar(1.11)
   // The map encodes near-mirror values around .10. Restore a satin finish.
   finish(m,'parquet',shader=>after(shader,'roughnessmap_fragment',`
    roughnessFactor=.205+1.12*roughnessFactor;
    diffuseColor.rgb *= clamp(.73+1.72*diffuseColor.r,.69,1.27);
   `))
  }else if(path.includes('/marble_01/'))stone=m
  else if(m.map?.isCanvasTexture && m.map.image.width===512 && m.map.image.height===512 && !m.bumpMap)counter=m
  else if(m.map?.isCanvasTexture && m.bumpMap && m.map.image.width===1024){
   finish(m,'wool',shader=>after(shader,'map_fragment',`
    float nap=texture2D(bumpMap,vBumpMapUv*.28).r;
    diffuseColor.rgb *= .84+nap*.57;
   `))
  }else if(m.name==='mid_century_lounge_chair' || m.name==='dining_chair_02'){
   // The chairs' packed ARM maps include untouched occlusion in red.
   m.aoMap=m.roughnessMap
   m.aoMapIntensity=.68
   m.roughness=.89
   m.map.anisotropy=4
  }else if(m.name==='modern_wooden_cabinet'){
   m.aoMap=m.roughnessMap;m.aoMapIntensity=.57
  }else if(m.metalness>.9&&!m.map&&m.color.getHex()===0xc8c5c0)steel=m
  else if(m.transparent && m.color.getHex()===0x779398)glass=obj
 })
 // High-gloss cobalt lacquer on both halves of the small stool.
 const lacquer=new T.MeshPhysicalMaterial({color:0x103aa5,roughness:.3,clearcoat:.86,clearcoatRoughness:.16})
 for(const obj of scene.children){
  if(obj.isMesh && obj.material?.color?.getHex()===0x123dbb)obj.material=lacquer
 }
 if(sofa)upholstery(sofa)
 if(steel)brushed(steel,sofa?.material.bumpMap)
 if(glass)tabletop(glass,sky)
 if(stone&&counter){
  counter.map=stone.map;counter.normalMap=stone.normalMap
  counter.roughnessMap=stone.roughnessMap;counter.roughness=.57
  finish(counter,'stone',shader=>after(shader,'map_fragment',`
   diffuseColor.rgb *= vec3(1.88,2.25,3.46);
  `))
 }
}
