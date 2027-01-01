// A single compositing pass for the photo, between two moving curtains.
// Without WebGL the same images, captions and controls are available in HTML.
import * as T from "./assets/sway/live/vendor/three/three.module.min.js";

const stack = document.querySelector("[data-life-stack]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const canvas = document.createElement("canvas");
canvas.setAttribute("aria-hidden", "true");
const gl = canvas.getContext("webgl2", { alpha: true, depth: false, antialias: false });
if (gl) album();

function album() {
  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true });
  const scene = new T.Scene(), camera = new T.Camera();
  const lights = northernLights(scene);
  const images = [...stack.querySelectorAll("[data-life-card] img")];
  const cache = new Map();
  const target = new T.Vector3();
  const compact = matchMedia("(max-width:880px)");
  let active = images.findIndex(img => img.parentElement.classList.contains("active"));
  let pending = active, direction = 1, start = -Infinity;
  let preview = 0, scrub = 0, phase = 1;
  let width, height, visible = false, frame, last = 0, touched = -Infinity;
  stack.prepend(canvas);

  const u = {
    from: { value: null }, to: { value: null },
    oldCrop: { value: new T.Vector4() }, crop: { value: new T.Vector4() },
    progress: { value: 1 }, direction: { value: 1 }, compact: { value: 0 },
    hand: lights.hand, clock: lights.clock
  };
  const panorama = new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `
      varying vec2 st;
      void main() {
        st = vec2(uv.x,1.-uv.y);
        gl_Position = vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      uniform sampler2D from, to;
      uniform vec4 oldCrop, crop;
      uniform float progress, direction, compact, clock;
      uniform vec3 hand;
      varying vec2 st;
      vec3 samplePhoto(sampler2D img, vec4 frame, vec2 shift) {
        vec2 point = (st+shift)*frame.xy + frame.zw;
        return texture2D(img,vec2(point.x,1.-point.y)).rgb;
      }
      void main() {
        float x=st.x, y=st.y;
        float wave = .032*sin(y*5.8-clock*.57) + .013*sin(12.*y+clock*.76);
        float opening = .478 + wave + .07*(y-.45);
        float opacity = mix(smoothstep(opening-.082,opening+.18,x),1.,compact);
        opacity *= mix(.17 + .83*smoothstep(.43,.62,x),1.,compact);
        if(opacity < .002) discard;
        float shade = smoothstep(.58,.985,y);
        float top = 1.-smoothstep(0.,.18,y);
        float section = mix(.43,0.,compact);
        float sweep = (x-section)/(1.-section);
        float progressX = direction>0. ? 1.-sweep : sweep;
        float edge = mix(-.32,1.32,progress) - progressX + direction*(.13*sin(y*3.6+1.3)+wave);
        vec2 look = clamp(hand.xy,vec2(-1.),vec2(1.))*hand.z*vec2(.012,.011);
        vec3 color = samplePhoto(to,crop,look - vec2(.085*direction*(1.-progress),0.));
        if(progress<1.) {
          vec3 previous = samplePhoto(from,oldCrop,look + vec2(.075*direction*progress,0.));
          float blend = smoothstep(-.17,.17,edge);
          color = mix(previous,color,blend);
          float energy = exp(-abs(edge)*13.) * sin(progress*3.14159);
          color += energy * mix(vec3(.03,.31,.28),vec3(.12,.14,.30),y);
        }
        float daylight = 1. - .9*shade - .16*top;
        color = mix(color*vec3(.97,1.,1.03),vec3(.035,.092,.178),.06);
        color = mix(vec3(.014,.05,.105),color,daylight);
        opacity *= 1.-mix(.72,1.,compact)*shade - .16*top;
        gl_FragColor = vec4(clamp(color,0.,1.),opacity);
      }`
  }));
  panorama.frustumCulled = false;
  panorama.renderOrder = 1;
  scene.add(panorama);

  function texture(index) {
    const image = images[index];
    if (!image.complete || !image.naturalWidth) return null;
    if (!cache.has(index)) {
      const map = new T.Texture(image);
      map.generateMipmaps = false;
      map.minFilter = T.LinearFilter;
      map.needsUpdate = true;
      cache.set(index,map);
    }
    return cache.get(index);
  }
  // Keep the face or subject in the open area, even when a landscape
  // original has to fill a tall phone. Preserve the original aspect ratio.
  function crop(map, out) {
    if (!map) return;
    const image = map.image;
    const [fx,fy] = image.parentElement.style.getPropertyValue("--focal").trim().split(" ").map(n=>parseFloat(n)/100);
    const phone = compact.matches;
    const span = phone ? 1 : .71;
    const ratio = image.naturalWidth/image.naturalHeight;
    const zoom = Number(image.parentElement.dataset.zoom || 1);
    const w = Math.max(span * width,height * ratio) * 1.055 * zoom, h=w/ratio;
    const dx = T.MathUtils.clamp(fx*w-(phone ? .5 : .756)*width, .024*w-(1-span)*width, .976*w-width);
    const dy = T.MathUtils.clamp(fy*h-.36*height, .024*h, .976*h-height);
    out.set(width/w,height/h,dx/w,dy/h);
  }
  function fit() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(2,devicePixelRatio,2048/width,1550/height);
    renderer.setSize(Math.round(width*density), Math.round(height*density), false);
    u.compact.value = compact.matches ? 1 : 0;
    lights.bounds.value.set(...(compact.matches ? [.66,.66,.91] : [1.61,.56,.81]));
    crop(u.from.value,u.oldCrop.value);
    crop(u.to.value,u.crop.value);
    if (!u.to.value) display();
    schedule();
  }
  function display() {
    if (!width || !height) return;
    const next = texture(pending);
    if (!next || preview || u.to.value === next) return;
    const initial = !u.to.value;
    u.from.value = u.to.value || next;
    u.to.value = next;
    u.direction.value = direction;
    crop(u.from.value,u.oldCrop.value);
    crop(next,u.crop.value);
    active = pending;
    phase = initial || still.matches ? 1 : 0;
    start = phase ? -Infinity : performance.now();
    trimTextures();
    schedule();
  }
  function trimTextures() {
    for (const [id,map] of cache) {
      if (map !== u.to.value && map !== u.from.value) {
        map.dispose();
        cache.delete(id);
      }
    }
  }
  function draw(now) {
    frame = 0;
    if (!visible || document.hidden || gl.isContextLost() || !u.to.value) return;
    const dt = Math.min(55,now-last);
    if (now-touched>1300) target.z = 0;
    const elapsed = still.matches ? 10 : Math.min(10,Math.max(0,(now-start)/1000));
    const moving = preview || elapsed<1.4 || u.hand.value.distanceToSquared(target)>.00005;
    if (!moving && !still.matches && dt<31) return schedule();
    last = now;
    u.hand.value.lerp(target,1-Math.exp(-dt*.009));
    if (!still.matches) u.clock.value += dt * .001;
    phase = preview ? scrub : Math.min(1,elapsed/.84);
    lights.gust.value.set(preview ? phase*.84 : elapsed,-u.direction.value);
    u.progress.value = phase*phase*(3-2*phase);
    renderer.render(scene,camera);
    if (!stack.classList.contains("rendered")) stack.classList.add("rendered");
    if (!still.matches) schedule();
  }
  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function follow(event) {
    if (still.matches || !visible) return;
    const box = canvas.getBoundingClientRect(), b = lights.bounds.value;
    target.set((event.clientX-box.left)/width*(b.x+b.y)-b.x,
      ((event.clientY-box.top)/height-.5)*2*b.z,1);
    touched = performance.now();
    schedule();
  }
  document.addEventListener("pointermove",follow,{passive:true});
  document.addEventListener("pointerdown",follow,{passive:true});
  document.documentElement.addEventListener("pointerleave",()=>target.z=0);
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(([entry])=>{
    visible = entry.isIntersecting;
    schedule();
  }).observe(stack);
  // Pulling a photo moves the same light front that completes the turn
  // after release. A cancelled swipe leaves the original picture in place.
  function endPreview(commit) {
    if (!preview) return;
    if (commit) {
      active = pending;
      start = performance.now() - phase*840;
    } else {
      u.to.value = u.from.value;
      u.crop.value.copy(u.oldCrop.value);
      start = -Infinity;
    }
    preview = 0;
    trimTextures();
    schedule();
  }
  stack.addEventListener("photopeek", ({detail:dx})=>{
    if (still.matches || active !== pending) return;
    if (Math.abs(dx)<6) return endPreview(false);
    const sign = Math.sign(dx);
    if (preview !== sign) {
      endPreview(false);
      const next = texture((active+sign+images.length)%images.length);
      if (!next || !u.to.value) return;
      preview = sign;
      u.from.value = u.to.value;
      u.oldCrop.value.copy(u.crop.value);
      u.to.value = next;
      crop(next,u.crop.value);
      u.direction.value = sign;
    }
    scrub = Math.min(.92,.17+Math.abs(dx)/stack.clientWidth*.98);
    schedule();
  });
  stack.addEventListener("photochange",event=>{
    pending = event.detail.index;
    direction = event.detail.direction || 1;
    endPreview(preview === direction && images[pending] === u.to.value?.image);
    display();
  });
  stack.addEventListener("load",display,true);
  stack.addEventListener("error",event=>{
    if (images[pending] === event.target) stack.classList.remove("rendered");
  },true);
  canvas.addEventListener("webglcontextlost",()=>stack.classList.remove("rendered"));
  canvas.addEventListener("webglcontextrestored",schedule);
  document.addEventListener("visibilitychange",schedule);
  still.addEventListener("change",()=>{
    endPreview(false);
    target.set(0,0,0);
    u.hand.value.copy(target);
    start=-Infinity;
    schedule();
  });
  fit();
}

function northernLights(scene) {
  const uniforms = {
    clock: {value: 0}, bounds: {value: new T.Vector3()},
    hand: {value: new T.Vector3()}, gust: {value: new T.Vector2(10,1)}
  };
  const cloth = new T.PlaneGeometry(1, 1, 384, 5);
  for (const front of [false, true]) {
    const sheet = new T.Mesh(cloth, new T.ShaderMaterial({
      uniforms, defines: {NEAR_FOLD: Number(front)}, transparent: true,
      side: T.DoubleSide, depthWrite: false, depthTest: false,
      blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor,
      blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor,
      forceSinglePass: true,
      vertexShader: `
        uniform float clock;
        uniform vec3 bounds, hand;
        uniform vec2 gust;
        varying vec4 strand;
        float bell(float d) { return exp(-d*d); }
        void main() {
          // All distances are relative to the portrait centre, +y down.
          float t = clock;
          float x = mix(-bounds.x-.34, bounds.y+.34, uv.x);
          float breeze = sin(3.2*x - 1.2*t) + .43*sin(6.3*x + .8*t);
          float bend = bell((x-hand.x) * 2.25) * hand.z;
          float pull = clamp(hand.y,-.85,.85)*hand.z;
          float pulse = bell((x-gust.y*(gust.x * 1.9 - 1.12)) * 3.1);
          float fold = .5 + .5*sin(7.*x + .67*t + 2.*breeze);
          float wave = .042 * breeze + .014 * sin(9.*x - .5*t);
          float base, lengthY, power;
          #if NEAR_FOLD == 1
            float rim = smoothstep(.22,.78,abs(x));
            base = .418 - .15*x - .086*sin(4.2*x+.7*t) + wave;
            base -= .39 * smoothstep(.18, .94, x);
            base -= .76 * smoothstep(.22, .79, -x);
            base += .19 * sin(x*2.8 + .64*t) * smoothstep(.55,1.4,-x);
            base += clamp(hand.y-base,-.46,.46)*bend*(.28+.48*rim);
            base -= pulse * (.10 + .11*rim);
            base += .061*pull;
            float nearLimit = .28 - .69*rim;
            base = nearLimit + log(1. + exp(17.*(base-nearLimit)))/17.;
            lengthY = .31 + .22*fold + .62*rim + .17*bend + .28*pulse;
            power = .57 + .46*rim + .48*pulse + .40*bend;
          #else
            base = -.16 - .40*sin(2.92*x+.35*t) + .08*breeze + .055*sin(7.*x-t);
            base += clamp(hand.y-base,-.75,.75)*bend*.66 - pulse*.18 + .16*pull;
            lengthY = .91 + .56*fold + .32*bend;
            power = .64 + .34*bend + .25*pulse;
          #endif
          float ray = (uv.y-.26)*lengthY;
          float y = base - ray;
          float dx = ray * (.22 + .032*breeze + .10*pull);
          float left = smoothstep(-.61,-.36,x);
          float margin = 1. - smoothstep(.0,.22,x+bounds.x);
          // Keep the light low under the copy. Feather the canvas edges.
          float openSky = max(left,.86*margin);
          power *= mix(.095 + .15*bend, 1., openSky);
          power *= 1. - smoothstep(.56,.89,y/bounds.z);
          power *= smoothstep(-1.,-.78,y/bounds.z);
          strand = vec4(x,uv.y-.26,power,fold);
          gl_Position = vec4((x+dx+bounds.x)*2./(bounds.x+bounds.y)-1.,-y/bounds.z,0.,1.);
        }`,
      fragmentShader: `
        uniform float clock;
        varying vec4 strand;
        float hash(float n) { return fract(sin(mod(n,8192.)*.5382)*3127.347); }
        float noise(float n) {
          float f = fract(n);
          return mix(hash(floor(n)),hash(floor(n)+1.),f*f*(3.-2.*f));
        }
        void main() {
          float x = strand.x;
          float h = strand.y;
          float t = clock;
          float p = x + .09*sin(x*3.-t*.61)+.03*sin(7.*x+.87*t);
          float rays = .10 + .71*noise(21.*p+t) + .45*noise(101.*p-.63*t) + .30*noise(242.*p+.39*t);
          float seam = h + .016*sin(21.*x+.5*t) + .008*noise(35.*p);
          float edge = exp(-abs(seam)*61.);
          float silk = exp(-abs(seam)*(seam < 0. ? 20. : 3.85));
          float light = (.19*edge + .63*silk) * rays + .18*exp(-abs(h)*5.);
          float indigo = smoothstep(-.18,.88, .41*sin(4.8*x-.43*t)+.37*strand.w + h*2.);
          vec3 color = mix(vec3(.09,1.,.69),vec3(.45,.39,1.),indigo);
          color += vec3(.04,.18,.26)*edge;
          float fade = smoothstep(-.26,-.14,h) * (1.-smoothstep(.43,.74,h));
          float a = clamp(light*strand.z*fade,0.,1.);
          gl_FragColor = vec4(min(color,vec3(1.))*a,a);
        }`
    }));
    sheet.frustumCulled = false;
    sheet.renderOrder = front ? 3 : 0;
    scene.add(sheet);
  }
  return uniforms;
}
