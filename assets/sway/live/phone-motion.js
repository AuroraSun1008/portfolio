import { makeFreeMotion } from './free-motion.js';

const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const delta = (a, b) => [a.x - b.x, a.y - b.y, a.z - b.z];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const length = v => Math.hypot(...v);
const unit = v => {
  const n = length(v);
  return v.map(x => x / n);
};
const cross = ([a,b,c], [x,y,z]) => [b*z-c*y, c*x-a*z, a*y-b*x];

// Local axes follow the palm through a turn, slide or push. The pitch of a
// finger, its fan angle and curl are measured independently of its screen side.
function shape(hand) {
  const p = hand.metricPoints;
  if (p?.length !== 21) return;
  const forward = delta(p[9], p[0]), across = delta(p[17], p[5]);
  const scale = Math.max(length(forward), length(across));
  const normal = cross(across, forward);
  if (!(scale > 0.035 && length(normal) > 0.18 * scale * scale)) return;
  const y = unit(forward), z = unit(normal), x = cross(y, z);
  const fingers = [4, 8, 12, 16, 20].map(i => {
    // Include the last joint to attenuate a noisy or briefly occluded tip.
    const a = delta(p[i], p[i - 3]), b = delta(p[i - 1], p[i - 3]);
    const v = a.map((c, k) => (0.72 * c + 0.28 * b[k]) / scale);
    return [dot(v, x), dot(v, y), dot(v, z) * 0.6];
  });
  if (fingers.every(v => length(v) < 1.65)) return fingers;
}

function change(from, to, dt, moving) {
  const d = to.map((v, i) => v.map((c, j) => c - from[i][j]));
  const speeds = d.map(length);
  const peak = Math.max(...speeds);
  const digit = speeds.indexOf(peak);
  const runnerUp = speeds.sort((a, b) => b - a)[1];
  // Corroborate a fan on opposite sides of the hand. A single wandering
  // fingertip should colour the music lightly, never slam the treble closed.
  const outward = d.map(v => v[0]);
  // Subtract the common tilt and use independent pairs to distinguish a
  // fan from an isolated thumb, index or pinky swing.
  const span = outward[4] - outward[1];
  const corroboration = outward[3] - Math.min(outward[0], outward[2]);
  const inward = outward[3] - Math.max(outward[0], outward[2]);
  const fan = Math.max(0, Math.min(span, 1.6 * corroboration))
    + Math.min(0, Math.max(span, 1.6 * inward));
  const reaches = d.slice(1).map((v, i) =>
    v[1] + 0.58 * (Math.abs(from[i+1][2]) - Math.abs(to[i+1][2]))
  ).sort((a, b) => a - b);
  const curl = Math.max(0, reaches[1]) + Math.min(0, reaches[2]);
  const opening = Math.abs(curl) > Math.abs(fan) ? curl : fan;
  // A travelling wrist often accompanies a small extension. Relax the
  // dead zone in the palm frame, never gate fingers on a stationary wrist.
  const excess = Math.max(0, Math.abs(opening) - (moving ? 0.031 : 0.045));
  const spread = Math.sign(opening) * Math.tanh(excess / (0.56 * Math.max(dt, 50) / 1000));
  if (spread && runnerUp >= peak * 0.3) return { spread, ripple: 0 };

  // A wiggle changes a small band of the running track in both directions.
  // One excursion is enough. No need to repeat, make a sign or hold a pose.
  const travel = Math.max(0, peak - Math.max(moving ? 0.039 : 0.052, (moving ? 1.25 : 1.55) * runnerUp));
  const component = d[digit].reduce((best, c) => Math.abs(c) > Math.abs(best) ? c : best, 0);
  return {
    spread: 0, digit,
    ripple: Math.sign(component) * Math.tanh(travel / (0.76 * Math.max(dt, 50) / 1000)),
  };
}

function blend(a, b, dt, moving) {
  // A new gesture needs a clear excursion out of the sensor noise floor.
  // Once moving, preserve small changes all the way to the release.
  if (!a && Math.abs(b) < (moving ? 0.18 : 0.28)) return 0;
  const value = a + (b - a) * (1 - Math.exp(-dt / (b ? 20 : 48)));
  return Math.abs(value) > 0.035 ? value : 0;
}

// Keep palm and finger EQ independent. Both can move at full strength
// together, including a high shelf opening during a downward pitch bend.
function mix(state, spread, ripple, traces) {
  if (!spread && !ripple) return state;
  const strength = Math.abs(spread);
  const flutter = Math.abs(ripple) * 0.55;
  const band = spread > 0 ? 0.74 + 0.21 * strength : 0.25 - 0.22 * strength;
  const shimmer = 0.57 + 0.33 * Math.tanh(3 * ripple);
  const color = (strength * band + flutter * shimmer) / (strength + flutter);
  state.detail = {
    spread, ripple, traces,
    shade: spread * (spread > 0 ? 3 : 6),
    sweep: { amount: 1 - (1 - strength) * (1 - flutter), color },
  };
  return state;
}

// Two visible hands turn the thumb–index segments into continuous controls.
// Assign by screen position once, then follow track IDs through a crossing.
// Volume is relative to the listener's current setting. Never raise it above 100%.
function duet(hands, last, now) {
  if (hands.length !== 2) return;
  const left = hands.find(h => h.id === last?.left) || (hands[0].palmX < hands[1].palmX ? hands[0] : hands[1]);
  const right = hands.find(h => h !== left);
  if (!left.metricPoints || !Number.isFinite(right?.tipGap)) return;
  if (last?.left !== left.id || last?.right !== right.id) last = null;
  const d = delta(left.metricPoints[8], left.metricPoints[4]);
  const canTurn = Math.hypot(d[0], d[1]) > left.size * .22;
  const dt = last ? now - last.time : 0;
  // Follow the line rather than a particular endpoint. Crossing vertical
  // should move a few degrees, not spin the sculpture through a half turn.
  const theta = Math.atan2(-d[1], d[0]);
  const prev = last?.angle ?? (canTurn ? theta : 0);
  const arc = theta - prev;
  const step = .5 * Math.atan2(Math.sin(2 * arc), Math.cos(2 * arc));
  const angle = canTurn ? prev + step * (1 - Math.exp(-dt / 44)) : prev;
  const gap = clamp((right.tipGap - .245) / .88);
  const amount = gap * gap * (3 - 2 * gap);
  const air = last ? last.air + (amount - last.air) * (1 - Math.exp(-dt / 34)) : amount;
  const gain = 1 - .19 * (1 - air) ** 2;
  return { left: left.id, right: right.id, angle, air, gain, time: now };
}

export function makePhoneMotion() {
  const palm = makeFreeMotion({ fine: true });
  const paths = new Map();
  let last, ratio, pair;
  function reset() {
    paths.clear();
    last = pair = undefined;
    palm.reset();
  }
  function read(hands, aspect, now) {
    if (!hands.length || !(aspect > 0) || !Number.isFinite(aspect + now) ||
        now <= last || now - last > 220 || ratio !== aspect) reset();
    const state = palm(hands, aspect, now);
    if (!hands.length || !(aspect > 0) || !Number.isFinite(aspect + now)) return state;
    last = now;
    ratio = aspect;
    pair = duet(hands, pair, now);
    if (pair) state.duet = pair;
    const visible = new Set(), traces = [];
    let spread = 0, ripple = 0;
    for (const h of hands) {
      const id = h.id ?? h.side;
      const fingers = shape(h);
      if (!fingers || visible.has(id)) continue;
      visible.add(id);
      const point = { fingers, gap: h.tipGap, t: now, x: h.palmX * aspect, y: h.palmY };
      const track = paths.get(id);
      const prev = track?.samples.at(-1);
      if (!prev || Math.hypot(prev.x - point.x, prev.y - point.y) > 0.26) {
        paths.set(id, { samples: [point], spread: 0, ripple: 0 });
        continue;
      }
      const dt = now - prev.t;
      const history = track.samples;
      // Smooth landmarks in the hand's frame, so a fast approach does not
      // blur the finger shape. Longer memory for small, noisy hands.
      const k = 1 - Math.exp(-dt / clamp(3.8 / h.size, 24, 56));
      point.fingers = fingers.map((v, i) =>
        v.map((x, j) => prev.fingers[i][j] + k * (x - prev.fingers[i][j])));
      history.push(point);
      while (history.length > 2 && now - history[0].t > 185) history.shift();
      const start = history[0];
      const moving = Math.hypot(point.x - start.x, point.y - start.y) > 0.004 + 0.000051 * (now - start.t);
      const next = change(start.fingers, point.fingers, now - start.t, moving);
      // Keep a shorter path for fast reversals.
      const short = history.find(p => p.t >= now - 92 && p.t < now);
      if (short && short !== start) {
        const fast = change(short.fingers, point.fingers, now - short.t, moving);
        if (Math.abs(fast.spread) > 0.46 && Math.sign(fast.spread) !== Math.sign(next.spread)) {
          next.spread = fast.spread;
          next.ripple = 0;
        } else if (!next.spread && Math.abs(fast.ripple) > Math.abs(next.ripple)) {
          next.ripple = fast.ripple;
          next.digit = fast.digit;
        }
      }
      // Two pinched fingertips occlude each other. Once a two-hand dial is
      // closed, disregard flutter in that cluster. Release on the first frame
      // of a new reach. A moving wrist alone never blocks an extension.
      if (pair && h.tipGap < .38 && prev.gap < .38 && Math.max(...h.fingerReach) < .76) {
        next.ripple = next.spread = 0;
      }
      // Near a wiggle reversal, a tiny movement in neighboring fingertips
      // should not be mistaken for a full hand opening.
      if (Math.abs(track.ripple) > .24 && Math.abs(next.spread) < .42) next.spread = 0;
      track.spread = blend(track.spread, next.spread, dt, moving);
      track.ripple = blend(track.ripple, next.ripple, dt, moving);
      if (next.ripple) track.digit = next.digit;
      if (track.spread || track.ripple) traces.push({
        side: h.side, palmX: h.palmX, palmY: h.palmY, points: h.points,
        digit: track.digit, spread: track.spread, ripple: track.ripple,
      });
      if (Math.abs(track.spread) > Math.abs(spread)) spread = track.spread;
      if (Math.abs(track.ripple) > Math.abs(ripple)) ripple = track.ripple;
    }
    for (const id of paths.keys()) if (!visible.has(id)) paths.delete(id);
    return mix(state, spread, ripple, traces);
  }
  read.reset = reset;
  return read;
}
