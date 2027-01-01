// Render only the street on an independent clock while the main thread
// assembles the furniture. Both contexts use exactly the same camera path.
import * as T from '../assets/sway/live/vendor/three/three.module.min.js'
import {ascent} from './ascent.js?studio=13'
import {printColor} from './finish.js?studio=13'

async function start({canvas,width,height}){
 const sky=fetch(new URL('sky.png',import.meta.url)).then(r=>r.blob())
 const renderer=new T.WebGLRenderer({canvas,antialias:false})
 const scene=new T.Scene(),tower=new T.Group(),cam=new T.PerspectiveCamera()
 scene.add(tower)
 const city=new T.Texture()
 city.colorSpace=T.SRGBColorSpace
 city.wrapS=T.RepeatWrapping
 const approach=ascent(tower,city)
 // The exterior contains no room surfaces until the window approach.
 // Use the same linear lighting and film response without the indoor AO.
 const color=new T.WebGLRenderTarget(width,height,{samples:Math.min(4,renderer.capabilities.maxSamples),
  type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 const output=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,2)
 output.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{frame:{value:color.texture}},
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:printColor+`
   varying vec2 v;
   uniform sampler2D frame;
   void main(){
    gl_FragColor=vec4(printColor(texture2D(frame,v).rgb),1.);
    #include <colorspace_fragment>
   }`
 })))
 function size(w,h){
  renderer.setSize(w,h,false)
  color.setSize(w,h)
  cam.aspect=w/h
 }
 size(width,height)
 self.onmessage=({data})=>size(data.width,data.height)
 city.image=await createImageBitmap(await sky,{imageOrientation:'flipY'})
 city.needsUpdate=true
 let startTime
 function draw(){
  const elapsed=startTime===undefined?0:Math.min(performance.now()-startTime,4550)
  approach(cam,elapsed/8085)
  renderer.setRenderTarget(color);renderer.render(scene,cam)
  renderer.setRenderTarget(null);renderer.render(output,screen)
  if(startTime===undefined){
   startTime=performance.now()
   self.postMessage(performance.timeOrigin+startTime)
  }
  if(elapsed<4550)requestAnimationFrame(draw)
 }
 draw()
}
self.onmessage=e=>start(e.data).catch(()=>self.postMessage(null))
