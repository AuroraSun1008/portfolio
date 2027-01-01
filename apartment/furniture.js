import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
// Only the indexed, uncompressed meshes produced by tools/upholstery.mjs.
export async function furniture(){
 const meshes={}
 await Promise.all(['serpentine'].map(async name=>{
  const res=await fetch(new URL('./models/'+name+'.glb',import.meta.url))
  if(!res.ok)throw Error(name)
  const data=await res.arrayBuffer(),size=new DataView(data).getUint32(12,true)
  const {bufferViews,accessors}=JSON.parse(new TextDecoder().decode(new Uint8Array(data,20,size)))
  const mesh=new T.BufferGeometry()
  accessors.forEach(({bufferView,count},i)=>{
   const {byteOffset,byteLength}=bufferViews[bufferView]
   const array=new (i===4?Uint32Array:Float32Array)(data,28+size+byteOffset,byteLength/4)
   const attr=new T.BufferAttribute(array,array.length/count)
   if(i===4)mesh.setIndex(attr)
   else mesh.setAttribute(['position','normal','uv','color'][i],attr)
  })
  meshes[name]=mesh
 }))
 return meshes
}
const rounded=new Map()
export function bevel(w,h,d,r){
 const key=[w,h,d,r].join()
 if(rounded.has(key))return rounded.get(key)
 const g=new T.BoxGeometry(w,h,d,7,7,7),{position:p,normal:n}=g.attributes
 const half=new T.Vector3(w,h,d).multiplyScalar(.5).addScalar(-r)
 for(let i=0;i<p.count;i++){
  const v=new T.Vector3().fromBufferAttribute(p,i),center=v.clone().set(Math.sign(v.x),Math.sign(v.y),Math.sign(v.z)).multiply(half)
  v.divide(new T.Vector3(w,h,d)).multiplyScalar(2)
  for(const k of ['x','y','z'])v[k]-=Math.sign(v[k])/7
  v.normalize();n.setXYZ(i,v.x,v.y,v.z)
  v.multiplyScalar(r).add(center);p.setXYZ(i,v.x,v.y,v.z)
  const face=Math.floor(i/64),sign=face%2?-1:1
  const u=face<2?-sign*v.z/d:face<4?v.x/w:sign*v.x/w
  g.attributes.uv.setXY(i,.5+u,.5+(face>=2&&face<4?-sign*v.z/d:v.y/h))
 }
 rounded.set(key,g);return g
}
