// CPU path for browsers without WebGL. Each form is additive so two
// silhouettes can share the stage during a transition.
const { sin, cos, PI, min, max } = Math;
const turn = 2 * PI;

function mist(c, color, x, y, radius, strength) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, color + '00');
  c.globalAlpha = strength;
  c.fillStyle = g;
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

export function drawFallbackForm(c, w, h, t, tones, scene) {
  const { kind, blend, impact, air, level, phase, tilt, spread } = scene;
  if (!kind || blend < .004 || !w || !h) return;
  const [, shade, beam, trail, spark] = tones;
  const s = min(w, h), fine = w > 700, time = t * .001;
  const glow = blend * (.57 + .43 * level);
  const a = phase + time * .19;
  c.save();
  c.translate(w / 2, h / 2);
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';

  if (kind === 1) {
    // Two sides of a twisting ribbon. The spacing of the strands follows
    // the curvature so the folded edges pick up more light.
    const n = fine ? 62 : 38, steps = fine ? 130 : 80;
    const height = s * (.21 + .11 * impact + .12 * spread);
    mist(c, beam, 0, 0, .58 * s, .25 * glow);
    for (let i = 0; i < n; i++) {
      const u = i / n * turn;
      c.strokeStyle = i % 8 === 0 ? spark : i < n / 2 ? beam : trail;
      c.globalAlpha = glow * (.28 + .21 * cos(u - a) + .15 * air);
      c.lineWidth = .68 + (i % 8 === 0 ? .52 : 0);
      c.beginPath();
      for (let j = 0; j <= steps; j++) {
        const x = j / steps - .5;
        const z = x * 13 + a;
        const wave = .77 * sin(z - .45 * a + .63 * cos(u)) + .58 * sin(u) * sin(1.7 * z);
        const y = height * (wave * cos(x * PI) + .28 * sin(4 * x - a) + tilt * x);
        c.lineTo(w * x, y);
      }
      c.stroke();
    }
  } else if (kind === 2) {
    // The same point travels along a curved axis as it approaches the lens.
    const rings = fine ? 49 : 35, points = fine ? 112 : 68;
    const scale = .062 * s * (1 + .32 * impact + .48 * spread);
    const vx = w * (.13 * sin(a * .39) + .08 * tilt), vy = s * .07 * cos(a * .62);
    mist(c, beam, vx, vy, s * .52, .4 * glow);
    for (let i = 0; i < rings; i++) {
      const z = 1 - (i / rings + a * .095) % 1;
      const r = scale / (.03 + z);
      const x = vx * z + r * .17 * sin(z * 5 + a);
      const y = vy * z + r * .14 * cos(4 * z - a);
      const p = .71 + 2.2 * (1 - z) ** 3 + air;
      c.strokeStyle = i % 7 === 0 ? spark : i % 7 < 3 ? trail : beam;
      c.lineWidth = p;
      c.globalAlpha = glow * (.44 + .52 * (1 - z)) * min(1, (1 - z) * 9);
      c.beginPath();
      for (let j = 0; j < points; j++) {
        const u = turn * j / points + z * 1.11 + a * .19;
        const q = r * (1 + .16 * sin(5 * u + 3 * z - a));
        const dx = q * cos(u), dy = q * sin(u);
        const streak = 1 + (.006 + .1 * impact) * (1 - z);
        c.moveTo(x + dx, y + dy);
        c.lineTo(x + streak * dx, y + streak * dy);
      }
      c.stroke();
    }
  } else if (kind === 3) {
    const petals = fine ? 78 : 53;
    const radius = s * (.38 + .09 * spread + .10 * impact);
    mist(c, shade, 0, 0, radius * 1.38, .36 * glow);
    c.rotate(tilt + .12 * a);
    for (let i = 0; i < petals; i++) {
      const b = i / petals;
      c.lineWidth = i % 9 ? .69 : 1.1;
      c.globalAlpha = glow * (.19 + .24 * b + .14 * air);
      c.strokeStyle = i % 9 === 0 ? spark : i < petals * .6 ? beam : trail;
      c.beginPath();
      for (let j = 0; j <= 180; j++) {
        const u = turn * j / 180;
        const r = radius * (.60 + .37 * cos(u * 7 + a * .83) + .07 * cos(2 * u + a - 5 * b));
        const v = u + .46 * b + .20 * sin(u * 7 - b * 5 + a);
        c.lineTo(r * cos(v), r * sin(v));
      }
      c.closePath();
      c.stroke();
    }
    mist(c, trail, 0, 0, .13 * s, .54 * glow);
  } else if (kind === 4) {
    // Depth rows stretch on the way to the viewer, revealing a sweeping
    // horizon. A small tilt changes the slope without shifting the origin.
    const rows = fine ? 64 : 44, steps = fine ? 128 : 80;
    mist(c, beam, 0, -.1 * h, s * .54, .43 * glow);
    for (let i = 0; i < rows; i++) {
      const z = ((i + a * 4) % rows) / rows;
      const depth = z * z;
      c.strokeStyle = i % 10 === 0 ? spark : i % 10 < 6 ? beam : trail;
      c.globalAlpha = glow * (.24 + .48 * z + .19 * air) * min(1, 7 * (1 - z), 13 * z);
      c.lineWidth = .62 + depth * 1.1;
      c.beginPath();
      for (let j = 0; j <= steps; j++) {
        const x = j / steps - .5;
        const u = x * (15 - z * 9);
        const peaks = sin(u + a - 7 * z) + .61 * cos(1.65 * u - a + 5 * z);
        const height = s * (.10 + .14 * impact + .13 * spread) * (1 - depth);
        const y = h * (depth * .63 - .15) + height * (peaks + tilt * x);
        c.lineTo(x * w, y);
      }
      c.stroke();
    }
  }
  c.restore();
}

// Composite once after the gesture overlay so pinching stills the whole image.
export function drawFallbackFold(c, w, h, t, tones, scene) {
  const { fold, release, phase, tilt, impact } = scene;
  if (max(fold, release) < .004 || !w || !h) return;
  const [, , beam, trail, spark] = tones;
  const s = min(w, h), a = phase + .001 * t;
  c.save();
  if (fold > .004) {
    c.globalCompositeOperation = 'source-over';
    c.beginPath();
    c.moveTo(w, 0);
    for (let i = 0; i <= 72; i++) {
      const y = i / 72;
      const wave = .045 * sin(12 * y - a) + .019 * sin(25 * y + a) + .09 * tilt * (y - .5);
      c.lineTo(w * (1.12 - 1.24 * fold + wave), y * h);
    }
    c.lineTo(w, h);
    c.closePath();
    c.clip();
    c.globalAlpha = .97;
    c.fillStyle = beam;
    c.fillRect(0, 0, w, h);
    mist(c, trail, w * (.5 + .32 * cos(a * .23)), .53 * h, max(w, h) * .68, .54);
    c.strokeStyle = spark;
    c.globalAlpha = .16;
    c.lineWidth = .017 * s;
    for (let i = 0; i < 14; i++) {
      c.beginPath();
      const r = (i + (a / 3) % 1) * .078 * max(w, h);
      c.ellipse(.5 * w, .5 * h, r, r * (.87 + .17 * impact), tilt, 0, turn);
      c.stroke();
    }
  }
  c.restore();
  if (release < .004) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.translate(.5 * w, .5 * h);
  mist(c, trail, 0, 0, s * .57, .51 * release);
  c.globalAlpha = release * .87;
  c.strokeStyle = spark;
  c.lineWidth = 1.2;
  c.beginPath();
  for (let i = 0; i < 144; i++) {
    const u = i * 2.4 + tilt;
    const r = s * (.07 + (1 - release) * (.87 + .42 * cos(i * 91)));
    const end = r + s * (.023 + .021 * cos(i)) * (1 + 2 * release);
    c.moveTo(cos(u) * r, sin(u) * r);
    c.lineTo(cos(u) * end, sin(u) * end);
  }
  c.stroke();
  c.restore();
}
