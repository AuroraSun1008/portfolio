// One small particle field for each hand. The WebGL and low-power renderers
// sample the same moving curves. Camera coordinates are already mirrored.
import * as T from './vendor/three/three.module.min.js';

const tau = Math.PI * 2;
const clamp = x => Math.min(1, Math.max(0, x));
const part = x => x - Math.floor(x);
const mix = (a, b, t) => a + (b - a) * t;
const rnd = i => part(Math.sin(i * 43.57 + 1.23) * 41237.712);
const approach = (value, target, dt) => {
  const next = mix(value, target, 1 - Math.exp(-dt * (target > value ? 36 : 4.8)));
  return next < 0.005 ? 0 : next;
};

// Both hands can share one immutable seed bank. Group by effect so a single
// finger does not have to visit all the spread and gather particles too.
function seedsFor(count) {
  const jets = [], spiral = [], braid = [];
  for (let i = 0; i < count; i++) {
    const mode = i % 7, strand = i % 5;
    const noise = rnd(i + 17), angle = tau * rnd(i + 37);
    const group = mode < 3 ? jets : mode < 5 ? spiral : braid;
    group.push({
      strand, phase: tau * strand / 5, twist: mode === 6 ? Math.PI : 0,
      age: rnd(i), pace: .74 + .66 * rnd(2 * i),
      noise, sin: Math.sin(angle), cos: Math.cos(angle), width: noise ** 3,
      depth: rnd(i + 27), size: rnd(i + 241) ** 5,
    });
  }
  return [jets, spiral, braid];
}

function stream(side, groups) {
  const sources = Array.from({ length: 5 }, () => ({ x: 0, y: 0, a: 0, spin: 0 }));
  const handSign = side === 'left' ? -1 : 1;
  const center = new T.Vector2(), tips = Array.from({ length: 5 }, () => new T.Vector2());
  const tail = Array.from({ length: 14 }, () => new T.Vector2());
  const cursor = new T.Vector2();
  let opening = 0, closing = 0, flutter = 0, dir = 0, selected = -1;
  let timer = 0, jetTime = 0, braidTime = 0, lastTime;
  return function draw(now, hand, aspect, low, high, density, emit) {
    const dt = Math.min(.065, Math.max(0, (now - (lastTime ?? now - 16)) / 1000));
    const fresh = !(opening || closing || flutter) || now - lastTime > 360;
    lastTime = now;
    if (fresh) {
      opening = closing = flutter = dir = 0;
      if (!hand) return;
    }
    opening = approach(opening, Math.max(0, hand?.spread || 0), dt);
    closing = approach(closing, Math.max(0, -(hand?.spread || 0)), dt);
    flutter = approach(flutter, Math.abs(hand?.ripple || 0), dt);
    if (!(opening || closing || flutter)) return;
    const snap = fresh ? 1 : 1 - Math.exp(-dt * 30);
    if (hand) {
      cursor.set(hand.palmX, hand.palmY);
      center.lerp(cursor, snap);
      for (let i = 0; i < 5; i++) {
        const p = hand.points[4 * (i + 1)];
        cursor.set(p.x, p.y);
        tips[i].lerp(cursor, snap);
      }
      if (hand.ripple) dir = mix(dir, hand.ripple, snap);
      const digit = hand.digit ?? 1;
      if (fresh || digit !== selected) for (const t of tail) t.copy(tips[digit]);
      selected = digit;
    }
    // Trail is a damped chain, continuous between low-frame-rate camera samples.
    tail[0].copy(tips[selected]);
    const drag = 1 - Math.exp(-dt * 23);
    for (let i = 1; i < tail.length; i++) tail[i].lerp(tail[i - 1], drag);
    // Integrate the current velocity. Multiplying the whole elapsed time by a
    // new speed made particles jump along their paths with each hand sample.
    const step = dt * (1 + .33 * low + .16 * high);
    timer += step;
    jetTime += step * (1.16 + .34 * opening);
    braidTime += step * (.37 + .26 * high);
    const unit = Math.min(1, aspect);
    const cx = center.x * aspect, cy = center.y;
    const t = timer, pulse = .95 + .18 * low;
    if (opening) for (let i = 0; i < tips.length; i++) {
      const tip = sources[i], x = tips[i].x * aspect, y = tips[i].y;
      tip.x = mix(cx, x, .85);
      tip.y = mix(cy, y, .85);
      tip.a = Math.atan2(y - cy, x - cx);
      tip.spin = (1.1 + .33 * Math.sin(tau * i / 5 + t * 3)) * handSign;
    }
    // Only the offset changes between frames. Rotate the seed's unit vector
    // once per term instead of recomputing the trigonometry for every grain.
    const st = Math.sin(t), ct = Math.cos(t), s3 = Math.sin(3*t), c3 = Math.cos(3*t);
    const s11 = Math.sin(11*t), c11 = Math.cos(11*t);
    for (let mode = 0; mode < groups.length; mode++) {
      const strength = mode === 0 ? opening : mode === 1 ? closing : flutter;
      if (!strength) continue;
      const seeds = groups[mode], count = Math.round(seeds.length * density);
      for (let i = 0; i < count; i++) {
        const { strand, phase, twist, age, pace, noise, sin, cos, width, depth, size } = seeds[i];
        let x, y, z, gain, hue;
        if (mode === 0) {
          // Five distinct, flickering jets burst out of the fingertips.
          const tip = sources[strand];
          const u = part(age + jetTime * pace);
          const r = unit * (.025 + u * (.17 + .23 * opening) * pulse);
          const spin = u * tip.spin;
          const a = tip.a + spin + .34 * width * (sin * c3 + cos * s3) + .17 * Math.sin(9*u + phase + t*3);
          z = Math.sin(phase + 6 * u + t * 2) * .3 + .42 * (depth - .5);
          x = tip.x + r * Math.cos(a);
          y = tip.y + r * Math.sin(a) + .19 * u * u * unit;
          gain = opening * (.24 + .76 * Math.sin(Math.PI * u)) * (1 - u * u);
          hue = .18 * strand + .24 * u;
        } else if (mode === 1) {
          // A tilted spiral pulls the outer dust into a bright, tight core.
          const u = 1 - part(age + t * pace * .86);
          const r = unit * (.032 + .45 * u * pulse) * (1 - .34 * closing + .13 * sin * width);
          const a = phase + handSign * (u * 4.2 - t * 3.7 + .29 * width * cos);
          z = .56 * Math.sin(a) * u;
          x = cx + r * Math.cos(a);
          y = cy + r * Math.sin(a) * .68 + .24 * (x - cx);
          gain = closing * (1 - u ** 3) * (.63 + .37 * Math.cos(9 * u + t * 5));
          hue = .2 + .77 * (1 - u);
        } else {
          // Braid a pair of luminous filaments along the actual moving digit.
          const u = part(age + braidTime);
          const f = u * 12.99, j = Math.floor(f);
          const a = 16 * u + twist - t * 4.6 + .56 * sin * width;
          const r = unit * (.015 + .087 * flutter + .029 * high) * Math.sin(Math.PI * u);
          z = .48 * Math.cos(a);
          x = mix(tail[j].x, tail[j+1].x, f-j) * aspect + r * Math.cos(a) + handSign * .31 * u * unit;
          y = mix(tail[j].y, tail[j+1].y, f-j) + r * Math.sin(a) + (.28 + .09 * dir) * u * unit;
          gain = flutter * (1 - u * u) * (.68 + .32 * Math.sin(13 * u - t * 7));
          hue = twist ? .92 : .08;
        }
        const focus = 1 / (1 - .32 * z);
        const mist = unit * (.001 + .025 * width) * (.8 + high * .5);
        const px = cx + (x - cx) * focus + mist * (sin * ct + cos * st);
        const py = cy + (y - cy) * focus + mist * (cos * ct + sin * st);
        const pin = size * (.75 + .25 * (sin * c11 + cos * s11));
        emit(px / aspect, py, clamp(gain * (.65 + .65 * pin)), hue, (1.15 + 2.6 * pin + .42 * noise) * focus);
      }
    }
  };
}

function fields(count) {
  const groups = seedsFor(count);
  const left = stream('left', groups), right = stream('right', groups);
  return (now, traces, aspect, low, high, density, emit) => {
    let l, r;
    for (let i = 0; i < (traces?.length || 0); i++) {
      const h = traces[i];
      if (h.points?.length !== 21) continue;
      if (h.side === 'left') l = h;
      if (h.side === 'right') r = h;
    }
    left(now, l, aspect, low, high, density, emit);
    right(now, r, aspect, low, high, density, emit);
  };
}

const vertex = `
uniform vec3 beam, trail, spark;
uniform float dpr, grainScale;
attribute vec2 glint;
varying vec3 tint;
void main(){
  gl_Position=vec4(position.x*2.-1.,1.-position.y*2.,0.,1.);
  gl_PointSize=max(1.1,dpr*grainScale*glint.y);
  vec3 ink=mix(beam,trail,glint.x);
  vec3 light=mix(ink*ink,spark+.25,smoothstep(1.95,3.7,glint.y));
  tint=position.z*(.18+light)*1.36;
}`;

export function addFingerLights(add, fragment, coarse) {
  const count = coarse ? 6720 : 10360;
  const draw = fields(count);
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(count * 6), 3).setUsage(T.DynamicDrawUsage);
  const glow = new T.BufferAttribute(new Float32Array(count * 4), 2).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', pos);
  geo.setAttribute('glint', glow);
  const grainScale = { value: 1 };
  const attributes = [pos, glow];
  const cloud = add(geo, vertex, fragment, { grainScale }, true);
  let index;
  function emit(x, y, energy, color, size) {
    pos.setXYZ(index, x, y, energy);
    glow.setXY(index++, color, size);
  }
  return (now, traces, aspect, low, high, density) => {
    index = 0;
    draw(now, traces, aspect, low, high, density, emit);
    cloud.visible = !!index;
    if (!index) return;
    grainScale.value = (coarse ? 1.29 : 1.46) / Math.sqrt(density);
    geo.setDrawRange(0, index);
    for (const attr of attributes) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0, index * attr.itemSize);
      attr.needsUpdate = true;
    }
  };
}

export function canvasFingerLights() {
  const count = 1400;
  const draw = fields(count);
  return (ctx, now, traces, w, h, levels, tones) => {
    if (!ctx) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    function emit(x, y, energy, color, size) {
      ctx.globalAlpha = Math.sqrt(energy);
      ctx.fillStyle = size > 2.9 ? tones[4] : color > .5 ? tones[3] : tones[2];
      ctx.fillRect(w*x - size/2, h*y - size/2, size, size);
    }
    draw(now, traces, w/h, levels.low, levels.high, 1, emit);
    ctx.restore();
  };
}
