import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

// Stable ordering for probes. Moving projects should neither leave shadows
// behind nor carry the occlusion from one location into another.
export function receivers({scene,items,sky,tower,ceiling,base,carpet,ao,shell,clerestory}){
 const omit=new Set([sky,tower,ceiling,base,carpet,clerestory,...items.values()])
 const statics=[],surfaces=[]
 scene.updateMatrixWorld(true)
 for(const root of scene.children)if(!omit.has(root))root.traverseVisible(o=>{
  if(!o.isMesh||o.material===ao||o.material.transparent||o.material.colorWrite===false)return
  const g=o.geometry
  if(!g.attributes.position||!g.attributes.normal)return
  if(!g.boundingBox)g.computeBoundingBox()
  const bounds=g.boundingBox.clone().applyMatrix4(o.matrixWorld)
  if(bounds.max.y<=.052)return
  statics.push(o)
  if(o.material.isMeshStandardMaterial && root!==shell && g.attributes.position.count>90)surfaces.push(o)
 })
 return {statics,surfaces}
}
export async function irradiance(){
 try{
  const res=await fetch(new URL('studio/visibility.bin?studio=6',import.meta.url))
  if(!res.ok)return
  return new Uint8Array(await res.arrayBuffer())
 }catch{return}
}
export function applyIndirect(room,data){
 if(!data)return
 const {surfaces}=receivers(room)
 const bytes=surfaces.reduce((n,o)=>n+o.geometry.attributes.position.count,0)
 if(data.byteLength!==bytes)return
 const seen=new Set(),baked=new Map()
 let start=0
 for(const o of surfaces){
  if(seen.has(o.geometry))o.geometry=o.geometry.clone()
  seen.add(o.geometry)
  const n=o.geometry.attributes.position.count
  o.geometry.setAttribute('shelter',new T.BufferAttribute(data.subarray(start,start+n),1,true))
  start+=n
  const m=o.material
  if(!baked.has(m)){
   const mat=m.clone(),compile=m.onBeforeCompile,key=m.customProgramCacheKey()
   // MeshStandardMaterial.copy() resets custom defines such as USE_UV.
   if(m.defines)mat.defines={...m.defines}
   mat.customProgramCacheKey=()=>key+'-visibility'
   mat.onBeforeCompile=(shader,renderer)=>{
    compile.call(mat,shader,renderer)
    shader.vertexShader='attribute float shelter; varying float vShelter;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvShelter=shelter;')
    shader.fragmentShader='varying float vShelter;\n'+shader.fragmentShader.replace('#include <aomap_fragment>',`
     #include <aomap_fragment>
     float k=smoothstep(.015,1.,vShelter);
     reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(.21,.177,.148),k);
     reflectedLight.indirectSpecular*=1.-.50*k;
    `)
   }
   baked.set(m,mat)
  }
  o.material=baked.get(m)
 }
}
