// The photographed outline supplies the cutouts. Sample it once, then let
// the GPU move the folded surface, the filaments and the suspended dust.
import * as T from './assets/sway/live/vendor/three/three.module.min.js';

const canvas = document.querySelector('.pp-light');
const stage = document.querySelector('.pp-stage');
const leaf = stage.querySelector('.pp-scan img');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const gl = canvas.getContext('webgl2',{alpha:true, antialias:false});
if (gl) leaf.decode().then(start).catch(() => canvas.hidden=true);

function start(){
  const renderer = new T.WebGLRenderer({canvas,context:gl,alpha:true});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(44,1,.1,4000);
  const model = new T.Group();
  scene.add(model);
  const clock = {value:0}, expansion={value:0}, pixel={value:1};
  let seed=29;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const map = document.createElement('canvas');
  const w=map.width=390, h=map.height=Math.round(w*leaf.naturalHeight/leaf.naturalWidth);
  const ctx=map.getContext('2d');
  ctx.drawImage(leaf,0,0,w,h);
  const pixels=ctx.getImageData(0,0,w,h).data;
  const positions=[], light=[];
  function dot(x,y,z,energy,size,kind){
    positions.push(x,y,z);
    light.push(energy,size,kind);
  }
  for(let y=1;y<h-1;y++) for(let x=1;x<w-1;x++){
    const p=4*(w*y+x);
    if(pixels[p+3]<100) continue;
    const edge=Math.min(pixels[p-1],pixels[p+7],pixels[p-w*4+3],pixels[p+w*4+3])<110;
    const l=pixels[p+1]/255;
    const ridge=Math.abs(pixels[p-3]-pixels[p+5])/200+Math.abs(pixels[p-w*4+1]-pixels[p+w*4+1])/200;
    if(!edge && random()>.32+l*.36)continue;
    const u=(x+random())/w-.5,v=.5-(y+random())/h;
    const fold=u-.54*v+.09;
    const depth=.105*Math.cos(fold*6)+.018*Math.sin(v*32+fold*8)+l*.045;
    dot(u,v*h/w,depth,edge?1.55:.07+l*l*.99+ridge*.7,edge?2.7:1+random()*1.55,0);
    if(edge)dot(u,v*h/w,depth,.086,15,0);
  }
  // Twisted filaments sweep through the stem towards the viewer.
  for(let j=0;j<14;j++){
    const phase=random()*6.28, offset=random()*.13;
    for(let i=0;i<1800;i++){
      const t=i/1800;
      const a=phase+t*6;
      const x=-.447-t*2.8+Math.sin(a)*t*.25;
      const y=-.48-.31*Math.sin(t*5.4)+(.04+offset)*Math.sin(a)*Math.sin(t*5);
      dot(x,y,-.04+Math.cos(a)*.23*t, (.19+.76*Math.pow(Math.cos(t*11+phase),8))*(1-t),2.1,1);
    }
  }
  for(let j=0;j<8;j++){
    const a=j*.81;
    for(let i=0;i<1300;i++){
      const t=i/1300*6.28;
      dot(Math.sin(t)*(.74+.03*Math.sin(a)),Math.cos(t)*(.21+.04*Math.sin(a))+.32*Math.sin(t),
        .62*Math.cos(t),(.125+.55*Math.pow(Math.cos(t*3+a),12)),1.95,1);
    }
  }
  // Droplets drift at distinct depths, with rim highlights facing the overhead light.
  for(let i=0;i<42;i++){
    dot(random()*3.9-2.5,random()*2-1,random()*.9-.45,.8,7+random()**3*38,3);
  }
  for(let i=0;i<1750;i++){
    dot(random()*5-3.3,random()*3-1.5,random()*1.9-1,.12+random()*.68,random()**6*4+1.5,2);
  }
  // Keep the flight path and the sampled vascular network in leaf space.
  const rib=v=>.83*v-.045+.025*Math.cos(v*7);
  function filament(v,offset,energy){
    const u=rib(v)+offset;
    const ix=Math.floor((u+.5)*w), iy=Math.floor((.5-v)*h);
    if(iy<0||iy>=h||ix<0||ix>=w||pixels[(iy*w+ix)*4+3]<100)return;
    const fold=u-.54*v+.09;
    dot(u,v*h/w,.105*Math.cos(fold*6)+.018*Math.sin(v*32+fold*8)+.03,energy,2.6,0);
  }
  for(let i=0;i<1450;i++)filament(i/1600-.46,0,1.12);
  for(let side of [-1,1])for(let j=0;j<9;j++)for(let i=0;i<420;i++){
    const f=i/420;
    filament(-.27+j*.078+f*(.12-.12*side)+f*f*.035,side*f*.39,.72*(1-f));
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('signal',new T.Float32BufferAttribute(light,3));
  const material = new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{clock,expansion,pixel},
    vertexShader:`
      attribute vec3 signal;
      uniform float clock, expansion, pixel;
      varying vec3 tint; varying float kind;
      void main(){
        kind=signal.z; vec3 p=position;
        float wave=sin(clock*.7+p.y*5.+p.x*3.);
        float bright=signal.x;
        if(signal.z<.5){
          p.z+=.026*wave;
          bright*=.85+.45*pow(max(0.,sin(p.y*10.-clock*1.2+p.x*4.)),8.);
          float twist=expansion*(3.+p.z*7.);
          p.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*p.xy;
          p*=1.-.93*expansion;
        }else if(signal.z<1.5){
          p.y+=wave*.018;
          bright*=.65+1.75*pow(max(0.,sin(p.x*9.+clock*1.5+p.z*6.)),10.);
        }else{
          p.y+=sin(clock*.21+p.x*5.)*.07;
          bright*=.62+.38*wave;
        }
        tint=mix(vec3(.18,.49,1.),vec3(.35,1.,.9),smoothstep(-.5,.5,p.x+p.y))*bright;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=max(1.,pixel*signal.y*clamp(900./-mv.z,.55,2.2));
      }`,
    fragmentShader:`
      varying vec3 tint; varying float kind;
      void main(){
        vec2 coord=2.*gl_PointCoord-1.;
        if(kind>2.5){
          float r=length(coord);
          if(r>1.)discard;
          float top=1.-smoothstep(.03,.26,length(coord-vec2(-.32,-.65)));
          float rim=pow(r,7.)*(1.-smoothstep(.88,1.,r));
          gl_FragColor=vec4(.5*tint+vec3(.43,.52,.57),top+rim*(.65-.48*coord.y)+.04);
          return;
        }
        float strength=max(0.,1.-dot(coord,coord));
        gl_FragColor=vec4(tint,strength*strength);
      }`
  });
  const field=new T.Points(geometry,material);
  field.frustumCulled=false;
  model.add(field);
  let cx,cy,scale,frame=0,last=0,visible=false,x=0,y=0,angle=0,pitch=0;
  const landing=document.documentElement.dataset.passage==='land';
  const startTime=performance.now();
  const scan=stage.querySelector(".pp-scan");
  function measure(){
    const area=canvas.getBoundingClientRect(),box=stage.getBoundingClientRect();
    if(!area.width || !area.height)return;
    const ratio=Math.min(1.65,devicePixelRatio,Math.sqrt(2100000/(area.width*area.height)));
    renderer.setPixelRatio(ratio);
    renderer.setSize(area.width,area.height,false);
    camera.aspect=area.width/area.height;
    camera.position.z=area.height/(2*Math.tan(22*Math.PI/180));
    camera.updateProjectionMatrix();
    cx=box.left+box.width/2-area.left-area.width/2;
    cy=area.top+area.height/2-box.top-box.height/2+24;
    scale=Math.min(box.width*1.03,(box.height-73)*w/h);
    pixel.value=ratio*Math.max(.7,scale/510)*camera.position.z/900;
    draw();
  }
  const main=stage.closest('main'), target=new T.Vector3();
  addEventListener('scroll',draw,{passive:true});
  function draw(){if(visible&&!frame&&!document.hidden)frame=requestAnimationFrame(render)}
  function render(now){
    frame=0;
    if(main.trailDepth>=1)return;
    const dt=Math.min(.06,(now-last)/1000);
    last=now;
    const still=reduced.matches;
    const t=still?0:(now-startTime)*.001;
    const entry=landing&&!still ? 1-T.MathUtils.smoothstep(t,.16,1.45):0;
    const ease=still?1:1-Math.exp(-dt*7);
    angle+=((still?0:x*.28)-angle)*ease;
    pitch+=((still?0:y*.13)-pitch)*ease;
    clock.value=t;
    const depth=still?0:main.trailDepth||0;
    expansion.value+=((scan.hidden&&depth<.05?1:0)-expansion.value)*(still?1:1-Math.exp(-dt*6));
    expansion.value=Math.max(entry,expansion.value);
    const lock=T.MathUtils.smoothstep(depth,0,.72);
    const v=-.27+.49*depth;
    model.rotation.set((pitch+.045*Math.sin(t*.7))*(1-lock),(angle+.14*Math.sin(t*.44))*(1-lock),-.07+entry*.9-1.24*lock);
    model.scale.setScalar(scale*(1+.72*depth));
    target.set(rib(v),v*h/w,.12).applyEuler(model.rotation).multiplyScalar(lock*model.scale.x);
    model.position.set(cx*(1-entry)*(1-lock),cy*(1-entry)*(1-lock),camera.position.z*depth*.78).sub(target);
    renderer.render(scene,camera);
    stage.classList.add('pp-lit');
    if(!still)draw();
  }
  document.addEventListener('pointermove',e=>{
    if(!visible||e.pointerType==='touch')return;
    x=e.clientX/innerWidth*2-1;y=e.clientY/innerHeight*2-1;
  },{passive:true});
  stage.addEventListener('click',draw);
  canvas.addEventListener('webglcontextlost',()=>{
    visible=false;
    stage.classList.remove('pp-lit');
  });
  canvas.addEventListener('webglcontextrestored',()=>{visible=true;draw()});
  reduced.addEventListener('change',draw);
  document.addEventListener('visibilitychange',draw);
  new ResizeObserver(measure).observe(canvas);
  new IntersectionObserver(([item])=>{visible=item.isIntersecting;draw()}).observe(canvas);
  measure();
}
