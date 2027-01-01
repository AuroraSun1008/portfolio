import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {GLTFLoader} from './lib/GLTFLoader.js'
const path=name=>new URL('studio/'+name,import.meta.url).href
export async function studio(){
 const loader=new GLTFLoader(),textures=new T.TextureLoader()
 const stock={},maps={}
 async function model(name){
  const {scene}=await loader.loadAsync(path(name+'/model.gltf'))
  scene.traverse(obj=>{if(obj.isMesh)obj.castShadow=obj.receiveShadow=true})
  stock[name]=scene
 }
 async function finish(name,u,v,color,roughness){
  const [map,normalMap,roughnessMap]=await Promise.all(['Diffuse','nor_gl','Rough'].map(async kind=>{
   const tex=await textures.loadAsync(path(name+'/'+kind+'.jpg'))
   tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(u,v);tex.anisotropy=8
   if(kind==='Diffuse')tex.colorSpace=T.SRGBColorSpace
   return tex
  }))
  maps[name]=new T.MeshStandardMaterial({color,roughness,map,normalMap,roughnessMap})
 }
 await Promise.all([
  ...['dining_chair_02','mid_century_lounge_chair','modern_arm_chair_01','modern_wooden_cabinet','throw_pillows_01'].map(model),
  finish('herringbone_parquet',.21,.21,0xbfa093,.88),
  finish('american_walnut_veneer',1,1,0xd2a385,.93),
  finish('velour_velvet',3,2,0xb27f78,.96),
  finish('rough_linen',3,3,0xfff7ee,1),
  finish('marble_01',.6,.6,0xf4f1f0,.72)
 ])
 function place(scene,name,x,y,z,w,h,d,a,index){
  const obj=(index==null?stock[name]:stock[name].children[index]).clone()
  const group=new T.Group()
  const box=new T.Box3().setFromObject(obj),size=box.getSize(new T.Vector3())
  const mid=box.getCenter(new T.Vector3());mid.y=box.min.y
  obj.position.sub(mid)
  group.add(obj);group.scale.set(w/size.x,h/size.y,d/size.z)
  group.position.set(x,y,z);group.rotation.y=a;scene.add(group)
  return group
 }
 return {maps,place}
}
