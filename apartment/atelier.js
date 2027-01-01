import {denim} from './atelier-denim.js'
import {cabas} from './atelier-cabas.js'
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {portrait} from './atelier-portrait.js?v=30'
import {necklaces} from './atelier-jewels.js'
import {tailoring,chestZ} from './atelier-tailoring.js?v=30'
export function model({bust=false}={}){
 const root=new T.Group()
 root.name='Aurora Sun'
 const {play,drivers}=portrait(root)
 if(!bust)denim(root)
 cabas(root);tailoring(root);necklaces(root,chestZ)
 return {root,play,drivers}
}
// Long softboxes reflected by the acetate, metals and stone facets.
function lightTent(){
 const w=512,h=256,raw=new Uint8Array(w*h*4)
 for(let i=0;i<w*h;i++){
  const x=i%w/w,y=Math.floor(i/w)/h
  const panel=(x>.59&&x<.653||x>.82&&x<.875||x<.18||x>.96)&&y>.39&&y<.81
  const v=panel||y>.86||Math.abs(y-.35)<.022?255:(y>.55?83:34)
  raw.set([v,v,v,255],i*4)
 }
 const map=new T.DataTexture(raw,w,h)
 map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true
 return map
}
export function atelier(canvas,transparent=false,bust=false){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera()
 const {root,play}=model({bust})
 scene.add(root)
 if(!transparent)scene.background=new T.Color(0xeee9e8)
 scene.environment=lightTent();scene.environmentIntensity=.39
 scene.add(new T.HemisphereLight(0xf4f4ff,0xd2c5d7,.81))
 function lamp(x,y,z,c,power){
  const light=new T.DirectionalLight(c,power)
  light.position.set(x,y,z);scene.add(light);return light
 }
 const key=lamp(-314,372,476,0xfffaf6,1.58)
 lamp(92,74,-155,0xffeee6,2.16)
 lamp(225,55,218,0xe7eeff,.4)
 const small=matchMedia('(max-width: 680px)').matches
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 key.castShadow=true
 key.shadow.radius=7;key.shadow.intensity=.64
 key.shadow.mapSize.setScalar(small?1024:2048)
 key.shadow.bias=-.0001;key.shadow.normalBias=.043
 scene.add(key.target)
 root.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=o.geometry.attributes.position.count>270 && o.parent.name!=='Espresso acetate'
  o.receiveShadow=!o.name.startsWith('Iris.')
  o.material.shadowSide=T.DoubleSide
 })
 const cameraFrame=(y=146,height=48,yaw=0,pitch=0,x=0,z=0)=>{
  const reach=Math.max(24,height*.75)
  key.target.position.set(0,y,0)
  Object.assign(key.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,near:150,far:990})
  key.shadow.camera.updateProjectionMatrix()
  const w=height*canvas.width/canvas.height
  camera.position.set(x+310*Math.sin(yaw)*Math.cos(pitch),y+310*Math.sin(pitch),z+310*Math.cos(yaw)*Math.cos(pitch))
  camera.lookAt(x,y,z);Object.assign(camera,{left:-w/2,right:w/2,top:height/2,bottom:-height/2,near:1,far:650});camera.updateProjectionMatrix()
 }
 const render=()=>renderer.render(scene,camera)
 const resize=(w,h)=>{renderer.setSize(w,h,false)}
 return {root,play,cameraFrame,render,resize,renderer,scene,key}
}

export {studio} from './atelier-motion.js?v=31'
