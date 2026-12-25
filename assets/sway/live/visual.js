import { makeChoreography } from './choreography.js';
import { addFingerLights } from './finger-lights.js';
import { musicMotion } from './rhythm.js';
import { lightUniforms, musicF, musicV, sprayV, grainsF, lensF } from './scenes.js';
import { addShow, setupShow, showUniforms } from './concert.js';
import * as T from './vendor/three/three.module.min.js';
// Positions are evaluated per vertex. Pinch and wrist motion deform the same
// surfaces that shed the particles, so gestures retain a visible point of contact.
const common =
  showUniforms +
  `
uniform float tick,low,mid,high,openness,turn,dpr,hit,scratch,aspect;
uniform vec3 base,shade,beam,trail,spark;
uniform vec4 duet; // pair presence, closure, rotation, wavefront
#define PI 3.14159265
vec2 rotate2(vec2 v,float angle){
 float s=sin(angle),c=cos(angle);return mat2(c,s,-s,c)*v;
}
`;
const pointsF = `
varying vec3 tint;
void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tint*(1.-smoothstep(.05,.5,d)),1.);}
`;
const quadV = `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const quadF =
  common +
  `
varying vec2 st;
float noise(vec2 p){return fract(sin(dot(p,vec2(43.625,35.7)))*5412.86);}
float flare(vec2 p,vec2 center){
 vec2 q=(p-center)*vec2(aspect,1.);
 float r=length(q);
 return .006/(r+.001)*(.87+.38*low)+.95*exp(-r*63.)+
  .65*exp(-abs(q.y)*300.-abs(q.x)*8.)+.3*exp(-abs(q.x)*170.-abs(q.y)*14.);
}
void main(){
 vec2 p=2.*st-1.;
 float t=tick;
 float grain=noise(floor(gl_FragCoord.xy))-.5;
 float line=sin(5.*p.y+1.2*t)*.08;
 float radius=length(p*vec2(aspect,1.));
 vec3 fire=mix(beam,vec3(1.),.44)*flare(p,originL)*lift.x*(1.-fusion);
 fire+=mix(trail,vec3(1.),.38)*flare(p,originR)*lift.y*(1.-fusion);
 fire+=mix(spark,vec3(1.),.73)*flare(p,epicenter)*(.52+.46*low+fusion)*exposure;
 float shine=clamp(max(max(fire.r,fire.g),fire.b),0.,1.);
 if(openness>.982){
   if(duet.y>.003){
     // A moving iris becomes a broad ink wash when the line turns upright.
     // The wave is driven by the track, even while the fader is held.
     vec2 u=rotate2(p*vec2(aspect,1.),-duet.z);
     float echo=sin(13.*u.x+tick*3.1+sin(7.*u.y-tick))*.012;
     float d=length(u*vec2(1.+.035*sin(t),1.))+echo+.022*traceAt(st.x,0.);
     float ripple=.5+.5*cos(16.*d-5.7*t-1.8*low+.7*sin(t*2.));
     float ring=smoothstep(.12,.76,ripple);
     float upright=smoothstep(.46,.94,abs(sin(duet.z)));
     float x=st.x+echo+.025*sin(6.*p.y+2.*t)+.02*traceAt(st.y,0.);
     float edge=1.11-1.30*duet.w*mix(.30,1.,upright);
     float field=upright*smoothstep(edge-.084,edge+.09,x);
     vec3 ink=mix(trail,vec3(1.),.40);
     vec3 print=mix(base*.56,ink*.74,ring);
     float bands=sin(23.*x+t*1.61)+.4*sin(67.*x+2.*t);
     vec3 wash=ink+.026*bands+.046*ripple+.012*grain+.035*low;
     float strength=duet.y*mix(.63+.16*ring,.94,field);
     gl_FragColor=vec4(mix(print,wash,field)+fire,clamp(strength+shine,0.,1.));
     return;
   }
   gl_FragColor=vec4(fire/max(.001,shine),shine);
   return;
 }
 float x=st.x-.018*sin(p.y*4.+t*2.)-.009*low*cos(17.*p.y+4.*t);
 float signal=traceAt(st.y,0.);
 x+=.045*signal*(1.-openness);
 float field=smoothstep(openness*1.26-.1,openness*1.26-.034,x);
 float y=p.y+p.x*.14;
 float z=(p.x+sin(p.y*3.+t)*.055)*aspect;
 float wave=sin(waveCoord(z)*14.+t*3.+sin(p.y*6.-t)*.12);
 vec3 mono=mix(beam,vec3(1.),.24);
 mono+=.021*wave+.045*sin(y*9.-t*2.)*low+.013*grain;
 mono+=.07*(.6+low)*sin(22.*(radius+.032*wave)-5.*t)*exp(-1.3*radius);
 float lineAt=waveLine(p.x,1.,tick,low);
 float dy=abs(p.y-lineAt);
 mono+=.059*exp(-dy*25.)+.074*exp(-dy*200.);
 float gate=(1.-smoothstep(.03,.52,abs(x-(openness*1.26-.068))));
 float cells=length(fract(vec2(x*aspect*18.,st.y*18.)+line)-.5);
 float dots=1.-smoothstep(.025,.15,cells);
 float mixIn=4.*openness*(1.-openness);
 vec3 curtain=base*.15+mono*(dots*.6+.4*pow(.5+.5*cos(800.*x),4.));
 vec3 c=mix(curtain,mono,field);
 float opacity=clamp(max(field,mixIn*gate),0.,1.);
 gl_FragColor=vec4(mix(fire/max(.001,shine),c,opacity),max(shine,opacity));
}
`;
const v3 = (hex) =>
  new T.Vector3(
    ...hex
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16) / 255)
  );

// The measured height is the wave at x=0. Its slope, divided by angular
// speed, supplies the second phase needed to propagate it across the stage.
// Keep the last shape on release and fade its influence instead of snapping.
function followWave(lights, wave, dt) {
  const w = lights.handWave.value;
  const amount = wave?.amount > 0 && Number.isFinite(wave.bend) ? Math.min(1, wave.amount) : 0;
  if (!amount && w.z === 0) return;
  const target = Math.sqrt(amount);
  w.z += (target - w.z) * (1 - Math.exp(-dt * (target > w.z ? 24 : 8)));
  if (!amount) {
    if (w.z < 0.002) w.set(0, 0, 0, 0);
    return;
  }
  const rate = Math.max(0.3, Math.min(3, wave.rate || 1));
  const speed = 2 * Math.PI * rate;
  const direction = wave.direction < 0 ? -1 : 1;
  const bend = Math.max(-1, Math.min(1, wave.bend));
  const k = 1 - Math.exp(-dt * 27);
  const step = (bend - w.x) * k;
  const slope = step / (Math.max(0.001, dt) * speed);
  // Predict the next quarter-phase between camera samples. Correct it with
  // the measured slope, so even a 15 Hz camera gives a continuous curl.
  const predicted = w.y - direction * speed * dt * (w.x + 0.5 * step);
  const measured = direction * Math.max(-1.25, Math.min(1.25, slope));
  w.x += step;
  w.y = measured + (predicted - measured) * Math.exp(-dt * (speed + 2));
  w.w += (3.25 + rate * 1.05 - w.w) * (w.w ? 1 - Math.exp(-dt * 7) : 1);
  lights.undertone.value += dt * speed * direction;
}

export function makeStage(canvas) {
  const scene = new T.Scene(),
    cam = new T.Camera();
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  });
  const U = {};
  const advance = setupShow(U);
  const direct = makeChoreography(matchMedia('(prefers-reduced-motion: reduce)').matches);
  let motion = musicMotion(),
    lastTrack;
  const lastPose = new T.Vector4();
  const buffer = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  for (const key of ['tick', 'low', 'mid', 'high', 'openness', 'turn', 'dpr', 'hit', 'scratch', 'aspect'])
    U[key] = { value: 0 };
  U.duet = { value: new T.Vector4() };
  const keys = ['base', 'shade', 'beam', 'trail', 'spark'];
  keys.forEach((key) => (U[key] = { value: new T.Vector3() }));
  let targets = [],
    timer = 0,
    last = 0,
    L = 0,
    M = 0,
    H = 0,
    opened = 1,
    rotation = 0,
    hit = 0;
  const coarse = matchMedia('(pointer:coarse)').matches;
  // One smaller offscreen bloom pyramid leaves room for camera inference on
  // phones. Text, controls and the camera preview keep their native resolution.
  const pixelBudget = coarse ? 720000 : 1800000;
  const maxDpr = coarse ? 1.35 : 1.6;
  let quality = 1, density = 1, targetDensity = 1;
  let observed = 0, slow = 0, healthy = 0;
  let width = 0, height = 0;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(maxDpr, devicePixelRatio, Math.sqrt(pixelBudget / (w * h))) * quality;
    if (w === width && h === height && U.dpr.value === dpr) return;
    width = w;
    height = h;
    U.dpr.value = dpr;
    U.aspect.value = w / h;
    renderer.setDrawingBufferSize(w, h, dpr);
    buffer.setSize(canvas.width, canvas.height);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  const quad = new T.PlaneGeometry(2, 2);
  let order = 0;
  function add(geo, vs, fs, params = {}, points = false, additive = true) {
    const material = new T.ShaderMaterial({
      uniforms: { ...U, ...params },
      vertexShader: vs,
      fragmentShader: fs,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
    });
    material.forceSinglePass = true;
    const mesh = points ? new T.Points(geo, material) : new T.Mesh(geo, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = ++order;
    scene.add(mesh);
    return mesh;
  }
  const lights = {
    crestFX: { value: new T.Vector2() },
    act: { value: new T.Vector4() },
    touchFX: { value: new T.Vector4() },
    dynamics: { value: new T.Vector4() },
    groove: { value: new T.Vector4() },
    travel: { value: new T.Vector2() },
    drums: { value: new T.Vector2() },
    pose: { value: new T.Vector4() },
    score: { value: new T.Vector3() },
    lastScore: { value: new T.Vector3() },
    articulation: { value: new T.Vector3() },
    handWave: { value: new T.Vector4(0, 0, 0, 0) },
    undertone: { value: 0 },
    bands: { value: new Float32Array(16) },
    dissolve: { value: 1 },
    scalePx: { value: 1 },
  };
  const lit = common + lightUniforms;
  add(quad, quadV, lit + musicF, lights, false, false);
  const amount = coarse ? 48000 : 128000;
  // The same address is used in every form. This makes a cut an actual
  // particle morph, and leaves its fine structure stable on pause and replay.
  const offsets = new Float32Array(amount * 3),
    seeds = new Float32Array(amount * 4);
  let state = 839133;
  const rand = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) + 0.5) / 4294967296;
  for (let i = 0; i < seeds.length; i++) seeds[i] = rand();
  for (let i = 0; i < offsets.length; i += 2) {
    const a = 2 * Math.PI * rand(),
      r = Math.sqrt(-2 * Math.log(rand()));
    offsets[i] = Math.cos(a) * r;
    offsets[i + 1] = Math.sin(a) * r;
  }
  const cloud = new T.BufferGeometry();
  cloud.setAttribute('position', new T.BufferAttribute(offsets, 3));
  cloud.setAttribute('seed', new T.BufferAttribute(seeds, 4));
  add(cloud, lit + musicV, grainsF, lights, true);
  const spray = new T.BufferGeometry();
  spray.setAttribute('position', cloud.getAttribute('position'));
  spray.setAttribute('seed', cloud.getAttribute('seed'));
  spray.setDrawRange(0, coarse ? 7800 : 19200);
  const jets = add(spray, lit + sprayV, grainsF, lights, true);
  const fingerLights = addFingerLights(add, pointsF, coarse);
  const show = addShow(add, U, common, pointsF, advance.layers);
  const output = new T.Scene();
  const lens = add(quad, quadV, lit + lensF, { ...lights, glowMap: { value: buffer.texture } }, false, false);
  const wipe = add(quad, quadV, quadF, {}, false, false);
  output.add(lens, wipe);
  // Prepare every program before the first gesture. All notes share the same
  // shaders and attributes, so raising another finger never compiles a shader.
  if (renderer.compileAsync) {
    renderer.compileAsync(scene, cam).catch(() => {});
    renderer.compileAsync(output, cam).catch(() => {});
  }
  let instant = true;
  return {
    colors(set) {
      targets = set.map(v3);
      if (instant) keys.forEach((k, i) => U[k].value.copy(targets[i]));
      instant = false;
    },
    draw(now, fx, levels, anchors, waveform, beat, track, dry) {
      const elapsed = now - last;
      if (!width) resize();
      if (!width) return;
      const dt = Math.max(0, Math.min(0.05, elapsed / 1000));
      if (!last || elapsed > 400 || elapsed <= 0) {
        // Opening the library or backgrounding the page is not GPU pressure.
        observed = slow = healthy = 0;
      } else {
        observed++;
        if (elapsed > 24) slow++;
        // React in about a second on a struggling phone. Try to recover detail
        // only after sustained headroom, keeping brief stalls out of both paths.
        if (observed >= (coarse ? 24 : 64)) {
          healthy = slow <= observed / 12 ? healthy + 1 : 0;
          if (slow > observed * .5) {
            targetDensity = Math.max(.54, targetDensity * .81);
            if (quality > .75 && canvas.width * canvas.height > (coarse ? 335000 : 410000)) {
              quality *= .86;
              resize();
            }
          } else if (healthy >= 5) {
            healthy = 0;
            if (targetDensity < 1) targetDensity = Math.min(1, targetDensity + .16);
            else if (quality < 1) {
              quality = Math.min(1, quality / .86);
              resize();
            }
          }
          observed = slow = 0;
        }
      }
      density += (targetDensity - density) * (1 - Math.exp(-dt * 7));
      last = now;
      const lambda = 1 - Math.exp(-dt * 16);
      L += (levels.low - L) * lambda;
      M += (levels.mid - M) * lambda;
      H += (levels.high - H) * lambda;
      timer += dt * (0.56 + M * 0.64 + L * 0.28 + fx.scratch * 2.7);
      hit = Math.max(hit * Math.exp(-4 * dt), Math.max(0, fx.open - opened - 0.13) * 1.65);
      opened += (fx.open - opened) * (1 - Math.exp(-dt * 7));
      rotation += (fx.turn * 2 - 1 - rotation) * lambda;
      U.tick.value = timer;
      U.low.value = L;
      U.mid.value = M;
      U.high.value = H;
      U.openness.value = opened;
      U.turn.value = rotation;
      U.hit.value = hit;
      U.scratch.value = fx.scratch;
      const tint = 1 - Math.exp(-dt * 11);
      for (let i = 0; i < keys.length; i++) U[keys[i]].value.lerp(targets[i], tint);
      advance(now, dt, fx.live, anchors, waveform, beat);
      if (track !== lastTrack) {
        const { shape, seed, drive } = track;
        lights.lastScore.value.copy(lights.score.value);
        lights.score.value.set(shape, seed, drive);
        lights.dissolve.value = lastTrack ? 0 : 1;
        lastTrack = track;
        lastPose.copy(lights.pose.value);
        motion = musicMotion(lights.travel.value.x, lights.travel.value.y);
      }
      const music = motion(now, dt, dry, beat, fx.drums, fx.previewScene);
      const view = direct(dt, music, beat, track, fx, anchors);
      lights.crestFX.value.set(view.front,view.push);
      lights.act.value.set(view.from,view.kind,view.progress,view.phase);
      lights.touchFX.value.set(view.fold,view.release,view.tilt,view.spread);
      lights.dynamics.value.set(view.weight,view.rise,view.surge,view.impact);
      followWave(lights, fx.wave, dt);
      const detail = lights.articulation.value;
      let opening = 0, closing = 0, ripple = 0;
      for (let i = 0; i < (fx.traces?.length || 0); i++) {
        const h = fx.traces[i];
        opening = Math.max(opening, h.spread);
        closing = Math.max(closing, -h.spread);
        ripple = Math.max(ripple, Math.abs(h.ripple));
      }
      const ease = (v, goal) => v + (goal - v) * (1 - Math.exp(-dt * (goal > v ? 22 : 7)));
      detail.set(ease(detail.x, opening), ease(detail.y, closing), ease(detail.z, ripple));
      const pair = U.duet.value, dial = fx.duet;
      const close = dial ? 1 - dial.air : .55 * closing;
      const angle = dial?.angle ?? pair.z;
      const diff = angle - pair.z;
      // A line has period pi. Interpolate across vertical without a flip.
      pair.z += .5 * Math.atan2(Math.sin(2*diff), Math.cos(2*diff)) * lambda;
      pair.x = ease(pair.x, dial ? 1 : 0);
      pair.y = ease(pair.y, close);
      pair.w += (close - pair.w) * (1 - Math.exp(-dt * (close > pair.w ? 3.2 : 10)));
      lights.drums.value.set(music.left, music.right);
      lights.dissolve.value = Math.min(1, lights.dissolve.value + dt / 0.96);
      lights.groove.value.set(music.level, music.impact, music.air, music.tone);
      lights.travel.value.set(music.travel, music.spin);
      const k = music.cut * music.cut * (3 - 2 * music.cut);
      lights.pose.value.setScalar(0);
      lights.pose.value.setComponent(music.previous, 1 - k);
      lights.pose.value.setComponent(music.current, k);
      lights.pose.value.lerp(lastPose, Math.max(0, 1 - lights.dissolve.value * 2));
      lights.bands.value = music.bands;
      // A portrait stage concentrates the sculpture into a smaller area.
      // Reduce overdraw in that area instead of clipping the highlights.
      const fit = Math.min(1, U.aspect.value * 0.82);
      const budget = Math.min(amount, 128000 * fit * fit);
      cloud.setDrawRange(0, Math.round(budget * density));
      lights.scalePx.value =
        (Math.min(1.65, Math.max(0.68, height / 815)) * (coarse && fit > 0.78 ? 1.24 : 1)) /
        Math.sqrt(density);
      jets.visible =
        Math.max(
          U.exposure.value,
          U.burst.value.x,
          U.burst.value.y,
          lights.drums.value.x,
          lights.drums.value.y,
          Math.abs(fx.scratch)
        ) > 0.002;
      wipe.visible = U.exposure.value > 0.001 || opened < 0.983 || pair.y > .003;
      fingerLights(now, fx.traces, U.aspect.value, L, H, density);
      show();
      renderer.setRenderTarget(buffer);
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
      renderer.render(output, cam);
      return music;
    },
  };
}
