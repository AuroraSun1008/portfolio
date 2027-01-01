import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {RGBELoader} from './lib/RGBELoader.js'

// HDR reflection locations are rendered from this apartment by Cycles.
// Convolution for rough metals and polished stone happens once on the GPU.
export async function loadProbes(renderer){
 if(!renderer.extensions.has('EXT_color_buffer_float'))return
 const loader=new RGBELoader()
 try{
  const maps=await Promise.all(['west','east','salon'].map(zone=>
    loader.loadAsync(new URL('./studio/'+zone+'.hdr?studio=6',import.meta.url).href)))
  const gen=new T.PMREMGenerator(renderer)
  const env=maps.map(hdr=>{
   const rt=gen.fromEquirectangular(hdr)
   hdr.dispose()
   return rt.texture
  })
  gen.dispose()
  return env
 }catch(e){
  console.warn('Falling back to the live room probe',e)
 }
}

export function reflectDaylight(scene,maps){
 if(!maps)return ()=>{}
 const finishes=new Map(),variants=new Map()
 const center=new T.Vector3()
 scene.updateMatrixWorld(true)
 scene.traverse(o=>{
  let m=o.material
  if(!o.isMesh||!m.isMeshStandardMaterial)return
  if(m.metalness<.2 && m.roughness>.42 && !(m.clearcoat>.3))return
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  o.geometry.boundingBox.getCenter(center).applyMatrix4(o.matrixWorld)
  if(center.y>3 || center.y<0 || center.x>15 || center.z<.08)return
  const area=center.x<4.12 && center.z>4.65 ? 0 : center.x<7.1 ? 1 : 2
  // Shared chrome fittings can occur in three different rooms. Keep one
  // finish per material per reflection capture, including custom shaders.
  if(!variants.has(m))variants.set(m,new Map())
  const zones=variants.get(m)
  if(!zones.has(area)){
   const local=zones.size ? m.clone() : m
   if(local!==m){
    local.defines={...m.defines}
    local.onBeforeCompile=m.onBeforeCompile
    local.customProgramCacheKey=m.customProgramCacheKey
   }
   zones.set(area,local)
   finishes.set(local,{area,strength:local.envMapIntensity})
  }
  o.material=zones.get(area)
 })
 let enabled=false
 return (hour)=>{
  const on=hour===0
  if(enabled===on)return
  enabled=on
  for(const [m,{area,strength}] of finishes){
   m.envMap=on?maps[area]:null
   m.envMapIntensity=on?strength*(m.metalness>.24 ? 1.24 : .61):strength
   m.needsUpdate=true
  }
 }
}
