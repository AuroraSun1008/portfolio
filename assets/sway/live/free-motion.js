import { makeStrokes } from './strokes.js';

// Phone Flow reads the path of the palm, never a pose or the number of fingers.
// Estimate movement over a short rolling interval, using the first two samples
// immediately. Normalising by time keeps the mapping similar on slower cameras.
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const silent = () => ({ wave: null, shade: 0, sweep: null, hits: [0, 0] });

function speed(distance, dt) {
  const travel = Math.max(0, Math.abs(distance) - 0.005);
  return Math.sign(distance) * Math.tanh(travel * 1000 / (Math.max(28, dt) * 0.38));
}

function smooth(prev, next, dt) {
  const releasing = next === 0;
  const value = prev + (next - prev) * (1 - Math.exp(-dt / (releasing ? 45 : 24)));
  return Math.abs(value) < 0.018 ? 0 : value;
}

export function makeFreeMotion({ fine = false, simple = false } = {}) {
  const paths = new Map();
  let strikes = makeStrokes({ lightPush: simple }), last, ratio, lift = 0, slide = 0;
  let lead, axis = '', struckAt = -Infinity;
  function reset() {
    paths.clear();
    lead = last = undefined;
    axis = '';
    struckAt = -Infinity;
    lift = slide = 0;
    strikes = makeStrokes({ lightPush: simple });
  }

  function read(hands, aspect, now) {
    if (!hands.length || !(aspect > 0) || !Number.isFinite(aspect + now)) {
      reset();
      return silent();
    }
    if (ratio !== aspect || now <= last || now - last > 220) reset();
    if (simple) {
      // Ignore a second hand entering the frame. If the original leaves,
      // the next hand starts at rest instead of inheriting a sweep.
      const hand = hands.find(h => (h.id ?? h.side) === lead) || hands[0];
      if (lead !== (hand.id ?? hand.side)) reset();
      lead = hand.id ?? hand.side;
      hands = [hand];
    }
    const dt = last == null ? 0 : now - last;
    last = now;
    ratio = aspect;

    const visible = new Set();
    const palms = [];
    let up = 0, across = 0;
    for (const h of hands) {
      if (!Number.isFinite(h.palmX + h.palmY) || !(h.size > 0)) continue;
      const id = h.id ?? h.side;
      const path = paths.get(id) ?? [];
      // A relaxed wrist can finish a sweep even when the arm is nearly still.
      // Use wrist-to-knuckle tilt, not fingertips that curl during the move.
      const tilt = h.orientation?.[0];
      const point = { x: h.palmX * aspect, y: h.palmY, tilt, time: now };
      const prev = path.at(-1);
      if (prev && Math.hypot(prev.x - point.x, prev.y - point.y) > 0.26) {
        // A landmark teleport should not become a sweep or a drum hit.
        path.length = 0;
        continue;
      }
      visible.add(id);
      palms.push(h);
      path.push(point);
      while (path.length > 2 && now - path[0].time > (fine ? 180 : 95)) path.shift();
      paths.set(id, path);
      const start = fine ? path.find((p) => now - p.time <= 95 && p !== point) || prev || point : path[0];
      const turn = Number.isFinite(tilt - start.tilt) ? tilt - start.tilt : 0;
      const wrist = simple ? 0 : Math.sign(turn) * Math.max(0, Math.abs(turn) - 0.045) * 0.09;
      let x = speed(point.x - start.x + wrist, now - start.time);
      let y = speed(start.y - point.y, now - start.time);
      // Keep the short attack. A second window picks up slow, continuous
      // sweeps that move less than the noise floor on each camera frame.
      if (fine && path[0] !== start) {
        const first = path[0], span = now - first.time;
        const drift = (fast, travel) => {
          const slow = speed(travel, span);
          if (slow * fast < 0 || Math.abs(travel) < 0.006) return fast;
          return Math.abs(slow) > Math.abs(fast) ? slow : fast;
        };
        x = drift(x, point.x - first.x);
        y = drift(y, first.y - point.y);
      }
      // A resting second hand must not dilute the playing hand. Either can
      // lead each axis, so crossing the centre line never switches the sound.
      if (Math.abs(y) > Math.abs(up)) up = y;
      if (Math.abs(x) > Math.abs(across)) across = x;
    }
    for (const id of paths.keys()) if (!visible.has(id)) paths.delete(id);
    const hits = strikes(palms, aspect, now);
    if (simple) {
      // On a diagonal keep the leading direction until the other is clearly
      // stronger. No pose, dwell or repeat needed. A push gets a clean attack.
      const x = Math.abs(across), y = Math.abs(up);
      if (hits[0] || hits[1]) struckAt = now;
      if (now - struckAt < 125 || Math.max(x, y) < .047) {
        up = across = 0;
        axis = '';
      } else {
        if (!axis || (axis === 'x' ? y > x * 1.45 : x > y * 1.45)) axis = x > y ? 'x' : 'y';
        if (axis === 'x') up = 0;
        else across = 0;
        // Let a short, deliberate sweep register without amplifying idle jitter.
        across = Math.tanh(1.3 * across);
      }
    }
    lift = smooth(lift, up, dt);
    slide = smooth(slide, across, dt);
    const vertical = Math.abs(lift);
    const power = Math.abs(slide);
    return {
      shade: lift * (lift > 0 ? 3 : 6),
      wave: vertical ? {
        single: true, amount: Math.sqrt(vertical), bend: Math.sign(lift) * Math.sqrt(vertical),
        rate: 0.7 + 1.6 * vertical,
      } : null,
      sweep: power ? {
        amount: Math.sqrt(power),
        color: clamp(0.5 + 0.34 * slide + 0.10 * lift, 0.08, 0.95),
      } : null,
      hits,
      ...(simple ? {lead} : {}),
    };
  }
  read.reset = reset;
  return read;
}
