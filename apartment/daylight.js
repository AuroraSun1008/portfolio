import * as T from '../assets/sway/live/vendor/three/three.module.min.js'

// A finite solar disk. Estimate the blocker distance in the light frustum,
// then widen the filter where a high window frame casts onto a distant floor.
// Receiver plane gradients keep long, grazing shadows clear of acne.
export function penumbra(){
 const key='shadowmap_pars_fragment'
 const src=T.ShaderChunk[key]
 const start=src.indexOf('vec2 texelSize',src.indexOf('float getShadow('))
 const end=src.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )',start)
 if(start<0||end<0||src.includes('solarPenumbra'))return
 T.ShaderChunk[key]=src.slice(0,start)+`
   vec2 dx=dFdx(shadowCoord.xy),dy=dFdy(shadowCoord.xy);
   float det=dx.x*dy.y-dx.y*dy.x;
   vec2 dz=vec2(dFdx(shadowCoord.z),dFdy(shadowCoord.z));
   vec2 gradient=abs(det)<1e-12?vec2(0.):clamp(vec2(dy.y*dz.x-dx.y*dz.y,dx.x*dz.y-dy.x*dz.x)/det,vec2(-1.),vec2(1.));
   vec2 tap=vec2(.866,.5);
   float blockers=0.,separation=0.;
   for(int i=0;i<9;i++){
    vec2 offset=tap*((float(i)+.25)/9.)*.0032;
    float gap=shadowCoord.z+dot(offset,gradient)-unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+offset));
    if(gap>.00019){blockers+=1.;separation+=gap;}
    tap=mat2(-.737369,.67549,-.67549,-.737369)*tap;
   }
   float solarPenumbra=clamp(.041*separation/max(1.,blockers),1.24/shadowMapSize.x,.0035);
   float theta=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   tap=vec2(cos(theta),sin(theta));shadow=0.;
   for(int i=0;i<22;i++){
    vec2 offset=solarPenumbra*tap*sqrt((float(i)+.35)/22.);
    float threshold=shadowCoord.z+dot(gradient,offset)-.000048;
    shadow+=texture2DCompare(shadowMap,shadowCoord.xy+offset,threshold);
    tap=mat2(-.737369,.67549,-.67549,-.737369)*tap;
   }
   shadow/=22.;
 `+src.slice(end)
}
